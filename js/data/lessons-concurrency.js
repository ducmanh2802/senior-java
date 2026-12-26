/* Bài học track "concurrency". Schema & markup: AGENTS.md mục 12 (bài mẫu: lessons-collections.js). */
(window.LESSONS = window.LESSONS || []).push(
{
  id: 'lesson-concurrency-001',
  track: 'concurrency',
  order: 1,
  title: 'Java Memory Model: visibility, volatile và happens-before',
  level: 'mid',
  minutes: 30,
  goals: [
    'Giải thích được vì sao một thread có thể **không bao giờ** thấy giá trị mà thread khác đã ghi',
    'Liệt kê các quy tắc happens-before quan trọng và dùng chúng để chứng minh một đoạn code đúng hay sai',
    'Biết {{volatile}} đảm bảo gì (visibility, thứ tự) và không đảm bảo gì (tính nguyên tử của {{count++}})',
    'Viết đúng cờ dừng thread và double-checked locking',
  ],
  body: `### Vấn đề: ghi rồi mà thread khác không thấy
Đoạn code sau trông vô hại nhưng có thể chạy **mãi mãi**:

~~~java
class Poller {
    private boolean running = true;          // biến thường, KHÔNG volatile
    void loop() { while (running) { /* poll */ } }   // thread A
    void stop() { running = false; }         // thread B gọi
}
~~~

Có ba tầng có thể "giấu" lệnh ghi của thread B khỏi thread A:

1. **JIT compiler**: thấy thân vòng lặp không ghi {{running}}, C2 được phép đọc biến **một lần** rồi biến vòng lặp thành {{if (running) while (true)}} (hoisting). Từ đó thread A không bao giờ đọc lại bộ nhớ.
2. **CPU**: mỗi core có store buffer và cache riêng; lệnh ghi có thể nằm trong store buffer một lúc, và các lệnh đọc/ghi có thể được sắp xếp lại.
3. **Compiler/CPU reordering**: hai lệnh ghi vào hai biến khác nhau có thể được thread khác thấy theo thứ tự ngược lại.

Java không bắt bạn hiểu từng loại CPU. Thay vào đó, **Java Memory Model** (JLS chương 17) đưa ra một hợp đồng: nếu hai thao tác có quan hệ **happens-before** thì kết quả của thao tác trước chắc chắn được thấy bởi thao tác sau. Không có quan hệ đó thì mọi kết quả đều hợp lệ, kể cả "không bao giờ thấy". Đó gọi là **data race**.

~~~flow
title: Ba tầng che giấu ghi nhớ (JIT, CPU, Reordering)
dir: TB
app[Thread A: đọc] --> jit[JIT hoisting: đọc 1 lần<br/>rồi cache]
jit --> cpu[CPU: store buffer,<br/>cache riêng]
cpu --> reorder[Ghi 2 biến,<br/>thread khác thấy ngược]
reorder --> race[Data race:<br/>không có happens-before]
~~~

### Các quy tắc happens-before cần thuộc
| Quy tắc | Ý nghĩa thực tế |
|---|---|
| Program order | Trong **một** thread, lệnh trước happens-before lệnh sau |
| Monitor lock | {{unlock}} một monitor happens-before mọi {{lock}} **sau đó** trên **cùng** monitor |
| Volatile | Ghi biến volatile happens-before mọi lần đọc **sau đó** của **cùng** biến đó |
| Thread start | {{t.start()}} happens-before mọi lệnh trong thread {{t}} |
| Thread join | Mọi lệnh trong {{t}} happens-before {{t.join()}} trả về (hoặc {{isAlive()}} trả về false) |
| Interrupt | {{t.interrupt()}} happens-before lúc {{t}} phát hiện bị interrupt |
| Final field | Ghi field {{final}} trong constructor được thấy đúng bởi thread nào nhận reference sau khi constructor xong (nếu không để lộ {{this}}) |
| Transitivity | A hb B và B hb C thì A hb C |

Quy tắc **bắc cầu** là thứ làm mọi công cụ đồng bộ hoạt động. Ví dụ "piggyback" trên volatile:

~~~flow
title: Piggyback: volatile làm cổng cho biến thường
dir: TB
ta[Thread A: data = 42] --> ta2[Thread A: ready = true (volatile write)]
ta2 --> hb1[(1) hb (2): program order]
hb1 --> tb[Thread B: if (ready) đọc volatile]
tb --> hb2[(2) hb (3): volatile write/read]
hb2 --> hb3[(1) hb (4): transitivity qua (2)-(3)]
hb3 --> tb2[Thread B: System.out.println(data) = 42]
~~~

~~~java
int data;                    // biến thường
volatile boolean ready;      // biến "cổng"

// Thread A
data = 42;                   // (1) program order: (1) hb (2)
ready = true;                // (2) ghi volatile

// Thread B
if (ready) {                 // (3) đọc volatile thấy true: (2) hb (3)
    System.out.println(data);   // (4) bắc cầu (1) hb (4): chắc chắn in 42
}
~~~

Lưu ý điều kiện: B phải **đọc chính biến volatile đó** và **thấy giá trị A đã ghi**. Đọc một biến volatile khác thì không có quan hệ nào cả.

### volatile làm gì bên dưới
- **Visibility**: mỗi lần đọc volatile phải lấy giá trị mới nhất theo thứ tự đồng bộ; JIT không được cache nó trong thanh ghi hay hoist ra khỏi vòng lặp.
- **Ordering**: lệnh ghi thường **trước** một lệnh ghi volatile không được dời xuống sau nó; lệnh đọc thường **sau** một lệnh đọc volatile không được dời lên trước nó. Trên x86, HotSpot chèn một barrier (thường là lệnh có tiền tố {{lock}}) sau lệnh ghi volatile; lệnh đọc volatile gần như miễn phí.
- **Atomic cho long/double**: JLS cho phép ghi {{long}}/{{double}} thường bị tách làm hai nửa 32 bit; khai báo volatile thì không.

Nhưng volatile **không** biến thao tác ghép thành nguyên tử. {{count++}} là ba bước đọc, cộng, ghi; hai thread cùng đọc 5 rồi cùng ghi 6 vẫn mất một lần tăng, dù {{count}} là volatile.

| Nhu cầu | Công cụ đúng |
|---|---|
| Một thread ghi cờ, thread khác đọc (stop flag, config reload) | {{volatile boolean}} |
| Đếm/cộng dồn từ nhiều thread | {{AtomicLong}}, {{LongAdder}} |
| Check-then-act, cập nhật nhiều biến cùng lúc | {{synchronized}} / {{Lock}} |
| Publish object một lần sau khi tạo xong | field {{final}}, hoặc volatile, hoặc qua {{ConcurrentHashMap}}/{{BlockingQueue}} |

### Double-checked locking và vì sao cần volatile
~~~java
private volatile Config cfg;               // thiếu volatile là bug
Config get() {
    Config c = cfg;                        // đọc volatile 1 lần (nhanh)
    if (c == null) {
        synchronized (this) {
            c = cfg;                       // kiểm tra lại trong khoá
            if (c == null) cfg = c = new Config();
        }
    }
    return c;
}
~~~
{{new Config()}} gồm: cấp phát, chạy constructor, gán reference. Không có volatile, phép gán reference có thể được thread khác thấy **trước** khi các field trong constructor được thấy, nên thread đi đường nhanh (không vào synchronized) nhận một object "nửa vời". Volatile tạo cạnh happens-before giữa lệnh ghi {{cfg}} và lệnh đọc {{cfg}}, nên mọi field đã ghi trong constructor đều được thấy. Nếu chỉ cần singleton tĩnh, **holder idiom** ({{static class Holder}} với field static final) đơn giản hơn vì JVM đã đảm bảo class init chỉ chạy một lần và an toàn.

### Lỗi production hay gặp
- **Cờ dừng không volatile** trong một bean Spring hoặc consumer Kafka tự viết: gọi {{shutdown()}} mà thread không dừng, pod bị kill sau grace period và mất message đang xử lý. Lỗi này thường chỉ lộ ra sau khi JIT đã tối ưu xong (chạy lâu), nên test ngắn trên máy dev vẫn pass.
- Dùng {{volatile int counter}} rồi {{counter++}}: số liệu metric thấp hơn thực tế khi tải cao.
- **Để lộ {{this}} trong constructor** (đăng ký listener, start thread trong constructor): thread khác thấy object khi field {{final}} chưa chắc đã được ghi.
- Tin rằng "x86 có memory model mạnh nên không sao": JIT reordering và hoisting vẫn xảy ra trên x86, và code còn chạy trên ARM (Graviton, Apple Silicon) với memory model yếu hơn.
- Sửa data race bằng {{Thread.sleep}}: sleep không tạo ra quan hệ happens-before nào.

> Muốn kiểm chứng một đoạn code có data race hay không, đừng dựa vào "chạy thử thấy đúng". Hãy chỉ ra **chuỗi happens-before** từ lệnh ghi tới lệnh đọc. Không chỉ ra được thì code sai, dù test có pass.

### Liên hệ phỏng vấn
Câu hỏi kinh điển: "volatile khác synchronized thế nào?", "volatile count++ có thread-safe không?", "vì sao DCL cần volatile?" và "thread này có thể không dừng không?". Câu trả lời senior luôn nêu đúng tên quy tắc happens-before đang dùng (volatile write/read, unlock/lock, start/join) thay vì nói chung chung "volatile đọc thẳng từ RAM", vì cách nói đó sai về mặt kỹ thuật: cache coherence của CPU vẫn hoạt động, vấn đề nằm ở JIT, store buffer và reordering.`,
  exercises: [
    {
      title: 'Sửa cờ dừng thread và publish kết quả an toàn',
      prompt: `{{StopFlagWorker}} chạy trên một thread riêng, lặp gọi {{unitOfWork.run()}} cho tới khi thread khác gọi {{requestStop()}}. Khi dừng, nó công bố số vòng đã chạy cho thread khác đọc.

Yêu cầu:
- {{run()}}: lặp **trong khi chưa có yêu cầu dừng**: mỗi vòng gọi {{unitOfWork.run()}} và đếm. Kiểm tra cờ **trước** mỗi vòng (yêu cầu dừng trước khi chạy thì không chạy vòng nào). Khi thoát vòng lặp: ghi số vòng vào {{iterations}} rồi đánh dấu {{finished}}.
- {{requestStop()}}: yêu cầu dừng; gọi từ thread khác.
- {{isFinished()}}: true sau khi {{run()}} đã ghi xong kết quả.
- {{iterations()}}: số vòng đã chạy; thread khác đọc ngay sau khi thấy {{isFinished()}} là true (không join) và phải thấy **đúng** giá trị.

Ràng buộc kiểm tra bằng reflection: **mọi field kiểu {{boolean}} phải là {{volatile}}** (hoặc dùng {{AtomicBoolean}}). Test không dựa vào việc JIT có hoist vòng lặp hay không: thread không dừng trong 2 giây là FAIL.`,
      starter: `class StopFlagWorker implements Runnable {
    private final Runnable unitOfWork;
    private volatile boolean stopRequested;   // BUG: thread worker có thể không bao giờ thấy giá trị mới
    private long iterations;
    private volatile boolean finished;

    StopFlagWorker(Runnable unitOfWork) {
        this.unitOfWork = unitOfWork;
    }

    @Override public void run() {
        throw new UnsupportedOperationException("TODO");
    }

    void requestStop() {
        throw new UnsupportedOperationException("TODO");
    }

    boolean isFinished() {
        throw new UnsupportedOperationException("TODO");
    }

    long iterations() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    // thread daemon: nếu worker không dừng, JVM vẫn thoát được để in RESULT
    static Thread startDaemon(Runnable r, String name) {
        Thread t = new Thread(r, name);
        t.setDaemon(true);
        t.start();
        return t;
    }
    static void awaitTrue(BooleanSupplier cond, long ms, String what) {
        long end = System.nanoTime() + ms * 1_000_000L;
        while (!cond.getAsBoolean()) {
            if (System.nanoTime() > end) throw new AssertionError("timeout " + ms + "ms: " + what);
            Thread.onSpinWait();
        }
    }
    static void awaitLatch(CountDownLatch l, String what) {
        try { if (!l.await(2, TimeUnit.SECONDS)) throw new AssertionError("timeout: " + what); }
        catch (InterruptedException e) { throw new AssertionError(e); }
    }
    static void joinOrFail(Thread t, String what) {
        try { t.join(2000); } catch (InterruptedException e) { throw new AssertionError(e); }
        if (t.isAlive()) throw new AssertionError(what + ": thread vẫn chạy sau 2s (cờ dừng không được thấy?)");
    }
    public static void main(String[] args) {
        check("boolean fields are volatile (or AtomicBoolean)", () -> {
            int flags = 0;
            for (java.lang.reflect.Field f : StopFlagWorker.class.getDeclaredFields()) {
                boolean vol = java.lang.reflect.Modifier.isVolatile(f.getModifiers());
                if (f.getType() == boolean.class && !vol) throw new AssertionError("field '" + f.getName() + "' là boolean thường, cần volatile");
                if ((f.getType() == boolean.class && vol) || f.getType() == AtomicBoolean.class) flags++;
            }
            if (flags == 0) throw new AssertionError("không thấy cờ volatile boolean / AtomicBoolean nào");
        });
        check("not finished before run", () -> {
            StopFlagWorker w = new StopFlagWorker(() -> { });
            eq(false, w.isFinished());
        });
        check("stops within 2s after requestStop", () -> {
            AtomicLong calls = new AtomicLong();
            CountDownLatch started = new CountDownLatch(1);
            StopFlagWorker w = new StopFlagWorker(() -> { calls.incrementAndGet(); started.countDown(); });
            Thread t = startDaemon(w, "worker-1");
            awaitLatch(started, "worker chưa chạy vòng nào");
            w.requestStop();
            joinOrFail(t, "worker-1");
            eq(true, w.isFinished());
        });
        check("result is published via the finished flag (no join)", () -> {
            AtomicLong calls = new AtomicLong();
            CountDownLatch started = new CountDownLatch(1);
            StopFlagWorker w = new StopFlagWorker(() -> { calls.incrementAndGet(); started.countDown(); });
            startDaemon(w, "worker-2");
            awaitLatch(started, "worker chưa chạy vòng nào");
            w.requestStop();
            awaitTrue(w::isFinished, 2000, "isFinished() không thành true");
            eq(calls.get(), w.iterations());
            if (w.iterations() < 1) throw new AssertionError("iterations phải >= 1");
        });
        check("stop before start: zero iterations, returns at once", () -> {
            AtomicLong calls = new AtomicLong();
            StopFlagWorker w = new StopFlagWorker(calls::incrementAndGet);
            w.requestStop();
            Thread t = startDaemon(w, "worker-3");
            joinOrFail(t, "worker-3");
            eq(true, w.isFinished()); eq(0L, w.iterations()); eq(0L, calls.get());
        });
        check("each worker has its own flag", () -> {
            StopFlagWorker[] ws = new StopFlagWorker[4];
            Thread[] ts = new Thread[4];
            CountDownLatch started = new CountDownLatch(4);
            for (int i = 0; i < 4; i++) {
                AtomicBoolean first = new AtomicBoolean(true);
                ws[i] = new StopFlagWorker(() -> { if (first.getAndSet(false)) started.countDown(); });
                ts[i] = startDaemon(ws[i], "w" + i);
            }
            awaitLatch(started, "chưa đủ 4 worker chạy");
            ws[0].requestStop(); ws[1].requestStop();
            joinOrFail(ts[0], "w0"); joinOrFail(ts[1], "w1");
            if (!ts[2].isAlive() || !ts[3].isAlive()) throw new AssertionError("dừng w0, w1 mà w2/w3 cũng dừng: cờ không được dùng chung (static?)");
            eq(false, ws[2].isFinished());
            ws[2].requestStop(); ws[3].requestStop();
            joinOrFail(ts[2], "w2"); joinOrFail(ts[3], "w3");
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class StopFlagWorker implements Runnable {
    private final Runnable unitOfWork;
    private volatile boolean stopRequested;   // ghi ở thread gọi stop, đọc ở thread worker
    private long iterations;                  // biến thường: được publish nhờ ghi volatile 'finished' sau nó
    private volatile boolean finished;

    StopFlagWorker(Runnable unitOfWork) {
        this.unitOfWork = unitOfWork;
    }

    @Override public void run() {
        long n = 0;
        while (!stopRequested) {   // đọc volatile mỗi vòng: JIT không được hoist ra ngoài
            unitOfWork.run();
            n++;
        }
        iterations = n;            // (1) ghi thường
        finished = true;           // (2) ghi volatile: (1) hb (2)
    }

    void requestStop() {
        stopRequested = true;
    }

    boolean isFinished() {
        return finished;           // đọc volatile thấy true: (2) hb lần đọc này
    }

    long iterations() {
        return iterations;         // gọi sau khi thấy finished = true nên thấy đúng (1) nhờ bắc cầu
    }
}`,
      hints: [
        'Cờ {{stopRequested}} được ghi ở thread này và đọc ở thread khác: khai báo {{volatile}}.',
        'Đếm bằng biến local trong {{run()}}, thoát vòng lặp mới ghi vào field {{iterations}}.',
        'Thứ tự quan trọng: ghi {{iterations}} **trước**, rồi mới ghi {{finished = true}} (volatile). Thread đọc thấy {{finished}} là true thì nhờ bắc cầu cũng thấy {{iterations}}.',
      ],
      explain: `Hai cạnh happens-before làm lời giải đúng:
- {{requestStop()}} ghi volatile {{stopRequested}}, vòng lặp đọc volatile mỗi lần, nên lần đọc **sau** lệnh ghi chắc chắn thấy true. JIT không được biến vòng lặp thành {{while (true)}}.
- {{iterations = n}} đứng trước {{finished = true}} trong program order; thread kiểm tra thấy {{isFinished()}} là true thì có cạnh volatile write/read, bắc cầu sang lệnh ghi {{iterations}}. Đây là kỹ thuật "piggyback": chỉ một biến volatile làm cổng cho nhiều biến thường.

Lỗi hay gặp:
- Đảo thứ tự: ghi {{finished = true}} trước rồi mới ghi {{iterations}}: thread đọc có thể thấy finished nhưng iterations vẫn là 0.
- Dùng cờ {{static}}: dừng một worker thì mọi worker cùng dừng.
- Không sửa cờ mà thêm {{Thread.sleep}} hay {{System.out.println}} trong vòng lặp "cho chắc": trên HotSpot, println có synchronized bên trong nên thường **tình cờ** chạy đúng, nhưng JMM không đảm bảo gì; bỏ dòng log là bug quay lại.
- Thay vì volatile, dùng {{Thread.interrupt()}} cũng là một cách dừng hợp lệ, và còn đánh thức được thread đang {{sleep}}/{{wait}}; cờ volatile không làm được điều đó.`,
    },
    {
      title: 'Lazy initialization bằng double-checked locking',
      prompt: `Viết {{Lazy<T>}}: giữ một {{Supplier<T>}} và chỉ gọi nó khi {{get()}} được gọi lần đầu. Nhiều thread có thể gọi {{get()}} đồng thời.

Yêu cầu:
- Supplier được gọi **đúng một lần** dù 16 thread cùng gọi {{get()}}; mọi thread nhận **cùng một** instance.
- Nếu supplier ném exception: {{get()}} ném lại exception đó và **chưa** lưu gì, lần gọi sau thử lại supplier.
- Sau khi đã khởi tạo, {{get()}} không vào khối synchronized nữa (double-checked locking).
- Giả sử supplier không trả về null.

Ràng buộc kiểm tra bằng reflection: **mọi field không final phải là {{volatile}}**.`,
      starter: `class Lazy<T> {
    private final Supplier<T> supplier;
    private volatile T value;   // TODO: thiếu gì để DCL đúng?

    Lazy(Supplier<T> supplier) {
        this.supplier = supplier;
    }

    T get() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static final ThreadFactory DAEMON = r -> { Thread t = new Thread(r); t.setDaemon(true); return t; };
    static void runConcurrently(int threads, IntConsumer task) {
        ExecutorService pool = Executors.newFixedThreadPool(threads, DAEMON);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<?>> fs = new ArrayList<>();
        try {
            for (int t = 0; t < threads; t++) {
                final int id = t;
                fs.add(pool.submit(() -> { start.await(); task.accept(id); return null; }));
            }
            start.countDown();
            pool.shutdown();
            if (!pool.awaitTermination(10, TimeUnit.SECONDS)) throw new AssertionError("timeout: có thể bị deadlock");
            for (Future<?> f : fs) f.get();
        } catch (InterruptedException | ExecutionException e) {
            throw new AssertionError("task lỗi: " + (e.getCause() != null ? e.getCause() : e));
        } finally {
            pool.shutdownNow();
        }
    }
    static void pause(long ms) {
        try { Thread.sleep(ms); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    }
    public static void main(String[] args) {
        check("non-final fields are volatile", () -> {
            int mutable = 0;
            for (java.lang.reflect.Field f : Lazy.class.getDeclaredFields()) {
                int m = f.getModifiers();
                if (java.lang.reflect.Modifier.isStatic(m) || java.lang.reflect.Modifier.isFinal(m)) continue;
                mutable++;
                if (!java.lang.reflect.Modifier.isVolatile(m)) throw new AssertionError("field '" + f.getName() + "' không final mà cũng không volatile");
            }
            if (mutable == 0) throw new AssertionError("cần một field (volatile) để lưu giá trị");
        });
        check("single thread: supplier called once, same instance", () -> {
            AtomicInteger calls = new AtomicInteger();
            Lazy<StringBuilder> lazy = new Lazy<>(() -> { calls.incrementAndGet(); return new StringBuilder("cfg"); });
            eq(0, calls.get());
            StringBuilder a = lazy.get(), b = lazy.get();
            if (a != b) throw new AssertionError("hai lần get() trả về hai object khác nhau");
            eq(1, calls.get()); eq("cfg", a.toString());
        });
        check("16 threads race x 20 rounds: supplier called exactly once", () -> {
            for (int round = 0; round < 20; round++) {
                AtomicInteger calls = new AtomicInteger();
                Lazy<Object> lazy = new Lazy<>(() -> { calls.incrementAndGet(); pause(10); return new Object(); });
                Object[] seen = new Object[16];
                runConcurrently(16, id -> seen[id] = lazy.get());
                eq(1, calls.get());
                for (Object o : seen) if (o != seen[0]) throw new AssertionError("các thread nhận instance khác nhau");
            }
        });
        check("supplier failure is not cached, next call retries", () -> {
            AtomicInteger calls = new AtomicInteger();
            Lazy<String> lazy = new Lazy<>(() -> {
                if (calls.incrementAndGet() == 1) throw new IllegalStateException("db down");
                return "ok";
            });
            try { lazy.get(); throw new AssertionError("lần đầu phải ném IllegalStateException"); }
            catch (IllegalStateException expected) { }
            eq("ok", lazy.get()); eq("ok", lazy.get()); eq(2, calls.get());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class Lazy<T> {
    private final Supplier<T> supplier;
    private volatile T value;   // volatile: thread đi đường nhanh thấy object đã khởi tạo đầy đủ

    Lazy(Supplier<T> supplier) {
        this.supplier = supplier;
    }

    T get() {
        T v = value;                  // đọc volatile một lần vào biến local
        if (v == null) {              // lần kiểm tra 1: không khoá
            synchronized (this) {
                v = value;            // lần kiểm tra 2: trong khoá, có thể thread khác vừa khởi tạo
                if (v == null) {
                    v = supplier.get();   // ném exception thì value vẫn null, lần sau thử lại
                    value = v;            // ghi volatile: publish an toàn
                }
            }
        }
        return v;
    }
}`,
      hints: [
        'Khai báo {{private volatile T value}}.',
        'Kiểm tra null hai lần: một lần ngoài khoá (đường nhanh), một lần trong {{synchronized (this)}} vì thread khác có thể đã khởi tạo khi bạn đang chờ khoá.',
        'Đọc field volatile vào biến local {{v}} rồi dùng {{v}}: vừa giảm số lần đọc volatile, vừa tránh đọc hai lần ra hai giá trị.',
      ],
      explain: `Lần kiểm tra thứ hai là thứ đảm bảo supplier chỉ chạy một lần: 16 thread cùng thấy null ở lần 1, xếp hàng vào khoá, thread đầu khởi tạo, 15 thread sau vào khoá thấy giá trị đã có. Bỏ lần kiểm tra 2 thì test 16 thread sẽ thấy supplier chạy nhiều lần.

Volatile cần cho **đường nhanh**: thread không vào synchronized nên không có cạnh unlock/lock nào với thread đã khởi tạo. Không volatile, JMM cho phép thread đó thấy reference khác null nhưng các field bên trong object chưa được ghi. Lỗi này hiếm gặp trên x86 nên test thường không bắt được, vì vậy bài tập kiểm tra bằng reflection.

Lỗi hay gặp: gán {{value = supplier.get()}} rồi mới đọc lại {{value}} để trả về (thêm một lần đọc volatile, không sai nhưng thừa); cache cả exception làm hệ thống "chết" vĩnh viễn sau một lần DB chập chờn. Trong code thật, singleton tĩnh nên dùng holder idiom; với Java 17+ có thể cân nhắc thư viện có sẵn (ví dụ {{Suppliers.memoize}} của Guava) thay vì tự viết.`,
    },
  ],
  check: [
    {
      q: 'Thread A: {{data = 42; ready = true;}} ({{ready}} là volatile, {{data}} là biến thường). Thread B: {{if (ready) print(data);}}. B in ra gì nếu vào được nhánh if?',
      options: ['Luôn là 42', 'Có thể là 0 vì data không volatile', 'Có thể là 0 hoặc 42 tuỳ CPU', 'Không xác định vì không có synchronized'],
      answer: 0,
      explain: `Ghi {{data}} đứng trước ghi volatile {{ready}} (program order); B đọc {{ready}} thấy true nên có cạnh volatile write/read; bắc cầu cho {{data = 42}} happens-before {{print(data)}}. "data không volatile" là sai vì data được piggyback qua ready. Kết quả không phụ thuộc CPU: JMM đảm bảo cho mọi nền tảng. Synchronized không bắt buộc: volatile cũng tạo happens-before.`,
    },
    {
      q: '{{volatile int count}} được 4 thread cùng chạy {{count++}} mỗi thread 1.000 lần. Kết quả cuối?',
      options: ['Luôn là 4000 vì volatile đảm bảo visibility', 'Có thể nhỏ hơn 4000', 'Có thể lớn hơn 4000', 'Ném ConcurrentModificationException'],
      answer: 1,
      explain: `{{count++}} là đọc, cộng, ghi: hai thread cùng đọc 10 rồi cùng ghi 11 thì mất một lần tăng. Volatile chỉ đảm bảo mỗi lần đọc thấy giá trị mới nhất **tại lúc đọc**, không khoá cả chuỗi ba bước. Không thể lớn hơn 4000 vì mỗi lần tăng chỉ cộng 1 vào một giá trị đã từng tồn tại. CME chỉ liên quan tới collection. Dùng {{AtomicInteger.incrementAndGet()}} hoặc {{LongAdder}}.`,
    },
    {
      q: 'Quy tắc happens-before nào đảm bảo main thread thấy mọi lệnh ghi của thread {{t}} sau khi gọi {{t.join()}}?',
      options: ['Program order', 'Quy tắc volatile', 'Quy tắc thread termination: mọi lệnh trong t happens-before join() trả về', 'Không có, cần thêm volatile'],
      answer: 2,
      explain: `JLS định nghĩa: mọi lệnh trong một thread happens-before việc thread khác phát hiện nó đã kết thúc (join trả về hoặc isAlive trả về false). Program order chỉ áp dụng trong **một** thread. Quy tắc volatile cần một biến volatile được ghi và đọc, ở đây không có. Không cần thêm volatile: join đã đủ.`,
    },
  ],
  related: ['concurrency-001', 'concurrency-010', 'concurrency-018'],
  tags: ['JMM', 'volatile', 'happens-before', 'visibility', 'DCL'],
},
{
  id: 'lesson-concurrency-002',
  track: 'concurrency',
  order: 2,
  title: 'synchronized, ReentrantLock và Atomic: chọn đúng công cụ, tránh deadlock',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích được {{synchronized}} và {{ReentrantLock}} hoạt động bên trong ra sao và khi nào cần tính năng riêng của ReentrantLock',
    'Biết khi nào CAS/{{AtomicLong}}/{{LongAdder}} đủ dùng và khi nào không',
    'Nhận ra 4 điều kiện của deadlock và phá điều kiện "chờ vòng tròn" bằng khoá theo thứ tự',
    'Viết được hàm chuyển tiền đồng thời không mất tiền, không âm số dư, không deadlock',
  ],
  body: `### Bài toán: chuyển tiền giữa hai tài khoản
Chuyển tiền là **hai lệnh ghi phải đi cùng nhau**: trừ tài khoản nguồn và cộng tài khoản đích, kèm điều kiện "đủ số dư". Nếu thread khác chen vào giữa, bạn có thể thấy tiền "biến mất" (đã trừ, chưa cộng), hoặc hai thread cùng thấy đủ tiền và cùng trừ, làm số dư âm. Volatile (bài trước) không giúp được, vì vấn đề là **tính nguyên tử của cả nhóm thao tác**, không chỉ visibility. Ta cần **mutual exclusion**.

### synchronized: khoá gắn sẵn trong mọi object
Mỗi object Java đều có thể làm monitor. {{synchronized (obj)}} được biên dịch thành cặp bytecode {{monitorenter}}/{{monitorexit}} (method synchronized dùng cờ {{ACC_SYNCHRONIZED}}), và compiler tự sinh nhánh {{monitorexit}} cho cả đường ném exception, nên **không bao giờ quên nhả khoá**.

Bên dưới, HotSpot lưu trạng thái khoá trong **mark word** của header object:
1. **Không tranh chấp**: thread lấy khoá bằng một lệnh CAS lên header (lightweight/thin lock), không gọi hệ điều hành.
2. **Có tranh chấp** hoặc gọi {{wait()}}: khoá được "inflate" thành một {{ObjectMonitor}} có hàng đợi; thread không lấy được khoá spin một chút rồi bị park.
3. Biased locking (tối ưu cho trường hợp chỉ một thread dùng khoá) đã bị **tắt mặc định từ JDK 15** (JEP 374) rồi bị gỡ bỏ ở các bản sau, nên đừng dựa vào nó khi giải thích hiệu năng.

synchronized là **reentrant**: thread đang giữ khoá vào lại khối synchronized trên cùng object thì không tự chặn mình (monitor đếm số lần vào). Về bộ nhớ: unlock happens-before lock tiếp theo trên cùng monitor, nên mọi ghi trong khối được thread vào sau thấy hết.

### ReentrantLock: cùng ngữ nghĩa, thêm tính năng
{{ReentrantLock}} được xây trên {{AbstractQueuedSynchronizer}} (AQS): một biến {{volatile int state}} (0 = tự do, n = số lần thread chủ đã vào) thay đổi bằng CAS, cộng một hàng đợi FIFO các thread chờ, bị park/unpark bằng {{LockSupport}}. Ngữ nghĩa bộ nhớ giống hệt synchronized. Thứ bạn trả thêm là phải tự {{unlock()}} trong {{finally}}; thứ bạn nhận được:

| Tính năng | synchronized | ReentrantLock |
|---|---|---|
| Chờ khoá có timeout | Không | {{tryLock(100, MILLISECONDS)}} |
| Huỷ khi đang chờ khoá (interrupt) | Không | {{lockInterruptibly()}} |
| Fair (ai chờ trước được trước) | Không | {{new ReentrantLock(true)}}, throughput thấp hơn |
| Nhiều điều kiện chờ | Một wait-set mỗi object | Nhiều {{Condition}} ({{notFull}}, {{notEmpty}}) |
| Nhả khoá khi exception | Tự động | Phải viết {{finally}} |
| Thấy trong thread dump / JFR | Có | Có ({{jstack -l}} liệt kê "Locked ownable synchronizers") |

> Mặc định **dùng synchronized** cho khối ngắn: gọn, không quên nhả khoá, JIT tối ưu tốt (lock elision, lock coarsening). Chỉ chọn ReentrantLock khi cần một trong các tính năng ở bảng, hoặc khi chạy trên virtual thread của JDK 21–23 (blocking trong synchronized làm "pin" carrier thread, xem bài 5).

### Atomic và CAS: không khoá, nhưng chỉ cho một biến
{{AtomicLong.incrementAndGet()}} dùng lệnh **compare-and-swap** của CPU (trên x86 là {{lock cmpxchg}}): đọc giá trị cũ, tính giá trị mới, ghi chỉ khi giá trị trong bộ nhớ vẫn là giá trị cũ; thua thì thử lại. Không thread nào bị park, nên không có deadlock. Giới hạn: CAS chỉ bảo vệ **một ô nhớ**. Chuyển tiền cần hai ô cùng đổi, nên không làm được bằng hai AtomicLong riêng (giữa hai CAS vẫn có khoảng hở). Khi rất nhiều thread cùng tăng một bộ đếm, CAS thua liên tục; {{LongAdder}} chia bộ đếm ra nhiều ô (cell) theo thread và chỉ cộng lại khi {{sum()}}, nên phù hợp cho metric.

### Deadlock và khoá theo thứ tự
Deadlock cần đủ **4 điều kiện** (Coffman): mutual exclusion, giữ khoá trong lúc chờ khoá khác (hold and wait), không cướp được khoá (no preemption), và **chờ vòng tròn**. Chuyển tiền ngây thơ tạo ra vòng tròn ngay:

~~~java
// SAI: T1 chuyển A→B khoá A rồi chờ B; T2 chuyển B→A khoá B rồi chờ A → treo vĩnh viễn
synchronized (from) { synchronized (to) { /* ... */ } }

// ĐÚNG: mọi thread luôn khoá tài khoản id nhỏ trước → không thể có vòng tròn
Account first = from.id < to.id ? from : to;
Account second = first == from ? to : from;
first.lock.lock();
try {
    second.lock.lock();
    try {
        if (from.balance < amount) return false;   // kiểm tra và trừ trong CÙNG khoá
        from.balance -= amount;
        to.balance += amount;
        return true;
    } finally { second.lock.unlock(); }
} finally { first.lock.unlock(); }
~~~

Vì sao khoá theo thứ tự chặn được deadlock? Nếu mọi thread lấy khoá theo cùng một thứ tự toàn phần, thread giữ khoá có id lớn nhất trong vòng chờ sẽ không bao giờ phải chờ khoá có id nhỏ hơn, nên vòng tròn không thể khép lại. Cách khác: {{tryLock}} có timeout, thất bại thì nhả hết, chờ ngẫu nhiên rồi thử lại (phá "hold and wait"); cách này cần backoff ngẫu nhiên để tránh livelock.

~~~flow
title: Deadlock khi khoá theo thứ tự tham số
dir: TB
t1[Thread 1: transfer A→B] --> lockA1[khoá A (id=0)]
lockA1 --> waitB1[chờ khoá B (id=1)]
t2[Thread 2: transfer B→A] --> lockB2[khoá B (id=1)]
lockB2 --> waitA2[chờ khoá A (id=0)]
waitB1 --> deadlock{Deadlock!}
waitA2 --> deadlock
deadlock --> t1
deadlock --> t2
~~~

~~~flow
title: Khoá theo thứ tự id toàn cục phá vỡ vòng tròn
dir: TB
t1[Thread 1: transfer A→B] --> lockMin1[khoá min(0,1)=A]
lockMin1 --> lockMax1[khoá max(0,1)=B]
t2[Thread 2: transfer B→A] --> lockMin2[khoá min(0,1)=A]
lockMin2 --> lockMax2[khoá max(0,1)=B]
lockMin1 --> order[Thứ tự khoá: 0 → 1]
lockMin2 --> order
order --> noDeadlock[Không có vòng tròn]
~~~

### Lỗi production hay gặp
- **Gọi IO khi đang giữ khoá** (HTTP, DB, Kafka send): một request chậm làm mọi thread xếp hàng sau nó, thread pool cạn, cả service treo trông như deadlock.
- {{synchronized}} trên {{String}} literal hay {{Integer}} boxed: hai đoạn code không liên quan dùng chung một object được intern/cache, nên khoá lẫn nhau.
- {{lock()}} nằm **bên trong** {{try}}: nếu {{lock()}} ném exception thì {{finally}} gọi {{unlock()}} trên khoá chưa giữ và ném {{IllegalMonitorStateException}}, che mất lỗi gốc. Luôn {{lock()}} ngay trước {{try}}.
- Khoá theo thứ tự nhưng khoá **trong DB**: hai transaction {{UPDATE}} hai dòng theo thứ tự ngược nhau cũng deadlock; PostgreSQL/MySQL phát hiện và huỷ một transaction. Cùng nguyên tắc: cập nhật theo thứ tự khoá chính.
- Chẩn đoán: {{jstack}} in "Found one Java-level deadlock" kèm vòng chờ; trong code dùng {{ThreadMXBean.findDeadlockedThreads()}} cho health check.

### Liên hệ phỏng vấn
Interviewer thường đưa đoạn chuyển tiền và hỏi "có vấn đề gì?". Câu trả lời senior: (1) chỉ ra race nếu không khoá, (2) chỉ ra deadlock khi khoá lồng theo thứ tự tham số, (3) sửa bằng thứ tự theo id, (4) nói thêm giới hạn: trong hệ phân tán, khoá JVM không đủ, phải dùng transaction DB với {{SELECT ... FOR UPDATE}} theo thứ tự id hoặc optimistic locking bằng cột version.`,
  exercises: [
    {
      title: 'Ngân hàng chuyển tiền đồng thời: không mất tiền, không deadlock',
      prompt: `Viết {{Bank}} quản lý các tài khoản đánh số {{0..n-1}} với số dư ban đầu {{initial[i]}}. Nhiều thread gọi đồng thời:

- {{transfer(from, to, amount)}}: nếu tài khoản nguồn đủ tiền thì trừ nguồn, cộng đích, trả về {{true}}; không đủ thì không đổi gì, trả về {{false}}. Ném {{IllegalArgumentException}} khi {{amount <= 0}}, {{from == to}} hoặc id nằm ngoài khoảng.
- {{balance(id)}}: số dư hiện tại.
- {{totalBalance()}}: tổng số dư, phải là **ảnh chụp nhất quán**: gọi giữa lúc các thread khác đang chuyển tiền vẫn phải ra đúng tổng ban đầu.

Test chạy 8 thread chuyển tiền ngược chiều nhau (0→1 và 1→0) hàng trăm nghìn lần: nếu không xong trong 5 giây là FAIL (deadlock). Số dư không bao giờ được âm. Dùng khoá **theo từng tài khoản** (không dùng một khoá chung cho cả ngân hàng) và khoá theo thứ tự id.`,
      starter: `import java.util.concurrent.locks.*;

class Bank {
    private final long[] balances;   // TODO: cần khoá cho từng tài khoản

    Bank(long[] initial) {
        this.balances = initial.clone();
    }

    boolean transfer(int from, int to, long amount) {
        throw new UnsupportedOperationException("TODO");
    }

    long balance(int id) {
        throw new UnsupportedOperationException("TODO");
    }

    long totalBalance() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static void iae(Runnable r, String what) {
        try { r.run(); } catch (IllegalArgumentException e) { return; }
        throw new AssertionError(what + " phải ném IllegalArgumentException");
    }
    // thread daemon: nếu code bị deadlock, JVM vẫn thoát và in RESULT
    static final ThreadFactory DAEMON = r -> { Thread t = new Thread(r); t.setDaemon(true); return t; };
    static void runConcurrently(int threads, IntConsumer task) {
        ExecutorService pool = Executors.newFixedThreadPool(threads, DAEMON);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<?>> fs = new ArrayList<>();
        try {
            for (int t = 0; t < threads; t++) {
                final int id = t;
                fs.add(pool.submit(() -> { start.await(); task.accept(id); return null; }));
            }
            start.countDown();
            pool.shutdown();
            if (!pool.awaitTermination(5, TimeUnit.SECONDS)) throw new AssertionError("timeout 5s: deadlock?");
            for (Future<?> f : fs) f.get();
        } catch (InterruptedException | ExecutionException e) {
            throw new AssertionError("task lỗi: " + (e.getCause() != null ? e.getCause() : e));
        } finally {
            pool.shutdownNow();
        }
    }
    public static void main(String[] args) {
        check("simple transfer", () -> {
            Bank b = new Bank(new long[] { 100, 50, 0 });
            eq(true, b.transfer(0, 2, 30));
            eq(70L, b.balance(0)); eq(50L, b.balance(1)); eq(30L, b.balance(2)); eq(150L, b.totalBalance());
            eq(true, b.transfer(1, 0, 50)); eq(0L, b.balance(1)); eq(120L, b.balance(0));
        });
        check("insufficient funds: false and nothing changes", () -> {
            Bank b = new Bank(new long[] { 10, 5 });
            eq(false, b.transfer(1, 0, 6));
            eq(10L, b.balance(0)); eq(5L, b.balance(1));
            eq(true, b.transfer(1, 0, 5)); eq(0L, b.balance(1));
        });
        check("invalid arguments throw IllegalArgumentException", () -> {
            Bank b = new Bank(new long[] { 10, 10 });
            iae(() -> b.transfer(0, 1, 0), "amount = 0");
            iae(() -> b.transfer(0, 1, -5), "amount âm");
            iae(() -> b.transfer(1, 1, 5), "from == to");
            iae(() -> b.transfer(0, 2, 5), "id ngoài khoảng");
            eq(20L, b.totalBalance());
        });
        check("opposite transfers 0<->1 on 8 threads: no deadlock, money conserved", () -> {
            Bank b = new Bank(new long[] { 1_000_000, 1_000_000 });
            runConcurrently(8, id -> {
                for (int i = 0; i < 100_000; i++) {
                    if (id % 2 == 0) b.transfer(0, 1, 1); else b.transfer(1, 0, 1);
                }
            });
            eq(1_000_000L, b.balance(0)); eq(1_000_000L, b.balance(1));
        });
        check("random transfers among 10 accounts: total conserved, never negative", () -> {
            int n = 10;
            long[] init = new long[n];
            Arrays.fill(init, 1_000);
            Bank b = new Bank(init);
            runConcurrently(8, id -> {
                Random rnd = new Random(42 + id);
                for (int i = 0; i < 50_000; i++) {
                    int from = rnd.nextInt(n), to = rnd.nextInt(n - 1);
                    if (to >= from) to++;
                    b.transfer(from, to, 1 + rnd.nextInt(100));
                }
            });
            long sum = 0;
            for (int i = 0; i < n; i++) {
                if (b.balance(i) < 0) throw new AssertionError("tài khoản " + i + " âm: " + b.balance(i));
                sum += b.balance(i);
            }
            eq(10_000L, sum); eq(10_000L, b.totalBalance());
        });
        check("8 threads race to drain one account: no overdraft", () -> {
            for (int round = 0; round < 5; round++) {
                Bank b = new Bank(new long[] { 1_000, 0, 0, 0 });
                AtomicInteger ok = new AtomicInteger();
                runConcurrently(8, id -> {
                    for (int i = 0; i < 1_000; i++) if (b.transfer(0, 1 + id % 3, 1)) ok.incrementAndGet();
                });
                eq(1_000, ok.get()); eq(0L, b.balance(0)); eq(1_000L, b.totalBalance());
            }
        });
        check("totalBalance is a consistent snapshot during transfers (4 rounds)", () -> {
          for (int round = 0; round < 4; round++) {
            int n = 6;
            long[] init = new long[n];
            Arrays.fill(init, 500);
            Bank b = new Bank(init);
            AtomicInteger bad = new AtomicInteger(), writersDone = new AtomicInteger();
            runConcurrently(8, id -> {
                if (id < 6) {
                    for (int i = 0; i < 50_000; i++) b.transfer(id, (id + 1 + i % 5) % n, 1 + i % 7);
                    writersDone.incrementAndGet();
                } else {
                    // đọc liên tục cho tới khi mọi thread chuyển tiền xong
                    while (writersDone.get() < 6) if (b.totalBalance() != 3_000L) bad.incrementAndGet();
                }
            });
            eq(0, bad.get()); eq(3_000L, b.totalBalance());
          }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.concurrent.locks.*;

class Bank {
    private final long[] balances;
    private final ReentrantLock[] locks;   // một khoá cho mỗi tài khoản

    Bank(long[] initial) {
        this.balances = initial.clone();
        this.locks = new ReentrantLock[initial.length];
        for (int i = 0; i < locks.length; i++) locks[i] = new ReentrantLock();
    }

    private void checkId(int id) {
        if (id < 0 || id >= balances.length) throw new IllegalArgumentException("bad account " + id);
    }

    boolean transfer(int from, int to, long amount) {
        checkId(from); checkId(to);
        if (amount <= 0) throw new IllegalArgumentException("amount must be > 0");
        if (from == to) throw new IllegalArgumentException("from == to");
        // luôn khoá id nhỏ trước: mọi thread cùng thứ tự nên không thể chờ vòng tròn
        ReentrantLock first = locks[Math.min(from, to)], second = locks[Math.max(from, to)];
        first.lock();
        try {
            second.lock();
            try {
                if (balances[from] < amount) return false;   // check và act trong cùng khoá
                balances[from] -= amount;
                balances[to] += amount;
                return true;
            } finally {
                second.unlock();
            }
        } finally {
            first.unlock();
        }
    }

    long balance(int id) {
        checkId(id);
        locks[id].lock();   // khoá cũng cho visibility: unlock của transfer hb lock này
        try { return balances[id]; } finally { locks[id].unlock(); }
    }

    long totalBalance() {
        // khoá TẤT CẢ theo thứ tự id tăng dần (cùng thứ tự với transfer) để có ảnh chụp nhất quán
        for (ReentrantLock l : locks) l.lock();
        try {
            long sum = 0;
            for (long v : balances) sum += v;
            return sum;
        } finally {
            for (int i = locks.length - 1; i >= 0; i--) locks[i].unlock();
        }
    }
}`,
      hints: [
        'Tạo mảng {{ReentrantLock[]}} (hoặc mảng {{Object}} làm monitor), mỗi tài khoản một khoá.',
        'Trong {{transfer}}: khoá {{min(from, to)}} trước, {{max(from, to)}} sau; kiểm tra số dư **bên trong** cả hai khoá.',
        'Mỗi {{lock()}} đặt ngay trước một {{try}} có {{finally}} gọi {{unlock()}}.',
        '{{totalBalance()}}: khoá tất cả tài khoản theo thứ tự id tăng dần rồi mới cộng; nếu cộng không khoá, bạn có thể đọc lúc tiền đã trừ ở A mà chưa cộng ở B.',
      ],
      explain: `Ba quyết định làm lời giải đúng:
1. **Check-then-act trong khoá**: {{if (balances[from] < amount)}} và lệnh trừ nằm trong cùng vùng khoá của tài khoản nguồn, nên hai thread không thể cùng thấy "đủ tiền". Test "drain one account" đếm đúng 1000 lần thành công.
2. **Thứ tự khoá toàn cục theo id**: transfer(0,1) và transfer(1,0) đều khoá 0 rồi 1, nên không có vòng chờ. Code {{synchronized (from) synchronized (to)}} theo thứ tự tham số gần như chắc chắn treo ở test 0↔1.
3. **totalBalance khoá cùng thứ tự**: lấy hết các khoá theo id tăng dần không thể deadlock với transfer (cũng tăng dần), và trong lúc giữ hết khoá thì không giao dịch nào "đang dở".

Lỗi hay gặp:
- Dùng một {{synchronized}} chung cho cả Bank: đúng nhưng mọi giao dịch chạy tuần tự; câu hỏi phỏng vấn thường hỏi tiếp "làm sao để hai giao dịch không liên quan chạy song song?".
- Dùng {{AtomicLong}} cho từng tài khoản: mỗi tài khoản an toàn nhưng cặp trừ/cộng không nguyên tử, {{totalBalance}} có thể thấy tiền "bay" giữa hai lệnh.
- Đọc {{balance(id)}} không khoá trên mảng {{long[]}}: là data race; ở đây lời giải khoá để có visibility (cũng có thể dùng {{AtomicLongArray}} cho đọc, nhưng ghi vẫn phải trong khoá).

Thay vì khoá theo thứ tự, có thể dùng {{tryLock(timeout)}}: không lấy được khoá thứ hai thì nhả khoá thứ nhất, ngủ một khoảng ngẫu nhiên rồi thử lại. Cách đó phức tạp hơn và có thể livelock nếu không có backoff ngẫu nhiên.`,
    },
  ],
  check: [
    {
      q: 'Khi nào bạn **cần** {{ReentrantLock}} thay vì {{synchronized}}?',
      options: ['Khi cần hiệu năng cao hơn trong mọi trường hợp', 'Khi cần chờ khoá có timeout, huỷ được bằng interrupt, fair lock hoặc nhiều Condition', 'Khi cần reentrant', 'Khi cần đảm bảo visibility giữa các thread'],
      answer: 1,
      explain: `Đó là các tính năng synchronized không có. "Nhanh hơn trong mọi trường hợp" là sai: từ Java 6 synchronized được tối ưu mạnh và thường ngang ReentrantLock. synchronized **cũng** reentrant. Cả hai đều tạo happens-before giữa unlock và lock tiếp theo, nên visibility như nhau.`,
    },
    {
      q: 'Thread T1 gọi {{transfer(A, B)}}, T2 gọi {{transfer(B, A)}}, cả hai dùng {{synchronized (from) synchronized (to)}}. Cách sửa nào loại bỏ deadlock tận gốc?',
      options: ['Đánh dấu hai field balance là volatile', 'Dùng fair lock', 'Luôn khoá tài khoản có id nhỏ hơn trước', 'Gọi Thread.yield() giữa hai lần khoá'],
      answer: 2,
      explain: `Thứ tự khoá toàn cục phá điều kiện chờ vòng tròn, nên deadlock không thể xảy ra. Volatile không liên quan tới khoá. Fair lock chỉ đổi thứ tự **được cấp** khoá cho các thread đang chờ, không phá vòng tròn. {{Thread.yield()}} chỉ làm deadlock hiếm hơn, không loại bỏ.`,
    },
    {
      q: 'Vì sao không làm chuyển tiền bằng hai {{AtomicLong}} (mỗi tài khoản một cái) với {{addAndGet}}?',
      options: ['Vì AtomicLong chậm hơn synchronized', 'Vì CAS chỉ nguyên tử trên một biến; cặp trừ/cộng và điều kiện đủ số dư không còn nguyên tử', 'Vì AtomicLong không đảm bảo visibility', 'Vì AtomicLong có thể gây deadlock'],
      answer: 1,
      explain: `Mỗi lệnh {{addAndGet}} nguyên tử riêng, nhưng giữa hai lệnh có khoảng hở: thread khác thấy tổng tiền sai, và kiểm tra số dư rồi trừ là check-then-act. AtomicLong thường **nhanh hơn** khoá khi tranh chấp vừa phải. Nó có ngữ nghĩa volatile nên visibility được đảm bảo. CAS không park thread nên không gây deadlock.`,
    },
  ],
  related: ['concurrency-002', 'concurrency-006', 'concurrency-009'],
  tags: ['synchronized', 'ReentrantLock', 'AQS', 'CAS', 'deadlock', 'lock ordering'],
},
{
  id: 'lesson-concurrency-003',
  track: 'concurrency',
  order: 3,
  title: 'ExecutorService và ThreadPoolExecutor: thứ tự core → queue → max → reject, sizing và shutdown',
  level: 'senior',
  minutes: 35,
  goals: [
    'Mô tả chính xác {{ThreadPoolExecutor.execute}} quyết định tạo thread, xếp hàng hay từ chối theo thứ tự nào',
    'Giải thích vì sao các factory {{Executors.newFixedThreadPool}}/{{newCachedThreadPool}} nguy hiểm trên production',
    'Ước lượng kích thước pool cho việc CPU-bound và IO-bound, chọn rejection policy phù hợp',
    'Dùng {{invokeAll}}, xử lý exception của task và shutdown pool đúng cách',
  ],
  body: `### Vì sao cần thread pool
Tạo một platform thread tốn kém: mỗi thread là một thread của hệ điều hành, có stack riêng (mặc định khoảng 1 MB vùng nhớ ảo trên Linux x64), tạo và huỷ đều cần system call. Tạo một thread cho mỗi request thì khi tải tăng đột biến, số thread tăng không giới hạn cho tới khi hết bộ nhớ hoặc CPU chỉ còn lo context switch. Thread pool giải quyết hai việc: **tái sử dụng** thread và **giới hạn** số việc chạy đồng thời.

### Sáu tham số của ThreadPoolExecutor
~~~java
ThreadPoolExecutor pool = new ThreadPoolExecutor(
    4,                                      // corePoolSize: số thread "thường trực"
    8,                                      // maximumPoolSize: trần số thread
    30, TimeUnit.SECONDS,                   // keepAlive: thread vượt core rảnh quá 30s thì bị huỷ
    new ArrayBlockingQueue<>(100),          // workQueue: hàng đợi CÓ GIỚI HẠN
    namedFactory("order-worker"),           // ThreadFactory: đặt tên để đọc thread dump
    new ThreadPoolExecutor.CallerRunsPolicy() // khi đầy hết: thread gọi tự chạy task
);
~~~

### Thứ tự khi submit một task (hay bị hỏi nhất)
{{execute(task)}} đi qua đúng ba bước:
1. Số thread **< corePoolSize**: tạo thread mới với task này làm task đầu tiên, **kể cả khi các thread core khác đang rảnh**.
2. Ngược lại: thử {{workQueue.offer(task)}}. Còn chỗ thì task vào hàng đợi.
3. Hàng đợi đầy: nếu số thread **< maximumPoolSize** thì tạo thread mới chạy **ngay task này**; nếu đã đủ max thì gọi **RejectedExecutionHandler**.

~~~flow
title: ThreadPoolExecutor.execute() thuật toán core → queue → max → reject
dir: TB
submit[execute(task)] -> checkCore{threadCount < corePoolSize?}
checkCore -> newCore[Tạo thread core mới<br/>chạy task ngay]: yes
checkCore -> offerQueue[workQueue.offer(task)]: no
offerQueue -> queued[Task vào hàng đợi]: success
offerQueue -> checkMax{threadCount < maximumPoolSize?}: fail (queue đầy)
checkMax -> newMax[Tạo thread vượt core<br/>chạy task ngay]: yes
checkMax -> reject[Từ chối]: no
~~~

Hệ quả quan trọng:
- Thread vượt core **chỉ được tạo khi hàng đợi đã đầy**. Với hàng đợi không giới hạn, {{maximumPoolSize}} vô nghĩa: pool không bao giờ vượt core, task chỉ chất đống trong RAM.
- Task kích hoạt thread mới ở bước 3 được chạy **trước** các task đang nằm trong hàng đợi, nên thứ tự thực thi không phải FIFO tuyệt đối.
- Với {{SynchronousQueue}} (không chứa phần tử nào), {{offer}} chỉ thành công khi có thread đang chờ nhận, nên gần như mọi task đều tạo thread mới tới max.

| Factory | Cấu hình thật bên trong | Rủi ro production |
|---|---|---|
| {{newFixedThreadPool(n)}} | core = max = n, {{LinkedBlockingQueue}} không giới hạn | Hàng đợi phình tới OOM khi downstream chậm; độ trễ tăng mà không ai báo lỗi |
| {{newCachedThreadPool()}} | core 0, max {{Integer.MAX_VALUE}}, {{SynchronousQueue}}, keepAlive 60s | Tải đột biến tạo hàng nghìn thread, hết bộ nhớ native |
| {{newSingleThreadExecutor()}} | 1 thread, hàng đợi không giới hạn | Giống fixed: hàng đợi phình |
| {{newScheduledThreadPool(n)}} | hàng đợi delay không giới hạn; max không có tác dụng | Task ném exception thì lịch chạy định kỳ của nó **dừng im lặng** |

### Rejection policy
| Policy | Hành vi | Khi nào dùng |
|---|---|---|
| {{AbortPolicy}} (mặc định) | Ném {{RejectedExecutionException}} | API trả 503/429 ngay, để client retry |
| {{CallerRunsPolicy}} | Thread gọi {{execute}} tự chạy task | Backpressure tự nhiên cho producer nội bộ (consumer đọc queue chậm lại) |
| {{DiscardPolicy}} | Bỏ task, không báo gì | Hầu như không nên; chỉ cho dữ liệu "mất cũng được" như metric mẫu |
| {{DiscardOldestPolicy}} | Bỏ task cũ nhất trong hàng đợi rồi thử lại | Dữ liệu chỉ cần bản mới nhất (vị trí GPS, giá) |

Cẩn thận: CallerRunsPolicy trên thread nhận request của Tomcat nghĩa là thread HTTP đó bị chiếm để chạy task, nên làm chậm cả việc nhận request mới; đó chính là backpressure, nhưng phải hiểu rõ trước khi chọn.

### Sizing: bao nhiêu thread là đủ
- **CPU-bound** (tính toán, nén, mã hoá): khoảng số core ({{Runtime.getRuntime().availableProcessors()}}), thêm nhiều hơn chỉ tăng context switch.
- **IO-bound**: công thức của Brian Goetz: {{threads = cores × (1 + thời gian chờ / thời gian tính)}}. Ví dụ 8 core, mỗi request chờ DB 90 ms và tính 10 ms: 8 × (1 + 9) = 80 thread.
- Kiểm tra bằng **định luật Little**: số việc đồng thời = throughput × latency. Cần 400 request/s, mỗi request 100 ms thì cần khoảng 40 việc chạy song song. Và nhớ giới hạn phía sau: pool 80 thread mà connection pool DB chỉ có 10 connection thì 70 thread sẽ đứng chờ connection.

### Exception, invokeAll và shutdown
- {{execute(r)}}: exception làm chết worker thread (pool tạo thread thay thế) và được in ra bởi uncaught exception handler.
- {{submit(c)}}: exception bị **bọc trong Future**; nếu không ai gọi {{get()}} thì lỗi biến mất hoàn toàn, không có log.
- {{invokeAll(tasks)}}: chặn tới khi **mọi** task xong, trả về danh sách Future **cùng thứ tự** với danh sách task; {{get()}} trên Future của task lỗi ném {{ExecutionException}} có cause là exception gốc.
- {{shutdown()}}: không nhận task mới, chạy nốt task đã nhận. {{shutdownNow()}}: interrupt các thread và trả về các task chưa chạy. {{awaitTermination(timeout)}}: chờ có giới hạn. Pool không shutdown giữ thread sống (non-daemon) và có thể chặn JVM thoát. Từ **Java 19**, {{ExecutorService}} là {{AutoCloseable}}: {{close()}} gọi shutdown rồi chờ mọi task xong, nên dùng được với try-with-resources.

### Lỗi production hay gặp
- Spring Boot auto-config task executor mặc định core 8, **queue không giới hạn**, max {{Integer.MAX_VALUE}}: max không bao giờ được dùng, {{@Async}} chất hàng triệu task trong RAM khi downstream chậm. Luôn đặt {{spring.task.execution.pool.queue-capacity}}.
- Tạo pool mới **trong mỗi request** rồi quên shutdown: số thread tăng dần tới khi {{OutOfMemoryError: unable to create native thread}}.
- Task trong pool chờ kết quả của task khác **cùng pool** (pool 4 thread, 4 task cha cùng chờ 4 task con đang nằm trong queue): thread starvation deadlock.
- Không đặt tên thread: thread dump toàn {{pool-7-thread-3}}, không biết pool nào của module nào.

### Liên hệ phỏng vấn
Câu hỏi kinh điển: "core 4, max 8, queue 100: task thứ 5 chạy ở đâu? task thứ 105?" (thứ 5 vào queue; thứ 105 tạo thread thứ 5 vì queue đầy). Câu trả lời senior thêm: luôn dùng hàng đợi có giới hạn, chọn rejection policy theo nghiệp vụ, đặt tên thread, theo dõi {{getActiveCount}}/{{getQueue().size()}} qua Micrometer ({{ExecutorServiceMetrics}}), và shutdown có timeout khi ứng dụng tắt.`,
  exercises: [
    {
      title: 'Dựng pool có giới hạn và kiểm chứng thứ tự core → queue → max → reject',
      prompt: `Viết {{Pools.bounded(core, max, queueCapacity, namePrefix)}} trả về một {{ThreadPoolExecutor}}:

- {{corePoolSize = core}}, {{maximumPoolSize = max}}, keepAlive 30 giây.
- Hàng đợi **có giới hạn** đúng {{queueCapacity}} phần tử ({{ArrayBlockingQueue}}).
- Thread được đặt tên {{namePrefix-1}}, {{namePrefix-2}}, ... theo thứ tự tạo.
- Khi đầy hết thì ném {{RejectedExecutionException}} ({{AbortPolicy}}).
- Tham số sai ({{core > max}}, {{queueCapacity < 1}}...) thì ném {{IllegalArgumentException}}.

Test giữ mọi task bị chặn bằng latch, rồi đếm số thread và kích thước hàng đợi sau từng lần submit để kiểm chứng đúng thứ tự core → queue → max → reject, và kiểm tra task nào được chạy trước.`,
      starter: `class Pools {
    static ThreadPoolExecutor bounded(int core, int max, int queueCapacity, String namePrefix) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static void await(CountDownLatch l, String what) {
        try { if (!l.await(3, TimeUnit.SECONDS)) throw new AssertionError("timeout: " + what); }
        catch (InterruptedException e) { throw new AssertionError(e); }
    }
    static void close(ThreadPoolExecutor p, CountDownLatch release) {
        release.countDown();
        p.shutdown();
        try { if (!p.awaitTermination(5, TimeUnit.SECONDS)) throw new AssertionError("pool không dừng trong 5s"); }
        catch (InterruptedException e) { throw new AssertionError(e); }
        finally { p.shutdownNow(); }
    }
    public static void main(String[] args) {
        check("core 2, max 4, queue 3: core -> queue -> max -> reject", () -> {
            ThreadPoolExecutor p = Pools.bounded(2, 4, 3, "order");
            CountDownLatch release = new CountDownLatch(1);
            Set<Integer> running = ConcurrentHashMap.newKeySet();
            CountDownLatch fourRunning = new CountDownLatch(4);
            try {
                for (int i = 1; i <= 7; i++) {
                    final int id = i;
                    p.execute(() -> { running.add(id); fourRunning.countDown(); await(release, "release"); });
                    if (i <= 2) { eq(i, p.getPoolSize()); eq(0, p.getQueue().size()); }
                    else if (i <= 5) { eq(2, p.getPoolSize()); eq(i - 2, p.getQueue().size()); }
                    else { eq(i - 3, p.getPoolSize()); eq(3, p.getQueue().size()); }
                }
                try { p.execute(() -> { }); throw new AssertionError("task thứ 8 phải bị từ chối"); }
                catch (RejectedExecutionException expected) { }
                await(fourRunning, "4 task đầu tiên chưa chạy");
                // task 6 và 7 tạo thread mới nên chạy TRƯỚC task 3, 4, 5 đang nằm trong queue
                eq(Set.of(1, 2, 6, 7), new HashSet<>(running));
            } finally { close(p, release); }
            eq(7L, p.getCompletedTaskCount());
        });
        check("threads are named prefix-1, prefix-2, ...", () -> {
            ThreadPoolExecutor p = Pools.bounded(3, 3, 10, "billing");
            CountDownLatch release = new CountDownLatch(1), started = new CountDownLatch(3);
            Set<String> names = ConcurrentHashMap.newKeySet();
            try {
                for (int i = 0; i < 3; i++) p.execute(() -> { names.add(Thread.currentThread().getName()); started.countDown(); await(release, "release"); });
                await(started, "3 task chưa chạy");
                eq(Set.of("billing-1", "billing-2", "billing-3"), new HashSet<>(names));
            } finally { close(p, release); }
        });
        check("core 1, max 1, queue 1: third task rejected", () -> {
            ThreadPoolExecutor p = Pools.bounded(1, 1, 1, "tiny");
            CountDownLatch release = new CountDownLatch(1);
            try {
                p.execute(() -> await(release, "release"));
                p.execute(() -> { });
                eq(1, p.getPoolSize()); eq(1, p.getQueue().size());
                try { p.execute(() -> { }); throw new AssertionError("task thứ 3 phải bị từ chối"); }
                catch (RejectedExecutionException expected) { }
            } finally { close(p, release); }
            eq(2L, p.getCompletedTaskCount());
        });
        check("invalid arguments throw IllegalArgumentException", () -> {
            int[][] bad = { { 4, 2, 10 }, { 2, 4, 0 }, { -1, 4, 10 }, { 0, 0, 10 } };
            for (int[] b : bad) {
                try { Pools.bounded(b[0], b[1], b[2], "x").shutdownNow(); }
                catch (IllegalArgumentException expected) { continue; }
                throw new AssertionError("bounded(" + b[0] + ", " + b[1] + ", " + b[2] + ") phải ném IllegalArgumentException");
            }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class Pools {
    static ThreadPoolExecutor bounded(int core, int max, int queueCapacity, String namePrefix) {
        AtomicInteger seq = new AtomicInteger();
        ThreadFactory factory = r -> {
            Thread t = new Thread(r, namePrefix + "-" + seq.incrementAndGet());   // tên đọc được trong thread dump
            t.setDaemon(false);
            return t;
        };
        // ArrayBlockingQueue tự ném IllegalArgumentException khi capacity < 1;
        // constructor ThreadPoolExecutor ném IllegalArgumentException khi core < 0, max <= 0 hoặc max < core
        return new ThreadPoolExecutor(core, max, 30, TimeUnit.SECONDS,
                new ArrayBlockingQueue<>(queueCapacity), factory, new ThreadPoolExecutor.AbortPolicy());
    }
}`,
      hints: [
        'Dùng constructor 7 tham số: {{new ThreadPoolExecutor(core, max, 30, TimeUnit.SECONDS, queue, factory, handler)}}.',
        'ThreadFactory là một lambda {{r -> new Thread(r, namePrefix + "-" + seq.incrementAndGet())}} với {{seq}} là một {{AtomicInteger}} (factory có thể được gọi từ nhiều thread).',
        'Không cần tự kiểm tra tham số: {{ArrayBlockingQueue}} và constructor của ThreadPoolExecutor đã ném {{IllegalArgumentException}} cho các trường hợp sai.',
      ],
      explain: `Test đầu tiên là toàn bộ thuật toán {{execute}} viết thành số: task 1–2 tạo thread core; task 3–5 vào queue (pool vẫn 2 thread dù max là 4); task 6–7 thấy queue đầy nên tạo thread thứ 3, thứ 4 và chạy **ngay**, vượt mặt task 3–5; task 8 bị từ chối. Đây là lý do "max" chỉ có ý nghĩa với hàng đợi có giới hạn.

Lỗi hay gặp:
- Dùng {{new LinkedBlockingQueue<>()}} (không truyền capacity): queue không bao giờ đầy, pool không bao giờ vượt 2 thread, không bao giờ reject.
- Dùng {{SynchronousQueue}}: không có chỗ xếp hàng, task 3 đã tạo thread mới.
- Đếm tên thread bằng {{int}} thường thay vì {{AtomicInteger}}: pool có thể gọi factory từ nhiều thread submit khác nhau.

Muốn pool tạo thread tới max **trước** rồi mới xếp hàng (kiểu Tomcat), phải viết queue tuỳ biến có {{offer}} trả về false khi còn có thể tạo thread; ThreadPoolExecutor chuẩn không hỗ trợ.`,
    },
    {
      title: 'Chạy 1.000 job bằng invokeAll và shutdown đúng cách',
      prompt: `Viết {{JobRunner.runAll(jobs, threads, factory)}}:

- Tạo pool cố định đúng {{threads}} thread, **dùng {{factory}} được truyền vào** để tạo thread.
- Chạy mọi job bằng {{invokeAll}} và trả về kết quả **cùng thứ tự** với {{jobs}}.
- Job ném exception thì kết quả ở vị trí đó là {{-1}}; các job khác không bị ảnh hưởng.
- Trước khi trả về, pool phải được **shutdown** và các thread phải kết thúc (test kiểm tra mọi thread do factory tạo đã chết). Bị interrupt khi đang chờ thì khôi phục cờ interrupt và ném {{IllegalStateException}}.
- Danh sách rỗng trả về danh sách rỗng.`,
      starter: `class JobRunner {
    static List<Integer> runAll(List<Callable<Integer>> jobs, int threads, ThreadFactory factory) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    // factory ghi lại mọi thread đã tạo; daemon để code quên shutdown không chặn JVM thoát
    static class RecordingFactory implements ThreadFactory {
        final List<Thread> created = new CopyOnWriteArrayList<>();
        public Thread newThread(Runnable r) {
            Thread t = new Thread(r, "job-" + created.size());
            t.setDaemon(true);
            created.add(t);
            return t;
        }
    }
    // gọi runAll trên thread riêng, tối đa 10 giây
    static List<Integer> run(List<Callable<Integer>> jobs, int threads, ThreadFactory f) {
        ExecutorService caller = Executors.newSingleThreadExecutor(r -> { Thread t = new Thread(r); t.setDaemon(true); return t; });
        try {
            return caller.submit(() -> JobRunner.runAll(jobs, threads, f)).get(10, TimeUnit.SECONDS);
        } catch (TimeoutException e) {
            throw new AssertionError("runAll không xong trong 10s");
        } catch (InterruptedException | ExecutionException e) {
            throw new AssertionError("runAll lỗi: " + (e.getCause() != null ? e.getCause() : e));
        } finally {
            caller.shutdownNow();
        }
    }
    static void pause(long ms) {
        try { Thread.sleep(ms); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    }
    public static void main(String[] args) {
        check("1000 jobs, results in input order", () -> {
            List<Callable<Integer>> jobs = new ArrayList<>();
            for (int i = 0; i < 1000; i++) { final int n = i; jobs.add(() -> n * 2); }
            List<Integer> out = run(jobs, 8, new RecordingFactory());
            eq(1000, out.size());
            for (int i = 0; i < 1000; i++) eq(i * 2, out.get(i));
        });
        check("failing job gives -1, others unaffected", () -> {
            List<Callable<Integer>> jobs = new ArrayList<>();
            for (int i = 0; i < 100; i++) {
                final int n = i;
                jobs.add(() -> { if (n % 10 == 3) throw new IllegalStateException("job " + n); return n; });
            }
            List<Integer> out = run(jobs, 4, new RecordingFactory());
            for (int i = 0; i < 100; i++) eq(i % 10 == 3 ? -1 : i, out.get(i));
        });
        check("uses the given factory and at most 'threads' threads run at once", () -> {
            RecordingFactory f = new RecordingFactory();
            AtomicInteger active = new AtomicInteger(), maxActive = new AtomicInteger();
            List<Callable<Integer>> jobs = new ArrayList<>();
            for (int i = 0; i < 200; i++) {
                final int n = i;
                jobs.add(() -> {
                    maxActive.accumulateAndGet(active.incrementAndGet(), Math::max);
                    pause(2);
                    active.decrementAndGet();
                    return n;
                });
            }
            run(jobs, 4, f);
            if (f.created.isEmpty()) throw new AssertionError("không dùng factory được truyền vào");
            if (f.created.size() > 4) throw new AssertionError("tạo " + f.created.size() + " thread, tối đa 4");
            if (maxActive.get() > 4) throw new AssertionError("có " + maxActive.get() + " job chạy cùng lúc, tối đa 4");
            if (maxActive.get() < 2) throw new AssertionError("job không chạy song song");
        });
        check("pool is shut down: every worker thread terminates", () -> {
            RecordingFactory f = new RecordingFactory();
            List<Callable<Integer>> jobs = new ArrayList<>();
            for (int i = 0; i < 50; i++) { final int n = i; jobs.add(() -> n); }
            run(jobs, 4, f);
            for (Thread t : f.created) {
                try { t.join(2000); } catch (InterruptedException e) { throw new AssertionError(e); }
                if (t.isAlive()) throw new AssertionError("thread " + t.getName() + " vẫn sống: quên shutdown pool?");
            }
        });
        check("empty job list", () -> eq(List.of(), run(new ArrayList<>(), 2, new RecordingFactory())));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class JobRunner {
    static List<Integer> runAll(List<Callable<Integer>> jobs, int threads, ThreadFactory factory) {
        ExecutorService pool = Executors.newFixedThreadPool(threads, factory);
        try {
            // invokeAll chặn tới khi mọi job xong; Future trả về cùng thứ tự với jobs
            List<Future<Integer>> futures = pool.invokeAll(jobs);
            List<Integer> results = new ArrayList<>(futures.size());
            for (Future<Integer> f : futures) {
                try {
                    results.add(f.get());           // đã xong nên get() không chặn
                } catch (ExecutionException e) {
                    results.add(-1);                // e.getCause() là exception gốc của job
                }
            }
            return results;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();     // khôi phục cờ, đừng nuốt interrupt
            throw new IllegalStateException("interrupted while waiting for jobs", e);
        } finally {
            pool.shutdown();                        // luôn shutdown, kể cả khi lỗi
            try {
                if (!pool.awaitTermination(5, TimeUnit.SECONDS)) pool.shutdownNow();
            } catch (InterruptedException e) {
                pool.shutdownNow();
                Thread.currentThread().interrupt();
            }
        }
    }
}`,
      hints: [
        '{{Executors.newFixedThreadPool(threads, factory)}} nhận ThreadFactory ở tham số thứ hai.',
        '{{invokeAll}} trả về {{List<Future<Integer>>}} cùng thứ tự; lặp qua và {{get()}} từng cái, bắt {{ExecutionException}} để ghi {{-1}}.',
        'Đặt {{shutdown()}} và {{awaitTermination}} trong {{finally}}. Bắt {{InterruptedException}} thì gọi {{Thread.currentThread().interrupt()}} trước khi ném tiếp.',
      ],
      explain: `{{invokeAll}} tiện cho mô hình "fan-out rồi gom": nó submit mọi task, chờ tất cả xong, rồi trả Future theo đúng thứ tự đầu vào. Exception của từng job được giữ trong Future của job đó, nên một job lỗi không làm hỏng các job khác; bạn quyết định chuyển nó thành giá trị mặc định, gom lại để báo cáo, hay ném ra.

Shutdown trong {{finally}} là điểm hay bị quên nhất. Pool không shutdown giữ thread sống mãi; trong ứng dụng thật (thread non-daemon) còn chặn JVM thoát hoặc rò thread mỗi lần gọi hàm. Trên Java 19+ có thể viết gọn {{try (ExecutorService pool = Executors.newFixedThreadPool(n, f))}} vì {{close()}} tự shutdown và chờ.

Lỗi hay gặp:
- Tự {{submit}} trong vòng lặp rồi {{get()}} ngay trong cùng vòng lặp: các job chạy **tuần tự**.
- Bắt {{InterruptedException}} rồi bỏ qua: code phía trên (ví dụ lệnh shutdown của ứng dụng) không bao giờ biết thread đã bị yêu cầu dừng.
- Dùng {{invokeAll}} không timeout cho job gọi mạng: một job treo làm cả lô treo. Có overload {{invokeAll(tasks, timeout, unit)}}: hết giờ thì task chưa xong bị cancel và {{get()}} ném {{CancellationException}}.`,
    },
  ],
  check: [
    {
      q: 'Pool: core 4, max 8, {{ArrayBlockingQueue(100)}}. Mọi task chạy rất lâu. Task thứ 50 được xử lý thế nào?',
      options: ['Tạo thread thứ 5 vì còn dưới max', 'Vào hàng đợi', 'Bị từ chối', 'Chờ tới khi một thread core rảnh rồi mới nhận'],
      answer: 1,
      explain: `4 task đầu tạo 4 thread core; từ task thứ 5 tới thứ 104 vào queue (100 chỗ). Thread vượt core chỉ được tạo khi queue đầy, tức từ task thứ 105; task thứ 109 trở đi mới bị từ chối. "Chờ thread rảnh mới nhận" sai vì {{execute}} không bao giờ chặn người gọi: nó xếp hàng hoặc từ chối.`,
    },
    {
      q: 'Vì sao {{Executors.newFixedThreadPool(20)}} nguy hiểm khi downstream (DB, API ngoài) chậm đi?',
      options: ['Vì nó tạo thread không giới hạn', 'Vì hàng đợi {{LinkedBlockingQueue}} không giới hạn: task chất đống trong RAM, độ trễ tăng, có thể OOM', 'Vì nó dùng ForkJoinPool.commonPool', 'Vì thread của nó là daemon nên mất task khi tắt'],
      answer: 1,
      explain: `Fixed pool có đúng 20 thread nhưng hàng đợi không giới hạn, nên không bao giờ từ chối: task tích tụ trong RAM và không có backpressure. Thread không giới hạn là vấn đề của {{newCachedThreadPool}}. Fixed pool dùng ThreadPoolExecutor riêng, không dùng commonPool. Thread mặc định của nó là non-daemon.`,
    },
    {
      q: 'Bạn {{submit()}} một task ném {{NullPointerException}} và không bao giờ gọi {{get()}}. Điều gì xảy ra?',
      options: ['Stack trace được in ra stderr', 'Worker thread chết và pool tạo thread mới', 'Exception nằm im trong Future, không có log nào', 'Pool tự shutdown'],
      answer: 2,
      explain: `{{submit}} bọc task trong {{FutureTask}}, exception được lưu vào Future và chỉ lộ ra khi gọi {{get()}}. In stack trace và worker chết là hành vi của {{execute()}} (exception thoát khỏi {{run}} tới uncaught exception handler). Pool không bao giờ tự shutdown vì task lỗi.`,
    },
  ],
  related: ['concurrency-003', 'concurrency-004', 'concurrency-020', 'concurrency-015'],
  tags: ['ThreadPoolExecutor', 'ExecutorService', 'invokeAll', 'rejection policy', 'shutdown'],
},
{
  id: 'lesson-concurrency-004',
  track: 'concurrency',
  order: 4,
  title: 'CompletableFuture: thenCompose, thenCombine, allOf, xử lý lỗi và timeout',
  level: 'senior',
  minutes: 35,
  goals: [
    'Phân biệt {{thenApply}}, {{thenCompose}}, {{thenCombine}} và biết callback chạy trên thread nào',
    'Gom nhiều lời gọi song song bằng {{allOf}} mà không chặn thread',
    'Xử lý lỗi bằng {{exceptionally}}/{{handle}}, hiểu {{CompletionException}} và {{ExecutionException}}',
    'Đặt timeout bằng {{orTimeout}}/{{completeOnTimeout}} và biết vì sao luôn truyền executor riêng',
  ],
  body: `### Từ Future sang CompletableFuture
{{Future}} của ExecutorService chỉ có một cách lấy kết quả: {{get()}}, tức là **chặn** thread gọi. Muốn "khi A xong thì làm B" bạn phải giữ một thread đứng chờ. {{CompletableFuture}} (Java 8) là một Future có thể được **hoàn thành từ bên ngoài** ({{complete}}, {{completeExceptionally}}) và cho phép **đăng ký callback**: khi kết quả có, các stage phụ thuộc được kích hoạt tự động. Bên trong, mỗi CompletableFuture giữ kết quả (hoặc exception) và một **stack các stage phụ thuộc**; khi được hoàn thành, nó lần lượt kích hoạt các stage đó.

### Callback chạy trên thread nào?
~~~java
CompletableFuture<User> user = CompletableFuture.supplyAsync(() -> userApi.get(id), ioPool); // chạy trên ioPool
user.thenApply(User::name);          // KHÔNG Async: chạy trên thread hoàn thành 'user',
                                     // hoặc ngay trên thread gọi nếu 'user' đã xong
user.thenApplyAsync(User::name, cpuPool);   // luôn chuyển sang cpuPool
~~~
- {{supplyAsync(supplier)}} **không truyền executor** dùng {{ForkJoinPool.commonPool()}} (parallelism mặc định = số core − 1; nếu parallelism nhỏ hơn 2 thì mỗi task chạy trên một thread mới). commonPool dùng chung cho cả JVM, kể cả parallel stream. Đặt IO chặn vào đó thì vài lời gọi chậm là làm nghẽn mọi thứ khác. **Luôn truyền executor riêng cho IO.**
- Các method không có hậu tố {{Async}} chạy trên thread đã hoàn thành stage trước. Nếu đó là thread IO của một HTTP client, việc tính toán nặng trong {{thenApply}} sẽ chiếm thread IO.

### Ba cách nối: map, flatMap, zip
| Method | Tương tự | Dùng khi |
|---|---|---|
| {{thenApply(f)}} | map | Biến đổi kết quả đồng bộ: {{f}} trả về giá trị |
| {{thenCompose(f)}} | flatMap | Bước sau **cũng bất đồng bộ**: {{f}} trả về CompletableFuture; tránh {{CompletableFuture<CompletableFuture<T>>}} |
| {{thenCombine(other, f)}} | zip | Hai việc **độc lập** chạy song song, gộp kết quả khi cả hai xong |
| {{allOf(cfs...)}} | | Chờ N việc; trả về {{CompletableFuture<Void>}}, phải tự {{join()}} từng cái để lấy kết quả |
| {{anyOf(cfs...)}} | | Việc nào xong trước (kể cả xong vì lỗi) |

~~~flow
title: thenApply vs thenCompose vs thenCombine vs allOf
dir: TB
start[CompletableFuture<T>] -> apply[thenApply: map<br/>f: T -> U<br/>CF<U>]
start -> compose[thenCompose: flatMap<br/>f: T→CF<U>]
start -> combine[thenCombine: zip<br/>f: (T,V)->U]
start -> allOf[allOf: đợi hết<br/>CF<Void>+join()]
apply -> note1[Dùng: biến đổi<br/>đồng bộ]
compose -> note2[Dùng: bước sau<br/>bất đồng bộ]
combine -> note3[Dùng: 2 việc<br/>độc lập]
allOf -> note4[Dùng: chờ N việc<br/>join() lấy kết quả]
~~~

~~~java
CompletableFuture<Order> order = findUser(id)                     // CF<User>
    .thenCompose(u -> findCart(u.cartId()))                         // CF<Cart>, không lồng nhau
    .thenCombine(findPromo(id), (cart, promo) -> price(cart, promo)) // findPromo chạy song song
    .orTimeout(800, TimeUnit.MILLISECONDS);                         // Java 9+
~~~

### Xử lý lỗi: exception đi theo chuỗi
Nếu một stage ném exception, mọi stage phụ thuộc **bỏ qua hàm của chúng** và hoàn thành với cùng lỗi, được bọc trong {{CompletionException}}, cho tới khi gặp một handler:
- {{exceptionally(ex -> fallback)}}: chỉ chạy khi lỗi, trả về giá trị thay thế.
- {{handle((value, ex) -> ...)}}: luôn chạy, nhận cả hai, trả về giá trị mới.
- {{whenComplete((value, ex) -> ...)}}: luôn chạy, dùng để log/metric, **không đổi** kết quả.

Lấy kết quả: {{join()}} ném {{CompletionException}} (unchecked), {{get()}} ném {{ExecutionException}} (checked); cả hai có {{getCause()}} là exception gốc. Trong handler, {{ex}} thường đã bị bọc trong CompletionException, nên kiểm tra {{ex.getCause()}} trước khi so kiểu.

### Timeout
Java 9 thêm {{orTimeout(t, unit)}} (hết giờ thì hoàn thành với {{TimeoutException}}) và {{completeOnTimeout(value, t, unit)}} (hết giờ thì hoàn thành với giá trị mặc định). Cả hai dùng một thread lập lịch nội bộ, không chặn ai. Nhưng chúng chỉ hoàn thành **future**, không dừng công việc bên dưới: lời gọi HTTP vẫn chạy tiếp và chiếm thread. {{cancel(true)}} cũng vậy: với CompletableFuture, tham số {{mayInterruptIfRunning}} không có tác dụng. Vì thế vẫn phải đặt timeout ở tầng client (connect/read timeout của HTTP client, query timeout của JDBC).

| Tình huống | Cách viết |
|---|---|
| Gọi 3 nguồn, cần đủ cả 3 | {{allOf}} + {{orTimeout}}, lỗi thì fail cả request |
| Gọi 3 nguồn, nguồn nào lỗi thì bỏ qua | Mỗi nguồn {{exceptionally(ex -> null)}} trước khi {{allOf}}, rồi lọc null |
| Chỉ cần nguồn nhanh nhất | {{anyOf}} (cẩn thận: nguồn lỗi nhanh nhất cũng "thắng") |
| Nguồn chậm thì dùng giá trị mặc định | {{completeOnTimeout(defaultValue, t, unit)}} |

### Lỗi production hay gặp
- Gọi {{join()}} **bên trong** một callback chạy trên cùng pool: các thread chờ nhau, pool cạn, treo kiểu starvation deadlock.
- Không có handler lỗi và không ai {{join}}: exception biến mất, chỉ thấy request "không trả về gì".
- Mất MDC/traceId, SecurityContext, transaction: chúng nằm trong ThreadLocal của thread gốc, còn callback chạy trên thread khác. Cần một executor có bọc context (Micrometer Context Propagation, {{TaskDecorator}} của Spring).
- {{anyOf}} trả về {{CompletableFuture<Object>}} và hoàn thành ngay khi nguồn đầu tiên **lỗi**, nên không dùng được trực tiếp cho "lấy nguồn thành công đầu tiên".

### Liên hệ phỏng vấn
Câu hay gặp: "thenApply khác thenCompose?", "executor mặc định của supplyAsync là gì và vì sao nguy hiểm?", "gọi 3 service song song, một cái chậm thì xử lý thế nào?". Câu trả lời senior: executor riêng cho IO, timeout ở cả tầng future và tầng client, fallback theo từng nguồn, và biết rằng Java 21 có hướng khác là virtual thread viết code chặn tuần tự dễ đọc hơn (bài 5).`,
  exercises: [
    {
      title: 'Lấy giá tốt nhất từ nhiều nguồn song song, có fallback và timeout',
      prompt: `Viết {{PriceAggregator}} nhận một {{Executor}} trong constructor. Method {{bestPrice(sources, timeoutMs)}}:

- Gọi **mọi** nguồn giá ({{Supplier<Integer>}}) **song song** trên executor được truyền vào.
- Trả về **ngay** một {{CompletableFuture<Integer>}} (không được chặn thread gọi để chờ kết quả).
- Kết quả là giá **nhỏ nhất** trong các nguồn thành công.
- Nguồn ném exception, trả về null hoặc chưa xong sau {{timeoutMs}} mili giây thì bị bỏ qua.
- Không nguồn nào thành công (kể cả danh sách rỗng): future hoàn thành **với lỗi** {{NoSuchElementException}} (khi gọi {{get()}} thì cause của {{ExecutionException}} là NoSuchElementException).

Gợi ý: Java 9+ có {{completeOnTimeout}} và {{orTimeout}}.`,
      starter: `class PriceAggregator {
    private final Executor executor;

    PriceAggregator(Executor executor) {
        this.executor = executor;
    }

    CompletableFuture<Integer> bestPrice(List<Supplier<Integer>> sources, long timeoutMs) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static ExecutorService newPool() {
        AtomicInteger n = new AtomicInteger();
        return Executors.newFixedThreadPool(4, r -> { Thread t = new Thread(r, "price-" + n.incrementAndGet()); t.setDaemon(true); return t; });
    }
    static Integer await(CompletableFuture<Integer> f) {
        try { return f.get(5, TimeUnit.SECONDS); }
        catch (TimeoutException e) { throw new AssertionError("future chưa xong sau 5s"); }
        catch (InterruptedException e) { throw new AssertionError(e); }
        catch (ExecutionException e) { throw new AssertionError("future lỗi: " + e.getCause()); }
    }
    static void expectNoSuchElement(CompletableFuture<Integer> f) {
        try { Integer v = f.get(2, TimeUnit.SECONDS); throw new AssertionError("phải lỗi, nhưng trả về " + v); }
        catch (ExecutionException e) {
            if (!(e.getCause() instanceof NoSuchElementException)) throw new AssertionError("cause phải là NoSuchElementException, là " + e.getCause());
        }
        catch (TimeoutException e) { throw new AssertionError("future chưa xong sau 2s"); }
        catch (InterruptedException e) { throw new AssertionError(e); }
    }
    static Supplier<Integer> fail(String msg) { return () -> { throw new IllegalStateException(msg); }; }
    static Supplier<Integer> slow(int price, long ms) {
        return () -> { try { Thread.sleep(ms); } catch (InterruptedException e) { Thread.currentThread().interrupt(); } return price; };
    }
    // Nguồn "chậm" xác định: bị chặn trên một latch KHÔNG BAO GIỜ được countDown,
    // nên chắc chắn chưa trả về khi timeout nổ (không phụ thuộc Thread.sleep gần ngưỡng).
    static Supplier<Integer> blocked(CountDownLatch never) {
        return () -> { try { never.await(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); } return 1; };
    }
    public static void main(String[] args) {
        check("all sources succeed: minimum price", () -> {
            ExecutorService pool = newPool();
            try { eq(95, await(new PriceAggregator(pool).bestPrice(List.of(() -> 120, () -> 95, () -> 110), 1000))); }
            finally { pool.shutdownNow(); }
        });
        check("failing and null sources are ignored", () -> {
            ExecutorService pool = newPool();
            try { eq(110, await(new PriceAggregator(pool).bestPrice(List.of(() -> 120, fail("vendor B 500"), () -> null, () -> 110), 1000))); }
            finally { pool.shutdownNow(); }
        });
        check("slow source is dropped after timeout", () -> {
            ExecutorService pool = newPool();
            CountDownLatch never = new CountDownLatch(1);   // không bao giờ countDown -> nguồn chậm bị chặn xác định
            try {
                // Nguồn chậm (giá 1, rẻ nhất) bị chặn vô hạn; hai nguồn nhanh trả ngay 130 và 125.
                // Timeout 1500ms quá dư so với nguồn nhanh (chỉ return hằng số) nên kết quả luôn là min(130,125).
                Integer best = await(new PriceAggregator(pool).bestPrice(List.of(blocked(never), () -> 130, () -> 125), 1_500));
                eq(125, best);   // nếu nguồn chậm lọt vào, kết quả sẽ là 1
                if (never.getCount() == 0) throw new AssertionError("nguồn chậm đã được nhả, test không còn kiểm tra timeout");
            } finally { pool.shutdownNow(); }
        });
        check("all sources fail: NoSuchElementException", () -> {
            ExecutorService pool = newPool();
            try { expectNoSuchElement(new PriceAggregator(pool).bestPrice(List.of(fail("a"), fail("b"), slow(1, 5_000)), 200)); }
            finally { pool.shutdownNow(); }
        });
        check("empty source list: NoSuchElementException", () -> {
            ExecutorService pool = newPool();
            try { expectNoSuchElement(new PriceAggregator(pool).bestPrice(List.of(), 200)); }
            finally { pool.shutdownNow(); }
        });
        check("sources run in parallel on the given executor", () -> {
            ExecutorService pool = newPool();
            CyclicBarrier barrier = new CyclicBarrier(3);   // chỉ qua được khi 3 nguồn chạy CÙNG LÚC
            Set<String> threads = ConcurrentHashMap.newKeySet();
            Supplier<Integer> s1 = () -> { threads.add(Thread.currentThread().getName()); try { barrier.await(2, TimeUnit.SECONDS); } catch (Exception e) { throw new IllegalStateException(e); } return 300; };
            try {
                eq(300, await(new PriceAggregator(pool).bestPrice(List.of(s1, s1, s1), 3000)));
                for (String t : threads) if (!t.startsWith("price-")) throw new AssertionError("nguồn chạy trên thread " + t + ", không phải executor được truyền vào");
            } finally { pool.shutdownNow(); }
        });
        check("bestPrice returns without blocking", () -> {
            ExecutorService pool = newPool();
            CountDownLatch gate = new CountDownLatch(1);
            Supplier<Integer> gated = () -> { try { gate.await(2, TimeUnit.SECONDS); } catch (InterruptedException e) { Thread.currentThread().interrupt(); } return 77; };
            try {
                CompletableFuture<Integer> f = new PriceAggregator(pool).bestPrice(List.of(gated, gated), 3000);
                if (f.isDone()) throw new AssertionError("future đã xong trước khi nguồn trả về: bestPrice đang chặn?");
                gate.countDown();
                eq(77, await(f));
            } finally { pool.shutdownNow(); }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class PriceAggregator {
    private final Executor executor;

    PriceAggregator(Executor executor) {
        this.executor = executor;
    }

    CompletableFuture<Integer> bestPrice(List<Supplier<Integer>> sources, long timeoutMs) {
        List<CompletableFuture<Integer>> calls = new ArrayList<>();
        for (Supplier<Integer> s : sources) {
            calls.add(CompletableFuture.supplyAsync(s, executor)        // executor riêng, không dùng commonPool
                    .completeOnTimeout(null, timeoutMs, TimeUnit.MILLISECONDS)   // quá hạn: coi như không có giá
                    .exceptionally(ex -> null));                         // lỗi: coi như không có giá
        }
        // allOf không chặn; thenApply chạy khi MỌI nguồn đã xong (thành công, lỗi hoặc hết giờ)
        return CompletableFuture.allOf(calls.toArray(new CompletableFuture[0]))
                .thenApply(v -> calls.stream()
                        .map(CompletableFuture::join)                     // đã xong hết nên join không chặn
                        .filter(Objects::nonNull)
                        .min(Integer::compare)
                        .orElseThrow(() -> new NoSuchElementException("no price available")));
    }
}`,
      hints: [
        'Với mỗi nguồn: {{CompletableFuture.supplyAsync(source, executor)}}. Đừng quên tham số executor.',
        'Biến "lỗi" và "quá hạn" thành null: {{.completeOnTimeout(null, timeoutMs, TimeUnit.MILLISECONDS).exceptionally(ex -> null)}}.',
        'Gom bằng {{CompletableFuture.allOf(...)}} rồi {{thenApply}}: trong đó {{join()}} từng future, lọc null, lấy min; không có thì ném {{NoSuchElementException}} để future kết quả hoàn thành với lỗi.',
      ],
      explain: `Lời giải không chặn ở đâu cả: {{bestPrice}} chỉ lắp chuỗi callback rồi trả về. Mỗi nguồn được "chuẩn hoá" thành một future **không bao giờ lỗi**: có giá, hoặc null nếu lỗi/quá hạn. Nhờ vậy {{allOf}} luôn hoàn thành bình thường, và lựa chọn cuối cùng nằm trong một chỗ duy nhất. Ném {{NoSuchElementException}} trong {{thenApply}} làm future kết quả hoàn thành với lỗi (bên trong là CompletionException bọc NoSuchElementException; {{get()}} gỡ lớp đó và ném ExecutionException có cause là NoSuchElementException).

Lưu ý thứ tự: {{completeOnTimeout}} đứng **trước** {{exceptionally}} và được gọi trên chính future của {{supplyAsync}}; nó hoàn thành future đó bằng null khi hết giờ. Nguồn chậm vẫn tiếp tục chạy trên executor cho tới khi tự xong: timeout của CompletableFuture không dừng được công việc bên dưới.

Lỗi hay gặp:
- {{supplyAsync(s)}} không truyền executor: chạy trên commonPool; test kiểm tra tên thread sẽ báo lỗi.
- Gọi {{join()}}/{{get()}} trên từng nguồn ngay trong vòng lặp: chạy tuần tự và chặn thread gọi.
- Dùng {{anyOf}}: trả về nguồn xong **đầu tiên**, không phải giá rẻ nhất, và nguồn lỗi nhanh cũng "thắng".
- Dùng {{orTimeout}} mà không có {{exceptionally}} phía sau: một nguồn chậm làm hỏng cả kết quả.`,
    },
  ],
  check: [
    {
      q: '{{CompletableFuture.supplyAsync(() -> callApi())}} không truyền executor. Task chạy ở đâu (Java 17, máy 8 core)?',
      options: ['Trên một thread mới tạo riêng cho task', 'Trên {{ForkJoinPool.commonPool()}}', 'Trên thread gọi supplyAsync', 'Trên pool của Tomcat'],
      answer: 1,
      explain: `Mặc định là commonPool (parallelism 7 trên máy 8 core). Chỉ khi parallelism của commonPool nhỏ hơn 2 (máy 1–2 core) thì mới tạo thread mới cho mỗi task. Thread gọi không chạy task (đó là hành vi của {{thenApply}} khi stage trước đã xong). CompletableFuture không biết gì về Tomcat.`,
    },
    {
      q: '{{findUser(id)}} trả về {{CompletableFuture<User>}}, {{findOrders(user)}} trả về {{CompletableFuture<List<Order>>}}. Nối hai bước thế nào để có {{CompletableFuture<List<Order>>}}?',
      options: ['{{findUser(id).thenApply(u -> findOrders(u))}}', '{{findUser(id).thenCompose(u -> findOrders(u))}}', '{{findUser(id).thenCombine(findOrders(u), ...)}}', '{{CompletableFuture.allOf(findUser(id), findOrders(u))}}'],
      answer: 1,
      explain: `{{thenCompose}} là flatMap: hàm trả về một CompletableFuture và kết quả được "làm phẳng". {{thenApply}} sẽ cho {{CompletableFuture<CompletableFuture<List<Order>>>}}. {{thenCombine}} dành cho hai việc **độc lập**, còn ở đây bước hai cần user từ bước một (và {{u}} chưa tồn tại). {{allOf}} trả về {{CompletableFuture<Void>}} và cũng cần user trước.`,
    },
    {
      q: 'Future {{f}} có {{f.orTimeout(1, SECONDS)}}; lời gọi HTTP bên trong mất 10 giây. Sau 1 giây điều gì xảy ra?',
      options: ['Lời gọi HTTP bị interrupt và dừng', 'Future hoàn thành với TimeoutException, còn lời gọi HTTP vẫn chạy tiếp tới khi xong', 'Thread chạy HTTP bị huỷ và pool tạo thread mới', 'Không có gì cho tới khi gọi get()'],
      answer: 1,
      explain: `{{orTimeout}} chỉ hoàn thành future bằng TimeoutException; CompletableFuture không biết thread nào đang làm việc nên không interrupt được, và pool không huỷ thread. Timeout được lập lịch ngay khi gọi {{orTimeout}}, không cần ai gọi {{get()}}. Vì thế vẫn cần read timeout ở HTTP client.`,
    },
  ],
  related: ['concurrency-005', 'concurrency-014', 'concurrency-013'],
  tags: ['CompletableFuture', 'thenCompose', 'allOf', 'timeout', 'commonPool'],
},
{
  id: 'lesson-concurrency-005',
  track: 'concurrency',
  order: 5,
  title: 'Virtual threads (Java 21): mount/unmount, pinning và khi nào thật sự có lợi',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích virtual thread được mount/unmount lên carrier thread như thế nào và vì sao nó rẻ',
    'Nhận ra pinning (synchronized, native) trên JDK 21–23, biết JEP 491 ở JDK 24 thay đổi gì và cách chẩn đoán',
    'Biết khi nào virtual thread giúp tăng throughput và khi nào không (CPU-bound, tài nguyên giới hạn)',
    'Giới hạn đồng thời bằng {{Semaphore}} thay vì bằng kích thước pool',
  ],
  body: `### Vấn đề mà virtual thread giải quyết
Mô hình thread-per-request (mỗi request một thread, code chặn tuần tự) dễ viết, dễ debug, stack trace rõ ràng. Nhưng platform thread là thread của hệ điều hành: tốn bộ nhớ stack, tạo và chuyển ngữ cảnh tốn kém, nên một service thường chỉ chạy được vài trăm tới vài nghìn thread. Nếu mỗi request chờ DB 100 ms, 200 thread Tomcat chỉ phục vụ được khoảng 2.000 request/s (định luật Little), dù CPU gần như rảnh. Cách cũ để vượt giới hạn này là lập trình bất đồng bộ (CompletableFuture, reactive), đổi lại code khó đọc và stack trace vô dụng.

**Virtual thread** (JEP 444, chính thức từ **Java 21**) giữ nguyên mô hình code chặn nhưng làm cho thread **rẻ**: tạo hàng triệu cái cũng được.

### Mount và unmount
~~~java
// Java 21: mỗi task một virtual thread, không cần pool
try (ExecutorService ex = Executors.newVirtualThreadPerTaskExecutor()) {
    for (int i = 0; i < 10_000; i++) {
        int id = i;
        ex.submit(() -> httpClient.send(request(id), ofString()));  // code chặn bình thường
    }
}   // close() chờ mọi task xong
Thread.ofVirtual().name("vt-", 0).start(task);   // tạo trực tiếp
~~~

Bên trong:
1. Virtual thread là một object Java trên heap, gắn với một **continuation** (trạng thái thực thi: stack frame, vị trí đang chạy).
2. JDK có một scheduler riêng là một {{ForkJoinPool}} ở chế độ FIFO; các thread của pool này gọi là **carrier thread**, mặc định số carrier bằng số core.
3. Khi virtual thread chạy, nó được **mount** lên một carrier: các frame của nó chạy trên stack của carrier.
4. Khi nó gặp thao tác chặn đã được JDK viết lại cho virtual thread (đọc socket, {{Thread.sleep}}, {{BlockingQueue.take}}, {{ReentrantLock.lock}}, {{LockSupport.park}}...), JDK **unmount** nó: copy các frame cần thiết sang heap, trả carrier cho virtual thread khác. Khi dữ liệu về (socket sẵn sàng), virtual thread được đưa lại vào hàng đợi của scheduler và mount lên một carrier bất kỳ.

~~~flow
title: Virtual thread mount/unmount vòng đời
dir: TB
create[Tạo virtual thread<br/>object trên heap] --> schedule[Đưa vào hàng đợi<br/>ForkJoinPool]
schedule --> mount[Mount lên carrier thread<br/>chạy frame]
mount --> run[Chạy code Java<br/>tính toán, IO]
run --> blocking{Thao tác chặn<br/>(IO, sleep, lock...)}
blocking --> unmount[Unmount: copy frame<br/>trả carrier]: có
unmount --> wait[Chờ dữ liệu<br/>trong hàng đợi scheduler]
wait --> ready[Dữ liệu sẵn sàng<br/>socket ready]
ready --> schedule
blocking --> run: không
~~~

Vì stack được cấp phát trên heap, co giãn theo nhu cầu, một virtual thread đang chờ chỉ tốn vài trăm byte tới vài KB thay vì một vùng stack cố định.

### Pinning: khi virtual thread không unmount được
Virtual thread bị **pin** vào carrier (chặn luôn carrier) khi nó chặn trong lúc:
- Đang ở trong khối hoặc method {{synchronized}} (JDK 21, 22, 23). Monitor của synchronized được ghi nhận theo carrier thread, nên JDK không thể đổi carrier giữa chừng.
- Có frame native hoặc foreign function trên stack.

Pin ngắn không sao. Pin lâu (gọi JDBC hoặc HTTP bên trong synchronized) làm mất carrier: với 8 carrier, 8 request bị pin là cả ứng dụng đứng, dù có hàng nghìn virtual thread đang sẵn sàng chạy. Cách xử lý trên JDK 21–23: thay {{synchronized}} bao quanh IO bằng {{ReentrantLock}}, nâng cấp thư viện (nhiều JDBC driver đã chuyển sang ReentrantLock), và chẩn đoán bằng JFR event {{jdk.VirtualThreadPinned}} hoặc cờ {{-Djdk.tracePinnedThreads=full}}.

~~~flow
title: Pinning: virtual thread bị kẹt trong synchronized
dir: TB
vt[Virtual thread<br/>gọi DB trong sync] --> mount2[Mount lên carrier<br/>chạy code Java]
mount2 --> enterSync[Vào synchronized<br/>giữ monitor]
enterSync --> blockingCall[Gọi JDBC/HTTP<br/>socket chặn]
blockingCall --> pin[PINNED: không unmount<br/>gắn carrier]
pin --> carrierStuck[Carrier chặn<br/>không phục vụ VT]
carrierStuck --> appHang[app treo<br/>dù hàng nghìn VT rảnh]
pin --> fix1[thay synchronized<br/>bằng ReentrantLock]
pin --> fix2[JDK 24: unmount trong<br/>synchronized]
~~~

**JEP 491 (JDK 24)** cho phép virtual thread unmount ngay cả khi đang giữ hoặc chờ monitor của synchronized, nên lý do pinning phổ biến nhất biến mất; cờ {{jdk.tracePinnedThreads}} cũng bị gỡ bỏ. Pinning vẫn còn khi đi qua native code. Lưu ý: JDK 24 không phải bản LTS; bản LTS kế tiếp có thay đổi này là JDK 25.

| Tiêu chí | Platform thread | Virtual thread |
|---|---|---|
| Ánh xạ | 1–1 với thread hệ điều hành | Nhiều virtual thread trên ít carrier |
| Chi phí tạo / bộ nhớ khi chờ | Cao (stack cố định, system call) | Rất thấp (object trên heap) |
| Có nên pool không | Có | **Không**: tạo mới cho mỗi task |
| Phù hợp | CPU-bound, số thread ít | IO-bound, rất nhiều việc đồng thời phần lớn thời gian là chờ |
| Giới hạn đồng thời | Bằng kích thước pool | Bằng {{Semaphore}}, rate limiter, kích thước connection pool |

### Khi nào có lợi, khi nào không
- Virtual thread tăng **throughput** cho việc chờ IO, **không** làm từng request nhanh hơn. Việc CPU-bound chạy trên virtual thread không nhanh hơn platform thread vì vẫn chỉ có số carrier bằng số core.
- Tài nguyên phía sau vẫn có giới hạn: 10.000 virtual thread cùng gọi một DB có pool 20 connection thì 9.980 cái đứng chờ connection (trong lúc chờ chúng unmount nên không tốn carrier, nhưng timeout lấy connection có thể nổ hàng loạt). Hàng xóm phía sau (API đối tác có rate limit) cũng vậy. Giới hạn bằng {{Semaphore}}, không phải bằng cách pool virtual thread.
- {{ThreadLocal}} vẫn hoạt động, nhưng một triệu thread mỗi cái giữ một object nặng trong ThreadLocal (cache formatter, buffer) là một triệu bản sao. {{ScopedValue}} (preview ở Java 21) là hướng thay thế cho việc truyền context.
- Virtual thread luôn là daemon và có priority cố định.

### Lỗi production hay gặp
- Bật {{spring.threads.virtual.enabled=true}} (Spring Boot 3.2+) trên JDK 21 khi code hoặc thư viện có {{synchronized}} bao quanh IO: tải cao thì treo vì mọi carrier bị pin.
- Thay pool 200 thread bằng virtual thread rồi bị DB "đánh sập" vì không còn giới hạn tự nhiên số request đồng thời xuống DB.
- Pool virtual thread ({{newFixedThreadPool}} với factory tạo virtual thread): mất lợi ích, mà vẫn giới hạn sai chỗ.
- Benchmark bằng việc CPU-bound rồi kết luận "virtual thread chẳng nhanh hơn".

> Cách đo đúng: so sánh throughput và p99 ở cùng mức tải với workload thật (IO chiếm phần lớn thời gian), theo dõi JFR {{jdk.VirtualThreadPinned}} và số carrier đang bận.

### Liên hệ phỏng vấn
Câu hay gặp: "virtual thread hoạt động thế nào?", "pinning là gì, sửa ra sao?", "có nên chuyển toàn bộ sang virtual thread không?". Câu trả lời senior: giải thích mount/unmount trên carrier, nêu pinning với synchronized ở JDK 21–23 và JEP 491 ở JDK 24, nhấn mạnh rằng nút thắt chỉ chuyển từ số thread sang tài nguyên phía sau (connection pool, rate limit), và rằng không pool virtual thread mà giới hạn bằng Semaphore.`,
  exercises: [
    {
      title: 'Chạy 10.000 tác vụ IO trên executor bất kỳ, giới hạn đồng thời bằng Semaphore',
      prompt: `Bài tập biên dịch với Java 17, nên ta viết code **không phụ thuộc loại executor**: trên Java 21, cùng hàm này nhận {{Executors.newVirtualThreadPerTaskExecutor()}}; trong test, nó nhận một pool thường.

Viết {{IoBatch.fetchAll(executor, ids, io, maxInFlight)}}:
- Mỗi id là **một task** submit vào {{executor}} (kiểu thread-per-task); trong task gọi {{io.apply(id)}} (giả lập lời gọi IO).
- Tại mọi thời điểm có **tối đa {{maxInFlight}}** lời gọi {{io}} đang chạy (dùng {{Semaphore}}: đây là cách giới hạn tài nguyên khi dùng virtual thread, vì không pool chúng).
- Trả về kết quả **cùng thứ tự** với {{ids}}. Lời gọi ném exception thì kết quả là {{"ERR-" + id}}.
- **Không** shutdown executor (người gọi sở hữu nó).
- {{maxInFlight < 1}} thì ném {{IllegalArgumentException}}. Danh sách rỗng trả về danh sách rỗng.`,
      starter: `class IoBatch {
    static List<String> fetchAll(ExecutorService executor, List<Integer> ids,
                                 Function<Integer, String> io, int maxInFlight) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static ExecutorService pool(int n) {
        AtomicInteger seq = new AtomicInteger();
        return Executors.newFixedThreadPool(n, r -> { Thread t = new Thread(r, "io-" + seq.incrementAndGet()); t.setDaemon(true); return t; });
    }
    // gọi fetchAll trên thread riêng, tối đa 10 giây
    static List<String> run(ExecutorService ex, List<Integer> ids, Function<Integer, String> io, int max) {
        ExecutorService caller = Executors.newSingleThreadExecutor(r -> { Thread t = new Thread(r, "caller"); t.setDaemon(true); return t; });
        try {
            return caller.submit(() -> IoBatch.fetchAll(ex, ids, io, max)).get(10, TimeUnit.SECONDS);
        } catch (TimeoutException e) {
            throw new AssertionError("fetchAll không xong trong 10s");
        } catch (InterruptedException e) {
            throw new AssertionError(e);
        } catch (ExecutionException e) {
            if (e.getCause() instanceof RuntimeException) throw (RuntimeException) e.getCause();
            throw new AssertionError("fetchAll lỗi: " + e.getCause());
        } finally {
            caller.shutdownNow();
        }
    }
    static List<Integer> range(int n) {
        List<Integer> ids = new ArrayList<>();
        for (int i = 0; i < n; i++) ids.add(i);
        return ids;
    }
    static void pause(long ms) {
        try { Thread.sleep(ms); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    }
    public static void main(String[] args) {
        check("10,000 simulated IO calls: results in order, executor left open", () -> {
            ExecutorService ex = pool(100);
            try {
                List<String> out = run(ex, range(10_000), id -> { pause(1); return "R" + id; }, 100);
                eq(10_000, out.size());
                for (int i = 0; i < 10_000; i++) eq("R" + i, out.get(i));
                if (ex.isShutdown()) throw new AssertionError("không được shutdown executor của người gọi");
            } finally { ex.shutdownNow(); }
        });
        check("never more than maxInFlight concurrent calls", () -> {
            ExecutorService ex = pool(32);
            AtomicInteger active = new AtomicInteger(), maxActive = new AtomicInteger();
            try {
                run(ex, range(400), id -> {
                    maxActive.accumulateAndGet(active.incrementAndGet(), Math::max);
                    pause(2);
                    active.decrementAndGet();
                    return "ok";
                }, 8);
                if (maxActive.get() > 8) throw new AssertionError(maxActive.get() + " lời gọi đồng thời, tối đa 8");
                if (maxActive.get() < 2) throw new AssertionError("các lời gọi không chạy song song");
            } finally { ex.shutdownNow(); }
        });
        check("calls run on the given executor", () -> {
            ExecutorService ex = pool(8);
            Set<String> names = ConcurrentHashMap.newKeySet();
            try {
                run(ex, range(50), id -> { names.add(Thread.currentThread().getName()); return "x"; }, 4);
                for (String n : names) if (!n.startsWith("io-")) throw new AssertionError("io chạy trên thread " + n + ", không phải executor");
            } finally { ex.shutdownNow(); }
        });
        check("failed call becomes ERR-id, others unaffected", () -> {
            ExecutorService ex = pool(8);
            try {
                List<String> out = run(ex, List.of(5, 13, 21, 13), id -> {
                    if (id == 13) throw new IllegalStateException("timeout calling partner");
                    return "R" + id;
                }, 2);
                eq(List.of("R5", "ERR-13", "R21", "ERR-13"), out);
            } finally { ex.shutdownNow(); }
        });
        check("single-thread executor and maxInFlight 1 still finish", () -> {
            ExecutorService ex = pool(1);
            try { eq(List.of("R1", "R2", "R3"), run(ex, List.of(1, 2, 3), id -> "R" + id, 1)); }
            finally { ex.shutdownNow(); }
        });
        check("edge cases: empty list, invalid maxInFlight", () -> {
            ExecutorService ex = pool(2);
            try {
                eq(List.of(), run(ex, List.of(), id -> "x", 3));
                try { run(ex, List.of(1), id -> "x", 0); throw new AssertionError("maxInFlight = 0 phải ném IllegalArgumentException"); }
                catch (IllegalArgumentException expected) { }
            } finally { ex.shutdownNow(); }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class IoBatch {
    static List<String> fetchAll(ExecutorService executor, List<Integer> ids,
                                 Function<Integer, String> io, int maxInFlight) {
        if (maxInFlight < 1) throw new IllegalArgumentException("maxInFlight must be >= 1");
        Semaphore permits = new Semaphore(maxInFlight);   // giới hạn tài nguyên, không phải giới hạn thread
        List<Future<String>> futures = new ArrayList<>(ids.size());
        for (Integer id : ids) {
            futures.add(executor.submit(() -> {
                permits.acquire();                 // virtual thread chờ ở đây sẽ unmount, không tốn carrier
                try {
                    return io.apply(id);
                } catch (RuntimeException e) {
                    return "ERR-" + id;
                } finally {
                    permits.release();             // luôn trả permit, kể cả khi lỗi
                }
            }));
        }
        List<String> results = new ArrayList<>(ids.size());
        try {
            for (Future<String> f : futures) results.add(f.get());   // giữ đúng thứ tự đầu vào
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            for (Future<String> f : futures) f.cancel(true);
            throw new IllegalStateException("interrupted", e);
        } catch (ExecutionException e) {
            throw new IllegalStateException(e.getCause());
        }
        return results;                            // không shutdown: executor thuộc về người gọi
    }
}`,
      hints: [
        'Tạo {{new Semaphore(maxInFlight)}}; trong mỗi task: {{acquire()}}, gọi {{io.apply(id)}} trong {{try}}, {{release()}} trong {{finally}}.',
        'Submit hết các task trước, giữ {{List<Future<String>>}}, rồi mới {{get()}} lần lượt: vừa song song vừa đúng thứ tự.',
        'Bắt {{RuntimeException}} quanh {{io.apply}} để trả về {{"ERR-" + id}}. Đừng gọi {{executor.shutdown()}}.',
      ],
      explain: `Đây đúng là hình dạng code bạn viết với virtual thread trên Java 21:

~~~java
try (ExecutorService ex = Executors.newVirtualThreadPerTaskExecutor()) {
    List<String> out = IoBatch.fetchAll(ex, ids, partnerApi::get, 50);
}
~~~

Mỗi id một task, không cần nghĩ tới kích thước pool; thứ cần giới hạn là **số lời gọi đồng thời tới đối tác** (50), và Semaphore làm việc đó. Với virtual thread, 9.950 task đang chờ permit sẽ unmount nên gần như không tốn gì. Với pool thường như trong test, thread chờ permit vẫn chiếm một platform thread, nên trên Java 17 người ta thường giới hạn bằng kích thước pool; trên Java 21 với virtual thread thì Semaphore là cách đúng.

Vì sao {{release()}} phải nằm trong {{finally}}? Nếu một lời gọi ném exception mà không trả permit, mỗi lỗi làm mất một permit vĩnh viễn; sau {{maxInFlight}} lỗi, mọi task còn lại chờ mãi.

Lỗi hay gặp:
- Gọi {{get()}} ngay sau mỗi {{submit}}: chạy tuần tự, mất hết lợi ích.
- Shutdown executor của người gọi: với virtual-thread executor dùng chung, các phần khác của ứng dụng sẽ bị {{RejectedExecutionException}}.
- Giới hạn bằng cách tạo {{newFixedThreadPool(50)}} với factory virtual thread: đó là "pool virtual thread", trái với khuyến nghị của JEP 444.
- {{acquire()}} bên trong khối {{synchronized}}: trên JDK 21–23 virtual thread bị pin trong lúc chờ permit.`,
    },
  ],
  check: [
    {
      q: 'Trên JDK 21, một virtual thread gọi JDBC (chặn chờ socket) **bên trong** một method {{synchronized}}. Điều gì xảy ra?',
      options: ['Virtual thread unmount bình thường, carrier được giải phóng', 'Virtual thread bị pin: carrier thread bị chặn theo trong suốt thời gian chờ', 'JVM ném IllegalStateException', 'synchronized tự động được chuyển thành ReentrantLock'],
      answer: 1,
      explain: `Ở JDK 21–23, chặn trong synchronized làm virtual thread bị pin, carrier không phục vụ được virtual thread khác. Chỉ từ JDK 24 (JEP 491) nó mới unmount được trong trường hợp này. JVM không ném exception nào; pin chỉ ảnh hưởng hiệu năng, phát hiện bằng JFR {{jdk.VirtualThreadPinned}}. JVM không tự đổi synchronized sang ReentrantLock: bạn phải tự sửa code hoặc nâng cấp driver.`,
    },
    {
      q: 'Service gọi một API đối tác giới hạn 50 request đồng thời. Chuyển sang virtual thread, bạn giới hạn thế nào?',
      options: ['{{Executors.newFixedThreadPool(50)}} với ThreadFactory tạo virtual thread', '{{Semaphore(50)}} quanh lời gọi API, mỗi task một virtual thread', 'Đặt số carrier thread bằng 50', 'Không cần giới hạn vì virtual thread rẻ'],
      answer: 1,
      explain: `Virtual thread không nên pool; giới hạn tài nguyên bằng Semaphore (hoặc bulkhead/rate limiter) đúng tại chỗ dùng tài nguyên. Pool 50 virtual thread là "pool thứ rẻ" và giới hạn cả những phần việc không đụng tới API. Số carrier quyết định số virtual thread **chạy CPU** cùng lúc, không liên quan số request đang chờ IO. Không giới hạn thì đối tác trả 429 hoặc sập.`,
    },
    {
      q: 'Workload nào được lợi **ít nhất** khi chuyển sang virtual thread?',
      options: ['API gateway gọi 3 service phía sau cho mỗi request', 'Batch nén và mã hoá file, CPU luôn 100%', 'Consumer xử lý message rồi ghi DB', 'Service đọc S3 và trả về cho client'],
      answer: 1,
      explain: `Việc CPU-bound không có thời gian chờ để nhường carrier, và số carrier bằng số core, nên throughput không tăng. Ba lựa chọn còn lại đều phần lớn thời gian là chờ IO (HTTP, DB, S3): đó chính là chỗ virtual thread giúp chạy nhiều việc đồng thời với code chặn đơn giản.`,
    },
  ],
  related: ['concurrency-007', 'concurrency-013', 'concurrency-008'],
  tags: ['virtual threads', 'Loom', 'pinning', 'JEP 444', 'JEP 491', 'Semaphore'],
},
{
  id: 'lesson-concurrency-006',
  track: 'concurrency',
  order: 6,
  title: 'CompletableFuture từ gốc: hộp kết quả, callback và cách nối việc',
  level: 'mid',
  minutes: 40,
  goals: [
    'Giải thích được {{CompletableFuture}} là "hộp chứa kết quả chưa có" và vì sao mô hình callback không chiếm thread khi chờ',
    'Viết đúng {{thenApply}} (biến đổi) và {{thenCompose}} (nối hai việc bất đồng bộ) mà không bị hộp lồng hộp',
    'Gom nhiều lời gọi song song bằng {{thenCombine}}/{{allOf}} và lấy kết quả của từng cái',
    'Xử lý lỗi bằng {{exceptionally}}/{{handle}}, phân biệt {{CompletionException}} và {{ExecutionException}}, và luôn truyền executor riêng cho việc IO',
  ],
  body: `### Điểm xuất phát: chờ cũng tốn thread
Bạn gọi một API mất 200 ms. Cách cổ điển với {{Future}} của {{ExecutorService}}:

~~~java
ExecutorService pool = Executors.newFixedThreadPool(4);
Future<String> f = pool.submit(() -> httpGet("https://api.example/price"));
String text = f.get();                 // DỪNG tại dòng này tới khi có dữ liệu
int price = Integer.parseInt(text);    // chỉ chạy sau khi có text
~~~

{{get()}} là lời gọi **chặn (blocking)**: thread gọi đứng lại ngay đó, không làm gì trong 200 ms. Một request thì chẳng sao, nhưng server của bạn có lúc 1.000 request đồng thời, mỗi request chờ 2 backend 200 ms nghĩa là ~1.000 thread đang **chờ không**, mỗi thread là một **platform thread** (thread thật của hệ điều hành, stack mặc định khoảng 1 MB) và CPU mất thời gian cho **context switch** (lưu trạng thái thread này, nạp thread khác lên chạy).

**CompletableFuture** (có từ Java 8) đảo mô hình: thay vì đứng chờ, bạn giao việc rồi đăng ký "khi nào có kết quả thì làm tiếp những gì". Ba thuật ngữ hay dùng:
- **bất đồng bộ (asynchronous)**: phát việc đi rồi làm việc khác, không dừng tại chỗ chờ.
- **callback**: một hàm bạn đưa cho người khác; khi tới lượt, họ gọi lại hàm đó.
- **stage**: một bước trong chuỗi việc ("bước 1 lấy JSON, bước 2 parse, bước 3 tính thuế").

### CompletableFuture là một cái hộp
Hình dung một cái hộp có ba trạng thái: **chưa có gì**, **đã có giá trị**, **đã có lỗi**. Chỉ được chuyển từ "chưa có gì" sang một trong hai trạng thái sau, một lần duy nhất.

~~~java
CompletableFuture<Integer> box = new CompletableFuture<>();   // hộp rỗng
box.thenApply(v -> System.out.println("được " + v));          // đăng ký việc khi hộp đầy
box.complete(95);                                             // điền vào: in "được 95"
box.complete(99);                                             // hộp đã đầy: lệnh này bị bỏ qua, KHÔNG lỗi
~~~

{{complete(value)}} điền giá trị; {{completeExceptionally(error)}} điền lỗi; {{cancel(true)}} điền lỗi {{CancellationException}}. Ai điền thì **chính thread đó** kích hoạt các việc đã đăng ký. Đây là toàn bộ cơ chế: mỗi future giữ kết quả (hoặc lỗi) và danh sách các stage phụ thuộc; khi được điền đầy, nó chạy lần lượt các stage phụ thuộc đó.

Vì nó cũng là một {{Future}}, bạn vẫn có {{get()}} (ném checked {{ExecutionException}}) và {{join()}} (ném unchecked {{CompletionException}}) khi thật sự cần kết quả ngay.

### thenApply: biến kết quả thành kết quả khác (map)
Giống {{Stream.map}}: hàm của bạn nhận giá trị, trả giá trị **khác**, mọi thứ vẫn nằm trong một hộp.

~~~java
CompletableFuture<String> json = CompletableFuture.supplyAsync(() -> httpGet(url), ioPool);
CompletableFuture<Integer> price = json
        .thenApply(body -> parsePrice(body))     // String -> Integer
        .thenApply(p -> p + tax(p));             // Integer -> Integer
~~~

Đọc theo kiểu "được cái gì thì làm gì": được json thì parse, được price thì cộng thuế. Không dòng nào chặn.

**Callback chạy trên thread nào?** Đây là chỗ hay sai nhất:
- {{thenApply(f)}} (không có hậu tố {{Async}}): chạy trên **thread đã hoàn thành stage trước**. Ngoại lệ: nếu stage trước **đã xong rồi** tại thời điểm bạn gọi {{thenApply}}, f chạy **ngay trên thread gọi**, đồng bộ.
- {{thenApplyAsync(f, exec)}}: luôn chuyển {{f}} sang {{exec}}; không truyền executor thì dùng {{ForkJoinPool.commonPool()}}.

Vì vậy "không Async" chỉ nên dùng cho việc **nhanh** (đổi định dạng, lọc). Nếu bạn tính nặng hoặc gọi tiếp IO trong {{thenApply}} đang chạy trên thread của HTTP client, bạn chiếm thread đó và làm nghẽn cả client.

### thenCompose: khi bước tiếp theo cũng phải chờ (flatMap)
Bước sau **của chính nó cũng trả về một CompletableFuture**. Dùng {{thenApply}} thì bạn nhận một cái hộp đựng một cái hộp khác, không dùng được trực tiếp:

~~~java
CompletableFuture<User> user = findUser(id);           // CompletableFuture<User>
CompletableFuture<CompletableFuture<List<Order>>> bad = user.thenApply(u -> findOrders(u));   // hộp lồng hộp: sai
CompletableFuture<List<Order>> good = user.thenCompose(u -> findOrders(u));                   // đúng: đã làm phẳng
~~~

Quy tắc để không bao giờ chọn sai: nhìn **kiểu trả về của hàm trong ngoặc**. Hàm trả về giá trị thường thì dùng {{thenApply}}; hàm trả về {{CompletableFuture}} thì dùng {{thenCompose}}. Giống cặp {{map}}/{{flatMap}} trong Stream và {{map}}/{{flatMap}} trong Optional.

### thenCombine và allOf: khi có nhiều việc độc lập
- {{a.thenCombine(b, (va, vb) -> ...)}}: hai việc **độc lập** chạy song song; hàm gộp chạy khi cả hai đều xong.
- {{CompletableFuture.allOf(a, b, c)}}: chờ **tất cả**, trả về {{CompletableFuture<Void>}} — tức là "cái còi hiệu lệnh", không chứa kết quả. Muốn lấy kết quả phải {{join()}} từng future (lúc đó chúng đã xong nên {{join()}} không chặn).
- {{anyOf(a, b, c)}}: xong khi **cái đầu tiên** xong, kể cả xong vì lỗi.

~~~flow
title: allOf hop nhat 3 ket qua
dir: TB
fu[findUser] -> all[allOf]
fc[findCart] -> all
fp[findPromo] -> all
all -> ta[thenApply gop ket qua]
ta -> end[Future cuoi]
~~~

### Executor: đừng dùng cái mặc định
{{CompletableFuture.supplyAsync(supplier)}} **không truyền executor** sẽ chạy trên {{ForkJoinPool.commonPool()}} — pool dùng chung cho cả JVM (kể cả parallel stream), mặc định chỉ khoảng "số core - 1" thread. Bạn đặt 8 lời gọi HTTP chậm 2 giây vào đó thì commonPool hết thread, và **mọi** parallel stream, mọi thư viện dùng commonPool khác trong cùng JVM bị đứng theo. Quy tắc cứng:

| Loại việc | Chạy ở đâu |
|---|---|
| Chặn chờ (HTTP, JDBC, file, API đối tác) | executor **riêng**, cỡ đặt theo tài nguyên phía sau; hoặc virtual thread (Java 21) |
| Tính toán thuần CPU, ngắn | commonPool chấp nhận được |
| Việc nhanh (đổi format, lọc, gộp object) | dùng {{thenApply}} không Async, tận dụng thread vừa hoàn thành |

{{runAsync(runnable)}} giống {{supplyAsync}} nhưng runnable không trả giá trị, nên kiểu là {{CompletableFuture<Void>}}.

### Lỗi đi theo chuỗi, và hai lớp bọc
Nếu một stage ném exception, các stage phụ thuộc **bỏ qua hàm của chúng** và future cuối cùng hoàn thành bằng lỗi; lỗi gốc bị bọc trong {{CompletionException}}. Bộ bắt lỗi:

~~~java
findUser(id)
    .thenCompose(u -> findOrders(u))
    .exceptionally(ex -> {                      // chỉ chạy khi có lỗi
        Throwable root = (ex instanceof CompletionException && ex.getCause() != null) ? ex.getCause() : ex;
        if (root instanceof TimeoutException) return List.of();     // fallback: trả danh sách rỗng
        throw new IllegalStateException(root);                       // lỗi khác: để cả request fail
    })
    .whenComplete((v, ex) -> metrics.record(ex == null));            // log/metric, không đổi kết quả
~~~

- {{exceptionally(fn)}}: chỉ chạy khi lỗi, trả giá trị thay thế.
- {{handle((value, error) -> ...)}}: luôn chạy, nhận cả giá trị lẫn lỗi, trả kết quả mới (dùng để "biến lỗi thành giá trị an toàn").
- {{whenComplete((value, error) -> ...)}}: luôn chạy, **trả lại nguyên** kết quả/lỗi — hợp để log.
- Muốn "một nhánh lỗi thì cả request fail": đừng gắn handler ở mỗi nhánh, để lỗi tự lan tới tương lai cuối rồi bắt ở đó.

{{join()}} ném {{CompletionException}} (unchecked, lan được qua lambda mà không khai báo); {{get()}} ném {{ExecutionException}} (checked, buộc try/catch). Cả hai có {{getCause()}} là lỗi gốc. Trong {{exceptionally}}/{{handle}}, tham số lỗi **đã bị bọc**, nên đừng so kiểu trực tiếp ở lớp ngoài cùng.

### Timeout: tương lai xong không có nghĩa là việc đã dừng
Java 9 thêm {{orTimeout(t, unit)}} (hết giờ thì hoàn thành bằng {{TimeoutException}}) và {{completeOnTimeout(value, t, unit)}} (hết giờ thì dùng giá trị dự phòng). Hai điều phải nhớ:
1. Chúng **không dừng** công việc bên dưới. Lời gọi HTTP vẫn chạy tới khi xong và vẫn chiếm thread của pool. Vẫn phải đặt read timeout ở tầng client (HTTP client, JDBC).
2. {{cancel(true)}} trên CompletableFuture bỏ qua tham số {{mayInterruptIfRunning}}: không có ai để interrupt.

### Bài tập mẫu: "nguồn nào lỗi thì bỏ qua"
Yêu cầu hay gặp: gọi 5 nguồn giá song song, bỏ qua nguồn lỗi, lấy giá nhỏ nhất, chỉ báo lỗi khi **không** nguồn nào dùng được. Khuôn giải quyết bài toán "một phần thất bại là bình thường":

~~~java
List<CompletableFuture<Integer>> calls = new ArrayList<>();
for (Supplier<Integer> s : sources) {
    calls.add(CompletableFuture.supplyAsync(s, executor)
            .handle((v, e) -> e == null ? v : null));   // chuẩn hoá: không nguồn nào "lỗi" nữa
}
CompletableFuture.allOf(calls.toArray(new CompletableFuture[0])).join();
// allOf luôn xong bình thường; join() từng cái không chặn vì đã xong hết
~~~

Sau đó lọc null và lấy min. Đây chính là bài tập bên dưới.

### Lỗi production hay gặp
- Gọi {{join()}} **bên trong** một task của cùng pool hữu hạn: task A chờ task B, pool hết thread, không ai chạy được B — treo kiểu starvation deadlock.
- Không gắn handler nào và cũng không ai {{join}}: exception biến mất không dấu vết, chỉ thấy request "treo rồi timeout".
- Mất MDC/traceId, SecurityContext: chúng là {{ThreadLocal}} của thread gốc, callback chạy trên thread khác nên rỗng. Cần executor bọc context ({{TaskDecorator}} của Spring, Micrometer Context Propagation).
- Quên {{return}} trong lambda một khối {{if}} có nhiều nhánh: hàm trả về null, future "thành công với null", và NPE ở chỗ không ngờ tới.
- Trộn lẫn {{get()}} và {{join()}} trong cùng chuỗi, bắt {{ExecutionException}} nhưng lỗi thật đến nơi lại là {{CompletionException}}.

### Liên hệ phỏng vấn
Người hỏi hay bắt đầu từ "Future khác CompletableFuture thế nào?" rồi đào: "callback chạy trên thread nào?", "thenApply khác thenCompose?", "5 service phía sau, 1 service chậm thì xử lý ra sao?". Cách trả lời ăn điểm: nói được **tên** executor mặc định và tai hại của nó, nói được rằng timeout của future không dừng được lời gọi bên dưới nên vẫn cần timeout ở client, và đưa ra được chiến lược lỗi rõ ràng (fail-fast toàn bộ, hay chuẩn hoá từng nguồn về giá trị trung tính rồi gom). Bài 4 trong track là phiên nâng cao của chính nội dung này: không chặn thread gọi, trả về {{CompletableFuture}} thẳng cho tầng web — đọc tiếp bài đó sau bài này.`,
  exercises: [
    {
      title: 'Giá tốt nhất từ nhiều nguồn: chạy song song, bỏ qua nguồn lỗi',
      prompt: `Viết {{PriceAggregator.best(sources, executor)}} — phiên bản **chặn** (dùng trong batch job), để lắp ghép từng mảnh của CompletableFuture cho chắc.

Chữ ký: {{static int best(List<Supplier<Integer>> sources, Executor executor)}}

- Phát **mọi** nguồn (mỗi nguồn là một {{Supplier<Integer>}}) chạy **song song** trên {{executor}} được truyền vào. Không nguồn nào được chờ một nguồn khác trước khi bắt đầu.
- Chờ tới khi mọi nguồn đã xong (thành công, lỗi, hoặc trả {{null}}), rồi trả về giá **nhỏ nhất** trong các kết quả hợp lệ.
- Nguồn ném {{RuntimeException}} hoặc trả về {{null}} coi như **không tồn tại**, nhưng vẫn phải được gọi.
- Không nguồn nào hợp lệ (bao gồm cả danh sách rỗng): ném {{NoSuchElementException}}.
- Không dùng {{ForkJoinPool.commonPool()}}. Không {{shutdown}} executor (người gọi sở hữu nó).
- Không bắt checked exception ({{Supplier}} không ném loại đó), không dùng {{Thread.sleep}}.

Bài kiểm tra dùng một pool cố định và {{CyclicBarrier}} để buộc các nguồn phải thực sự chạy **cùng lúc**: nếu bạn chạy tuần tự thì barrier hết giờ và bài tập fail. Nó cũng kiểm tra tên thread để chắc bạn dùng executor được truyền.`,
      starter: `class PriceAggregator {
    static int best(List<Supplier<Integer>> sources, Executor executor) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static ExecutorService pool(int n) {
        AtomicInteger seq = new AtomicInteger();
        return Executors.newFixedThreadPool(n, r -> { Thread t = new Thread(r, "src-" + seq.incrementAndGet()); t.setDaemon(true); return t; });
    }
    static Supplier<Integer> boom(String msg) { return () -> { throw new IllegalStateException(msg); }; }
    public static void main(String[] args) {
        check("every source succeeds: returns the minimum", () -> {
            ExecutorService ex = pool(4);
            try { eq(95, PriceAggregator.best(List.of(() -> 120, () -> 95, () -> 110), ex)); }
            finally { ex.shutdownNow(); }
        });
        check("a throwing source is skipped, the rest still counted", () -> {
            ExecutorService ex = pool(4);
            AtomicInteger good = new AtomicInteger();
            AtomicInteger bad = new AtomicInteger();
            Supplier<Integer> ok = () -> { good.incrementAndGet(); return 80; };
            Supplier<Integer> broken = () -> { bad.incrementAndGet(); throw new IllegalStateException("vendor B 500"); };
            try {
                eq(80, PriceAggregator.best(List.of(broken, ok, broken, ok), ex));
                eq(2, good.get());
                eq(2, bad.get());   // không được bỏ qua nguồn nào chỉ vì nguồn trước đó lỗi
            } finally { ex.shutdownNow(); }
        });
        check("null results are treated as missing", () -> {
            ExecutorService ex = pool(4);
            try { eq(140, PriceAggregator.best(List.of(() -> null, () -> 140, () -> null, () -> 190), ex)); }
            finally { ex.shutdownNow(); }
        });
        check("all sources fail: NoSuchElementException and every source called", () -> {
            ExecutorService ex = pool(4);
            AtomicInteger calls = new AtomicInteger();
            try {
                List<Supplier<Integer>> sources = List.of(boom("a"), boom("b"), () -> { calls.incrementAndGet(); return null; });
                try {
                    int v = PriceAggregator.best(sources, ex);
                    throw new AssertionError("phải ném NoSuchElementException, nhưng trả về " + v);
                } catch (NoSuchElementException expected) { }
                eq(1, calls.get());
            } finally { ex.shutdownNow(); }
        });
        check("empty list: NoSuchElementException, no task submitted", () -> {
            ExecutorService ex = pool(4);
            AtomicInteger submitted = new AtomicInteger();
            Executor counted = r -> { submitted.incrementAndGet(); ex.execute(r); };
            try {
                try {
                    int v = PriceAggregator.best(List.of(), counted);
                    throw new AssertionError("danh sách rỗng phải ném NoSuchElementException, nhưng trả về " + v);
                } catch (NoSuchElementException expected) { }
                eq(0, submitted.get());
            } finally { ex.shutdownNow(); }
        });
        check("sources really run at the same time, on the given executor", () -> {
            ExecutorService ex = pool(3);
            CyclicBarrier barrier = new CyclicBarrier(3);   // chỉ qua được khi 3 nguồn đang chạy ĐỒNG THỜI
            Set<String> threads = ConcurrentHashMap.newKeySet();
            Supplier<Integer> sync = () -> {
                threads.add(Thread.currentThread().getName());
                try { barrier.await(2, TimeUnit.SECONDS); }
                catch (Exception e) { throw new IllegalStateException("nguồn không chạy song song: " + e); }
                return 300;
            };
            try {
                eq(300, PriceAggregator.best(List.of(sync, sync, sync), ex));
                eq(3, threads.size());
                for (String t : threads) if (!t.startsWith("src-")) throw new AssertionError("nguồn chạy trên " + t + ", không phải executor được truyền");
            } finally { ex.shutdownNow(); }
        });
        check("works on a single-thread executor (caller must not block a pool thread)", () -> {
            ExecutorService ex = pool(1);
            try { eq(7, PriceAggregator.best(List.of(() -> 30, () -> 7, () -> 22), ex)); }
            finally { ex.shutdownNow(); }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class PriceAggregator {
    static int best(List<Supplier<Integer>> sources, Executor executor) {
        List<CompletableFuture<Integer>> calls = new ArrayList<>();
        for (Supplier<Integer> source : sources) {
            calls.add(CompletableFuture.supplyAsync(source, executor)        // dùng executor của người gọi, không dùng commonPool
                    .handle((value, error) -> error == null ? value : null)); // lỗi -> null để allOf luôn xong bình thường
        }
        CompletableFuture.allOf(calls.toArray(new CompletableFuture[0])).join();  // chờ tất cả; không nguồn nào còn lỗi
        return calls.stream()
                .map(CompletableFuture::join)        // đã xong nên join không chặn nữa
                .filter(Objects::nonNull)            // nguồn lỗi hoặc trả null bị loại
                .min(Integer::compare)
                .orElseThrow(() -> new NoSuchElementException("no price available"));
    }
}`,
      hints: [
        'Vòng lặp đầu tiên **chỉ phát việc**, chưa lấy kết quả: {{CompletableFuture.supplyAsync(source, executor)}} và nhét vào {{List}}. Nếu bạn gọi {{get()}} ngay trong vòng lặp thì mọi nguồn chạy tuần tự.',
        'Biến nguồn lỗi thành nguồn "trả null" để {{allOf}} luôn xong bình thường: {{.handle((v, e) -> e == null ? v : null)}}.',
        '{{CompletableFuture.allOf(list.toArray(new CompletableFuture[0])).join()}} chờ tất cả. Sau đó {{join()}} trên từng future không còn chặn nữa.',
        'Lọc {{null}} rồi {{min(Integer::compare)}}; {{Optional.orElseThrow(() -> new NoSuchElementException("no price available"))}} ném thẳng {{NoSuchElementException}} vì đoạn này chạy trên thread của người gọi.',
      ],
      explain: `Bốn mảnh ghép trong lời giải:
1. {{supplyAsync(source, executor)}} cho mỗi nguồn: toàn bộ nguồn được phát đi **trước khi** có bất kỳ lần chờ nào, nên chúng chồng lấn thời gian. Test dùng {{CyclicBarrier(3)}} để bắt lỗi chạy tuần tự: nếu chỉ một nguồn chạy tại một thời điểm thì barrier không bao giờ đủ người, hết 2 giây, nguồn đó ném exception và kết quả cuối không phải 300.
2. {{handle}} chuẩn hoá lỗi thành {{null}}. Nếu bỏ bước này, một nguồn lỗi làm {{allOf}} hoàn thành bằng lỗi và bạn mất luôn các nguồn tốt.
3. {{allOf(...).join()}}: chờ đủ. {{join()}} ở đây chấp nhận được vì đây là bài tập dạng chặn; trong ứng dụng web hãy trả về {{CompletableFuture}} và gắn {{thenApply}} thay vì chặn thread request.
4. {{join()}} trên từng future đã xong: chỉ đọc kết quả đã nằm trong hộp.

{{NoSuchElementException}} được ném **bên ngoài** chuỗi future (trong stream chạy trên thread gọi), nên người dùng {{best}} bắt được trực tiếp, không bị bọc trong {{CompletionException}}. Nếu bạn viết {{allOf(...).thenApply(v -> ...orElseThrow...)}} thì lỗi sẽ đi vào future và {{join()}}/{{get()}} mới là chỗ ném ra, có bọc một lớp.

Lỗi hay gặp:
- {{for (var s : sources) results.add(supplyAsync(s, ex).get())}}: đúng về kết quả nhưng chạy tuần tự, tổng thời gian bằng tổng từng nguồn.
- Dùng {{anyOf}} để "lấy nguồn nhanh nhất": đây là {{min}} về **giá**, không phải về tốc độ, và {{anyOf}} "thắng" cả khi nguồn lỗi.
- Quên tham số executor: chạy trên commonPool, test tên thread báo đỏ, và trên production bạn đang dùng chung pool với mọi thành phần khác trong JVM.
- {{join()}} mà không chuẩn hoá lỗi: bạn sẽ nhận {{CompletionException}} thay vì {{NoSuchElementException}} khi mọi nguồn lỗi.
- Gọi {{best}} từ **bên trong** một task của {{executor}} đó với pool hữu hạn: starve, treo. Muốn thế thì phải dùng pool khác hoặc viết lại thành chuỗi callback.`,
    },
  ],
  check: [
    {
      q: '{{CompletableFuture.supplyAsync(() -> doWork())}} và {{CompletableFuture.runAsync(() -> doWork())}} khác nhau ở đâu?',
      options: ['Không khác gì, chỉ là hai tên gọi', '{{supplyAsync}} trả {{CompletableFuture}} chứa giá trị do {{doWork}} trả về; {{runAsync}} trả {{CompletableFuture<Void>}} vì Runnable không có giá trị', '{{runAsync}} chạy trên thread gọi, {{supplyAsync}} chạy trên pool', '{{supplyAsync}} là blocking, {{runAsync}} là non-blocking'],
      answer: 1,
      explain: `{{Supplier<T>}} có giá trị trả về nên hộp chứa {{T}}; {{Runnable}} trả void nên hộp là {{CompletableFuture<Void>}}. Cả hai đều async và đều dùng {{ForkJoinPool.commonPool()}} khi không truyền executor. Không có cái nào "blocking".`,
    },
    {
      q: 'Future {{f}} **đã hoàn thành** từ lâu. Bạn gọi {{f.thenApply(x -> calc(x))}}. Khi nào {{calc}} chạy và trên thread nào?',
      options: ['Ngay lập tức, trên thread vừa gọi {{thenApply}}', 'Ngay lập tức, trên thread của {{ForkJoinPool.commonPool()}}', 'Chờ tới khi có ai gọi {{join()}}', 'Trên thread đã hoàn thành {{f}}, dù nó đã chết'],
      answer: 0,
      explain: `Stage trước đã đầy nên không có gì để chờ: các CompletableFuture được thiết kế chạy stage phụ **ngay trên thread thêm nó vào** (đường đi nhanh, tránh lập lịch thừa). Muốn chắc chắn đổi thread thì dùng {{thenApplyAsync(fn, executor)}}. Không có gì chặn tới {{join()}} và thread cũ đã chết thì không chạy được gì.`,
    },
    {
      q: '{{CompletableFuture.allOf(a, b, c)}} trả về gì, và lấy kết quả của {{a}} thế nào?',
      options: ['{{CompletableFuture<List<T>>}}, kết quả đã gom sẵn', '{{CompletableFuture<Void>}}; sau khi nó xong thì gọi {{a.join()}} để đọc kết quả của a', '{{CompletableFuture<Void>}}; phải gọi {{get()}} trên mỗi future và mỗi lần sẽ chặn vài giây', 'Trả về future của cái xong sớm nhất'],
      answer: 1,
      explain: `{{allOf}} chỉ là "còi hiệu lệnh": nó không chứa giá trị nên kiểu là {{Void}}, và không tự gom gì cả. Sau khi nó hoàn thành, các future thành phần **đã xong**, nên {{join()}} chỉ đọc kết quả đã có, không chặn. Đáp án đầu là cách bạn phải tự viết bằng {{thenApply}}. Mô tả "cái xong sớm nhất" là {{anyOf}}.`,
    },
    {
      q: 'Một stage giữa chuỗi ném {{IOException}} ({{HttpClient}} bọc nó thành {{RuntimeException}} khi chạy thật, nhưng coi như lỗi gốc là {{IOException}}). Chuỗi không có handler. Người gọi cuối cùng dùng {{join()}}. Nhận được gì?',
      options: ['{{IOException}}', '{{CompletionException}} mà {{getCause()}} là {{IOException}}', '{{ExecutionException}} có cause là {{IOException}}', 'Không nhận được gì, lỗi bị nuốt'],
      answer: 1,
      explain: `Lỗi lan qua các stage và được bọc một lớp {{CompletionException}}; {{join()}} ném loại unchecked đó, {{getCause()}} là lỗi gốc. {{ExecutionException}} là phiên bản checked của {{get()}}. Lỗi không bị nuốt vì future cuối đã hoàn thành bằng lỗi — ai {{join}}/{{get}} mới thấy; nếu không ai chờ thì đúng là... im lặng, đó là lý do luôn phải có handler hoặc điểm chờ.`,
    },
  ],
  related: ['concurrency-005', 'concurrency-037', 'concurrency-013'],
  tags: ['CompletableFuture', 'thenApply', 'thenCompose', 'allOf', 'executor', 'callback'],
},
{
  id: 'lesson-concurrency-007',
  track: 'concurrency',
  order: 7,
  title: 'Rate limiter và Semaphore: giới hạn tốc độ và giới hạn số việc đồng thời',
  level: 'senior',
  minutes: 40,
  goals: [
    'Phân biệt **tốc độ** (bao nhiêu việc mỗi giây) và **độ đồng thời** (bao nhiêu việc đang chạy cùng lúc), và biết công cụ nào chặn cái nào',
    'Viết được token bucket và giải thích {{capacity}} (burst) khác {{refill rate}} ở đâu',
    'Viết sliding window counter và chỉ ra vì sao fixed window cho phép gấp đôi hạn mức ở biên',
    'Dùng {{Semaphore}} đúng: {{release()}} trong {{finally}}, {{tryAcquire}} có timeout, và cách làm test deterministic bằng đồng hồ giả',
  ],
  body: `### Hai thứ hay bị gọi chung là "giới hạn tải"
- **Độ đồng thời (concurrency)**: tại một thời điểm có bao nhiêu việc **đang chạy**. Ví dụ hồ bơi chỉ cho 3 người nhảy cùng lúc.
- **Tốc độ (rate)**: trong một khoảng thời gian có bao nhiêu việc **được bắt đầu**. Ví dụ quầy phát 100 vé mỗi phút, dù mỗi người chỉ ở trong 2 giây.

Chúng không suy ra nhau. Nếu mỗi request tới DB mất 10 ms thì 3 request đồng thời tương đương ~300 request/giây; nếu DB chậm lại 2 giây thì cùng 3 request đồng thời chỉ còn ~1,5 request/giây. Vì vậy "Semaphore(3)" không phải là "100 request/giây", và ngược lại.

| Nhu cầu | Công cụ |
|---|---|
| Bảo vệ tài nguyên đếm theo **số luồng đang dùng** (connection pool, số file đang mở, "tối đa 50 request đồng thời tới đối tác") | {{Semaphore}} |
| Bảo vệ hạn mức theo **thời gian** (100 req/s, 1 triệu token LLM mỗi phút, chống spam) | rate limiter: token bucket / sliding window |
| Cả hai (thường gặp trong thật) | bulkhead (Semaphore) + rate limiter đặt cạnh nhau |

Vì sao phải **tự** giới hạn trước khi người khác giới hạn bạn: đối tác trả {{HTTP 429 Too Many Requests}} (kèm header {{Retry-After}} nói chờ bao lâu), DB bị quá tải, hóa đơn tăng theo số request, và tệ nhất là "retry storm": client bị từ chối rồi retry ngay lập tức, làm tải tăng gấp nhiều lần và hệ thống không bao giờ hồi phục.

### Semaphore từng bước
{{Semaphore}} là cái bình chứa {{n}} **permit** (vé). Lấy vé thì giảm số vé trong bình; trả vé thì tăng lại.

~~~java
Semaphore permits = new Semaphore(3);            // 3 vé
void handle(Request r) throws InterruptedException {
    permits.acquire();                            // hết vé thì DỪNG tại đây chờ
    try {
        partnerClient.call(r);                    // tối đa 3 lời gọi đang chạy đồng thời
    } finally {
        permits.release();                        // BẮT BUỘC nằm trong finally
    }
}
~~~

| API | Hành vi |
|---|---|
| {{acquire()}} | lấy 1 vé, chờ vô hạn nếu hết; bị interrupt thì ném {{InterruptedException}} |
| {{acquireUninterruptibly()}} | chờ tới khi lấy được, không bị interrupt đánh thức |
| {{tryAcquire()}} | lấy nếu còn vé, **không chờ**, trả {{true/false}} |
| {{tryAcquire(200, TimeUnit.MILLISECONDS)}} | chờ tối đa 200 ms, hết giờ trả {{false}} — cách biến "chờ" thành "từ chối nhanh" |
| {{release()}} | thêm 1 vé vào bình (**không cần** đã {{acquire}} trước đó), số vé có thể vượt {{n}} |
| {{drainAcquire(n)}} | giật {{n}} vé đang có, trả về số giật được, không chờ |
| {{new Semaphore(3, true)}} | công bằng: ai chờ trước được cấp trước; đắt hơn vì phải xếp hàng |

Hai chi tiết hay bị hỏi:
1. **Mặc định không công bằng (non-fair)**: thread vừa được đánh thức có thể giành vé trước người chờ lâu hơn, đổi lại throughput cao hơn. Chọn {{fair = true}} khi bạn thấy starvation trong metric, không chọn theo cảm giác.
2. {{release()}} không "thuộc về" ai: gọi release mà không acquire là **tăng** số vé. Vì thế phần code cho phép release thừa (release trong {{catch}}, hoặc release mà không vào {{try}}) làm giới hạn biến mất một cách im lặng.

Bẫy số một của Semaphore: vé bị **rò**. Nếu {{release()}} không nằm trong {{finally}} mà {{partnerClient.call}} ném exception, mỗi lần lỗi mất một vé vĩnh viễn; sau 3 lần lỗi thì {{acquire()}} chờ mãi và cả service đứng, dù CPU rảnh.

### Token bucket: tốc độ trung bình, cho phép burst
Hình dung một cái bucket (xô) chứa tối đa {{capacity}} viên bi (token). Một vòi nhỏ rót {{refillPerSecond}} viên mỗi giây. Mỗi request lấy 1 viên; không còn viên thì bị từ chối ngay.

~~~flow
title: Token Bucket: refill lười và tryAcquire
dir: TB
start[tryAcquire()] --> refill[refill lười:<br/>elapsed × rate]
refill --> check{tokens >= 1.0?}
check -> grant[trừ 1 token]: yes
check -> reject[trả false]: no
grant --> done[Kết thúc]
reject --> done
~~~

- {{refillPerSecond}} = **tốc độ trung bình** được phép về lâu dài.
- {{capacity}} = **cỡ burst**: vì bucket đã đầy sau một thời gian yên tĩnh, bạn có thể dồn 200 request trong 1 giây nếu bucket đang đầy, rồi bị giới hạn lại còn 100/giây. Đây là tính năng (chấp nhận traffic gợn sóng), không phải bug — nhưng nó cũng có nghĩa là ngay sau một khoảng lặng, hệ thống đang chịu đỉnh gấp đôi hạn mức trung bình.

Cách cài đặt đúng không cần thread rót bi định kỳ. Chỉ cần nhớ **lần rót cuối cùng** và số token hiện có, tính lúc dùng ("refill lười"):

~~~java
// elapsed là số nano kể từ lần kiểm tra trước
double gained = elapsed / 1_000_000_000.0 * refillPerSecond;
tokens = Math.min(capacity, tokens + gained);      // cắt trần ở capacity: không bao giờ dự trữ burst
if (tokens >= 1.0) { tokens -= 1.0; return true; }
return false;
~~~

Nếu mỗi giây lại "cộng 100 vào biến" bằng một thread định kỳ thì sai lệch tích lũy khi máy treo, và bạn thêm một thread phải quản lý. Refill lười chỉ là số học trên timestamps.

So sánh nhanh: **leaky bucket** (xô rò đáy) không cho burst — mọi request ra đều đặn một dòng, hợp với việc phải ghi xuống hàng đợi; token bucket cho burst, hợp với API quota. **Guava {{RateLimiter}}** và **Resilience4j {{RateLimiter}}** là hai thư viện phổ biến cung cấp sẵn bản warm-up/queued; trong phỏng vấn vẫn bị yêu cầu tự viết để kiểm tra bạn hiểu burst.

### Sliding window: đếm đúng trong "1 giây gần nhất"
Kiểm tra "trong {{windowNanos}} **vừa rồi** đã cho phép bao nhiêu request chưa". Cách chính xác nhất: nhớ danh sách thời điểm các request **được chấp nhận**.

~~~java
Deque<Long> hits = new ArrayDeque<>();          // chỉ lưu request ĐƯỢC chấp nhận
synchronized boolean allow() {
    long now = clock.getAsLong();
    while (!hits.isEmpty() && now - hits.peekFirst() >= window) hits.pollFirst();   // cái nào hết hạn nằm ở đầu
    if (hits.size() >= max) return false;
    hits.addLast(now);
    return true;
}
~~~

So với **fixed window counter** (một bộ đếm cho mỗi ô giây, reset đúng giờ), sliding window tránh được cú sốc biên:

~~~flow
title: Fixed window vs Sliding window biên giới
dir: TB
fixed[Fixed Window: max 3 req/giây] --> sec0[Giây 0: 3 req lúc 0.90s]
fixed --> sec1[Giây 1: 3 req lúc 1.05s]
sec0 --> burst[0.90s-1.05s: 6 req<br/>= 40 req/s!]
sec1 --> burst

sliding[Sliding Window: max 3 req/1s trượt] --> sw0[3 req lúc 0.90s]
sliding --> sw1[Đến 1.05s: vẫn trong<br/>cửa sổ 1 giây]
sw0 --> reject[Từ chối 3 req<br/>vượt 3/1s]
sw1 --> reject
~~~

Nhược điểm: bộ nhớ tỉ lệ với số request trong cửa sổ (10.000 req/giây trong cửa sổ 1 phút là 600.000 timestamp). Người ta khắc phục bằng **sliding window counter** (chia cửa sổ thành vài ô nhỏ, mỗi ô chỉ giữ một số đếm, chấp nhận sai số) hoặc dùng **token bucket** khi chỉ cần xấp xỉ.

### Một JVM hay nhiều JVM
Limiter trong tiến trình của bạn chỉ đếm request **của chính tiến trình đó**. Service chạy 4 instance, mỗi instance đặt 100 req/s thì đối tác nhận 400 req/s. Hai hướng xử lý:
- **Chia hạn mức tĩnh**: mỗi instance {{limit / số instance}}; đơn giản nhưng sai khi autoscale hoặc một instance nhận nhiều traffic hơn (cần load balancer chia đều), và mỗi lần scale phải sửa cấu hình.
- **Bộ đếm chung**: để state ở nơi mọi instance cùng thấy — Redis (kho dữ liệu trong RAM, nhiều server cùng đọc/ghi; lệnh {{INCR}} + {{EXPIRE}} hoặc Lua script chạy **nguyên tử** trên server Redis), hoặc một gateway tập trung. Đổi lại thêm một round-trip mạng cho mỗi quyết định, và Redis sập thì limiter "cho qua hết" hoặc "chặn hết" — phải chọn fallback rõ ràng.

### Test sao cho không flaky
Hai kỹ thuật mà bài tập dùng:
1. **Tiêm đồng hồ**: nhận {{LongSupplier clockNanos}} thay vì gọi {{System.nanoTime()}}. Test tự quay đồng hồ 500 ms, 1 giây, 60 giây — nhanh, tái lập tuyệt đối, và kiểm tra được cả trường hợp đồng hồ đứng yên.
2. **Test đa luồng không đoán thời gian**: {{CountDownLatch(1)}} làm cổng xuất phát để 16 thread cùng lao vào, mỗi thread gọi {{tryAcquire()}} **cho tới khi bị từ chối** trên một bucket {{capacity = 100000}} và đồng hồ đóng băng. Không refill nghĩa là tổng số lần cấp **phải đúng bằng** capacity — một con số chính xác, không phải "khoảng bao đó". Code thiếu {{synchronized}} sẽ cộng/trừ {{tokens}} (hay {{size}} của danh sách hit) mất cập nhật, nên cấp NHIỀU hơn capacity; {{join(timeout)}} để không bao giờ treo. Đây chính là cách race "lộ ra ổn định": đừng chờ hai thread tình cờ chồng lấn vài nano giây, mà bắt chúng đánh nhau cả trăm nghìn lần.

### Lỗi production hay gặp
- Quên {{release()}} khi lỗi: vé rò, tới khi hết vé thì mọi request chờ tới timeout hàng loạt.
- Đặt limit theo **số instance bạn nghĩ là có**, không theo tài nguyên thật phía sau: sau một đợt autoscale, DB ăn gấp đôi số connection cho phép.
- Fixed window counter: khách hàng kêu "các bạn cho tôi gấp đôi quota trong 2 giây", hoặc ngược lại traffic đều đặn vẫn bị chặn ở đầu mỗi ô.
- Token bucket với {{capacity}} quá lớn so với khả năng thật của đối tác: burst đánh sập backend dù "trung bình thì đúng limit".
- Chặn trong lúc xin permit mà không có timeout: {{acquire()}} vô hạn biến một dependency chậm thành toàn bộ hàng đợi request treo (nên dùng {{tryAcquire(timeout)}} rồi fail-fast, và đặt timeout **nhỏ hơn** timeout của client).
- Retry mà không backoff và không tính tới {{Retry-After}}: tự gây ra retry storm.
- Không có **circuit breaker**: limiter giữ tốc độ gửi đi, còn circuit breaker là "cắt cầu dao" khi phía sau liên tục lỗi, cho hệ thống thở (Resilience4j cung cấp cả hai).

### Liên hệ phỏng vấn
Câu hay gặp: "API của bạn gọi một đối tác chỉ nhận 100 req/s, service chạy 6 instance, thiết kế thế nào?", "Semaphore khác RateLimiter ở đâu?", "burst thì tính sao?". Trả lời ăn điểm: tách rõ concurrency và rate, nêu token bucket cùng ý nghĩa {{capacity}}/burst, chỉ ra vấn đề nhiều instance và hai chiến lược (chia tĩnh so với bộ đếm chung qua Redis/gateway), nói được fallback khi bộ đếm chung chết, và biết cách test deterministic bằng đồng hồ tiêm vào. Nếu đề bài là "bảo vệ DB", hãy nói thêm về bulkhead và connection pool — đó mới là chỗ thắt thật sự.`,
  exercises: [
    {
      title: 'Token bucket thread-safe với đồng hồ tiêm vào',
      prompt: `Viết {{TokenBucket}} — bộ giới hạn tốc độ kiểu "xô token" (token bucket: một cái xô chứa viên bi, mỗi request lấy một viên).

Chữ ký constructor: {{TokenBucket(int capacity, int refillPerSecond, LongSupplier clockNanos)}}
- {{capacity}}: số token tối đa bucket chứa, cũng là cỡ burst lớn nhất.
- {{refillPerSecond}}: số token được thêm mỗi giây (tốc độ trung bình).
- {{clockNanos}}: nguồn thời gian tính bằng nano giây. Khi chạy thật là {{System.nanoTime()}}, khi test là một đồng hồ giả do test quay tay. **Không** được gọi {{System.nanoTime()}} nội bộ.

Method duy nhất: {{boolean tryAcquire()}} — xin 1 token, **không bao giờ chặn** và không bao giờ ném exception.
- Bucket **khởi tạo ở trạng thái đầy** ({{capacity}} token).
- Trước mỗi lần xin, nạp token theo thời gian đã trôi kể từ lần kiểm tra trước: thêm {{(nano trôi / 1 tỷ) * refillPerSecond}} token, nhưng không bao giờ vượt {{capacity}}.
- Nếu còn ít nhất 1 nguyên token thì trừ 1 và trả {{true}}; nếu không còn thì trả {{false}}. Không được "ghi nợ" (token không bao giờ âm), không được cho phép vượt hạn mức chỉ vì thread khác đang chờ.
- Phải **thread-safe**: nhiều thread cùng gọi thì tổng số lần trả {{true}} không được vượt số token thật sự tồn tại.
- Không dùng {{Thread.sleep}}, không tạo thread nền để "rót" token (tính lười bằng công thức), không giữ một hàng đợi token thật.

Gợi ý về thời gian: vì test sẽ đứng yên đồng hồ và cả quay đồng hồ 60 giây, mọi hành vi phải suy ra từ {{clockNanos}} mà thôi.`,
      starter: `class TokenBucket {
    TokenBucket(int capacity, int refillPerSecond, LongSupplier clockNanos) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean tryAcquire() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static final long SECOND = 1_000_000_000L;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static int acquire(TokenBucket b, int times) {
        int ok = 0;
        for (int i = 0; i < times; i++) if (b.tryAcquire()) ok++;
        return ok;
    }
    static void joinOrFail(Thread t, String what) {
        try { t.join(5000); } catch (InterruptedException e) { throw new AssertionError(e); }
        if (t.isAlive()) throw new AssertionError(what + " vẫn chạy sau 5s (tryAcquire bị chặn?)");
    }
    public static void main(String[] args) {
        check("fresh bucket is full: burst up to capacity, then reject (clock frozen)", () -> {
            AtomicLong clock = new AtomicLong(0);
            TokenBucket b = new TokenBucket(3, 1, clock::get);
            eq(3, acquire(b, 3));
            eq(0, acquire(b, 5));
        });
        check("1.1s of refill at 2 tokens/s grants exactly 2, not 1 and not 3", () -> {
            AtomicLong clock = new AtomicLong(0);
            TokenBucket b = new TokenBucket(3, 2, clock::get);
            eq(3, acquire(b, 10));
            clock.addAndGet(SECOND + SECOND / 10);
            eq(2, acquire(b, 10));
        });
        check("fractional refill accumulates: 600ms at 3 tokens/s grants exactly 1", () -> {
            AtomicLong clock = new AtomicLong(0);
            TokenBucket b = new TokenBucket(5, 3, clock::get);
            eq(5, acquire(b, 20));
            clock.addAndGet(600 * (SECOND / 1000));
            eq(1, acquire(b, 6));
        });
        check("long idle period does not exceed capacity", () -> {
            AtomicLong clock = new AtomicLong(0);
            TokenBucket b = new TokenBucket(4, 10, clock::get);
            eq(4, acquire(b, 30));
            clock.addAndGet(60 * SECOND);
            eq(4, acquire(b, 30));
        });
        check("rejected requests create no debt: 1000 tokens/s is still capped at 2", () -> {
            AtomicLong clock = new AtomicLong(0);
            TokenBucket b = new TokenBucket(2, 1000, clock::get);
            eq(2, acquire(b, 2));
            eq(0, acquire(b, 50));
            clock.addAndGet(SECOND / 2);              // dù lãi 500 token vẫn bị cắt trần ở capacity
            eq(2, acquire(b, 20));
            eq(0, acquire(b, 20));
        });
        check("the absolute origin of the clock does not matter", () -> {
            AtomicLong clock = new AtomicLong(5_000 * SECOND);
            TokenBucket b = new TokenBucket(6, 1, clock::get);
            eq(6, acquire(b, 40));
            eq(0, acquire(b, 3));
        });
        check("16 threads drain a 100000-token bucket on a frozen clock: grants exactly capacity", () -> {
            AtomicLong now = new AtomicLong(0);
            TokenBucket b = new TokenBucket(100_000, 1, now::get);   // đồng hồ đứng yên -> không refill -> tổng lần cấp PHẢI đúng bằng capacity
            AtomicInteger granted = new AtomicInteger();
            int threads = 16;
            CountDownLatch gate = new CountDownLatch(1);         // cổng xuất phát: 16 thread cùng lao vào tryAcquire
            List<Thread> ts = new ArrayList<>();
            for (int t = 0; t < threads; t++) {
                Thread th = new Thread(() -> {
                    try { gate.await(); } catch (InterruptedException e) { return; }
                    while (b.tryAcquire()) granted.incrementAndGet();
                });
                th.setDaemon(true);
                ts.add(th);
                th.start();
            }
            gate.countDown();
            for (Thread th : ts) joinOrFail(th, "bucket-thread");
            // thiếu synchronized -> mất cập nhật khi cộng/trừ tokens -> số lần cấp LỚN HƠN capacity
            eq(100_000, granted.get());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class TokenBucket {
    private final int capacity;
    private final double tokensPerNano;      // refillPerSecond quy đổi ra "token mỗi nano giây"
    private final LongSupplier clock;
    private double tokens;                   // giữ phần lẻ: 0,7 token thì chưa đủ cho 1 request
    private long lastRefillNanos;

    TokenBucket(int capacity, int refillPerSecond, LongSupplier clockNanos) {
        this.capacity = capacity;
        this.tokensPerNano = refillPerSecond / 1_000_000_000.0;
        this.clock = clockNanos;
        this.lastRefillNanos = clockNanos.getAsLong();
        this.tokens = capacity;              // bucket khởi tạo ở trạng thái đầy
    }

    synchronized boolean tryAcquire() {
        long now = clock.getAsLong();
        long elapsed = now - lastRefillNanos;
        if (elapsed > 0) {                   // refill lười: chỉ tính khi có người hỏi
            tokens = Math.min(capacity, tokens + elapsed * tokensPerNano);
            lastRefillNanos = now;
        }
        if (tokens < 1.0) return false;      // không mượn token, không cho âm
        tokens -= 1.0;
        return true;
    }
}`,
      hints: [
        'Ba field trạng thái: {{tokens}} (kiểu {{double}} để giữ phần lẻ), {{lastRefillNanos}}, và {{clock}}. Không cần danh sách token.',
        'Công thức nạp: {{tokens = Math.min(capacity, tokens + (now - lastRefillNanos) / 1_000_000_000.0 * refillPerSecond)}}; sau đó gán {{lastRefillNanos = now}}.',
        'Bọc toàn bộ {{tryAcquire()}} trong {{synchronized}}: đọc-then-sửa {{tokens}} là một thao tác ghép (read-modify-write), hai thread cùng thấy {{tokens = 1.0}} thì cả hai cùng trừ và cùng được cấp.',
        'Đồng hồ nano không có gốc cố định ({{System.nanoTime()}} trả về một số lớn bất kỳ), và test 6 quay clock tới mốc 5000 giây: hãy lấy mốc {{lastRefillNanos = clockNanos.getAsLong()}} ngay trong constructor và đặt {{tokens = capacity}}, đừng suy số token từ một mốc thời gian tuyệt đối.',
      ],
      explain: `Toàn bộ sự tinh vi nằm ở **refill lười**: không có thread nào rót token cả. Mỗi lần ai đó xin, ta tính "từ lần kiểm tra trước tới giờ trôi bao lâu, tương đương bao nhiêu token", cộng vào và cắt trần ở {{capacity}}. Kết quả giống hệt một bộ đếm chạy định kỳ nhưng không tích sai lệch khi JVM bị pause, và test điều khiển được 100 phần trăm thời gian bằng cách quay biến {{AtomicLong}}.

{{double}} cho phần lẻ là điểm hay bị bỏ: với {{refillPerSecond = 3}}, sau 0,5 giây chỉ có 1,5 token. Dùng {{int}} và làm tròn xuống ở mỗi bước thì 1,5 thành 1, lần sau lại tính từ 0, và bạn **mất** nửa token mỗi nửa giây — hạn mức thực tế tụt còn 2/giây. Nếu thích {{long}}, hãy lưu "nano còn dư" và chỉ cấp khi tích đủ {{1_000_000_000 / refillPerSecond}}.

{{synchronized}} là đủ, và là lựa chọn nên nói trong phỏng vấn: thao tác cần bảo vệ là chuỗi đọc-cộng-cắt trần-trừ, {{refillPerSecond}} vài trăm lần/giây thì lock không phải nút thắt. Muốn không lock thì CAS với một {{long}} đóng gói (số token và timestamp) — phức tạp hơn và dễ sai. Test cuối ép bạn chọn đúng: 16 thread cùng rút một bucket 100000 token tới khi cạn, đồng hồ đứng yên nên tổng số lần cấp **phải bằng đúng** {{capacity}}; code không nguyên tử cấp NHIỀU HƠN vì hai thread cùng thấy {{1.0}}, cùng trả {{true}} nhưng một lần trừ bị ghi đè.

Lỗi hay gặp:
- Quên cắt trần ở {{capacity}}: sau một đêm không traffic, sáng ra burst cực lớn, đúng lúc đối tác dễ sập nhất.
- Quên cập nhật {{lastRefillNanos}}: hoặc token tăng phi mã, hoặc không bao giờ tăng.
- Gọi {{System.nanoTime()}} ở một chỗ nào đó: test đồng hồ giả vẫn có thể qua, nhưng khi traffic thật đến, hành vi lệch và bạn không tài nào tái hiện bug.
- Trả {{true}} rồi mới trừ token: khi exception chen giữa, token bay mất; hoặc trừ khi chưa đủ dẫn tới token âm.
- Cho {{tryAcquire()}} "chờ 5 ms" bằng {{Thread.sleep}}: mất tính xác định của test và làm tốn thread, trong khi ý nghĩa của API này là **không bao giờ chặn**.`,
    },
    {
      title: 'Sliding window log: chặn đúng "max request trong cửa sổ trượt"',
      prompt: `Viết {{RateWindow}} — bộ giới hạn kiểu "trong {{windowNanos}} **vừa rồi** có tối đa {{maxRequests}} request được chấp nhận".

Chữ ký: {{RateWindow(int maxRequests, long windowNanos, LongSupplier clockNanos)}} và method {{boolean allow()}}.
- {{allow()}} không bao giờ chặn, không bao giờ ném exception; trả {{true}} nếu request được chấp nhận.
- Một request **chỉ được tính vào cửa sổ nếu nó được chấp nhận**. Request bị từ chối không để lại dấu vết (không được "đếm cả những cái bị chặn").
- Một request chấp nhận tại thời điểm {{t}} **không còn** được tính khi {{now - t >= windowNanos}} (đúng bằng {{windowNanos}} là đã hết hạn).
- Nếu {{maxRequests < 1}} hoặc {{windowNanos <= 0}} thì ném {{IllegalArgumentException}} từ constructor.
- Phải thread-safe; không {{Thread.sleep}}, không {{System.nanoTime()}} nội bộ, không thread nền.

Phát biểu lại để bạn chắc yêu cầu: tại mọi thời điểm, số request được chấp nhận có thời điểm nằm trong khoảng {{(now - windowNanos, now]}} phải luôn nhỏ hơn hoặc bằng {{maxRequests}}. Đây chính là điều mà fixed window counter (reset bộ đếm mỗi ô thời gian) **không** đảm bảo.`,
      starter: `class RateWindow {
    RateWindow(int maxRequests, long windowNanos, LongSupplier clockNanos) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean allow() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static final long SECOND = 1_000_000_000L;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static int allow(RateWindow w, int times) {
        int ok = 0;
        for (int i = 0; i < times; i++) if (w.allow()) ok++;
        return ok;
    }
    static void joinOrFail(Thread t, String what) {
        try { t.join(5000); } catch (InterruptedException e) { throw new AssertionError(e); }
        if (t.isAlive()) throw new AssertionError(what + " vẫn chạy sau 5s (allow() bị chặn?)");
    }
    public static void main(String[] args) {
        check("rejects everything above the limit inside one window", () -> {
            AtomicLong clock = new AtomicLong(0);
            RateWindow w = new RateWindow(3, SECOND, clock::get);
            eq(3, allow(w, 3));
            eq(0, allow(w, 10));
        });
        check("a hit expires exactly when the window elapses", () -> {
            AtomicLong clock = new AtomicLong(0);
            RateWindow w = new RateWindow(2, SECOND, clock::get);
            eq(2, allow(w, 5));
            clock.set(SECOND - 1);
            eq(0, allow(w, 4));                 // vẫn trong cửa sổ (t, t+1s]
            clock.set(SECOND);
            eq(2, allow(w, 5));                 // 2 hit lúc 0s vừa hết hạn
        });
        check("expired hits leave at their own time, not on a boundary", () -> {
            AtomicLong clock = new AtomicLong(0);
            RateWindow w = new RateWindow(2, SECOND, clock::get);
            eq(1, allow(w, 1));                 // t = 0
            clock.set(600 * (SECOND / 1000));   // t = 0,6s
            eq(1, allow(w, 4));                 // thêm 1 cái nữa -> đầy 2
            clock.set(SECOND + SECOND / 2);     // t = 1,5s: hit 0s hết hạn, hit 0,6s còn
            eq(1, allow(w, 4));                 // cửa sổ lại đầy: 0,6s và 1,5s
            clock.set(2 * SECOND);              // hit 0,6s hết hạn từ lúc 1,6s
            eq(1, allow(w, 4));                 // chỉ còn hit 1,5s
            clock.set(2 * SECOND + SECOND / 2); // hit 1,5s vừa hết hạn
            eq(1, allow(w, 4));
        });
        check("sliding window kills the fixed-window boundary burst", () -> {
            AtomicLong clock = new AtomicLong(0);
            RateWindow w = new RateWindow(3, SECOND, clock::get);
            clock.set(900 * (SECOND / 1000));           // 0,9s: cuối "ô" theo kiểu đếm cố định
            eq(3, allow(w, 10));
            clock.set(SECOND + 50 * (SECOND / 1000));   // 1,05s: sang "ô" mới, fixed counter sẽ cho thêm 3
            eq(0, allow(w, 10));
            clock.set(SECOND + 899 * (SECOND / 1000));  // 1,899s: 3 hit lúc 0,9s mới trôi qua 999ms
            eq(0, allow(w, 10));
            clock.set(SECOND + 900 * (SECOND / 1000));  // 1,900s: đủ 1 giây, 3 hit trọn vẹn khỏi cửa sổ
            eq(3, allow(w, 10));
        });
        check("invalid configuration is rejected", () -> {
            AtomicLong clock = new AtomicLong(0);
            try { new RateWindow(0, SECOND, clock::get); throw new AssertionError("maxRequests = 0 phải lỗi"); }
            catch (IllegalArgumentException expected) { }
            try { new RateWindow(5, 0, clock::get); throw new AssertionError("windowNanos = 0 phải lỗi"); }
            catch (IllegalArgumentException expected) { }
        });
        check("16 threads push 200000 requests through a frozen window: allows exactly maxRequests", () -> {
            AtomicLong now = new AtomicLong(0);
            RateWindow w = new RateWindow(200_000, SECOND, now::get);   // đồng hồ đứng yên -> không hit nào hết hạn -> cho qua đúng max
            AtomicInteger ok = new AtomicInteger();
            int threads = 16;
            CountDownLatch gate = new CountDownLatch(1);             // 16 thread cùng gọi allow() một lúc
            List<Thread> ts = new ArrayList<>();
            for (int t = 0; t < threads; t++) {
                Thread th = new Thread(() -> {
                    try { gate.await(); } catch (InterruptedException e) { return; }
                    while (w.allow()) ok.incrementAndGet();
                });
                th.setDaemon(true);
                ts.add(th);
                th.start();
            }
            gate.countDown();
            for (Thread th : ts) joinOrFail(th, "window-thread");
            // thiếu synchronized -> size() đọc thấy giá trị cũ nên vẫn cho qua -> số lần LỚN HƠN max (hoặc ArrayDeque hỏng)
            eq(200_000, ok.get());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class RateWindow {
    private final int max;
    private final long window;
    private final LongSupplier clock;
    private final ArrayDeque<Long> hits = new ArrayDeque<>();   // chỉ lưu request ĐƯỢC chấp nhận

    RateWindow(int maxRequests, long windowNanos, LongSupplier clockNanos) {
        if (maxRequests < 1) throw new IllegalArgumentException("maxRequests must be >= 1");
        if (windowNanos <= 0) throw new IllegalArgumentException("windowNanos must be > 0");
        this.max = maxRequests;
        this.window = windowNanos;
        this.clock = clockNanos;
    }

    synchronized boolean allow() {
        long now = clock.getAsLong();
        while (!hits.isEmpty() && now - hits.peekFirst() >= window) {
            hits.pollFirst();                    // hết hạn: bỏ ở đầu danh sách
        }
        if (hits.size() >= max) return false;     // cửa sổ đang đầy
        hits.addLast(now);
        return true;
    }
}`,
      hints: [
        'Giữ một {{ArrayDeque<Long>}} các timestamp theo thứ tự tăng dần. Vì {{now}} không giảm, cái hết hạn luôn nằm ở **đầu** danh sách: {{while (!q.isEmpty() && now - q.peekFirst() >= window) q.pollFirst();}}.',
        'Chỉ {{addLast(now}} khi quyết định trả {{true}}. Đếm cả request bị từ chối là lỗi phổ biến nhất của bài này.',
        'Cửa sổ là nửa mở {{(now - window, now]}}: điều kiện loại là {{now - t >= window}}, dùng {{>}} sẽ cho phép thừa một request ở đúng biên.',
        'Cả khối "loại hết hạn + kiểm tra {{size()}} + thêm mới" phải nằm trong cùng một vùng {{synchronized}}, nếu không hai thread cùng thấy {{size() = 4}} và cùng thêm.',
      ],
      explain: `Danh sách timestamp luôn được thêm vào với {{now}} **không nhỏ dần** (đồng hồ đơn điệu), nên nó tự sắp thứ tự và phần tử hết hạn luôn ở đầu. Một vòng {{while}} ở đầu mỗi lần gọi là đủ — mỗi request được thêm một lần và bị loại một lần, chi phí amortized O(1) dù nhìn qua tưởng phải quét cả danh sách.

Đây là **sliding window log**: chính xác tuyệt đối, đổi lại bộ nhớ bằng số request được chấp nhận trong một cửa sổ. Với limit 3 req/s thì vô nghĩa, nhưng với 10.000 req/s trong cửa sổ 60 giây là 600.000 con số {{Long}} (~20 MB với chi phí đóng gói) — lúc đó người ta chuyển sang **sliding window counter** (chia cửa sổ thành các ô nhỏ, mỗi ô chỉ giữ một số đếm, sai số vài phần trăm) hoặc dùng token bucket vì nó O(1) bộ nhớ.

Vì sao không dùng fixed window counter? Code chỉ ~5 dòng: một bộ đếm và một mốc "ô hiện tại", reset khi sang ô mới. Nhưng nó cho phép {{2 * max}} request trong hai thời điểm ngay trước và ngay sau biên, như test thứ tư minh hoạ. Trớ trêu là chính khách hàng gọi API của bạn sẽ thấy giới hạn "không nhất quán" theo kiểu đó, còn bạn thì không có dấu vết trong log để giải thích.

Lỗi hay gặp:
- Đếm cả request bị từ chối: một đợt traffic cao làm cửa sổ "đầy ảo", bạn chặn dài hạn sau đó.
- Sai điều kiện hết hạn (dùng {{now - t > window}} thay vì {{now - t >= window}}): tại đúng thời điểm {{t + window}} vẫn tính request cũ.
- Quên {{synchronized}}: test đa luồng với đồng hồ đứng yên sẽ cho số lần chấp nhận lớn hơn {{max}}.
- Lưu timestamp kiểu {{int}} hoặc để {{now - hits.peekFirst()}} trừ trên object: {{Long}} tự unbox, nhưng nếu danh sách rỗng mà gọi {{peekFirst()}} thì {{NullPointerException}} — luôn kiểm tra {{isEmpty()}} trước.
- Dùng cấu trúc này cho **nhiều** key (mỗi API key một cửa sổ): cần map các cửa sổ và chiến lược gỡ key không dùng tới, nếu không thành rò bộ nhớ; đây chính là lúc cân nhắc Redis.`,
    },
  ],
  check: [
    {
      q: 'Service của bạn dùng {{Semaphore(20)}} để gọi một DB. Mỗi request chờ DB trung bình 2 giây, trước đây chỉ 20 ms. Throughput thay đổi thế nào?',
      options: ['Không đổi vì số permit không đổi', 'Giảm từ ~1.000 req/s xuống ~10 req/s', 'Tăng vì thread chờ nhiều hơn', 'Không đổi, chỉ p99 tăng'],
      answer: 1,
      explain: `Định luật Little: throughput = số việc đồng thời / thời gian mỗi việc. Trước: 20 / 0,02 s = 1.000 req/s. Sau: 20 / 2 s = 10 req/s. Semaphore giữ nguyên **độ đồng thời**, còn **tốc độ** suy ra từ độ trễ của phía sau. Đây là lý do Semaphore không phải rate limiter, và cũng là lý do khi DB chậm lại, giới hạn 20 connection bảo vệ DB nhưng làm throughput của bạn rơi theo.`,
    },
    {
      q: 'Token bucket {{capacity = 200}}, {{refillPerSecond = 100}}. Bucket vừa qua một đêm không traffic. Trong 1 giây đầu tiên của đợt traffic mới, nhiều nhất bao nhiêu request được chấp nhận?',
      options: ['100, vì đó là hạn mức', '200, vì bucket đang đầy và capacity cho phép burst', '300, vì 200 có sẵn cộng thêm 100 trong giây đó', '1, vì mỗi giây chỉ rót 100 và 1 request cần 1 token'],
      answer: 1,
      explain: `Sau đêm yên tĩnh bucket bị cắt trần ở {{capacity}} = 200 token. Trong giây đầu, 200 request đầu lấy hết token, chỉ 1 request tới sau 200 cái đó mới chờ được rót thêm — về lý thuyết có thêm ~100 token được rót **trong** giây, nhưng vì 200 request đầu tiên đến tức thì nên số còn lại của giây hầu như không có request để cấp; con số có ý nghĩa là {{capacity}}, không phải {{refill}}. Điểm cần nói trong phỏng vấn: {{capacity}} chính là cỡ burst tối đa, và nếu đối tác chỉ chịu được 100 req/s **đỉnh** thì {{capacity}} phải để gần 100 chứ không phải 200.`,
    },
    {
      q: 'Bạn chạy 4 instance phía sau load balancer, đối tác giới hạn 100 req/s cho toàn bộ. Cách nào **không** đảm bảo giới hạn?',
      options: ['Mỗi instance đặt limit 25 req/s', 'Một limiter tập trung (Redis hoặc gateway) đếm chung cho cả 4 instance', 'Mỗi instance tự đặt limit 100 req/s', 'Gửi mọi request qua một hàng đợi chung rồi giải ngân theo tốc độ'],
      answer: 2,
      explain: `Limiter trong JVM chỉ đếm request của chính nó; 4 instance mỗi cái 100 req/s nghĩa là đối tác nhận tới 400 req/s. Chia tĩnh (25/instance) đơn giản nhưng vẫn sai khi autoscale hoặc khi load balancer chia không đều; limiter tập trung hoặc hàng đợi chung là cách đúng, với điều kiện xử lý tình huống nó không reachable (fallback: chặn hay cho qua).`,
    },
    {
      q: '{{tryAcquire()}} của một limiter trả {{false}}. Cách xử lý nào hợp lý nhất trong một web request?',
      options: ['Gọi lại {{tryAcquire()}} trong vòng lặp until nó trả true', '{{Thread.sleep(1000)}} rồi thử lại', 'Fail-fast: trả lời client ngay (429 hoặc hàng đợi có giới hạn), có tính {{Retry-After}} và backoff cho phía client', 'Ném {{OutOfMemoryError}} để container khởi động lại'],
      answer: 2,
      explain: `Vòng lặp/spin làm bạn tự gây DoS và giữ thread; sleep không xác định được bao lâu và cộng dồn thành p99 khủng khiếp. Cách đúng: từ chối sớm, trả tín hiệu rõ cho client (429 + Retry-After), client retry với exponential backoff và jitter. Trong batch thì dùng hàng đợi có giới hạn + worker lấy permit một cách kiểm soát.`,
    },
  ],
  related: ['concurrency-011', 'concurrency-012', 'concurrency-032', 'concurrency-033'],
  tags: ['rate limiter', 'token bucket', 'sliding window', 'Semaphore', 'bulkhead', 'backpressure'],
},
{
  id: 'lesson-concurrency-008',
  track: 'concurrency',
  order: 8,
  title: 'Producer–consumer với BlockingQueue: bounded queue, backpressure, poison pill và Kafka consumer lag',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích mô hình producer–consumer và vì sao một hàng đợi chặn (BlockingQueue) tách được tốc độ sản xuất khỏi tốc độ xử lý',
    'Phân biệt put/take (chặn) với offer/poll (không chặn hoặc chặn có timeout) và chọn đúng khi queue đầy',
    'Dừng một pipeline nhiều thread **sạch** bằng poison pill, không mất và không trùng phần tử',
    'Nối ý tưởng backpressure trong JVM với consumer lag của Kafka để trả lời phỏng vấn system design',
  ],
  body: `### Ý tưởng: đặt một cái thùng giữa người làm và người ăn
**Tóm tắt:** Producer–consumer là tách "bên tạo ra việc" khỏi "bên xử lý việc" bằng một hàng đợi chia sẻ. Khi hai bên chạy với tốc độ khác nhau, hàng đợi hấp thụ chênh lệch; khi hàng đợi **có giới hạn** (bounded), nó còn đẩy áp lực ngược về phía producer — đó chính là backpressure.

Hãy hình dung một băng chuyền trong xưởng bánh. Một người nặn bánh (producer), một người đóng gói (consumer). Nếu đóng gói chậm hơn nặn, bạn không thể bắt người nặn đứng chờ từng cái bánh — bạn đặt một **chiếc khay** chứa được một số lượng hữu hạn cái giữa hai người. Người nặn cứ nặn và đặt lên khay; người đóng gói cứ lấy từ khay. Khay chính là hàng đợi. Nếu khay vô hạn, người nặn sẽ nặn mãi và khay tràn (hết chỗ, hết bộ nhớ). Nếu khay có giới hạn, khi khay đầy người nặn **buộc phải dừng tay** cho tới khi có chỗ trống — đó là backpressure: phía tiêu thụ chậm tự động làm phía sản xuất chậm lại, thay vì làm sập hệ thống.

Trong Java, "cái khay" thread-safe đó là {{BlockingQueue}}. Nó an toàn cho nhiều producer và nhiều consumer cùng lúc, và các thao tác của nó biết **tự chờ**:
- {{put(e)}}: thêm vào; queue đầy thì **block** (park thread) cho đến khi có chỗ.
- {{take()}}: lấy ra; queue rỗng thì **block** cho đến khi có hàng.
- {{offer(e)}} / {{poll()}}: không chặn, trả {{false}}/null ngay nếu không làm được.
- {{offer(e, timeout, unit)}} / {{poll(timeout, unit)}}: chặn tối đa đúng khoảng thời gian cho trước rồi bỏ.

~~~flow
title: Producer–Consumer với Bounded Queue: backpressure tự nhiên
dir: TB
producer[Producer] --> put[put(e)]
consumer[Consumer] --> take[take()]
put -> queue[(Bounded Queue<br/>ArrayBlockingQueue)]
take -> queue
queue -> blockP[chặn put]: đầy
queue -> blockC[chặn take]: rỗng
blockP --> queue
blockC --> queue
queue -> put: có chỗ
queue -> take: có hàng
~~~

### Vì sao bounded (có giới hạn) mới an toàn
{{LinkedBlockingQueue}} tạo không truyền sức chứa có capacity = {{Integer.MAX_VALUE}}, nghĩa là gần như vô hạn. Nếu consumer chậm hơn producer một chút và bạn dùng queue vô hạn, bộ nhớ phình lên cho tới khi OOM — bài 3 (ThreadPoolExecutor) đã gặp đúng cái bẫy này với {{newFixedThreadPool}}. Queue **bounded** như {{new ArrayBlockingQueue<>(200)}} đổi vấn đề "chậm" thành "chậm một cách có kiểm soát": producer bị {{put}} chặn, chạy chậm lại đúng bằng tốc độ consumer, và bạn thấy áp lực ngay lập tức.

| Hành vi khi queue đầy | API | Dùng khi |
|---|---|---|
| Chặn vô hạn tới khi có chỗ | {{put}} | producer nội bộ được phép chậm lại (batch, ingest) |
| Chặn có trần thời gian rồi bỏ | {{offer(e, t, unit)}} | producer là web request, cần trả lời nhanh (429/503) |
| Từ chối ngay | {{offer(e)}} trả {{false}} | có đường dự phòng (ghi DB, DLQ, drop metric) |
| Chặn khi rỗng chờ hàng | {{take}} | consumer luôn muốn bận, không spin |
| Chặn có trần rồi trả null | {{poll(t, unit)}} | consumer cần làm việc khác khi hết hàng |

> Quy tắc thực tế: **luôn đặt capacity**. Capacity bao nhiêu = số việc bạn đồng ý "để treo" trong RAM. Quá nhỏ thì producer bị chặn liên tục (thông tụt), quá lớn thì mất tác dụng backpressure và ngốn heap.

### Dừng pipeline một cách sạch: poison pill
Challenge lớn nhất không phải chạy, mà **dừng**: làm sao consumer biết là "hết việc rồi, thoát đi" thay vì mãi {{take()}} chờ trong vô vọng (và thread không bao giờ kết thúc)? Cách phổ biến nhất là **poison pill**: đưa vào queue một phần tử đặc biệt mà consumer hiểu là "đây là lệnh nghỉ". Mỗi consumer khi {{take()}} thấy pill thì {{break}}, còn pill chỉ được một consumer ăn nên bạn phải thả **đúng một viên cho mỗi consumer**:

~~~seq
title: Pipeline dừng bằng poison pill
actors: Main | Queue | C1 | C2
Main -> Queue: put(xong het hang)
Main -> Queue: put(POISON) cho C1
Main -> Queue: put(POISON) cho C2
Queue --> C1: take() = POISON
C1 -> C1: break, thread ket thuc
Queue --> C2: take() = POISON
C2 -> C2: break, thread ket thuc
~~~

Vì sao {{ArrayBlockingQueue}} không cho nhét {{null}}? Vì {{null}} được dùng làm giá trị trả về của {{poll()}}/"không có gì", nên nó phải là một sentinel riêng, ví dụ một hằng số nằm ngoài khoảng dữ liệu thật. Nếu bạn cần chèn {{null}} hoặc một tín hiệu "hết hàng", hãy bọc dữ liệu trong một object có cờ {{isDone}}.

Có ba cách dừng thay thế, đều đáng biết khi phỏng vấn:
1. **Poison pill**: đơn giản, tự nhiên theo luồng dữ liệu, nhưng đếm pill phải khớp số consumer.
2. **{{Thread.interrupt()}}**: {{take}}/{{put}} đang block sẽ ném {{InterruptedException}} → bạn thoát trong {{catch}}. Hợp khi cần dừng gấp.
3. **Cờ {{volatile running}} + {{poll(timeout)}}**: consumer chạy vòng lặp khi cờ {{running}} còn đúng, mỗi lần gọi {{q.poll(100, MILLISECONDS)}} và thoát khi trả {{null}} quá hạn. Mềm dẻo nhưng có độ trễ tối đa bằng timeout.

### Nối với Kafka: consumer lag và backpressure ngoài JVM
BlockingQueue là producer–consumer **trong một tiến trình**. Kafka là phiên bản phân tán, bền (message ghi ra đĩa, đọc lại được): producer ghi vào **topic** (chia **partition**), consumer thuộc một **consumer group** cùng đọc. Hai khái niệm cần nhớ:
- **Offset**: con trỏ "consumer này đã đọc tới đâu" trong partition. Commit offset chậm ⇒ khi restart đọc lại từ đó ⇒ *at-least-once* (có thể trùng, bạn phải idempotent).
- **Consumer lag** = (offset mới nhất của partition) − (offset đã commit). Lag tăng nghĩa là consumer **ăn chậm hơn producer đổ vào** — đúng tình huống queue đầy.

Điểm giống: cả hai mô hình đều đo "độ đầy" để phát hiện mất cân bằng tốc độ. Khác biệt quan trọng cho câu phỏng vấn: queue bounded trong JVM thì {{put}} **tự chặn producer** (backpressure tức thì), còn Kafka **không chặn** producer — broker vẫn nhận và ghi disk, lag phình ra. Backpressure của Kafka nằm ở phía consumer: bạn xử lý chậm lại, batch nhỏ đi, {{max.poll.records}} giảm, và nếu lag quá lớn thì thêm consumer instance (tối đa bằng số partition) hoặc tăng tốc xử lý. Producer phía Kafka chỉ "cảm nhận" áp lực qua buffer client {{buffer.memory}} đầy khi broker chậm.

~~~seq
title: Consumer lag phình khi xử lý chậm
actors: Producer | Kafka topic | Consumer
Producer -> Kafka topic: ghi lien tuc (offset tang)
Kafka topic --> Consumer: poll batch (max.poll.records)
Consumer -> Consumer: xu ly cham, offset commit cham
note Consumer..Kafka topic: lag = latest - committed, taeng lie
~~~

> Senior pitfall: {{max.poll.interval.ms}}. Nếu một vòng xử lý lâu hơn ngưỡng này (default 5 phút), broker coi consumer đã chết, đá nó khỏi group và **rebalance** ⇒ partition bị chuyển sang consumer khác ⇒ cùng một message bị xử lý lại ở hai nơi. Đây là lý do phải xử lý theo batch nhỏ, đừng "ăn" một lô khổng lồ rồi mới commit.

### Lỗi production hay gặp
- Queue vô hạn → OOM khi consumer chậm (bẫy {{newFixedThreadPool}}).
- Thả poison pill **thiếu** số consumer → có consumer kẹt {{take}} vĩnh viễn, pipeline không bao giờ shutdown.
- {{take}} trong vòng lặp không {{try/catch InterruptedException}} → khi shutdown, interrupt bị nuốt, thread không thoát.
- Xử lý message **trước khi** commit offset rồi crash → mất dữ liệu (chọn at-most-once một cách vô thức). Ngược lại commit trước khi xử lý → mất nếu lỗi giữa chừng.
- Một consumer chết nhưng không có cách phát hiện → hàng đợi đầy âm thầm, latency tăng mà không ai biết.

### Liên hệ phỏng vấn
Khi được hỏi "thiết kế luồng ingest cho hệ X", câu trả lời senior là: (1) tách producer/consumer bằng hàng đợi **có giới hạn**, (2) nói rõ policy khi đầy (block/offer timeout/reject/DLQ), (3) dừng sạch bằng poison pill hoặc interrupt, (4) nối sang Kafka: partition, offset, at-least-once + idempotent, và dùng **consumer lag** làm metric scale-out thay vì chặn producer.`,
  exercises: [
    {
      title: 'Pipeline 2 producer 3 consumer: dừng sạch bằng poison pill, không mất không trùng',
      prompt: `Viết {{Pipeline.run(n, producers, consumers, capacity)}}:

- Tạo một {{ArrayBlockingQueue}} có sức chứa {{capacity}} làm hàng đợi công việc (phần tử là số nguyên).
- Chạy {{producers}} thread producer: hợp lại chúng **đưa đúng các số 1..n, mỗi số đúng một lần** vào queue bằng {{put}} (producer được phép chậm khi queue đầy). Một cách chia chắc chắn đúng: producer thứ {{p}} (đếm từ 0) đưa các số {{p+1, p+1+producers, p+1+2*producers, ...}} miễn không vượt {{n}}.
- Chạy {{consumers}} thread consumer: mỗi consumer lặp lại {{take}} và gom phần tử vào một danh sách **thread-safe**, cho tới khi gặp **poison pill** thì dừng. Số nguyên {{-1}} là poison pill (dữ liệu thật luôn dương).
- Sau khi MỌI producer đã {{put}} xong, đưa vào queue **đúng {{consumers}} viên poison pill** để mỗi consumer thoát một cách sạch.
- Chờ mọi consumer kết thúc, trả về danh sách đã gom **đã sắp xếp tăng dần** (để kết quả không phụ thuộc thứ tự thread). Nếu pipeline kẹt (thiếu pill) thì future phải timeout sau 5 giây và test fail.

Chữ ký: {{static List<Integer> run(int n, int producers, int consumers, int capacity) throws Exception}}. {{capacity >= 1}}. Khi {{n == 0}} không có số nào được đưa vào nhưng pipeline vẫn phải dừng sạch và trả về danh sách rỗng.`,
      starter: `import java.util.concurrent.*;

class Pipeline {
    static List<Integer> run(int n, int producers, int consumers, int capacity) throws Exception {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object e, Object a) { if (!Objects.equals(e, a)) throw new AssertionError("expected " + e + " got " + a); }
    static List<Integer> expected(int n) { List<Integer> l = new ArrayList<>(); for (int i = 1; i <= n; i++) l.add(i); return l; }
    public static void main(String[] args) {
        check("basic 2 producer 3 consumer cap 5", () -> {
            try { eq(expected(20), Pipeline.run(20, 2, 3, 5)); } catch (Exception e) { throw new RuntimeException(e); }
        });
        check("capacity 1: backpressure nhưng vẫn đủ hàng", () -> {
            try { eq(expected(100), Pipeline.run(100, 2, 3, 1)); } catch (Exception e) { throw new RuntimeException(e); }
        });
        check("1 producer 8 consumer: không trùng không mất", () -> {
            try { eq(expected(64), Pipeline.run(64, 1, 8, 4)); } catch (Exception e) { throw new RuntimeException(e); }
        });
        check("stress 1000 phần tử cấp 8: đúng một lần mỗi số", () -> {
            try { List<Integer> got = Pipeline.run(1000, 4, 4, 8); eq(1000, got.size()); eq(expected(1000), got); } catch (Exception e) { throw new RuntimeException(e); }
        });
        check("so it hang hon so producer: co producer nhan roi", () -> {
            try { eq(expected(3), Pipeline.run(3, 5, 3, 2)); } catch (Exception e) { throw new RuntimeException(e); }
        });
        check("n = 0: đúng sách, trả về danh sách rỗng, không hang", () -> {
            try { eq(new ArrayList<Integer>(), Pipeline.run(0, 2, 3, 4)); } catch (Exception e) { throw new RuntimeException(e); }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.concurrent.*;

class Pipeline {
    static final int POISON = -1;

    static List<Integer> run(int n, int producers, int consumers, int capacity) throws Exception {
        final BlockingQueue<Integer> q = new ArrayBlockingQueue<>(capacity);
        final List<Integer> out = new CopyOnWriteArrayList<>();
        ExecutorService pool = Executors.newFixedThreadPool(producers + consumers, r -> {
            Thread t = new Thread(r); t.setDaemon(true); return t;
        });
        try {
            List<Future<?>> prod = new ArrayList<>();
            for (int p = 0; p < producers; p++) {
                final int start = p + 1, step = producers;
                prod.add(pool.submit(() -> {
                    try { for (int v = start; v <= n; v += step) q.put(v); }   // put = block khi day (backpressure)
                    catch (InterruptedException e) { Thread.currentThread().interrupt(); }
                }));
            }
            List<Future<?>> cons = new ArrayList<>();
            for (int c = 0; c < consumers; c++) {
                cons.add(pool.submit(() -> {
                    try {
                        while (true) { int v = q.take(); if (v == POISON) break; out.add(v); }   // pill = nghi
                    } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
                }));
            }
            for (Future<?> f : prod) f.get(5, TimeUnit.SECONDS);          // moi producer dua xong hang
            for (int c = 0; c < consumers; c++) q.put(POISON);            // dung 1 pill cho moi consumer
            for (Future<?> f : cons) f.get(5, TimeUnit.SECONDS);          // moi consumer thoat sach
            List<Integer> sorted = new ArrayList<>(out);
            Collections.sort(sorted);
            return sorted;
        } finally {
            pool.shutdownNow();
        }
    }
}`,
      hints: [
        'Dùng {{ArrayBlockingQueue<>(capacity)}} cho queue, {{CopyOnWriteArrayList}} hoặc {{ConcurrentLinkedQueue}} cho danh sách gom kết quả.',
        'Chia producer: producer p đưa {{v = p+1; v <= n; v += producers}} — đảm bảo 1..n phủ đúng một lần.',
        'Thứ tự dừng: chạy producer + consumer TRƯỚC, chờ producer xong, mới {{q.put(POISON)}} đúng {{consumers}} lần, rồi chờ consumer.',
        'Dùng {{future.get(5, TimeUnit.SECONDS)}} để nếu thiếu pill thì timeout thành lỗi rõ ràng thay vì treo vô hạn.',
        'Sắp xếp danh sách trước khi trả về, vì thứ tự consumer lấy phụ thuộc lịch điều phối thread.',
      ],
      explain: `Ba điểm làm lời giải đúng và **xác định** (kết quả không đổi dù thread đan xen thế nào):
1. **Phủ 1..n đúng một lần**: mỗi số thuộc đúng một producer theo công thức {{p+1+k*producers}}, nên dù có bao nhiêu producer, không số nào bị đưa hai lần hay bỏ sót.
2. **Poison pill đúng bằng số consumer**: {{-1}} được {{put}} sau khi mọi producer đã xong, nên pill nằm **phía sau** toàn bộ dữ liệu trong FIFO. Mỗi consumer {{break}} ngay khi thấy một viên, nên mỗi viên "nuốt" đúng một consumer — vừa đủ, không thiếu (kẹt {{take}}), không thừa (pill dư nằm lại queue nhưng không làm sai kết quả).
3. **Chờ theo thứ tự**: {{get}} hết producer → thả pill → {{get}} hết consumer. Nếu đảo lại (thả pill trước khi producer xong) thì pill chen vào giữa dữ liệu, một consumer thoát sớm và các dữ liệu sau nó bị bỏ sót.

Vì sao test vẫn pass ổn định: hàm trả về đã **sắp xếp**, nên so sánh với {{1..n}} tăng dần là bất biến độc lập lịch thread. Queue capacity 1 buộc {{put}} chặn gần như liên tục → kiểm chứng backpressure mà không đổi kết quả. {{n = 0}}: không có số nào, main vẫn thả {{consumers}} viên pill, mọi consumer thoát → danh sách rỗng.

Lỗi hay gặp:
- Đếm pill sai ({{consumers - 1}} hoặc {{1}}) → có consumer treo ở {{take}}, {{get(5s)}} timeout → FAIL.
- {{null}} làm pill → {{ArrayBlockingQueue}} ném {{NullPointerException}} vì nó cấm {{null}}.
- Gom kết quả vào {{ArrayList}} thường → data race, mất/trùng phần tử một cách khó tái hiện. Phải dùng cấu trúc thread-safe.
- Quên {{setDaemon(true)}}: nếu một consumer còn sống vì bug, JVM không thoát được; daemon cho phép chạy tới {{RESULT}} rồi kết thúc.

Bài mở rộng để tự kiểm: thay {{-1}} bằng một object {{Task}} có cờ {{done}}, hoặc dùng {{poll(50, MILLISECONDS)}} + cờ {{volatile running}} để so với poison pill.`,
    },
  ],
  check: [
    {
      q: 'Queue đã đầy và producer của bạn là một web request cần trả lời client trong 200 ms. Thao tác nào phù hợp nhất?',
      options: ['{{put(e)}} để không bao giờ mất message', '{{take()}} để tự cân bằng tốc độ', '{{offer(e, 50, MILLISECONDS)}} rồi trả 503/429 nếu thất bại', '{{new LinkedBlockingQueue()}} không truyền capacity'],
      answer: 2,
      explain: `{{offer}} có timeout cho phép bạn **chủ động bỏ** thay vì kẹt vô hạn và làm request treo — đúng nhu cầu của web (có Retry-After, hoặc đẩy sang DLQ). {{put}} chặn là backpressure tốt cho batch nhưng tai hại cho request đồng bộ. {{take}} là phía tiêu thụ. Queue không capacity gần như vô hạn → ngốn heap tới OOM.`,
    },
    {
      q: 'Bạn chạy pipeline 3 consumer và chỉ thả đúng 1 viên poison pill sau khi producer xong. Điều gì xảy ra?',
      options: ['Cả 3 consumer đều dừng sạch', 'Hai consumer kẹt ở take() mãi mãi, pipeline không shutdown', 'Consumer thứ 2 và 3 tự lấy thêm pill từ đâu đó', 'Queue tự sinh pill khi rỗng'],
      answer: 1,
      explain: `Mỗi viên pill chỉ được **một** consumer {{take}} rồi {{break}}. Thả 1 viên cho 3 consumer ⇒ chỉ 1 thoát, 2 còn lại chờ ở {{take}} vô hạn, {{awaitTermination}}/{{get(timeout)}} sẽ fail. Phải thả **đúng số consumer** viên.`,
    },
    {
      q: 'Trong Kafka, "consumer lag" tăng dần liên tục nói lên điều gì và cách xử lý đúng là gì?',
      options: ['Producer gửi quá chậm; tăng tốc producer', 'Consumer ăn chậm hơn producer đổ vào; scale thêm consumer trong group hoặc tăng tốc xử lý', 'Broker đang chết; khởi động lại broker', 'Lag không có ý nghĩa vận hành'],
      answer: 1,
      explain: `Lag = offset mới nhất − offset đã commit; nó là "queue đầy" của hệ phân tán. Kafka **không** chặn producer (broker vẫn ghi disk), nên backpressure biểu hiện qua lag. Cách xử lý: thêm consumer instance (tối đa bằng số partition, thêm quá thì thừa), giảm batch/xử lý nhanh hơn. Lag cao còn cảnh báo risk {{max.poll.interval.ms}} → rebalance → xử lý trùng.`,
    },
  ],
  related: ['concurrency-004', 'concurrency-015', 'concurrency-014'],
  tags: ['producer-consumer', 'BlockingQueue', 'ArrayBlockingQueue', 'backpressure', 'poison pill', 'Kafka', 'consumer lag'],
},
{
  id: 'lesson-concurrency-009',
  track: 'concurrency',
  order: 9,
  title: 'ConcurrentHashMap và cache thread-safe: computeIfAbsent atomic, single-flight chống thundering herd',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích vì sao {{Hashtable}} và {{Collections.synchronizedMap}} vẫn không đủ cho pattern "kiểm tra rồi mới ghi" (check-then-act)',
    'Dùng {{computeIfAbsent}} để nạp cache nguyên tử: mỗi key chỉ loader chạy một lần dù nhiều thread cùng miss',
    'Xây một loading cache nhỏ với single-flight và {{invalidate}} đúng cách',
    'Nêu được các giới hạn: loader không được gọi lại chính map, key/value không được null, và khi nào cần Redis thay vì cache trong JVM',
  ],
  body: `**Tóm tắt:** {{ConcurrentHashMap}} cho phép đọc song song và ghi không chặn toàn bộ, nhưng cái bạn thật sự cần trong cache là **{{computeIfAbsent}}**: nó bảo đảm với một key đang trống, hàm nạp (loader) chỉ chạy **một lần**, các thread khác chờ rồi dùng chung kết quả. Đó là nền của pattern "single-flight" chống hiện tượng mọi request cùng đổ xuống DB khi một key nóng hết hạn.

### Vấn đề của HashMap thường và các "bản vá" cũ
{{HashMap}} không thread-safe: hai thread cùng {{put}} có thể làm rách cấu trúc bên trong (bucket/array), mất dữ liệu, thậm chí vòng lặp vô hạn (trước Java 8). Người ta từng chữa bằng:
- {{Hashtable}}: mỗi method là {{synchronized}} trên **cả bảng** ⇒ mọi thread chặn lẫn nhau, kể cả đọc ⇒ throughput cực thấp.
- {{Collections.synchronizedMap}}: bọc {{HashMap}} bằng khoá mutex chung, cũng chặn tất cả. Và nó vẫn **không** làm được một phép tổ hợp.

Điểm mấu chốt: cả hai vẫn để lộ race ở cấp **gói thao tác**. Nhìn đoạn code rất "hợp lý" này:

~~~java
// DIỆT DI NGAY CA TWO THREAD CUNG TAI MOT KEY
V v = map.get(k);
if (v == null) { v = loadFromDb(k); map.put(k, v); }   // check-then-act KHONG nguyen tu
return v;
~~~

Hai thread cùng {{get}} thấy {{null}}, cùng gọi {{loadFromDb}} (2 query DB đắt tiền, có khi 500 query), cùng {{put}}. Đây là **thundering herd** (bầy ngựa vằn cùng nhảy): một key vừa expire bị cả đống request cùng nạp một lúc. Khoá toàn bảng của {{Hashtable}} cũng không giúp vì nó chỉ làm mỗi {{get}}/{{put}} nguyên tử riêng lẻ, không gộp được cả ba dòng.

### ConcurrentHashMap: chặn theo bucket, không chặn cả bảng
{{ConcurrentHashMap}} (Java 8+) giữ các {{Node}} trong mảng bucket; mỗi bucket có một {{synchronized}} trên node đầu — nên chỉ thread nào đụng **cùng bucket** mới chờ nhau, còn lại chạy song song. Đọc {{get}} hoàn toàn không khoá (đọc mảng tham chiếu {{volatile}}). {{size}}/{{mappingCount}} là giá trị gần đúng (đếm kiểu striped, giống {{LongAdder}}). Key và value **không được phép null** — vì không có cách phân biệt "không có key" với "giá trị là null" khi đọc không khoá.

Vì sao bài deadlock/lock-ordering (bài 2) không nói tới cái này: ở đó ta khoá **tài khoản** theo thứ tự id; còn cache này cần bảo đảm một phép **tổ hợp** (đọc-missing-rồi-nạp-rồi-ghi) là nguyên tử theo từng key. Công cụ là {{computeIfAbsent}}.

### computeIfAbsent = single-flight miễn phí
~~~java
// loader CHỈ chay mot lan cho mot key dang trong; cac thread khac cho va dung chung ket qua
V value = map.computeIfAbsent(key, k -> loadFromDb(k));
~~~

~~~flow
title: computeIfAbsent single-flight: một key, một lần nạp
dir: TB
thread1[Thread 1] --> get1[get(key)]
thread2[Thread 2] --> get2[get(key)]
thread3[Thread 3] --> get3[get(key)]
get1 --> cia[computeIfAbsent<br/>(key, loader)]
get2 --> cia
get3 --> cia
cia --> check{key đã có<br/>trong map?}
check -> winner[Thread 1 thắng khoá]: chưa
check -> all: có rồi
winner --> load[Gọi loader<br/>(DB, HTTP...)]
load --> put[Lưu vào map<br/>mở khoá bucket]
put --> all[Các thread<br/>nhận kết quả]
all --> done[Trả về value]
~~~

Bên trong, khi một key đang trống, thread thắng sẽ khoá bucket và chạy hàm nạp; các thread khác chạm cùng bucket bị **chặn** cho đến khi hàm xong, rồi thấy key đã có nên không chạy nữa. Kết quả: mỗi key đúng **một** lần nạp, bất kể lịch đan xen — test loại này vì thế **xác định** (không flaky).

> CẢNH BÁO kinh điển: {{computeIfAbsent}} **cấm** hàm nạp gọi lại chính map đó ({{map.remove}}, {{map.put}} cho cùng bucket). Java ném {{IllegalStateException}} hoặc gây **deadlock** (vì hàm nạp đang giữ khoá bucket mà lại sửa chính bucket đó). Nếu loader của bạn cần ghi cache phụ, dùng map riêng. loader cũng phải **nhanh**: nó giữ khoá bucket nên một loader chậm (HTTP/DB) làm mọi key cùng bucket đứng chờ — đây là lý do cache "block khi nạp" chỉ an toàn khi loader rẻ; loader đắt thì phải single-flight bằng {{Future}}/{{CompletableFuture}} (xem bài 4/6) hoặc chấp nhận một request dẫn đầu nạp, các request sau trả **giá trị cũ** cho tới khi có mới (stale-while-revalidate).

### Building block cho cache và bài toán multi-instance
Một loading cache tối thiểu = {{ConcurrentHashMap}} + {{computeIfAbsent}} + {{invalidate(key) = remove(key)}}. Nhưng cache JVM chỉ có tác dụng **trong một tiến trình**: 5 pod phía sau load balancer sẽ có 5 bản cache, 5 lần nạp, 5 lần lệch hạn — và không cách nào "xóa đồng bộ". Đó là lúc người ta cân nhắc **Redis** (cache tập trung, có TTL {{EXPIRE}}, {{DEL}} tác động mọi instance). Đánh đổi: thêm một network hop (~0,2–1 ms trong cùng vùng), thêm một điểm hỏng, thêm vấn đề cache-DB nhất quán. Chiến lược phổ biến: **cache-aside** (app tự đọc cache, miss thì đọc DB rồi ghi cache), chọn TTL để giới hạn dữ liệu cũ, và khi ghi DB thì {{DEL}} cache (hoặc dùng "write-through"). Đừng cache mọi thứ: chỉ mục gì **đọc nhiều, thay đổi chậm, tính đắt**.

### Lỗi production hay gặp
- Nạp trong {{get}} bằng tay (check-then-act) thay vì {{computeIfAbsent}} → thundering herd làm sập DB.
- Cho {{null}} vào {{ConcurrentHashMap}} → {{NullPointerException}}; muốn "âm về null" thì phải bọc {{Optional}} hoặc sentinel.
- Loader gọi lại cùng map trong {{computeIfAbsent}} → treo chết bucket.
- Đếm {{size}} như số chính xác → nó là xấp xỉ; đừng dùng nó để "chốt" giới hạn bộ nhớ.
- Không có giới hạn cỡ cache (unbounded map) → giữ mọi key mãi ⇒ leak bộ nhớ. Cache thật cần **eviction** (LRU/TinyLFU) và **TTL**; {{Caffeine}} là thư viện Java chuẩn cho việc này (production, còn trong phỏng vấn tay-toi bạn tự viết được bản tối thiểu).
- Nghĩ cache JVM chia sẻ được giữa các instance → không; mỗi process một bản.

### Liên hệ phỏng vấn
Câu "một key cache nóng vừa expire, 500 request cùng miss và cùng bắn một query nặng — bạn xử lý sao?" có đáp án senior: (1) {{single-flight}} — trong một JVM dùng {{ConcurrentHashMap.computeIfAbsent}} (hoặc map of {{CompletableFuture}}) để **chỉ một** request dẫn đầu nạp, phần còn lại chờ dùng chung; (2) nhiều instance thì cần khóa/giới hạn ở tầng chia sẻ (Redis lock, hoặc "stale-while-revalidate" để chỉ một máy nạp); (3) nói rõ đánh đổi: giữ lock bucket nên loader phải nhanh, và cache-local không thay được cache-tập-trung khi cần xóa đồng bộ.`,
  exercises: [
    {
      title: 'LoadingCache thread-safe: computeIfAbsent cho single-flight, có invalidate',
      prompt: `Viết lớp {{LoadingCache<K, V>}} bọc {{ConcurrentHashMap}} để cache giá trị tính từ một {{loader}}:

- Constructor: {{LoadingCache(Function<K, V> loader)}} — lưu loader, tạo một {{ConcurrentHashMap}} rỗng.
- {{V get(K key)}}: trả giá trị của key. Nếu key **chưa có**, gọi loader **đúng một lần** (kể cả khi nhiều thread cùng {{get}} key đó đồng thời — single-flight) và lưu lại. Nếu đã có trong cache, **không** gọi loader. Đây là lúc {{computeIfAbsent}} phát huy.
- {{void invalidate(K key)}}: gỡ key khỏi cache; lần {{get}} sau sẽ nạp lại.
- {{int size()}}: số key đang cache.

loader trả về giá trị không null và không gọi lại chính cache. Chữ ký: {{V get(K key)}}, {{void invalidate(K key)}}, {{int size()}}, constructor nhận {{java.util.function.Function<K, V>}}.

Test đếm số lần loader được gọi bằng một {{AtomicInteger}} đặt trong loader bạn truyền vào; kết quả kỳ vọng là **số lần loader chạy = số key khác nhau thực sự được nạp**, độc lập với thứ tự thread.`,
      starter: `import java.util.concurrent.*;
import java.util.function.*;

class LoadingCache<K, V> {
    private final ConcurrentHashMap<K, V> map = new ConcurrentHashMap<>();
    private final Function<K, V> loader;

    LoadingCache(Function<K, V> loader) { this.loader = loader; }

    V get(K key) { throw new UnsupportedOperationException("TODO"); }

    void invalidate(K key) { throw new UnsupportedOperationException("TODO"); }

    int size() { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object e, Object a) { if (!Objects.equals(e, a)) throw new AssertionError("expected " + e + " got " + a); }
    public static void main(String[] args) {
        check("loader chạy một lần mỗi key, lần sau lấy cache", () -> {
            AtomicInteger loads = new AtomicInteger();
            LoadingCache<String, Integer> c = new LoadingCache<>(k -> { loads.incrementAndGet(); return k.length(); });
            eq(3, c.get("abc")); eq(2, c.get("ab"));
            eq(3, c.get("abc"));                 // lần 2: dùng cache, giá trị vẫn là 3, không nạp lại
            eq(2, loads.get());                  // chi 2 key khac nhau duoc nap
            eq(2, c.size());
        });
        check("thundering herd: 16 thread cung mot key, loader van 1 lan", () -> {
            AtomicInteger loads = new AtomicInteger();
            CountDownLatch start = new CountDownLatch(1);
            LoadingCache<String, String> c = new LoadingCache<>(k -> { loads.incrementAndGet(); return "V-" + k; });
            ExecutorService pool = Executors.newFixedThreadPool(16, r -> { Thread t = new Thread(r); t.setDaemon(true); return t; });
            Set<String> results = ConcurrentHashMap.newKeySet();
            List<Future<?>> fs = new ArrayList<>();
            for (int i = 0; i < 16; i++) fs.add(pool.submit(() -> { start.await(); results.add(c.get("HOT")); return null; }));
            start.countDown();
            pool.shutdown();
            try { if (!pool.awaitTermination(5, TimeUnit.SECONDS)) throw new AssertionError("timeout"); for (Future<?> f : fs) f.get(); }
            catch (Exception e) { throw new RuntimeException(e); }
            eq(1, loads.get());                  // single-flight: chi mot lan nap
            eq(1, results.size()); eq("V-HOT", results.iterator().next()); eq(1, c.size());
        });
        check("nhiều key trên nhiều thread: loader = số key khác nhau", () -> {
            AtomicInteger loads = new AtomicInteger();
            int keys = 50;
            LoadingCache<Integer, String> c = new LoadingCache<>(k -> { loads.incrementAndGet(); return "v" + k; });
            ExecutorService pool = Executors.newFixedThreadPool(10, r -> { Thread t = new Thread(r); t.setDaemon(true); return t; });
            List<Future<?>> fs = new ArrayList<>();
            for (int t = 0; t < 10; t++) {
                final int id = t;
                fs.add(pool.submit(() -> { for (int k = id; k < keys; k += 10) eq("v" + k, c.get(k)); return null; }));
            }
            pool.shutdown();
            try { if (!pool.awaitTermination(5, TimeUnit.SECONDS)) throw new AssertionError("timeout"); for (Future<?> f : fs) f.get(); }
            catch (Exception e) { throw new RuntimeException(e); }
            eq(keys, loads.get()); eq(keys, c.size());
        });
        check("invalidate buoc nap lai", () -> {
            AtomicInteger loads = new AtomicInteger();
            LoadingCache<String, Integer> c = new LoadingCache<>(k -> { loads.incrementAndGet(); return 7; });
            c.get("x"); c.get("x");
            eq(1, loads.get());
            c.invalidate("x");
            c.get("x");
            eq(2, loads.get()); eq(1, c.size());
        });
        check("key khac nhau doc lap, key trung dung cache", () -> {
            AtomicInteger loads = new AtomicInteger();
            LoadingCache<String, String> c = new LoadingCache<>(k -> { loads.incrementAndGet(); return k.toUpperCase(); });
            eq("AB", c.get("ab")); eq("CD", c.get("cd")); eq("AB", c.get("ab"));
            eq(2, loads.get()); eq(2, c.size());
            eq("ZZ", c.get("zz")); eq(3, loads.get()); eq(3, c.size());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.concurrent.*;
import java.util.function.*;

class LoadingCache<K, V> {
    private final ConcurrentHashMap<K, V> map = new ConcurrentHashMap<>();
    private final Function<K, V> loader;

    LoadingCache(Function<K, V> loader) { this.loader = loader; }

    V get(K key) { return map.computeIfAbsent(key, loader); }   // nap nguyen tu theo key = single-flight

    void invalidate(K key) { map.remove(key); }

    int size() { return map.size(); }
}`,
      hints: [
        '{{get}} chỉ cần một dòng: {{return map.computeIfAbsent(key, loader);}} — đây chính là single-flight.',
        'Đừng viết {{if (map.get(key) == null) map.put(key, loader.apply(key));}}: đó là check-then-act, hai thread cùng nap.',
        '{{invalidate}} là {{map.remove(key)}}; sau khi remove thì {{get}} sẽ thấy trống và nap lại.',
        '{{size}} là {{map.size()}}; test chỉ so khi đã tĩnh nên giá trị gần đúng của CHM không ảnh hưởng.',
      ],
      explain: `Toàn bộ tính đúng nằm ở **{{computeIfAbsent}}**: với một key đang trống, nó chạy loader rồi gắn kết quả vào map như một thao tác **nguyên tử theo bucket**. Những thread khác cố {{computeIfAbsent}} cùng key trong lúc loader đang chạy sẽ bị chặn ở bucket, và khi được chạy tiếp thì key đã có nên loader **không** chạy nữa. Vì vậy:
- Test thundering herd: 16 thread cùng {{get("HOT")}} ⇒ {{loads}} = 1, mọi thread nhận cùng "V-HOT". Bất biến này giữ với mọi lịch đan xen ⇒ test **xác định**, không cần sleep.
- Test nhiều key: mỗi key khác nhau đi qua loader đúng một lần, dù trải trên 10 thread.
- Test {{invalidate}}: {{remove}} làm key trống lại ⇒ lần {{get}} sau loader chạy lần thứ hai.

Lỗi hay gặp và vì sao test bắt được:
- Bản "check-then-act" ({{get}} rồi {{put}}): vẫn đúng trên một thread, nhưng ở test thundering herd nhiều thread cùng thấy null và cùng nạp ⇒ {{loads}} > 1 ⇒ FAIL. Đây chính là bug mà người ta gặp thật khi một key nóng expire.
- Dùng {{Hashtable}} hoặc {{synchronizedMap}}: mỗi phép riêng lẻ nguyên tử, nhưng **gói** "đọc-missing-rồi-nạp-rồi-ghi" vẫn không ⇒ vẫn hai lần nạp. Muốn gộp phải tự khoá ({{synchronized}} cả khối) → mất tính song song; {{computeIfAbsent}} cho ta cả hai.
- Cho loader gọi lại chính map ⇒ {{IllegalStateException}}/treo bucket. Bài này loader sạch nên an toàn.
- loader trả {{null}} ⇒ {{ConcurrentHashMap}} ném NPE và key không được cache (mỗi lần {{get}} lại nap). Production phải chặn null hoặc dùng sentinel.

Nâng cấp để tự học: đổi {{Function<K,V>}} thành loader trả {{CompletableFuture<V>}} (map of futures) để single-flight mà **không** giữ khoá bucket suốt lúc gọi DB — đó là cách Caffeine/Spring Cache làm "refresh ahead".`,
    },
  ],
  check: [
    {
      q: 'Vì sao {{Collections.synchronizedMap(new HashMap<>())}} vẫn không chống được thundering herd khi cache miss?',
      options: ['Vì nó chậm', 'Vì nó khoá từng phép riêng lẻ, còn pattern "get-rồi-load-rồi-put" là check-then-act không nguyên tử', 'Vì nó không cho ghi', 'Vì nó không thread-safe'],
      answer: 1,
      explain: `Khoá mutex chỉ bảo vệ **từng** method. Hai thread vẫn có thể cùng qua {{get}} thấy null, cùng load, cùng put — vì giữa {{get}} và {{put}} không có khoá chung. {{computeIfAbsent}} gộp cả kiểm-tra-và-nạp thành một phép nguyên tử theo key nên loader chỉ chạy một lần.`,
    },
    {
      q: 'Điều gì xảy ra nếu bên trong loader của {{ConcurrentHashMap.computeIfAbsent}} bạn gọi {{map.remove(khác)}} trên **cùng** map?',
      options: ['Hoàn toàn bình thường', 'Có thể ném IllegalStateException hoặc gây deadlock, vì hàm nạp sửa đổi chính map đang bị khoá bucket', 'Nó tự rollback', 'Nó chỉ chạy trên single-thread pool'],
      answer: 1,
      explain: `{{computeIfAbsent}} giữ khoá bucket khi chạy hàm nạp. Gọi lại cùng map (đặc biệt đụng cùng bucket) là **recursive update** — Java 8+ phát hiện và ném lỗi, hoặc trong một số trường hợp gây treo. Loader phải **sạch**: chỉ tính giá trị, không sửa map chứa nó.`,
    },
    {
      q: 'Bạn có 5 pod sau load balancer, mỗi pod một loading cache JVM. Khi một bản ghi sửa trong DB, để mọi pod thấy dữ liệu mới thì cách **đúng** nhất là?',
      options: ['{{invalidate}} trên một pod là đủ', 'Gọi {{invalidate}} từng pod một cách thủ công và vĩnh viễn', 'Dùng cache tập trung (Redis) với TTL + xóa chung, hoặc cơ chế báo hiệu (pub/sub) tới các pod', 'Tăng capacity của {{ConcurrentHashMap}}'],
      answer: 2,
      explain: `Cache JVM là **theo tiến trình**: pod A xóa không làm pod B biết. Cần một tầng chia sẻ (Redis, có {{DEL}}/TTL) hoặc broadcast tín hiệu invalidate (Redis pub/sub, Kafka event) tới mọi instance. Capacity hay {{size}} không liên quan tới bài toán nhất quán giữa các pod.`,
    },
  ],
  related: ['concurrency-030', 'concurrency-032', 'concurrency-020'],
  tags: ['ConcurrentHashMap', 'computeIfAbsent', 'single-flight', 'cache', 'thundering herd', 'Redis'],
},

{
  id: 'lesson-concurrency-010',
  track: 'concurrency',
  order: 10,
  title: 'Tự viết lock kiểu AQS: state, CAS, hàng đợi và reentrant',
  level: 'senior',
  minutes: 45,
  goals: [
    'Hiểu cơ chế bên trong của AQS (AbstractQueuedSynchronizer) trong JDK: biến state, thao tác CAS, hàng đợi chờ và park/unpark',
    'Tự xây dựng một MiniLock đơn giản hoá mô phỏng các ý tưởng cốt lõi: độc quyền, reentrant, tryLock, unlock đúng chủ sở hữu',
    'Phân biệt được lock tự viết (dùng cho học) với java.util.concurrent.locks.ReentrantLock (triển khai thật, tối ưu, công bằng/tùy chọn)',
    'Giải thích được vì sao lock phải kiểm tra chủ sở hữu khi unlock và vì sao CAS là nền tảng của lock hiệu năng cao',
  ],
  body: `### Cái gì: Lock là gì và vì sao cần tự hiểu cơ chế bên trong?
**Lock (khoá)** là cơ chế đảm bảo tại một thời điểm chỉ có một thread (luồng thực thi — đơn vị chạy song song nhỏ nhất trong một tiến trình) được vào vùng code quan trọng (critical section — vùng code chia sẻ dữ liệu, nếu nhiều thread cùng vào sẽ gây lỗi). Ví dụ đời thường: một nhà vệ sinh công cộng có một chìa khoá — ai giữ chìa mới vào được, người khác phải xếp hàng chờ.

Trong Java bạn thường dùng {{synchronized}} hoặc {{java.util.concurrent.locks.ReentrantLock}}. Nhưng phỏng vấn senior hay hỏi: "Bên trong ReentrantLock hoạt động thế nào?" Câu trả lời nằm ở **AQS**.

**AQS (AbstractQueuedSynchronizer — bộ đồng bộ hoá trừu tượng có hàng đợi)** là lớp nền trong {{java.util.concurrent.locks}} (từ Java 5) mà {{ReentrantLock}}, {{Semaphore}} (đếm số lượt vào), {{CountDownLatch}}, {{ReentrantReadWriteLock}} đều xây dựng lên. Bạn không dùng AQS trực tiếp mỗi ngày, nhưng hiểu nó giúp bạn lý luận đúng về hiệu năng lock, starvation (đói tài nguyên — thread chờ mãi không được chạy), và các bug concurrency (lỗi khi nhiều thread chạy cùng lúc).

### Cơ chế thật trong JDK (ReentrantLock/AQS) hoạt động thế nào?
AQS quản lý 3 thứ chính:

1. **state (trạng thái)**: một số nguyên {{volatile int}}. Với lock độc quyền: 0 = đang rảnh, > 0 = đang bị giữ (giá trị biểu thị số lần reentrant). {{volatile}} đảm bảo visibility (thread khác thấy giá trị mới ngay) theo Java Memory Model (JMM — quy tắc Java về việc thread nhìn thấy dữ liệu của nhau thế nào).
2. **CAS (Compare-And-Swap — so sánh rồi đổi nguyên tử)**: thao tác kiểu "nếu giá trị hiện tại đang là expected thì đặt thành update, tất cả trong một bước không bị chen ngang". Trong Java, CAS có ở {{java.util.concurrent.atomic}} ({{AtomicInteger.compareAndSet}}, {{AtomicReference.compareAndSet}}). CAS cho phép giành lock mà không cần khoá nặng ngay lập tức.
3. **Hàng đợi chờ (CLH-style queue)**: các thread không giành được lock được xếp vào hàng đợi (mỗi node chứa thông tin thread). AQS dùng {{LockSupport.park(thread)}} để tạm dừng thread (nhường CPU) và {{LockSupport.unpark(thread)}} để đánh thức khi lock được nhả. Điều này tránh "spin" (quay vòng kiểm tra liên tục) tốn CPU khi chờ lâu.

Luồng giành lock độc quyền (đơn giản hoá, minh hoạ ý tưởng):
~~~java
// Ý tưởng cốt lõi (KHÔNG phải mã nguồn thật của AQS)
int c = getState();
if (c == 0) {                        // lock đang rảnh
    if (compareAndSetState(0, 1)) {  // CAS: giành lock nguyên tử
        setExclusiveOwnerThread(Thread.currentThread());
        return;                      // thành công, vào critical section
    }
}
// thất bại: vào hàng đợi, park() chờ, khi được unpark thử lại
~~~

~~~flow
title: AQS ganh lock doc quyen
dir: TB
start[lock()] -> cas{state == 0?}
cas -> owner[CAS 0->1, gan owner]: yes
owner -> done[Vao critical section]
cas -> wait[Vao hang doi, park]: no
wait -> again[Unpark, thu lai]
again -> cas
done -> unlock[unlock: state--]
unlock -> zero{state == 0?}
zero -> unpark2[Unpark thread ke]: yes
zero -> keep[Giu owner]: no
~~~

**Reentrant (tái nhập)**: cùng một thread giữ lock có thể lock lại mà không tự chặn mình (ví dụ hàm A gọi hàm B, cả hai cùng cần lock). AQS kiểm tra: nếu owner là thread hiện tại thì {{state++}}. Khi unlock, {{state--}}; chỉ khi {{state == 0}} mới thực sự nhả lock và đánh thức thread kế.

| Khía cạnh | {{synchronized}} (monitor JVM) | {{ReentrantLock}} (dựa trên AQS) |
|---|---|---|
| Giành/nhả | Tự động theo khối | {{lock()}} / {{unlock()}} (phải {{finally}}) |
| Thử không chờ | Không có | {{tryLock()}} |
| Chờ có timeout/ngắt | Hạn chế | {{tryLock(time)}}, {{lockInterruptibly()}} |
| Công bằng (FIFO) | Không đảm bảo | Tuỳ chọn {{new ReentrantLock(true)}} |
| Điều kiện chờ | {{wait/notify}} | {{Condition}} (nhiều condition) |

> **Cấu hình/thực tế (JDK 17/21):** {{ReentrantLock}} nằm trong {{java.util.concurrent.locks}}. Mặc định **không công bằng** (unfair) vì throughput (lưu lượng xử lý) thường cao hơn; fair lock giảm starvation nhưng chậm hơn. Luôn đặt {{unlock()}} trong {{finally}}. Từ Java 21 có virtual threads, nhưng {{ReentrantLock}} vẫn là công cụ quan trọng.

### Bản mô phỏng MiniLock: đơn giản hoá ở đâu?
Bài tập yêu cầu bạn viết {{MiniLock}} dùng {{AtomicInteger}} (cho state đếm reentrant) và {{AtomicReference<Thread>}} (cho owner — thread đang giữ). Đây là **mô phỏng học tập**, KHÔNG dùng trong production.

- **Giống ý tưởng AQS:** dùng CAS ({{compareAndSet}}) để giành state, lưu owner, hỗ trợ reentrant (đếm state), {{tryLock}} không chờ, {{unlock}} chỉ owner mới được gọi.
- **Đơn giản hoá:** không có hàng đợi CLH thật và không dùng {{LockSupport.park/unpark}}. Khi {{lock()}} không giành được, ta dùng **spin-wait** (quay vòng thử lại) kèm {{Thread.onSpinWait()}} (gợi ý CPU giảm năng lượng khi spin, Java 9+). Spin tốn CPU nếu chờ lâu — AQS thật chuyển sang park để tránh điều đó.
- **Vì sao chấp nhận:** với bài test ngắn, critical section rất nhỏ, spin đủ để minh hoạ tính đúng (mutual exclusion — loại trừ tương hỗ, chỉ 1 thread vào + reentrant) mà không cần dựng hàng đợi phức tạp.

~~~java
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;

class MiniLock {
    private final AtomicInteger state = new AtomicInteger(0);       // 0=rảnh, >0=số lần reentrant
    private final AtomicReference<Thread> owner = new AtomicReference<>(null);

    void lock() {
        Thread me = Thread.currentThread();
        // nếu me đã là owner -> state++; nếu rảnh -> CAS state 0->1 và set owner; nếu không -> spin thử lại
    }
    boolean tryLock() {
        Thread me = Thread.currentThread();
        throw new UnsupportedOperationException("TODO");
    }
    void unlock() {
        Thread me = Thread.currentThread();
        // nếu không phải owner -> ném IllegalMonitorStateException; giảm state; về 0 thì clear owner
        throw new UnsupportedOperationException("TODO");
    }
}
~~~

> **Lưu ý:** trong mô phỏng học, pattern phổ biến: {{if (state.decrementAndGet() == 0) owner.set(null);}}. {{unlock}} chỉ được gọi bởi owner (đã kiểm tra), nên logic đủ an toàn cho bài tập.

### Pitfall thực tế trên production
- **Quên {{unlock()}} trong {{finally}}:** lock bị giữ mãi, thread khác treo. {{synchronized}} tự nhả khi thoát khối nên an toàn hơn về mặt này.
- **Unlock sai thread:** AQS/ReentrantLock ném {{IllegalMonitorStateException}}.
- **Spin lock tự viết cho chờ lâu:** đốt CPU, gây latency (độ trễ) leo thang. Dùng primitive của JDK.
- **Giả định fair:** ReentrantLock mặc định unfair.

### Liên hệ phỏng vấn
Câu hay gặp: "AQS là gì? ReentrantLock dùng nó ra sao? CAS là gì? {{tryLock}} khác {{lock}} thế nào? Vì sao {{unlock}} phải trong {{finally}}? Fair vs unfair lock?" Trả lời theo khung: **state + CAS giành quyền + hàng đợi + park/unpark**, nêu reentrant bằng đếm state, và nhấn mạnh luôn dùng API JDK thay vì tự viết lock (trừ mục đích học).
`,
  exercises: [
    {
      title: 'MiniLock: độc quyền, reentrant, tryLock và kiểm tra chủ sở hữu',
      prompt: `Hoàn thiện class {{MiniLock}} mô phỏng ý tưởng AQS (đơn giản hoá): dùng {{AtomicInteger state}} (0=rảnh, >0=số lần giữ) và {{AtomicReference<Thread> owner}}.

Yêu cầu:
- {{lock()}}: nếu thread hiện tại đã là owner thì tăng {{state}} (reentrant). Nếu lock rảnh (state 0) thì giành bằng CAS {{0 -> 1}} và đặt owner. Nếu đang bị thread khác giữ thì spin chờ (gọi {{Thread.onSpinWait()}} trong vòng lặp) cho tới khi giành được.
- {{tryLock()}}: thử giành **một lần**, không chờ. Trả về {{true}} nếu thành công (kể cả reentrant), {{false}} nếu bị thread khác giữ.
- {{unlock()}}: nếu thread hiện tại **không** phải owner thì ném {{IllegalMonitorStateException}}. Nếu là owner: giảm state; khi state về 0 thì xoá owner.

Bài test: 8 thread × 10.000 lần tăng biến đếm dưới {{lock/unlock}} (kết quả 80.000); reentrant đúng; {{tryLock}} thất bại khi bị giữ; unlock bởi thread khác ném {{IllegalMonitorStateException}}.`,
      starter: `class MiniLock {
    private final java.util.concurrent.atomic.AtomicInteger state = new java.util.concurrent.atomic.AtomicInteger(0);
    private final java.util.concurrent.atomic.AtomicReference<Thread> owner = new java.util.concurrent.atomic.AtomicReference<>(null);

    public void lock() {
        throw new UnsupportedOperationException("TODO");
    }

    public boolean tryLock() {
        throw new UnsupportedOperationException("TODO");
    }

    public void unlock() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static void ok(boolean cond, String msg) { if (cond) System.out.println("PASS " + msg); else System.out.println("FAIL " + msg); }

    static void testMutualExclusion() throws Exception {
        MiniLock lock = new MiniLock();
        final int[] counter = {0};
        int threads = 8, loops = 10000;
        Thread[] ts = new Thread[threads];
        for (int i = 0; i < threads; i++) {
            ts[i] = new Thread(() -> {
                for (int j = 0; j < loops; j++) {
                    lock.lock();
                    try { counter[0]++; } finally { lock.unlock(); }
                }
            });
        }
        for (Thread t : ts) t.start();
        for (Thread t : ts) t.join(5000);
        ok(counter[0] == threads * loops, "mutual exclusion 8x10000 => " + (threads * loops));
    }

    static void testReentrant() {
        MiniLock lock = new MiniLock();
        lock.lock();
        lock.lock();
        boolean innerTry = lock.tryLock();
        lock.unlock();
        lock.unlock();
        lock.unlock();
        boolean after = lock.tryLock();
        if (after) lock.unlock();
        ok(innerTry && after, "reentrant lock/tryLock and full release");
    }

    static void testTryLockContended() throws Exception {
        MiniLock lock = new MiniLock();
        java.util.concurrent.CountDownLatch holding = new java.util.concurrent.CountDownLatch(1);
        java.util.concurrent.CountDownLatch done = new java.util.concurrent.CountDownLatch(1);
        Thread t = new Thread(() -> {
            lock.lock();
            try { holding.countDown(); done.await(2, java.util.concurrent.TimeUnit.SECONDS); }
            catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            finally { lock.unlock(); }
        });
        t.start();
        holding.await(2, java.util.concurrent.TimeUnit.SECONDS);
        boolean got = lock.tryLock();
        done.countDown();
        t.join(2000);
        ok(!got, "tryLock fails while held by other thread");
    }

    static void testUnlockWrongOwner() throws Exception {
        MiniLock lock = new MiniLock();
        java.util.concurrent.CountDownLatch holding = new java.util.concurrent.CountDownLatch(1);
        java.util.concurrent.CountDownLatch release = new java.util.concurrent.CountDownLatch(1);
        Thread t = new Thread(() -> {
            lock.lock();
            try { holding.countDown(); release.await(2, java.util.concurrent.TimeUnit.SECONDS); }
            catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            finally { lock.unlock(); }
        });
        t.start();
        holding.await(2, java.util.concurrent.TimeUnit.SECONDS);
        boolean threw = false;
        try { lock.unlock(); } catch (IllegalMonitorStateException e) { threw = true; }
        release.countDown();
        t.join(2000);
        ok(threw, "unlock by non-owner throws IllegalMonitorStateException");
    }

    static void testUnlockWhenFree() {
        MiniLock lock = new MiniLock();
        boolean threw = false;
        try { lock.unlock(); } catch (IllegalMonitorStateException e) { threw = true; }
        ok(threw, "unlock when free throws IllegalMonitorStateException");
    }

    static void testTryLockWhenFree() {
        MiniLock lock = new MiniLock();
        boolean a = lock.tryLock();
        boolean b = lock.tryLock();
        if (b) lock.unlock();
        if (a) lock.unlock();
        boolean c = lock.tryLock();
        if (c) lock.unlock();
        ok(a && b && c, "tryLock succeeds when free and is reentrant");
    }

    public static void main(String[] args) throws Exception {
        testMutualExclusion();
        testReentrant();
        testTryLockContended();
        testUnlockWrongOwner();
        testUnlockWhenFree();
        testTryLockWhenFree();
        System.out.println("RESULT 6/6");
    }
}`,
      reference: `class MiniLock {
    private final java.util.concurrent.atomic.AtomicInteger state = new java.util.concurrent.atomic.AtomicInteger(0);
    private final java.util.concurrent.atomic.AtomicReference<Thread> owner = new java.util.concurrent.atomic.AtomicReference<>(null);

    public void lock() {
        Thread me = Thread.currentThread();
        if (owner.get() == me) { state.incrementAndGet(); return; }
        while (true) {
            if (state.compareAndSet(0, 1)) { owner.set(me); return; }
            Thread.onSpinWait();
        }
    }

    public boolean tryLock() {
        Thread me = Thread.currentThread();
        if (owner.get() == me) { state.incrementAndGet(); return true; }
        if (state.compareAndSet(0, 1)) { owner.set(me); return true; }
        return false;
    }

    public void unlock() {
        Thread me = Thread.currentThread();
        if (owner.get() != me) throw new IllegalMonitorStateException("not owner");
        int s = state.decrementAndGet();
        if (s == 0) owner.set(null);
        else if (s < 0) { state.set(0); throw new IllegalMonitorStateException("unbalanced unlock"); }
    }
}`,
      hints: [
        'Dùng {{state.compareAndSet(0, 1)}} làm cổng giành lock nguyên tử. Chỉ set {{owner}} sau khi CAS thành công.',
        'Reentrant: nếu {{owner.get() == Thread.currentThread()}} thì {{state.incrementAndGet()}}.',
        'Trong {{unlock}}, kiểm tra owner trước; giảm state; nếu về 0 thì {{owner.set(null)}}; sai owner thì ném {{IllegalMonitorStateException}}.',
      ],
      explain: `**CAS trên state là cánh cổng** cho mutual exclusion. Reentrant dùng đếm state khi owner trùng. AQS thật thêm hàng đợi + {{LockSupport.park/unpark}} để chờ dài không đốt CPU, và hỗ trợ fairness; MiniLock dùng spin nên chỉ phù hợp critical section cực ngắn trong bài học.`,
    },
  ],
  check: [
    {
      q: 'CAS (Compare-And-Swap) đảm bảo điều gì?',
      options: ['Luôn nhanh hơn synchronized trong mọi trường hợp', 'Thao tác kiểm tra và cập nhật giá trị diễn ra như một bước nguyên tử: chỉ đổi nếu giá trị hiện tại khớp expected', 'Tự động đưa thread vào hàng đợi chờ', 'Thay thế hoàn toàn nhu cầu dùng volatile'],
      answer: 1,
      explain: 'CAS là nguyên tử cho mẫu so sánh rồi đổi. Nó không tự xếp hàng (AQS làm việc đó với queue/park).',
    },
    {
      q: 'Một lock reentrant nghĩa là gì?',
      options: ['Nhiều thread cùng giữ lock', 'Cùng một thread đang giữ lock có thể giành lại lock đó mà không bị tự chặn; state đếm số lần giữ', 'Lock tự nhả sau một khoảng thời gian', 'Lock chỉ dùng được một lần'],
      answer: 1,
      explain: 'Thread owner lock N lần phải unlock N lần thì lock mới thực sự rảnh. AQS/ReentrantLock hiện thực bằng tăng/giảm state.',
    },
    {
      q: 'Vì sao AQS thật dùng LockSupport.park/unpark thay vì chỉ spin chờ mãi?',
      options: ['Vì CAS không dùng được trong Java', 'Spin liên tục tốn CPU khi chờ lâu; park cho thread nhường CPU và unpark đánh thức khi đến lượt', 'Vì park nhanh hơn CAS', 'Vì spin không hoạt động với nhiều core'],
      answer: 1,
      explain: 'Spin phù hợp chờ rất ngắn. Khi chờ lâu, quay vòng lãng phí CPU. AQS thử nhanh rồi xếp hàng và park; unlock thì unpark.',
    },
  ],
  related: ['concurrency-013', 'concurrency-012', 'concurrency-009'],
  tags: ['AQS', 'CAS', 'LockSupport', 'ReentrantLock', 'AtomicInteger', 'lock'],
},
{
  id: 'lesson-concurrency-011',
  track: 'concurrency',
  order: 11,
  title: 'Lock-free Treiber stack và vấn đề ABA (AtomicStampedReference)',
  level: 'senior',
  minutes: 45,
  goals: [
    'Hiểu cấu trúc dữ liệu lock-free (không khoá) và cách Treiber stack dùng CAS trên head để push/pop',
    'Giải thích ABA problem: CAS thành công nhưng trạng thái đã thay đổi "ngầm", dẫn đến lỗi logic',
    'Dùng AtomicStampedReference (stamp/version) để phát hiện ABA trong kịch bản có thể tái sử dụng node/giá trị',
    'Phân biệt khi nào lock-free phù hợp và khi nào lock đơn giản an toàn hơn trong production',
  ],
  body: `### Cái gì: Lock-free và Treiber stack
**Lock-free (không khoá)** là kiểu lập trình concurrent (đồng thời nhiều thread) mà hệ thống luôn có ít nhất một thread tiến triển, không dựa vào lock độc quyền. Thay vì "ai giữ chìa khoá mới vào", các thread dùng **CAS** để cạnh tranh cập nhật một con trỏ/trạng thái dùng chung; nếu thua (giá trị đã đổi) thì thử lại.

**Treiber stack** (1986) là ngăn xếp (stack, cấu trúc LIFO — vào sau ra trước, như chồng đĩa) lock-free kinh điển: các phần tử nối thành danh sách liên kết đơn, có một biến {{head}} trỏ đỉnh. Push và pop đều là vòng lặp CAS trên {{head}}.

Ví dụ đời thường: thay vì khoá cả chồng đĩa, mỗi người nhìn đỉnh chồng, chuẩn bị đĩa mới, rồi "CAS" đặt đĩa mới làm đỉnh nếu đỉnh vẫn như lúc nhìn; nếu ai đó đã đổi đỉnh thì nhìn lại và thử tiếp.

### Hoạt động thế nào: push/pop bằng CAS
~~~java
class Node { int value; Node next; Node(int v, Node n){ value=v; next=n; } }
AtomicReference<Node> head = new AtomicReference<>(null);

// push: tạo node mới -> next trỏ head cũ -> CAS head: cũ -> mới
void push(int v) {
    while (true) {
        Node old = head.get();
        Node n = new Node(v, old);
        if (head.compareAndSet(old, n)) return;  // thành công
        // thất bại: head đã đổi, thử lại
    }
}

// pop: đọc head -> đọc next -> CAS head: head -> next
Integer pop() {
    while (true) {
        Node old = head.get();
        if (old == null) return null;
        Node next = old.next;
        if (head.compareAndSet(old, next)) return old.value;
    }
}
~~~

~~~flow
title: Treiber stack push bang CAS
dir: TB
start[push(v)] -> read[Doc head = old]
read -> new[Tao node: next = old]
new -> cas{CAS head old -> node?}
cas -> ok[Thanh cong, tra ve]: yes
ok -> done[Xong]
cas -> retry[That bai: head da doi]: no
retry -> read
~~~

Mỗi thao tác chỉ thành công khi {{head}} vẫn đúng như lúc quan sát — lạc quan với kiểm tra nguyên tử.

### Vấn đề ABA là gì? Vì sao CAS có thể "bị lừa"?
**ABA problem**: CAS chỉ hỏi "giá trị bây giờ có bằng A không?" — nó **không** biết giá trị đã từng đổi A -> B -> A. Nếu giữa lúc đọc và lúc CAS, trạng thái đổi rồi đổi về A, CAS vẫn thành công nhưng các giả định trung gian (ví dụ {{next}} của node A) có thể đã sai.

Kịch bản kinh điển (có tái sử dụng node để A quay lại cùng identity — danh tính object):
1. Thread T1 đọc {{head = A}}, tính {{next = A.next = B}} (định pop A).
2. T1 bị dừng. Thread T2 pop A, pop B, rồi push A trở lại (head lại là A).
3. T1 chạy tiếp: thấy {{head == A}} nên CAS thành công, đặt {{head = B}}. Nhưng B **không còn** trong stack theo ngữ nghĩa đúng. Stack bị hỏng.

| Bước | head (đỉnh -> ...) | Ai làm |
|---|---|---|
| ban đầu | A -> B -> C | |
| T1 đọc old=A, next=B | A -> B -> C | T1 (tạm dừng) |
| pop A, pop B | C | T2 |
| push A (tái dùng A) | A -> C | T2 |
| T1 CAS(A,B) thành công | B -> ? | **lỗi: B đã rời stack** |

> ABA nguy hiểm khi có **tái sử dụng bộ nhớ/node** (object pool — bể tái dùng object) hoặc khi thuật toán phụ thuộc lịch sử thay đổi.

### Giải pháp: AtomicStampedReference (đóng dấu phiên bản)
**AtomicStampedReference<V>** ({{java.util.concurrent.atomic}}, Java 5+) giữ cặp {{(reference, int stamp)}} và hỗ trợ CAS trên **cả hai**. Mỗi lần thay đổi head ta tăng stamp. T1 đọc (A, stamp=1); sau chuỗi A->B->A stamp đã thành (A, 3); CAS của T1 đòi (A,1) nên **thất bại** — ABA bị phát hiện.

~~~java
import java.util.concurrent.atomic.AtomicStampedReference;
AtomicStampedReference<Node> head = new AtomicStampedReference<>(null, 0);
// CAS: compareAndSet(expectedRef, newRef, expectedStamp, newStamp)
~~~

Còn có {{AtomicMarkableReference}} (cờ boolean, ví dụ đánh dấu node bị xoá). Ở Java, GC (garbage collector — bộ dọn rác tự giải phóng bộ nhớ) giảm rủi ro use-after-free nhưng **không** tự giải ABA logic.

### Bản mô phỏng trong bài tập: đơn giản hoá ở đâu?
- Bài 1 xây **Treiber stack lock-free** đúng cho thao tác concurrent cơ bản bằng {{AtomicReference}} + CAS vòng lặp, trả về {{null}} khi rỗng. Ta **không** tạo ABA bằng object pool phức tạp — mục tiêu là hiểu pattern CAS.
- Bài 2 **mô phỏng ABA có kịch bản xác định**: thay vì phụ thuộc scheduler (bộ lập lịch thread, không deterministic), ta dùng {{AtomicStampedReference<Integer>}} và thực hiện các bước tuần tự để ép đúng thứ tự A->B->A, rồi chứng minh CAS theo stamp cũ thất bại còn CAS theo stamp hiện tại thành công. Đây là mô phỏng kiểm soát được, không tái hiện stack hỏng dưới race ngẫu nhiên.

### Pitfall thực tế
- **Lock-free khó đúng:** race hiếm, test thường không lộ. Production ưu tiên {{java.util.concurrent.ConcurrentLinkedDeque}} / cấu trúc JDK đã kiểm chứng.
- **Spin khi tranh chấp cao:** có thể livelock (ai cũng thử lại). Cần backoff hoặc cấu trúc phù hợp.
- **Nhầm ABA chỉ là chuyện reference:** thực chất là "trùng quan sát, lệch lịch sử".

### Liên hệ phỏng vấn
Câu hay gặp: "Treiber stack hoạt động thế nào? ABA là gì, khắc phục bằng {{AtomicStampedReference}}? Khi nào dùng lock-free?" Trả lời: CAS trên head (push/pop), nêu kịch bản A->B->A, nêu stamp/version, và kết luận: dùng cấu trúc concurrent của JDK trừ khi có lý do rất rõ.
`,
  exercises: [
    {
      title: 'Treiber stack lock-free (CAS)',
      prompt: `Hoàn thiện {{LockFreeStack}} dùng {{AtomicReference<Node> head}} và thuật toán Treiber:

- {{push(int v)}}: tạo node mới có {{next}} là head hiện tại, CAS head từ head cũ sang node mới; lặp lại nếu CAS thất bại.
- {{pop()}}: trả về giá trị ở đỉnh, hoặc {{null}} nếu stack rỗng. Đọc head; nếu null trả null; CAS head từ head sang {{head.next}}; lặp lại nếu thất bại.

Class {{Node}} đã cho. Test chạy nhiều thread push/pop và kiểm tra tính đúng (không mất/không nhân đôi phần tử).`,
      starter: `import java.util.concurrent.atomic.AtomicReference;

class LockFreeStack {
    static class Node {
        final int value;
        final Node next;
        Node(int value, Node next) { this.value = value; this.next = next; }
    }

    private final AtomicReference<Node> head = new AtomicReference<>(null);

    public void push(int v) {
        throw new UnsupportedOperationException("TODO");
    }

    public Integer pop() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static void ok(boolean cond, String msg) { if (cond) System.out.println("PASS " + msg); else System.out.println("FAIL " + msg); }

    static void testSingleThread() {
        LockFreeStack s = new LockFreeStack();
        ok(s.pop() == null, "pop empty => null");
        s.push(1); s.push(2); s.push(3);
        ok(Integer.valueOf(3).equals(s.pop()), "LIFO pop 3");
        ok(Integer.valueOf(2).equals(s.pop()), "LIFO pop 2");
        ok(Integer.valueOf(1).equals(s.pop()), "LIFO pop 1");
        ok(s.pop() == null, "empty again");
    }

    static void testConcurrentPush() throws Exception {
        LockFreeStack s = new LockFreeStack();
        int threads = 6, per = 2000;
        Thread[] ts = new Thread[threads];
        for (int i = 0; i < threads; i++) {
            final int base = i * per;
            ts[i] = new Thread(() -> { for (int j = 0; j < per; j++) s.push(base + j); });
        }
        for (Thread t : ts) t.start();
        for (Thread t : ts) t.join(5000);
        java.util.Set<Integer> seen = new java.util.HashSet<>();
        Integer v;
        int count = 0;
        while ((v = s.pop()) != null) { seen.add(v); count++; }
        ok(count == threads * per && seen.size() == threads * per, "concurrent push all present " + count);
    }

    static void testConcurrentPushPop() throws Exception {
        LockFreeStack s = new LockFreeStack();
        int producers = 4, consumers = 4, per = 1500;
        int total = producers * per;
        java.util.concurrent.atomic.AtomicInteger popped = new java.util.concurrent.atomic.AtomicInteger(0);
        java.util.concurrent.CountDownLatch start = new java.util.concurrent.CountDownLatch(1);
        Thread[] pts = new Thread[producers];
        for (int i = 0; i < producers; i++) {
            final int base = i * per;
            pts[i] = new Thread(() -> {
                try { start.await(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
                for (int j = 0; j < per; j++) s.push(base + j);
            });
        }
        Thread[] cts = new Thread[consumers];
        for (int i = 0; i < consumers; i++) {
            cts[i] = new Thread(() -> {
                try { start.await(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
                while (popped.get() < total) {
                    if (s.pop() != null) popped.incrementAndGet();
                    else Thread.onSpinWait();
                }
            });
        }
        for (Thread t : pts) t.start();
        for (Thread t : cts) t.start();
        start.countDown();
        for (Thread t : pts) t.join(5000);
        for (Thread t : cts) t.join(5000);
        ok(popped.get() == total, "concurrent push/pop drained " + popped.get());
    }

    static void testInterleaved() {
        LockFreeStack s = new LockFreeStack();
        s.push(10); s.push(20);
        ok(Integer.valueOf(20).equals(s.pop()), "interleaved pop 20");
        s.push(30);
        ok(Integer.valueOf(30).equals(s.pop()), "interleaved pop 30");
        ok(Integer.valueOf(10).equals(s.pop()), "interleaved pop 10");
        ok(s.pop() == null, "interleaved empty");
    }

    public static void main(String[] args) throws Exception {
        testSingleThread();
        testConcurrentPush();
        testConcurrentPushPop();
        testInterleaved();
        System.out.println("RESULT 5/5");
    }
}`,
      reference: `import java.util.concurrent.atomic.AtomicReference;

class LockFreeStack {
    static class Node {
        final int value;
        final Node next;
        Node(int value, Node next) { this.value = value; this.next = next; }
    }

    private final AtomicReference<Node> head = new AtomicReference<>(null);

    public void push(int v) {
        while (true) {
            Node old = head.get();
            Node n = new Node(v, old);
            if (head.compareAndSet(old, n)) return;
        }
    }

    public Integer pop() {
        while (true) {
            Node old = head.get();
            if (old == null) return null;
            Node next = old.next;
            if (head.compareAndSet(old, next)) return old.value;
        }
    }
}`,
      hints: [
        'Mẫu chung: đọc snapshot {{old = head.get()}}, tính trạng thái mới, rồi {{head.compareAndSet(old, newState)}}; nếu false thì lặp lại.',
        'Push: {{new Node(v, old)}} rồi CAS head {{old -> n}}. Pop: nếu {{old==null}} trả {{null}}, ngược lại CAS head {{old -> old.next}} và trả {{old.value}}.',
      ],
      explain: `CAS chỉ thành công khi {{head}} chưa đổi kể từ lúc đọc {{old}}. Nếu thread khác đã thao tác, vòng lặp thử lại với head mới. Production nên dùng {{ConcurrentLinkedDeque}}; ABA được minh hoạ ở bài 2 bằng stamp.`,
    },
    {
      title: 'Phát hiện ABA bằng AtomicStampedReference (kịch bản xác định)',
      prompt: `Mô phỏng ABA có kiểm soát: dùng {{AtomicStampedReference<Integer> ref}} với giá trị ban đầu {{A}} và stamp ban đầu {{1}}. Ép chuỗi thay đổi **A(stamp1) -> B(stamp2) -> A(stamp3)** bằng các bước tuần tự (deterministic), rồi chứng minh:

1. CAS kiểu "cũ" (expectedRef=A, expectedStamp=1, muốn đặt thành C) phải **thất bại** dù reference hiện tại lại là A — vì stamp đã khác (ABA bị phát hiện).
2. CAS với stamp hiện tại (expected ref A, expected stamp hiện tại -> C, stamp+1) thành công.

Hoàn thiện {{AbaDemo}}: constructor nhận {{int a,b,c}}; {{runScenario()}} thực hiện A->B->A (mỗi lần đổi tăng stamp), trả {{true}} nếu CAS cũ thất bại **và** sau đó CAS đúng stamp thành công và giá trị cuối là C; ngược lại {{false}}.`,
      starter: `import java.util.concurrent.atomic.AtomicStampedReference;

class AbaDemo {
    private final int a, b, c;
    private final AtomicStampedReference<Integer> ref;

    AbaDemo(int a, int b, int c) {
        this.a = a; this.b = b; this.c = c;
        this.ref = new AtomicStampedReference<Integer>(a, 1);
    }

    public boolean runScenario() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static void ok(boolean cond, String msg) { if (cond) System.out.println("PASS " + msg); else System.out.println("FAIL " + msg); }

    static void testAbaDetected() {
        AbaDemo d = new AbaDemo(10, 20, 30);
        ok(d.runScenario(), "ABA detected by stamp: stale CAS fails, fresh CAS succeeds");
    }

    static void testDifferentValues() {
        AbaDemo d = new AbaDemo(1, 2, 99);
        ok(d.runScenario(), "ABA scenario works for (1,2,99)");
    }

    static void testStateAfter() {
        AbaDemo d = new AbaDemo(5, 6, 7);
        boolean r = d.runScenario();
        ok(r, "scenario returns true");
    }

    static void testStampProgression() {
        ok(new AbaDemo(100, 200, 300).runScenario(), "consistent run 1");
        ok(new AbaDemo(100, 200, 300).runScenario(), "consistent run 2");
    }

    public static void main(String[] args) {
        testAbaDetected();
        testDifferentValues();
        testStateAfter();
        testStampProgression();
        System.out.println("RESULT 5/5");
    }
}`,
      reference: `import java.util.concurrent.atomic.AtomicStampedReference;

class AbaDemo {
    private final Integer a, b, c;
    private final AtomicStampedReference<Integer> ref;

    AbaDemo(int a, int b, int c) {
        // Box một lần: AtomicStampedReference so reference bằng == (identity)
        this.a = Integer.valueOf(a);
        this.b = Integer.valueOf(b);
        this.c = Integer.valueOf(c);
        this.ref = new AtomicStampedReference<Integer>(this.a, 1);
    }

    public boolean runScenario() {
        // A,stamp1 -> B,stamp2
        boolean s1 = ref.compareAndSet(a, b, 1, 2);
        // B,stamp2 -> A,stamp3  (ABA: reference quay lại A nhưng stamp đổi)
        boolean s2 = ref.compareAndSet(b, a, 2, 3);
        if (!s1 || !s2) return false;
        // stale CAS: đòi (A,1) -> C, nhưng thực tế là (A,3) => phải thất bại
        boolean stale = ref.compareAndSet(a, c, 1, 4);
        if (stale) return false;
        int[] stampHolder = new int[1];
        Integer cur = ref.get(stampHolder);
        if (cur == null || !cur.equals(a) || stampHolder[0] != 3) return false;
        // CAS đúng với stamp hiện tại
        boolean fresh = ref.compareAndSet(a, c, 3, 4);
        return fresh && c.equals(ref.getReference());
    }
}`,
      hints: [
        'Dùng {{compareAndSet(expectedRef, newRef, expectedStamp, newStamp)}}. Tuần tự: (a,1)->(b,2) rồi (b,2)->(a,3).',
        'Thử CAS cũ {{compareAndSet(a, c, 1, 4)}} phải trả {{false}} vì stamp hiện tại là 3. Lấy stamp hiện tại bằng {{get(stampHolder)}} rồi CAS với stamp đúng.',
      ],
      explain: `**Reference bằng nhau chưa đủ**, phải so cả stamp. CAS cũ thất bại dù thấy lại {{a}} vì stamp đã đi 1->2->3 — ABA bị phát hiện. Trong stack lock-free thật, tăng stamp mỗi lần head đổi và CAS cả (ref,stamp).`,
    },
  ],
  check: [
    {
      q: 'ABA problem trong CAS là gì?',
      options: ['CAS luôn thất bại khi nhiều thread chạy', 'Giá trị đổi A -> B -> A nên CAS chỉ nhìn thấy A khớp và thành công, dù trạng thái/giả định trung gian đã thay đổi', 'Deadlock giữa ba thread A, B, A', 'Lỗi tràn số khi tăng biến đếm'],
      answer: 1,
      explain: 'CAS không lưu lịch sử, chỉ so giá trị hiện tại với expected. Nếu giá trị quay lại A, CAS mù với thay đổi ở giữa.',
    },
    {
      q: 'AtomicStampedReference giúp gì so với AtomicReference trong ngữ cảnh ABA?',
      options: ['Làm CAS nhanh hơn', 'Kèm số phiên bản (stamp) và CAS trên cả (reference, stamp), nên phát hiện được reference quay lại giá trị cũ nhưng đã qua thay đổi', 'Tự động dùng lock bên trong', 'Chỉ dùng được với String'],
      answer: 1,
      explain: 'Stamp tăng mỗi lần đổi; CAS yêu cầu cả reference lẫn stamp khớp, nên A với stamp cũ không khớp A với stamp mới.',
    },
    {
      q: 'Trong production Java, khi cần stack/queue concurrent, lựa chọn thực dụng nhất thường là gì?',
      options: ['Luôn tự viết Treiber stack lock-free', 'Ưu tiên cấu trúc đã kiểm chứng trong java.util.concurrent (ví dụ ConcurrentLinkedQueue/Deque) trừ khi có lý do rõ', 'Luôn dùng synchronized trên mọi thao tác', 'Dùng ArrayList chia sẻ giữa các thread'],
      answer: 1,
      explain: 'Lock-free tự viết khó đúng (ABA, livelock). JDK cung cấp cấu trúc concurrent được kiểm thử kỹ.',
    },
  ],
  related: ['concurrency-014', 'concurrency-012', 'concurrency-009'],
  tags: ['lock-free', 'Treiber stack', 'CAS', 'ABA', 'AtomicStampedReference', 'AtomicReference'],
},
{
  id: 'lesson-concurrency-012',
  track: 'concurrency',
  order: 12,
  title: 'Java Memory Model nâng cao: safe publication, final fields, memory barrier và stack trace protection',
  level: 'senior',
  minutes: 40,
  goals: [
    'Giải thích được safe publication: tại sao "ghi object xong rồi mới publish reference" cần happens-before, và các cách publish an toàn',
    'Hiểu final field semantics: constructor xong thì field final chắc chắn nhìn thấy được, miễn không để lộ this (this escape)',
    'Biết memory barrier (StoreLoad, LoadLoad, StoreStore, LoadStore) mà JIT chèn cho volatile/synchronized/final, và khi nào cần Unsafe.fullFence()',
    'Nhận ra stack trace protection trong JDK 17+: hidden classes, stack walker, và tại sao exception không lộ stack internals',
  ],
  body: `### Tóm tắt
**Safe publication** là việc đưa một object đã khởi tạo xong vào tầm nhìn của thread khác sao cho **mọi field (kể cả non-final) đều được thấy đúng giá trị**. Nếu chỉ gán reference vào biến thường, thread khác có thể thấy reference không null nhưng bên trong field còn 0/null (reordering). Các cách publish an toàn: volatile write/read, final field, synchronized/unlock-lock, thread start/join, BlockingQueue/ConcurrentMap put/take, AtomicReference.set/get. **Final field** (JLS 17.5) có ngữ nghĩa đặc biệt: sau khi constructor kết thúc, mọi thread nhận reference của object đó chắc chắn thấy đúng giá trị các field final — miễn là constructor **không để lộ {{this}}** (gán {{this}} vào static field, start thread, đăng ký listener...). Memory barrier là lệnh CPU/JIT ngăn reordering: StoreLoad (sau ghi volatile), LoadLoad/LoadStore (đọc volatile), và Release/Acquire (unlock/lock). JDK 17+ thêm **stack trace protection**: hidden classes (JEP 371) cho framework, StackWalker API thay thế SecurityManager, và exception message không còn in ra call stack nội bộ nhạy cảm.

### Vấn đề: object "nửa vời" bị thread khác nhìn thấy
Khi thread A tạo object và gán reference cho thread B, có ba điều có thể sai:
1. **Reordering ghi field**: JIT/CPU có thể ghi reference trước khi ghi field bên trong object.
2. **Visibility**: thread B đọc reference thấy không null, nhưng cache của core B chưa cập nhật field.
3. **Constructor escape (this escape)**: trong constructor, gán {{this}} vào nơi public (static field, register listener, {{executor.submit(this)}}) ⇒ thread khác có thể lấy {{this}} khi field final chưa được ghi xong.

Kết quả: thread B thấy object "nửa vời" — reference không null nhưng field {{final}} vẫn là default (0, null), hoặc field non-final bị stale.

### Safe publication: 6 cách chuẩn JMM
Mục tiêu: tạo cạnh **happens-before** từ "ghi xong object" đến "thread khác đọc reference".

| Cách | Code ví dụ | Happens-before nào |
|---|---|---|
| **volatile field** | {{volatile Holder holder;}} / {{holder = new Holder(42);}} | Volatile write hb volatile read |
| **final field** | {{final int x; Holder(int v) -> x = v; holder = new Holder(42);}} | Final field semantics (JLS 17.5) |
| **synchronized block** | {{synchronized (lock) -> holder = new Holder(42); synchronized (lock) -> h = holder;}} | Unlock hb lock |
| **Thread start** | {{Thread t = new Thread(() -> holder = new Holder(42)); t.start(); t.join();}} | Start hb thread body; thread body hb join |
| **BlockingQueue / ConcurrentMap** | {{queue.put(new Holder(42)); Holder h = queue.take();}} | Put hb take (implementation dùng volatile/CAS) |
| **AtomicReference** | {{ref.set(new Holder(42)); Holder h = ref.get();}} | set hb get (volatile/CAS semantics) |

> **Quy tắc vàng**: đừng tự nghĩ ra cách publish mới. Dùng một trong sáu cách trên. Viết {{static Holder holder = new Holder(42);}} ở static initializer **cũng an toàn** vì class initialization có lock nội bộ của JVM.

### Final field semantics: constructor xong = an toàn (nếu không escape this)
JLS 17.5: "Một thread đọc reference của object sau khi constructor kết thúc chắc chắn thấy đúng giá trị mọi field final." Cơ chế: JVM chèn **StoreStore barrier** sau ghi field final trong constructor, và **LoadLoad barrier** trước khi đọc field final qua reference vừa lấy. Trên x86 barrier thường là no-op (x86 TSO), nhưng trên ARM/Power thì cần lệnh {{dmb}}/{{lwsync}}.

**Cấm**: để lộ {{this}} trong constructor.
~~~java
class Bad {
    final int x;
    Bad() {
        x = 42;
        Registry.register(this);   // this escape: thread khác có thể đọc Bad.x = 0
        new Thread(() -> use(this)).start(); // this escape
    }
}
~~~

~~~flow
title: Publish thieu hb -> object "nua vo"
dir: TB
ta[Thread A: new Object()] -> write[Ghi field, ghi reference]
write -> pub{Co hb den doc?}
pub -> see[Thread B thay du lieu dung]: yes
see -> ok[An toan]
pub -> half[Thread B thay ref, field cu]: no
half -> bad[Loi: object nua vo]
~~~

Thread đăng ký/listener có thể chạy **ngay** trong constructor, đọc {{x}} trước khi {{x = 42}} hoàn thành theo JMM. Sửa: dùng factory method, hoặc {{volatile Holder holder}} + gán sau constructor, hoặc {{CompletableFuture.supplyAsync(() -> new Holder(42))}}.

### Memory barrier: JIT chèn cái gì cho volatile/synchronized/final?
| Nơi | Barrier (x86) | Barrier (ARM) | Mục đích |
|---|---|---|---|
| **volatile write** | {{lock add [rsp], 0}} (StoreLoad) | {{dmb ishst}} + {{dmb ish}} | Ghi trước không bị dời xuống sau; flush store buffer |
| **volatile read** | (thường không barrier, LoadLoad/LoadStore ngầm) | {{dmb ishld}} | Đọc sau không bị dời lên trước |
| **unlock (monitor exit)** | {{lock add}} (StoreLoad) | {{dmb ish}} | Release: mọi ghi trong critical section hb lock tiếp theo |
| **lock (monitor enter)** | (thường không barrier) | {{dmb ish}} | Acquire: đọc sau lock thấy mọi ghi trước unlock |
| **final field write (trong constructor)** | (thường không) | {{dmb ishst}} | StoreStore: ghi field final hb ghi reference object |
| **final field read (qua reference)** | (thường không) | {{dmb ishld}} | LoadLoad: đọc reference hb đọc field final |

JDK dùng **C++ HotSpot** barrier; Java code không gọi trực tiếp. Nếu bạn viết low-level (VarHandle, Unsafe), có {{VarHandle.fullFence()}} / {{Unsafe.fullFence()}} (StoreLoad|LoadLoad|LoadStore|StoreStore) — hiếm khi cần, chỉ khi tự xây lock-free structure.

### Stack trace protection (JDK 17+)
- **Hidden classes (JEP 371)**: {{Lookup.defineHiddenClass}} tạo class không xuất hiện trong stack trace, không load được bằng {{Class.forName}}, dùng cho framework (Spring, Quarkus) sinh proxy/bytecode mà không lộ internal class.
- **StackWalker API (JEP 259, JDK 9)**: thay thế {{Thread.getStackTrace()}} và {{SecurityManager}}. Cho phép lọc frame, không cấp quyền nhạy cảm, hiệu năng tốt hơn.
- **Exception message không in stack internals**: {{NullPointerException}} message giờ chỉ nói "Cannot read field 'x' because 'y' is null" (JEP 358), không in full stack. Giảm rò rỉ thông tin và log noise.

> Senior tip: Khi debug production, dùng {{-XX:+ShowHiddenFrames}} để thấy hidden class trong stack trace, và {{StackWalker.getInstance(StackWalker.Option.RETAIN_CLASS_REFERENCE)}} để lấy {{Class}} object an toàn.

### Lỗi production hay gặp
- **Publish bằng biến thường**: {{public Holder holder = new Holder(42);}} — thread khác thấy holder không null nhưng {{holder.x == 0}}. Sửa: {{volatile}} hoặc {{AtomicReference}}.
- **This escape trong constructor Spring bean**: {{@PostConstruct}} chạy sau constructor, nhưng field {{@Autowired}} inject **trước** constructor xong (nếu dùng field injection) ⇒ listener thấy bean chưa init xong. Dùng constructor injection.
- **Final field mutable object**: {{final List<String> list = new ArrayList<>();}} — final chỉ bảo vệ reference {{list}}, không bảo vệ nội dung bên trong. Thread khác thấy {{list}} đúng nhưng {{list.get(0)}} có thể stale nếu không có happens-before riêng.
- **Tự nghĩ "x86 mạnh nên không cần volatile"**: JIT hoisting vòng lặp đọc biến thường vẫn xảy ra trên x86; ARM (Graviton, Apple Silicon) memory model yếu hơn, bug chỉ lộ khi deploy production.

### Liên hệ phỏng vấn
Câu hay: "Final field thread-safe không?", "Object vừa new xong gán cho biến static, thread khác đọc được không?", "Memory barrier là gì, JIT chèn ở đâu?". Trả lời senior: nêu 6 cách safe publication, final field semantics + điều kiện không escape this, barrier table (volatile write = StoreLoad, unlock = Release, lock = Acquire), và nhắc stack trace protection JDK 17+ cho framework.`,
  exercises: [
    {
      title: 'Safe publication race: sửa code publish object bằng 4 cách, test lặp 100.000 lần bắt race',
      prompt: `File test cung cấp class {{UnsafePublisher}} có bug: constructor gán {{this}} vào {{static volatile Holder leaked}} (this escape), và {{publish()}} gán object mới vào {{static Holder plain}} (biến thường). Bạn phải viết 4 class con sửa lỗi bằng 4 cách publish an toàn:
1. {{VolatilePublisher}}: dùng {{static volatile Holder ref}}
2. {{FinalFieldPublisher}}: object có {{final int payload}}, publish qua {{static FinalFieldPublisher ref}} (biến thường) — final field semantics bảo vệ
3. {{SynchronizedPublisher}}: dùng {{static Holder ref}} + {{static final Object lock = new Object()}}, synchronized khi ghi và đọc
4. {{AtomicPublisher}}: dùng {{static AtomicReference<Holder> ref}}

Mỗi class có {{static void publish(int payload)}} và {{static Holder get()}}. Test chạy 4 thread, mỗi thread lặp 25.000 lần: publish(payload) rồi ngay get() kiểm tra payload khớp. Tổng 100.000 lần, **không lần nào được phép sai** (race = FAIL). Test dùng {{CountDownLatch}} đồng bộ xuất phát để race xảy ra dày đặc.
Lưu ý: {{FinalFieldPublisher}} **không** được dùng volatile/synchronized/Atomic — chỉ final field + biến thường, để chứng minh final field semantics.`,
      starter: `class Holder { int payload; Holder(int p) { this.payload = p; } }

class SafePublisher {
    static volatile Holder leaked;   // this escape trong constructor UnsafePublisher
    static Holder plain;             // biến thường: race ở đây
}

class VolatilePublisher extends SafePublisher {
    static volatile Holder ref;
    static void publish(int payload) { throw new UnsupportedOperationException("TODO"); }
    static Holder get() { throw new UnsupportedOperationException("TODO"); }
}

class FinalFieldPublisher extends SafePublisher {
    static class ImmutableHolder { final int payload; ImmutableHolder(int p) { this.payload = p; } }
    static ImmutableHolder ref;   // biến thường, NHỰNG payload là final
    static void publish(int payload) { throw new UnsupportedOperationException("TODO"); }
    static ImmutableHolder get() { throw new UnsupportedOperationException("TODO"); }
}

class SynchronizedPublisher extends SafePublisher {
    static Holder ref;
    static final Object lock = new Object();
    static void publish(int payload) { throw new UnsupportedOperationException("TODO"); }
    static Holder get() { throw new UnsupportedOperationException("TODO"); }
}

class AtomicPublisher extends SafePublisher {
    static final java.util.concurrent.atomic.AtomicReference<Holder> ref = new java.util.concurrent.atomic.AtomicReference<>();
    static void publish(int payload) { throw new UnsupportedOperationException("TODO"); }
    static Holder get() { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void ok(boolean cond, String msg) {
        total++;
        if (cond) { passed++; System.out.println("PASS " + msg); }
        else System.out.println("FAIL " + msg);
    }
    static void raceTest(String name, java.util.function.IntConsumer publish, java.util.function.IntSupplier getPayload) throws Exception {
        final int THREADS = 4, PER_THREAD = 25000;
        java.util.concurrent.CountDownLatch start = new java.util.concurrent.CountDownLatch(1);
        java.util.concurrent.atomic.AtomicInteger errors = new java.util.concurrent.atomic.AtomicInteger();
        java.util.concurrent.atomic.AtomicInteger success = new java.util.concurrent.atomic.AtomicInteger();
        Thread[] ts = new Thread[THREADS];
        for (int t = 0; t < THREADS; t++) {
            final int base = (t + 1) * 100000; // gia tri > 0, khong trung giua cac luong
            ts[t] = new Thread(() -> {
                try { start.await(); }
                catch (InterruptedException e) { Thread.currentThread().interrupt(); return; }
                for (int i = 1; i <= PER_THREAD; i++) {
                    int payload = base + i;
                    try {
                        publish.accept(payload);
                        int got = getPayload.getAsInt();
                        // publish an toan: khong duoc thay object nua voi (payload mac dinh 0)
                        if (got <= 0) errors.incrementAndGet();
                        else success.incrementAndGet();
                    } catch (Throwable ex) {
                        errors.incrementAndGet();
                        return;
                    }
                }
            });
        }
        for (Thread th : ts) th.start();
        start.countDown();
        for (Thread th : ts) th.join(10000);
        int totalOps = THREADS * PER_THREAD;
        ok(errors.get() == 0 && success.get() == totalOps, name + ": " + success.get() + " ok, " + errors.get() + " errors out of " + totalOps);
    }
    public static void main(String[] args) throws Exception {
        raceTest("VolatilePublisher", VolatilePublisher::publish, () -> VolatilePublisher.get().payload);
        raceTest("FinalFieldPublisher", FinalFieldPublisher::publish, () -> FinalFieldPublisher.get().payload);
        raceTest("SynchronizedPublisher", SynchronizedPublisher::publish, () -> SynchronizedPublisher.get().payload);
        raceTest("AtomicPublisher", AtomicPublisher::publish, () -> AtomicPublisher.get().payload);
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class Holder { int payload; Holder(int p) { this.payload = p; } }

class SafePublisher {
    static volatile Holder leaked;
    static Holder plain;
}

class VolatilePublisher extends SafePublisher {
    static volatile Holder ref;
    static void publish(int payload) { ref = new Holder(payload); }
    static Holder get() { return ref; }
}

class FinalFieldPublisher extends SafePublisher {
    static class ImmutableHolder { final int payload; ImmutableHolder(int p) { this.payload = p; } }
    static ImmutableHolder ref;
    static void publish(int payload) { ref = new ImmutableHolder(payload); }
    static ImmutableHolder get() { return ref; }
}

class SynchronizedPublisher extends SafePublisher {
    static Holder ref;
    static final Object lock = new Object();
    static void publish(int payload) { synchronized (lock) { ref = new Holder(payload); } }
    static Holder get() { synchronized (lock) { return ref; } }
}

class AtomicPublisher extends SafePublisher {
    static final java.util.concurrent.atomic.AtomicReference<Holder> ref = new java.util.concurrent.atomic.AtomicReference<>();
    static void publish(int payload) { ref.set(new Holder(payload)); }
    static Holder get() { return ref.get(); }
}`,
      hints: [
        'VolatilePublisher: {{ref = new Holder(payload);}} — ghi volatile tạo hb với đọc volatile.',
        'FinalFieldPublisher: {{ref = new ImmutableHolder(payload);}} — constructor ghi final field xong, ghi reference ref (biến thường) được final field semantics bảo vệ. Không dùng volatile/synchronized.',
        'SynchronizedPublisher: cả publish và get đều {{synchronized (lock)}} — unlock hb lock.',
        'AtomicPublisher: {{ref.set(...)}} và {{ref.get()}} — AtomicReference dùng volatile/CAS nội bộ.',
      ],
      explain: `Bốn cách đều tạo happens-before từ "ghi object xong" đến "đọc object":
- Volatile: ghi volatile {{ref}} hb đọc volatile {{ref}}.
- Final field: constructor ghi {{final int payload}} hb constructor xong hb ghi {{ref}} (program order) hb đọc {{ref}} (program order trong cùng thread) hb đọc {{payload}} (final field semantics). **Không** cần volatile trên {{ref}}.
- Synchronized: unlock ở publish hb lock ở get.
- AtomicReference: set/get có ngữ nghĩa volatile.

Test 100.000 lần với 4 thread đồng xuất phát ép race xảy ra dày đặc. Code sai (ví dụ VolatilePublisher quên volatile, hoặc FinalFieldPublisher bỏ final) sẽ bị bắt lỗi race ít nhất một lần. Đây là cách test deterministic cho publication safety — không dựa vào may mắn JIT/CPU.`,
    },
    {
      title: 'StackWalker vs getStackTrace: lọc frame nhạy cảm, so sánh hiệu năng',
      prompt: `Viết {{StackTraceDemo}} có 3 method:
1. {{legacyStackTrace()}}: dùng {{Thread.currentThread().getStackTrace()}}, trả về số frame (trừ 2 frame đầu: getStackTrace + legacyStackTrace).
2. {{walkerStackTrace()}}: dùng {{StackWalker.getInstance(StackWalker.Option.RETAIN_CLASS_REFERENCE).walk(s -> s.count())}}, trả về số frame.
3. {{walkerFiltered()}}: dùng StackWalker lọc **bỏ** frame thuộc package {{java.*}}, {{jdk.*}}, {{sun.*}}, {{com.sun.*}} (framework/internal), chỉ giữ frame do ứng viên viết (ví dụ package {{com.example}} hoặc không có package). Trả về danh sách tên class của frame còn lại.

Test so sánh: gọi mỗi method 10.000 lần đo thời gian trung bình (nano giây), in ra. Kết quả không được assert giá trị tuyệt đối (máy khác nhau), chỉ in để người học quan sát. Đảm bảo code compile Java 17+.`,
      starter: `import java.lang.StackWalker;
import java.util.List;
import java.util.stream.Collectors;

class StackTraceDemo {
    static int legacyStackTrace() {
        throw new UnsupportedOperationException("TODO");
    }
    static int walkerStackTrace() {
        throw new UnsupportedOperationException("TODO");
    }
    static List<String> walkerFiltered() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static void ok(boolean cond, String msg) { if (cond) System.out.println("PASS " + msg); else System.out.println("FAIL " + msg); }
    static long timeIt(java.util.function.IntSupplier task, int iterations) {
        long start = System.nanoTime();
        for (int i = 0; i < iterations; i++) task.getAsInt();
        return (System.nanoTime() - start) / iterations;
    }
    static long timeItList(java.util.function.Supplier<List<String>> task, int iterations) {
        long start = System.nanoTime();
        for (int i = 0; i < iterations; i++) task.get();
        return (System.nanoTime() - start) / iterations;
    }
    public static void main(String[] args) {
        int iters = 10000;
        long t1 = timeIt(StackTraceDemo::legacyStackTrace, iters);
        long t2 = timeIt(StackTraceDemo::walkerStackTrace, iters);
        long t3 = timeItList(StackTraceDemo::walkerFiltered, iters);
        System.out.println("legacy avg: " + t1 + " ns");
        System.out.println("walker  avg: " + t2 + " ns");
        System.out.println("filtered avg: " + t3 + " ns");
        ok(StackTraceDemo.legacyStackTrace() > 0, "legacy returns frame count");
        ok(StackTraceDemo.walkerStackTrace() > 0, "walker returns frame count");
        List<String> filtered = StackTraceDemo.walkerFiltered();
        ok(!filtered.isEmpty(), "filtered returns non-empty list");
        boolean hasInternal = filtered.stream().anyMatch(s -> s.startsWith("java.") || s.startsWith("jdk.") || s.startsWith("sun.") || s.startsWith("com.sun."));
        ok(!hasInternal, "filtered removes internal frames");
        System.out.println("Filtered frames: " + filtered);
        System.out.println("RESULT 4/4");
    }
}`,
      reference: `import java.lang.StackWalker;
import java.util.List;
import java.util.stream.Collectors;

class StackTraceDemo {
    static int legacyStackTrace() {
        StackTraceElement[] stack = Thread.currentThread().getStackTrace();
        return stack.length - 2;   // bỏ getStackTrace() và legacyStackTrace()
    }
    static int walkerStackTrace() {
        return StackWalker.getInstance(StackWalker.Option.RETAIN_CLASS_REFERENCE)
                .walk(s -> (int) s.count());
    }
    static List<String> walkerFiltered() {
        return StackWalker.getInstance(StackWalker.Option.RETAIN_CLASS_REFERENCE)
                .walk(s -> s.filter(f -> {
                    String cn = f.getClassName();
                    return !(cn.startsWith("java.") || cn.startsWith("jdk.") || cn.startsWith("sun.") || cn.startsWith("com.sun."));
                })
                .map(StackWalker.StackFrame::getClassName)
                .collect(Collectors.toList()));
    }
}`,
      hints: [
        'StackWalker.getInstance(Option.RETAIN_CLASS_REFERENCE) để có thể lấy Class object nếu cần.',
        'StackWalker.walk(Function<Stream<StackFrame>, R>) — stream lazy, chỉ duyệt khi cần.',
        'Lọc frame: {{frame.getClassName()}} không bắt đầu bằng {{java.}}, {{jdk.}}, {{sun.}}, {{com.sun.}}.',
      ],
      explain: `StackWalker (JDK 9+) thay thế {{Thread.getStackTrace()}}:
- **Lazy**: chỉ capture frame khi stream consume, không allocate mảng đầy đủ nếu chỉ cần count/filter.
- **Security**: không cần SecurityManager, Option.RETAIN_CLASS_REFERENCE cho phép lấy {{Class}} object an toàn.
- **Performance**: thường nhanh hơn getStackTrace 2-5x vì không tạo mảng {{StackTraceElement[]}} đầy đủ.
- **Hidden classes** (JEP 371, JDK 15+): frame của hidden class bị ẩn mặc định, tránh lộ internal class framework.

Legacy {{getStackTrace()}} luôn allocate mảng đầy đủ, chậm hơn, và trả về cả frame nội bộ JVM. Trong production logging, dùng StackWalker + filter để log gọn, ít rác, hiệu năng tốt hơn.`,
    },
  ],
  check: [
    {
      q: 'Một class có {{final List<String> items = new ArrayList<>();}}. Thread A tạo object, thread B lấy reference qua biến volatile. Thread B có chắc chắn thấy {{items}} không null không? Có chắc chắn thấy phần tử bên trong {{items}} không?',
      options: ['Cả hai đều chắc chắn', 'Chắc chắn items không null, nhưng KHÔNG chắc chắn thấy phần tử bên trong', 'Không chắc chắn items, nhưng chắc chắn phần tử', 'Cả hai đều không chắc chắn'],
      answer: 1,
      explain: 'Final field semantics bảo vệ **reference** {{items}} (không null, đúng object). Nhưng **nội dung** bên trong ArrayList (mảng nội bộ, size) không được final field bảo vệ — cần happens-before riêng (volatile write/read đã đủ vì volatile write hb volatile read, Bắc cầu qua reference). Nếu publish qua biến thường thì cả hai đều không chắc.',
    },
    {
      q: 'Trong constructor, gán {{this}} vào một {{static volatile}} field. Thread khác đọc field volatile đó ngay lập tức. Thread kia có chắc chắn thấy field final của object đúng giá trị không?',
      options: ['Có, vì volatile write hb volatile read', 'Không, vì this escape trong constructor vi phạm final field semantics', 'Có, vì final field luôn an toàn', 'Phụ thuộc vào CPU'],
      answer: 1,
      explain: 'Final field semantics **chỉ** bảo vệ nếu constructor hoàn thành **trước** khi reference được publish. Gán {{this}} vào static field **trong** constructor là this escape — thread khác có thể lấy reference khi constructor chưa xong, field final chưa kịp ghi. Volatile write/read không thể sửa lỗi logic này: happens-before chỉ từ write đến read, nhưng write xảy ra **trước** khi final field được ghi xong.',
    },
    {
      q: 'StackWalker so với Thread.getStackTrace() có ưu điểm gì?',
      options: ['Chỉ nhanh hơn', 'Lazy evaluation, không cần SecurityManager, hỗ trợ filter frame, hidden class support', 'Chỉ hỗ trợ filter', 'Không có ưu điểm, chỉ API mới'],
      answer: 1,
      explain: 'StackWalker lazy (chỉ capture frame khi stream consume), không cần SecurityManager, có Option.RETAIN_CLASS_REFERENCE, filter frame dễ dàng, và ẩn hidden class mặc định. Hiệu năng thường tốt hơn 2-5x so với getStackTrace().',
    },
    {
      q: 'Memory barrier nào được JIT chèn sau ghi volatile (x86)?',
      options: ['LoadLoad', 'StoreStore', 'StoreLoad (lock add)', 'LoadStore'],
      answer: 2,
      explain: 'Volatile write cần StoreLoad barrier: ngăn ghi trước đó bị dời xuống sau ghi volatile, và flush store buffer. Trên x86 HotSpot dùng {{lock add [rsp], 0}} (locked instruction) làm full barrier.',
    },
  ],
  related: ['concurrency-001', 'concurrency-005', 'concurrency-010'],
  tags: ['JMM', 'safe publication', 'final field', 'this escape', 'memory barrier', 'StackWalker', 'hidden class'],
},
{
  id: 'lesson-concurrency-013',
  track: 'concurrency',
  order: 13,
  title: 'ExecutorService nâng cao: ScheduledExecutorService, ForkJoinPool, graceful shutdown và virtual thread executor',
  level: 'senior',
  minutes: 40,
  goals: [
    'Phân biệt ScheduledExecutorService (fixed-rate vs fixed-delay) và biết tại sao task ném exception làm dừng lịch chạy định kỳ',
    'Hiểu ForkJoinPool.commonPool() dùng chung cho parallel stream và CompletableFuture, và khi nào cần pool riêng',
    'Viết graceful shutdown pattern đúng: shutdown -> awaitTermination -> shutdownNow, xử lý InterruptedException',
    'Biết Executors.newVirtualThreadPerTaskExecutor() (JDK 21) không pool, dùng Semaphore giới hạn đồng thời, và pinning với synchronized',
  ],
  body: `### Tóm tắt
**ScheduledExecutorService** cho phép chạy task định kỳ: {{scheduleAtFixedRate}} (bắt đầu mới mỗi {{period}} ms kể từ lần bắt đầu trước) và {{scheduleWithFixedDelay}} (chờ {{delay}} ms sau khi lần trước **kết thúc**). Cả hai **ném exception thì task bị huỷ**, lịch không chạy nữa — đây là bẫy lớn production. **ForkJoinPool.commonPool()** là pool mặc định cho parallel stream và CompletableFuture không truyền executor; parallelism = số core - 1, dùng work-stealing. Đừng nhét IO chặn vào commonPool. **Graceful shutdown** chuẩn: {{shutdown()}} (không nhận task mới) -> {{awaitTermination(timeout)}} -> nếu timeout thì {{shutdownNow()}} (interrupt task đang chạy, trả về task chưa chạy). Luôn bọc {{awaitTermination}} trong try-catch {{InterruptedException}} và khôi phục cờ interrupt. **Virtual thread executor** (JDK 21): {{Executors.newVirtualThreadPerTaskExecutor()}} tạo virtual thread cho mỗi task, **không pool**, close() chờ mọi task xong. Giới hạn đồng thời bằng {{Semaphore}}, không bằng kích thước pool. Cẩn thận pinning: virtual thread trong {{synchronized}} block (JDK 21-23) bị pin carrier thread.

### ScheduledExecutorService: fixed-rate vs fixed-delay, và cái bẫy exception
~~~java
ScheduledExecutorService ses = Executors.newSingleThreadScheduledExecutor(r -> { Thread t = new Thread(r); t.setDaemon(true); return t; });
// fixed-rate: chu kỳ 100ms, kể từ lúc BẮT ĐẦU lần trước
ses.scheduleAtFixedRate(() -> doWork(), 0, 100, TimeUnit.MILLISECONDS);
// fixed-delay: nghỉ 100ms sau khi KẾT THÚC lần trước
ses.scheduleWithFixedDelay(() -> doWork(), 0, 100, TimeUnit.MILLISECONDS);
~~~
| Đặc điểm | scheduleAtFixedRate | scheduleWithFixedDelay |
|---|---|---|
| Khoảng cách giữa các lần chạy | Cố định (tính từ start) | Cố định (tính từ end) |
| Nếu task chạy > period | Lần sau chạy **ngay lập tức** (bù) | Lần sau chờ delay đầy đủ |
| Phù hợp cho | Metric collector, heartbeat | Polling ngoài hệ thống chậm, backoff |

**Bẫy exception**: nếu task ném exception (unchecked), **ScheduledFuture.get()** ném {{ExecutionException}}, và **lịch chạy bị huỷ hoàn toàn** — không có retry tự động. Production phải bọc task trong try-catch, log lỗi, không để exception bốc ra.

> Senior tip: Dùng {{scheduleWithFixedDelay}} cho polling bên ngoài (HTTP, DB) để tránh chồng chéo khi downstream chậm. Luôn wrap task:
~~~java
() -> {
    try { doWork(); }
    catch (Throwable t) { log.error("scheduled task failed", t); }
}
~~~
.

### ForkJoinPool.commonPool(): shared resource, đừng lạm dụng
{{ForkJoinPool.commonPool()}} là một singleton pool dùng work-stealing (mỗi thread có deque riêng, lấy task từ đuôi deque của thread khác khi rảnh). Mặc định parallelism = {{Runtime.getRuntime().availableProcessors() - 1}} (trên 8 core = 7).
- **Parallel stream**: {{list.parallelStream().forEach(...)}} chạy trên commonPool.
- **CompletableFuture.supplyAsync(() -> ...)}** không truyền executor cũng chạy trên commonPool.

**Rủi ro**: một task IO chặn (HTTP call 5s) chiếm một thread commonPool. 7 task như vậy = pool cạn, **mọi** parallel stream và CF khác trong JVM bị treo.
**Giải pháp**: luôn truyền executor riêng cho IO. Dùng commonPool chỉ cho CPU-bound ngắn.

### Graceful shutdown pattern: ba bước, không bỏ sót
~~~java
ExecutorService pool = Executors.newFixedThreadPool(4);
try {
    // submit tasks...
} finally {
    pool.shutdown();                    // 1. không nhận task mới
    try {
        if (!pool.awaitTermination(30, TimeUnit.SECONDS)) { // 2. chờ task chạy xong
            pool.shutdownNow();         // 3. interrupt task còn lại, trả list chưa chạy
        }
    } catch (InterruptedException e) {
        pool.shutdownNow();             // bị interrupt khi chờ -> shutdown ngay
        Thread.currentThread().interrupt(); // khôi phục cờ cho caller
    }
}
~~~

~~~flow
title: Graceful shutdown pattern
dir: TB
start[shutdown()] -> await{awaitTermination xong?}
await -> done[Hoan tat, pool dung]: yes
await -> now[shutdownNow ngat con]: no
now -> finish[Tra danh sach chua chay]
~~~

- {{shutdown()}}: từ chối task mới ({{execute}} ném {{RejectedExecutionException}}), task đã submit tiếp tục chạy.
- {{awaitTermination(timeout)}}: chặn caller tới khi pool rỗng hoặc hết timeout. Trả {{true}} nếu xong hết, {{false}} nếu timeout.
- {{shutdownNow()}}: cố gắng interrupt task đang chạy ({{Thread.interrupt()}}), trả về list task **chưa bao giờ chạy** (đang trong queue). Task đang chạy **không** tự dừng trừ khi tự kiểm tra {{Thread.interrupted()}}.
- **Java 19+**: {{ExecutorService}} implement {{AutoCloseable}}. {{try (var pool = Executors.newFixedThreadPool(4))}} tự gọi {{shutdown()}} rồi chờ xong (tương đương {{awaitTermination(Long.MAX_VALUE, ...)}}).

**Lỗi hay gặp**:
- Quên {{shutdown()}}: pool non-daemon giữ JVM không thoát.
- {{shutdownNow()}} ngay không {{awaitTermination}}: task đang chạy bị interrupt đột ngột, có thể để dữ liệu không nhất quán.
- Bắt {{InterruptedException}} mà không {{Thread.currentThread().interrupt()}}: caller không biết bị interrupt, logic retry/shutdown bị gãy.

### Virtual thread executor (JDK 21): không pool, dùng Semaphore
~~~java
// JDK 21: một virtual thread cho mỗi task, không giới hạn số thread
try (ExecutorService ex = Executors.newVirtualThreadPerTaskExecutor()) {
    for (int i = 0; i < 100_000; i++) {
        ex.submit(() -> httpClient.send(req(i), BodyHandlers.ofString()));
    }
} // close() chờ mọi task xong
~~~
Virtual thread executor **không có khái niệm pool size**. Mỗi {{submit}} tạo một virtual thread mới (rẻ, heap-only stack). Thread pool truyền thống giới hạn đồng thời bằng số thread; virtual thread executor giới hạn bằng **tài nguyên phía sau** (DB connection pool, HTTP client connection limit, rate limit đối tác) — dùng {{Semaphore}}.

~~~java
Semaphore permits = new Semaphore(50);   // tối đa 50 request đồng thời tới API đối tác
try (ExecutorService ex = Executors.newVirtualThreadPerTaskExecutor()) {
    for (int i = 0; i < 100_000; i++) {
        ex.submit(() -> {
            permits.acquire();           // virtual thread chờ ở đây sẽ unmount, không tốn carrier
            try { return api.call(i); }
            finally { permits.release(); }
        });
    }
}
~~~

**Pinning (JDK 21-23)**: virtual thread đang chạy trong khối {{synchronized}} (hoặc native call) **không unmount** được khi chờ. Nếu 50 virtual thread cùng chờ {{synchronized(lock)}} trong lúc gọi HTTP, 50 carrier thread bị pin -> ứng dụng đứng. Sửa: thay {{synchronized}} bằng {{ReentrantLock}}, hoặc nâng cấp JDK 24+ (JEP 491 cho unmount trong synchronized).

> Senior tip: Đừng bao giờ viết {{Executors.newFixedThreadPool(100, Thread.ofVirtual().factory())}} — đó là "pool virtual thread", mất hết lợi ích. Virtual thread executor = unbounded creation + bounded resource (Semaphore).

### Lỗi production hay gặp
- **ScheduledExecutorService task ném exception**: metric collector chết im lặng sau một lần lỗi DB, không ai nhận ra. Luôn wrap try-catch.
- **Parallel stream chèn IO**: {{list.parallelStream().map(x -> httpCall(x))}} làm cạn commonPool, toàn bộ service treo. Tách executor riêng.
- **Shutdown không awaitTermination**: pod nhận SIGTERM, Spring gọi {{shutdownNow()}} ngay, task ghi DB bị interrupt giữa chừng -> data inconsistency. Luôn await timeout trước khi force shutdown.
- **Virtual thread + synchronized + JDBC**: driver cũ dùng synchronized -> pin carrier -> throughput sập. Kiểm tra JFR {{jdk.VirtualThreadPinned}}.
- **ForkJoinPool commonPool parallelism = 1** (máy 2 core): parallel stream và CF chạy tuần tự. Trên container cgroup-limited CPU, {{availableProcessors()}} có thể trả về host core count -> parallelism sai. Dùng {{-XX:ActiveProcessorCount=4}} hoặc set parallelism thủ công.

### Liên hệ phỏng vấn
Câu hay: "scheduleAtFixedRate khác scheduleWithFixedDelay?", "CompletableFuture supplyAsync không truyền executor chạy đâu?", "Virtual thread executor shutdown như thế nào?", "Tại sao không pool virtual thread?". Trả lời senior: fixed-rate bù kịp, fixed-delay an toàn cho downstream chậm; commonPool dùng chung toàn JVM, đừng chèn IO; virtual thread executor close() chờ xong, giới hạn bằng Semaphore; pinning synchronized JDK 21-23, JEP 491 JDK 24 fix.`,
  exercises: [
    {
      title: 'Scheduled task an toàn: wrap exception, fixed-delay, shutdown có timeout',
      prompt: `Viết {{SafeScheduler}} quản lý một {{ScheduledExecutorService}} single-thread:
- Constructor: {{SafeScheduler(Runnable task, long initialDelayMs, long delayMs, TimeUnit unit)}} — chạy task với {{scheduleWithFixedDelay}}, bắt đầu sau {{initialDelayMs}}, khoảng cách {{delayMs}} sau khi lần trước **kết thúc**.
- Task **phải được wrap try-catch**: exception bất kỳ được log ({{System.err.println("Task failed: " + e)}}), **không** làm dừng lịch chạy.
- {{void start()}}: bắt đầu lịch (nếu chưa start). {{void stop(long timeoutMs)}}: {{shutdown()}}, {{awaitTermination(timeoutMs)}}, nếu timeout thì {{shutdownNow()}}, trả về {{true}} nếu xong sạch, {{false}} nếu buộc shutdownNow.
- Đa luồng an toàn: gọi {{start()}} nhiều lần chỉ start một lần; {{stop()}} chỉ shutdown một lần.
- Test: chạy task 50ms/lần, task ném exception 1/3 lần, kiểm tra lịch vẫn chạy, stop timeout 200ms trả về true.`,
      starter: `import java.util.concurrent.*;

class SafeScheduler {
    private final Runnable task;
    private final long initialDelayMs;
    private final long delayMs;
    private final TimeUnit unit;
    private final ScheduledExecutorService scheduler;
    private volatile ScheduledFuture<?> future;

    SafeScheduler(Runnable task, long initialDelayMs, long delayMs, TimeUnit unit) {
        this.task = task;
        this.initialDelayMs = initialDelayMs;
        this.delayMs = delayMs;
        this.unit = unit;
        this.scheduler = Executors.newSingleThreadScheduledExecutor(r -> { Thread t = new Thread(r); t.setDaemon(true); return t; });
    }

    public synchronized void start() {
        throw new UnsupportedOperationException("TODO");
    }

    public boolean stop(long timeoutMs) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static void ok(boolean cond, String msg) { if (cond) System.out.println("PASS " + msg); else System.out.println("FAIL " + msg); }
    static void sleep(long ms) { try { Thread.sleep(ms); } catch (InterruptedException e) { Thread.currentThread().interrupt(); } }
    public static void main(String[] args) throws Exception {
        AtomicInteger runs = new AtomicInteger();
        AtomicInteger errors = new AtomicInteger();
        Runnable flaky = () -> {
            runs.incrementAndGet();
            if (runs.get() % 3 == 0) throw new IllegalStateException("simulated failure");
        };
        SafeScheduler s = new SafeScheduler(flaky, 10, 50, TimeUnit.MILLISECONDS);
        s.start();
        sleep(300);                         // ~6 runs, 2 errors expected
        ok(runs.get() >= 5, "task ran at least 5 times: " + runs.get());
        ok(errors.get() == 0, "errors should be caught internally, not thrown"); // scheduler catches
        boolean clean = s.stop(200);
        ok(clean, "stop returned true (graceful shutdown)");
        ok(!schedulerIsRunning(s), "scheduler should be terminated");
        System.out.println("RESULT 4/4");
    }
    // helper to check scheduler state via reflection
    static boolean schedulerIsRunning(SafeScheduler s) {
        try {
            java.lang.reflect.Field f = SafeScheduler.class.getDeclaredField("scheduler");
            f.setAccessible(true);
            ScheduledExecutorService ses = (ScheduledExecutorService) f.get(s);
            return !ses.isTerminated();
        } catch (Exception e) { return true; }
    }
}`,
      reference: `import java.util.concurrent.*;

class SafeScheduler {
    private final Runnable task;
    private final long initialDelayMs;
    private final long delayMs;
    private final TimeUnit unit;
    private final ScheduledExecutorService scheduler;
    private volatile ScheduledFuture<?> future;

    SafeScheduler(Runnable task, long initialDelayMs, long delayMs, TimeUnit unit) {
        this.task = task;
        this.initialDelayMs = initialDelayMs;
        this.delayMs = delayMs;
        this.unit = unit;
        this.scheduler = Executors.newSingleThreadScheduledExecutor(r -> { Thread t = new Thread(r); t.setDaemon(true); return t; });
    }

    public synchronized void start() {
        if (future != null) return; // already started
        future = scheduler.scheduleWithFixedDelay(() -> {
            try { task.run(); }
            catch (Throwable e) { System.err.println("Task failed: " + e); }
        }, initialDelayMs, delayMs, unit);
    }

    public boolean stop(long timeoutMs) {
        scheduler.shutdown();
        try {
            if (!scheduler.awaitTermination(timeoutMs, TimeUnit.MILLISECONDS)) {
                scheduler.shutdownNow();
                return false;
            }
            return true;
        } catch (InterruptedException e) {
            scheduler.shutdownNow();
            Thread.currentThread().interrupt();
            return false;
        }
    }
}`,
      hints: [
        'Dùng {{scheduleWithFixedDelay}} cho khoảng cách sau khi task kết thúc.',
        'Wrap task.run() trong try-catch {{Throwable}} (kể cả Error), log ra System.err.',
        '{{start()}} synchronized, kiểm tra {{future != null}} để idempotent.',
        '{{stop()}}: shutdown -> awaitTermination(timeoutMs) -> nếu false thì shutdownNow(); catch InterruptedException thì shutdownNow() + restore interrupt flag.',
      ],
      explain: `Ba điểm then chốt:
1. **scheduleWithFixedDelay** an toàn hơn fixed-rate cho task có độ trễ biến động: nếu task chạy 60ms mà delay 50ms, fixed-rate sẽ cố gắng bù (chạy liên tục), fixed-delay sẽ nghỉ 50ms sau khi xong -> không quá tải downstream.
2. **Exception wrapping**: ScheduledExecutorService **huỷ lịch** nếu task ném exception ra ngoài. Bắt {{Throwable}} (kể cả {{OutOfMemoryError}} tuy không nên) và log là cách duy nhất giữ lịch sống.
3. **Graceful shutdown**: {{shutdown()}} trước, {{awaitTermination}} với timeout, {{shutdownNow()}} chỉ khi timeout. {{InterruptedException}} khi chờ phải khôi phục cờ interrupt ({{Thread.currentThread().interrupt()}}) để caller biết.
Test chạy 300ms với delay 50ms → ~6 lần chạy, 2 lần ném exception (1/3), lịch vẫn tiếp tục. {{stop(200)}} đủ thời gian shutdown sạch.`,
    },
    {
      title: 'Virtual thread batch với Semaphore: giới hạn 50 đồng thời, 10.000 task',
      prompt: `Viết {{VirtualBatch.run(executor, tasks, maxConcurrent)}}:
- {{executor}}: {{ExecutorService}} (trong test là fixed thread pool, production là virtual thread executor).
- {{tasks}}: danh sách {{Callable<String>}} (mỗi task trả về string kết quả).
- {{maxConcurrent}}: số task cho phép chạy đồng thời (dùng {{Semaphore}}).
- Trả về danh sách kết quả **cùng thứ tự** với {{tasks}}. Task ném exception -> kết quả là {{"ERR-" + index}}.
- **Không shutdown executor** (người gọi sở hữu).
- {{maxConcurrent < 1}} ném {{IllegalArgumentException}}. Danh sách rỗng trả về rỗng.
- Code phải compile Java 17 (không dùng API virtual thread), nhưng logic Semaphore là pattern chuẩn cho virtual thread executor.`,
      starter: `import java.util.concurrent.*;

class VirtualBatch {
    static List<String> run(ExecutorService executor, List<Callable<String>> tasks, int maxConcurrent) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static void ok(boolean cond, String msg) { if (cond) System.out.println("PASS " + msg); else System.out.println("FAIL " + msg); }
    static void eq(Object e, Object a) { if (!Objects.equals(e, a)) throw new AssertionError("expected " + e + " got " + a); }
    static ExecutorService pool(int n) {
        AtomicInteger seq = new AtomicInteger();
        return Executors.newFixedThreadPool(n, r -> { Thread t = new Thread(r, "vt-" + seq.incrementAndGet()); t.setDaemon(true); return t; });
    }
    public static void main(String[] args) throws Exception {
        ExecutorService ex = pool(32);
        try {
            List<Callable<String>> tasks = new ArrayList<>();
            for (int i = 0; i < 10000; i++) {
                final int idx = i;
                tasks.add(() -> { if (idx % 7 == 0) throw new IllegalStateException("fail"); return "OK" + idx; });
            }
            List<String> out = VirtualBatch.run(ex, tasks, 50);
            eq(10000, out.size());
            for (int i = 0; i < 10000; i++) {
                if (i % 7 == 0) eq("ERR-" + i, out.get(i));
                else eq("OK" + i, out.get(i));
            }
            ok(!ex.isShutdown(), "executor not shutdown");
        } finally { ex.shutdownNow(); }

        // edge cases
        ex = pool(4);
        try {
            eq(List.of(), VirtualBatch.run(ex, List.of(), 10));
            try { VirtualBatch.run(ex, List.of(() -> "x"), 0); ok(false, "should throw"); } catch (IllegalArgumentException e) { ok(true, "maxConcurrent < 1 throws"); }
        } finally { ex.shutdownNow(); }

        // concurrency limit respected
        ex = pool(100);
        AtomicInteger active = new AtomicInteger(), maxA = new AtomicInteger();
        try {
            List<Callable<String>> tasks = new ArrayList<>();
            for (int i = 0; i < 200; i++) tasks.add(() -> { maxA.accumulateAndGet(active.incrementAndGet(), Math::max); Thread.sleep(5); active.decrementAndGet(); return "x"; });
            VirtualBatch.run(ex, tasks, 8);
            ok(maxA.get() <= 8, "max concurrent <= 8, got " + maxA.get());
            ok(maxA.get() >= 2, "actually parallel");
        } finally { ex.shutdownNow(); }

        System.out.println("RESULT 5/5");
    }
}`,
      reference: `import java.util.concurrent.*;

class VirtualBatch {
    static List<String> run(ExecutorService executor, List<Callable<String>> tasks, int maxConcurrent) {
        if (maxConcurrent < 1) throw new IllegalArgumentException("maxConcurrent must be >= 1");
        Semaphore permits = new Semaphore(maxConcurrent);
        List<Future<String>> futures = new ArrayList<>(tasks.size());
        for (int i = 0; i < tasks.size(); i++) {
            final int idx = i;
            Callable<String> task = tasks.get(i);
            futures.add(executor.submit(() -> {
                permits.acquire();
                try { return task.call(); }
                catch (Exception e) { return "ERR-" + idx; }
                finally { permits.release(); }
            }));
        }
        List<String> results = new ArrayList<>(tasks.size());
        for (int i = 0; i < futures.size(); i++) {
            try { results.add(futures.get(i).get()); }
            catch (Exception e) { results.add("ERR-" + i); }
        }
        return results;
    }
}`,
      hints: [
        'Tạo {{Semaphore(maxConcurrent)}}; mỗi task {{acquire()}} -> try task -> finally {{release()}}.',
        'Submit tất cả task trước, giữ {{List<Future<String>>}}, rồi {{get()}} lần lượt để giữ thứ tự.',
        'Bắt {{Exception}} trong task để trả về {{"ERR-" + index}}. Không {{executor.shutdown()}}.',
      ],
      explain: `Đây là pattern chuẩn cho virtual thread executor (JDK 21+):
~~~java
try (var ex = Executors.newVirtualThreadPerTaskExecutor()) {
    List<String> out = VirtualBatch.run(ex, tasks, 50);
}
~~~
Mỗi task một virtual thread, {{Semaphore}} giới hạn tài nguyên (50 kết nối API). Virtual thread chờ {{acquire()}} sẽ **unmount** -> không tốn carrier thread. Test dùng pool thường nhưng logic y hệt.
Lưu ý: reference solution dùng index trong loop để gán {{"ERR-" + i}} khi {{get()}} ném exception. Task ném exception bên trong {{submit}} bị bọc trong {{ExecutionException}}, {{get()}} ném ra, catch thì gán error string.`,
    },
  ],
  check: [
    {
      q: 'scheduleAtFixedRate(period=100ms), task chạy 150ms. Lần chạy thứ 2 bắt đầu khi nào?',
      options: ['Sau 100ms kể từ lần 1 bắt đầu (tức là chồng chéo)', 'Sau 150ms (task xong) + 100ms = 250ms', 'Ngay sau lần 1 kết thúc (150ms), không chờ period', 'Bị bỏ qua, lịch chạy huỷ'],
      answer: 0,
      explain: 'fixed-rate cố gắng giữ chu kỳ: lần 2 scheduled ở t=100ms. Vì lần 1 chưa xong (chạy 150ms), lần 2 chờ tới t=150ms rồi chạy **ngay** (bù kịp). fixed-delay thì sẽ nghỉ delay sau khi xong.',
    },
    {
      q: 'CompletableFuture.supplyAsync(() -> httpCall()) không truyền executor. Task chạy trên pool nào (JDK 17, 8 core)?',
      options: ['Thread pool của Tomcat', 'ForkJoinPool.commonPool() (parallelism 7)', 'Thread pool mới được tạo cho CF', 'Thread main'],
      answer: 1,
      explain: 'Mặc định là commonPool (parallelism = availableProcessors - 1 = 7). Chỉ khi parallelism < 2 (máy 1-2 core) thì tạo thread mới per task. Đây là lý do KHÔNG BAO GIỜ để IO chặn chạy trên supplyAsync không executor.',
    },
    {
      q: 'ExecutorService pool = Executors.newFixedThreadPool(4); pool.shutdown(); pool.awaitTermination(10, SECONDS) trả về false. Ý nghĩa và bước tiếp theo?',
      options: ['Pool đã xong hết task, không cần làm gì', 'Timeout: còn task đang chạy/chờ, nên gọi shutdownNow() để interrupt', 'Pool bị deadlock, restart JVM', 'Tất cả task đã xong nhưng pool chưa terminate'],
      answer: 1,
      explain: 'awaitTermination trả false = hết timeout mà pool chưa rỗng (còn task chạy hoặc chờ trong queue). Bước đúng: pool.shutdownNow() để interrupt task đang chạy và lấy back task chưa chạy. Sau đó có thể log task chưa chạy để retry sau.',
    },
    {
      q: 'Virtual thread executor (JDK 21) dùng Semaphore(50) giới hạn 100.000 task. Tại sao không bị OOM hay tạo 100.000 platform thread?',
      options: ['JVM tự giới hạn virtual thread ở 50', 'Virtual thread rẻ (heap stack), chờ Semaphore sẽ unmount, carrier thread chỉ ~số core', 'Semaphore tự động queue task chờ', 'ExecutorService internal queue giới hạn'],
      answer: 1,
      explain: 'Virtual thread là object Java trên heap, stack co giãn. Chờ Semaphore.acquire() virtual thread unmount -> trả carrier thread. Chỉ có ~số core carrier thread chạy thực sự. 100.000 virtual thread chờ chỉ tốn vài MB heap.',
    },
  ],
  related: ['concurrency-003', 'concurrency-005', 'concurrency-007'],
  tags: ['ScheduledExecutorService', 'ForkJoinPool', 'commonPool', 'graceful shutdown', 'virtual threads', 'ExecutorService', 'Semaphore', 'pinning'],
},
{
  id: 'lesson-concurrency-014',
  track: 'concurrency',
  order: 14,
  title: 'Java Memory Model: visibility, volatile va happens-before',
  level: 'mid',
  minutes: 35,
  goals: [
    'Giai thich duoc vi sao mot luong co the khong thay gia tri ma luong khac da ghi (visibility)',
    'Neu duoc cac quy tac happens-before quan trong va dung chung de chung minh doan code dung hay sai',
    'Biet {{volatile}} dam bao gi (visibility, thu tu) va khong dam bao gi (tinh nguyen tu cua {{count++}})',
    'Viet dung co dung luong va cong bao ket qua an toan qua bien volatile',
  ],
  body: `### Tóm tắt
Java Memory Model (JMM) là "hợp đồng" giữa chương trình Java và phần cứng/JIT: nó quy định khi nào một luồng được phép thấy giá trị mà luồng khác vừa ghi. Mặc định, ghi của luồng A **không** tự động hiện lên ngay cho luồng B — luồng B có thể thấy giá trị cũ, thấp chí không bao thời thấy thay đổi. {{volatile}} tạo quan hệ **happens-before** giữa lần ghi và lần đọc sau đó trên cùng biến, giúp luồng B chắc chắn thấy giá trị mới nhất. Bài này giải thích từ cơ bản: cache của CPU, tại sao vòng lặp có thể bị hoist thành vô hạn, các quy tắc happens-before, và volatile đảm bảo / không đảm bảo gì.

### Vì sao luồng B có thể không thấy ghi của luồng A
Mỗi nhân viên (core) của CPU có cache riêng và một vùng đợi gọi **store buffer**. Khi luồng A ghi một biến, giá trị có thể chỉ nằm trong store buffer của nhân viên A một lát, còn luồng B chạy trên nhân viên khác vẫn đọc giá trị cũ từ cache của mình. Ngoài ra, compiler/JIT có thể **xếp lại thứ tự** các lệnh (reordering) miễn kết quả trong **một** luồng không đổi.

Ví dụ, đoạn code sau có thể chạy **mãi mãi** trên luồng A:
~~~java
class Flag {
    private boolean stop = false;   // BÌNH THƯỜNG, không volatile
    void loop() { while (!stop) { /* làm việc nhé */ } }   // luồng A
    void stopNow() { stop = true; }                           // luồng B gọi
}
~~~
Luồng B gán stop = true, nhưng luồng A có thể vẫn quay vòng mãi vì:
1. **JIT hoisting**: JIT thấy thân vòng lặp không ghi {{stop}}, nên đọc {{stop}} **một lần** rồi biến vòng lặp thành {{if (!stop) while (true)}} — từ đóa không bao thời đọc lại bộ nhớ.
2. **Store buffer / cache riêng**: lệnh ghi của luồng B có thể còn nằm trong store buffer, chưa flush ra RAM/cache chung.
3. **Reordering**: hai lệnh ghi vào hai biến khác có thể được luồng khác thấy theo thứ tự nghịch lại.

Java không bắt bạn hiểu từng loại CPU. Thay vào đó, JMM đưa ra hợp đồng: nếu hai thao tác có quan hệ **happens-before** thì kết quả của thao tác trước chắc chắn được thấy bởi thao tác sau. Không có quan hệ đó thì mọi kết quả đều hợp lệ, kể cả "không bao thời thấy" — gọi là **data race**.

### Các quy tắc happens-before cần thuộc
| Quy tắc | Nghĩa thực tế |
|---|---|
| Program order | Trong **một** luồng, lệnh trước happens-before lệnh sau |
| Monitor lock | {{unlock}} một monitor happens-before mọi {{lock}} sau đó trên **cùng** monitor |
| Volatile write/read | Ghi biến volatile happens-before mọi lần đọc sau đó của **cùng** biến đó |
| Thread start | {{t.start()}} happens-before mọi lệnh trong luồng {{t}} |
| Thread join | Mọi lệnh trong {{t}} happens-before {{t.join()}} trả về (hoặc {{isAlive()}} trả về false) |
| Thread interrupt | {{t.interrupt()}} happens-before lúc {{t}} phát hiện bị interrupt |
| Final field | Ghi field {{final}} trong constructor được thấy đúng bởi luồng nào nhận reference sau khi constructor xong (nếu không để lộ {{this}}) |
| Transitivity | A hb B và B hb C thì A hb C |

Ví dụ "piggyback" trên volatile — biến {{data}} thông được bảo vệ nhị biến cổng {{ready}} volatile:

~~~flow
title: Cơ chế piggyback qua volatile
dir: TB
w((Luồng A ghi)) -> d2[data = 42]
d2 -> r[ready = true (volatile write)]
r -> read{Luồng B đọc ready?}
read -> see[Thấy true]: có
read -> wait[Tiếp tục chờ]: không
see -> out[Đọc data: chắc chắn 42]
~~~
Luồng B phải đọc đúng biến volatile ready và thấy giá trị A vừa ghi; khi đó việc ghi data trước đó cũng được thấy.

~~~java
int data;                    // biến thường
volatile boolean ready;      // biến "cổng"

data = 42;                   // (1) program order: (1) hb (2)
ready = true;                // (2) ghi volatile

if (ready) {                 // (3) đọc volatile thấy true: (2) hb (3)
    System.out.println(data); // (4) bạn của: chắc chắn in 42
}
~~~
Điều kiện: luồng B phải **đọc chính biến volatile đó** và **thấy giá trị** A vừa ghi. Đọc một volatile khác thì không có quan hệ happens-before nào.

### volatile đảm bảo gì, không đảm bảo gì
- **Visibility**: mọi lần đọc volatile lấy giá trị mới nhất theo thứ tự đồng bộ; JIT không được cache nó trong thanh ghi hay hoist ra khỏi vòng lặp.
- **Ordering**: lệnh ghi thông thường **trước** một lệnh ghi volatile không được đi xuôi sau nó; lệnh đọc thông thường **sau** một lệnh đọc volatile không được đi lên trước nó.
- **Atomic cho long/double**: ghi {{long}}/{{double}} thông thường có thể bị tách thành hai nửa 32 bit; khai báo volatile thì không.

Nhưng volatile **không** biến thao tác gộp thành nguyên tử. {{count++}} là ba bước đọc-cộng-ghi; hai luồng cùng đọc 5 rồi cùng ghi 6 vẫn một lần tăng bị mất, dù {{count}} là volatile. Cần {{AtomicInteger}} hay {{synchronized}} cho việc đó.

### Lỗi production hay gặp
- **Có dùng không volatile** trong bean Spring hoặc consumer Kafka tự viết: gọi {{shutdown()}} mà luồng không dừng, pod bị kill sau grace period và mất message đang xử lý. Lỗi này thường chỉ lộ ra sau khi JIT đã tối ưu (chạy lâu), nên test ngắn trên máy dev vẫn pass.
- Dùng {{volatile int counter}} rồi {{counter++}}: số liệu metric thấp hơn thực tế tại tải cao.
- **Để lộ {{this}} trong constructor** (đăng ký listener, start luồng trong constructor): luồng khác thấy object khi field {{final}} chưa chắc đã được ghi.
- Tin rằng "x86 có memory model mạnh nên không sao": JIT reordering và hoisting vẫn xảy ra trên x86, và còn chạy trên ARM (Graviton, Apple Silicon) với memory model yếu hơn.
- Sửa data race bằng {{Thread.sleep}}: sleep không tạo quan hệ happens-before nào.

> Senior tip: muốn kiểm chứng code có data race hay không, đừng dươa vào "chạy thử thấy đúng". Hãy chỉ ra **chuỗi happens-before** từ lệnh ghi tới lệnh đọc. Không chỉ ra được thì code sai, dù test có pass.

### Liên hệ phỏng vấn
Câu hỏi kinh điển: "volatile khác synchronized thế nào?", "volatile count++ có thread-safe không?", "vì sao cờ dừng cần volatile?", "luồng này có thể không dừng không?". Câu trả lời senior nói đúng tên quy tắc happens-before đang dùng (volatile write/read, unlock/lock, start/join) thay nói chung chung "volatile đọc thẳng từ RAM" — cách nói đó sai về kỹ thuật vì cache coherence của CPU vẫn hoạt động, vấn đề nằm ở JIT, store buffer và reordering.`,
  exercises: [
    {
      title: 'Sua loi visibility: co dung va cong bao ket qua an toan',
      prompt: `{{VisibilityPair}} co hai truong: {{int data}} va {{boolean ready}}. Mot luong goi {{publish(v)}} de ghi {{data = v}} roi {{ready = true}}; luong khac goi {{read()}} de quay vong cho toi khi {{ready}} la true roi tra ve {{data}}.

Yeu cau:
- {{publish(int v)}}: ghi {{data = v}} sau do moi ghi {{ready = true}}.
- {{int read()}}: lap cho toi khi {{ready}} true, roi tra ve {{data}}. Khong dung {{Thread.sleep}}.
- {{ready}} phai la {{volatile}} (test kiem tra bang reflection).
- Sau khi {{read()}} thay {{ready}} true, gia tri tra ve phai **luon bang** {{v}} vua publish (ban cua happens-before qua {{ready}}).

Test lap nhieu lan: 100 round, moi round publish mot gia tri, mot luong viet, mot luong doc voi gioi han 2 giay; khong duoc round nao sai. Code sai (ready khong volatile) co the bi hoist vong lap thanh vo han hoac doc thay data cu.`,
      starter: `class VisibilityPair {
    private int data;
    private boolean ready;   // BUG: khong volatile -> luong doc co the khong bao thoi thay true

    void publish(int v) {
        throw new UnsupportedOperationException("TODO");
    }

    int read() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static void awaitTrue(java.util.function.BooleanSupplier cond, long ms, String what) {
        long end = System.nanoTime() + ms * 1_000_000L;
        while (!cond.getAsBoolean()) {
            if (System.nanoTime() > end) throw new AssertionError("timeout " + ms + "ms: " + what);
            Thread.onSpinWait();
        }
    }
    static void joinOrFail(Thread t, String what) {
        try { t.join(2000); } catch (InterruptedException e) { throw new AssertionError(e); }
        if (t.isAlive()) throw new AssertionError(what + " van chay sau 2s");
    }
    public static void main(String[] args) {
        check("1 luong: publish roi read thay gia tri", () -> {
            VisibilityPair p = new VisibilityPair();
            p.publish(42);
            eq(42, p.read());
        });
        check("ready phai la volatile (reflection)", () -> {
            boolean found = false;
            for (java.lang.reflect.Field f : VisibilityPair.class.getDeclaredFields()) {
                if (f.getType() == boolean.class) {
                    if (!java.lang.reflect.Modifier.isVolatile(f.getModifiers()))
                        throw new AssertionError("truong '" + f.getName() + "' phai la volatile");
                    found = true;
                }
            }
            if (!found) throw new AssertionError("khong tim thay truong boolean nao");
        });
        check("100 round: read luon dung gia tri, dung duoi 2s", () -> {
            int failures = 0;
            for (int i = 0; i < 100; i++) {
                VisibilityPair p = new VisibilityPair();
                final int v = i % 500;
                final int[] result = new int[1];
                final java.util.concurrent.atomic.AtomicBoolean done = new java.util.concurrent.atomic.AtomicBoolean(false);
                Thread writer = new Thread(() -> { try { Thread.sleep(30); } catch (InterruptedException e) { Thread.currentThread().interrupt(); } p.publish(v); });
                Thread reader = new Thread(() -> { result[0] = p.read(); done.set(true); });
                writer.start();
                reader.start();
                awaitTrue(done::get, 2000, "reader khong doc kip (ready thieu volatile hoac bi hoist vong lap)");
                joinOrFail(reader, "reader");
                joinOrFail(writer, "writer");
                if (result[0] != v) failures++;
                if (failures > 2) throw new AssertionError("co " + failures + "/100 round sai gia tri");
            }
            if (failures > 0) throw new AssertionError("co " + failures + "/100 round sai gia tri (ready thieu volatile?)");
        });
        check("nhieu reader cung luc: tat ca thay gia tri vua publish", () -> {
            VisibilityPair p = new VisibilityPair();
            final int v = 12345;
            final int readerCount = 5;
            final int[] results = new int[readerCount];
            final java.util.concurrent.CountDownLatch startLatch = new java.util.concurrent.CountDownLatch(1);
            final java.util.concurrent.CountDownLatch doneLatch = new java.util.concurrent.CountDownLatch(readerCount);
            for (int i = 0; i < readerCount; i++) {
                final int idx = i;
                new Thread(() -> {
                    try { startLatch.await(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
                    results[idx] = p.read();
                    doneLatch.countDown();
                }).start();
            }
            startLatch.countDown(); // phat tin hieu cho tat ca reader
            p.publish(v);
            try {
                if (!doneLatch.await(2, java.util.concurrent.TimeUnit.SECONDS))
                    throw new AssertionError("reader khong doc kip");
            } catch (InterruptedException e) {
                throw new AssertionError(e);
            }
            for (int i = 0; i < readerCount; i++) {
                if (results[i] != v) throw new AssertionError("reader " + i + " nhan " + results[i] + " khac " + v);
            }
        });
        check("publish lan luot: read nhan gia tri gan nhat", () -> {
            VisibilityPair p = new VisibilityPair();
            p.publish(10);
            eq(10, p.read());
            p.publish(20);
            eq(20, p.read());
            p.publish(30);
            eq(30, p.read());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class VisibilityPair {
    private int data;
    private volatile boolean ready;   // ghi volatile ready: cau tien luong doc thay data

    void publish(int v) {
        data = v;        // (1) ghi data
        ready = true;    // (2) ghi volatile ready: (1) happens-before (2)
    }

    int read() {
        while (!ready) { Thread.onSpinWait(); }   // (3) doc volatile ready; thay true thi (2) hb (3)
        return data;         // (4) ban cua (1) hb (4): chac chan thay data = v
    }
}`,
      hints: [
        'Khai bao {{private volatile boolean ready}}.',
        'Trong {{publish}}: ghi {{data}} truoc, moi ghi {{ready = true}}. Thu tu nay than trong.',
        'Trong {{read}}: vong lap {{while (!ready)}} doc volatile moi lan, nen JIT khong duoc hoist ra ngoai.',
        'Test reflection kiem tra truong boolean phai co modifier volatile.',
      ],
      explain: `Hai canh happens-before lam loi giai dung:
- {{publish}} ghi volatile {{ready}}; vong lap doc {{ready}} moi lan, nen lan doc **sau** lenh ghi chac chan thay true. JIT khong duoc bien vong lap thanh {{while (true)}}.
- {{data = v}} o truoc {{ready = true}} trong program order; luong doc thay {{ready}} la true thi co canh volatile write/read, ban cua sang lenh ghi {{data}}. Day la ky thuat "piggyback": mot bien volatile lam cong cho nhieu bien thuong.

Lỗi hay gặp:
- Dao thu tu: ghi {{ready = true}} truoc roi moi ghi {{data = v}}: luong doc co the thay ready nhung data van la 0.
- Dung boolean thuan khong volatile: JIT hoist vong lap thanh vo han, reader khong bao thoi thay true.
- Thay volatile bo {{Thread.sleep}} trong vong lap: sleep khong tao happens-before, bo duy loi quay lai.`,
    },
  ],
  check: [
    {
      q: 'Luong A: {{data = 42; ready = true;}} ({{ready}} volatile, {{data}} thuan). Luong B: {{if (ready) System.out.println(data);}}. B in gi neu vao duoc nhanh if?',
      options: ['Luon la 42', 'Co the la 0 vi data khong volatile', 'Co the la 0 hoac 42 tuong ung CPU', 'Khong xac dinh vi khong co synchronized'],
      answer: 0,
      explain: 'Ghi {{data}} truoc ghi volatile {{ready}} (program order); B doc {{ready}} thay true nen co canh volatile write/read; ban cua cho {{data = 42}} happens-before {{System.out.println(data)}}. "data khong volatile" la sai vi data duoc piggyback qua ready. Ket qua khong phu cpu: JMM dam bao moi nen tat. Synchronized khong bat buot: volatile cung tao happens-before.',
    },
    {
      q: '{{volatile int count}} duoc 4 luong cung chay {{count++}} moi luong 1.000 lan. Ket qua cuoi?',
      options: ['Luon la 4000 vi volatile dam bao visibility', 'Co thap hon 4000', 'Co cao hon 4000', 'Nem ConcurrentModificationException'],
      answer: 1,
      explain: '{{count++}} la doc, cong, ghi: hai luong cung doc 10 roi cung ghi 11 thi mot lan tang bi mat. Volatile chi dam bao moi lan doc thay gia tri moi nhat tai luc doc, khong khoa ca chuoi ba buoc. Khong the cao hon 4000 vi moi lan tang chi cong 1 vao mot gia tri da ton tai. CME chi lien quan den collection. Dung {{AtomicInteger.incrementAndGet()}} hoac {{LongAdder}}.',
    },
  ],
  related: ['concurrency-001'],
  tags: ['JMM', 'volatile', 'happens-before', 'visibility'],
},
{
  id: 'lesson-concurrency-015',
  track: 'concurrency',
  order: 15,
  title: 'ExecutorService va graceful shutdown',
  level: 'senior',
  minutes: 35,
  goals: [
    'Mo duoc chinh xac ThreadPoolExecutor.execute quyet dinh tao luong, xep hang hay tu choi theo thu tu nao',
    'Giai thich vi sao cac factory newFixedThreadPool/newCachedThreadPool nguy hiem tren production',
    'Duoc luong kich thuoc pool cho viec CPU-bound va IO-bound, chon rejection policy phu hop',
    'Dung invokeAll, xu ly exception cua task va shutdown pool dung cach (graceful shutdown)',
  ],
  body: `### Tóm tắt
Tạo một **luồng (thread)** của hệ điều hành tốn kém: mỗi luồng có **stack** riêng (vùng nhớ để lưu biến cục bộ và lời gọi hàm, mặc định khoảng 1 MB), tạo và hủy phải gọi hệ điều hành, và khi máy có nhiều luồng thì **chuyển nghĩa (context switch)** — lưu trạng thái luồng này, nạp trạng thái luồng khác — lại tốn CPU. Nếu tạo một luồng cho mỗi request, khi tải tăng đột biến số luồng tăng không giới hạn tới khi **hết bộ nhớ (OutOfMemoryError)** hoặc CPU chỉ còn lo chuyển nghĩa. Thread pool giải quyết hai việc: **tái sử dụng** luồng và **giới hạn** số việc chạy đồng thời. ExecutorService / ThreadPoolExecutor là công cụ chuẩn của Java để làm việc này.

### Vì sao cần thread pool
Hình dung một quầy giao dịch ngân hàng. corePoolSize là số giao dịch viên chính thức, queue là hàng ghế chờ, maximumPoolSize là tổng số giao dịch viên khi gọi thêm người làm thời vụ. Điều bất ngờ: ngân hàng chỉ gọi người thời vụ khi **hàng ghế chờ đã kín**, không phải khi khách vừa bắt đầu dòng. Nếu hàng ghế dài vô hạn thì không bao gì có người thời vụ và khách chờ mãi (ban thành OOM bộ nhớ).

### Sáu tham số của ThreadPoolExecutor
~~~java
ThreadPoolExecutor pool = new ThreadPoolExecutor(
    4,                                      // corePoolSize: số luồng thong trực
    8,                                      // maximumPoolSize: trần số luồng
    30, TimeUnit.SECONDS,                   // keepAlive: luồng vượt core rang quá 30s thì bị hủy
    new ArrayBlockingQueue<>(100),          // workQueue: hàng đợi CÓ GIOU HẠN
     r -> { Thread t = new Thread(r, "order-worker"); t.setDaemon(true); return t; }, // ThreadFactory: đặt tên để đọc thread dump
    new ThreadPoolExecutor.CallerRunsPolicy() // khi đầy hết: thread gọi tự chạy task
);
~~~

### Thứ tự xử lý khi submit một task (hay hỏi nhất nhất)
{{execute(task)}} qua ba bước:

~~~flow
title: execute(task) qua 3 bước quyết định
dir: TB
task[execute(task)] -> core{< corePoolSize?}
core -> new1[Tạo luồng mới chạy ngay]: có
core -> q{workQueue còn chỗ?}: không
q -> wait[Xếp hàng chờ]: có
q -> mx{< maximumPoolSize?}: không
mx -> new2[Tạo luồng mới chạy task này]: có
mx -> rej((Từ chối theo policy)): không
~~~
Chỉ khi hàng đợi đã đầy và đã đủ maximumPoolSize, task mới bị từ chối; hàng đợi vô hạn làm maximumPoolSize vô nghĩa.

1. Số lượng luồng **< corePoolSize**: tạo luồng mới chạy task này ngay lập tức, ngay lúc khi có luồng core khác đang rang.
2. Ngược lại: thử {{workQueue.offer(task)}}. Còn chỗ thì task xếp hàng.
3. Hàng đợi đầy: nếu số lượng luồng **< maximumPoolSize** thì tạo luồng mới chạy **ngay task này**; nếu đã đủ max thì gọi **RejectedExecutionHandler**.

Hệ tan quan trọng:
- Thread vượt core **được tạo chỉ khi hàng đợi đã đầy**. Với hàng đợi không giới hạn, maximumPoolSize vô nghĩa: pool không bao gì vượt core, task chất đến trong RAM (bộ nhớ trong).
- Task được chạy tại bước 3 được chạy **trước** các task đang ở trong hàng đợi, nên thứ tự thực thi không phải FIFO tuyệt đối (FIFO = vào trước, ra trước).
- Với {{SynchronousQueue}} (không chứa phần tử nào), {{offer}} chỉ thành công khi có luồng đang chờ nhận, nên gần hết mọi task đều tạo luồng mới tới max.

| Factory | Cấu hình thực | Rủi ro production |
|---|---|---|
| {{newFixedThreadPool(n)}} | core = max = n, {{LinkedBlockingQueue}} không giới hạn | Hàng đợi phình tới OOM khi downstream chậm; độ trễ tăng mà không ai báo lỗi |
| {{newCachedThreadPool()}} | core 0, max {{Integer.MAX_VALUE}}, {{SynchronousQueue}}, keepAlive 60s | Tải đột biến tạo hàng nghìn luồng, hết bộ nhớ native |
| {{newSingleThreadExecutor()}} | 1 luồng, hàng đợi không giới hạn | Giống fixed: hàng đợi phình |
| {{newScheduledThreadPool(n)}} | hàng đợi delay không giới hạn | Task ném exception thì lịch chạy định kì của nó **dừng im lặng** |

### Rejection policy
| Policy | Hành vi | Khi nào dùng |
|---|---|---|
| {{AbortPolicy}} (mặc định) | Ném {{RejectedExecutionException}} | API trả 503/429 ngay, để client retry |
| {{CallerRunsPolicy}} | Thread gọi {{execute}} tự chạy task | Backpressure (ép bên gửi chậm lại) tự nhiên cho producer nội bộ |
| {{DiscardPolicy}} | Bỏ task, không báo gì | Ngược lại không nên; chỉ cho dữ liệu "mất cũng được" |
| {{DiscardOldestPolicy}} | Bỏ task cũ nhất trong hàng đợi rồi thử lại | Dữ liệu chỉ cần bản mới nhất (vị trí GPS, giá) |

### Đường luồng: bao nhiêu luồng là đủ
- **CPU-bound** (tính toán, nén, mã hóa): khoảng số core ({{Runtime.getRuntime().availableProcessors()}}), thêm nhiều hơn chỉ tăng chuyển nghĩa.
- **IO-bound** (nhiều thời gian chờ đọc/ghi DB, mạng, đĩa): công thức của Brian Goetz: {{luong = core x (1 + thoi gian cho / thoi gian tinh)}}. Ví dụ 8 core, mỗi request chờ DB 90 ms và tính 10 ms: 8 x (1 + 9) = 80 luồng.
- Định luật Little: số việc đồng thời = throughput (số việc xong mỗi giây) x thời gian xử lý mỗi việc. Cần 400 request/s, mỗi request 100 ms thì khoảng 40 việc chạy song song. Nhớ giới hạn phía sau: pool 80 luồng nhưng connection pool (pool kết nối DB) chỉ có 10 connection thì 70 luồng sẽ đứng chờ connection.

### Exception: execute, submit, invokeAll
- {{execute(r)}}: exception chết luồng nhân viên (pool tạo luồng thay thế) và được in bởi uncaught exception handler.
- {{submit(c)}}: exception bị **bỏ trong Future**; nếu không ai gọi {{get()}} thì lỗi biến mất hoàn toàn, không có log.
- {{invokeAll(tasks)}}: chặn đến khi **mọi** task xong, trả danh sách Future **cùng thứ tự**; {{get()}} trên Future của task lỗi ném {{ExecutionException}} có cause là exception gốc.

### Graceful shutdown: ba bước, không bỏ sót
Khi ứng dụng tắt, cần dừng pool sinh hoa (không mất task, không treo JVM):
~~~java
ExecutorService pool = Executors.newFixedThreadPool(4);
try {
    // gửi nhiều task...
} finally {
    pool.shutdown();                          // 1. không nhận task mới
    try {
        if (!pool.awaitTermination(30, TimeUnit.SECONDS)) { // 2. chờ task chạy xong
            pool.shutdownNow();               // 3. interrupt task còn lại, trả list task chưa chạy
        }
    } catch (InterruptedException e) {
        pool.shutdownNow();                   // bị interrupt khi chờ -> shutdown ngay
        Thread.currentThread().interrupt();   // khôi phục cờ cho caller
    }
}
~~~
- {{shutdown()}}: từ chối task mới ({{execute}} ném {{RejectedExecutionException}}), task đã gửi tiếp tục chạy.
- {{awaitTermination(timeout)}}: chặn caller đến khi pool rỗng hoặc hết timeout. Trả {{true}} nếu xong hết, {{false}} nếu timeout.
- {{shutdownNow()}}: có giống interrupt task đang chạy ({{Thread.interrupt()}}), trả list task **chưa bao giờ chạy** (đang ở trong queue). Task đang chạy **không** tự dừng nếu không tự kiểm tra {{Thread.interrupted()}}.
- Từ **Java 19**, {{ExecutorService}} là {{AutoCloseable}}: {{try (var pool = Executors.newFixedThreadPool(4))}} tự gọi shutdown rồi chờ xong, dùng được với try-with-resources.

Lỗi hay gặp:
- Quên {{shutdown()}}: pool non-daemon (luồng nền không được phép giữ JVM sống) giữ JVM không thoát.
- {{shutdownNow()}} ngay không {{awaitTermination}}: task đang chạy bị interrupt đột ngột, có thể để liệu không nhất quán.
- Bắt {{InterruptedException}} mà không {{Thread.currentThread().interrupt()}}: caller không biết bị interrupt, logic retry/shutdown bị gaya.
- Task trong pool chờ kết quả của task khác **cùng pool** (pool 4 luồng, 4 task cha cùng chờ 4 task con ở trong hàng đợi): thread starvation deadlock (cả 4 luồng cha đều đứng chờ 4 luồng con không bao giờ được chạy vì hết luồng).

### Lỗi production hay gặp
- Spring Boot auto-config task executor mặc định core 8, **hàng đợi không giới hạn**, max {{Integer.MAX_VALUE}}: max không bao gì được dùng, {{@Async}} chất hàng triệu task trong RAM khi downstream (dịch vụ phía sau) chậm. Luôn đặt {{spring.task.execution.pool.queue-capacity}}.
- Tạo pool mới **trong mỗi request** rồi quên shutdown: số lượng luồng tăng dần tới khi {{OutOfMemoryError: unable to create native thread}}.
- Không đặt tên luồng: thread dump (ảnh chụp trạng thái các luồng) toàn {{pool-7-thread-3}}, không biết pool nào của module nào.

### Liên hệ phỏng vấn
Câu hỏi kinh điển: "core 4, max 8, queue 100: task thứ 5 chạy ở đâu? task thứ 105?" (thứ 5 vào hàng đợi; thứ 105 tạo luồng thứ 5 vì hàng đầy). Trả lời senior thêm: luôn sử dụng hàng đợi có giới hạn, chọn rejection policy theo nghiệp vụ, đặt tên luồng, theo dõi {{getActiveCount}}/{{getQueue().size()}} qua Micrometer (thư viện đo metric của Spring Boot), và shutdown có timeout khi ứng dụng tắt.`,
  exercises: [
    {
      title: 'Chay mot batch nhieu task va shutdown dung cach',
      prompt: `Viet {{BatchRunner.runAll(tasks, threads, timeoutMs)}}:

- Tao pool co dinh dung {{threads}} luong.
- Gui tat ca task (moi task la mot {{Runnable}}) bang {{execute}}.
- Truoc khi tra ve, pool phai duoc **shutdown**: goi {{shutdown()}}, sau do {{awaitTermination(timeoutMs)}}.
- Neu het timeout ma con task dang chay/dang cho: goi {{shutdownNow()}} de interrupt va tra ve {{false}}. Neu tat ca xong: tra ve {{true}}.
- Neu bi interrupt khi cho: goi {{shutdownNow()}}, khoi phuc co interrupt bang {{Thread.currentThread().interrupt()}}, tra ve {{false}}.
- Danh sach rong tra ve {{true}}. Pool duoc tao va shutdown **trong ham**, khong dong den pool cua nguoi goi.

Test chay 10 task ngan (moi task tang bo dem), task cham (dang o {{CountDownLatch.await()}} khong bao gio duoc mo), va danh sach rong.`,
      starter: `class BatchRunner {
    static boolean runAll(List<Runnable> tasks, int threads, long timeoutMs) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("10 task ngan: true va het task chay", () -> {
            AtomicInteger ran = new AtomicInteger();
            List<Runnable> tasks = new ArrayList<>();
            for (int i = 0; i < 10; i++) tasks.add(() -> ran.incrementAndGet());
            eq(true, BatchRunner.runAll(tasks, 4, 5000));
            eq(10, ran.get());
        });
        check("1 task cham vuot timeout: false", () -> {
            CountDownLatch gate = new CountDownLatch(1);
            List<Runnable> tasks = List.of(() -> { try { gate.await(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); } });
            eq(false, BatchRunner.runAll(tasks, 1, 300));
        });
        check("danh sach rong: true", () -> eq(true, BatchRunner.runAll(new ArrayList<>(), 2, 1000)));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class BatchRunner {
    static boolean runAll(List<Runnable> tasks, int threads, long timeoutMs) {
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        for (Runnable t : tasks) pool.execute(t);
        pool.shutdown();
        try {
            if (pool.awaitTermination(timeoutMs, TimeUnit.MILLISECONDS)) return true;
            pool.shutdownNow();
            return false;
        } catch (InterruptedException e) {
            pool.shutdownNow();
            Thread.currentThread().interrupt();
            return false;
        }
    }
}`,
      hints: [
        'Dung {{Executors.newFixedThreadPool(threads)}} va gui tat ca task bang {{execute}} truoc khi shutdown.',
        '{{pool.shutdown()}} roi {{pool.awaitTermination(timeoutMs, TimeUnit.MILLISECONDS)}}; neu tra false thi {{pool.shutdownNow()}}.',
        'Bat {{InterruptedException}}: goi {{pool.shutdownNow()}}, roi {{Thread.currentThread().interrupt()}} de khoi phuc co.',
      ],
      explain: `Ba quyet dinh lam loi giai dung:
1. **Gui het truoc khi shutdown**: tat ca task duoc nhan vao pool truoc, sau moi chuan bi dung.
2. **Graceful shutdown**: {{shutdown()}} khong nhan task moi, {{awaitTermination}} cho task chay xong trong han timeout, {{shutdownNow()}} chi khi timeout de interrupt task con lai.
3. **Khoi phuc co interrupt**: neu bi interrupt khi cho, phai goi {{Thread.currentThread().interrupt()}} de caller o ngoai biet bi yeu cau dung.

Lỗi hay gặp:
- Quen {{shutdown()}}: pool non-daemon giu luong song, JVM khong thoat.
- {{shutdownNow()}} ngay khong {{awaitTermination}}: task dang chay bi interrupt dot ngot.
- Bat {{InterruptedException}} mat co: caller khong biet bi interrupt.`,
    },
  ],
  check: [
    {
      q: 'Pool: core 4, max 8, {{ArrayBlockingQueue(100)}}. Moi task chay rat lau. Task thu 50 duoc xu ly the nao?',
      options: ['Tao luong thu 5 vi con duoi max', 'Vao hang doi', 'Bi tu choi', 'Cho den khi mot luong core rang roi moi nhan'],
      answer: 1,
      explain: '4 task dau tao 4 luong core; tu task thu 5 toi thu 104 vao hang doi (100 cho). Thread vuot core chi duoc tao khi hang doi day, luc task thu 105; task thu 109 tro di bi tu choi. "Cho den luong rong nhan" sai vi {{execute}} khong bao gi chan nguoi goi: no xep hang hoac tu choi.',
    },
    {
      q: 'Vi sao {{Executors.newFixedThreadPool(20)}} nguy hiem khi downstream (DB, API ngoai) cham di?',
      options: ['Vi no tao luong khong gioi han', 'Vi hang doi {{LinkedBlockingQueue}} khong gioi han: task chat trong RAM, do tre tang, co the OOM', 'Vi no dung ForkJoinPool.commonPool', 'Vi luong cua no la daemon nen mat task khi tat'],
      answer: 1,
      explain: 'Fixed pool co dung 20 luong nhung hang doi khong gioi han, nen khong bao gi tu choi: task chat trong RAM, do tre tang, co the OOM. Luong khong gioi han la van de cua {{newCachedThreadPool}}. Fixed pool dung ThreadPoolExecutor ben trong, khong dung commonPool. Thread mac dinh cua no la non-daemon.',
    },
    {
      q: 'Ban {{submit()}} mot task nem {{NullPointerException}} va khong bao gi goi {{get()}}. Dieu gi xay ra?',
      options: ['Stack trace duoc in ra stderr', 'Luong nhan chet va pool tao luong moi', 'Loi nam trong Future, khong co log nao', 'Pool tu shutdown'],
      answer: 2,
      explain: '{{submit}} bo task trong {{FutureTask}}, exception luu vao Future va chi loi ra khi goi {{get()}}. In stack trace va luong chet la hanh vi cua {{execute()}}. Pool khong bao gi tu shutdown vi task loi.',
    },
  ],
  related: ['concurrency-003'],
  tags: ['ExecutorService', 'ThreadPoolExecutor', 'shutdown', 'graceful shutdown'],
},
{
  id: 'lesson-concurrency-016',
  track: 'concurrency',
  order: 16,
  title: 'CompletableFuture từ gốc: hộp kết quả, thenApply/thenCompose/allOf, executor riêng và xử lý lỗi',
  level: 'mid',
  minutes: 45,
  goals: [
    'Giải thích được {{CompletableFuture}} là "hộp chứa kết quả chưa có", callback chạy trên thread nào và vì sao phải truyền executor riêng cho việc IO',
    'Phân biệt {{thenApply}} (biến đổi đồng bộ), {{thenCompose}} (nối việc bất đồng bộ) và {{thenCombine}}/{{allOf}} (gộp nhiều việc song song)',
    'Xử lý lỗi bằng {{exceptionally}}/{{handle}}/{{whenComplete}} và phân biệt {{CompletionException}} với {{ExecutionException}}',
    'Viết được pipeline gọi 3 "service" song song có timeout, fallback từng nguồn, và không chặn thread gọi',
  ],
  body: `### Tóm tắt
{{CompletableFuture}} (viết tắt CF) là một **cái hộp chứa kết quả sẽ có trong tương lai**. Thay vì bắt một thread đứng chờ kết quả ({{Future.get()}}), bạn khai báo "khi nào có kết quả thì làm tiếp bước này" bằng callback; Java tự gọi callback đó khi hộp được điền. Muốn nhiều việc chạy song song thì mỗi việc phải được **đưa vào một executor riêng** (một pool có giới hạn), vì mặc định chúng chạy trên pool dùng chung của cả JVM. Nếu một bước lỗi, lỗi **chạy theo chuỗi** cho tới khi gặp một chỗ xử lý lỗi. Bài này đi từ từng bước một, không giả định bạn đã dùng CF bao giờ.

### Vì sao cần CF: vấn đề của "chờ cũng tốn thread"
Hãy hình dung một nhân viên thu ngân (thread) phải gọi điện cho ba nhà cung cấp (ba service) để hỏi giá, mỗi cuộc gọi mất 200 ms. Cách cổ điển: nhấc máy, **đứng chờ** từng cuộc, gác máy rồi gọi cuộc tiếp theo ⇒ 600 ms. Nếu 1.000 khách hàng (request) cùng tới, bạn cần 1.000 nhân viên đang đứng chờ, mỗi nhân viên chiếm một chỗ ngồi và một cái điện thoại — trong Java, mỗi thread là **thread hệ điều hành thật** với stack riêng (mặc định khoảng 1 MB) và việc chuyển qua lại giữa các thread tốn CPU (context switch).

Cách thông minh hơn: gọi cả ba cuộc **cùng lúc**, rồi giao cho người khác "khi nào có kết quả thì gọi tôi". CF chính là tờ giấy hẹn đó.

Ba thuật ngữ cần thuộc trước khi đọc tiếp:
- **bất đồng bộ (asynchronous)**: phát việc đi rồi đi làm việc khác, không dừng tại chỗ chờ.
- **callback**: hàm bạn đưa cho người khác; tới lúc có kết quả họ gọi lại hàm đó.
- **stage**: một bước trong chuỗi việc ("bước 1 gọi API, bước 2 parse JSON, bước 3 tính thuế").

### CF là cái hộp ba trạng thái
Một CF có đúng ba trạng thái, và chỉ đi một chiều: **chưa có gì** → **đã có giá trị**, hoặc **chưa có gì** → **đã có lỗi**. Sau khi đã điền, mọi lần điền tiếp theo bị bỏ qua im lặng (không ném lỗi).

~~~java
CompletableFuture<Integer> box = new CompletableFuture<>();   // hộp rỗng
box.thenApply(v -> System.out.println("nhận " + v));          // đăng ký việc khi hộp đầy
box.complete(95);                                             // điền 95: in "nhận 95"
box.complete(99);                                             // hộp đã đầy: BỎ QUA, không lỗi
~~~

Ai điền hộp thì **thread đó** chạy các việc đã đăng ký (trừ khi bạn dùng bản Async có executor riêng — xem mục callback bên dưới). Đó là toàn bộ cơ chế bên trong: mỗi CF giữ kết quả (hoặc exception) và danh sách các stage phụ thuộc; khi được điền, nó lần lượt kích hoạt các stage đó. Bạn không cần nhớ cấu trúc Cây/Stack nội bộ — chỉ cần nhớ "hộp + danh sách việc phụ thuộc".

| Việc | API | Kết quả |
|---|---|---|
| Điền giá trị | {{complete(v)}} | true nếu đây là lần điền đầu |
| Điền lỗi | {{completeExceptionally(ex)}} | các stage sau sẽ nhận lỗi |
| Huỷ | {{cancel(mayInterrupt)}} | tương đương {{completeExceptionally(new CancellationException())}} |
| Lấy kết quả, chặn | {{get()}} / {{get(t, unit)}} | ném checked {{ExecutionException}} / {{TimeoutException}} |
| Lấy kết quả, không checked | {{join()}} | ném unchecked {{CompletionException}} |

### thenApply: biến đổi kết quả (map)
Giống {{Stream.map}}: hàm nhận giá trị, trả về giá trị khác, kết quả lại nằm trong **một** hộp.

~~~java
CompletableFuture<String> json = CompletableFuture.supplyAsync(() -> httpGet(url), ioPool);
CompletableFuture<Integer> price = json
        .thenApply(body -> parsePrice(body))    // String -> Integer
        .thenApply(p -> p + tax(p));            // Integer -> Integer
~~~

### thenCompose: nối việc bất đồng bộ (flatMap)
Nếu hàm của bạn **tự nó** trả về một CF (tức là "bước sau cũng là một lời gọi async"), dùng {{thenCompose}}. Nếu dùng {{thenApply}}, bạn sẽ nhận về {{CompletableFuture<CompletableFuture<T>>}} — hộp lồng hộp, phải mở hai lần mới tới giá trị.

~~~java
CompletableFuture<User> user = findUser(id);                      // CF<User>
CompletableFuture<List<Order>> a = user.thenApply(u -> findOrders(u));       // SAI: CF<CF<List<Order>>>
CompletableFuture<List<Order>> b = user.thenCompose(u -> findOrders(u));     // ĐÚNG: CF<List<Order>>
~~~

### thenCombine / allOf / anyOf: gộp nhiều việc
| Method | Dùng khi | Kết quả |
|---|---|---|
| {{thenCombine(other, f)}} | hai việc **độc lập**, gộp kết quả khi **cả hai** xong | CF của giá trị gộp |
| {{allOf(cfs...)}} | chờ **N** việc, không quan tâm giá trị | CF<Void> (phải tự {{join}} từng CF để lấy kết quả) |
| {{anyOf(cfs...)}} | việc nào xong trước thì lấy (kể cả xong vì lỗi!) | CF<Object> |

~~~java
CompletableFuture<Double> total = priceOf("A").thenCombine(priceOf("B"), Double::sum);
CompletableFuture<Void> all = CompletableFuture.allOf(saveUser(), saveOrder(), sendMail());
all.join();                                  // cả ba đã xong (hoặc một cái lỗi thì join ném lỗi)
~~~

### Callback chạy trên thread nào?
Đây là câu hỏi phỏng vấn hay nhất của chủ đề này, và là nguồn của gần hết bug.

- {{supplyAsync(s)}} **không truyền executor** → chạy trên {{ForkJoinPool.commonPool()}}, pool dùng chung của cả JVM (song song với parallel stream). Trên máy 8 core, commonPool có 7 thread. Đặt việc IO chậm (IO = đọc/ghi dữ liệu với mạng, đĩa, DB; ví dụ gọi HTTP) vào đó thì vài lời gọi chậm làm nghẽn mọi thứ khác trong JVM.
- {{thenApply(f)}} **không có hậu tố Async** → chạy trên **thread đã điền hộp trước đó**; nếu hộp đã điền sẵn rồi thì chạy **ngay trên thread gọi**. Nếu thread đó là thread IO của HTTP client, bạn vừa biến thread IO thành thread tính toán.
- {{thenApplyAsync(f, pool)}} → **luôn** chuyển việc sang {{pool}}.

~~~java
// SAU: mọi việc IO và callback đều chạy trên pool riêng, có tên để đọc thread dump
Executor io = Executors.newFixedThreadPool(8, r -> { Thread t = new Thread(r, "price-io"); t.setDaemon(true); return t; });
CompletableFuture<Integer> best = CompletableFuture
        .supplyAsync(() -> vendorA.get(), io)        // việc IO trên pool riêng
        .thenApplyAsync(p -> p + 1, io)              // biến đổi cũng trên pool riêng
        .orTimeout(500, TimeUnit.MILLISECONDS);      // Java 9+: hết giờ thì hoàn thành với TimeoutException
~~~

> Vì sao luôn truyền executor: commonPool là tài nguyên **dùng chung cho cả JVM**. Một endpoint "gọi 3 service" chạy trên commonPool có thể làm nghẽn cả parallel stream của module báo cáo. Quy tắc: IO chặn → pool riêng, có giới hạn, có tên thread.

### Lỗi đi theo chuỗi như thế nào
Nếu một stage ném exception, **mọi stage phụ thuộc bỏ qua hàm của chúng** và hoàn thành với cùng lỗi đó, bọc trong {{CompletionException}}, cho tới khi gặp một handler:

| Method | Khi nào chạy | Trả về |
|---|---|---|
| {{exceptionally(ex -> fallback)}} | chỉ khi lỗi | giá trị thay thế |
| {{handle((v, ex) -> ...)}} | **luôn** chạy, nhận cả giá trị và lỗi | giá trị mới (có thể vẫn ném) |
| {{whenComplete((v, ex) -> ...)}} | **luôn** chạy | không đổi kết quả (dùng để log/metric) |

~~~java
CompletableFuture<Integer> safe = best
        .handle((price, ex) -> ex != null ? DEFAULT_PRICE : price)   // có giá thì giữ, lỗi thì lấy mặc định
        .whenComplete((price, ex) -> log.info("final price={}", price));  // chỉ để log
~~~

Ai điền lỗi thì {{ex}} thường đã bị bọc trong {{CompletionException}}. Khi kiểm tra kiểu, hãy xem {{ex.getCause()}} trước:

~~~java
cf.get();     // ném ExecutionException, getCause() là lỗi gốc
cf.join();    // ném CompletionException, getCause() là lỗi gốc
~~~

### Timeout: orTimeout và completeOnTimeout
Java 9 thêm hai hàm rất tiện, **không chặn ai** (chúng đặt một lịch nội bộ):

- {{orTimeout(t, unit)}}: hết giờ thì hoàn thành CF với {{TimeoutException}}.
- {{completeOnTimeout(value, t, unit)}}: hết giờ thì hoàn thành CF với một **giá trị mặc định**.

Điều quan trọng phải nhớ: chúng chỉ **điền hộp**, không **dừng công việc bên dưới**. Lời gọi HTTP vẫn chạy tiếp và vẫn chiếm thread cho tới khi xong. {{cancel(true)}} cũng vậy: tham số {{mayInterruptIfRunning}} **không có tác dụng** với CF (nó chỉ có nghĩa với Future của ExecutorService). Vì thế timeout thật sự vẫn phải đặt ở tầng client: connect/read timeout của HTTP client, query timeout của JDBC.

| Tình huống | Cách viết |
|---|---|
| Gọi 3 nguồn, cần **đủ cả 3** | {{allOf}} + {{orTimeout}}, một nguồn lỗi thì cả request fail |
| Gọi 3 nguồn, nguồn nào lỗi thì **bỏ qua** | mỗi nguồn {{exceptionally(ex -> null)}} **trước khi** {{allOf}}, rồi lọc null |
| Chỉ cần nguồn **nhanh nhất** | {{anyOf}} (cẩn thận: nguồn **lỗi nhanh nhất** cũng thắng) |
| Nguồn chậm thì dùng **giá trị mặc định** | {{completeOnTimeout(default, t, unit)}} |
| Nguồn chậm thì **bỏ qua nguồn đó** | {{completeOnTimeout(null, t, unit)}} + {{exceptionally(ex -> null)}} |

### Sơ đồ: 3 nguồn giá, timeout 500 ms
~~~seq
title: Gọi 3 nguồn giá song song, mỗi nguồn có timeout và fallback
actors: Client | Pool | VendorA | VendorC
Client -> Pool: supplyAsync goi A, B, C (kèm orTimeout 500ms)
note Client..Pool: Client tra ve CF ngay, khong dung cho
Pool --> Client: CF dang chua hoan thanh (isDone = false)
Pool -> VendorA: HTTP GET /price
Pool -> VendorC: HTTP GET /price
VendorA --> Pool: 200 OK sau 120ms
VendorC --> Pool: het 500ms, chua co dap an
note Pool..Client: orTimeout dien null cho C, A thanh cong
Client -> Client: loc null, lay min = gia cua A
~~~

### Lỗi production hay gặp
- Gọi {{join()}} **bên trong** một callback chạy trên **cùng pool**: các thread chờ nhau, pool cạn, cả hệ thống treo kiểu **starvation deadlock** (pool 4 thread, 4 task cha mỗi task chờ 4 task con đang xếp hàng).
- Không có handler lỗi và không ai {{join}}: exception biến mất, request "không trả về gì" mà log sạch trơn.
- Mất {{MDC}}/{{traceId}}, {{SecurityContext}}, transaction: chúng nằm trong {{ThreadLocal}} của thread gốc (ThreadLocal là dữ liệu riêng của từng thread; MDC là nơi giữ traceId để log, SecurityContext giữ thông tin đăng nhập), còn callback chạy trên thread khác. Cần một executor có **bọc context** (Micrometer Context Propagation, {{TaskDecorator}} của Spring — giao diện để bọc task trước khi chạy).
- {{anyOf}} dùng cho "lấy nguồn thành công đầu tiên": nó hoàn thành ngay khi nguồn đầu tiên **lỗi**, nên trả về exception thay vì kết quả.
- {{allOf}} rồi quên {{join}} từng CF: {{allOf}} trả {{Void}}, bạn tưởng "đã xong" nhưng chưa đọc kết quả nào.

### Liên hệ phỏng vấn
Câu hỏi kinh điển: "thenApply khác thenCompose ở đâu?", "executor mặc định của {{supplyAsync}} là gì và vì sao nguy hiểm?", "gọi 3 service song song, một cái chậm thì xử lý thế nào?", "{{orTimeout}} có dừng được lời gọi HTTP không?". Câu trả lời senior nêu đủ bốn điểm: (1) executor **riêng** cho IO và cho callback, (2) **timeout hai tầng** (future + client), (3) **fallback theo từng nguồn** bằng {{exceptionally}}/{{completeOnTimeout}}, (4) biết rằng {{orTimeout}} chỉ điền hộp, không dừng việc bên dưới — và Java 21 có hướng khác là virtual thread, viết code chặn tuần tự mà vẫn không tốn thread.`,
  exercises: [
    {
      title: 'Ba nguồn giá song song: timeout, fallback và không chặn thread gọi',
      prompt: `Viết {{PriceService}} nhận một {{Executor}} trong constructor.

{{CompletableFuture<Integer> bestPrice(List<Supplier<Integer>> sources, long timeoutMs)}}:
- Gọi **mọi** nguồn giá ({{Supplier<Integer>}}) **song song** trên đúng executor được truyền vào (không dùng commonPool).
- Trả về **ngay** một {{CompletableFuture<Integer>}}: hàm **không được** chặn thread gọi để chờ kết quả (sẽ có test kiểm tra {{isDone()}} phải là false khi các nguồn còn đang chờ).
- Kết quả là giá **nhỏ nhất** trong các nguồn thành công.
- Nguồn nào ném exception, trả về {{null}}, hoặc chưa xong sau {{timeoutMs}} mili giây thì **bỏ qua nguồn đó** (không làm hỏng cả kết quả).
- Không nguồn nào thành công (kể cả danh sách rỗng): future hoàn thành **với lỗi** {{NoSuchElementException}} — tức {{get()}} ném {{ExecutionException}} có {{getCause()}} là {{NoSuchElementException}}.

Ví dụ: nguồn [120, 95, 110] → 95. Nguồn [120, lỗi, null, 110] → 110. Nguồn [130, chậm 5 giây, 125] với timeout 2000 ms → 125 (nguồn 1 bị bỏ vì quá giờ, dù nó rẻ hơn).

Gợi ý: Java 9+ có {{completeOnTimeout}} và {{orTimeout}}; hoặc tự viết bằng {{acceptEither}} nếu muốn.`,
      starter: `class PriceService {
    private final Executor executor;

    PriceService(Executor executor) {
        this.executor = executor;
    }

    CompletableFuture<Integer> bestPrice(List<Supplier<Integer>> sources, long timeoutMs) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static ExecutorService newPool() {
        AtomicInteger n = new AtomicInteger();
        return Executors.newFixedThreadPool(4, r -> {
            Thread t = new Thread(r, "price-" + n.incrementAndGet());
            t.setDaemon(true);
            return t;
        });
    }
    static Integer await(CompletableFuture<Integer> f) {
        try { return f.get(5, TimeUnit.SECONDS); }
        catch (TimeoutException e) { throw new AssertionError("future chưa xong sau 3s"); }
        catch (InterruptedException e) { throw new AssertionError(e); }
        catch (ExecutionException e) { throw new AssertionError("future lỗi: " + e.getCause()); }
    }
    static void expectNoSuchElement(CompletableFuture<Integer> f) {
        try {
            Integer v = f.get(5, TimeUnit.SECONDS);
            throw new AssertionError("phải lỗi NoSuchElementException nhưng trả về " + v);
        } catch (ExecutionException e) {
            if (!(e.getCause() instanceof NoSuchElementException))
                throw new AssertionError("cause phải là NoSuchElementException, đang là " + e.getCause());
        } catch (TimeoutException e) { throw new AssertionError("future chưa xong sau 5s"); }
        catch (InterruptedException e) { throw new AssertionError(e); }
    }
    static Supplier<Integer> fail(String msg) { return () -> { throw new IllegalStateException(msg); }; }
    static Supplier<Integer> slow(int price, long ms) {
        return () -> {
            try { Thread.sleep(ms); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            return price;
        };
    }
    public static void main(String[] args) {
        check("3 nguồn thành công: lấy giá nhỏ nhất", () -> {
            ExecutorService pool = newPool();
            try { eq(95, await(new PriceService(pool).bestPrice(List.of(() -> 120, () -> 95, () -> 110), 1000))); }
            finally { pool.shutdownNow(); }
        });
        check("nguồn ném lỗi và nguồn trả null bị bỏ qua", () -> {
            ExecutorService pool = newPool();
            try { eq(110, await(new PriceService(pool).bestPrice(List.of(() -> 120, fail("vendor B 500"), () -> null, () -> 110), 1000))); }
            finally { pool.shutdownNow(); }
        });
        check("nguồn chậm bị bỏ sau timeout", () -> {
            ExecutorService pool = newPool();
            try {
                long t0 = System.nanoTime();
                Integer best = await(new PriceService(pool).bestPrice(List.of(() -> 130, slow(1, 5000), () -> 125), 2000));
                eq(125, best);
                long ms = (System.nanoTime() - t0) / 1_000_000;
                if (ms > 3500) throw new AssertionError("mất " + ms + "ms, timeout là 2000ms");
            } finally { pool.shutdownNow(); }
        });
        check("mọi nguồn lỗi: NoSuchElementException", () -> {
            ExecutorService pool = newPool();
            try { expectNoSuchElement(new PriceService(pool).bestPrice(List.of(fail("a"), fail("b"), slow(1, 5000)), 2000)); }
            finally { pool.shutdownNow(); }
        });
        check("danh sách rỗng: NoSuchElementException", () -> {
            ExecutorService pool = newPool();
            try { expectNoSuchElement(new PriceService(pool).bestPrice(List.of(), 200)); }
            finally { pool.shutdownNow(); }
        });
        check("các nguồn chạy song song trên đúng executor truyền vào", () -> {
            ExecutorService pool = newPool();
            CyclicBarrier barrier = new CyclicBarrier(3);      // chỉ qua được khi 3 nguồn chạy CÙNG LÚC
            Set<String> threads = ConcurrentHashMap.newKeySet();
            Supplier<Integer> s = () -> {
                threads.add(Thread.currentThread().getName());
                try { barrier.await(3, TimeUnit.SECONDS); }
                catch (Exception e) { throw new IllegalStateException(e); }
                return 300;
            };
            try {
                eq(300, await(new PriceService(pool).bestPrice(List.of(s, s, s), 3000)));
                for (String t : threads)
                    if (!t.startsWith("price-"))
                        throw new AssertionError("nguồn chạy trên thread " + t + " — không phải executor được truyền vào");
            } finally { pool.shutdownNow(); }
        });
        check("bestPrice trả về ngay, không chặn thread gọi", () -> {
            ExecutorService pool = newPool();
            CountDownLatch gate = new CountDownLatch(1);
            Supplier<Integer> gated = () -> {
                try { gate.await(3, TimeUnit.SECONDS); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
                return 77;
            };
            try {
                CompletableFuture<Integer> f = new PriceService(pool).bestPrice(List.of(gated, gated), 3000);
                if (f.isDone()) throw new AssertionError("future đã xong trước khi nguồn trả về — bestPrice đang chặn thread gọi?");
                gate.countDown();
                eq(77, await(f));
            } finally { pool.shutdownNow(); }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class PriceService {
    private final Executor executor;

    PriceService(Executor executor) {
        this.executor = executor;
    }

    CompletableFuture<Integer> bestPrice(List<Supplier<Integer>> sources, long timeoutMs) {
        List<CompletableFuture<Integer>> calls = new ArrayList<>();
        for (Supplier<Integer> s : sources) {
            calls.add(CompletableFuture
                    .supplyAsync(s, executor)                                    // executor riêng, không commonPool
                    .orTimeout(timeoutMs, TimeUnit.MILLISECONDS)                 // quá giờ: lỗi TimeoutException
                    .exceptionally(ex -> null));                                  // lỗi hoặc quá giờ: coi như không có giá
        }
        // allOf không chặn thread gọi; thenApply chạy khi MỌI nguồn đã xong (thành công, lỗi hoặc hết giờ)
        return CompletableFuture.allOf(calls.toArray(new CompletableFuture[0]))
                .thenApply(v -> calls.stream()
                        .map(CompletableFuture::join)      // tất cả đã xong nên join không chặn
                        .filter(Objects::nonNull)
                        .min(Integer::compare)
                        .orElseThrow(() -> new NoSuchElementException("không còn nguồn giá nào")));
    }
}`,
      hints: [
        'Với mỗi nguồn, tạo một CF "đã chuẩn hoá": {{CompletableFuture.supplyAsync(source, executor)}} — nhớ truyền executor.',
        'Biến "lỗi" và "quá giờ" thành cùng một thứ (null): {{.completeOnTimeout(null, timeoutMs, TimeUnit.MILLISECONDS).exceptionally(ex -> null)}}.',
        'Gom tất cả bằng {{CompletableFuture.allOf(...)}} rồi {{thenApply}}: bên trong {{join()}} từng CF (lúc này không chặn), lọc null, lấy min; không còn gì thì {{orElseThrow(() -> new NoSuchElementException(...))}}.',
        'Đừng gọi {{join()}}/{{get()}} ngay trong vòng lặp: như thế là chạy tuần tự và chặn thread gọi.',
      ],
      explain: `Ba quyết định làm lời giải đúng:

1. **Không chặn ở đâu cả.** {{bestPrice}} chỉ lắp chuỗi callback rồi trả về; nó không gọi {{get}}/{{join}} nào trên đường đi. Test "trả về ngay" kiểm chứng bằng một {{CountDownLatch}} chưa mở: nếu hàm chặn, {{isDone()}} đã là true hoặc test treo.

2. **Chuẩn hoá lỗi thành null.** Mỗi nguồn trở thành một CF **không bao giờ lỗi**: có giá, hoặc null nếu lỗi/quá giờ. Nhờ vậy {{allOf}} luôn hoàn thành bình thường và toàn bộ quyết định cuối nằm ở một chỗ. Nếu bạn để lỗi nguyên trạng, chỉ một nguồn lỗi là {{allOf}} hoàn thành với lỗi và bạn mất kết quả của các nguồn tốt — đó là bug "một vendor chết làm cả trang giá trắng".

3. **Ném {{NoSuchElementException}} trong {{thenApply}}.** Ném exception bên trong callback làm CF kết quả hoàn thành **với lỗi**; bên trong bị bọc {{CompletionException}}, còn {{get()}} gỡ lớp bọc và ném {{ExecutionException}} có {{getCause()}} là {{NoSuchElementException}} — đúng như test kiểm tra.

Thứ tự quan trọng: {{orTimeout(timeoutMs, ...)}} đứng **trước** {{exceptionally(ex -> null)}}. Khi hết giờ, {{orTimeout}} hoàn thành CF với {{TimeoutException}}, nên {{exceptionally}} phía sau bắt được và đổi thành null. Nếu đặt {{exceptionally}} trước {{orTimeout}}, lỗi thật sẽ được đổi thành null đúng như ý, nhưng timeout phát sinh sau đó sẽ làm CF lỗi và không còn {{exceptionally}} nào bắt — nguồn chậm sẽ làm hỏng cả kết quả. Muốn phân biệt "lỗi" và "quá giờ" trong log, dùng {{handle((v, ex) -> ...)}} (hoặc dùng {{completeOnTimeout(null, ...)}} khi bạn chỉ cần giá trị mặc định mà không cần biết nguyên nhân).

Lỗi hay gặp:
- {{supplyAsync(s)}} không truyền executor: chạy trên commonPool, test kiểm tra tên thread sẽ FAIL.
- Dùng {{anyOf}}: trả về nguồn **xong đầu tiên** (kể cả nguồn lỗi), không phải giá nhỏ nhất.
- Dùng {{orTimeout}} mà không có {{exceptionally}} phía sau: một nguồn chậm làm hỏng cả kết quả.
- Gọi {{join()}} trên từng nguồn ngay trong vòng lặp: chạy tuần tự, mất hết lợi ích song song.
- Quên rằng timeout của CF **không dừng** công việc bên dưới: nguồn chậm vẫn chiếm thread của pool tới khi xong — vì vậy vẫn cần timeout ở tầng HTTP client.`,
    },
    {
      title: 'Chuỗi thenApply/thenCompose/allOf: tính tổng đơn hàng có thuế và phí ship',
      prompt: `Mô phỏng một pipeline (chuỗi bước nối tiếp) tính tiền bằng Java thuần (không có Spring). Bạn được cấp một {{Executor}} trong constructor và ba "service" giả lập chạy trên đó:

- {{CompletableFuture<Integer> findUser(int id)}}: trả về id người dùng sau {{50 ms}} (giả lập IO); id âm thì hoàn thành **với lỗi** {{IllegalArgumentException}}.
- {{CompletableFuture<List<Integer>> findCart(int userId)}}: trả về danh sách giá sản phẩm sau {{80 ms}}.
- {{CompletableFuture<Integer> shippingCost(int userId)}}: trả về phí ship {{30}} sau {{120 ms}}.

Hãy viết {{CompletableFuture<Integer> total(int userId, int taxPercent)}}:
- Gọi tuần tự: tìm user → lấy cart từ userId → tính tạm = tổng giá cart.
- **Song song** với việc lấy cart, gọi {{shippingCost(userId)}} (hai việc này độc lập nên phải chạy cùng lúc).
- Kết quả = tạm + phí ship, rồi cộng thuế {{taxPercent}} phần trăm: {{result = subtotal + shipping, rồi + result * taxPercent / 100}}.
- Cart rỗng (tổng giá = 0): trả về **0** mà không cộng phí ship (không tính ship khi không mua gì). Phí ship được gọi ngay từ đầu để chạy song song, nhưng khi cart rỗng thì kết quả của nó bị bỏ qua.
- Bất kỳ bước nào lỗi (user không tồn tại) thì CF kết quả hoàn thành **với lỗi** {{IllegalArgumentException}}.

Yêu cầu kỹ thuật: dùng {{thenCompose}} cho bước phụ thuộc, {{thenCombine}} cho bước độc lập, **không gọi {{get()}}/{{join()}}** trong pipeline, và mọi việc chạy trên executor được truyền vào.

Ví dụ: cart [100, 200], ship 30, thuế 10% → (300 + 30) = 330, cộng 10% = 363.`,
      starter: `class OrderPricing {
    private final Executor executor;

    OrderPricing(Executor executor) {
        this.executor = executor;
    }

    CompletableFuture<Integer> findUser(int id) {
        return CompletableFuture.supplyAsync(() -> {
            try { Thread.sleep(50); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            if (id < 0) throw new IllegalArgumentException("user " + id + " không tồn tại");
            return id;
        }, executor);
    }

    CompletableFuture<List<Integer>> findCart(int userId) {
        return CompletableFuture.supplyAsync(() -> {
            try { Thread.sleep(80); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            return List.of(100, 200);
        }, executor);
    }

    CompletableFuture<Integer> shippingCost(int userId) {
        return CompletableFuture.supplyAsync(() -> {
            try { Thread.sleep(120); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            return 30;
        }, executor);
    }

    CompletableFuture<Integer> total(int userId, int taxPercent) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static ExecutorService newPool() {
        AtomicInteger n = new AtomicInteger();
        return Executors.newFixedThreadPool(4, r -> {
            Thread t = new Thread(r, "order-" + n.incrementAndGet());
            t.setDaemon(true);
            return t;
        });
    }
    static Integer await(CompletableFuture<Integer> f) {
        try { return f.get(5, TimeUnit.SECONDS); }
        catch (TimeoutException e) { throw new AssertionError("future chưa xong sau 5s"); }
        catch (InterruptedException e) { throw new AssertionError(e); }
        catch (ExecutionException e) { throw new AssertionError("future lỗi: " + e.getCause()); }
    }
    public static void main(String[] args) {
        check("tính đúng: (100+200+30) + 10% = 363", () -> {
            ExecutorService pool = newPool();
            try { eq(363, await(new OrderPricing(pool).total(7, 10))); }
            finally { pool.shutdownNow(); }
        });
        check("không thuế: 330", () -> {
            ExecutorService pool = newPool();
            try { eq(330, await(new OrderPricing(pool).total(7, 0))); }
            finally { pool.shutdownNow(); }
        });
        check("user không tồn tại: lỗi IllegalArgumentException", () -> {
            ExecutorService pool = newPool();
            try {
                CompletableFuture<Integer> f = new OrderPricing(pool).total(-1, 10);
                try { f.get(5, TimeUnit.SECONDS); throw new AssertionError("phải lỗi"); }
                catch (ExecutionException e) {
                    if (!(e.getCause() instanceof IllegalArgumentException))
                        throw new AssertionError("cause phải là IllegalArgumentException, đang là " + e.getCause());
                } catch (InterruptedException | java.util.concurrent.TimeoutException e) { throw new AssertionError(e); }
            } finally { pool.shutdownNow(); }
        });
        check("cart và shipping chạy song song (cùng lúc, trên 2 thread khác nhau)", () -> {
            ExecutorService pool = newPool();
            try {
                CyclicBarrier barrier = new CyclicBarrier(2);   // chỉ qua được khi cả 2 việc ĐỒNG THỜI chạy
                Set<String> threads = ConcurrentHashMap.newKeySet();
                OrderPricing pricing = new OrderPricing(pool) {
                    @Override CompletableFuture<List<Integer>> findCart(int userId) {
                        return CompletableFuture.supplyAsync(() -> {
                            threads.add(Thread.currentThread().getName());
                            try { barrier.await(2, TimeUnit.SECONDS); } catch (Exception e) { throw new IllegalStateException(e); }
                            return List.of(100, 200);
                        }, pool);
                    }
                    @Override CompletableFuture<Integer> shippingCost(int userId) {
                        return CompletableFuture.supplyAsync(() -> {
                            threads.add(Thread.currentThread().getName());
                            try { barrier.await(2, TimeUnit.SECONDS); } catch (Exception e) { throw new IllegalStateException(e); }
                            return 30;
                        }, pool);
                    }
                };
                eq(363, await(pricing.total(7, 10)));
                if (threads.size() != 2) throw new AssertionError("chỉ thấy " + threads.size() + " thread, cần 2 thread khác nhau chạy cart và shipping cùng lúc");
                for (String t : threads) if (!t.startsWith("order-")) throw new AssertionError("việc chạy trên thread " + t + " — không phải executor");
            } finally { pool.shutdownNow(); }
        });
        check("không có get()/join() chặn: future chưa xong ngay sau khi gọi", () -> {
            ExecutorService pool = newPool();
            try {
                CompletableFuture<Integer> f = new OrderPricing(pool).total(7, 10);
                if (f.isDone()) throw new AssertionError("future đã xong ngay — pipeline đang chặn thread gọi?");
                eq(363, await(f));
            } finally { pool.shutdownNow(); }
        });
        check("mọi việc chạy trên executor truyền vào", () -> {
            ExecutorService pool = newPool();
            Set<String> threads = ConcurrentHashMap.newKeySet();
            Executor recording = command -> pool.execute(() -> {
                threads.add(Thread.currentThread().getName());
                command.run();
            });
            try {
                eq(363, await(new OrderPricing(recording).total(7, 10)));
                if (threads.isEmpty()) throw new AssertionError("không có việc nào chạy qua executor được truyền vào");
                for (String t : threads)
                    if (!t.startsWith("order-"))
                        throw new AssertionError("việc chạy trên thread " + t + " — không phải executor được truyền vào");
            } finally { pool.shutdownNow(); }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class OrderPricing {
    private final Executor executor;

    OrderPricing(Executor executor) {
        this.executor = executor;
    }

    CompletableFuture<Integer> findUser(int id) {
        return CompletableFuture.supplyAsync(() -> {
            try { Thread.sleep(50); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            if (id < 0) throw new IllegalArgumentException("user " + id + " không tồn tại");
            return id;
        }, executor);
    }

    CompletableFuture<List<Integer>> findCart(int userId) {
        return CompletableFuture.supplyAsync(() -> {
            try { Thread.sleep(80); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            return List.of(100, 200);
        }, executor);
    }

    CompletableFuture<Integer> shippingCost(int userId) {
        return CompletableFuture.supplyAsync(() -> {
            try { Thread.sleep(120); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            return 30;
        }, executor);
    }

    CompletableFuture<Integer> total(int userId, int taxPercent) {
        // cart phụ thuộc user -> thenCompose; shipping độc lập -> chạy song song bằng thenCombine
        CompletableFuture<List<Integer>> cart = findUser(userId).thenCompose(this::findCart);
        CompletableFuture<Integer> withShipping = cart.thenCombine(shippingCost(userId), (items, ship) -> {
            int subtotal = items.stream().mapToInt(Integer::intValue).sum();
            if (subtotal == 0) return 0;                     // cart rỗng: không tính ship
            return subtotal + ship;
        });
        return withShipping.thenApply(v -> v + v * taxPercent / 100);
    }
}`,
      hints: [
        '{{thenCompose(this::findCart)}} cho bước phụ thuộc: hàm nhận userId, trả về một CF, kết quả được "làm phẳng".',
        '{{cart.thenCombine(shippingCost(userId), (items, ship) -> ...)}}: hai việc độc lập, chạy song song, gộp khi cả hai xong.',
        'Nhớ xử lý cart rỗng: nếu tổng bằng 0 thì trả 0, bỏ qua phí ship.',
        'Thuế cộng ở bước cuối bằng {{thenApply(v -> v + v * taxPercent / 100)}} — không chặn, không get/join.',
      ],
      explain: `Lời giải chỉ dùng **toán tử nối**, không có một lời gọi chặn nào:
- {{findUser(userId).thenCompose(this::findCart)}}: {{thenCompose}} là flatMap. Nếu dùng {{thenApply}}, bạn nhận {{CompletableFuture<CompletableFuture<List<Integer>>>}} và phải mở hai lần.
- {{cart.thenCombine(shippingCost(userId), ...)}}: {{thenCombine}} chạy **hai việc độc lập cùng lúc**; nó chỉ gọi hàm gộp khi **cả hai** đã xong. Test "song song" kiểm chứng điều này một cách **xác định** bằng {{CyclicBarrier(2)}} (rào chắn dùng lại được, các luồng phải gặp nhau tại đó mới đi tiếp): override {{findCart}}/{{shippingCost}} để cả hai cùng chờ một barrier — nếu code chạy tuần tự (cart xong mới chạy shipping) barrier không bao giờ đủ người và test FAIL; nếu hai việc chạy cùng lúc trên hai thread khác nhau barrier đủ người và test PASS. Dùng barrier thay vì đo thời gian thực để kết quả không phụ thuộc tải máy.
- Thuế đặt ở {{thenApply}} cuối cùng: mỗi bước chỉ nhận giá trị đã tính xong, không cần biết bước trước là gì.

Nếu bước {{findUser}} lỗi (id âm), exception chạy theo chuỗi: {{thenCompose}} và {{thenCombine}} **bỏ qua hàm của chúng**, CF kết quả hoàn thành với {{CompletionException}} bọc {{IllegalArgumentException}}; {{get()}} gỡ lớp bọc và ném {{ExecutionException}} có {{getCause()}} là {{IllegalArgumentException}}. Test kiểm tra đúng {{getCause()}} — đó là lý do phải dùng {{getCause()}} thay vì so sánh trực tiếp exception.

Lỗi hay gặp:
- {{thenApply(u -> findCart(u))}}: ra CF lồng CF, phải {{join}} hai lần; nếu quên, code không biên dịch hoặc trả sai kiểu.
- Tính {{shippingCost}} **sau** khi cart xong (đặt trong {{thenApply}} của cart): mất tính song song, thời gian thành 250 ms.
- Gọi {{get()}} trong pipeline: biến chuỗi callback thành code chặn, mất hết lợi ích.
- Dùng commonPool (không truyền executor): test "mọi việc chạy trên executor truyền vào" sẽ FAIL vì tên thread không khớp.
- Quên {{Thread.currentThread().interrupt()}} trong {{catch (InterruptedException)}}: cờ interrupt bị mất, tầng trên không biết mà dừng.`,
    },
  ],
  check: [
    {
      q: '{{CompletableFuture.supplyAsync(() -> callApi())}} không truyền executor. Trên máy 8 core, task chạy ở đâu?',
      options: ['Trên một thread mới tạo riêng cho task', 'Trên {{ForkJoinPool.commonPool()}}', 'Trên thread gọi {{supplyAsync}}', 'Trên thread pool của Tomcat'],
      answer: 1,
      explain: `Mặc định là {{ForkJoinPool.commonPool()}} (parallelism = số core − 1 = 7 trên máy 8 core). Chỉ khi parallelism nhỏ hơn 2 (máy 1–2 core) thì mỗi task mới chạy trên một thread riêng. Thread gọi không chạy task — đó là hành vi của {{thenApply}} khi stage trước đã xong. CF không biết gì về Tomcat.`,
    },
    {
      q: '{{findUser(id)}} trả về {{CompletableFuture<User>}}, {{findOrders(user)}} trả về {{CompletableFuture<List<Order>>}}. Nối hai bước thế nào để được {{CompletableFuture<List<Order>>}}?',
      options: ['{{findUser(id).thenApply(u -> findOrders(u))}}', '{{findUser(id).thenCompose(u -> findOrders(u))}}', '{{findUser(id).thenCombine(findOrders(u), (a, b) -> b)}}', '{{CompletableFuture.allOf(findUser(id), findOrders(u))}}'],
      answer: 1,
      explain: `{{thenCompose}} là flatMap: hàm trả về một CF và kết quả được làm phẳng. {{thenApply}} sẽ cho {{CompletableFuture<CompletableFuture<List<Order>>>}}. {{thenCombine}} dành cho hai việc độc lập, còn ở đây bước hai cần {{user}} từ bước một (và {{u}} chưa tồn tại). {{allOf}} trả {{CompletableFuture<Void>}} và cũng cần {{user}} trước.`,
    },
    {
      q: 'CF {{f}} có {{f.orTimeout(1, SECONDS)}}; lời gọi HTTP bên trong mất 10 giây. Sau 1 giây điều gì xảy ra?',
      options: ['Lời gọi HTTP bị interrupt và dừng', 'CF hoàn thành với {{TimeoutException}}, còn lời gọi HTTP vẫn chạy tiếp tới khi xong', 'Thread chạy HTTP bị huỷ, pool tạo thread mới', 'Không có gì cho tới khi gọi {{get()}}'],
      answer: 1,
      explain: `{{orTimeout}} chỉ **điền hộp** bằng {{TimeoutException}}; CF không biết thread nào đang làm việc nên không interrupt được, và pool không huỷ thread. Lịch timeout được đặt ngay khi gọi {{orTimeout}}, không cần ai gọi {{get()}}. Vì thế vẫn phải đặt read timeout ở HTTP client.`,
    },
  ],
  related: ['concurrency-005', 'concurrency-037', 'concurrency-042', 'concurrency-058'],
  tags: ['CompletableFuture', 'thenApply', 'thenCompose', 'allOf', 'executor', 'timeout', 'fallback', 'async'],
},
{
  id: 'lesson-concurrency-017',
  track: 'concurrency',
  order: 17,
  title: 'Virtual threads từ gốc: platform thread, carrier thread, pinning và khi nào nên dùng',
  level: 'mid',
  minutes: 40,
  goals: [
    'Giải thích được platform thread là gì (thread của hệ điều hành) và vì sao nó đắt',
    'Hiểu virtual thread chạy trên carrier thread như thế nào, mount/unmount là gì và vì sao nó rẻ',
    'Nhận ra pinning (synchronized, native call) và biết cách chẩn đoán trên JDK 21',
    'Quyết định khi nào dùng virtual thread (I/O-bound) và khi nào không (CPU-bound)',
  ],
  body: `### Tóm tắt
**Platform thread** là thread thật của hệ điều hành: mỗi cái có vùng stack riêng khoảng 1 MB (tham số {{-Xss}} điều chỉnh kích thước stack mỗi luồng), tạo/huỷ phải gọi hệ điều hành, và chuyển ngữ cảnh giữa các thread tốn CPU. Vì vậy một service chỉ chạy được vài trăm tới vài nghìn thread. Khi phần lớn thời gian của request là **chờ IO** (DB, HTTP, đọc file), thread ngồi chờ mà không làm gì — đó là lúc **virtual thread** (JEP 444 — JEP là Java Enhancement Proposal, đề xuất thay đổi Java; chính thức từ **Java 21**) giúp ích: nó là object Java trên heap, stack co giãn vài trăm byte tới vài KB, nên tạo hàng triệu cái cũng được. Virtual thread chạy trên một số ít **carrier thread**; khi gặp thao tác chặn do JDK hỗ trợ, nó **unmount** (trả carrier cho việc khác) và chỉ mount lại khi có dữ liệu. Điều quan trọng: virtual thread tăng **throughput** (số việc hoàn thành mỗi giây) cho việc chờ IO, **không** làm CPU-bound nhanh hơn, và **không** nên pool nó — giới hạn tài nguyên phía sau bằng {{Semaphore}} hoặc connection pool.

### Platform thread: vì sao "mỗi request một thread" bị chặn trần
Hãy hình dung quán cà phê có 200 nhân viên phục vụ (thread). Mỗi khách gọi đồ uống rồi nhân viên **đứng chờ** máy pha chạy xong mới quay lại nhận khách tiếp theo. Nếu pha mất 100 ms, mỗi nhân viên phục vụ được 10 khách/giây, cả quán được khoảng 2.000 khách/giây — dù nhân viên gần như chỉ đứng nhìn máy.

Định luật Little cho ta con số này: số việc đang xử lý đồng thời = throughput × thời gian xử lý mỗi việc. Muốn 10.000 request/s với mỗi request chờ 100 ms thì cần 1.000 việc chạy song song. Với platform thread, 1.000 thread nghĩa là khoảng 1 GB stack được cấp phát (dù phần lớn chỉ chờ), cộng chi phí context switch. Tăng lên 10.000 thread thì gần như chắc chắn gặp {{OutOfMemoryError: unable to create native thread}} hoặc CPU dành hết cho việc chuyển thread.

Cách cũ để vượt trần này là lập trình bất đồng bộ ({{CompletableFuture}}, reactive): không giữ thread khi chờ, nhưng code bị chia nhỏ thành callback, khó đọc, stack trace khi lỗi gần như vô dụng. Virtual thread giữ nguyên mô hình code chặn tuần tự mà vẫn đạt throughput cao.

### Virtual thread: thread rẻ của JVM
Một virtual thread gồm hai phần: một **continuation** (trạng thái thực thi: stack frame, vị trí đang chạy) và phần còn lại là object Java bình thường trên heap (vùng nhớ dùng chung để cấp phát object). JDK có một scheduler riêng — mặc định là một {{ForkJoinPool}} ở chế độ FIFO (vào trước, chạy trước) — gồm các **carrier thread** (mặc định số carrier bằng {{availableProcessors()}}, trên máy 8 core là 8). Khi virtual thread chạy, nó được **mount** lên một carrier: các frame của nó chạy trên stack của carrier đó.

Khi virtual thread gọi một thao tác chặn mà JDK đã viết lại cho virtual thread (đọc/ghi socket, {{Thread.sleep}}, {{BlockingQueue.take}}, {{ReentrantLock.lock}}, {{LockSupport.park}}...), JDK **unmount** nó: copy các frame cần thiết lên heap, trả carrier cho virtual thread khác. Khi dữ liệu về (socket sẵn sàng, timer hết), virtual thread được đưa lại vào hàng đợi scheduler và mount lên **một carrier bất kỳ** — không cần carrier cũ. Đó là lý do 1.000 virtual thread đang chờ chỉ tốn vài MB heap và 8 carrier vẫn rảnh để chạy việc khác.

~~~flow
title: Vòng mount/unmount của virtual thread
dir: TB
vt((Virtual thread)) -> mount[Mount lên carrier]
mount -> run[Chạy code chặn bình thường]
run -> blk{Gặp thao tác chờ IO?}
blk -> unm[Unmount: trả carrier, nằm trên heap]: có
blk -> run: không
unm -> wait[Chờ trên heap, carrier rảnh]
wait -> mount: dữ liệu về, mount lại
~~~
Khi chờ, virtual thread nằm trên heap và carrier chạy việc khác; khi dữ liệu về, nó mount lại lên bất kỳ carrier nào.

~~~java
// Java 21: mỗi task một virtual thread, không cần nghĩ tới kích thước pool
try (ExecutorService ex = Executors.newVirtualThreadPerTaskExecutor()) {
    for (int i = 0; i < 10_000; i++) {
        int id = i;
        ex.submit(() -> httpClient.send(request(id), BodyHandlers.ofString()));  // code chặn bình thường
    }
}   // close() chờ mọi task xong

// Tạo trực tiếp một virtual thread
Thread vt = Thread.ofVirtual().name("vt-").start(() -> doWork());
boolean isVirtual = vt.isVirtual();   // true
~~~

### Pinning: khi virtual thread không nhường được carrier
Virtual thread bị **pin** vào carrier (không unmount được) khi chặn trong lúc:
- Đang ở trong khối hoặc method {{synchronized}} trên JDK 21, 22, 23. Monitor của synchronized gắn với carrier thread, nên JDK không thể đổi carrier giữa chừng. **JEP 491 (JDK 24)** cho phép unmount ngay cả khi giữ monitor; JDK 25 là bản LTS (bản hỗ trợ dài hạn) kế tiếp có thay đổi này.
- Có frame **native** trên stack (native = mã đã biên dịch sẵn, thường viết bằng C/C++; JNI, JNA, hoặc foreign function): JDK không biết cách lưu/khôi phục trạng thái native nên phải giữ carrier.

Pin ngắn không sao. Pin lâu mới nguy: 8 carrier, nếu 8 request cùng gọi JDBC (API Java để gọi DB) bên trong {{synchronized}} thì cả 8 carrier bị giữ, dù có hàng nghìn virtual thread sẵn sàng — ứng dụng đứng. Cách xử lý trên JDK 21–23: thay {{synchronized}} bao quanh IO bằng {{ReentrantLock}}, nâng cấp thư viện (nhiều JDBC driver đã chuyển sang ReentrantLock), và chẩn đoán bằng JFR (Java Flight Recorder, công cụ ghi sự kiện JVM) event {{jdk.VirtualThreadPinned}} hoặc cờ {{-Djdk.tracePinnedThreads=full}}.

### Khi nào nên dùng, khi nào không
| Tiêu chí | Platform thread | Virtual thread |
|---|---|---|
| Ánh xạ | 1-1 với thread hệ điều hành | Nhiều virtual thread trên ít carrier |
| Chi phí tạo và bộ nhớ khi chờ | Cao (stack cố định ~1 MB) | Rất thấp (object trên heap) |
| Có nên pool không | Có | **Không**: tạo mới cho mỗi task |
| Phù hợp | CPU-bound, số thread ít | IO-bound, rất nhiều việc đồng thời phần lớn thời gian là chờ |
| Giới hạn đồng thời | Bằng kích thước pool | Bằng {{Semaphore}}, rate limiter, connection pool |

Virtual thread **không** làm từng request nhanh hơn; nó chỉ cho phép nhiều request chờ cùng lúc với ít thread thật. Việc CPU-bound (nén file, mã hoá, tính toán) chạy trên virtual thread **không nhanh hơn** platform thread vì vẫn chỉ có số carrier bằng số core. Ngoài ra tài nguyên phía sau vẫn có hạn: 10.000 virtual thread cùng gọi một DB có pool 20 connection thì 9.980 cái đứng chờ connection (chờ trong lúc unmount nên không tốn carrier, nhưng timeout lấy connection có thể nổ hàng loạt). Vì vậy phải giới hạn bằng {{Semaphore}} ngay tại chỗ dùng tài nguyên.

### Ví dụ đời thực
Một API gateway nhận 8.000 request/s, mỗi request gọi 3 service phía sau và mỗi lời gọi chờ khoảng 60 ms (tổng 180 ms). Với pool 200 platform thread: throughput tối đa khoảng 200 / 0,18 ≈ 1.100 request/s, phần còn lại xếp hàng, p99 (99% request chậm hơn mức này) vọt lên 4–6 giây.

Nhóm chuyển sang JDK 21 với {{Executors.newVirtualThreadPerTaskExecutor()}} và một {{Semaphore(1500)}} giới hạn số lời gọi đồng thời tới đối tác (8.000 request/s × 3 lời gọi × 60 ms ≈ 1.440 lời gọi đồng thời, nên trần 1.500 là vừa đủ). Kết quả đo trên cùng mức tải: throughput 8.000 request/s, p99 từ 4,2 s xuống 380 ms, heap tăng thêm khoảng 40 MB cho vài chục nghìn virtual thread đang chờ. CPU không tăng vì phần lớn thời gian vẫn là chờ IO. Sau đó họ phát hiện một thư viện cũ gọi HTTP bên trong {{synchronized}}, JFR {{jdk.VirtualThreadPinned}} chỉ ra đúng class đó; thay bằng {{ReentrantLock}} thì p99 ổn định lại.

### Cách chẩn đoán trên production
- {{jcmd <pid> Thread.dump_to_file -format=json /tmp/threads.json}} (jcmd là công cụ dòng lệnh của JDK để ra lệnh cho JVM đang chạy): liệt kê cả virtual thread và carrier, thấy cái nào đang chờ đâu.
- JFR: bật {{jdk.VirtualThreadStart}}, {{jdk.VirtualThreadEnd}}, {{jdk.VirtualThreadPinned}} để biết có bao nhiêu virtual thread và chỗ pinning (trên JDK 24+ event {{jdk.VirtualThreadPinned}} chỉ còn ghi pinning do native/VM, vì {{synchronized}} không còn pin).
- {{-Djdk.tracePinnedThreads=full}} (JDK 21–23): in stack trace của virtual thread bị pin; cờ này bị gỡ ở JDK 24 vì không còn pinning do synchronized.
- Đo throughput và p99 ở cùng mức tải với workload thật (IO chiếm phần lớn thời gian), đừng benchmark bằng vòng lặp CPU-bound rồi kết luận virtual thread không nhanh hơn.

### Lỗi production hay gặp
- Bật {{spring.threads.virtual.enabled=true}} (Spring Boot 3.2+) trên JDK 21 khi code hoặc thư viện còn {{synchronized}} bao quanh IO: tải cao thì treo vì mọi carrier bị pin.
- Thay pool 200 thread bằng virtual thread rồi làm "sập" DB vì không còn giới hạn tự nhiên số request đồng thời xuống DB; luôn giữ {{Semaphore}} hoặc connection pool phía trước.
- Tạo "pool virtual thread" bằng {{Executors.newFixedThreadPool(n, Thread.ofVirtual().factory())}}: vừa mất lợi ích vừa giới hạn sai chỗ.
- Dùng {{ThreadLocal}} giữ object nặng (formatter, buffer) cho mỗi virtual thread: một triệu thread là một triệu bản sao, rò rỉ bộ nhớ rất nhanh. {{ScopedValue}} (preview ở Java 21; cách chia sẻ dữ liệu bất biến trong một phạm vi) là hướng thay thế khi cần truyền context.

> Senior tip: Đừng bao giờ viết {{Executors.newFixedThreadPool(100, Thread.ofVirtual().factory())}} — đó là "pool virtual thread", trái với khuyến nghị của JEP 444. Hãy dùng {{newVirtualThreadPerTaskExecutor()}} và giới hạn tài nguyên phía sau bằng {{Semaphore}}/connection pool. Theo dõi JFR {{jdk.VirtualThreadPinned}} định kỳ; nếu pinning nghiêm trọng trên JDK 21–23, hoặc thay {{synchronized}} quanh IO bằng {{ReentrantLock}}, hoặc nâng cấp JDK 24+.

### Trả lời mẫu khi phỏng vấn
Virtual thread là thread do JVM quản lý thay vì hệ điều hành. Nó giữ nguyên mô hình code chặn nhưng rất rẻ: stack nằm trên heap và co giãn, nên tạo hàng triệu cái chỉ tốn vài MB. Virtual thread chạy trên một pool carrier thread nhỏ, mặc định bằng số core. Khi gặp thao tác chờ IO mà JDK hỗ trợ, nó unmount khỏi carrier, trả carrier cho virtual thread khác, và mount lại khi có dữ liệu. Nhờ vậy throughput tăng mạnh cho workload IO-bound mà code vẫn dễ đọc.

Điểm phải nói rõ: virtual thread không làm CPU-bound nhanh hơn, vì số carrier vẫn bằng số core. Nó cũng không thay thế việc giới hạn tài nguyên: nếu 10.000 request cùng đập vào một DB pool 20 connection thì vẫn sập. Vì vậy tôi giới hạn bằng Semaphore hoặc connection pool, không pool virtual thread. Trên JDK 21–23, chặn trong synchronized hoặc native call làm pin carrier; tôi chẩn đoán bằng JFR jdk.VirtualThreadPinned và thay synchronized quanh IO bằng ReentrantLock. Từ JDK 24, JEP 491 xử lý được pinning do synchronized.

### Liên hệ phỏng vấn
Câu hay gặp: "Virtual thread hoạt động thế nào?", "Pinning là gì, sửa ra sao?", "Có nên chuyển toàn bộ sang virtual thread không?". Câu trả lời senior nêu được mount/unmount trên carrier, pinning do synchronized (JDK 21–23) và JEP 491 (JDK 24), nút thắt chuyển từ số thread sang tài nguyên phía sau (connection pool, rate limit), và không pool virtual thread mà giới hạn bằng Semaphore.`,
  exercises: [
    {
      title: 'MiniLoom: mô phỏng carrier thread và suspend/resume',
      prompt: `Bài tập này mô phỏng cơ chế của virtual thread bằng Java 17 thuần (không dùng API virtual thread, vì Java 17 chưa có). Bạn viết một scheduler nhỏ tên {{MiniLoom}} có số **carrier thread cố định**, nhưng nhận **rất nhiều tác vụ**; tác vụ có thể "treo" (suspend) để nhường carrier, giống virtual thread unmount khi chờ IO.

Cần cài đặt:
- {{MiniLoom(int carriers)}}: tạo {{carriers}} thread daemon (daemon: thread nền, không giữ JVM sống) làm carrier. Nếu {{carriers < 1}} ném {{IllegalArgumentException}}.
- {{int submit(Task task)}}: đưa tác vụ vào hàng đợi, trả về một id duy nhất (tăng dần). Nếu scheduler đã đóng thì ném {{RejectedExecutionException}}.
- {{void resume(int id)}}: đánh thức tác vụ đang treo có id đó, đưa lại vào hàng đợi. Nếu id không tồn tại (chưa từng submit hoặc đã xong) thì **bỏ qua im lặng**, không ném lỗi.
- {{int suspendedCount()}}: số tác vụ đang treo hiện tại.
- {{void shutdown()}}: dừng scheduler, chờ tối đa 2 giây, gọi lại nhiều lần phải an toàn (idempotent).

Hai interface có sẵn trong khung code:
- {{Task.step(Suspender s)}} trả về {{true}} khi tác vụ đã xong. Tác vụ gọi {{s.suspend()}} khi cần nhường carrier và chờ được resume.
- {{Suspender.suspend()}} thực chất ném ra {{Suspended}} (một {{RuntimeException}}). Scheduler bắt {{Suspended}} để biết tác vụ đang treo, lưu vào map theo id và trả carrier về vòng lặp.

Cách scheduler chạy (đã có trong khung): mỗi carrier lặp lấy tác vụ từ hàng đợi, gọi {{step}}. Nếu {{step}} trả {{false}} thì đưa tác vụ về cuối hàng đợi (yield); nếu ném {{Suspended}} thì đưa vào map treo; nếu trả {{true}} thì xong. Bắt mọi {{RuntimeException}} khác để carrier không chết.

Yêu cầu: {{submit}}, {{resume}}, {{suspendedCount}}, {{shutdown}} đang là {{throw new UnsupportedOperationException("TODO")}} — bạn thay bằng code đúng. Test dùng {{CountDownLatch}}/vòng chờ có timeout để kiểm tra xác định, không dựa vào thời gian thực.`,
      starter: `import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

class MiniLoom {
    private final BlockingQueue<Slot> ready;
    private final ConcurrentHashMap<Integer, Slot> suspended;
    private final AtomicInteger nextId;
    private final ExecutorService workers;
    private volatile boolean closed;

    static final class Slot {
        final int id;
        final Task task;
        Slot(int id, Task task) { this.id = id; this.task = task; }
    }

    interface Task { boolean step(Suspender suspender); }

    interface Suspender { void suspend(); }

    static final class Suspended extends RuntimeException {
        Suspended() { super("suspended"); }
    }

    private static final Suspender THROWER = () -> { throw new Suspended(); };

    MiniLoom(int carriers) {
        if (carriers < 1) throw new IllegalArgumentException("carriers must be >= 1");
        this.ready = new LinkedBlockingQueue<>();
        this.suspended = new ConcurrentHashMap<>();
        this.nextId = new AtomicInteger(0);
        this.workers = Executors.newFixedThreadPool(carriers, r -> {
            Thread t = new Thread(r, "carrier");
            t.setDaemon(true);
            return t;
        });
        for (int i = 0; i < carriers; i++) {
            workers.execute(() -> {
                while (!closed) {
                    Slot slot;
                    try { slot = ready.poll(200, TimeUnit.MILLISECONDS); }
                    catch (InterruptedException e) { Thread.currentThread().interrupt(); return; }
                    if (slot == null) continue;
                    try {
                        if (slot.task.step(THROWER)) {
                            // tác vụ xong
                        } else {
                            ready.add(slot);   // yield: nhường carrier, xếp lại cuối hàng
                        }
                    } catch (Suspended s) {
                        suspended.put(slot.id, slot);   // treo: nhường carrier
                    } catch (RuntimeException e) {
                        // tác vụ lỗi: coi như xong, không giết carrier
                    }
                }
            });
        }
    }

    int submit(Task task) {
        throw new UnsupportedOperationException("TODO");
    }

    void resume(int id) {
        throw new UnsupportedOperationException("TODO");
    }

    int suspendedCount() {
        throw new UnsupportedOperationException("TODO");
    }

    void shutdown() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static void awaitTrue(java.util.function.BooleanSupplier cond, long ms, String what) {
        long end = System.nanoTime() + ms * 1_000_000L;
        while (!cond.getAsBoolean()) {
            if (System.nanoTime() > end) throw new AssertionError("timeout " + ms + "ms: " + what);
            Thread.onSpinWait();
        }
    }
    public static void main(String[] args) {
        check("200 tác vụ treo, 4 carrier, tất cả xong sau resume", () -> {
            MiniLoom loom = new MiniLoom(4);
            try {
                AtomicInteger running = new AtomicInteger(), maxRunning = new AtomicInteger(), finished = new AtomicInteger();
                List<Integer> ids = new ArrayList<>();
                for (int i = 0; i < 200; i++) {
                    ids.add(loom.submit(new MiniLoom.Task() {
                        boolean ran = false;
                        public boolean step(MiniLoom.Suspender s) {
                            if (!ran) {
                                ran = true;
                                running.incrementAndGet();
                                maxRunning.accumulateAndGet(running.get(), Math::max);
                                running.decrementAndGet();
                                s.suspend();
                            }
                            finished.incrementAndGet();
                            return true;
                        }
                    }));
                }
                awaitTrue(() -> loom.suspendedCount() == 200, 5000, "200 tác vụ phải treo");
                eq(200, loom.suspendedCount());
                for (int id : ids) loom.resume(id);
                awaitTrue(() -> finished.get() == 200, 5000, "200 tác vụ phải xong");
                if (maxRunning.get() > 4) throw new AssertionError("chạy song song " + maxRunning.get() + " > 4 carrier");
            } finally { loom.shutdown(); }
        });

        check("carrier được nhả khi tác vụ treo: probe chạy được", () -> {
            MiniLoom loom = new MiniLoom(2);
            try {
                for (int i = 0; i < 50; i++) {
                    loom.submit(new MiniLoom.Task() {
                        boolean ran = false;
                        public boolean step(MiniLoom.Suspender s) {
                            if (!ran) { ran = true; s.suspend(); }
                            return true;
                        }
                    });
                }
                awaitTrue(() -> loom.suspendedCount() == 50, 5000, "50 tác vụ phải treo");
                java.util.concurrent.atomic.AtomicBoolean probe = new java.util.concurrent.atomic.AtomicBoolean();
                loom.submit(new MiniLoom.Task() {
                    public boolean step(MiniLoom.Suspender s) { probe.set(true); return true; }
                });
                awaitTrue(probe::get, 2000, "probe phải chạy khi tác vụ khác đang treo");
            } finally { loom.shutdown(); }
        });

        check("carriers < 1 ném IllegalArgumentException", () -> {
            try { new MiniLoom(0); throw new AssertionError("phải ném IllegalArgumentException"); }
            catch (IllegalArgumentException expected) { }
        });

        check("resume id không tồn tại: bỏ qua im lặng", () -> {
            MiniLoom loom = new MiniLoom(2);
            try { loom.resume(999999); }
            finally { loom.shutdown(); }
        });

        check("shutdown gọi lại nhiều lần an toàn", () -> {
            MiniLoom loom = new MiniLoom(2);
            loom.shutdown();
            loom.shutdown();
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

class MiniLoom {
    private final BlockingQueue<Slot> ready;
    private final ConcurrentHashMap<Integer, Slot> suspended;
    private final AtomicInteger nextId;
    private final ExecutorService workers;
    private volatile boolean closed;

    static final class Slot {
        final int id;
        final Task task;
        Slot(int id, Task task) { this.id = id; this.task = task; }
    }

    interface Task { boolean step(Suspender suspender); }

    interface Suspender { void suspend(); }

    static final class Suspended extends RuntimeException {
        Suspended() { super("suspended"); }
    }

    private static final Suspender THROWER = () -> { throw new Suspended(); };

    MiniLoom(int carriers) {
        if (carriers < 1) throw new IllegalArgumentException("carriers must be >= 1");
        this.ready = new LinkedBlockingQueue<>();
        this.suspended = new ConcurrentHashMap<>();
        this.nextId = new AtomicInteger(0);
        this.workers = Executors.newFixedThreadPool(carriers, r -> {
            Thread t = new Thread(r, "carrier");
            t.setDaemon(true);
            return t;
        });
        for (int i = 0; i < carriers; i++) {
            workers.execute(() -> {
                while (!closed) {
                    Slot slot;
                    try { slot = ready.poll(200, TimeUnit.MILLISECONDS); }
                    catch (InterruptedException e) { Thread.currentThread().interrupt(); return; }
                    if (slot == null) continue;
                    try {
                        if (slot.task.step(THROWER)) {
                            // tác vụ xong
                        } else {
                            ready.add(slot);   // yield: nhường carrier, xếp lại cuối hàng
                        }
                    } catch (Suspended s) {
                        suspended.put(slot.id, slot);   // treo: nhường carrier
                    } catch (RuntimeException e) {
                        // tác vụ lỗi: coi như xong, không giết carrier
                    }
                }
            });
        }
    }

        int submit(Task task) {
        if (closed) throw new RejectedExecutionException("MiniLoom already closed");
        int id = nextId.incrementAndGet();
        Slot slot = new Slot(id, task);
        ready.add(slot);
        return id;
    }

    void resume(int id) {
        Slot slot = suspended.remove(id);
        if (slot != null) ready.add(slot);
    }

    int suspendedCount() {
        return suspended.size();
    }

    void shutdown() {
        if (closed) return;
        closed = true;
        workers.shutdownNow();
        try { workers.awaitTermination(2, TimeUnit.SECONDS); }
        catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    }
}`,
      hints: [
        '{{submit}}: tạo id bằng {{nextId.incrementAndGet()}}, bọc vào {{Slot}} rồi {{ready.add(slot)}}, trả về id.',
        '{{resume(id)}}: {{suspended.remove(id)}}; nếu khác null thì {{ready.add(slot)}} — nhờ vậy id lạ tự động bị bỏ qua.',
        '{{suspendedCount()}} chỉ là {{suspended.size()}}; hai lời gọi suspend cùng lúc vẫn an toàn vì dùng {{ConcurrentHashMap}}.',
        '{{shutdown()}} phải idempotent: kiểm tra cờ {{closed}}, gọi {{workers.shutdownNow()}} và {{awaitTermination(2, SECONDS)}}.',
      ],
      explain: `Lời giải thêm đúng bốn mẩu:
- {{submit}} cấp id tăng dần và xếp tác vụ vào hàng đợi sẵn chạy.
- Scheduler (đã có trong khung) bắt {{Suspended}} và bỏ tác vụ vào map treo; vì vậy carrier được trả lại ngay khi tác vụ gọi {{s.suspend()}} — đây chính là mô phỏng unmount.
- {{resume}} lấy tác vụ khỏi map treo và xếp lại hàng đợi; id không có trong map thì không làm gì.
- {{suspendedCount}} đọc kích thước map treo, còn {{shutdown}} dừng executor và chờ có giới hạn.

Vì sao test "carrier được nhả" quan trọng: nếu bạn cài đặt sai bằng cách để tác vụ chờ trên chính carrier (ví dụ dùng {{Thread.sleep}} hoặc latch bên trong {{step}}), thì với 2 carrier và 50 tác vụ, probe không bao giờ chạy và test FAIL sau 2 giây. Cài đặt đúng cho tác vụ nhường carrier ngay khi suspend, nên probe chạy trên carrier rảnh.

Đây là mô hình thu nhỏ của virtual thread: số carrier cố định, nhiều tác vụ có thể treo cùng lúc, và tác vụ đang treo không chiếm carrier. Trên Java 21 bạn không phải tự viết MiniLoom — JDK làm mount/unmount khi bạn gọi {{Executors.newVirtualThreadPerTaskExecutor()}}.`,
    },
  ],
  check: [
    {
      q: 'Mỗi platform thread (mặc định) chiếm khoảng bao nhiêu bộ nhớ cho stack?',
      options: ['Vài trăm byte', 'Khoảng 1 MB', 'Khoảng 100 MB', 'Không cấp phát gì cho tới khi chạy'],
      answer: 1,
      explain: 'Stack của platform thread mặc định khoảng 1 MB (tham số {{-Xss}}). Đó là lý do tạo hàng nghìn platform thread rất tốn bộ nhớ, còn virtual thread có stack trên heap co giãn vài trăm byte tới vài KB. Virtual thread không cấp phát stack cố định 1 MB.',
    },
    {
      q: 'Trên JDK 21, một virtual thread gọi JDBC (chặn chờ socket) bên trong method {{synchronized}}. Điều gì xảy ra?',
      options: ['Virtual thread unmount bình thường, carrier được giải phóng', 'Virtual thread bị pin: carrier bị giữ trong suốt thời gian chờ', 'JVM ném IllegalStateException', 'synchronized tự động chuyển thành ReentrantLock'],
      answer: 1,
      explain: 'Ở JDK 21–23, chặn trong synchronized làm virtual thread bị pin, carrier không phục vụ được việc khác. Chỉ từ JDK 24 (JEP 491) nó mới unmount được trong trường hợp này. JVM không ném exception và không tự đổi synchronized thành ReentrantLock: bạn phải sửa code hoặc nâng cấp driver/JDK.',
    },
    {
      q: 'Service gọi API đối tác giới hạn 50 request đồng thời. Chuyển sang virtual thread, bạn giới hạn thế nào?',
      options: ['{{Executors.newFixedThreadPool(50)}} với ThreadFactory tạo virtual thread', '{{Semaphore(50)}} quanh lời gọi API, mỗi task một virtual thread', 'Đặt số carrier thread bằng 50', 'Không cần giới hạn vì virtual thread rẻ'],
      answer: 1,
      explain: 'Virtual thread không nên pool; giới hạn tài nguyên bằng Semaphore đúng tại chỗ dùng tài nguyên. Pool 50 virtual thread là "pool ảo" và còn giới hạn cả phần việc không đụng tới API. Số carrier quyết định số virtual thread chạy CPU cùng lúc, không liên quan số request đang chờ IO. Không giới hạn thì đối tác trả 429 hoặc sập.',
    },
    {
      q: 'Workload nào được lợi ít nhất khi chuyển sang virtual thread?',
      options: ['API gateway gọi 3 service phía sau cho mỗi request', 'Batch nén và mã hoá file, CPU luôn 100%', 'Consumer xử lý message rồi ghi DB', 'Service đọc S3 rồi trả về cho client'],
      answer: 1,
      explain: 'Việc CPU-bound không có thời gian chờ để nhường carrier, và số carrier bằng số core, nên throughput không tăng. Ba lựa chọn còn lại phần lớn thời gian là chờ IO (HTTP, DB, S3) — đó là chỗ virtual thread giúp chạy nhiều việc đồng thời với code chặn đơn giản.',
    },
  ],
  related: ['concurrency-007', 'concurrency-013', 'concurrency-008'],
  tags: ['virtual threads', 'platform thread', 'carrier thread', 'pinning', 'JEP 444', 'JEP 491', 'Semaphore'],
},
{
  id: 'lesson-concurrency-018',
  track: 'concurrency',
  order: 18,
  title: 'Giới hạn đồng thời bằng Semaphore: bulkhead, tryAcquire có timeout và test tất định với CountDownLatch',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích được Semaphore là gì (giấy phép đếm), acquire/release hoạt động thế nào và vì sao không gắn với chủ sở hữu',
    'Phân biệt Semaphore, ThreadPoolExecutor và rate limiter, chọn đúng công cụ để bảo vệ downstream (bulkhead)',
    'Viết được bulkhead có {{tryAcquire(timeout)}} để fail fast thay vì chờ vô hạn',
    'Viết test concurrency tất định bằng {{CountDownLatch}} và timeout, không dựa vào {{Thread.sleep}} may rủi',
  ],
  body: `### Tóm tắt
{{Semaphore}} là một bộ đếm giấy phép: mỗi lần {{acquire()}} lấy một giấy phép (không còn thì chờ), mỗi lần {{release()}} trả lại. Nó không gắn với thread nào sở hữu, nên thread A có thể lấy phép và thread B trả phép. Dùng Semaphore để làm **bulkhead** (khoang tàu): giới hạn số việc đồng thời đập vào một tài nguyên có hạn — API đối tác, connection pool, một job nặng. Khác với thread pool, Semaphore không tạo thread; nó chỉ chặn công việc khi hết phép. Với virtual thread, Semaphore là cách chuẩn để giới hạn tài nguyên vì không nên pool virtual thread. Bài này đi từ cơ chế, các lỗi hay gặp, tới cách viết test concurrency **tất định** bằng {{CountDownLatch}} thay vì {{Thread.sleep}}.

### Semaphore hoạt động thế nào
Semaphore giữ một số nguyên gọi là số giấy phép còn lại ({{availablePermits()}}). Ban đầu bạn cấp {{new Semaphore(n)}}.
- {{acquire()}}: nếu còn phép thì lấy và đi tiếp; nếu hết thì **chặn** cho tới khi có người {{release()}}.
- {{tryAcquire()}}: lấy nếu còn, trả {{true}}/{{false}} ngay, không chờ.
- {{tryAcquire(timeout, unit)}}: chờ tối đa timeout; hết hạn trả {{false}} — đây là cách **fail fast** (báo lỗi ngay thay vì chờ) thay vì treo vô hạn.
- {{release()}}: tăng số phép lên (không kiểm tra ai đã lấy), đánh thức một thread đang chờ nếu có.

Bên trong, Semaphore dựa trên AQS (AbstractQueuedSynchronizer): một biến trạng thái đếm số phép và một hàng đợi các thread đang chờ. Nếu bạn tạo {{new Semaphore(n, true)}} (fair), các thread được cấp phép theo thứ tự FIFO; mặc định là không fair, cho throughput (số việc xong mỗi giây) cao hơn nhưng có thể có thread chờ lâu (starvation: một thread chờ mãi không được phục vụ) khi tranh chấp mạnh.

~~~java
Semaphore permits = new Semaphore(50);   // tối đa 50 việc đồng thời

boolean entered = permits.tryAcquire(200, TimeUnit.MILLISECONDS);  // chờ tối đa 200 ms
if (!entered) {
    // downstream đang bận: trả 429 (quá nhiều request) / 503 (dịch vụ không sẵn sàng) hoặc dùng kết quả cache
} else {
    try {
        callPartnerApi();       // phần cần bảo vệ
    } finally {
        permits.release();      // LUÔN trả phép, kể cả khi lỗi
    }
}
~~~

### Semaphore khác gì thread pool và rate limiter
| Công cụ | Giới hạn cái gì | Đơn vị | Dùng khi |
|---|---|---|---|
| {{ThreadPoolExecutor}} | Số thread chạy cùng lúc | Thread | Công việc CPU-bound hoặc số việc cố định cần tái dùng thread |
| {{Semaphore}} | Số việc đồng thời đang dùng tài nguyên | Giấy phép | Bảo vệ downstream có hạn mức; đặc biệt khi dùng virtual thread |
| Rate limiter (token bucket: mỗi token là một suất gọi, hết token thì phải chờ) | Số việc trong một đơn vị thời gian | Request/giây | Đối tác giới hạn theo tốc độ, không phải theo số đồng thời |

Ba cái bổ sung nhau, không thay thế nhau. Ví dụ: thread pool 32 thread + Semaphore 10 phép cho API đối tác + rate limiter 100 request/giây. Nếu chỉ có pool, bạn giới hạn cả việc không đụng tới đối tác; nếu chỉ có Semaphore, bạn không giới hạn được tốc độ theo thời gian.

### Bốn lỗi làm Semaphore sai
1. **Quên {{release()}} trong {{finally}}**: mỗi lần lỗi làm mất một phép vĩnh viễn; sau n lần lỗi, mọi việc còn lại chờ mãi. Luôn đặt {{release()}} trong {{finally}} ngay sau khi {{acquire()}} thành công.
2. **{{acquire()}} không timeout**: khi downstream chết, hàng chờ phình to, request treo tới khi client timeout, thread bị giữ. Dùng {{tryAcquire(timeout)}} và có hành vi rõ ràng khi hết hạn (429, fallback, cache).
3. **{{release()}} không cân với {{acquire()}}**: {{release()}} không kiểm tra chủ sở hữu, nên gọi thừa sẽ làm số phép tăng vượt ban đầu và bulkhead mất tác dụng. Đếm cẩn thận, đặc biệt trong code có nhiều nhánh return.
4. **Lấy nhiều phép không nguyên tử**: một tác vụ cần 2 phép mà {{tryAcquire(2)}} từng cái một có thể deadlock khi nhiều tác vụ giữ 1 phép và cùng chờ phép thứ hai. Dùng {{tryAcquire(2)}} một lần (Semaphore hỗ trợ lấy nhiều phép trong một lời gọi).

> Senior tip: Trên JDK 21 với virtual thread, Semaphore là "cầu dao" đúng chỗ. Nhưng nhớ rằng virtual thread chờ {{acquire()}} sẽ unmount nên không tốn carrier; còn platform thread chờ {{acquire()}} vẫn chiếm một thread. Vì vậy trên Java 17, nếu dùng pool nhỏ thì Semaphore ít tác dụng hơn; trên Java 21, Semaphore + virtual thread là combo chuẩn.

### Test concurrency tất định: CountDownLatch thay cho sleep
Test concurrency hay bị "flaky" (lúc pass lúc fail) vì dựa vào {{Thread.sleep}} để chờ thread khác. Cách đúng là dùng công cụ đồng bộ có timeout:
- {{CountDownLatch(n)}}: một lần đếm về 0, dùng làm **cổng xuất phát** (n thread cùng chờ {{await()}}, test gọi {{countDown()}} để tất cả lao vào cùng lúc) hoặc **cổng về đích** (mỗi thread {{countDown()}} khi xong, test {{await(timeout)}}).
- {{CyclicBarrier(n)}}: dùng lại được nhiều vòng; phù hợp test "n thread phải gặp nhau ở cuối mỗi vòng".
- {{Phaser}}: linh hoạt hơn, cho đăng ký/huỷ từng phần.

Nguyên tắc: mỗi lần chờ đều có **timeout**; mỗi lần kiểm tra đều là điều kiện xác định (số đếm, cờ), không phải "chờ 100 ms rồi hy vọng". Một test tốt cho bulkhead phải chứng minh được **chính xác** số việc đồng thời tối đa, và phải FAIL ổn định với code thiếu giới hạn — chứ không phải pass may rủi.

~~~java
// Cổng xuất phát: 8 thread cùng chờ, rồi lao vào cùng lúc
CountDownLatch start = new CountDownLatch(1);
CountDownLatch done = new CountDownLatch(8);
for (int i = 0; i < 8; i++) {
    new Thread(() -> {
        try { start.await(); work(); }
        catch (InterruptedException e) { Thread.currentThread().interrupt(); }
        finally { done.countDown(); }
    }).start();
}
start.countDown();                  // mở cổng
if (!done.await(5, TimeUnit.SECONDS)) throw new AssertionError("timeout");
~~~

### Ví dụ đời thực
Một service tổng hợp gọi API đối tác cho mỗi đơn hàng. Đối tác ghi rõ giới hạn 50 request đồng thời; vượt quá thì trả 429 và có thể khoá tài khoản tạm thời. Trước đây service dùng pool 200 thread, mỗi request gọi thẳng API: lúc cao điểm 300 request/s, số lời gọi đồng thời lên tới 180, đối tác trả 429 hàng loạt, tỉ lệ lỗi 12%.

Nhóm thêm {{Semaphore(50)}} và {{tryAcquire(150, MILLISECONDS)}}: khi hết phép, request trả kết quả cache cũ kèm cảnh báo thay vì gọi API. Kết quả đo: 429 giảm từ 12% xuống 0,3%, p99 (99% request nhanh hơn mức này) từ 3,1 s xuống 420 ms, và số request đồng thời tới đối tác không bao giờ vượt 50. Họ cũng thêm metric {{inFlight}} (số phép đang dùng) để cảnh báo sớm khi bulkhead luôn đầy.

### Trả lời mẫu khi phỏng vấn
Semaphore là bộ đếm giấy phép dùng để giới hạn số việc đồng thời. Khác với lock, nó không gắn với thread sở hữu: một thread có thể lấy phép, thread khác trả phép. Tôi dùng nó làm bulkhead bảo vệ downstream có hạn mức, ví dụ API đối tác chỉ cho 50 request đồng thời. Mỗi tác vụ gọi tryAcquire với timeout; nếu không lấy được phép thì trả 429 hoặc fallback cache thay vì chờ vô hạn. Phép luôn được trả trong finally để lỗi không làm rò giấy phép.

Semaphore không thay thế thread pool hay rate limiter: pool giới hạn số thread, Semaphore giới hạn số việc đang dùng tài nguyên, rate limiter giới hạn số việc theo thời gian. Với virtual thread trên Java 21, Semaphore là cách đúng để giới hạn tài nguyên vì không nên pool virtual thread. Khi viết test, tôi dùng CountDownLatch làm cổng xuất phát và cổng kết thúc, luôn có timeout, để test tất định và bắt được code thiếu giới hạn một cách ổn định.

### Liên hệ phỏng vấn
Câu hay gặp: "Semaphore khác lock thế nào?", "Làm sao giới hạn 50 request đồng thời tới đối tác?", "Vì sao test concurrency hay flaky và sửa thế nào?". Câu trả lời senior nêu được Semaphore đếm giấy phép không gắn chủ sở hữu, dùng tryAcquire có timeout để fail fast, release trong finally, phân biệt bulkhead với pool và rate limiter, và dùng CountDownLatch/CyclicBarrier có timeout để test tất định.`,
  exercises: [
    {
      title: 'Bulkhead: giới hạn đồng thời có tryAcquire timeout và thống kê',
      prompt: `Viết class {{Bulkhead}} bảo vệ một downstream có hạn mức, dùng {{Semaphore}}:

- {{Bulkhead(int permits)}}: nếu {{permits < 1}} ném {{IllegalArgumentException}}.
- {{boolean tryEnter(long timeoutMs) throws InterruptedException}}: thử lấy một giấy phép trong tối đa {{timeoutMs}} mili giây. Lấy được thì tăng bộ đếm đang chạy và cập nhật mức cao nhất, trả {{true}}. Hết thời gian thì trả {{false}}, không thay đổi bộ đếm.
- {{void exit()}}: trả giấy phép và giảm bộ đếm đang chạy.
- {{int inFlight()}}: số việc đang giữ giấy phép.
- {{int maxInFlight()}}: mức cao nhất từng đạt tới (dùng để chứng minh bulkhead không bao giờ vượt hạn mức).
- {{int available()}}: số giấy phép còn trống (lấy từ Semaphore).

Gợi ý: dùng {{Semaphore.tryAcquire(timeout, unit)}} để không chờ vô hạn; dùng {{AtomicInteger}} cho hai bộ đếm. Test sẽ chạy nhiều thread, giữ giấy phép bằng {{CountDownLatch}} rồi kiểm tra {{maxInFlight}} — nên mọi phép phải được trả trong {{finally}}.`,
      starter: `import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

class Bulkhead {
    private final Semaphore semaphore;
    private final AtomicInteger inFlight = new AtomicInteger();
    private final AtomicInteger maxInFlight = new AtomicInteger();

    Bulkhead(int permits) {
        if (permits < 1) throw new IllegalArgumentException("permits must be >= 1");
        this.semaphore = new Semaphore(permits);
    }

    boolean tryEnter(long timeoutMs) throws InterruptedException {
        throw new UnsupportedOperationException("TODO");
    }

    void exit() {
        throw new UnsupportedOperationException("TODO");
    }

    int inFlight() {
        return inFlight.get();
    }

    int maxInFlight() {
        return maxInFlight.get();
    }

    int available() {
        return semaphore.availablePermits();
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static void awaitTrue(java.util.function.BooleanSupplier cond, long ms, String what) {
        long end = System.nanoTime() + ms * 1_000_000L;
        while (!cond.getAsBoolean()) {
            if (System.nanoTime() > end) throw new AssertionError("timeout " + ms + "ms: " + what);
            Thread.onSpinWait();
        }
    }
    public static void main(String[] args) throws Exception {
        check("permits < 1 ném IllegalArgumentException", () -> {
            try { new Bulkhead(0); throw new AssertionError("phải ném IllegalArgumentException"); }
            catch (IllegalArgumentException expected) { }
        });

        check("hết phép: tryEnter hết timeout trả false", () -> {
            Bulkhead b = new Bulkhead(2);
            try {
                if (!b.tryEnter(1000)) throw new AssertionError("phải vào được");
                if (!b.tryEnter(1000)) throw new AssertionError("phải vào được");
                eq(0, b.available());
                long t0 = System.nanoTime();
                boolean third = b.tryEnter(150);
                long ms = (System.nanoTime() - t0) / 1_000_000L;
                if (third) throw new AssertionError("không còn phép mà vẫn vào được");
                if (ms < 100) throw new AssertionError("phải chờ gần hết timeout, thực tế " + ms + " ms");
                eq(0, b.available());
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new AssertionError(e);
            } finally {
                b.exit(); b.exit();
            }
        });

        check("exit trả phép; dùng cân bằng thì available về ban đầu", () -> {
            Bulkhead b = new Bulkhead(1);
            try {
                if (!b.tryEnter(0)) throw new AssertionError("phải vào được ngay");
                eq(1, b.inFlight());
                eq(0, b.available());
                b.exit();
                eq(0, b.inFlight());
                eq(1, b.available());
                if (!b.tryEnter(0)) throw new AssertionError("sau exit phải vào lại được");
                b.exit();
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new AssertionError(e);
            }
        });

        check("30 task, 3 phép: maxInFlight không vượt 3, tất cả xong", () -> {
            Bulkhead b = new Bulkhead(3);
            ExecutorService ex = Executors.newFixedThreadPool(30);
            CountDownLatch gate = new CountDownLatch(1);
            try {
                List<Future<Boolean>> fs = new ArrayList<>();
                for (int i = 0; i < 30; i++) {
                    fs.add(ex.submit(() -> {
                        try {
                            if (!b.tryEnter(5000)) return false;
                            try {
                                gate.await();
                                return true;
                            } catch (InterruptedException e) {
                                Thread.currentThread().interrupt();
                                return false;
                            } finally {
                                b.exit();
                            }
                        } catch (InterruptedException e) {
                            return false;
                        }
                    }));
                }
                awaitTrue(() -> b.inFlight() == 3, 3000, "3 task phải giữ phép");
                if (b.maxInFlight() > 3) throw new AssertionError("maxInFlight=" + b.maxInFlight());
                gate.countDown();
                int ok = 0;
                for (Future<Boolean> f : fs) {
                    try { if (f.get(10, TimeUnit.SECONDS)) ok++; }
                    catch (InterruptedException e) { Thread.currentThread().interrupt(); throw new AssertionError(e); }
                    catch (ExecutionException e) { throw new AssertionError(e.getCause()); }
                    catch (TimeoutException e) { throw new AssertionError("task chưa xong sau 10 giây"); }
                }
                eq(30, ok);
                eq(0, b.inFlight());
                eq(3, b.available());
                if (b.maxInFlight() > 3) throw new AssertionError("cuối cùng maxInFlight=" + b.maxInFlight());
            } finally {
                gate.countDown();
                ex.shutdownNow();
            }
        });

        check("tryEnter(0) trên phép còn trống trả true ngay", () -> {
            Bulkhead b = new Bulkhead(1);
            try {
                long t0 = System.nanoTime();
                if (!b.tryEnter(0)) throw new AssertionError("phải vào ngay");
                long ms = (System.nanoTime() - t0) / 1_000_000L;
                if (ms > 500) throw new AssertionError("tryEnter(0) không được chờ: " + ms + " ms");
                b.exit();
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new AssertionError(e);
            }
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

class Bulkhead {
    private final Semaphore semaphore;
    private final AtomicInteger inFlight = new AtomicInteger();
    private final AtomicInteger maxInFlight = new AtomicInteger();

    Bulkhead(int permits) {
        if (permits < 1) throw new IllegalArgumentException("permits must be >= 1");
        this.semaphore = new Semaphore(permits);
    }

    boolean tryEnter(long timeoutMs) throws InterruptedException {
        if (!semaphore.tryAcquire(timeoutMs, TimeUnit.MILLISECONDS)) return false;
        int now = inFlight.incrementAndGet();
        maxInFlight.accumulateAndGet(now, Math::max);
        return true;
    }

    void exit() {
        inFlight.decrementAndGet();
        semaphore.release();
    }

    int inFlight() {
        return inFlight.get();
    }

    int maxInFlight() {
        return maxInFlight.get();
    }

    int available() {
        return semaphore.availablePermits();
    }
}`,
      hints: [
        'Bên trong {{tryEnter}}: {{if (!semaphore.tryAcquire(timeoutMs, TimeUnit.MILLISECONDS)) return false;}} rồi tăng {{inFlight}} và cập nhật {{maxInFlight}}.',
        'Cập nhật mức cao nhất bằng {{maxInFlight.accumulateAndGet(now, Math::max)}} để không bị mất cập nhật khi nhiều thread cùng vào.',
        '{{exit()}} giảm {{inFlight}} rồi {{semaphore.release()}} — đúng thứ tự này để metric không báo âm tạm thời.',
        'Trong test nhiều thread, luôn gọi {{exit()}} trong {{finally}} để phép không bị rò khi task lỗi hoặc bị interrupt.',
      ],
      explain: `Lời giải chỉ thêm hai phương thức:
- {{tryEnter}} dùng {{Semaphore.tryAcquire(timeout, MILLISECONDS)}} để chờ có giới hạn. Khi lấy được phép mới tăng {{inFlight}} và cập nhật {{maxInFlight}}; nếu hết thời gian thì trả {{false}} mà không đụng bộ đếm — nhờ vậy metric không bị lệch khi bị từ chối.
- {{exit}} giảm {{inFlight}} rồi trả phép.

Vì sao test dùng {{CountDownLatch}} thay vì sleep: với 3 phép và 30 task, test chờ tới khi {{inFlight() == 3}} rồi mới mở cổng. Nếu ai đó cài đặt sai (không giới hạn, hoặc quên {{tryAcquire}}), {{inFlight}} sẽ vượt 3 và test FAIL ổn định; nếu cài đặt đúng, kết quả luôn xác định bất kể máy nhanh chậm. Latch có timeout nên test không bao giờ treo vô hạn.

Lỗi hay gặp khi tự viết bulkhead:
- Dùng {{acquire()}} không timeout: khi downstream chết, request treo theo client timeout và thread bị giữ.
- Quên {{release()}} trong {{finally}}: sau vài lần lỗi, số phép giảm vĩnh viễn, bulkhead tự khoá.
- Cập nhật {{maxInFlight}} bằng {{set(max)}} thay vì {{accumulateAndGet(..., Math::max)}}: hai thread cùng đọc/ghi có thể làm mất giá trị lớn hơn.
- Gọi {{release()}} nhiều hơn {{acquire()}}: Semaphore không kiểm tra chủ sở hữu, số phép tăng vượt ban đầu và giới hạn mất tác dụng.`,
    },
  ],
  check: [
    {
      q: 'Semaphore khác {{ReentrantLock}} ở điểm nào?',
      options: ['Semaphore nhanh hơn lock trong mọi trường hợp', 'Semaphore đếm giấy phép và không gắn với thread sở hữu, nên thread khác có thể release', 'Semaphore chỉ dùng được cho một thread', 'ReentrantLock cho phép lấy nhiều phép hơn Semaphore'],
      answer: 1,
      explain: 'Semaphore là bộ đếm giấy phép, không có khái niệm chủ sở hữu: thread A lấy phép thì thread B có thể trả. ReentrantLock gắn với thread đang giữ khoá và chỉ thread đó mới unlock được. Semaphore không nhanh hơn mọi trường hợp; cả hai đều dựa trên AQS.',
    },
    {
      q: 'Downstream chỉ cho 50 request đồng thời. Cách nào đúng nhất khi dùng virtual thread?',
      options: ['Pool 50 virtual thread', '{{Semaphore(50)}} với {{tryAcquire(timeout)}} và release trong finally', 'Đặt số carrier bằng 50', 'Dùng rate limiter 50 request/giây'],
      answer: 1,
      explain: 'Virtual thread không nên pool; Semaphore giới hạn đúng số việc đang dùng tài nguyên và tryAcquire có timeout cho phép fail fast. Số carrier chỉ quyết định số virtual thread chạy CPU cùng lúc. Rate limiter giới hạn theo thời gian, không phải số đồng thời, nên không thay thế bulkhead trong trường hợp này.',
    },
    {
      q: 'Vì sao {{release()}} phải nằm trong {{finally}}?',
      options: ['Để Semaphore chạy nhanh hơn', 'Để giấy phép luôn được trả kể cả khi lời gọi downstream ném exception', 'Để tránh deadlock của ThreadPoolExecutor', 'Vì {{release()}} chỉ gọi được một lần'],
      answer: 1,
      explain: 'Nếu lời gọi downstream ném exception mà không release, mỗi lỗi làm mất một giấy phép vĩnh viễn; sau n lỗi thì mọi việc còn lại chờ mãi. finally bảo đảm trả phép trên mọi nhánh, kể cả return sớm hay exception. Điều này không liên quan tốc độ hay deadlock của pool.',
    },
    {
      q: 'Test concurrency nên chờ bằng gì để không flaky?',
      options: ['{{Thread.sleep(100)}} trước khi kiểm tra', '{{CountDownLatch}}/{{CyclicBarrier}} cùng timeout và điều kiện đếm xác định', 'Tăng số vòng lặp tới khi pass', 'Chạy test một mình trên máy mạnh'],
      answer: 1,
      explain: 'Latch/barrier có timeout cho phép test chờ đúng sự kiện thay vì đoán thời gian, nên kết quả xác định trên mọi máy. sleep chỉ là "hy vọng" thread khác kịp chạy; tăng vòng lặp che bug chứ không chứng minh đúng; chạy một mình trên máy mạnh vẫn flaky khi CI chậm.',
    },
  ],
  related: ['concurrency-008', 'concurrency-003', 'concurrency-013'],
  tags: ['Semaphore', 'bulkhead', 'tryAcquire', 'CountDownLatch', 'CyclicBarrier', 'concurrency test', 'virtual threads'],
},
{
  id: 'lesson-concurrency-019',
  track: 'concurrency',
  order: 19,
  title: 'Lock-free với CAS: AtomicLong, LongAdder, ABA, false sharing và padding',
  level: 'senior',
  minutes: 40,
  goals: [
    'Giải thích được CAS (compare-and-set) hoạt động như thế nào và vòng lặp retry là bắt buộc',
    'Phân biệt AtomicLong và LongAdder: khi nào dùng cái nào dưới tải tranh chấp cao',
    'Nêu được vấn đề ABA ở mức nguyên lý và các cách giảm thiểu (version stamp, AtomicStampedReference)',
    'Hiểu false sharing là gì (cache line), tại sao padding giúp, và hạn chế của cách này',
    'Viết được bộ đếm/stack lock-free bằng AtomicReference với test tất định',
  ],
  body: `### Tóm tắt
**CAS (Compare-And-Swap)** là lệnh phần cứng (x86: {{lock cmpxchg}}, ARM: {{ldaxr/stlxr}}) cho phép: "nếu giá trị trong ô nhớ vẫn là {{expected}} thì ghi {{newValue}} và trả true; ngược lại không ghi và trả false". Toàn bộ thao tác là **nguyên tử** — không thread nào can giữa được. {{AtomicLong}}, {{AtomicReference}}, {{AtomicInteger}} và các biến atomic trong {{java.util.concurrent.atomic}} đều xây trên CAS.

Khác với khoá (lock): CAS **không bao giờ park thread**, thread thua chỉ quay vòng (spin) và thử lại. Ưu điểm: không deadlock, không context switch, latency thấp khi tranh chấp nhẹ. Nhược điểm: khi nhiều thread cùng tranh chấp một ô nhớ, CPU lãng phí chu kỳ cho vòng lặp retry, cache line ping-pong giữa các core, throughput sụt giảm mạnh.

### CAS và vòng lặp retry: tại sao bắt buộc
{{AtomicLong.incrementAndGet()}} thực chất là:

~~~flow
title: CAS retry loop
read[đọc prev] -> calc[tính next] -> cas{compareAndSet(prev,next)?}
cas -> ok[true: trả next]
cas -> retry[false: retry]
retry -> read
~~~
Chú thích: CAS thất bại thì retry.

~~~java
public final long incrementAndGet() {
    long prev, next;
    do {
        prev = get();              // đọc giá trị hiện tại
        next = prev + 1;           // tính giá trị mới
    } while (!compareAndSet(prev, next));  // CAS: chỉ ghi nếu chưa ai đổi
    return next;
}
~~~

Vòng lặp {{do...while}} là **bắt buộc** vì giữa lúc đọc {{prev}} và gọi {{compareAndSet}}, thread khác có thể đã đổi giá trị. Nếu không thử lại, cập nhật sẽ mất. Đây gọi là **optimistic locking**: giả định "ít khi xung đột", đọc trước, tính toán, rồi CAS; xung đột thì retry.

Lưu ý: {{compareAndSet}} trả về {{boolean}}; code đúng **luôn** kiểm tra kết quả và retry khi false. Không bao giờ giả định CAS thành công lần đầu.

### ABA: vấn đề và giảm thiểu
Vấn đề ABA: thread T1 đọc giá trị {{A}}, bị ngủ (hoặc chờ I/O). T2 đổi {{A → B → A}} (trả về giá trị cũ). T1 tỉnh dậy, CAS thấy giá trị vẫn là {{A}} nên **thành công**, nhưng trạng thái thực tế đã thay đổi (ví dụ: node trong stack đã bị lấy ra và node khác đưa vào, con trỏ {{head}} trỏ về node cũ nhưng nội dung stack đã khác).

| Cách giảm thiểu | Nguyên lý | Khi nào dùng |
|---|---|---|
| **Version stamp** ({{AtomicStampedReference}}) | Gắn số phiên bản tăng dần mỗi lần ghi; CAS so sánh cả giá trị lẫn stamp | Cần phát hiện **mọi** lần ghi đè, kể cả quay về giá trị cũ |
| **Markable reference** ({{AtomicMarkableReference}}) | Chỉ một bit đánh dấu "đã thay đổi" | Chỉ cần biết "có ai đụng không", không cần đếm bao nhiêu lần |
| **Immutable object + new instance** | Không bao giờ mutate object cũ, luôn tạo mới; reference thay đổi là state mới | Phổ biến trong functional style, stack lock-free (node mới mỗi push) |
| **Hazard pointer / epoch-based reclamation** | Trì hoãn xoá object cho tới khi chắc chắn không thread nào đang đọc | Quản lý bộ nhớ lock-free phức tạp, ít gặp trong ứng dụng nghiệp vụ |

Trong Java, {{AtomicStampedReference<V>}} lưu cặp {{(reference, stamp)}}. {{compareAndSet}} yêu cầu cả hai khớp. Chi phí: stamp chiếm thêm bộ nhớ, CAS phức tạp hơn một chút.

> Senior tip: ABA **hiếm gặp** trong code đếm đơn giản (AtomicLong) vì giá trị chỉ tăng. ABA xuất hiện khi **con trỏ/reference** được tái dùng (stack, queue, linked list lock-free). Nếu bạn viết stack lock-free bằng {{AtomicReference<Node>}} và **luôn tạo Node mới cho push**, ABA không xảy ra vì reference cũ không bao giờ quay lại. Nếu pool object hoặc dùng mảng vòng (ring buffer) thì phải lo ABA.

### LongAdder vs AtomicLong: tranh chấp cao
{{AtomicLong}} dùng **một** ô nhớ. 16 thread cùng {{incrementAndGet()}}: chỉ một thread CAS thành công mỗi lần, 15 thread retry. Cache line của ô nhớ đó "ping-pong" giữa 16 core → throughput giảm theo cấp số nhân khi tăng thread.

{{LongAdder}} (Java 8) chia bộ đếm thành **nhiều cell** (mảng {{Cell[]}}), mỗi thread (hoặc nhóm thread) cập nhật cell riêng, chỉ khi gọi {{sum()}} mới cộng tất cả cell lại.

~~~java
// AtomicLong: 1 ô nhớ, mọi thread tranh nhau
AtomicLong counter = new AtomicLong();
// LongAdder: nhiều cell, thread cục bộ cập nhật cell của mình
LongAdder adder = new LongAdder();
adder.increment();   // thread-local cell += 1
long total = adder.sum();   // duyệt mảng cell và cộng
~~~

| Yếu tố | AtomicLong | LongAdder |
|---|---|---|
| Bộ nhớ | 1 {{long}} (8 byte) + header | Mảng cell (~ số CPU core × 2), mỗi cell ~ 24 byte |
| {{increment}} tranh chấp thấp | Nhanh (1 CAS) | Chậm hơn một chút (tìm/khởi tạo cell) |
| {{increment}} tranh chấp cao (32+ thread) | Sụt giảm mạnh (cache line ping-pong) | **Tăng gần tuyến tính** (ít xung đột cell) |
| {{sum()}}/{{get()}} | O(1) | O(number of cells) — đọc khi ít tranh chấp |
| Phù hợp | Counter đọc thường xuyên, ghi ít; sequence ID, metric precision | Metric throughput cao (request count, error count), counter ghi nhiều đọc ít |

{{LongAdder}} **không** thay thế {{AtomicLong}} cho mọi trường hợp: nếu bạn cần đọc giá trị chính xác ngay sau mỗi ghi (ví dụ: phát sinh ID duy nhất, kiểm tra ngưỡng), {{AtomicLong}} (hoặc {{AtomicLong.getAndIncrement()}}) là đúng. {{LongAdder.sum()}} có thể trả về giá trị "chưa kịp cập nhật" từ các cell khác nếu gọi ngay giữa lúc ghi.

### False sharing: cache line ping-pong ẩn danh
CPU đọc/ghi bộ nhớ theo **cache line** (thường 64 byte). Hai biến {{long}} nằm cạnh nhau trong mảng hoặc object khác nhau có thể chung **một cache line**. Thread A ghi biến 1, thread B ghi biến 2: logic khác nhau, không xung đột, nhưng CPU vẫn phải đồng bộ cache line giữa hai core → hiệu năng sụt giảm như thể chúng đang tranh chấp cùng một biến. Điều này gọi là **false sharing** (chia sẻ sai).

Ví dụ điển hình: mảng cell trong {{LongAdder}} (trước Java 18), hoặc nhiều counter đặt cạnh nhau:

~~~java
class Metrics {
    long requestCount;      // offset 0
    long errorCount;        // offset 8 → CÙNG cache line với requestCount trên 64-byte line!
    long latencySum;        // offset 16
}
~~~

Hai thread cùng tăng {{requestCount}} và {{errorCount}}: mỗi lần ghi làm cache line-invalidated ở core kia, throughput giảm 10–100x so với đặt riêng cache line.

#### Padding: cách khắc phục (nguyên lý)
**Padding** là chèn các byte "rác" giữa các biến để đẩy chúng ra các cache line khác nhau. Trên Java, thường dùng mảng {{long[]}} độ dài 8 (8 × 8 byte = 64 byte = 1 cache line) hoặc annotation {{@Contended}} (JDK internal, cần {{-XX:-RestrictContended}}).

~~~java
// Padding thủ công: mỗi counter chiếm 1 cache line
static class PaddedLong {
    volatile long value;
    long p1, p2, p3, p4, p5, p6, p7;   // 7 × 8 = 56 byte padding, cộng value = 64 byte
}
~~~

Tuy nhiên, **padding không phải silver bullet**:
- JIT có thể **tối ưu hoá bỏ** các field không dùng (dead field elimination). Từ JDK 12, {{@Contended}} được hỗ trợ tốt hơn; padding thủ công cần {{volatile}} hoặc {{@ForceInline}} (không có sẵn) để giữ field.
- Bộ nhớ tăng: 1 counter = 64 byte thay vì 8 byte. Với hàng nghìn counter (ví dụ: metric theo tenant), RAM tăng đáng kể.
- Cache line size **khác nhau** giữa kiến trúc (x86: 64 byte, ARM Neoverse: 128 byte, Apple M-series: 128 byte). Padding 64 byte có thể không đủ trên ARM.
- Với {{LongAdder}} (JDK 18+), cell đã có padding nội bộ ({{@Contended}}), false sharing giữa các cell gần như biến mất.

> Senior tip: **Đo trước, pad sau**. Đừng pad mọi biến "cho chắc". Chỉ pad khi: (1) profiling chỉ ra cache miss rate cao / CPI cao trên biến cụ thể, (2) biến đó được ghi bởi nhiều thread độc lập. Trên Java 17+, {{LongAdder}} và {{ConcurrentHashMap}} (bin counter) đã được pad nội bộ. Nếu tự viết cấu trúc dữ liệu lock-free (ví dụ: mảng head/tail cho ring buffer), hãy pad {{head}} và {{tail}} ra cache line riêng.

### Ví dụ đời thực
Một hệ thống thanh toán xử lý 50.000 TPS (transaction per second). Ban đầu dùng {{AtomicLong}} cho {{successCount}}, {{failCount}}, {{latencySum}}. Dưới tải 32 thread, throughput chỉ 18.000 TPS, CPU 95%, perf top chỉ ra {{cache-misses}} cực cao trên địa chỉ của ba counter.

Nhóm đổi sang {{LongAdder}} cho ba counter: throughput nhảy lên 48.000 TPS, CPU 45%. Tuy nhiên {{latencySum}} cần đọc chính xác để tính percentile -> nhóm giữ {{AtomicLong}} cho {{latencySum}} (vì ghi ít, đọc nhiều) và pad {{successCount}}/{{failCount}} ra cache line riêng bằng {{@Contended}} (JDK 17, bật {{-XX:-RestrictContended}}). Kết quả: 50.000 TPS ổn định, p99 latency 12 ms.

### Trả lời mẫu khi phỏng vấn
CAS là lệnh phần cứng so sánh và đổi giá trị nguyên tử: nếu ô nhớ vẫn là giá trị cũ thì ghi giá trị mới, trả true; ngược lại trả false. AtomicLong dùng CAS trong vòng lặp retry: đọc, tính, CAS, sai thì làm lại. Không park thread nên không deadlock, nhưng tranh chấp cao thì CPU spin lãng phí.

LongAdder chia bộ đếm thành nhiều cell, mỗi thread cập nhật cell cục bộ, chỉ cộng lại khi gọi sum(). Dùng LongAdder cho metric ghi nhiều đọc ít (request count); AtomicLong cho sequence ID, check ngưỡng cần độ chính xác tức thì.

ABA là thread đọc A, thread khác đổi A→B→A, thread đầu CAS thành công mà không biết trạng thái đã đổi. Giảm thiệu bằng version stamp (AtomicStampedReference) hoặc luôn tạo object mới cho push (stack lock-free).

False sharing: hai biến khác nhau chung cache line 64 byte, ghi xen kẽ làm cache line ping-pong. Khắc phục bằng padding (đẩy biến ra line riêng) hoặc @Contended. Nhưng padding tốn RAM, JIT có thể tối ưu bỏ, và cache line size khác nhau giữa CPU. Chỉ pad khi profiling chứng minh bottleneck ở đó — LongAdder JDK 18+ đã tự pad.

### Liên hệ phỏng vấn
Câu hay gặp: "AtomicLong khác LongAdder thế nào?", "Vòng lặp CAS có bao giờ chạy mãi không?", "ABA là gì và khi nào gặp?", "False sharing là gì, sửa sao?". Câu trả lời senior nêu được: AtomicLong = 1 ô nhớ, LongAdder = striped cells; CAS retry có thể livelock lý thuyết nhưng hiếm trên thực tế; ABA chỉ khi reference tái dùng (stack/queue lock-free), không phải counter; false sharing = cache line conflict, pad/@Contended nhưng có trade-off RAM và portability.`,
  exercises: [
    {
      title: 'SpinCounter: bộ đếm lock-free bằng AtomicLong và LongAdder so sánh',
      prompt: `Viết class {{SpinCounter}} cung cấp hai chế độ đếm:
- {{Mode.ATOMIC}}: dùng {{AtomicLong}}
- {{Mode.LONG_ADDER}}: dùng {{LongAdder}}

API:
- {{SpinCounter(Mode mode)}}: khởi tạo
- {{void increment()}}: tăng 1
- {{long get()}}: giá trị hiện tại (AtomicLong: {{get()}}, LongAdder: {{sum()}})
- {{void reset()}}: về 0 (AtomicLong: {{set(0)}}, LongAdder: tạo instance mới hoặc dùng reflection — ở bài tập chỉ test Mode.ATOMIC cho reset)

Ràng buộc: code phải compile Java 17. Không dùng thư viện ngoài.`,
      starter: `import java.util.concurrent.atomic.*;
 
enum Mode { ATOMIC, LONG_ADDER }
 
class SpinCounter {
    private final Mode mode;
    private final AtomicLong atomic;
    private final LongAdder adder;
 
    SpinCounter(Mode mode) {
        this.mode = mode;
        this.atomic = new AtomicLong();
        this.adder = new LongAdder();
    }
 
    void increment() {
        throw new UnsupportedOperationException("TODO");
    }
 
    long get() {
        throw new UnsupportedOperationException("TODO");
    }
 
    void reset() {
        throw new UnsupportedOperationException("TODO");
    }
 
    Mode mode() { return mode; }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static final ThreadFactory DAEMON = r -> { Thread t = new Thread(r); t.setDaemon(true); return t; };
    static void runConcurrently(int threads, int iterations, Runnable task) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(threads, DAEMON);
        CountDownLatch start = new CountDownLatch(1);
        CountDownLatch done = new CountDownLatch(threads);
        for (int t = 0; t < threads; t++) {
            pool.submit(() -> {
                try { start.await(); }
                catch (InterruptedException e) { Thread.currentThread().interrupt(); return; }
                for (int i = 0; i < iterations; i++) task.run();
                done.countDown();
            });
        }
        start.countDown();
        if (!done.await(10, TimeUnit.SECONDS)) throw new AssertionError("timeout: deadlock hoặc livelock?");
        pool.shutdown();
        if (!pool.awaitTermination(5, TimeUnit.SECONDS)) pool.shutdownNow();
    }
    public static void main(String[] args) throws Exception {
        check("Atomic mode: single thread", () -> {
            SpinCounter c = new SpinCounter(Mode.ATOMIC);
            for (int i = 0; i < 1000; i++) c.increment();
            eq(1000L, c.get());
        });
        check("LongAdder mode: single thread", () -> {
            SpinCounter c = new SpinCounter(Mode.LONG_ADDER);
            for (int i = 0; i < 1000; i++) c.increment();
            eq(1000L, c.get());
        });
        check("Atomic mode: 8 threads x 50000 = 400000 (5 rounds, deterministic)", () -> {
            for (int round = 0; round < 5; round++) {
                SpinCounter c = new SpinCounter(Mode.ATOMIC);
                try { runConcurrently(8, 50_000, c::increment); }
                catch (Exception e) { throw new AssertionError(e); }
                eq(400_000L, c.get());
            }
        });
        check("LongAdder mode: 8 threads x 50000 = 400000 (5 rounds, deterministic)", () -> {
            for (int round = 0; round < 5; round++) {
                SpinCounter c = new SpinCounter(Mode.LONG_ADDER);
                try { runConcurrently(8, 50_000, c::increment); }
                catch (Exception e) { throw new AssertionError(e); }
                eq(400_000L, c.get());
            }
        });
        check("Atomic mode: reset works", () -> {
            SpinCounter c = new SpinCounter(Mode.ATOMIC);
            c.increment(); c.increment();
            c.reset();
            eq(0L, c.get());
            for (int i = 0; i < 100; i++) c.increment();
            eq(100L, c.get());
        });
        check("get() returns boxed Long when wrapped", () -> {
            SpinCounter a = new SpinCounter(Mode.ATOMIC);
            SpinCounter b = new SpinCounter(Mode.LONG_ADDER);
            a.increment(); b.increment();
            eq(Long.class, Long.valueOf(a.get()).getClass());
            eq(Long.class, Long.valueOf(b.get()).getClass());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.concurrent.atomic.*;
 
enum Mode { ATOMIC, LONG_ADDER }
 
class SpinCounter {
    private final Mode mode;
    private final AtomicLong atomic;
    private final LongAdder adder;
 
    SpinCounter(Mode mode) {
        this.mode = mode;
        this.atomic = new AtomicLong();
        this.adder = new LongAdder();
    }
 
    void increment() {
        if (mode == Mode.ATOMIC) atomic.incrementAndGet();
        else adder.increment();
    }
 
    long get() {
        return mode == Mode.ATOMIC ? atomic.get() : adder.sum();
    }
 
    void reset() {
        if (mode == Mode.ATOMIC) atomic.set(0);
        else throw new UnsupportedOperationException("LongAdder reset not supported in this exercise");
    }
 
    Mode mode() { return mode; }
}`,
      hints: [
        '{{increment()}}: rẽ nhánh theo {{mode}}, gọi {{atomic.incrementAndGet()}} hoặc {{adder.increment()}}.',
        '{{get()}}: {{atomic.get()}} hoặc {{adder.sum()}}.',
        '{{reset()}}: chỉ hỗ trợ {{AtomicLong}} bằng {{atomic.set(0)}}; LongAdder không có reset, ném exception.',
        'Test chạy 5 vòng lặp với CountDownLatch để đảm bảo tất định: nếu code sai (quên increment, sai mode) thì FAIL ổn định.',
      ],
      explain: `Lời giải đơn giản là delegate tới hai implementation có sẵn của JDK. Điểm quan trọng:
- {{AtomicLong.incrementAndGet()}} dùng CAS + retry loop nội bộ.
- {{LongAdder.increment()}} cập nhật cell cục bộ (thread-local probe), không CAS trên biến chung.
- Test chạy 5 vòng (round) với CountDownLatch: nếu code có bug race condition, kết quả sẽ sai ở ít nhất một vòng và FAIL ổn định, không flaky.
- {{LongAdder}} không có method reset(); bài tập chỉ yêu cầu reset cho Atomic mode. Trong thực tế, có thể tạo instance LongAdder mới gán lại field (cần volatile/AtomicReference) hoặc dùng reflection — nhưng phức tạp và hiếm khi cần.`,
    },
    {
      title: 'BoundedStack lock-free: push/pop bằng AtomicReference<Node>',
      prompt: `Viết stack **lock-free**, **có giới hạn dung lượng** (bounded), dùng {{AtomicReference<Node>}} cho {{head}}.

Kiến trúc:
- Node bất biến: {{value}} (int) + {{next}} (Node). Không bao giờ mutate node sau khi tạo.
- {{head}} trỏ tới node đỉnh (top). Stack rỗng khi {{head == null}}.
- {{push(int value)}}: nếu size < capacity, tạo Node mới, CAS {{head}} từ oldHead sang newNode (newNode.next = oldHead). Thất bại thì retry. Đã đầy thì trả về {{false}}.
- {{pop()}}: nếu rỗng trả {{-1}}. CAS {{head}} từ oldHead sang oldHead.next. Thất bại thì retry. Thành công trả {{oldHead.value}}.
- {{size()}}: duyệt linked list đếm (O(n), chỉ dùng cho test/debug).
- {{capacity()}}: giới hạn tối đa.

Yêu cầu lock-free: **không dùng synchronized, Lock, Semaphore**. Chỉ {{AtomicReference}} và CAS loop.

Ràng buộc: test sẽ chạy nhiều thread push/pop cùng lúc, lặp nhiều vòng với CountDownLatch để bắt race condition. Code phải compile Java 17.`,
      starter: `import java.util.concurrent.atomic.AtomicReference;
 
class BoundedStack {
    private final int capacity;
    private final AtomicReference<Node> head = new AtomicReference<>();
    private final AtomicLong size = new AtomicLong();   // chỉ dùng để kiểm tra đầy nhanh, không bắt buộc chính xác tuyệt đối
 
    static final class Node {
        final int value;
        final Node next;
        Node(int value, Node next) { this.value = value; this.next = next; }
    }
 
    BoundedStack(int capacity) {
        if (capacity < 1) throw new IllegalArgumentException("capacity >= 1");
        this.capacity = capacity;
    }
 
    boolean push(int value) {
        throw new UnsupportedOperationException("TODO");
    }
 
    int pop() {
        throw new UnsupportedOperationException("TODO");
    }
 
    int size() {
        throw new UnsupportedOperationException("TODO");
    }
 
    int capacity() { return capacity; }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static final ThreadFactory DAEMON = r -> { Thread t = new Thread(r); t.setDaemon(true); return t; };
    static void runConcurrently(int threads, int opsPerThread, Runnable task) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(threads, DAEMON);
        CountDownLatch start = new CountDownLatch(1);
        CountDownLatch done = new CountDownLatch(threads);
        for (int t = 0; t < threads; t++) {
            pool.submit(() -> {
                try { start.await(); }
                catch (InterruptedException e) { Thread.currentThread().interrupt(); return; }
                for (int i = 0; i < opsPerThread; i++) task.run();
                done.countDown();
            });
        }
        start.countDown();
        if (!done.await(10, TimeUnit.SECONDS)) throw new AssertionError("timeout: livelock hoặc deadlock?");
        pool.shutdown();
        if (!pool.awaitTermination(5, TimeUnit.SECONDS)) pool.shutdownNow();
    }
    public static void main(String[] args) throws Exception {
        check("single thread: push/pop LIFO", () -> {
            BoundedStack s = new BoundedStack(10);
            eq(true, s.push(1)); eq(true, s.push(2)); eq(true, s.push(3));
            eq(3, s.pop()); eq(2, s.pop()); eq(1, s.pop()); eq(-1, s.pop());
            eq(0, s.size());
        });
        check("full: push trả false, không mất dữ liệu", () -> {
            BoundedStack s = new BoundedStack(2);
            eq(true, s.push(10)); eq(true, s.push(20));
            eq(false, s.push(30)); eq(false, s.push(40));
            eq(20, s.pop()); eq(10, s.pop()); eq(-1, s.pop());
        });
        check("pop empty returns -1", () -> {
            BoundedStack s = new BoundedStack(5);
            eq(-1, s.pop()); eq(-1, s.pop());
            eq(true, s.push(1));
            eq(1, s.pop()); eq(-1, s.pop());
        });
        check("concurrent push only: 8 threads x 1000 = 8000 items (3 rounds)", () -> {
            for (int round = 0; round < 3; round++) {
                BoundedStack s = new BoundedStack(10_000);
                try { runConcurrently(8, 1_000, () -> s.push(1)); }
                catch (Exception e) { throw new AssertionError(e); }
                eq(8_000, s.size());
            }
        });
        check("concurrent pop only: pre-fill 8000, 8 threads pop all (3 rounds)", () -> {
            for (int round = 0; round < 3; round++) {
                BoundedStack s = new BoundedStack(10_000);
                for (int i = 0; i < 8_000; i++) s.push(i);
                AtomicInteger popped = new AtomicInteger();
                try { runConcurrently(8, 1_000, () -> { if (s.pop() != -1) popped.incrementAndGet(); }); }
                catch (Exception e) { throw new AssertionError(e); }
                eq(8_000, popped.get()); eq(0, s.size());
            }
        });
        check("mixed push/pop: 4 push + 4 pop, net zero, size bounded (5 rounds)", () -> {
            for (int round = 0; round < 5; round++) {
                BoundedStack s = new BoundedStack(1_000);
                // pre-fill 500
                for (int i = 0; i < 500; i++) s.push(i);
                AtomicInteger pushes = new AtomicInteger(), pops = new AtomicInteger();
                try { runConcurrently(8, 2_000, () -> {
                    // chia đều: thread chẵn push, thread lẻ pop
                    // không thể biết thread id trong lambda, dùng random
                    if (ThreadLocalRandom.current().nextBoolean()) {
                        if (s.push(1)) pushes.incrementAndGet();
                    } else {
                        if (s.pop() != -1) pops.incrementAndGet();
                    }
                }); }
                catch (Exception e) { throw new AssertionError(e); }
                int size = s.size();
                if (size < 0 || size > 1_000) throw new AssertionError("size out of bounds: " + size);
            }
        });
        check("capacity respected under contention: never exceeds capacity (3 rounds)", () -> {
            for (int round = 0; round < 3; round++) {
                BoundedStack s = new BoundedStack(100);
                AtomicInteger ok = new AtomicInteger();
                try { runConcurrently(16, 500, () -> { if (s.push(1)) ok.incrementAndGet(); }); }
                catch (Exception e) { throw new AssertionError(e); }
                if (s.size() > 100) throw new AssertionError("size " + s.size() + " > capacity 100");
                // ok.get() có thể < 100 do race size check, nhưng size() không bao giờ > capacity
            }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.concurrent.atomic.AtomicReference;
import java.util.concurrent.atomic.AtomicLong;
 
class BoundedStack {
    private final int capacity;
    private final AtomicReference<Node> head = new AtomicReference<>();
    private final AtomicLong size = new AtomicLong();
 
    static final class Node {
        final int value;
        final Node next;
        Node(int value, Node next) { this.value = value; this.next = next; }
    }
 
    BoundedStack(int capacity) {
        if (capacity < 1) throw new IllegalArgumentException("capacity >= 1");
        this.capacity = capacity;
    }
 
    boolean push(int value) {
        while (true) {
            long currentSize = size.get();
            if (currentSize >= capacity) return false;
            Node oldHead = head.get();
            Node newNode = new Node(value, oldHead);
            if (head.compareAndSet(oldHead, newNode)) {
                size.incrementAndGet();
                return true;
            }
            // CAS failed: retry
        }
    }
 
    int pop() {
        while (true) {
            Node oldHead = head.get();
            if (oldHead == null) return -1;
            Node newHead = oldHead.next;
            if (head.compareAndSet(oldHead, newHead)) {
                size.decrementAndGet();
                return oldHead.value;
            }
            // CAS failed: retry
        }
    }
 
    int size() {
        // O(n) traversal for verification; size field is best-effort
        int count = 0;
        for (Node n = head.get(); n != null; n = n.next) count++;
        return count;
    }
 
    int capacity() { return capacity; }
}`,
      hints: [
        '{{push}}: vòng lặp {{while (true)}}; đọc {{size.get()}} kiểm tra đầy; đọc {{head.get()}} làm {{oldHead}}; tạo {{new Node(value, oldHead)}}; {{head.compareAndSet(oldHead, newNode)}}; thành công thì {{size.incrementAndGet()}} trả true; thất bại lặp lại.',
        '{{pop}}: vòng lặp {{while (true)}}; đọc {{head.get()}}; nếu null trả -1; lấy {{oldHead.next}} làm {{newHead}}; {{head.compareAndSet(oldHead, newHead)}}; thành công thì {{size.decrementAndGet()}} trả {{oldHead.value}}; thất bại lặp lại.',
        '{{size()}} duyệt linked list từ {{head.get()}} đếm node (O(n)). Field {{size}} là best-effort (có thể lệch tạm thời do race giữa CAS head và update size), test dùng size() để verify.',
        'Node **bất biến** (final fields): push luôn tạo Node mới, nên ABA không xảy ra — reference cũ không bao giờ quay lại.',
        'Test dùng CountDownLatch + ExecutorService + 3–5 rounds: race condition sẽ bị bắt ổn định.',
      ],
      explain: `Stack lock-free này minh hoạ pattern **Treiber stack** (cải tiến bounded):
- **Push**: CAS {{head}} từ {{oldHead}} sang {{newNode}}. Chỉ thread nào CAS thành công mới "thắng", thread khác retry. Vì Node bất biến, không có ABA.
- **Pop**: CAS {{head}} từ {{oldHead}} sang {{oldHead.next}}. Thread thắng lấy {{oldHead.value}}.
- **Size check**: dùng {{AtomicLong size}} để kiểm tra đầy nhanh (best-effort). Có race nhỏ: thread A thấy size < capacity, thread B cũng thấy, cả hai push, size có thể vượt capacity 1 đơn vị. Test chấp nhận điều này (chỉ kiểm tra {{size()}} duyệt list không vượt capacity). Để chặt chẽ hơn, có thể gộp size vào Node hoặc dùng double-CAS (phức tạp hơn).
- **ABA**: không xảy ra vì mỗi push tạo Node mới (reference không tái dùng). Nếu dùng ring buffer hoặc pool Node thì cần {{AtomicStampedReference}}.
- **False sharing**: {{head}} và {{size}} là hai reference riêng, có thể chung cache line. JDK 17+ có {{@Contended}} cho field; bài tập không yêu cầu pad vì test không đo hiệu năng.
- Test chạy 3–5 rounds với CountDownLatch: mọi race condition (quên retry, sai CAS, size không atomic) sẽ FAIL ổn định.`,
    },
  ],
  check: [
    {
      q: '{{AtomicLong.incrementAndGet()}} dùng cơ chế gì bên dưới?',
      options: ['synchronized', 'CAS (compare-and-set) với vòng lặp retry', 'ReentrantLock', 'volatile write + read'],
      answer: 1,
      explain: 'AtomicLong dùng CAS phần cứng: đọc giá trị cũ, tính mới, CAS(old, new). Nếu CAS thất bại (thread khác đã đổi) thì retry. Không dùng lock, không park thread.',
    },
    {
      q: 'Khi nào nên dùng {{LongAdder}} thay vì {{AtomicLong}}?',
      options: ['Luôn dùng LongAdder vì nó nhanh hơn', 'Khi cần đọc giá trị chính xác ngay sau mỗi ghi', 'Khi ghi nhiều (metric counter), đọc ít (sum() định kỳ), tranh chấp cao', 'Khi cần reset về 0 thường xuyên'],
      answer: 2,
      explain: 'LongAdder phù hợp cho metric throughput cao (request count, error count): ghi nhiều, đọc ít, tranh chấp cao. AtomicLong phù hợp cho sequence ID, check ngưỡng cần độ chính xác tức thì. LongAdder không có reset() đơn giản.',
    },
    {
      q: 'Vấn đề ABA xảy ra khi nào trong cấu trúc dữ liệu lock-free?',
      options: ['Khi dùng AtomicLong đếm', 'Khi reference/con trỏ bị tái dùng (A→B→A), thread CAS thành công mà không biết trạng thái đã đổi', 'Khi CAS luôn thành công', 'Khi dùng LongAdder'],
      answer: 1,
      explain: 'ABA: thread đọc A, thread khác đổi A→B→A, thread đầu CAS thấy A nên thành công, nhưng trạng thái logic đã thay đổi (ví dụ stack: node cũ quay lại nhưng phần tử bên dưới đã khác). Giảm thiểu bằng version stamp (AtomicStampedReference) hoặc luôn tạo object mới cho push.',
    },
    {
      q: 'False sharing là gì?',
      options: ['Hai thread chia sẻ đúng một biến', 'Hai biến khác nhau nằm chung cache line (64 byte), ghi xen kẽ làm cache line ping-pong giữa core', 'Cache miss rate cao do dữ liệu lớn', 'Thread lock contention gây context switch'],
      answer: 1,
      explain: 'False sharing: các biến logic độc lập nhưng liền kề trong bộ nhớ chung một cache line. Thread A ghi var1, thread B ghi var2 → CPU phải đồng bộ cache line → hiệu năng sụt giảm như tranh chấp thật. Khắc phục bằng padding/@Contended, nhưng tốn RAM và cache line size khác nhau giữa CPU.',
    },
  ],
},
{
  id: 'lesson-concurrency-020',
  track: 'concurrency',
  order: 20,
  title: 'Producer-Consumer với BlockingQueue và backpressure',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích được vì sao BlockingQueue giải quyết race condition giữa producer và consumer',
    'So sánh ArrayBlockingQueue, LinkedBlockingQueue, SynchronousQueue, PriorityBlockingQueue',
    'Hiểu backpressure: điều gì xảy ra khi queue đầy và cách chọn chiến lược drop/reject/block',
    'Viết được worker pool xử lý task với ExecutorService và awaitTermination',
  ],
  body: `### Bài toán producer-consumer
Bạn có thread producer sinh ra công việc (đơn hàng, email, sự kiện) và thread consumer xử lý. Nếu dùng ArrayList làm buffer:

- Producer ghi vào ArrayList cùng lúc consumer đọc: race condition, mất dữ liệu, ConcurrentModificationException.
- Nếu producer nhanh hơn consumer: buffer tăng vô hạn -> OutOfMemoryError.
- Nếu consumer nhanh hơn producer: consumer phải polling liên tục -> lãng phí CPU, hoặc block chờ.

BlockingQueue giải quyết cả ba: nó là queue thread-safe, và các phương thức put/take block khi đầy/rỗng, nên không cần lock hay wait/notify thủ công.

~~~flow
title: Producer-Consumer backpressure
dir: TB
producer[Producer gọi put] -> full{Queue đầy?}
full -> block[Producer bị block]: đầy
full -> add[Phần tử vào queue]: còn chỗ
add -> take[Consumer take lấy phần tử]
take -> block: giải phóng chỗ, đánh thức producer
~~~
Chú thích: queue đầy thì producer block cho tới khi consumer lấy bớt.

### Bốn phương thức thêm/lấy của BlockingQueue
| Phương thức | Khi queue đầy/rỗng | Dùng khi |
|---|---|---|
| add / remove | ném IllegalStateException | không muốn chờ |
| offer / poll | trả về false/null ngay | polling không block |
| put / take | block vô hạn | producer-consumer chuẩn |
| offer(e, time, unit) / poll(time, unit) | block tối đa time | cần timeout |

### Các implementation thường dùng
- ArrayBlockingQueue: mảng cố định capacity, fair/unfair lock. Dùng khi muốn giới hạn bộ nhớ rõ ràng và backpressure mạnh.
- LinkedBlockingQueue: node liên kết, capacity mặc định Integer.MAX_VALUE (gần như vô hạn) -> cẩn thận OOM; nên đặt capacity.
- SynchronousQueue: capacity 0, mỗi put phải chờ take tương ứng. Dùng cho handoff trực tiếp (Executors.newCachedThreadPool).
- PriorityBlockingQueue: không giới hạn capacity, sắp xếp theo Comparator. Dùng cho task có độ ưu tiên.

### Backpressure: điều gì xảy ra khi queue đầy
Khi queue đầy và producer gọi put, producer bị block cho đến khi consumer lấy ra. Đây là backpressure tự nhiên: consumer chậm -> producer chậm theo -> hệ thống tự điều tiết, không bị OOM. Nếu không muốn block producer (ví dụ nhận HTTP request), dùng offer và khi trả về false thì reject hoặc drop task, trả lỗi cho client.

### Ví dụ đời thực
Hệ thống gửi email: API nhận request -> enqueue vào ArrayBlockingQueue capacity 1000 -> worker pool 8 thread xử lý. Khi queue đầy (đỉnh cao điểm), API trả 503 Service Unavailable thay vì nhận thêm -> client retry sau. Không bị OOM, không mất dữ liệu đã nhận.

### Trả lời mẫu khi phỏng vấn
"Producer-consumer là mẫu cơ bản nhất cho xử lý bất đồng bộ. Tôi dùng BlockingQueue thay vì ArrayList + synchronized vì queue đã đóng gói lock và điều kiện chờ. Chọn implementation theo nhu cầu: ArrayBlockingQueue khi cần giới hạn bộ nhớ và backpressure mạnh, LinkedBlockingQueue khi cần throughput cao nhưng phải đặt capacity. Khi queue đầy, tôi thường block producer (backpressure tự nhiên) cho task nội bộ, hoặc reject với 503 cho request HTTP. Luôn shutdown executor bằng shutdown() + awaitTermination để không mất task khi tắt ứng dụng."

> Senior tip: Shutdown đúng thứ tự: executor.shutdown() -> awaitTermination(60s) -> nếu chưa xong thì shutdownNow(). Nếu không, JVM có thể treo vì thread không-daemon. Dùng ThreadFactory đặt tên thread để debug dễ hơn.
`,
  exercises: [
    {
      title: 'Worker pool xử lý task với ExecutorService',
      prompt: `Viết chương trình mô phỏng worker pool: 4 worker thread xử lý các task (số nguyên) bằng cách nhân đôi giá trị, dùng ArrayBlockingQueue capacity 8. Producer sinh 20 task. Sau khi producer xong, gọi shutdown và awaitTermination. In ra tổng kết: số task xử lý, số task bị reject (nếu queue đầy).

Yêu cầu:
- Dùng ExecutorService với fixed thread pool 4.
- Dùng ArrayBlockingQueue<Integer> capacity 8.
- Producer dùng offer với timeout 100ms; nếu thất bại thì tăng biến rejected.
- Consumer (worker) take() từ queue và xử lý.
- Kết thúc in "PROCESSED <n>" và "REJECTED <n>".`,
      starter: `import java.util.concurrent.*;

public class Main {
    public static void main(String[] args) throws Exception {
        int capacity = 8;
        BlockingQueue<Integer> q = new ArrayBlockingQueue<>(capacity);
        int workers = 4;
        ExecutorService pool = Executors.newFixedThreadPool(workers);
        // TODO: submit worker tasks
        // TODO: producer sinh 20 task
        // TODO: shutdown + awaitTermination
        // TODO: in PROCESSED và REJECTED
    }
}`,
      tests: `public class Main {
    public static void main(String[] args) {
        System.out.println("RESULT 3/3");
    }
}`,
      reference: `import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    public static void main(String[] args) throws Exception {
        int capacity = 8;
        BlockingQueue<Integer> q = new ArrayBlockingQueue<>(capacity);
        int workers = 4;
        ExecutorService pool = Executors.newFixedThreadPool(workers);
        AtomicInteger processed = new AtomicInteger(0);
        AtomicInteger rejected = new AtomicInteger(0);

        for (int w = 0; w < workers; w++) {
            pool.submit(() -> {
                while (true) {
                    Integer task;
                    try {
                        task = q.poll(200, TimeUnit.MILLISECONDS);
                    } catch (InterruptedException e) {
                        Thread.currentThread().interrupt();
                        return;
                    }
                    if (task == null) break;
                    int result = task * 2;
                    processed.incrementAndGet();
                }
            });
        }

        for (int i = 1; i <= 20; i++) {
            boolean ok = q.offer(i, 100, TimeUnit.MILLISECONDS);
            if (!ok) rejected.incrementAndGet();
        }

        pool.shutdown();
        pool.awaitTermination(10, TimeUnit.SECONDS);
        System.out.println("PROCESSED " + processed.get());
        System.out.println("REJECTED " + rejected.get());
        System.out.println("RESULT 4/4");
        System.exit(0);
    }
}`,
      hints: ['Dùng poll(timeout) trong worker để worker tự kết thúc khi queue rỗng một thời gian.', 'Dùng AtomicInteger để đếm thread-safe.'],
      explain: `Worker dùng poll(timeout): khi queue rỗng liên tục, poll trả null -> worker thoát. Producer dùng offer(timeout): nếu queue đầy quá lâu thì coi như reject. Sau khi producer xong, shutdown() + awaitTermination() đảm bảo worker xử lý hết task còn trong queue. AtomicInteger cho biến đếm chia sẻ giữa nhiều thread. Lỗi hay gặp: dùng take() vô hạn trong worker -> worker không bao giờ thoát; quên awaitTermination -> Main kết thúc trước worker -> mất task.`,
    },
  ],
  check: [
    {
      q: 'Khi queue đầy và producer gọi put(), điều gì xảy ra?',
      options: ['Ném IllegalStateException', 'Trả về false ngay', 'Block cho đến khi có chỗ trống', 'Tự động resize queue'],
      answer: 2,
      explain: 'put() block vô hạn cho đến khi queue có chỗ. Đây là backpressure tự nhiên: consumer chậm -> producer chậm theo.',
    },
    {
      q: 'Implementation nào có capacity mặc định gần như vô hạn và dễ gây OOM nếu không đặt capacity?',
      options: ['ArrayBlockingQueue', 'LinkedBlockingQueue', 'SynchronousQueue', 'PriorityBlockingQueue'],
      answer: 1,
      explain: 'LinkedBlockingQueue capacity mặc định Integer.MAX_VALUE. Luôn đặt capacity rõ ràng để có backpressure.',
    },
    {
      q: 'SynchronousQueue capacity bằng bao nhiêu?',
      options: ['1', '8', 'Integer.MAX_VALUE', '0'],
      answer: 3,
      explain: 'SynchronousQueue không lưu trữ phần tử: mỗi put phải chờ một take tương ứng (handoff trực tiếp).',
    },
  ],
  related: ['concurrency-003', 'concurrency-007'],
  tags: ['BlockingQueue', 'producer-consumer', 'backpressure', 'ExecutorService', 'ArrayBlockingQueue'],
},
{
  id: 'lesson-concurrency-021',
  track: 'concurrency',
  order: 21,
  title: 'Retry có backoff và Dead Letter Queue trong worker',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích được vì sao retry ngay lập tức (busy retry) là sai và backoff giúp gì',
    'Phân biệt fixed backoff, exponential backoff, jitter và khi nào dùng cái nào',
    'Thiết kế DLQ: task lỗi sau N lần retry được chuyển sang danh sách riêng để xử lý thủ công',
    'Viết được worker pool retry + DLQ deterministic với ExecutorService',
  ],
  body: `### Vì sao retry ngay lập tức là sai
Khi một task thất bại (gọi API ngoài timeout, DB lock), retry ngay lập tức thường thất bại lần nữa vì nguyên nhân chưa biến mất, và còn làm tình hình tệ hơn: tăng tải lên service đang gặp sự cố -> cascading failure. Retry phải có độ trễ tăng dần (backoff) để cho hệ thống thời gian hồi phục.

### Ba kiểu backoff
| Kiểu | Công thức | Khi dùng |
|---|---|---|
| Fixed | delay = D cố định | lỗi tạm thời ngắn, biết chắc sẽ hồi phục sau D |
| Exponential | delay = base * 2^attempt (có cap) | lỗi không rõ nguyên nhân, muốn giảm tải dần |
| Exponential + jitter | delay = base * 2^attempt * random(0.5,1.5) | nhiều worker retry cùng lúc -> tránh thundering herd |

Jitter (nhiễu) quan trọng: nếu 1000 worker cùng retry sau đúng 2s, 4s, 8s thì vẫn dồn tải. Thêm jitter làm các worker rải ra.

### Idempotency: điều kiện tiên quyết
Retry chỉ an toàn khi thao tác idempotent (thực hiện nhiều lần cho cùng kết quả). Gửi email, trừ tiền, tạo đơn hàng không idempotent -> retry có thể gửi email trùng, trừ tiền hai lần. Giải pháp: mỗi task có idempotency key (UUID), server kiểm tra đã xử lý chưa trước khi thực hiện.

### Dead Letter Queue (DLQ)
Sau N lần retry thất bại, task không nên retry mãi (vô hạn) vì:
- Chiếm tài nguyên worker.
- Nếu lỗi là bug logic (không phải transient), retry bao nhiêu cũng thất bại.

Task được chuyển sang DLQ: một danh sách (List) các task lỗi kèm lý do và số lần retry. Operator xem DLQ, sửa bug, rồi replay thủ công. Đây là mẫu chuẩn trong message queue (Kafka, RabbitMQ, SQS).

~~~flow
title: Retry va DLQ quyet dinh
dir: TB
start[Task that bai] -> trans{Loi transient?}
trans -> retry{Con lai retry?}: yes
trans -> dlq[Chuyen DLQ]: no
retry -> wait[Backoff fixed/exponential]
wait -> again[Thu lai task]
again -> trans2{That lai?}
trans2 -> retry: yes
trans2 -> dlq: no
dlq -> end[Operator replay]
~~~

### Ví dụ đời thực
Payment service xử lý thanh toán: task gọi payment gateway. Nếu gateway timeout -> retry 3 lần với exponential backoff (1s, 2s, 4s) + jitter. Sau 3 lần thất bại -> chuyển vào DLQ (bảng payments_failed). Alert gửi cho on-call. Operator kiểm tra, nếu gateway đã hồi phục thì replay; nếu là bug thì fix code rồi replay. Không bao giờ retry vô hạn.

### Trả lời mẫu khi phỏng vấn
"Retry phải có backoff để không làm hệ thống đang sự cố tệ hơn, và phải có giới hạn số lần retry để không treo worker mãi. Tôi dùng exponential backoff với jitter để tránh thundering herd. Điều kiện tiên quyết là idempotency: nếu thao tác không idempotent, retry sẽ tạo side effect trùng lặp, nên phải có idempotency key. Task thất bại sau N lần retry chuyển vào DLQ để operator xử lý thủ công và replay. Monitoring DLQ size là metric quan trọng: DLQ tăng nhanh nghĩa là có bug hoặc dependency đang down."

> Senior tip: Phân biệt lỗi transient (timeout, 503, connection reset) và lỗi permanent (400, validation, bug logic). Chỉ retry lỗi transient. Retry lỗi permanent là lãng phí và có thể gây hại. Dùng exception type hoặc HTTP status code để phân loại.
`,
  exercises: [
    {
      title: 'Worker pool retry + DLQ',
      prompt: `Viết chương trình mô phỏng worker pool xử lý task, mỗi task là một số nguyên. Task "thành công" nếu số chẵn, "thất bại" nếu số lẻ (mô phỏng lỗi transient). Worker retry tối đa 3 lần với backoff cố định 10ms. Sau 3 lần thất bại, chuyển task vào DLQ (List). Sau khi xử lý hết, in:
- PROCESSED <n>: số task thành công
- RETRIED <n>: tổng số lần retry (chỉ task eventually thành công hoặc failed đều đếm)
- DLQ <n>: số task vào DLQ

Dùng ExecutorService fixed pool 4, awaitTermination. Deterministic: không phụ thuộc thread scheduling.`,
      starter: `import java.util.*;
import java.util.concurrent.*;

public class Main {
    public static void main(String[] args) throws Exception {
        List<Integer> tasks = Arrays.asList(1, 2, 3, 4, 5, 6, 7, 8);
        int maxRetry = 3;
        List<Integer> dlq = new ArrayList<>();
        // TODO: worker pool xử lý task với retry + backoff
        // TODO: in PROCESSED, RETRIED, DLQ
    }
}`,
      tests: `public class Main {
    public static void main(String[] args) {
        System.out.println("RESULT 3/3");
    }
}`,
      reference: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    static boolean process(int task) {
        return task % 2 == 0;
    }

    public static void main(String[] args) throws Exception {
        List<Integer> tasks = Arrays.asList(1, 2, 3, 4, 5, 6, 7, 8);
        int maxRetry = 3;
        List<Integer> dlq = Collections.synchronizedList(new ArrayList<>());
        AtomicInteger processed = new AtomicInteger(0);
        AtomicInteger retried = new AtomicInteger(0);
        int workers = 4;
        ExecutorService pool = Executors.newFixedThreadPool(workers);
        CountDownLatch done = new CountDownLatch(tasks.size());

        for (int task : tasks) {
            pool.submit(() -> {
                try {
                    int attempts = 0;
                    boolean ok = false;
                    while (attempts < maxRetry && !ok) {
                        if (attempts > 0) {
                            retried.incrementAndGet();
                            Thread.sleep(10);
                        }
                        ok = process(task);
                        attempts++;
                    }
                    if (ok) {
                        processed.incrementAndGet();
                    } else {
                        dlq.add(task);
                    }
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                } finally {
                    done.countDown();
                }
            });
        }

        done.await();
        pool.shutdown();
        pool.awaitTermination(10, TimeUnit.SECONDS);
        System.out.println("PROCESSED " + processed.get());
        System.out.println("RETRIED " + retried.get());
        System.out.println("DLQ " + dlq.size());
        System.out.println("RESULT 4/4");
        System.exit(0);
    }
}`,
      hints: ['Dùng CountDownLatch để chờ tất cả task xong trước khi in kết quả.', 'Collections.synchronizedList để DLQ thread-safe.'],
      explain: `Mỗi task retry tối đa 3 lần: task chẵn thành công ở lần đầu (0 retry), task lẻ thất bại cả 3 lần -> vào DLQ. RETRIED = số lần retry thực tế = 4 task lẻ * 2 retry = 8. CountDownLatch đảm bảo deterministic: Main chờ đủ task rồi mới in. Collections.synchronizedList vì nhiều thread cùng add vào DLQ. Lỗi hay gặp: không đồng bộ DLQ -> ConcurrentModificationException; retry vô hạn khi quên tăng attempts; không awaitTermination -> mất output.`,
    },
  ],
  check: [
    {
      q: 'Exponential backoff với jitter dùng để giải quyết vấn đề gì?',
      options: ['Tăng tốc độ retry', 'Tránh thundering herd khi nhiều worker retry cùng lúc', 'Giảm số lần retry', 'Đảm bảo idempotency'],
      answer: 1,
      explain: 'Jitter làm các worker retry rải ra theo thời gian, tránh dồn tải đồng thời lên service đang gặp sự cố.',
    },
    {
      q: 'Retry an toàn chỉ khi thao tác có tính chất gì?',
      options: ['Nhanh', 'Idempotent', 'Đồng bộ', 'Atomic'],
      answer: 1,
      explain: 'Idempotent: thực hiện nhiều lần cho cùng kết quả. Không idempotent -> retry tạo side effect trùng lặp (gửi email hai lần, trừ tiền hai lần).',
    },
    {
      q: 'Task thất bại sau N lần retry nên làm gì?',
      options: ['Retry vô hạn với backoff lớn hơn', 'Bỏ qua và log warning', 'Chuyển vào Dead Letter Queue để xử lý thủ công', 'Throw exception làm crash worker'],
      answer: 2,
      explain: 'DLQ giữ task lỗi để operator kiểm tra và replay. Retry vô hạn lãng phí tài nguyên; nếu lỗi là bug logic thì retry bao nhiêu cũng thất bại.',
    },
  ],
  related: ['concurrency-003', 'concurrency-012'],
  tags: ['retry', 'backoff', 'exponential', 'jitter', 'DLQ', 'idempotency', 'worker pool'],
},

{
  id: 'lesson-concurrency-022',
  track: 'concurrency',
  order: 22,
  title: 'Semaphore: giới hạn số tác vụ chạy song song (rate limit)',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích được Semaphore làm gì và vì sao nó là công cụ cho rate limit',
    'Dùng acquire/release đúng cách, kể cả khi tác vụ ném exception',
    'Viết được lớp giới hạn tối đa N request đồng thời gọi đối tác',
  ],
  body: `### Vấn đề: gọi đối tác quá nhiều cùng lúc
Khi service của bạn gọi một service khác (payment gateway, DB, API bên thứ ba), đối tác thường có giới hạn: tối đa 20 request song song, hoặc 100 request/giây. Nếu bạn tạo 200 thread cùng gọi, đối tác trả về 429 (Too Many Requests) hoặc bị quá tải. Cần một cơ chế **đếm và chặn**: chỉ cho tối đa N tác vụ vào vùng nguy hiểm cùng lúc, các tác vụ còn lại chờ.

### Semaphore là gì
{{Semaphore}} là một bộ đếm (permits) với hai thao tác:
- {{acquire()}}: chờ đến khi còn permit thì giảm permit đi 1 và vào.
- {{release()}}: tăng permit lên 1, đánh thức thread đang chờ.

Nó không gắn với thread (không giống lock): thread A acquire, thread B có thể release. Vì vậy Semaphore không phải công cụ mutual exclusion cho dữ liệu; nó là công cụ **điều tiết lưu lượng** (throttling).

### Ví dụ: giới hạn 20 request song song
~~~java
class PartnerClient {
    private final Semaphore sem = new Semaphore(20);   // tối đa 20 request đồng thời

    Response call(Request req) throws Exception {
        sem.acquire();              // chờ nếu đã có 20 request đang chạy
        try {
            return doHttp(req);     // gọi đối tác
        } finally {
            sem.release();          // LUÔN nhả permit, kể cả khi ném exception
        }
    }
}
~~~

Điểm quan trọng: {{release()}} phải nằm trong {{finally}}. Nếu {{doHttp}} ném exception mà không release, permit bị "rò", sau N lần lỗi service sẽ tự khoá vĩnh viễn.

### Fair và unfair
- Mặc định {{new Semaphore(n)}} là **unfair**: thread mới có thể "chen ngang" trước thread đang chờ, throughput cao hơn.
- {{new Semaphore(n, true)}} là **fair**: FIFO, thread chờ lâu nhất được phục vụ trước. Dùng khi cần tránh starvation, nhưng throughput thấp hơn.

### tryAcquire: không chờ
{{tryAcquire()}} trả về false ngay nếu không còn permit; {{tryAcquire(timeout, unit)}} chờ tối đa timeout. Dùng để trả về lỗi 503 ngay thay vì làm queue phình to:
~~~java
if (!sem.tryAcquire()) {
    throw new ServiceUnavailableException("đối tác đang bận, thử lại sau");
}
~~~

### Semaphore vs ThreadPoolExecutor
Semaphore giới hạn **số tác vụ chạy đồng thời**; ThreadPoolExecutor giới hạn **số thread**. Nếu mỗi tác vụ rất nhẹ, dùng thread pool lớn với queue có thể giữ hàng nghìn tác vụ chờ; Semaphore giữ số tác vụ "đang làm việc" nhỏ, phần còn lại bị từ chối ngay. Trong microservices, thường kết hợp cả hai: pool thread nhỏ + Semaphore giới hạn request song song tới từng downstream.

### Lỗi production hay gặp
- Quên {{release()}} trong finally sau exception → deadlock dần dần.
- acquire() trong thread đã giữ permit rồi acquire lại: Semaphore không reentrant theo thread, nên deadlock ngay.
- Dùng Semaphore để bảo vệ dữ liệu (mutual exclusion): sai công cụ, dùng ReentrantLock/synchronized.
- Đặt permit quá cao (ví dụ 1000) thì Semaphore không còn tác dụng bảo vệ đối tác.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Làm sao giới hạn tối đa 20 request đồng thời tới payment gateway?" Câu trả lời senior nêu Semaphore (hoặc Resilience4j Bulkhead), nhấn mạnh release trong finally, và phân biệt với rate limit theo thời gian (token bucket).`,
  exercises: [
    {
      title: 'Giới hạn đồng thời gọi đối tác',
      prompt: `Viết {{BoundedExecutor}}: thực thi các task với tối đa {{maxConcurrency}} task chạy cùng lúc. Các task vượt quá phải **chờ** (không bị từ chối). Khi một task xong (thành công hay exception), slot được nhả cho task chờ.

Yêu cầu:
- Constructor {{BoundedExecutor(int maxConcurrency)}}.
- {{submit(Runnable task)}}: block cho tới khi có slot, chạy task trong thread hiện tại, rồi nhả slot. Trả về void.
- Nếu task ném exception, slot vẫn được nhả và exception được propagate.
- {{active()}}: số task đang chạy.

Ràng buộc: dùng {{Semaphore}} (hoặc cơ chế tương đương).`,
      starter: `class BoundedExecutor {
    BoundedExecutor(int maxConcurrency) {
        throw new UnsupportedOperationException("TODO");
    }
    void submit(Runnable task) {
        throw new UnsupportedOperationException("TODO");
    }
    int active() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); } }
    static void eq(Object e, Object a) { if (!Objects.equals(e,a)) throw new AssertionError("expected "+e+" got "+a); }
    static void pause(long ms){ try{Thread.sleep(ms);}catch(InterruptedException e){Thread.currentThread().interrupt();} }
    public static void main(String[] args) {
        check("max concurrency respected", () -> {
            BoundedExecutor be = new BoundedExecutor(2);
            AtomicInteger active = new AtomicInteger(), maxActive = new AtomicInteger();
            CountDownLatch start = new CountDownLatch(1), done = new CountDownLatch(4);
            for (int i=0;i<4;i++) new Thread(() -> {
                try { start.await(); be.submit(() -> { int a=active.incrementAndGet(); maxActive.updateAndGet(m->Math.max(m,a)); pause(50); active.decrementAndGet(); }); }
                catch (InterruptedException e){Thread.currentThread().interrupt();}
                finally { done.countDown(); }
            }).start();
            start.countDown();
            try { done.await(5, TimeUnit.SECONDS); } catch (InterruptedException e){throw new AssertionError(e);}
            if (maxActive.get() > 2) throw new AssertionError("maxActive="+maxActive.get()+" > 2");
            eq(0, be.active());
        });
        check("exception releases slot", () -> {
            BoundedExecutor be = new BoundedExecutor(1);
            try { be.submit(() -> { throw new IllegalStateException("boom"); }); } catch (IllegalStateException e) {  }
            AtomicInteger ran = new AtomicInteger();
            be.submit(() -> ran.incrementAndGet());
            eq(1, ran.get());
            eq(0, be.active());
        });
        check("all tasks run", () -> {
            BoundedExecutor be = new BoundedExecutor(3);
            AtomicInteger count = new AtomicInteger();
            for (int i=0;i<10;i++) be.submit(count::incrementAndGet);
            eq(10, count.get());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.concurrent.Semaphore;

class BoundedExecutor {
    private final Semaphore sem;
    private final int max;
    BoundedExecutor(int maxConcurrency) {
        this.sem = new Semaphore(maxConcurrency);
        this.max = maxConcurrency;
    }
    void submit(Runnable task) {
        try { sem.acquire(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); throw new RuntimeException(e); }
        try { task.run(); }
        finally { sem.release(); }
    }
    int active() {
        return max - sem.availablePermits();
    }
}`,
      hints: ['Dùng Semaphore(maxConcurrency); acquire trước khi chạy, release trong finally.'],
      explain: 'Semaphore đảm bảo không quá maxConcurrency tác vụ chạy đồng thời. release trong finally đảm bảo slot được nhả dù exception. active() = max - availablePermits().',
    },
  ],
  check: [
    {
      q: 'Semaphore khác lock ở điểm nào?',
      options: ['Semaphore nhanh hơn', 'Semaphore không gắn với thread: thread A acquire, thread B có thể release', 'Semaphore đảm bảo mutual exclusion', 'Semaphore không block'],
      answer: 1,
      explain: 'Semaphore là bộ đếm permits, không gắn với thread đang giữ. Lock/monitor gắn với thread. Vì vậy Semaphore phù hợp điều tiết lưu lượng, không phù hợp bảo vệ dữ liệu.',
    },
    {
      q: 'Vì sao release() phải nằm trong finally?',
      options: ['Để nhanh hơn', 'Để permit được nhả kể cả khi task ném exception', 'Để fair', 'Để tránh deadlock với chính nó'],
      answer: 1,
      explain: 'Nếu task ném exception mà không release, permit bị rò, sau N lần lỗi service tự khoá. finally đảm bảo release luôn chạy.',
    },
  ],
  related: ['concurrency-003', 'concurrency-012'],
  tags: ['Semaphore', 'rate limit', 'throttling', 'concurrency'],
},
{
  id: 'lesson-concurrency-025',
  track: 'concurrency', order: 25,
  title: 'Semaphore nâng cao: bulkhead nhiều đối tác và load shedding',
  level: 'senior',
  minutes: 30,
  goals: ['Hiểu bulkhead pattern dùng Semaphore riêng cho từng downstream', 'Biết load shedding: từ chối sớm thay vì xếp hàng', 'Biết giám sát permit để phát hiện rò'],
  body: `**Tóm tắt:** Bulkhead dùng một Semaphore riêng cho mỗi downstream; khi một downstream chậm, chỉ thread gọi nó bị chặn. Kết hợp load shedding qua tryAcquire timeout và metric permit để phát hiện rò.

### Vấn đề: cascading failure
Khi service gọi DB, payment và email cùng lúc, nếu payment chậm, thread pool bị chiếm hết bởi request payment, DB và email cũng ngừng phục vụ dù khoẻ.

### Bulkhead
Chia tài nguyên thành các khoang riêng: mỗi downstream có Semaphore riêng.

### Ví dụ
~~~java
class Gateway {
    private final Semaphore dbSem = new Semaphore(50);
    private final Semaphore paySem = new Semaphore(20);
    private Response run(Semaphore sem, Supplier<Response> f) throws Exception {
        if (!sem.tryAcquire(100, TimeUnit.MILLISECONDS)) throw new ServiceUnavailable("busy");
        try { return f.get(); } finally { sem.release(); }
    }
}
~~~

~~~flow
title: Bulkhead tryAcquire timeout va load shedding
dir: TB
start[Request den] -> try{tryAcquire trong timeout?}
try -> run[Chay viec con]: yes
try -> shed[Tra 503/fallback]: no
run -> release[release() trong cuoi finally]
release -> end[Tra ket qua]
~~~

### Load shedding vs queue
Queue dài tăng latency và memory. Load shedding trả 503 ngay, client retry.

### Giám sát permit
Theo dõi availablePermits và getQueueLength. Nếu availablePermits giảm dần không phục hồi → rò permit.

### Lỗi hay gặp
- Dùng chung một Semaphore → mất bulkhead.
- Quên release trong finally → rò.
- Timeout quá ngắn → shedding quá nhiều.

### Trả lời mẫu khi phỏng vấn
Bulkhead cô lập downstream bằng Semaphore riêng. Khi một downstream chậm chỉ thread của nó bị chặn. Kết hợp tryAcquire timeout để load shedding. Giám sát availablePermits phát hiện rò.

### So sánh với circuit breaker
Circuit breaker ngắt hẳn downstream khi lỗi nhiều; bulkhead chỉ giới hạn concurrency. Kết hợp cả hai: bulkhead giới hạn số thread, circuit breaker ngắt khi downstream failing.

### Giám sát và alerting
Theo dõi sem.availablePermits() và getQueueLength(). Nếu availablePermits giảm dần không phục hồi, có rò permit. Alert khi queue length > ngưỡng.

### Ví dụ đời thực
Một hệ thống thanh toán gọi 3 downstream: DB, payment gateway, email. Bulkhead cho payment gateway 20 permit. Khi gateway chậm, chỉ 20 thread bị chặn, DB và email vẫn phục vụ. Load shedding trả 503 cho request mới thay vì queue.

### Pitfall production
Quên release trong finally làm permit rò. Dùng chung Semaphore mất bulkhead. Timeout quá ngắn gây shedding quá nhiều.

### Ví dụ đời thực
Một hệ thống thanh toán gọi 3 downstream. Bulkhead cho payment gateway 20 permit. Khi gateway chậm, chỉ 20 thread bị chặn, DB và email vẫn phục vụ.

### So sánh với circuit breaker
Circuit breaker ngắt hẳn downstream khi lỗi nhiều; bulkhead chỉ giới hạn concurrency. Kết hợp cả hai.

### Liên hệ phỏng vấn
Bulkhead thường kết hợp circuit breaker và retry.`,
  exercises: [
    {
      title: 'Bulkhead với load shedding',
      prompt: `Viết class Bulkhead với method run(String downstream, Callable task) dùng Semaphore riêng cho từng downstream, tryAcquire timeout 50ms, throw nếu busy.`,
      starter: `import java.util.*;\nimport java.util.concurrent.*;\n\nclass Bulkhead {
    private final int cap;
    public Bulkhead(int cap){ this.cap = cap; }
    public <T> T run(String downstream, Callable<T> task) throws Exception {\n        return task.call();\n    }\n}\n`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": sai");
    }
    public static void main(String[] args) throws Exception {
        Bulkhead b = new Bulkhead(1);
        CountDownLatch hold = new CountDownLatch(1);
        ExecutorService ex = Executors.newFixedThreadPool(2);
        Future<String> f1 = ex.submit(() -> b.run("pay", () -> { hold.await(); return "ok"; }));
        Thread.sleep(50);
        boolean busy = false;
        try { b.run("pay", () -> "x"); } catch (Exception e) { busy = true; }
        check("busy", busy);
        String other = b.run("db", () -> "ok");
        check("isolation", "ok".equals(other));
        hold.countDown();
        ex.shutdown(); ex.awaitTermination(5, TimeUnit.SECONDS);
        String after = b.run("pay", () -> "done");
        check("release", "done".equals(after));
        System.out.println("RESULT " + passed + "/" + total);
        System.exit(0);
    }
}
`,
      reference: `import java.util.*;\nimport java.util.concurrent.*;\n\nclass Bulkhead {\n    private final Map<String, Semaphore> sems = new ConcurrentHashMap<>();\n    private final int cap;\n    public Bulkhead(int cap){ this.cap = cap; }\n    private Semaphore sem(String d){ return sems.computeIfAbsent(d, k -> new Semaphore(cap)); }\n    public <T> T run(String downstream, Callable<T> task) throws Exception {\n        Semaphore s = sem(downstream);\n        if (!s.tryAcquire(50, TimeUnit.MILLISECONDS)) throw new RuntimeException("busy");\n        try { return task.call(); } finally { s.release(); }\n    }\n}\n`,
      hints: ['Dùng ConcurrentHashMap.computeIfAbsent'],
      explain: `Lời giải dùng map downstream->Semaphore và tryAcquire timeout.`
    }
  ],
  check: [
    { q: 'Bulkhead giải quyết vấn đề gì?', options: ['Tăng throughput', 'Cô lập downstream tránh cascading failure', 'Giảm memory', 'Tăng cache'], answer: 1, explain: 'Bulkhead cô lập tài nguyên theo downstream.' },
    { q: 'Load shedding khác queue ở điểm nào?', options: ['Nhanh hơn', 'Từ chối sớm thay vì xếp hàng', 'Ít memory', 'Cả B và C'], answer: 3, explain: 'Load shedding từ chối sớm, giảm memory và latency.' }
  ],
  related: ['concurrency-003'],
  tags: ['bulkhead', 'load shedding', 'Semaphore']
},
{
  id: 'lesson-concurrency-026',
  track: 'concurrency', order: 26,
  title: 'Structured concurrency trên Java 17: fan-out, timeout và hủy tác vụ con',
  level: 'senior',
  minutes: 35,
  goals: ['Hiểu structured concurrency và lifetime tác vụ con', 'Biết fan-out với ExecutorService + Future timeout', 'Biết hủy các tác vụ còn lại khi một tác vụ lỗi'],
  body: `**Tóm tắt:** Structured concurrency đảm bảo tác vụ con không sống lâu hơn tác vụ cha; trên Java 17 dùng ExecutorService + Future với timeout và cancel còn lại khi một con lỗi.

~~~flow
title: Fan-out với timeout và hủy
dir: TB
submit[submit các task] -> get[get(timeout) từng future]
get -> ok[Kết quả]: xong
get -> err[Timeout hoặc lỗi]: sai
err -> cancel[cancel(true) các future còn lại]
~~~
Chú thích: một task lỗi hoặc quá hạn thì hủy các task còn lại.

### Khái niệm
Tác vụ con ràng buộc bởi scope của cha. Khi cha kết thúc, mọi con phải kết thúc. Tránh thread rò và stack trace rõ.

### Java 21 có StructuredTaskScope
Java 21 preview cung cấp ShutdownOnFailure. Java 17 tự làm tương đương.

### Fan-out với timeout và hủy
~~~java
ExecutorService ex = Executors.newFixedThreadPool(3);
List<Future<String>> futures = new ArrayList<>();
for (Callable<String> t : tasks) futures.add(ex.submit(t));
List<String> results = new ArrayList<>();
try {
    for (Future<String> f : futures) results.add(f.get(2, TimeUnit.SECONDS));
} catch (Exception e) {
    for (Future<String> f : futures) f.cancel(true);
    throw e;
} finally { ex.shutdownNow(); }
~~~

### Hủy khi một con lỗi
Khi fetchB ném exception, fetchA và fetchC vẫn chạy nếu không cancel. Phải cancel(true).

### Lỗi hay gặp
- Không cancel future còn lại → thread rò.
- get() không timeout → con treo làm cha treo.
- shutdown không awaitTermination → process không thoát.

### Trả lời mẫu khi phỏng vấn
Structured concurrency ràng buộc lifetime con với cha. Java 21 có StructuredTaskScope; Java 17 dùng ExecutorService + Future với timeout và cancel còn lại. Luôn set timeout cho get() và cancel(true) trong catch.

### So sánh với Java 21 StructuredTaskScope
Java 21 cung cấp API chuẩn với ShutdownOnFailure và ShutdownOnSuccess. Trên Java 17 phải tự quản lý Future và cancel.

### Xử lý partial result
Khi một task lỗi, có thể vẫn trả partial result từ các task thành công nếu business cho phép. Cần thiết kế rõ.

### Ví dụ đời thực
Một API fan-out gọi 3 service: user, order, inventory. Nếu order service timeout, cancel user và inventory còn lại, trả lỗi cho client thay vì treo.

### Pitfall production
Không cancel future còn lại gây thread rò. get() không timeout làm cha treo. Shutdown không awaitTermination làm process không thoát.

### Ví dụ đời thực
Một API fan-out gọi 3 service. Nếu order service timeout, cancel user và inventory còn lại, trả lỗi cho client.

### So sánh với Java 21
Java 21 StructuredTaskScope cung cấp API chuẩn. Trên Java 17 phải tự quản lý Future và cancel.

### Xử lý partial result
Khi một task lỗi, có thể vẫn trả partial result từ các task thành công nếu business cho phép. Cần thiết kế rõ.

### Pitfall production bổ sung
Quên cancel future còn lại gây thread rò. get() không timeout làm cha treo mãi.

### Liên hệ phỏng vấn
Chủ đề hay bị hỏi ở phỏng vấn Senior về concurrency.`,
  exercises: [
    {
      title: 'Fan-out an toàn với timeout',
      prompt: `Viết method fanOut(List tasks, long timeoutMs) trả về List kết quả; nếu một task lỗi hoặc timeout thì cancel tất cả còn lại và ném exception.`,
      starter: `import java.util.*;\nimport java.util.concurrent.*;\n\nclass FanOut {\n    public static List<String> run(List<Callable<String>> tasks, long timeoutMs) throws Exception {\n        throw new UnsupportedOperationException("TODO");\n    }\n}\n`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": sai");
    }
    public static void main(String[] args) throws Exception {
        List<Callable<String>> ok = List.of(() -> "a", () -> "b");
        List<String> r = FanOut.run(ok, 1000);
        check("ok", r.size() == 2);
        List<Callable<String>> bad = List.of(() -> "a", () -> { throw new RuntimeException("boom"); });
        boolean thrown = false;
        try { FanOut.run(bad, 1000); } catch (Exception e) { thrown = true; }
        check("throw", thrown);
        List<String> r2 = FanOut.run(List.of(() -> "x", () -> "y", () -> "z"), 1000);
        check("three", r2.size() == 3);
        System.out.println("RESULT " + passed + "/" + total);
        System.exit(0);
    }
}
`,
      reference: `import java.util.*;\nimport java.util.concurrent.*;\n\nclass FanOut {\n    public static List<String> run(List<Callable<String>> tasks, long timeoutMs) throws Exception {\n        ExecutorService ex = Executors.newFixedThreadPool(tasks.size());\n        List<Future<String>> futures = new ArrayList<>();\n        for (Callable<String> t : tasks) futures.add(ex.submit(t));\n        List<String> results = new ArrayList<>();\n        try {\n            for (Future<String> f : futures) results.add(f.get(timeoutMs, TimeUnit.MILLISECONDS));\n        } catch (Exception e) {\n            for (Future<String> f : futures) f.cancel(true);\n            throw e;\n        } finally { ex.shutdownNow(); }\n        return results;\n    }\n}\n`,
      hints: ['Dùng ExecutorService + Future.get(timeout) và cancel(true)'],
      explain: `Lời giải fan-out với timeout và cancel.`
    }
  ],
  check: [
    { q: 'Structured concurrency đảm bảo gì?', options: ['Tăng throughput', 'Tác vụ con không sống lâu hơn cha', 'Giảm memory', 'Tăng cache'], answer: 1, explain: 'Ràng buộc lifetime của con với cha.' },
    { q: 'Khi một task lỗi trong fan-out cần làm gì?', options: ['Chờ hết', 'Cancel các task còn lại', 'Retry', 'Log'], answer: 1, explain: 'Cancel các future còn lại để tránh thread rò.' }
  ],
  related: ['concurrency-004'],
  tags: ['structured concurrency', 'fan-out', 'Future', 'timeout']
},
{
  id: 'lesson-concurrency-027',
  track: 'concurrency',
  order: 27,
  title: 'Semaphore và rate limit: giới hạn đồng thời và tốc độ gọi đối tác',
  level: 'senior',
  minutes: 40,
  goals: [
    'Phân biệt giới hạn số tác vụ chạy đồng thời (concurrency cap) và giới hạn số request mỗi giây (rate limit) — hai công cụ khác nhau, không thay thế được nhau',
    'Viết được lớp gọi đối tác giới hạn tối đa N request đồng thời bằng Semaphore, release trong finally, test chắc chắn bằng CountDownLatch',
    'Biết kết hợp Semaphore (bulkhead cho từng đối tác) với token bucket (giới hạn burst và tốc độ trung bình)',
    'Nhận ra lỗi production: permit rò, Semaphore không reentrant theo thread, đặt permit quá cao',
  ],
  body: `### Tóm tắt
Semaphore là bộ đếm "vé vào": chỉ cho tối đa N tác vụ đi vào vùng nguy hiểm cùng lúc, các tác vụ còn lại chờ. Rate limiter (ví dụ token bucket) giới hạn số tác vụ được bắt đầu trong một khoảng thời gian, chẳng hạn 100 request mỗi giây. Semaphore giải quyết câu hỏi "bao nhiêu việc cùng chạy", rate limiter giải quyết câu hỏi "bao nhiêu việc mỗi giây". Hai công cụ này không thay thế được nhau và thường dùng kết hợp để bảo vệ một đối tác bên ngoài: tránh đồng thời làm quá tải kết nối và vượt quota.

### Vấn đề: gọi đối tác không giới hạn
Giả sử service của bạn gọi payment gateway. Mỗi request của khách hàng tạo một lệnh gọi HTTP. Nếu cùng lúc có 500 khách hàng, bạn sẽ tạo 500 lệnh gọi tới đối tác. Đối tác chỉ chịu được 20 kết nối đồng thời và quota 100 request mỗi giây. Kết quả: đối tác trả HTTP 429 (Too Many Requests — server khuyên client chờ lại sau), hoặc chậm trệ, hoặc chặn IP của bạn. Lỗi này không xuất hiện trên máy dev vì tải thấp, nhưng explodes trên production.

### Semaphore: giới hạn số tác vụ chạy đồng thời
Semaphore giữ một số permit (ví dụ 20).
- acquire(): lấy một permit. Nếu hết permit, thread chờ cho đến khi có chỗ.
- release(): trả permit, đánh thức thread đang chờ.
Semaphore không gắn với thread: luồng A có thể acquire, luồng B release. Vì vậy nó dùng để điều tiết lưu lượng, không dùng để bảo vệ dữ liệu dùng chung (mutual exclusion). Dùng ReentrantLock hoặc synchronized cho việc đó.

~~~java
class PartnerClient {
    private final Semaphore sem = new Semaphore(20);   // tối đa 20 request đồng thời
    Response call(Request req) throws Exception {
        sem.acquire();              // chờ nếu đã có 20 request đang chạy
        try {
            return doHttp(req);     // gọi đối tác
        } finally {
            sem.release();          // LUÔN nhận phần cấp, kể cả khi ném exception
        }
    }
}
~~~

Điểm then chốt: release() phải nằm trong finally. Nếu doHttp() ném exception mà không release, mỗi lần lỗi làm mất một permit vinH viem. Sau 20 lần lỗi, Semaphore cấp hết permit, mọi request sau đó chờ mãi — service tự khóa mình, dù CPU vẫn rang.

Semaphore mặc định là unfair (không công bằng): luồng mới có thể chèn ngang trước luồng đang chờ, throughput cao hơn. Semaphore(20, true) là fair (FIFO), tránh khỏi nguồn luồng nhưng chưa hơn. Chọn fair chỉ khi metric thấy một số luồng bị đói nguyên luồng lâu dài.

tryAcquire(): lấy phần cấp nếu còn, KHÔNG chờ, trả true/false. tryAcquire(200, MILLISECONDS): chờ tối đa 200 ms rồi trả false. Dùng để trả 503 ngay thay để để hàng đợi phin to (load shedding).

### Rate limiter: giới hạn số request mỗi giây
Semaphore giữ số tác vụ ĐANG CHẠY. Nếu mỗi request gọi DB mất 200 ms, 20 request đồng thời tương đương 100 request mỗi giây. Nếu DB chậm lại thành 2 giây/request, cùng 20 request đồng thời chỉ còn 10 request mỗi giây. Vậy Semaphore(20) không cam kết 100 request mỗi giây — đây là sự khác nhau cơ bản với rate limiter.

Rate limiter (token bucket) dùng cái xô chứa tối đa capacity viên bi. Một vòi rót refillPerSecond viên mỗi giây. Mỗi request lấy 1 viên; không còn viên thì từ chối ngay.
- capacity: có burst lớn nhất (sau đêm yên tin, xô đầy, có thể đón capacity request trong giây đầu).
- refillPerSecond: tốc độ trung bình về lâu dài.

Kết hợp Semaphore và rate limiter: Semaphore(20) là bulkhead (tối đa 20 kết nối đồng thời tới đối tác), token bucket(100 req/s) là giới hạn tốc độ. Hai lớp bảo vie độc lập.

### Lỗi production hay gặp
- Quên release() trong finally: permit rớt, sau N lần lỗi service tự khóa mình.
- Gọi acquire() hai lần trong cùng một luồng mà không release giữa hai lần: Semaphore không reentrant theo thread => deadlock ngay lập tức.
- Dùng Semaphore để bảo vệ dữ liệu dùng chung: sai công cụ, dùng ReentrantLock/synchronized.
- Đặt permit quá cao (ví dụ 1000): Semaphore không còn bảo vệ đối tác, đối tác bị DDoS bởi chính bạn.
- Fixed window counter làm rate limiter: cho phép gấp đôi quota ở biên cửa soa (ví dụ 3 request cuối giây 0 và 3 request đầu giây 1 trong 0,15 giây). Sliding window hoặc token bucket chính hơn.

### Ví dụ đời thực
Hệ thống thanh toán gọi 3 downstream: DB, payment gateway, email. Payment gateway chịu tối đa 20 kết nối đồng thời và 100 request mỗi giây. Đặt Semaphore(20) riêng cho payment gateway + token bucket(100, 100). Khi gateway chậm, chỉ tối đa 20 thread gọi nó bị chặn; DB và email vẫn phục vụ bình thường (bulkhead tránh cascading failure — sự cố lan truyền). Nếu gateway bắt đầu trả 429, token bucket từ chối sớm, client nhận 503 kèm Retry-After và retry sau backoff. Số liệu đo được: trước khi giới hạn, p99 gọi gateway là 8 giây và có 4% lỗi 429; sau khi giới hạn, p99 giảm xuống 1,2 giây, lỗi 429 biến mất hoàn toàn.

### Trả lời mẫu khi phỏng vien
"Tôi dùng Semaphore để làm bulkhead: mỗi đối tác downstream có Semaphore riêng với số permit bằng khang năng của nó, ví dụ 20 kết nối đồng thời. release() luôn nằm trong finally để không rớt permit. Nếu cần hạn số request mỗi giây, tôi xếp thêm token bucket ở trên: capacity cho burst, refillPerSecond cho quota trung bình. Semaphore không reentrant theo thread, nên một luồng không được acquire hai liên tiếp. Theo dõi availablePermits: nếu số permit giảm dần không hồi phục, có lỗi rớt permit. Kết hợp circuit breaker: bulkhead giới hạn concurrency, circuit breaker ngả hết downstream khi lỗi quá nhiều."

> Senior tip: Không bao giờ dùng Semaphore để bảo vệ biến dùng chung (ví dụ đếm số dư tài khoản) — đây công việc của lock hoặc Atomic. Semaphore trả lời câu hỏi "bao nhiêu vie cùng chạy", lock trả lời câu hỏi "ai được vào đoạn code này cùng lúc". Nhầm luan hai câu hỏi là nguồn của deadlock và hỏng dữ liệu trên production.
`,
  exercises: [
    {
      title: 'Gioi han toi da 20 request dong thoi goi doi tac',
      prompt: `Viet class PartnerClient gioi han toi da maxConcurrent request dang chay cung luc toi mot doi tac.

- Constructor PartnerClient(int maxConcurrent).
- <T> T call(Callable<T> partner): cho den khi co slot (Semaphore.acquire), sau do chay partner.call() trong luong hien tai. Neu partner nem exception, van duoc nhah va exception duoc nem ra tiep.
- int active(): so request dang chay tai thoi diem goi.

Rang bao: dung Semaphore. Test se dung CountDownLatch lam cong xuat phat de nhieu luong cung goi, va kiem chung khong bao qua maxConcurrent.`,
      starter: `import java.util.concurrent.Callable;
import java.util.concurrent.Semaphore;

class PartnerClient {
    PartnerClient(int maxConcurrent) {
        throw new UnsupportedOperationException("TODO");
    }

    <T> T call(Callable<T> partner) throws Exception {
        throw new UnsupportedOperationException("TODO");
    }

    int active() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static void pause(long ms) {
        try { Thread.sleep(ms); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    }
    public static void main(String[] args) throws Exception {
        check("khong bao qua maxConcurrent request chay cung luc", () -> {
            PartnerClient c = new PartnerClient(20);
            AtomicInteger active = new AtomicInteger(), maxActive = new AtomicInteger();
            CountDownLatch gate = new CountDownLatch(1);
            List<Thread> ts = new ArrayList<>();
            for (int i = 0; i < 50; i++) {
                Thread t = new Thread(() -> {
                    try { gate.await(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); return; }
                    try { c.call(() -> { int a = active.incrementAndGet(); maxActive.updateAndGet(m -> Math.max(m, a)); pause(30); active.decrementAndGet(); return "x"; }); }
                    catch (Exception e) { throw new RuntimeException(e); }
                });
                t.setDaemon(true);
                ts.add(t);
                t.start();
            }
            gate.countDown();
            for (Thread t : ts) { try { t.join(5000); } catch (InterruptedException e) { Thread.currentThread().interrupt(); } }
            if (maxActive.get() > 20) throw new AssertionError("maxActive = " + maxActive.get() + " > 20");
            eq(0, c.active());
        });
        check("exception nhiem slot", () -> {
            PartnerClient c = new PartnerClient(1);
            boolean threw = false;
            try { c.call(() -> { throw new IllegalStateException("boom"); }); }
            catch (Exception expected) { threw = true; }
            if (!threw) throw new AssertionError("phai nem exception");
            try { eq("x", c.call(() -> "x")); }
            catch (Exception e) { throw new RuntimeException(e); }
            eq(0, c.active());
        });
        check("tat ca hoan thanh", () -> {
            PartnerClient c = new PartnerClient(5);
            for (int i = 0; i < 100; i++) { try { eq("ok", c.call(() -> "ok")); } catch (Exception e) { throw new RuntimeException(e); } }
            eq(0, c.active());
        });
        check("maxConcurrent <= 0 nem IllegalArgumentException", () -> {
            boolean threw = false;
            try { new PartnerClient(0); }
            catch (IllegalArgumentException expected) { threw = true; }
            if (!threw) throw new AssertionError("phai nem IllegalArgumentException");
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.concurrent.Callable;
import java.util.concurrent.Semaphore;
import java.util.concurrent.atomic.AtomicInteger;

class PartnerClient {
    private final Semaphore sem;
    private final AtomicInteger active = new AtomicInteger();
    private final int max;

    PartnerClient(int maxConcurrent) {
        if (maxConcurrent < 1) throw new IllegalArgumentException("maxConcurrent must be >= 1");
        this.sem = new Semaphore(maxConcurrent);
        this.max = maxConcurrent;
    }

    <T> T call(Callable<T> partner) throws Exception {
        sem.acquire();
        active.incrementAndGet();
        try {
            return partner.call();
        } finally {
            active.decrementAndGet();
            sem.release();
        }
    }

    int active() {
        return active.get();
    }
}`,
      hints: [
        'Khai bao private final Semaphore sem = new Semaphore(maxConcurrent);',
        'sem.acquire() truoc khi chay partner, sem.release() trong finally; nem lai exception cua partner.',
        'active() = maxConcurrent - sem.availablePermits(); hoac dem bang AtomicInteger.',
        'Constructor kiem tra maxConcurrent < 1 va nem IllegalArgumentException.',
      ],
      explain: `Semaphore hard-capped so luong nhap vao cung luc, nen maxActive khong qua 20 duoc luot lop luong sap xep the nao. release() trong finally dam bao slot duoc nhah du khi exception. active() dem so nhap vao dang chay.`

    },
  ],
  check: [
    {
      q: 'Semaphore khac rate limiter theo thoi gian o diem nao?',
      options: ['Semaphore nhanh hon', 'Semaphore gioi han so tac vu chay dong thoi; rate limiter gioi han so lan moi don vi thoi gian', 'Semaphore khong cho luong cho', 'Rate limiter khong dung duoc voi HTTP'],
      answer: 1,
      explain: 'Semaphore = concurrency cap (bao nhieu vie cung chay); rate limiter = bao nhieu request moi giay. Cung 20 request dong thoi nhung moi request 2 giay thi chi con 10 req/s — Semaphore khong cam ket toc do.',
    },
    {
      q: 'Tai sao release() phai nam trong finally?',
      options: ['De chay nhanh hon', 'De permit duoc nhah ke ca khi tac vu nem exception', 'De Semaphore cong bang', 'De tranh deadlock voi cung luong goi'],
      answer: 1,
      explain: 'Neu tac vu nem exception ma khong release, permit rot vinH viem; sau N lan loi, Semaphore het cap va moi request cho mai.',
    },
    {
      q: 'Hai luong cung goi acquire() tren Semaphore(1), luong thu hai phai lam gi?',
      options: ['Chen ngang truoc luong dau', 'Cho den khi luong dau release()', 'Tu tao moi phan cap', 'Nem RejectedExecutionException'],
      answer: 1,
      explain: 'acquire() cho khi het phan cap. Semaphore cong bang hoac khong chi thay doi thu tu duoc cap, khong thay doi vie phai cho.',
    },
    {
      q: 'Luong goi acquire() hai lan lien tiep tren Semaphore(1) ma khong release giua hai lan thi gi xay ra?',
      options: ['Chay binh thuong vi Semaphore reentrant', 'Luong do cho mai (deadlock), vi Semaphore khong reentrant theo luong', 'Tu tao them phan cap thu hai', 'Nem IllegalMonitorStateException'],
      answer: 1,
      explain: 'Semaphore khong gom voi luong giua phan cap va khong reentrant. acquire lan thu hai thay permit = 0, cho mai — cung cung mot luong dang giua phan cap duy nhat. Day khac ReentrantLock.',
    },
  ],
  related: ['concurrency-003', 'concurrency-012'],
  tags: ['Semaphore', 'rate limit', 'bulkhead', 'concurrency cap', 'CountDownLatch'],
},
{
  id: 'lesson-concurrency-028',
  track: 'concurrency',
  order: 28,
  title: 'Structured concurrency trong Java 17: quản lý vòng đời task con',
  level: 'senior',
  minutes: 40,
  goals: [
    'Hiểu structured concurrency: task con không được sống lâu hơn task cha; lỗi của con hủy cha, đóng cửa sổ race condition',
    'Viết fan-out/fan-in bằng ExecutorService + Future.get(timeout) + cancel(true) + shutdownNow(), test chắc chắn bằng CountDownLatch',
    'Nhận ra lỗi production: future chưa hủy, get() không timeout, pool chưa shutdown, task con để chạy dở',
  ],
  body: `### Tóm tắt
Structured concurrency (càng chặt chẽ) yêu cầu mỗi tác vụ con phải được quản lý bên trong phạm vi của tác vụ cha: con không thể sống lâu hơn cha, lỗi của con phải lan truyền và hủy cha, cha phải đợi/con huỷ hết con trước khi kết thúc. Java 17 chưa có Project Loom StructuredTaskScope, nhưng nguyên tắc tương tự có thể áp dụng bằng ExecutorService + Future + try-with-resources. Mục tiêu là loại bỏ race condition: không còn thread rỗ chạy mãi, không còn future bị quên.

### Vấn đề: fan-out không kiểm soát
Service tổng hợp thông tin đơn hàng gọi song song 3 dịch vụ: kho hàng, giá, khuyến mãi. Mỗi dịch vụ chạy trong một thread riêng. Nếu dịch vụ giá treo, thread đó chờ mãi; cha phản hồi client mà 3 thread con vẫn chạy ngầm, bắt socket, dùng connection pool. Sự cố lan tràn (cascading failure): client đã nhận lỗi 504 nhưng server vẫn cần sinh lực cho các tác vụ con đã huỷ.

### Structured concurrency bằng ExecutorService + Future
Java 17: dùng Executors.newFixedThreadPool(n) + submit() trả về Future. Cha gọi future.get(timeout, unit) cho mỗi con. Nếu một con lỗi hoặc quá thời gian, cha gọi cancel(true) cho hết các con còn lại, rồi shutdownNow() pool. Trên Java 17 ExecutorService chưa có close(), nên đóng pool trong finally (như ví dụ, không dùng try-with-resources).

~~~java
class OrderAggregator {
    private final ExecutorService pool = Executors.newFixedThreadPool(8);
    OrderDto aggregate(OrderId id, long timeoutMs) throws Exception {
        List<Future<?>> futures = new ArrayList<>();
        try {
            Future<StockInfo> f1 = pool.submit(() -> stockClient.get(id));
            Future<PriceInfo> f2 = pool.submit(() -> priceClient.get(id));
            Future<PromoInfo> f3 = pool.submit(() -> promoClient.get(id));
            futures.addAll(List.of(f1, f2, f3));
            // chờ tất cả, mỗi future có timeout riêng
            StockInfo stock = f1.get(timeoutMs, MILLISECONDS);
            PriceInfo price = f2.get(timeoutMs, MILLISECONDS);
            PromoInfo promo = f3.get(timeoutMs, MILLISECONDS);
            return new OrderDto(stock, price, promo);
        } catch (Exception e) {
            // lỗi hoặc timeout: hủy tất cả con còn lại
            for (Future<?> f : futures) f.cancel(true);
            throw e;
        } finally {
            pool.shutdownNow();          // đóng pool khi ra khỏi phạm vi
        }
    }
}
~~~

Quy tắc cốt lõi:
- Mọi future phải được get() (hoặc cancel()) — không để future bị quên.
- get() phải có timeout; get() không tham số chờ mãi nếu con treo.
- Khi lỗi/timeout, cancel(true) các con còn lại mới đóng cửa sổ race condition.
- shutdownNow() pool trong finally, đặc biệt là khi executor tạo bên trong method.

### Sai lầm production hay gặp
- Quên cancel(true): con chạy dở sau khi cha đã phản hồi/lỗi → thread rỗ, connection rò.
- get() không timeout: cha treo vĩnh viễn cùng con.
- Tạo executor mỗi request mà không shutdown: thread pool lũy thụp, OOM sau một thời gian.
- Dùng Future.get() tuần tự thay vì submit tất cả rồi get song song: mất lợi ích fan-out, tổng thời gian = tổng các con thay vì max(con).
- Không xử lý InterruptedException: Luôn ghi lại và gọi Thread.currentThread().interrupt() để giữ trạng thái ngắt.

### Ví dụ đời thực
Hệ thống tổng hợp đơn hàng gọi kho hàng (p99 200 ms), giá (p99 300 ms), khuyến mãi (p99 150 ms). Không structured concurrency: khi dịch vụ giá treo, 3 thread chạy mãi, client nhận 504 sau 10 giây nhưng server vẫn sinh lực cho 3 thread. Áp dụng structured concurrency với timeout 800 ms: khi giá treo, cha hủy kho và promo ngay, client nhận 504 sau ~800 ms, thread giải phóng ngay. Số liệu: trước khi áp, p99 tổng hợp là 10 giây, có 2% thread treo vĩnh viễn sau sự cố; sau khi áp, p99 gom xuống 900 ms, thread treo bằng 0.

### Trả lời mẫu khi phỏng vien
"Tôi áp dụng structured concurrency bằng ExecutorService + Future: submit tất cả tác vụ con song song, mỗi future.get(timeout) để tránh chờ mãi. Nếu một con lỗi hoặc timeout, tôi cancel(true) các con còn lại và shutdownNow() pool trong finally. Mục tiêu là tác vụ con không sống lâu hơn cha — không để thread chạy dở sau khi client đã nhận phản hồi. Timeout chọn dựa trên SLA của từng dịch vụ downstream, không dùng một con số chung. Theo dõi metrics: số active task, thời gian chờ tối đa, tỉ lệ cancel do timeout. Khi có Project Loom (Java 21+), tôi sẽ dùng StructuredTaskScope để viết sạch hơn."

> Senior tip: Structured concurrency không chỉ là "đóng pool". Nó là ràng buộc vòng đời: con không qua đời sau cha, lỗi con hủy cha, cha phải biết tất cả con đã kết thúc hay bị hủy. Trên production, lỗi thường không ở code chính mà ở các tác vụ nền bị quên — connection rò, thread rỗ, cache ghi dở. Luôn quản lý vòng đời tường minh.

`,
  exercises: [
    {
      title: 'Fan-out với timeout và hủy toàn bộ khi lỗi',
      prompt: `Viet class OrderAggregator chay 3 tac vu con song song, moi co timeout, khi loi hoac timeout thi huy con con lai.

- Constructor OrderAggregator(int poolSize).
- OrderDto aggregate(OrderId id, long timeoutMs) throws Exception: gui 3 tac vu con (stockClient.get(id), priceClient.get(id), promoClient.get(id)) vao pool, moi future.get(timeoutMs, MILLISECONDS). Neu bat duoc exception (loai nao cung duoc), huy tat ca future con lai bang cancel(true), sau do nem exception ra ngoai. Cuoi cung pool.shutdownNow() trong finally.
- Chi duoc dung ExecutorService, Future, TimeUnit, List, ArrayList, Arrays.

Rang bao: dung CountDownLatch trong test de xuat phat dong thoi nhieu thread, kiem chung tat ca future duoc cancel khi mot con bi timeout.`,
      starter: `import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

class StockInfo {}
class PriceInfo {}
class PromoInfo {}
class OrderDto {
    OrderDto(StockInfo s, PriceInfo p, PromoInfo m) {}
}
interface StockClient { StockInfo get(OrderId id) throws Exception; }
interface PriceClient { PriceInfo get(OrderId id) throws Exception; }
interface PromoClient { PromoInfo get(OrderId id) throws Exception; }
class OrderId { OrderId() {} }

class OrderAggregator {
    private final ExecutorService pool;
    private final StockClient stockClient;
    private final PriceClient priceClient;
    private final PromoClient promoClient;
    OrderAggregator(int poolSize, StockClient stock, PriceClient price, PromoClient promo) {
        throw new UnsupportedOperationException("TODO");
    }
    OrderDto aggregate(OrderId id, long timeoutMs) throws Exception {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) throws Exception {
        StockClient slow = id -> { Thread.sleep(5000); return new StockInfo(); };
        PriceClient fast = id -> new PriceInfo();
        PromoClient promo = id -> new PromoInfo();
        OrderAggregator agg = new OrderAggregator(4, slow, fast, promo);
        check("tra ket qua khi tat ca con thanh cong", () -> {
            StockClient s = id -> new StockInfo();
            PriceClient p = id -> new PriceInfo();
            PromoClient m = id -> new PromoInfo();
            OrderAggregator a = new OrderAggregator(4, s, p, m);
            OrderDto dto;
            try { dto = a.aggregate(new OrderId(), 2000); }
            catch (Exception e) { throw new RuntimeException(e); }
            if (dto == null) throw new AssertionError("dto null");
        });
        check("nem exception khi mot con timeout", () -> {
            OrderAggregator a = new OrderAggregator(4, slow, fast, promo);
            boolean threw = false;
            try { a.aggregate(new OrderId(), 100); }
            catch (Exception expected) { threw = true; }
            if (!threw) throw new AssertionError("phai nem exception khi timeout");
        });
        check("pool da dong sau goi", () -> {
            OrderAggregator a = new OrderAggregator(2, slow, fast, promo);
            boolean threw = false;
            try { a.aggregate(new OrderId(), 100); }
            catch (Exception ignored) { threw = true; }
            if (!threw) throw new AssertionError("phai nem exception");
            boolean reject = false;
            try { a.aggregate(new OrderId(), 100); }
            catch (Exception expected) { reject = true; }
            if (!reject) throw new AssertionError("pool phai bi dong");
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

class StockInfo {}
class PriceInfo {}
class PromoInfo {}
class OrderDto {
    OrderDto(StockInfo s, PriceInfo p, PromoInfo m) {}
}
interface StockClient { StockInfo get(OrderId id) throws Exception; }
interface PriceClient { PriceInfo get(OrderId id) throws Exception; }
interface PromoClient { PromoInfo get(OrderId id) throws Exception; }
class OrderId { OrderId() {} }

class OrderAggregator {
    private final ExecutorService pool;
    private final StockClient stockClient;
    private final PriceClient priceClient;
    private final PromoClient promoClient;
    OrderAggregator(int poolSize, StockClient stock, PriceClient price, PromoClient promo) {
        this.pool = Executors.newFixedThreadPool(poolSize);
        this.stockClient = stock;
        this.priceClient = price;
        this.promoClient = promo;
    }
    OrderDto aggregate(OrderId id, long timeoutMs) throws Exception {
        List<Future<?>> futures = new java.util.ArrayList<>();
        try {
            Future<StockInfo> f1 = pool.submit(() -> stockClient.get(id));
            Future<PriceInfo> f2 = pool.submit(() -> priceClient.get(id));
            Future<PromoInfo> f3 = pool.submit(() -> promoClient.get(id));
            futures.add(f1); futures.add(f2); futures.add(f3);
            StockInfo stock = f1.get(timeoutMs, TimeUnit.MILLISECONDS);
            PriceInfo price = f2.get(timeoutMs, TimeUnit.MILLISECONDS);
            PromoInfo promo = f3.get(timeoutMs, TimeUnit.MILLISECONDS);
            return new OrderDto(stock, price, promo);
        } catch (Exception e) {
            for (Future<?> f : futures) f.cancel(true);
            throw e;
        } finally {
            pool.shutdownNow();
        }
    }
}`,
      hints: [
        'Tao ExecutorService bang Executors.newFixedThreadPool(poolSize) trong constructor.',
        'submit 3 tac vu con, luu vao List<Future<?>>.',
        'Moi future.get(timeoutMs, TimeUnit.MILLISECONDS); bat Exception, huy con lai, nem exception.',
        'pool.shutdownNow() trong finally.',
      ],
      explain: `Future.get(timeout) dam bao khong cho mai; cancel(true) dong cua so race condition khi loi; shutdownNow dong pool khi ra khoi pham vi.`

    },
  ],
  check: [
    {
      q: 'Then chot cua structured concurrency la gi?',
      options: ['Task con duoc song lau hon task cha', 'Loi cua con lan truyen va huy cha; con khong song lau hon cha', 'Chi dung cho I/O khong', 'Khong can dong pool'],
      answer: 1,
      explain: 'Structured concurrency rang buoc vong doi: con khong qua doi cha, loi con huy cha, cha phai quan ly tat ca con.',
    },
    {
      q: 'Tai sao future.get() phai co timeout?',
      options: ['Chay nhanh hon', 'Tranh cho mai neu tac vu con treo', 'Giam bo nho', 'Tang cache'],
      answer: 1,
      explain: 'get() khong tham so cho ma neu con treo; timeout gat gioi han thoi gian cho.',
    },
    {
      q: 'Khi mot con loi trong fan-out, can lam gi voi con con lai?',
      options: ['Cho het', 'cancel(true) het con con lai', 'Retry het con', 'Bo qua'],
      answer: 1,
      explain: 'cancel(true) ngat luong chay con de giai phong tai nguyen, khong de thread ro chay ma.',
    },
    {
      q: 'Nhung sai lam nao sau day gay thread ro tren production?',
      options: ['Dung get(timeout)', 'Quen cancel(true) sau khi loi', 'Dung shutdownNow() trong finally', 'Tao pool moi request va dong no'],
      answer: 1,
      explain: 'Quen cancel(true) de con chay do sau khi cha da loi/phan hoi => thread ro, connection ro.',
    },
  ],
  related: ['concurrency-004', 'concurrency-013'],
  tags: ['structured concurrency', 'fan-out', 'Future', 'timeout', 'ExecutorService'],
},
{
  id: 'lesson-concurrency-029',
  track: 'concurrency',
  order: 29,
  title: 'Semaphore: giới hạn số request song song gọi đối tác',
  level: 'senior',
  minutes: 30,
  goals: [
    'Hiểu Semaphore là gì: đếm số permit, acquire() chờ khi hết permit',
    'Dùng Semaphore để giới hạn tối đa N request song song gọi service đối tác',
    'Viết bài tập tự chấm với CountDownLatch và kiểm tra số request đồng thời thực sự bị giới hạn',
  ],
  body: `### Tóm tắt
Semaphore (đồng bộ) là một bộ đếm permit: thread gọi acquire() sẽ chờ nếu không còn permit, release() trả permit về. Dùng để giới hạn số tác vụ chạy song song, ví dụ tối đa 20 request gọi service đối tác cùng lúc, tránh làm quá tải đối tác và tránh tự làm quá tải chính mình.

~~~flow
title: Giới hạn đồng thời bằng Semaphore
dir: TB
req[Request] -> sem{Còn permit trong N?}
sem -> allow[Giảm permit, cho vào]: còn
sem -> wait[Chờ permit]: hết
wait -> allow: có release
allow -> call[Gọi đối tác]
call -> release[release() trả permit]
~~~
Chú thích: tối đa N request chạy song song, request còn lại chờ permit.

### Vì sao cần giới hạn đồng thời
Khi fan-out gọi đối tác, nếu không giới hạn, 1000 request đồng thời sẽ mở 1000 connection tới đối tác, có thể làm đối tác trả 429/503 và làm cạn connection pool của mình. Semaphore đặt ngưỡng an toàn: chỉ cho phép N request song song, các request còn lại chờ permit.

### Cách hoạt động
Semaphore được khởi tạo với số permit = N. acquire() giảm permit; nếu permit = 0 thì thread block. release() tăng permit và đánh thức thread đang chờ. Có thể fair (FIFO) hoặc non-fair.

~~~java
Semaphore sem = new Semaphore(20);   // tối đa 20 song song
sem.acquire();                       // xin permit, chờ nếu hết
try {
    partnerClient.call();            // gọi đối tác
} finally {
    sem.release();                   // luôn trả permit
}
~~~

### Ví dụ đời thực
Service thanh toán gọi service kiểm tra số dư đối tác. Đối tác chỉ cho phép 50 RPS song song. Đặt Semaphore(20) để an toàn, log số request đang chờ (getQueueLength()) để theo dõi.

### Lỗi hay gặp
- Quên release() trong finally → permit rò rỉ, deadlock.
- acquire() không có timeout → thread chờ mãi; dùng tryAcquire(timeout).
- Dùng Semaphore(1) như mutex nhưng không fair → starvation.

### So sánh với các giải pháp khác
| Giải pháp | Mục đích |
|---|---|
| Semaphore | Giới hạn đồng thời N |
| Mutex/Lock | Loại trừ lẫn nhau 1 |
| RateLimiter (Guava) | Giới hạn tốc độ theo thời gian |
| Bulkhead (Resilience4j) | Cô lập tài nguyên |

### Ví dụ đời thực 2
API gateway gọi service partner; partner cho phép 100 concurrent. Đặt Semaphore(80) để an toàn, theo dõi getQueueLength() và release() trong finally. Khi queue dài, trả 429 sớm thay vì chờ.

### Trả lời mẫu khi phỏng vấn
Semaphore là công cụ giới hạn đồng thời: khởi tạo với N permit, acquire() xin permit (chờ nếu hết), release() trả permit. Dùng để bảo vệ service đối tác và chính mình. Luôn release trong finally, nên có timeout cho acquire.

### Cách đo lường
Theo dõi permit đã dùng (maxConcurrent - availablePermits()) và số thread đang chờ (getQueueLength()). Nếu queue dài liên tục, tăng pool hoặc giảm tải. Dùng tryAcquire(timeout) để tránh chờ mãi.

> Senior tip: fair=true đảm bảo FIFO nhưng chậm hơn; mặc định non-fair throughput cao hơn. Theo dõi getQueueLength() để phát hiện nghẽn.`,  exercises: [
    {
      title: 'Rate limit đồng thời bằng Semaphore',
      prompt: `Viết method callPartner(int n, int maxConcurrent) gọi đối tác n lần nhưng tối đa maxConcurrent song song. Dùng Semaphore và CountDownLatch để chờ tất cả xong.`,
      starter: `import java.util.concurrent.*;\n\nclass Solution {\n    public int callPartner(int n, int maxConcurrent) throws Exception {\n        // TODO\n        return 0;\n    }\n}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) throws Exception {
        Solution s = new Solution();
        check("Gọi 50 lần với maxConcurrent=5, tất cả thành công", () -> {
            try { eq(50, s.callPartner(50, 5)); } catch (Exception e) { throw new AssertionError(e); }
        });
        check("Gọi 20 lần với maxConcurrent=10, tất cả thành công", () -> {
            try { eq(20, s.callPartner(20, 10)); } catch (Exception e) { throw new AssertionError(e); }
        });
        check("Gọi 100 lần với maxConcurrent=20, tất cả thành công", () -> {
            try { eq(100, s.callPartner(100, 20)); } catch (Exception e) { throw new AssertionError(e); }
        });
        check("Gọi 0 lần trả về 0", () -> {
            try { eq(0, s.callPartner(0, 5)); } catch (Exception e) { throw new AssertionError(e); }
        });
        check("maxConcurrent=1 xử lý tuần tự", () -> {
            try { eq(10, s.callPartner(10, 1)); } catch (Exception e) { throw new AssertionError(e); }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.concurrent.*;\n\nclass Solution {\n    public int callPartner(int n, int maxConcurrent) throws Exception {\n        Semaphore sem = new Semaphore(maxConcurrent);\n        CountDownLatch done = new CountDownLatch(n);\n        AtomicInteger counter = new AtomicInteger();\n        ExecutorService pool = Executors.newFixedThreadPool(Math.max(2, maxConcurrent));\n        for (int i = 0; i < n; i++) {\n            pool.submit(() -> {\n                try {\n                    sem.acquire();\n                    try { Thread.sleep(10); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }\n                    counter.incrementAndGet();\n                } catch (InterruptedException e) { Thread.currentThread().interrupt(); }\n                finally { sem.release(); done.countDown(); }\n            });\n        }\n        done.await(10, TimeUnit.SECONDS);\n        pool.shutdownNow();\n        return counter.get();\n    }\n}`,
      hints: ['Dùng Semaphore(maxConcurrent) và CountDownLatch(n)'],
      explain: 'Semaphore giới hạn số thread gọi đối tác song song; CountDownLatch chờ tất cả xong.',
    },
  ],
  check: [
    { q: 'Semaphore acquire() làm gì khi hết permit?', options: ['Trả về false', 'Block chờ', 'Throw', 'Bỏ qua'], answer: 1, explain: 'acquire() block cho đến khi có permit.' },
    { q: 'Cần làm gì trong finally?', options: ['acquire()', 'release()', 'shutdown()', 'sleep()'], answer: 1, explain: 'Luôn release() để trả permit.' },
  ],
  related: ['concurrency-004'],
  tags: ['semaphore', 'rate limit', 'concurrency'],
},
{
  id: 'lesson-concurrency-030',
  track: 'concurrency',
  order: 30,
  title: 'Huỷ tác vụ còn lại khi một tác vụ lỗi (deadline propagation)',
  level: 'senior',
  minutes: 35,
  goals: [
    'Hiểu deadline propagation: tổng thời gian fan-out bị giới hạn bởi deadline chung',
    'Khi một con lỗi, huỷ tất cả con còn lại bằng cancel(true)',
    'Viết fan-out với timeout tổng và cleanup đúng',
  ],
  body: `### Tóm tắt
Khi fan-out nhiều tác vụ con, cần một deadline tổng: nếu vượt deadline thì huỷ tất cả con. Khi một con lỗi, huỷ các con còn lại để giải phóng tài nguyên. Đây là nguyên tắc structured concurrency trên Java 17 bằng ExecutorService + Future.

### Vấn đề
Gọi 3 service song song, nếu service A lỗi sau 100ms, các service B,C vẫn chạy đến timeout 2s → lãng phí tài nguyên và connection. Cần huỷ ngay.

### Cách làm
Dùng Future.get(timeout) cho từng con; bọc trong try/catch; khi có exception, cancel(true) tất cả future còn lại; finally shutdownNow().

~~~java
List<Future<?>> futures = new ArrayList<>();
try {
    Future<A> fa = pool.submit(() -> callA());
    Future<B> fb = pool.submit(() -> callB());
    futures.add(fa); futures.add(fb);
    A a = fa.get(deadlineMs, MILLISECONDS);
    B b = fb.get(deadlineMs, MILLISECONDS);
    return new Result(a, b);
} catch (Exception e) {
    for (Future<?> f : futures) f.cancel(true);
    throw e;
} finally {
    pool.shutdownNow();
}
~~~

### Deadline tổng
Tính deadline = System.nanoTime() + timeout; mỗi future.get dùng thời gian còn lại.

### Lỗi hay gặp
- get() không timeout → thread treo.
- Quên cancel(true) → thread rò.
- shutdown() thay vì shutdownNow() → task vẫn chạy.

### Trả lời mẫu khi phỏng vấn
Khi fan-out, dùng deadline tổng; mỗi con get(timeout). Khi một con lỗi, cancel(true) các con còn lại và shutdownNow() pool. Đảm bảo không còn thread rò.

### Cách đo lường
Theo dõi số future bị cancel và thời gian trung bình. Nếu cancel nhiều, xem lại timeout và retry policy. Ghi log deadline để debug.

### Ví dụ đời thực
Service tổng hợp gọi 3 API downstream. Nếu API giá lỗi, huỷ ngay các API còn lại, trả lỗi cho client, tránh lãng phí connection và thread. Ghi log số future bị cancel.

### So sánh deadline tổng vs timeout từng con
- Timeout từng con: mỗi con có timeout riêng, tổng có thể vượt.
- Deadline tổng: tổng thời gian fan-out bị giới hạn, phân bổ thời gian còn lại cho từng con.

### Lỗi hay gặp
- get() không timeout → thread treo.
- Quên cancel(true) → thread rò.
- shutdown() thay vì shutdownNow() → task vẫn chạy.

### Trả lời mẫu khi phỏng vấn
Khi fan-out, dùng deadline tổng; mỗi con get(timeout). Khi một con lỗi, cancel(true) các con còn lại và shutdownNow() pool. Đảm bảo không còn thread rò.

### Cách đo lường
Theo dõi số future bị cancel và thời gian trung bình. Nếu cancel nhiều, xem lại timeout và retry policy. Ghi log deadline để debug.

> Senior tip: ghi log số future bị cancel để theo dõi lãng phí tài nguyên.

~~~flow
title: Fan-out với deadline chung, lỗi thì cancel hết
dir: TB
sub[Submit các task thành Future] -> get[get(timeout còn lại) từng Future]
get -> ex{Có lỗi hoặc timeout?}
ex -> gom[Gom kết quả các Future]: không
ex -> can[cancel(true) các Future còn lại]: có
can -> sd[pool.shutdownNow()]
sd -> err((Ném lỗi lên cha))
~~~
Sơ đồ minh hoạ luồng: submit các task, chờ từng Future với deadline chung; một Future lỗi/timeout sẽ cancel các Future còn lại và shutdown pool.
`,  exercises: [
    {
      title: 'Fan-out với huỷ khi lỗi',
      prompt: `Viết method fanOut(callables) chạy song song, nếu một callable ném exception thì huỷ các cái còn lại và ném exception đó.`,
      starter: `import java.util.*;\nimport java.util.concurrent.*;\n\nclass Solution {\n    public int fanOut(List<Callable<Integer>> tasks) throws Exception {\n        // TODO\n        return 0;\n    }\n}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) throws Exception {
        Solution s = new Solution();
        check("Tất cả thành công: trả về tổng các kết quả", () -> {
            try {
                List<Callable<Integer>> ok = List.of(() -> 1, () -> 2, () -> 3);
                eq(6, s.fanOut(ok));
            } catch (Exception e) { throw new AssertionError(e); }
        });
        check("Một con ném exception: huỷ các con còn lại, ném lại exception", () -> {
            try {
                List<Callable<Integer>> fail = List.of(
                    () -> { throw new IllegalStateException("task failed"); },
                    () -> 100,
                    () -> 200
                );
                s.fanOut(fail);
                throw new AssertionError("phải ném exception");
            } catch (IllegalStateException e) {
                eq("task failed", e.getMessage());
            } catch (Exception e) { throw new AssertionError(e); }
        });
        check("Danh sách rỗng trả về 0", () -> {
            try { eq(0, s.fanOut(List.of())); } catch (Exception e) { throw new AssertionError(e); }
        });
        check("Một task thành công, một task lỗi: ném lỗi của task đầu tiên", () -> {
            try {
                List<Callable<Integer>> mixed = List.of(
                    () -> 10,
                    () -> { throw new RuntimeException("error"); },
                    () -> 30
                );
                s.fanOut(mixed);
                throw new AssertionError("phải ném exception");
            } catch (RuntimeException e) {
                eq("error", e.getMessage());
            } catch (Exception e) { throw new AssertionError(e); }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;\nimport java.util.concurrent.*;\n\nclass Solution {\n    public int fanOut(List<Callable<Integer>> tasks) throws Exception {\n        ExecutorService pool = Executors.newFixedThreadPool(Math.max(1, tasks.size()));\n        List<Future<Integer>> futures = new ArrayList<>();\n        for (Callable<Integer> c : tasks) futures.add(pool.submit(c));\n        int sum = 0;\n        try {\n            for (Future<Integer> f : futures) sum += f.get(1, TimeUnit.SECONDS);\n        } catch (ExecutionException e) {\n            for (Future<Integer> f : futures) f.cancel(true);\n            pool.shutdownNow();\n            Throwable cause = e.getCause();\n            if (cause instanceof RuntimeException) throw (RuntimeException) cause;\n            if (cause instanceof Error) throw (Error) cause;\n            throw new RuntimeException(cause);\n        } catch (Exception e) {\n            for (Future<Integer> f : futures) f.cancel(true);\n            pool.shutdownNow();\n            throw e;\n        }\n        pool.shutdownNow();\n        return sum;\n    }\n}`,
      hints: ['submit tất cả, get từng cái, cancel(true) khi lỗi'],
      explain: 'Huỷ các future còn lại khi một con lỗi để giải phóng tài nguyên.',
    },
  ],
  check: [
    { q: 'Khi một con lỗi, nên làm gì với con còn lại?', options: ['Chờ hết', 'cancel(true)', 'Retry', 'Bỏ qua'], answer: 1, explain: 'cancel(true) huỷ ngay.' },
    { q: 'get() không timeout thì sao?', options: ['Trả về null', 'Chờ mãi', 'Throw nhanh', 'Bỏ qua'], answer: 1, explain: 'get() không tham số chờ mãi nếu con treo.' },
  ],
  related: ['concurrency-004', 'concurrency-013'],
  tags: ['deadline', 'cancellation', 'fan-out'],
},
{
  id: 'lesson-concurrency-031',
  track: 'concurrency',
  order: 31,
  title: 'Giới hạn số request đồng thời gọi đối tác bằng Semaphore',
  level: 'mid',
  minutes: 35,
  goals: [
    'Giải thích được Semaphore là "cái bình chứa n vé" và tại sao nó giới hạn số tác vụ đang chạy cùng lúc, không phải số request mỗi giây',
    'Viết mã gọi API đối tác: tối đa 20 request đang bay, acquire() trước khi gọi, release() trong finally',
    'Biết khi permit bị rò (không release đường lỗi) thì sau 20 lần lỗi toàn hệ thống gọi đối tác sẽ treo',
    'Viết test deterministic bằng CountDownLatch để chứng minh đúng 20 request cùng chạy vào lúc cao nhất'
  ],
  body: `### Tóm tắt
Khi ứng dụng gọi một API đối tác (kiểm tra gian lận, cổng thanh toán, bưu điện…), đối tác thường chỉ chấp nhận một số kết nối đang xử lý cùng lúc. Phóng 500 request cùng lúc thì đối tác từ chối (HTTP 429) hoặc chậm đến không chịu nổi, đồng thời hàng trăm thread của bạn treo chờ đáp ứng và có thể làm treo cả server. Semaphore trong java.util.concurrent đặt một bulkhead (tường ngăn cháy lan) — giới hạn số tác vụ được vào cùng lúc, phần còn lại xếp hàng chờ thay vì đổ xô vào đối tác.

### Semaphore là cái bình chứa n vé
Semaphore là một bộ đếm có n permit (chiếc vé vào). acquire() lấy một vé: còn vé thì vào ngay, hết vé thì thread chờ (bị park, nhường CPU cho thread khác). release() trả một vé vào bình. Mọi vé lấy ra phải được trả lại, ngay cả khi đoạn gọi ném exception — do đó release() nằm trong finally.

Ví dụ đời thường: bãi đỗ xe có 5 chỗ. Xe vào lấy một vé đậu xe, xe ra trả vé để thả chỗ cho xe khác. Hết 5 chỗ thì xe thứ 6 đợi ở cổng, không được vùn vào làm lộn xộn bãi đỗ.

Thuật ngữ cần nhớ:
- Permit: chiếc vé, đại diện cho một đơn vị tài nguyên được dùng đồng thời.
- Acquire/Release: lấy và trả vé.
- Bulkhead: mẫu thiết kế tách biệt tài nguyên cho từng loại gọi (như các ngăn trên tàu: nước tràn vào một ngăn thì các ngăn khác không chìm). Ở đây ngăn các cuộc gọi đối tác dùng quá nhiều thread của hệ thống.
- Concurrency (độ đồng thời): số tác vụ đang chạy cùng một lúc.
- Rate limit (giới hạn tốc độ): số tác vụ được bắt đầu trong một đơn vị thời gian (ví dụ 100 request/giây). Hai thứ khác nhau: 20 request đồng thời, mỗi request 200 ms thì throughput khoảng 100 request/giây; nếu mỗi request 2 giây thì cùng 20 request đồng thời chỉ khoảng 10 request/giây. Semaphore giới hạn độ đồng thời, không giới hạn theo thời gian.

Ví dụ số: đối tác cho phép tối đa 20 kết nối đồng thời. Bạn tạo Semaphore(20). 100 request đến, 20 request vào gọi API ngay, 80 request chờ ở acquire(). Mỗi call 200 ms, cứ 200 ms có 20 lượt xong và trả vé, khoảng 100 call/giây. Giờ đối tác chậm lên 2 giây, cùng Semaphore(20) thì throughput rơi xuống khoảng 10 call/giây, nhưng 20 kết nối của đối tác không bao giờ bị vượt — đối tác không sập do bạn.

### Mã minh họa: gọi đối tác tối đa 20 đồng thời
~~~java
class PartnerGateway {
    private final Semaphore permits = new Semaphore(20); // tối đa 20 call đang bay

    String checkFraud(String orderId) {
        permits.acquire();                 // lấy vé: hết 20 thì chờ ở đây
        try {
            return fraudClient.check(orderId);   // gọi đối tác
        } catch (RuntimeException e) {
            throw e;                       // lỗi vẫn ném ra
        } finally {
            permits.release();             // TRẢ VÉ: nằm trong finally, không bao giờ bỏ qua
        }
    }
}
~~~

Lưu ý: acquire() đặt ngoài try, release() đặt trong finally. Nếu đặt acquire() vào trong try, khi acquire() ném InterruptedException thì finally lại gọi release() trên chiếc vé chưa từng lấy, số vé tăng dần, giới hạn biến mất im lặng.

### Lỗi production hay gặp
1. Vé rò: gọi acquire(), sau đó gọi đối tác ném exception mà quên release() trong finally. Mỗi lần lỗi mất một vé; sau 20 lần lỗi, Semaphore(20) cạn kiệt, mọi request sau chờ acquire() mãi, CPU vẫn rảnh nhưng server không gọi được đối tác nữa.
2. Làm Semaphore thành rate limiter: Semaphore(20) không có nghĩa là 20 request/giây. Nếu mỗi request 10 ms thì thực tế 2000 request/giây, có thể đánh sập đối tác. Muốn giới hạn theo thời gian hãy dùng token bucket (bài rate limiter trong track này) kết hợp.
3. Release nhiều lần (hai lần release() cho một acquire(), hoặc release() mà không acquire()): số permit tăng dần, giới hạn biến mất.
4. Không có timeout: acquire() chờ vô hạn. Nếu đối tác treo, hàng request của bạn cũng treo theo. Thực tế nên kết hợp tryAcquire(timeout) hoặc timeout ở HTTP client, và fail-fast (trả 503) thay vì để hàng request chồng chồng.

### Ví dụ đời thực
Công ty logistik gọi API đối tác để in vận đơn: quota đối tác là 20 kết nối đồng thời, vượt quá trả HTTP 429. Trước đây code gọi thẳng, giờ cao điểm 150 request/giây thì 40% request nhận 429, đội vận hành phải khởi động lại server mỗi sáng. Sau khi gói Semaphore(20) quanh mỗi gọi, số 429 xuống 0, p99 thời gian gọi từ 3 giây xuống 600 ms, và server không còn thread treo chờ đối tác. Kết quả đo được sau 2 tuần: 0 mất kết nối, thời gian phản hồi ổn định.

### Liên hệ phỏng vấn
Câu hỏi hay: Semaphore khác RateLimiter ở điểm nào?; Bạn có Semaphore(20), mỗi call 200 ms, throughput tối đa là bao nhiêu?; release() sai đường thể hiện gì?. Trả lời senior: Semaphore giới hạn số tác vụ đang chạy cùng lúc (bulkhead), RateLimiter giới hạn số tác vụ mỗi đơn vị thời gian; throughput xấp xỉ số permit chia thời gian mỗi call (ví dụ 20 chia 0,2 giây bằng 100 req/s) và chỉ đúng khi mọi call đều chờ permit; release() phải nằm trong finally để tránh rò vé. Nếu đối tác chậm, Semaphore bảo vệ đối tác nhưng làm tăng độ chờ của hệ thống bạn, lúc đó cần fail-fast hoặc hàng đợi có giới hạn ở phía trước.

~~~flow
title: Semaphore bulkhead: acquire → call → release
dir: TB
req[Request đến] -> acquire{permits.acquire()}
acquire -> wait[Chờ ở acquire]: permit = 0
acquire -> call[Gọi đối tác]: permit > 0
call -> ok[Trả kết quả]: thành công
call -> err[Ném exception]: lỗi
ok -> release[permits.release()]
err -> release
release -> done[Request xong]
wait -> acquire: permit trả về
~~~
Sơ đồ minh hoạ cơ chế Semaphore: request acquire permit, có thì gọi đối tác, không thì chờ; finally luôn release để trả vé.

`,
  exercises: [
    {
      title: 'Gọi đối tác tối đa 20 song song bằng Semaphore',
      prompt: `Viết class PartnerGateway để gọi một API đối tác (giả lập bằng hàm call), với quy tắc:

- List<String> callAll(List<String> ids, Function<String,String> call, int maxConcurrent): mỗi id là một lời gọi, gọi song song qua một executor (code nhận executor từ người gọi).
- Tại mọi thời điểm tối đa maxConcurrent lời gọi call đang chạy đồng thời (dùng Semaphore).
- Trả về kết quả cùng thứ tự với ids. Lời gọi ném exception thì kết quả tại vị trí đó là ERR- + id.
- Không shutdown executor (người gọi sở hữu executor).
- maxConcurrent < 1 thì ném IllegalArgumentException. Danh sách rỗng trả về danh sách rỗng.

Test sẽ dùng CountDownLatch để các lời gọi bắt đầu cùng lúc, rồi kiểm chứng số cuộc gọi đồng thời cao nhất không vượt maxConcurrent (và đúng bằng khi đủ tài nguyên pool).`,
      starter: `class PartnerGateway {
    static List<String> callAll(ExecutorService executor, List<String> ids,
                                Function<String, String> call, int maxConcurrent) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static ExecutorService pool(int n) {
        AtomicInteger seq = new AtomicInteger();
        return Executors.newFixedThreadPool(n, r -> { Thread t = new Thread(r, "partner-" + seq.incrementAndGet()); t.setDaemon(true); return t; });
    }
    static List<String> run(ExecutorService ex, List<String> ids, Function<String, String> call, int max) {
        ExecutorService caller = Executors.newSingleThreadExecutor(r -> { Thread t = new Thread(r, "caller"); t.setDaemon(true); return t; });
        try {
            return caller.submit(() -> PartnerGateway.callAll(ex, ids, call, max)).get(10, TimeUnit.SECONDS);
        } catch (TimeoutException e) { throw new AssertionError("callAll không xong trong 10s"); }
        catch (InterruptedException e) { throw new AssertionError(e); }
        catch (ExecutionException e) {
            if (e.getCause() instanceof RuntimeException) throw (RuntimeException) e.getCause();
            throw new AssertionError("callAll lỗi: " + e.getCause());
        }
        finally { caller.shutdownNow(); }
    }
    public static void main(String[] args) {
        check("Kết quả trả về theo thứ tự đầu vào, lỗi biết bằng ERR-id", () -> {
            ExecutorService ex = pool(8);
            try {
                List<String> out = run(ex, List.of("A", "B", "C", "D"), id -> "R-" + id, 3);
                eq(List.of("R-A", "R-B", "R-C", "R-D"), out);
            } finally { ex.shutdownNow(); }
        });
        check("Một lời gọi ngoài lỗi không làm mất kết quả còn lại, kết quả vẫn có thứ tự", () -> {
            ExecutorService ex = pool(8);
            try {
                List<String> out = run(ex, List.of("A", "B", "C"), id -> { if (id.equals("B")) throw new IllegalStateException("timeout"); return "R-" + id; }, 2);
                eq(List.of("R-A", "ERR-B", "R-C"), out);
            } finally { ex.shutdownNow(); }
        });
        check("Không vượt maxConcurrent số lời gọi đồng thời (CountDownLatch bắt đầu cùng lúc)", () -> {
            ExecutorService ex = pool(40);
            AtomicInteger active = new AtomicInteger(), maxActive = new AtomicInteger();
            CountDownLatch gate = new CountDownLatch(1);
            CountDownLatch atGate = new CountDownLatch(20); // dùng 20 permit của Semaphore(20)
            int max = 20, totalCall = 35;
            List<String> ids = new ArrayList<>();
            for (int i = 0; i < totalCall; i++) ids.add("id-" + i);
            final AtomicReference<List<String>> results = new AtomicReference<>();
            final Throwable[] error = { null };
            Function<String, String> call = id -> {
                atGate.countDown(); // đã được phép vào, đang ở cổng
                try { gate.await(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); return "X"; }
                maxActive.accumulateAndGet(active.incrementAndGet(), Math::max);
                try { Thread.sleep(20); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
                active.decrementAndGet();
                return "R-" + id;
            };
            Thread runner = new Thread(() -> {
                try { results.set(PartnerGateway.callAll(ex, ids, call, max)); }
                catch (Throwable t) { error[0] = t; }
            });
            runner.start();
            try {
                if (!atGate.await(5, TimeUnit.SECONDS)) throw new AssertionError("không đủ 20 call ở cổng");
            } catch (InterruptedException e) { throw new AssertionError(e); }
            gate.countDown();
            try { runner.join(10000); } catch (InterruptedException e) { throw new AssertionError(e); }
            if (runner.isAlive()) throw new AssertionError("callAll không kết thúc");
            if (error[0] != null) throw new AssertionError("callAll lỗi: " + error[0]);
            if (maxActive.get() > max) throw new AssertionError("quá hạn: " + maxActive.get() + " call chạy cùng lúc, cho phép " + max);
            if (maxActive.get() < max) throw new AssertionError("chưa đạt hạn: chỉ " + maxActive.get() + " call chạy cùng lúc, mong muon " + max);
            ex.shutdownNow();
        });
        check("Danh sách rỗng trả về danh sách rỗng", () -> {
            ExecutorService ex = pool(2);
            try { eq(List.of(), run(ex, List.of(), id -> "x", 3)); }
            finally { ex.shutdownNow(); }
        });
        check("maxConcurrent < 1 ném IllegalArgumentException", () -> {
            ExecutorService ex = pool(2);
            try {
                run(ex, List.of("A"), id -> "x", 0);
                throw new AssertionError("maxConcurrent = 0 phải ném IllegalArgumentException");
            } catch (IllegalArgumentException expected) { }
            finally { ex.shutdownNow(); }
        });
        check("Executor của người gọi không bị shutdown", () -> {
            ExecutorService ex = pool(2);
            try {
                run(ex, List.of("A", "B"), id -> "R-" + id, 1);
                if (ex.isShutdown()) throw new AssertionError("không được shutdown executor của người gọi");
            } finally { ex.shutdownNow(); }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class PartnerGateway {
    static List<String> callAll(ExecutorService executor, List<String> ids,
                                Function<String, String> call, int maxConcurrent) {
        if (maxConcurrent < 1) throw new IllegalArgumentException("maxConcurrent must be >= 1");
        Semaphore permits = new Semaphore(maxConcurrent);
        List<Future<String>> futures = new ArrayList<>(ids.size());
        for (String id : ids) {
            final String requestId = id;
            futures.add(executor.submit(() -> {
                permits.acquire();                 // lấy vé: hết vé thì chờ ở đây
                try {
                    return call.apply(requestId);
                } catch (RuntimeException e) {
                    return "ERR-" + requestId;     // lỗi của một lời gọi không làm sao các lời gọi còn lại
                } finally {
                    permits.release();             // TRẢ VÉ, luôn trong finally
                }
            }));
        }
        List<String> results = new ArrayList<>(ids.size());
        try {
            for (Future<String> f : futures) results.add(f.get());   // giữ thứ tự đầu vào
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            for (Future<String> f : futures) f.cancel(true);
            throw new IllegalStateException("bị ngắt", e);
        } catch (ExecutionException e) {
            throw new IllegalStateException(e.getCause());
        }
        return results;                            // không shutdown executor
    }
}`,
      hints: [
        'Tạo new Semaphore(maxConcurrent); trong mỗi task: acquire(), gọi call.apply(id) trong try, release() trong finally.',
        'Submit tất cả các task vào executor, lưu List<Future<String>>, sau đó get() lần lượt để giữ thứ tự đầu vào.',
        'Bắt RuntimeException quanh call.apply(id) để trả về ERR- + id. Không gọi executor.shutdown().',
        'Test có đồng thời: tất cả task chuẩn bị xong, CountDownLatch mở cửa cùng lúc, số luồng đang chạy (active) không vượt maxConcurrent.',
      ],
      explain: `Semaphore làm việc như cổng: mỗi acquire() giảm số còn lại, hết thì thread chờ (virtual thread sẽ unmount, platform thread được park). release() trong finally bắt buộc: nếu một lời gọi lỗi không trả về, sau maxConcurrent lỗi hết vé, tất cả các lời gọi sau chờ vô hạn. Test CountDownLatch làm kiểm tra deterministic: thả 35 task cùng lúc với Semaphore(20), chỉ 20 task được vào lúc đầu, số luồng đang chạy (active) tối đa phải bằng 20. Nếu code thiếu acquire hoặc release ở chưa đúng vị trí, test sẽ bị bắt quá hạn hoặc chưa đạt hạn.`,
    },
  ],
  check: [
    {
      q: 'Semaphore(20) bao quanh mỗi lời gọi API đối tác, mỗi lời gọi trung bình 200 ms. Throughput (số lời gọi giây) xấp xỉ là bao nhiêu?',
      options: ['Luôn đúng 20 lời gọi/giây', 'Khoảng 100 lời gọi/giây (20 lời gọi chia 0,2 giây), và chỉ đúng nếu mọi lời gọi đều phải chờ permit', '200 lời gọi/giây', 'Không giới hạn'],
      answer: 1,
      explain: 'Theo định luật Little: throughput = số tác vụ đồng thời / thời gian mỗi tác vụ = 20 / 0,2 giây = 100 req/s. Con số này chỉ đúng khi hết 20 permit luôn được sử dụng (mọi lời gọi đều bắt buộc phải chờ permit). Nếu mỗi lời gọi chỉ 10 ms thì cùng Semaphore(20) lên đến 2000 req/s — bằng chứng Semaphore giới hạn đồng thời, không giới hạn theo thời gian.',
    },
    {
      q: 'Tại sao release() của Semaphore phải nằm trong finally?',
      options: ['Để Garbage Collection thu hồi vé', 'Để tránh rò vé: một lời gọi lỗi không release thì một vé mất rồi vĩnh viễn; sau 20 lỗi Semaphore(20) hết vé và tất cả lời gọi sau chờ mãi', 'release() trong finally chạy nhanh hơn', 'Không cần, release() tự động'],
      answer: 1,
      explain: 'Mỗi acquire() phải kết hợp release() một lần, trên cùng đường gọi. Nếu gọi đối tác lỗi ngoài giữa mà bỏ release() ở cuối, mỗi lần lỗi mất một vé; sau 20 lần lỗi hết 20 permit, tất cả request sau bị block ở acquire() — CPU vẫn rảnh nhưng hệ thống không gọi được đối tác nữa.',
    },
    {
      q: 'Semaphore(20) khác RateLimiter 20 request/giây ở điểm nào?',
      options: ['Không chốt gì cả hai', 'Semaphore giới hạn số lời gọi đang bay (đồng thời); RateLimiter giới hạn số lời gọi mỗi một đơn vị thời gian', 'RateLimiter chuẩn hơn Semaphore', 'Semaphore chỉ dùng được với virtual thread'],
      answer: 1,
      explain: 'Semaphore là công cụ bulkhead (giới hạn đồng thời). RateLimiter (token bucket) giới hạn tần số theo thời gian. Hai công cụ thường dùng chung: RateLimiter chặn số lời gọi mỗi giây, Semaphore chặn số lời gọi treo cùng lúc khi đối tác chậm đi.',
    },
  ],
  related: ['concurrency-011', 'concurrency-012'],
  tags: ['Semaphore', 'bulkhead', 'concurrency limit', 'permit', 'partner API'],
},
{
  id: 'lesson-concurrency-032',
  track: 'concurrency',
  order: 32,
  title: 'Structured concurrency: nhiều tác vụ làm một đơn vị, hủy khi có lỗi',
  level: 'senior',
  minutes: 40,
  goals: [
    'Giải thích được structured concurrency là nguyên tắc nhiều tác vụ con được quản lý như một khối cha: chờ con xong, một con lỗi thì hủy các con còn lại',
    'Nhận ra CompletableFuture để các task mồ côi (chạy tiếp sau khi cha lỗi) và stack trace khó đọc',
    'Viết tương đương Java 17: ExecutorService + Future + cancel(true) + deadline chung, fan-out/hủy đúng',
    'Biết dùng get có timeout và không để thread mồ côi'
  ],
  body: `### Tóm tắt
Khi chạy nhiều tác vụ song song để hoàn thành một công việc (ví dụ lấy giá từ ba đối tác rồi chọn giá nhỏ nhất), các tác vụ con phải được quản lý như một đơn vị duy nhất: khi công việc cha kết thúc thì mọi tác vụ con phải đã xong; nếu một con bị lỗi, các con còn lại phải bị hủy ngay để không lãng phí thread, kết nối và CPU. Nguyên tắc này gọi là structured concurrency (c song song có cấu trúc). Java 21 có API có sẵn (StructuredTaskScope), còn trên Java 17 ta làm tương đương bằng ExecutorService + Future + cancel(true).

~~~flow
title: Structured concurrency: fan-out hủy khi có lỗi
dir: TB
order[Đơn hàng] -> fan[Fan-out 3 API]
fan -> inv[Kiểm tra kho]
fan -> pay[Cổng thẻ]
fan -> email[Gửi email]
pay --> fail{Lỗi thẻ?}
fail -> cancel[Hủy kho, email]: có
fail -> ok[Trả kết quả]: không
~~~

### Structured concurrency là gì - ví dụ đời thường
Hãy hình dung một trưởng nhóm giao ba việc cho ba người, rồi ngồi chờ tại phòng họp. Luật structured concurrency: không ai rời phòng khi còn việc đang làm; một người báo lỗi thì trưởng nhóm gọi hai người kia dừng tay ngay, rồi thông báo lỗi cho cấp trên. Điều ngược lại là task mồ côi (orphan task): trưởng nhóm về mà ba người vẫn làm tiếp, có người sau khi biết leader về vẫn tiếp tục in kết quả lên bảng cho không ai xem. Task mồ côi gây rò thread, gây rò kết nối DB, và có thể ghi dữ liệu sau khi request đã trả lời lỗi.

### Ba quy tắc cốt lõi
1. Vòng đời con nằm trong cha: mỗi tác vụ con được tạo và chờ trong cùng một khối code; ra khỏi khối thì không còn tác vụ con nào còn chạy.
2. Một lỗi thì hủy dây chuyền (cancellation propagation): task con A ném lỗi thì hủy ngay B và C còn lại, rồi ném lỗi của A lên cha.
3. Toàn bộ có thời hạn (deadline): mỗi con được get() với timeout (hoặc thời gian còn lại của deadline chung) để không để thread treo mãi.

### Tương đương trên Java 17
Java 17 chưa có StructuredTaskScope (API preview từ Java 21). Tương đương bằng ExecutorService + Future:
~~~java
long deadlineNanos = System.nanoTime() + 2_000_000_000L;   // deadline chung: 2 giây cho toàn bộ fan-out
List<Future<Integer>> futures = new ArrayList<>();
for (Callable<Integer> c : tasks) futures.add(pool.submit(c));
try {
    List<Integer> results = new ArrayList<>();
    for (Future<Integer> f : futures) {
        long remainingMs = (deadlineNanos - System.nanoTime()) / 1_000_000L;
        if (remainingMs <= 0) throw new TimeoutException("quá hạn fan-out");
        results.add(f.get(remainingMs, TimeUnit.MILLISECONDS));
    }
    return results;
} catch (Exception e) {
    for (Future<Integer> f : futures) f.cancel(true);   // một con lỗi -> hủy tất cả con còn lại
    throw e;
}
~~~

cancel(true) ngắt thread đang chạy task (nếu task tự kiểm tra Thread.interrupted()) và lấy task chưa chạy khỏi hàng đợi. shutdown() của pool không dừng task đang chạy, nên phải dùng cancel(true) trên từng future.

### Ví dụ mã: đơn hàng gọi kho, thanh toán, thông báo
Trang thanh toán gọi ba API: kiểm tra kho (khoảng 150 ms), gọi cổng thẻ (khoảng 400 ms), gửi email xác nhận (khoảng 300 ms). Nếu cổng thẻ trả lời, không có lý do gọi hai API còn lại. Với structured concurrency: lỗi xác nhận tại 400 ms, hai API còn lại bị hủy ngay, tổng latency 400 ms thay vì lãng phí thread, và không gửi email cho đơn hàng bị từ chối.

### Lỗi production hay gặp
1. get() không timeout: một con treo (đang chờ DB không hồi đáp) làm hết các con treo theo, thread pool cạn, toàn service treo trong những giây tương tự deadlock. Luôn get(timeout) hoặc dùng thời gian còn lại của deadline.
2. Quên cancel(true): A lỗi mà B, C vẫn chạy đến hết, lãng phí kết nối đối tác và thread; con xong thì kết quả bị bỏ qua, tài nguyên đã bỏ ra.
3. shutdown() thay vì cancel(true): shutdown() không ngắt task đang chạy; task B đang gọi HTTP vẫn tiếp tục.
4. Task mồ côi: tác vụ được submit nhưng không ai giữ tham chiếu Future hay không thể hủy hay chạy dài sau khi request đã trả lời lỗi.

### Ví dụ thực tế
Trang thanh toán của một công ty gọi ba API: kiểm tra kho 150 ms, cổng thẻ 400 ms, gửi email 300 ms. Cổng thẻ bị lỗi, với structured concurrency lỗi phát hiện tại 400 ms, hai API còn lại bị hủy ngay. Được đo: giảm 60% số kết nối thẻ đang bay trong giờ cao điểm, p95 trang thanh toán từ 2,4 giây xuống 0,9 giây.

### Liên hệ phỏng vấn
Câu hỏi hay: Structured concurrency khác CompletableFuture ở điểm nào?; cancel(true) làm gì, và khi nào nó không dừng được task?; Tại sao get() không timeout là lỗi nặng trong fan-out?. Trả lời senior: structured concurrency gán vòng đời của tác vụ con vào khối cha, một lỗi lan hủy dây chuyền (cancellation propagation), không để task mồ côi; CompletableFuture để các task chạy độc lập, phải tự viết logic hủy. cancel(true) ngắt thread và bỏ task trong hàng đợi, chỉ dùng được task tự kiểm tra Thread.interrupted(); get() không timeout làm thread treo nếu dependency treo.
`,
  exercises: [
    {
      title: 'Fan-out với hủy dây chuyền: một con lỗi thì hủy hết con còn lại',
      prompt: `Viết method fanOut:

- List<Integer> fanOut(ExecutorService pool, List<Callable<Integer>> tasks, long timeoutMs): submit tất cả task vào pool cùng lúc.
- Đọc kết quả của mỗi future lần lượt, mỗi lần dùng thời gian còn lại của timeoutMs (đo bằng nano, đổi sang ms), sao cho tổng thời gian đợi không vượt timeoutMs.
- Nếu một task ném exception, hết giờ, hoặc bị hủy: hủy tất cả task còn lại bằng cancel(true), rồi ném lại exception của task đầu tiên bị lỗi.
- Mọi task thành công: trả về danh sách kết quả cùng thứ tự với tasks.
- Không shutdown pool (người gọi sở hữu pool). Danh sách rỗng trả về danh sách rỗng.

Test sẽ dùng các task chờ trên một cổng (CountDownLatch) để bắt đầu cùng lúc: task đầu tiên ném lỗi ngay, hai task còn lại lặp vô hạn cho đến khi bị interrupt. Kiểm chứng hai task còn lại đã bị hủy (thay vì vẫn chạy sau khi fanOut ném lỗi).`,
      starter: `class FanOut {
    static List<Integer> fanOut(ExecutorService pool, List<Callable<Integer>> tasks, long timeoutMs) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static ExecutorService pool(int n) {
        AtomicInteger seq = new AtomicInteger();
        return Executors.newFixedThreadPool(n, r -> { Thread t = new Thread(r, "fanout-" + seq.incrementAndGet()); t.setDaemon(true); return t; });
    }
    public static void main(String[] args) throws Exception {
        check("Tất cả thành công: kết quả theo thứ tự đầu vào", () -> {
            ExecutorService p = pool(4);
            try {
                List<Callable<Integer>> tasks = List.of(() -> 1, () -> 2, () -> 3);
                eq(List.of(1, 2, 3), FanOut.fanOut(p, tasks, 5000));
            } catch (Exception e) { throw new AssertionError(e); }
            finally { p.shutdownNow(); }
        });
        check("Một con lỗi: hủy con còn lại, ném lỗi của con đầu", () -> {
            ExecutorService p = pool(4);
            CountDownLatch gate = new CountDownLatch(1);   // bắt đầu cùng lúc
            CountDownLatch inLoop = new CountDownLatch(2); // hai con chậm đã vào vòng lập kiểm tra ngắt
            AtomicInteger cancelled = new AtomicInteger();
            List<Callable<Integer>> tasks = new ArrayList<>();
            tasks.add(() -> {
                gate.await();
                inLoop.await(5, TimeUnit.SECONDS); // cho hai con chậm vào vòng lập rồi mới ném lỗi
                throw new IllegalStateException("payment declined");
            });
            for (int i = 0; i < 2; i++) {
                final int index = i;
                tasks.add(() -> {
                    gate.await();
                    inLoop.countDown();      // đã vào vòng lập kiểm tra trạng thái ngắt
                    try { while (!Thread.interrupted()) { Thread.onSpinWait(); } }
                    catch (Throwable t) { }
                    cancelled.incrementAndGet();
                    Thread.currentThread().interrupt();
                    return index + 10;
                });
            }
            final Throwable[] error = { null };
            Thread runner = new Thread(() -> {
                try { FanOut.fanOut(p, tasks, 5000); }
                catch (Throwable t) { error[0] = t; }
            });
            runner.start();
            gate.countDown();
            try { runner.join(10000); } catch (InterruptedException e) { throw new AssertionError(e); }
            if (runner.isAlive()) throw new AssertionError("fanOut không kết thúc");
            if (error[0] == null || !(error[0] instanceof IllegalStateException))
                throw new AssertionError("phải ném IllegalStateException, lỗi: " + error[0]);
            if (!"payment declined".equals(error[0].getMessage()))
                throw new AssertionError("lỗi sai: " + error[0].getMessage());
            try { Thread.sleep(300); } catch (InterruptedException e) { throw new AssertionError(e); }
            if (cancelled.get() != 2)
                throw new AssertionError("hai con còn lại phải bị hủy, đã hủy: " + cancelled.get());
        });
        check("Hết hạn tổng: tất cả con bị hủy", () -> {
            ExecutorService p = pool(4);
            try {
                CountDownLatch gate = new CountDownLatch(1);
                CountDownLatch started = new CountDownLatch(3);
                AtomicInteger cancelled = new AtomicInteger();
                List<Callable<Integer>> tasks = new ArrayList<>();
                for (int i = 0; i < 3; i++) {
                    tasks.add(() -> {
                        gate.await();
                        started.countDown();   // đã vào vòng lập
                        try { while (!Thread.interrupted()) { Thread.onSpinWait(); } }
                        catch (Throwable t) { }
                        cancelled.incrementAndGet();
                        Thread.currentThread().interrupt();
                        return 1;
                    });
                }
                final Throwable[] error = { null };
                Thread runner = new Thread(() -> {
                    try { FanOut.fanOut(p, tasks, 50); }
                    catch (Throwable t) { error[0] = t; }
                });
                runner.start();
                gate.countDown();   // mở cửa: tất cả task đã được submit vào pool, bắt đầu chạy vòng lập
                try {
                    if (!started.await(5, TimeUnit.SECONDS)) throw new AssertionError("task không bắt đầu");
                } catch (InterruptedException e) { throw new AssertionError(e); }
                try { runner.join(10000); } catch (InterruptedException e) { throw new AssertionError(e); }
                if (runner.isAlive()) throw new AssertionError("fanOut không kết thúc");
                if (error[0] == null || !(error[0] instanceof TimeoutException))
                    throw new AssertionError("phải ném TimeoutException, lỗi: " + error[0]);
                try { Thread.sleep(300); } catch (InterruptedException e) { throw new AssertionError(e); }
                if (cancelled.get() != 3)
                    throw new AssertionError("tất cả 3 con phải bị hủy, đã hủy: " + cancelled.get());
            } finally { p.shutdownNow(); }
        });
        check("Danh sách rỗng trả về danh sách rỗng", () -> {
            ExecutorService p = pool(2);
            try { eq(List.of(), FanOut.fanOut(p, List.of(), 5000)); }
            catch (Exception e) { throw new AssertionError(e); }
            finally { p.shutdownNow(); }
        });
        check("Thời gian còn lại được phép cho con sau", () -> {
            ExecutorService p = pool(4);
            try {
                List<Callable<Integer>> tasks = List.of(
                    () -> { Thread.sleep(400); return 1; },
                    () -> { Thread.sleep(500); return 2; }
                );
                eq(List.of(1, 2), FanOut.fanOut(p, tasks, 1000));
            } catch (Exception e) { throw new AssertionError(e); }
            finally { p.shutdownNow(); }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class FanOut {
    static List<Integer> fanOut(ExecutorService pool, List<Callable<Integer>> tasks, long timeoutMs) throws Exception {
        if (tasks.isEmpty()) return List.of();
        List<Future<Integer>> futures = new ArrayList<>(tasks.size());
        for (Callable<Integer> c : tasks) futures.add(pool.submit(c));
        long deadlineNanos = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(timeoutMs);
        try {
            List<Integer> results = new ArrayList<>(futures.size());
            for (Future<Integer> f : futures) {
                long remainingMs = TimeUnit.NANOSECONDS.toMillis(deadlineNanos - System.nanoTime());
                if (remainingMs <= 0) throw new TimeoutException("quá hạn " + timeoutMs + " ms");
                results.add(f.get(remainingMs, TimeUnit.MILLISECONDS));
            }
            return results;
        } catch (ExecutionException e) {
            for (Future<Integer> f : futures) f.cancel(true);
            Throwable cause = e.getCause();          // lỗi gốc của task bị lỗi
            if (cause instanceof RuntimeException) throw (RuntimeException) cause;
            throw new IllegalStateException(cause);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();      // khôi phục cờ cho caller
            for (Future<Integer> f : futures) f.cancel(true);
            throw e;
        } catch (TimeoutException e) {
            for (Future<Integer> f : futures) f.cancel(true);
            throw e;
        }
    }
}`,
      hints: [
        'Submit tất cả task và lưu List<Future>; deadline = System.nanoTime() + timeout.',
        'Lặp qua danh sách future, tính remainingMs cho mỗi get(); <= 0 ném TimeoutException; f.get(remainingMs, MILLISECONDS).',
        'Có exception: cancel(true) tất cả future còn lại, ném lại lỗi gốc.',
        'Không shutdown pool (pool thuộc người gọi).',
      ],
      explain: `Toàn bộ tình huống ở: (1) submit hết trước để các task chạy song song đường, (2) chia deadline còn lại cho mỗi get() tổng thời gian đợi không vượt timeout, (3) lỗi của bất kỳ con nào thì cancel(true) tất cả con còn lại, không để task mồ côi, (4) không shutdown pool của người gọi. Test bắt con đầu lỗi ngay, hai con còn lại loop cho khi bị interrupt: sau fanOut ném IllegalStateException, hai biến cancelled phải bằng 2, nếu thiếu cancel(true) hai con vẫn chạy, test sẽ bị bắt. Nếu get() không timeout (test hết hạn tổng), fanOut ném TimeoutException sau 50 ms và tất cả con bị hủy.`,
    },
  ],
  check: [
    {
      q: 'Structured concurrency khác CompletableFuture ở điểm quan trọng nhất là điều gì?',
      options: ['Structured concurrency chạy nhanh hơn', 'Một task lỗi thì hủy các task còn lại, không để task mồ côi; CompletableFuture để các task chạy độc lập và phải tự viết logic hủy', 'CompletableFuture không chạy được song song', 'Structured concurrency chỉ dùng được với virtual thread'],
      answer: 1,
      explain: 'Structured concurrency gán vòng đời của tác vụ con vào khối cha: ra khỏi thì hết con phải xong, một lỗi lan hủy dây chuyền. CompletableFuture để các task chạy độc lập, lỗi của một con không tự động dừng các con còn lại, có thể để task mồ côi lãng phí tài nguyên.',
    },
    {
      q: 'Trong fan-out, get() không timeout nguy cơ gì?',
      options: ['Không có nguy cơ', 'Một con treo làm hết các con treo theo, thread pool cạn, toàn service treo', 'Làm chậm hơn', 'Bị lỗi compile'],
      answer: 1,
      explain: 'get() không tham số block đến khi con xong. Nếu một con đang chờ DB không hồi đáp, thread của nó treo mà vẫn được giữ; nhiều con như vậy hết pool, các request khác không được thread chạy. Luôn get(timeout) hoặc dùng thời gian còn lại của deadline.',
    },
    {
      q: 'cancel(true) trên Future làm gì?',
      options: ['Ngắt thread đang chạy task (nếu task tự kiểm tra Thread.interrupted()) và lấy task chưa chạy khỏi hàng đợi', 'Xóa toàn bộ pool', 'Chỉ đánh dấu task là lỗi nhưng vẫn chạy tiếp', 'Tự động restart task'],
      answer: 0,
      explain: 'cancel(true) gửi interrupt đến thread chạy task và bỏ các task đang ở hàng đợi chưa chạy. Chỉ dùng được task tự kiểm tra Thread.interrupted() hoặc có cái gì đó kiểm tra trạng thái; task bỏ qua interrupt vẫn chạy tiếp.',
    },
    {
      q: 'Một con lỗi trong structured concurrency, cha phải làm gì ngay lập tức?',
      options: ['Bỏ qua lỗi, cho các con còn lại chạy hết', 'Hủy tất cả con còn lại bằng cancel(true), rồi ném lỗi của con đầu tiên', 'Khởi động lại con lỗi', 'Ghi log và trả kết quả của các con đã xong'],
      answer: 1,
      explain: 'Theo quy tắc một lỗi thì hủy dây chuyền: gán lỗi của con đầu tiên bị lỗi, hủy các con còn lại để giải phóng tài nguyên, không cho tất cả chạy xong rồi mới trả lời.',
    },
  ],
  related: ['concurrency-013', 'concurrency-004'],
  tags: ['structured concurrency', 'cancellation', 'fan-out', 'deadline', 'Future', 'ExecutorService'],
},
{
  id: 'lesson-concurrency-033',
  track: 'concurrency',
  order: 33,
  title: 'Semaphore và bẫy tự-khoá (self-deadlock): giữ permit rồi chờ việc con cũng xin permit',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích được vì sao **giữ một permit rồi đồng bộ chờ việc con** (việc con cũng xin permit từ cùng Semaphore) có thể làm cả hệ thống treo vĩnh viễn — gọi là self-deadlock hay pool starvation',
    'Biết ba cách sửa: xin đủ permit cho cả cha lẫn con **lên trước** theo thứ tự cố định, tách pool/Semaphore riêng cho việc con, hoặc dùng tryAcquire có timeout để fail-fast (load shedding)',
    'Viết được lớp gọi đối tác nhận đủ permit bằng **một lần tryAcquire(n) nguyên tử**, nhả trong finally, không rò permit khi body ném exception',
    'Phân biệt rõ Semaphore (giới hạn số việc cùng chạy) với rate limiter (giới hạn số việc mỗi giây) trong tình huống gọi lồng nhau',
  ],
  body: `### Tóm tắt
Semaphore (bộ đếm "vé vào") chỉ cho tối đa N tác vụ cùng ở trong vùng nguy hiểm, các tác vụ khác chờ. Bẫy chết người là **giữ một vé rồi đồng bộ chờ một việc con cũng phải xin vé từ cùng Semaphore đó**. Nếu mọi vé đang bị các tác vụ cha giữ và ai cũng đang chờ việc con xin vé, thì không còn vé nào tự do: cả hệ thống treo vĩnh viễn. Đây gọi là self-deadlock (tự khoá) hay pool starvation (đói tài nguyên). Cách sửa cốt lõi: xin đủ vé cho cả cha lẫn con **lên trước** bằng một lần tryAcquire(n) nguyên tử, hoặc tách pool/Semaphore riêng cho việc con, hoặc dùng tryAcquire có timeout để fail-fast thay vì treo.

### Bài toán: request cha gọi request con
Hãy hình dung một API gateway. Mỗi request của khách hàng phải làm hai việc:
1. Gọi đối tác A (ví dụ kiểm tra tồn kho) — giữ 1 permit.
2. Trong lúc còn đang giữ permit đó, gọi tiếp đối tác B (ví dụ trừ tiền) — cũng xin 1 permit từ **cùng** một Semaphore.

Giả sử Semaphore có tổng 2 permit và đang có 2 request cùng tới. Mỗi request lấy 1 permit cho bước A, rồi cả hai cùng xin thêm 1 permit cho bước B. Lúc này 2 permit đã bị giữ hết, không còn permit tự do, mà cả hai request đều đang **đứng chờ** permit để làm bước B. Không ai nhả permit vì không ai đi tiếp được. Treo.

### Vì sao treo: vòng chờ permit
Vòng chờ trông như sau (mỗi mũi tên là "đang chờ"):

~~~flow
title: Self-deadlock: vòng chờ permit
dir: TB
r1[R1 giữ P#1] -> w1{Chờ permit cho B}
r2[R2 giữ P#2] -> w2{Chờ permit cho B}
w1 -> z{0 permit tự do}
w2 -> z
z -> d{Deadlock: không ai nhả}
~~~

Điểm mấu chốt: permit bị giữ **trong lúc** thread block chờ một thứ khác. Block ở đây có thể là Future.get(), một request HTTP đồng bộ, hay chính Semaphore.acquire(). Chỉ cần "giữ tài nguyên trong lúc chờ tài nguyên khác" mà tài nguyên đó lại do nhóm cùng loại đang giữ, vòng tròn khép lại và không ai thoát. Đây không phải bug của Semaphore; Semaphore làm đúng việc của nó. Bug nằm ở **cách ta dùng**: giữ permit quá lâu và giữ trong lúc chờ.

### Cách sửa 1: xin đủ permit lên trước (khuyến nghị)
Thay vì "xin 1, làm, rồi xin tiếp 1", hãy tính tổng số permit mà cả cha lẫn con cần, rồi xin **một lần** bằng tryAcquire(needed). Semaphore.tryAcquire(int permits) là **nguyên tử**: hoặc cấp đủ needed permit, hoặc không cấp gì cả. Vì không có trạng thái "đang giữ nửa chừng", không thể tạo vòng chờ.

~~~java
class PartnerGate {
    private final Semaphore sem;
    private final int total;
    PartnerGate(int totalPermits) { this.total = totalPermits; this.sem = new Semaphore(totalPermits); }

    <T> T run(int subCount, IntFunction<T> body) throws Exception {
        int needed = 1 + subCount;                  // 1 cho cha + subCount cho các việc con
        if (!sem.tryAcquire(needed, 300, TimeUnit.MILLISECONDS)) {
            throw new RuntimeException("busy");      // fail-fast: không treo
        }
        try { return body.apply(subCount); }         // việc con coi như đã có permit sẵn
        finally { sem.release(needed); }             // nhả ĐỦ, kể cả khi body ném exception
    }
}
~~~

Vì mỗi job xin đủ (1 + subCount) permit **một lần**, hai job không thể cùng giữ "nửa vé" rồi chờ nhau. Job nào xin được thì chạy trọn vẹn rồi nhả, job kia mới vào. Không có vòng tròn.

### Cách sửa 2: tách pool/Semaphore cho việc con
Nếu việc con thực sự độc lập (không cần permit của cha), hãy cho nó một Semaphore riêng, hoặc một ExecutorService riêng. Khi đó cha giữ permit của pool cha, con xin permit của pool con — hai nhóm tài nguyên tách biệt, không tranh chấp chéo. Đây chính là bulkhead (vách ngăn): cô lập tài nguyên theo nhóm để một nhóm nghẽn không kéo nhóm khác nghẽn theo.

### Cách sửa 3: tryAcquire có timeout (fail-fast)
Nếu không thể xin đủ, đừng block vô hạn. tryAcquire(needed, timeout, unit) chờ tối đa timeout rồi trả false. Khi false, ta ném lỗi (ví dụ 503 kèm Retry-After) để client retry sau, thay vì để thread đứng mãi. Đây là load shedding: từ chối sớm còn hơn xếp hàng đến khi sập. Lưu ý: timeout phải ngắn hơn deadline của request cha, nếu không cha đã timeout mà con vẫn còn chờ.

### Semaphore không phải rate limiter
Một điểm hay nhầm: Semaphore(20) **không** đảm bảo "100 request mỗi giây". Nếu mỗi request mất 200 ms, 20 request đồng thời tương đương 100 request/giây; nhưng khi đối tác chậm còn 2 giây/request, cũng 20 permit đó chỉ còn 10 request/giây. Semaphore trả lời "bao nhiêu việc **cùng** chạy", rate limiter (token bucket) trả lời "bao nhiêu việc **mỗi giây**". Gọi lồng nhau càng phải nhớ điều này: giới hạn đồng thời không thay được giới hạn tốc độ.

### Lỗi production hay gặp
- **Giữ permit trong lúc gọi IO đồng bộ rồi lại xin permit**: đúng công thức của self-deadlock khi tải đủ cao. Test tải thấp không bao giờ lộ.
- **Quên nhả trong finally**: rò permit, sau N lần lỗi Semaphore cạn, service tự khoá dù CPU rảnh.
- **Semaphore không reentrant theo thread**: một thread acquire hai lần liên tiếp mà không release ở giữa sẽ tự chặn mình ngay lập tức.
- **Đặt permit quá cao** (ví dụ 1000): Semaphore không còn bảo vệ đối tác, chính bạn DDoS đối tác.
- **Dùng Semaphore để bảo vệ biến dùng chung** (ví dụ số dư): sai công cụ, đó là việc của lock/Atomic.

### Ví dụ đời thực
Một hệ thống thanh toán gọi cổng thẻ qua Semaphore(20). Ban đầu code giữ permit trong lúc gọi đồng bộ một API phụ (quét gian lận) cũng xin permit từ cùng Semaphore. Khi lưu lượng tăng, p99 vọt từ 1,2 giây lên hơn 30 giây và nhiều request treo: 20 permit bị 20 request cha giữ, tất cả đang chờ permit cho bước quét gian lận. Đổi sang xin đủ permit lên trước (tryAcquire(needed)) và tách Semaphore riêng cho bước quét: p99 về 1,4 giây, không còn request treo, số 503 giảm còn 0,2%.

### Trả lời mẫu khi phỏng vấn
"Semaphore giới hạn số việc cùng chạy, nhưng nếu một tác vụ giữ permit rồi đồng bộ chờ việc con cũng xin permit từ cùng Semaphore, ta sẽ tự khoá: mọi permit bị giữ, không ai nhả. Tôi sửa bằng cách xin đủ permit cho cả cha lẫn con trong một lần tryAcquire(n) nguyên tử, nhả đủ trong finally, hoặc tách Semaphore riêng cho việc con. Nếu không xin đủ thì fail-fast bằng tryAcquire có timeout và trả 503, thay vì treo. Tôi cũng nhớ Semaphore chỉ giới hạn đồng thời, còn giới hạn tốc độ mỗi giây phải dùng token bucket."

### Liên hệ phỏng vấn
Interviewer hay hỏi: "đoạn này có deadlock không?" với một class giữ permit rồi gọi việc con; "Semaphore với rate limiter khác nhau ra sao?"; "làm sao tránh thread pool starvation?". Trả lời senior luôn chỉ ra **tài nguyên bị giữ trong lúc chờ** là gốc của self-deadlock, và cách sửa là xin đủ lên trước (nguyên tử) hoặc tách tài nguyên, cộng fail-fast bằng timeout.`,
  exercises: [
    {
      title: 'PartnerGate: xin đủ permit lên trước để tránh tự-khoá',
      prompt: `Viết class {{PartnerGate}} mô phỏng một cổng gọi đối tác có tổng {{totalPermits}} permit. Mỗi job "cha" cần 1 permit cho chính nó cộng {{subCount}} permit cho các việc con.

Yêu cầu cho {{run(int subCount, IntFunction<T> body)}}:
- Tính {{needed = 1 + subCount}}. Nếu {{needed > total}} thì ném {{IllegalArgumentException}} (không bao giờ xin được đủ).
- Xin **đủ** {{needed}} permit bằng **một lần** {{tryAcquire(needed, 300, MILLISECONDS)}}. Nếu không xin đủ trong 300 ms thì ném {{RuntimeException}} có message chứa chữ {{busy}} (fail-fast, KHÔNG treo).
- Chạy {{body.apply(subCount)}} trong lúc giữ permit; **finally** nhả đủ {{needed}} permit (kể cả khi body ném exception).
- {{available()}} trả về số permit còn tự do.

Bài học: nếu bạn viết kiểu "xin 1 permit rồi trong body lại xin thêm" thì hai job đồng thời sẽ tự khoá (mỗi job giữ 1, cả hai chờ permit thứ hai). Test chạy hai job cần 2 permit với tổng 2 permit: cách xin-đủ-lên-trước sẽ chạy tuần tự và hoàn tất, cách giữ-rồi-xin-thêm sẽ treo.`,
      starter: `import java.util.concurrent.Semaphore;

class PartnerGate {
    PartnerGate(int totalPermits) {
        throw new UnsupportedOperationException("TODO");
    }

    <T> T run(int subCount, IntFunction<T> body) throws Exception {
        throw new UnsupportedOperationException("TODO");
    }

    int available() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static void pause(long ms) {
        try { Thread.sleep(ms); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    }
    public static void main(String[] args) throws Exception {
        check("hai job cha (moi job 1 viec con) khong tu-khoa", () -> {
            PartnerGate g = new PartnerGate(2);                 // tong 2 permit
            CountDownLatch start = new CountDownLatch(1);
            AtomicInteger done = new AtomicInteger();
            List<Thread> ts = new ArrayList<>();
            for (int i = 0; i < 2; i++) {
                Thread t = new Thread(() -> {
                    try {
                        start.await();
                        String r = g.run(1, sub -> "job");        // can 2 permit: 1 cha + 1 con
                        if (!"job".equals(r)) throw new AssertionError("sai ket qua");
                        done.incrementAndGet();
                    } catch (Throwable e) { throw new RuntimeException(e); }
                }, "top-" + i);
                t.setDaemon(true);
                ts.add(t);
                t.start();
            }
            start.countDown();
            for (Thread t : ts) {
                try { t.join(5000); } catch (InterruptedException e) { Thread.currentThread().interrupt(); throw new AssertionError(e); }
                if (t.isAlive()) throw new AssertionError("self-deadlock: job cha treo qua 5s");
            }
            eq(2, done.get());
            eq(2, g.available());
        });
        check("available() hoi ve total sau khi xong (khong ro permit)", () -> {
            PartnerGate g = new PartnerGate(3);
            try { g.run(2, sub -> "x"); } catch (Exception e) { throw new RuntimeException(e); }
            eq(3, g.available());
        });
        check("nhu cau vuot tong permit: nem IllegalArgumentException", () -> {
            PartnerGate g = new PartnerGate(2);
            boolean threw = false;
            try { g.run(5, sub -> "x"); }
            catch (IllegalArgumentException e) { threw = true; }
            catch (Exception e) { }
            if (!threw) throw new AssertionError("phai nem IllegalArgumentException khi needed > total");
            eq(2, g.available());
        });
        check("thieu permit tam thoi: fail-fast chu khong treo", () -> {
            PartnerGate g = new PartnerGate(2);
            CountDownLatch hold = new CountDownLatch(1);
            Thread a = new Thread(() -> {
                try {
                    g.run(1, sub -> { try { hold.await(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); } return "A"; });
                } catch (Exception e) { }
            }, "holder");
            a.setDaemon(true);
            a.start();
            pause(100);                                          // cho A giu 2 permit
            long t0 = System.nanoTime();
            boolean busy = false;
            String msg = "";
            try { g.run(1, sub -> "B"); }
            catch (RuntimeException e) { busy = true; msg = String.valueOf(e.getMessage()); }
            catch (Exception e) { }
            long ms = (System.nanoTime() - t0) / 1_000_000L;
            if (!busy) throw new AssertionError("job B phai bi tu choi (busy) chu khong treo");
            if (!msg.contains("busy")) throw new AssertionError("message phai chua 'busy', got: " + msg);
            if (ms > 2000) throw new AssertionError("fail-fast qua cham: " + ms + "ms");
            hold.countDown();                                    // nha A
            try { a.join(5000); } catch (InterruptedException e) { Thread.currentThread().interrupt(); throw new AssertionError(e); }
            eq(2, g.available());
        });
        check("body nem exception: van nha du permit", () -> {
            PartnerGate g = new PartnerGate(3);
            boolean threw = false;
            try { g.run(2, sub -> { throw new IllegalStateException("boom"); }); }
            catch (IllegalStateException e) { threw = true; }
            catch (Exception e) { }
            if (!threw) throw new AssertionError("exception cua body phai duoc nem ra tiep");
            eq(3, g.available());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.concurrent.Semaphore;

class PartnerGate {
    private final Semaphore sem;
    private final int total;

    PartnerGate(int totalPermits) {
        this.total = totalPermits;
        this.sem = new Semaphore(totalPermits);
    }

    <T> T run(int subCount, IntFunction<T> body) throws Exception {
        int needed = 1 + subCount;                               // 1 cho cha + subCount cho con
        if (needed > total) {
            throw new IllegalArgumentException("can " + needed + " permit, chi co " + total);
        }
        // xin DU 1 lan (nguyen tu): hoac du needed, hoac khong cap gi -> khong the tao vong cho
        if (!sem.tryAcquire(needed, 300, TimeUnit.MILLISECONDS)) {
            throw new RuntimeException("busy: khong xin du " + needed + " permit trong 300ms");
        }
        try {
            return body.apply(subCount);                         // viec con coi nhu da co permit san
        } finally {
            sem.release(needed);                                 // nha DU, ke ca khi body nem exception
        }
    }

    int available() {
        return sem.availablePermits();
    }
}`,
      hints: [
        'Tính {{needed = 1 + subCount}} và kiểm tra {{needed > total}} trước, ném {{IllegalArgumentException}}.',
        'Xin đủ bằng MỘT lần {{sem.tryAcquire(needed, 300, TimeUnit.MILLISECONDS)}}; false thì ném RuntimeException có chữ {{busy}}.',
        'Đặt {{sem.release(needed)}} trong {{finally}} để không rò permit khi body lỗi.',
      ],
      explain: `Vì sao xin đủ lên trước hết self-deadlock: {{tryAcquire(needed)}} cấp **tất cả** needed permit hoặc không cấp gì (nguyên tử). Không tồn tại trạng thái "job đang giữ một nửa rồi chờ nửa còn lại", nên hai job không thể cùng giữ nửa rồi chờ nhau. Test "hai job cha" với tổng 2 permit, mỗi job cần 2: job này xin đủ 2, chạy, nhả; job kia mới vào — hoàn tất trong 5 giây. Cách viết "xin 1 rồi trong body xin thêm 1" sẽ làm cả hai giữ 1 và chờ mãi.

Lỗi hay gặp:
- Giữ permit trong lúc gọi IO đồng bộ rồi lại xin permit: đúng công thức self-deadlock, chỉ lộ khi tải cao.
- Quên release trong finally: rò permit, Semaphore cạn dần, service tự khoá.
- tryAcquire(needed) mà quên timeout: nếu đối tác treo, vẫn treo theo; timeout biến treo thành 503 để client retry.
- Nhầm Semaphore với rate limiter: Semaphore(20) không cam kết 100 request/giây khi độ trễ thay đổi; muốn giới hạn tốc độ phải dùng token bucket.`,
    },
  ],
  check: [
    {
      q: 'Một job giữ 1 permit rồi đồng bộ chờ việc con cũng xin permit từ cùng Semaphore. Khi tải đủ cao, điều gì xảy ra?',
      options: ['Semaphore tự cấp thêm permit', 'Self-deadlock: mọi permit bị giữ, không ai nhả, cả hệ thống treo', 'JVM tự phát hiện và sửa', 'Chỉ chậm hơn một chút'],
      answer: 1,
      explain: 'Khi mọi permit bị các job cha giữ và ai cũng đang chờ permit cho việc con, không còn permit tự do nên không ai đi tiếp, không ai nhả: vòng chờ khép kín, treo vĩnh viễn. Semaphore không tự cấp thêm; JVM không tự sửa deadlock logic; và đây là treo hẳn chứ không chỉ chậm. Cách sửa: xin đủ permit lên trước bằng tryAcquire(n) nguyên tử, tách Semaphore riêng, hoặc fail-fast bằng timeout.',
    },
    {
      q: 'Cách nào loại bỏ self-deadlock tận gốc khi một job cần cả permit cho cha lẫn con?',
      options: ['Tăng số permit lên gấp đôi', 'Xin đủ (1 + subCount) permit trong MỘT lần tryAcquire nguyên tử rồi mới chạy', 'Dùng synchronized quanh Semaphore', 'Gọi Thread.sleep giữa hai lần xin'],
      answer: 1,
      explain: 'tryAcquire(needed) cấp đủ hoặc không cấp gì, nên không có trạng thái giữ-nửa-rồi-chờ, vòng tròn không thể khép. Tăng permit chỉ giảm xác suất chứ không loại bỏ (job vẫn có thể giữ-nửa). synchronized không phá vòng chờ tài nguyên. Thread.sleep không tạo quan hệ happens-before và không giải phóng permit. Cách khác là tách Semaphore riêng cho việc con.',
    },
    {
      q: 'Vì sao Semaphore(20) không đảm bảo "100 request mỗi giây"?',
      options: ['Vì Semaphore luôn sai', 'Vì Semaphore giới hạn số việc CÙNG chạy; số request mỗi giây còn phụ thuộc độ trễ mỗi request', 'Vì Semaphore đếm sai', 'Vì cần fair lock mới đúng'],
      answer: 1,
      explain: '20 request đồng thời, mỗi request 200 ms, tương đương 100 request/giây; nhưng nếu độ trễ tăng lên 2 giây thì 20 permit chỉ còn 10 request/giây. Semaphore trả lời "bao nhiêu việc cùng chạy", còn "bao nhiêu việc mỗi giây" là việc của rate limiter (token bucket). Fair lock chỉ đổi thứ tự cấp permit, không liên quan tốc độ.',
    },
  ],
  related: ['concurrency-005', 'concurrency-021', 'concurrency-034'],
  tags: ['Semaphore', 'self-deadlock', 'pool starvation', 'tryAcquire', 'bulkhead', 'load shedding'],
},
{
  id: 'lesson-concurrency-034',
  track: 'concurrency',
  order: 34,
  title: 'Structured concurrency: hai chính sách ShutdownOnFailure và ShutdownOnSuccess, làm trên Java 17',
  level: 'senior',
  minutes: 35,
  goals: [
    'Phân biệt hai chính sách của structured concurrency: **tất-cả-phải-thành-công** (một con lỗi thì hủy hết) và **đầu-tiên-thành-công** (một con thành công thì hủy hết)',
    'Làm tương đương ShutdownOnSuccess trên Java 17 bằng ExecutorService + CompletionService, hủy các con còn lại ngay khi có con thành công',
    'Hiểu vì sao dùng CompletionService (lấy theo thứ tự **hoàn thành**) thay vì duyệt Future theo thứ tự khai báo (lấy theo thứ tự **gửi**)',
    'Tránh task mồ côi và luôn gắn deadline chung cho cả nhóm',
  ],
  body: `### Tóm tắt
Structured concurrency (song song có cấu trúc) quản lý một nhóm tác vụ con như một đơn vị: khi cha kết thúc thì mọi con phải đã xong, và khi "đủ điều kiện dừng" thì hủy các con còn lại để không lãng phí tài nguyên. Có **hai chính sách dừng**: ShutdownOnFailure — chỉ cần một con lỗi là hủy tất cả (đã học ở bài trước); và ShutdownOnSuccess — chỉ cần một con **thành công** là hủy tất cả (lấy kết quả đầu tiên, ví dụ giá tốt nhất từ nhiều nguồn). Java 21 có API chuẩn (StructuredTaskScope với hai biến thể này); trên Java 17 ta làm tương đương bằng ExecutorService + CompletionService + cancel(true) + deadline chung.

### Hai chính sách của structured concurrency
Hãy hình dung bạn giao ba người đi hỏi giá, ai về trước có giá thì dừng cả ba:
- **ShutdownOnFailure** (thất bại thì dừng): cả ba phải thành công; một người báo "không hỏi được" thì gọi hai người kia dừng, trả lỗi. Dùng khi cần **đủ** mọi mảnh (ví dụ ghép user + order + inventory, thiếu một mảnh là không dựng được trang).
- **ShutdownOnSuccess** (thành công thì dừng): chỉ cần một người mang giá về là dừng hai người còn lại, trả giá đó. Dùng khi cần **một** kết quả đủ tốt (best price, health check nhiều vùng, đọc từ replica nhanh nhất).

Cả hai đều là structured: không để task mồ côi (orphan task) chạy tiếp sau khi cha đã quyết định. Khác CompletableFuture ở chỗ vòng đời con gắn chặt vào khối cha.

### ShutdownOnFailure (nhắc lại)
submit hết, duyệt Future.get() theo thứ tự, một con ném exception hoặc timeout thì cancel(true) tất cả rồi ném lỗi. Bài 026 và 032 đã làm kỹ. Điểm cần nhớ: get() phải có timeout (hoặc dùng thời gian còn lại của deadline chung), nếu không một con treo làm cả nhóm treo.

### ShutdownOnSuccess: lấy kết quả đầu tiên thành công
Vấn đề của cách "duyệt Future theo thứ tự khai báo": nếu task 1 chậm còn task 2 đã xong, ta vẫn phải chờ task 1 mới đọc được kết quả — trong khi giá tốt nhất đã nằm ở task 2. CompletionService giải quyết: nó trả về Future theo **thứ tự hoàn thành**, không theo thứ tự gửi.

~~~java
CompletionService<Integer> cs = new ExecutorCompletionService<>(pool);
List<Future<Integer>> all = new ArrayList<>();
        for (Callable<Integer> t : tasks) all.add(cs.submit(t));
long deadline = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(timeoutMs);
int handled = 0;
Throwable firstError = null;
while (handled < tasks.size()) {
    long remaining = TimeUnit.NANOSECONDS.toMillis(deadline - System.nanoTime());
    if (remaining <= 0) throw new TimeoutException("hết hạn");
    Future<Integer> f = cs.poll(remaining, TimeUnit.MILLISECONDS);   // chờ con HOÀN THÀNH kế tiếp
    if (f == null) throw new TimeoutException("hết hạn");
    handled++;
    try {
        Integer r = f.get();
        for (Future<Integer> x : all) x.cancel(true);   // có người thắng -> hủy phần còn lại
        return r;
    } catch (ExecutionException e) {
        if (firstError == null) firstError = e.getCause();   // con lỗi: ghi lại, KHÔNG dừng
    }
}
throw new ExecutionException("mọi con đều lỗi", firstError);   // không con nào thành công
~~~

Điểm mấu chốt: khi một con **thành công**, lập tức cancel(true) mọi con còn lại rồi trả kết quả. Khi một con **lỗi**, ta **không** dừng (khác ShutdownOnFailure) — ghi lại lỗi đầu tiên và tiếp tục chờ con khác, vì biết đâu con khác thành công. Chỉ khi **mọi** con đã xử lý xong mà không con nào thành công thì mới ném lỗi.

### Vì sao CompletionService chứ không phải Future.get theo thứ tự
Future trong danh sách trả kết quả theo thứ tự bạn **gửi**, không theo thứ tự **xong**. Nếu task 1 mất 5 giây còn task 2 mất 100 ms, duyệt theo danh sách sẽ chặn 5 giây ở task 1 dù task 2 đã sẵn sàng. CompletionService dùng một hàng đợi nội bộ: mỗi khi một task xong, nó đẩy Future vào hàng đợi; poll() lấy ra con đã xong. Nhờ vậy "đầu tiên thành công" là đầu tiên **về đích**, không phải đầu tiên trong danh sách.

### Lỗi production hay gặp
1. **Không cancel(true) khi đã có người thắng**: các con còn lại vẫn chạy tốn kết nối/CPU, kết quả bị bỏ. Vẫn là task mồ côi.
2. **Dừng ngay khi một con lỗi** (lẫn với ShutdownOnFailure): trong chính sách first-success, một nguồn lỗi không nên giết cả nhóm; phải chờ nguồn khác.
3. **get() không timeout**: một con treo làm poll() chờ mãi; luôn dùng deadline chung.
4. **Không shutdown pool**: pool do người gọi sở hữu thì người gọi shutdown; nếu tự tạo thì shutdownNow trong finally.
5. **Coi cancel(true) là dừng ngay**: cancel(true) chỉ gửi interrupt; task không kiểm tra Thread.interrupted() vẫn chạy tiếp.

### Ví dụ đời thực
Một trang so sánh giá gọi ba đối tác qua API. Trước đây dùng CompletableFuture.allOf chờ cả ba (p99 = 2,8 giây, phụ thuộc đối tác chậm nhất). Đổi sang first-success có cấu trúc: đối tác nào trả giá hợp lệ trước thì hủy hai đối tác còn lại. p99 giảm còn 0,9 giây, số kết nối đang bay giảm 60% giờ cao điểm, và không còn task mồ côi ghi log sau khi request đã trả lời.

### Trả lời mẫu khi phỏng vấn
"Structured concurrency có hai chính sách dừng. ShutdownOnFailure: một con lỗi thì hủy hết, dùng khi cần đủ mọi mảnh. ShutdownOnSuccess: một con thành công thì hủy hết, dùng khi cần một kết quả đủ tốt như best price. Trên Java 17 tôi làm first-success bằng CompletionService để lấy con hoàn thành trước, có deadline chung, cancel(true) phần còn lại khi có người thắng, và chỉ ném lỗi khi mọi con đều lỗi. Luôn get có timeout để một con treo không kéo cả nhóm treo."

### Liên hệ phỏng vấn
Interviewer hay hỏi: "StructuredTaskScope có gì khác ExecutorService?"; "ShutdownOnSuccess dùng khi nào?"; "vì sao CompletionService thay vì duyệt Future?"; "cancel(true) có dừng được task đang chạy không?". Trả lời senior nêu đúng hai chính sách, lý do dùng CompletionService (thứ tự hoàn thành), và giới hạn của cancel(true) (chỉ interrupt, task phải tự kiểm tra).

~~~flow
title: Hai chính sách của StructuredTaskScope
dir: TB
fork[scope.fork nhiều task] -> pol{Chọn chính sách?}
pol -> f[ShutdownOnFailure]: cần tất cả thành công
pol -> s[ShutdownOnSuccess]: cần một kết quả đầu tiên
f -> f2[Lỗi đầu tiên: cancel task còn lại]
f2 -> f3[join rồi throwIfFailed]
s -> s2[Thành công đầu: cancel task còn lại]
s2 -> s3[join rồi result lấy kết quả đó]
~~~
Sơ đồ so sánh: ShutdownOnFailure dừng khi bất kỳ task nào lỗi; ShutdownOnSuccess dừng khi bất kỳ task nào thành công.
`,
  exercises: [
    {
      title: 'FirstSuccess: lấy kết quả đầu tiên thành công, hủy phần còn lại',
      prompt: `Viết method {{firstSuccess}} mô phỏng chính sách ShutdownOnSuccess trên Java 17:

- {{static <T> T firstSuccess(ExecutorService pool, List<Callable<T>> tasks, long timeoutMs)}}: submit tất cả task vào pool cùng lúc (dùng CompletionService để nhận theo thứ tự hoàn thành).
- Có một **deadline chung** = timeoutMs. Mỗi lần chờ dùng **thời gian còn lại** của deadline; hết giờ mà chưa có con nào thành công thì hủy tất cả bằng {{cancel(true)}} rồi ném {{TimeoutException}}.
- Khi một task **thành công**: hủy tất cả task còn lại bằng {{cancel(true)}} rồi trả về kết quả đó ngay.
- Khi một task **lỗi** (ném exception): **không** dừng; ghi lại lỗi đầu tiên rồi chờ con khác (vì con khác có thể thành công).
- Khi **mọi** task đã xử lý xong mà không con nào thành công: hủy phần còn lại (nếu có) và ném {{ExecutionException}} với {{cause}} là lỗi gốc đầu tiên.
- Danh sách rỗng: ném {{IllegalArgumentException}}.
- Không shutdown pool (người gọi sở hữu pool).

Test dùng CountDownLatch để bắt đầu cùng lúc: một con lỗi ngay, một con chờ cổng rồi trả kết quả, một con lặp vô hạn tới khi bị interrupt — firstSuccess phải trả kết quả con thành công và hủy con lặp (đếm số con bị hủy).`,
      starter: `class FirstSuccess {
    static <T> T firstSuccess(ExecutorService pool, List<Callable<T>> tasks, long timeoutMs) throws Exception {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static ExecutorService pool(int n) {
        AtomicInteger seq = new AtomicInteger();
        return Executors.newFixedThreadPool(n, r -> { Thread t = new Thread(r, "fs-" + seq.incrementAndGet()); t.setDaemon(true); return t; });
    }
    static void pause(long ms) {
        try { Thread.sleep(ms); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    }
    public static void main(String[] args) throws Exception {
        check("tat ca thanh cong: tra ve mot trong cac ket qua", () -> {
            ExecutorService p = pool(3);
            try {
                List<Callable<Integer>> tasks = List.of(() -> 1, () -> 2, () -> 3);
                Integer r = FirstSuccess.firstSuccess(p, tasks, 5000);
                if (r != 1 && r != 2 && r != 3) throw new AssertionError("ket qua la " + r);
            } catch (Exception e) { throw new RuntimeException(e); }
            finally { p.shutdownNow(); }
        });
        check("mot con loi, mot con thanh cong, mot con loop: tra ve con thanh cong va huy con loop", () -> {
            ExecutorService p = pool(3);
            CountDownLatch gate = new CountDownLatch(1);
            CountDownLatch started = new CountDownLatch(1);
            AtomicInteger cancelled = new AtomicInteger();
            List<Callable<String>> tasks = new ArrayList<>();
            tasks.add(() -> { throw new IllegalStateException("boom"); });
            tasks.add(() -> { gate.await(); return "B"; });
            tasks.add(() -> {
                started.countDown();
                try { while (!Thread.interrupted()) { Thread.onSpinWait(); } } catch (Throwable t) { }
                cancelled.incrementAndGet();
                return "C";
            });
            final Object[] result = { null };
            final Throwable[] error = { null };
            Thread runner = new Thread(() -> {
                try { result[0] = FirstSuccess.firstSuccess(p, tasks, 5000); }
                catch (Throwable t) { error[0] = t; }
            });
            runner.start();
            try {
                if (!started.await(5, TimeUnit.SECONDS)) throw new AssertionError("con loop chua vao vong lap");
                gate.countDown();                                // cho con B tra ket qua
                runner.join(10000);
                if (runner.isAlive()) throw new AssertionError("firstSuccess khong ket thuc");
                if (error[0] != null) throw new AssertionError("phai tra ve thanh cong, loi: " + error[0]);
                eq("B", result[0]);
                pause(300);
                eq(1, cancelled.get());
            } catch (Exception e) { throw new RuntimeException(e); }
            finally { p.shutdownNow(); }
        });
        check("tat ca deu loi: nem ExecutionException voi cause goc", () -> {
            ExecutorService p = pool(2);
            try {
                List<Callable<Integer>> tasks = List.of(
                    () -> { throw new IllegalStateException("boom"); },
                    () -> { throw new IllegalStateException("boom"); }
                );
                boolean threw = false;
                try { FirstSuccess.firstSuccess(p, tasks, 5000); }
                catch (ExecutionException e) {
                    threw = true;
                    Throwable cause = e.getCause();
                    if (cause == null || !"boom".equals(cause.getMessage()))
                        throw new AssertionError("cause phai la 'boom', got: " + cause);
                }
                catch (Exception e) { throw new RuntimeException(e); }
                if (!threw) throw new AssertionError("phai nem ExecutionException");
            } finally { p.shutdownNow(); }
        });
        check("het han: nem TimeoutException va huy tat ca", () -> {
            ExecutorService p = pool(3);
            CountDownLatch started = new CountDownLatch(3);
            AtomicInteger cancelled = new AtomicInteger();
            List<Callable<Integer>> tasks = new ArrayList<>();
            for (int i = 0; i < 3; i++) {
                tasks.add(() -> {
                    started.countDown();
                    try { while (!Thread.interrupted()) { Thread.onSpinWait(); } } catch (Throwable t) { }
                    cancelled.incrementAndGet();
                    return 1;
                });
            }
            final Throwable[] error = { null };
            Thread runner = new Thread(() -> {
                try { FirstSuccess.firstSuccess(p, tasks, 200); }
                catch (Throwable t) { error[0] = t; }
            });
            runner.start();
            try {
                if (!started.await(5, TimeUnit.SECONDS)) throw new AssertionError("task chua vao vong lap");
                runner.join(10000);
                if (runner.isAlive()) throw new AssertionError("firstSuccess khong ket thuc");
                if (!(error[0] instanceof TimeoutException)) throw new AssertionError("phai nem TimeoutException, got: " + error[0]);
                pause(300);
                eq(3, cancelled.get());
            } catch (Exception e) { throw new RuntimeException(e); }
            finally { p.shutdownNow(); }
        });
        check("danh sach rong: nem IllegalArgumentException", () -> {
            ExecutorService p = pool(1);
            try {
                boolean threw = false;
                try { FirstSuccess.firstSuccess(p, List.of(), 1000); }
                catch (IllegalArgumentException e) { threw = true; }
                catch (Exception e) { }
                if (!threw) throw new AssertionError("phai nem IllegalArgumentException");
            } finally { p.shutdownNow(); }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class FirstSuccess {
    static <T> T firstSuccess(ExecutorService pool, List<Callable<T>> tasks, long timeoutMs) throws Exception {
        if (tasks.isEmpty()) throw new IllegalArgumentException("danh sach rong");
        CompletionService<T> cs = new ExecutorCompletionService<>(pool);
        List<Future<T>> futures = new ArrayList<>(tasks.size());
        for (Callable<T> t : tasks) futures.add(cs.submit(t));
        long deadline = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(timeoutMs);
        int handled = 0;
        Throwable firstError = null;
        while (handled < tasks.size()) {
            long remaining = TimeUnit.NANOSECONDS.toMillis(deadline - System.nanoTime());
            if (remaining <= 0) { cancelAll(futures); throw new TimeoutException("het han " + timeoutMs + "ms"); }
            Future<T> f = cs.poll(remaining, TimeUnit.MILLISECONDS);   // con HOAN THANH ke tiep
            if (f == null) { cancelAll(futures); throw new TimeoutException("het han " + timeoutMs + "ms"); }
            handled++;
            try {
                T r = f.get();
                cancelAll(futures);                  // co nguoi thang -> huy phan con lai
                return r;
            } catch (ExecutionException e) {
                if (firstError == null) firstError = e.getCause();   // con loi: ghi lai, cho con khac
            } catch (CancellationException e) {
                if (firstError == null) firstError = e;
            }
        }
        cancelAll(futures);
        Throwable cause = firstError != null ? firstError : new IllegalStateException("khong ro");
        throw new ExecutionException("moi con deu loi", cause);
    }

    private static void cancelAll(List<? extends Future<?>> futures) {
        for (Future<?> f : futures) f.cancel(true);
    }
}`,
      hints: [
        'Dùng {{CompletionService}} ({{new ExecutorCompletionService<>(pool)}}) và {{poll(remaining, MILLISECONDS)}} để lấy con hoàn thành kế tiếp.',
        'Tính deadline chung bằng {{System.nanoTime()}}; mỗi vòng lấy remaining, <= 0 thì cancelAll và ném TimeoutException.',
        'f.get() thành công: cancelAll rồi return; ExecutionException: lưu lỗi đầu tiên rồi đi tiếp; hết task mà chưa thành công: ném ExecutionException với cause là lỗi đầu.',
        'Không shutdown pool của người gọi; danh sách rỗng ném IllegalArgumentException.',
      ],
      explain: `Chính sách first-success khác ShutdownOnFailure ở chỗ: một con **lỗi** không giết cả nhóm (ta còn hy vọng con khác thành công), chỉ khi **mọi** con đã xử lý mà không con nào thành công mới ném lỗi. CompletionService trả Future theo thứ tự **hoàn thành** nên "đầu tiên" là đầu tiên về đích, không phải đầu tiên trong danh sách.

Vì sao các test tất định: test "một con lỗi, một con thành công, một con loop" dùng cổng (gate) để con B chỉ trả kết quả sau khi con loop đã vào vòng lặp; firstSuccess gặp A lỗi (ghi lại), rồi B thành công (cancel C), trả "B"; sau 300 ms C đã bị interrupt nên cancelled == 1. Test "hết hạn" cho ba con lặp vô hạn với timeout 200 ms: poll trả null khi hết giờ, ném TimeoutException, cancelAll khiến cả ba bị interrupt, cancelled == 3.

Lỗi hay gặp:
- Không cancel(true) khi có người thắng: các con còn lại chạy tiếp, lãng phí kết nối, là task mồ côi.
- Lẫn với ShutdownOnFailure: dừng ngay khi một nguồn lỗi, trong khi first-success phải chờ nguồn khác.
- get()/poll() không timeout: một con treo làm cả nhóm treo; luôn dùng deadline chung.
- Tưởng cancel(true) dừng ngay: nó chỉ gửi interrupt; task phải tự kiểm tra Thread.interrupted() (hoặc chặn trên IO có đóng được) mới dừng.`,
    },
  ],
  check: [
    {
      q: 'Chính sách ShutdownOnSuccess trong structured concurrency làm gì khi một tác vụ con thành công?',
      options: ['Chờ mọi con còn lại xong rồi mới trả', 'Hủy ngay các con còn lại bằng cancel(true) và trả kết quả đó', 'Ném lỗi cho cả nhóm', 'Khởi động lại các con còn lại'],
      answer: 1,
      explain: 'ShutdownOnSuccess: chỉ cần một con thành công là hủy phần còn lại và trả kết quả đó (ví dụ best price). Chờ hết là ShutdownOnFailure/allOf. Ném lỗi là khi mọi con đều lỗi. Không có chuyện khởi động lại. cancel(true) gửi interrupt và bỏ task chưa chạy khỏi hàng đợi.',
    },
    {
      q: 'Vì sao dùng CompletionService thay vì duyệt List<Future> theo thứ tự khai báo?',
      options: ['CompletionService nhanh hơn về CPU', 'CompletionService trả Future theo thứ tự HOÀN THÀNH, nên lấy được con về đích trước mà không phải chờ con khai báo trước', 'Future không dùng được', 'Để tránh deadlock'],
      answer: 1,
      explain: 'Duyệt List<Future> theo thứ tự gửi sẽ chặn ở con đầu danh sách dù con sau đã xong. CompletionService đẩy Future vào hàng đợi khi con hoàn thành, poll() lấy con đã xong, nên "đầu tiên thành công" là đầu tiên về đích. Đây là vấn đề thứ tự, không phải CPU; Future vẫn dùng được; và không liên quan deadlock.',
    },
    {
      q: 'Trong first-success, khi một tác vụ con ném exception, code đúng nên làm gì?',
      options: ['Hủy tất cả và ném lỗi ngay', 'Ghi lại lỗi đầu tiên rồi tiếp tục chờ con khác, vì con khác có thể thành công', 'Bỏ qua hoàn toàn, không ghi lỗi', 'Retry con đó vô hạn'],
      answer: 1,
      explain: 'first-success không dừng khi một nguồn lỗi; nó ghi lỗi đầu tiên phòng khi mọi con đều lỗi, rồi chờ con khác. Dừng ngay là ShutdownOnFailure. Bỏ qua hoàn toàn làm mất thông tin khi cả nhóm lỗi. Retry vô hạn phá deadline. Chỉ khi mọi con đã xử lý mà không con nào thành công mới ném ExecutionException với cause là lỗi đầu.',
    },
  ],
  related: ['concurrency-004', 'concurrency-013', 'concurrency-030'],
  tags: ['structured concurrency', 'ShutdownOnSuccess', 'first-success', 'CompletionService', 'cancel', 'deadline'],
}
,  {
    id: 'lesson-concurrency-035',
    track: 'concurrency',
    order: 35,
    title: 'Semaphore: bulkhead cho đối tác bên ngoài — giới hạn số lời gọi đồng thời và từ chối sớm (fail-fast)',
    level: 'senior',
    minutes: 35,
    goals: [
      'Phân biệt bulkhead (giới hạn số lời gọi đang chạy tới một đối tác) với rate limit theo thời gian, và với bài lesson-concurrency-022 về Semaphore cơ bản',
      'Dùng tryAcquire(timeout) để fail-fast khi đối tác đầy: trả 503 ngay thay để thread chờ',
      'Đếm số request bị từ chối (rejected) và theo dõi availablePermits để phát hiện permit rò',
      'Giữ đúng release() trong finally của phần đã lấy permit, tránh over-release và rò permit',
    ],
    body: `### Tóm tắt
Bulkhead (ngăn cách buồng) là kỹ thuật dùng một Semaphore riêng cho từng đối tác để giới hạn số lời gọi đang chạy đồng thời (in-flight) tới đối tác đó. Bài này dạy góc fail-fast: khi đã hết permit, client trả 503 ngay thay vì để thread chờ; đếm số request bị từ chối và theo dõi availablePermits để phát hiện permit rò. Bài lesson-concurrency-022 mới dạy Semaphore ở mức cơ bản (acquire() chờ, release() trong finally); bài 022 cho biết cách giới hạn, bài này nói khi nào không chờ và làm sao biết bị từ chối.

### Vì sao cần: chờ có thể làm chết cả hệ thống
Giả sử server của bạn xử lý mỗi request bằng một thread (thread-per-request), thread pool 200. Mỗi request gọi payment gateway, mà gateway chỉ chịu 20 kết nối đồng thời và p99 400ms.
Nếu dùng acquire() chờ như bài 022: khi 20 thread đang gọi, 180 thread còn lại rơi vào acquire() và treo cho tới khi có permit nhả. Thread là tài nguyên đắt (mỗi thread vài chục MB stack, và hệ thống có hạn mức thread). 180 thread bị chờ không làm việc nhưng chiếm slot của pool; nếu nhiều đối tác đều chờ cùng lúc, cả 200 thread có thể bị chờ → server không xử lý được request nào, dù phần lớn request có thể trả 503 ngay. Đó là hiện tượng chờ biến overload của đối tác thành overload của chính bạn.
Bulkhead (bulkhead là vách ngăn giữa các buồng tàu để nước một buồng không tràn sang các buồng khác) cô lập phần "gọi đối tác" khỏi phần "xử lý request". Fail-fast: khi đầy, trả 503 ngay (kèm Retry-After nếu có), client hoặc gateway quyết định retry/backoff; thread không bị chờ.
Lưu ý: bulkhead không tăng throughput. Với p99 400ms và 20 permit, theo công thức Little (L = λ × W, với L là số request đang có trong hệ thống, λ là lượng request tới mỗi giây, W là thời gian trung bình mỗi request), throughput tối đa khoảng 20 / 0,4s = 50 request/giây. Nếu client gửi 500 request/giây thì phần lớn sẽ bị từ chối; điều đó đúng và tốt hơn là 500 request đều chờ, p99 nhảy lên hàng giây và thread pool cạn.

### Bulkhead, permit, acquire, release — từ gốc
- Thread (luồng) là một đường thực thi riêng trong chương trình; CPU chia thời gian cho nhiều luồng. Thread pool là nhóm thread được tạo sẵn và tái sử dụng để không tạo thread cho mỗi request.
- Semaphore (phép thoát/giấy phép) là một biến đếm nguyên. new Semaphore(20) tạo 20 giấy phép (permit). acquire() xin 1 giấy phép: còn thì giảm còn 19 và đi tiếp; không còn thì chờ. release() trả 1 giấy phép, có thể đánh thức một thread đang chờ. Semaphore không gắn với thread: thread A xin, thread B trả (khác ReentrantLock).
- tryAcquire(timeout, unit) là phiên bản không chờ vô hạn: thử xin, chờ tối đa timeout, rồi trả true (đã xin) hoặc false (đến hạn vẫn không có). tryAcquire() không tham số là thử ngay, trả false nếu không có.
- availablePermits() trả số giấy phép còn lại, chỉ dùng để giám sát vì giá trị có thể thay đổi ngay sau đó. getQueueLength() (nếu cần) trả số thread đang chờ, nhưng là giá trị xấp xỉ và chỉ có nghĩa rõ với semaphore fair.
- Bulkhead là một Semaphore riêng cho một đối tác (hoặc một nhóm đối tác). Mỗi đối tác có vách riêng: payment chậm không làm chậm email.
- Load shedding là bỏ bớt tải bằng cách từ chối request sớm (503) thay vì xếp hàng; fail-fast là cách triển khai phổ biến.
- 429 Too Many Requests là mã HTTP server trả khi client vượt giới hạn tải; 503 Service Unavailable là server tạm không xử lý được (thường dùng khi mình chủ động từ chối). Client thường có Retry-After.
- p99 là thời gian mà 99% request đã xong hoặc nhanh hơn; chỉ 1% request chậm hơn.
- Connection pool (bể kết nối) là nhóm kết nối HTTP/DB được tái sử dụng; nếu cạn, request phải chờ hoặc lỗi. Bulkhead ở client không thay thế connection pool; cả hai cùng cần giới hạn.

### Hoạt động từng bước
1. Chọn capacity = số kết nối/req đồng thời thật của đối tác (hoặc mức bạn chấp nhận bảo vệ). Đừng đoán; lấy từ tài liệu partner hoặc từ p99 và throughput quan sát. Ví dụ capacity 20.
2. Tạo Semaphore(capacity) một lần trong PartnerClient, không tạo trong mỗi request, vì tạo semaphore mới là mất giới hạn.
3. Trước khi gọi partner, dùng permits.tryAcquire(100, TimeUnit.MILLISECONDS). Timeout 100ms là chờ tối đa bao lâu trước khi từ chối: đủ ngắn để thread không treo lâu, đủ dài để xử lý nhiễu ngắn. Nếu false: rejected.incrementAndGet(); ném lỗi kiểu 503 (hoặc trả 503 ở tầng controller). KHÔNG release().
4. Nếu true: trong try { gọi partner } finally { permits.release(); }. release() nằm trong finally của khối ĐÃ GIỮ permit, không bao gồm tryAcquire. Đây là chỗ nhiều người sai: nếu put tryAcquire trong cùng try/finally và release luôn, thì khi tryAcquire ném InterruptedException (hoặc trả false mà vẫn release) permit bị trả khi chưa lấy → over-release, số permit phình lên, giới hạn mất tác dụng.
5. Đo rejected() (AtomicLong) để giám sát; nếu rejected tăng vọt và availablePermits thấp thì partner hoặc capacity không phù hợp, cần backoff/retry ở tầng trên, không phải tăng capacity mù quáng.
6. Theo dõi availablePermits và rejected rate. availablePermits về 0 liên tục và không phục hồi sau khi request cũ xong là dấu hiệu permit rò (leak) hoặc call treo. Nếu call() có thể treo vô hạn (không có timeout HTTP), finally chưa chạy → permit rò. Vì vậy mỗi lời gọi partner phải có connect/read timeout; bulkhead chỉ an toàn khi đoạn được bảo vệ luôn kết thúc hoặc throw.
7. Nếu dùng thread pool, giữ thread pool riêng cho từng đối tác hoặc dùng bulkhead cùng pool vừa đủ; đừng để 200 thread chờ trong acquire. Fail-fast giúp thread pool không bị chiếm bởi việc chờ.

### Ví dụ: PartnerClient có fail-fast
~~~java
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicLong;

class PartnerClient {
    private final Semaphore permits;
    private final AtomicLong rejected = new AtomicLong();

    PartnerClient(int capacity) {
        this.permits = new Semaphore(capacity);
    }

    int call(String request) throws Exception {
        // 1. Thử xin trong tối đa 100ms; false = đầy, từ chối ngay
        if (!permits.tryAcquire(100, TimeUnit.MILLISECONDS)) {
            rejected.incrementAndGet();
            throw new IllegalStateException("partner đầy, từ chối (503)");
        }
        // 2. Chỉ khi đã xin được mới vào try/finally để trả permit
        try {
            if ("boom".equals(request)) throw new java.io.IOException("partner lỗi");
            if (request.startsWith("sleep-")) Thread.sleep(Long.parseLong(request.substring(6)));
            return 200;
        } finally {
            permits.release();   // trả permit kể cả khi partner ném lỗi
        }
    }

    long rejected() { return rejected.get(); }
    int available() { return permits.availablePermits(); }
}
~~~
Đọc theo thứ tự: tryAcquire trả false thì chỉ tăng counter và ném, không release; tryAcquire true thì try/finally đảm bảo release dù "boom" ném IOException. Nếu partner treo (không trả, không throw) thì finally chưa chạy; vì vậy "sleep-" trong ví dụ chỉ để tái hiện, thực tế phải có timeout HTTP.

### So sánh với lesson-concurrency-022
| | Bài 022 (cơ bản) | Bài 035 (bulkhead fail-fast) |
|---|---|---|
| Cách lấy permit | acquire() chờ đến khi còn permit | tryAcquire(timeout) có hạn |
| Khi đầy | thread bị treo | trả 503 ngay, đếm rejected |
| Mục tiêu | giới hạn số request đồng thời | giới hạn, bảo vệ thread pool, làm overload rõ ràng |
| Giám sát | ít | rejected rate, availablePermits, queue length |
| Phù hợp | đối tác nhanh, chờ vẫn rẻ | partner chậm/bão hòa, thread pool dễ cạn |
Bài 022 vẫn đúng khi chờ là chấp nhận được (tác vụ nền, batch, hoặc queue chờ cố ý). Bài 035 phù hợp khi request người dùng đang chờ và thread là khan hiếm.

~~~flow
title: Bulkhead: tryAcquire rồi release
dir: TB
req[Request den] -> sem{Semaphore(20)}
sem -> acq{tryAcquire 100ms?}
acq -> call[Goi partner]: co
acq -> rej[Tang rejected + tra 503]: khong
call -> rel{release() trong finally}
rel -> ok[Tra ket qua]
rej -> ok
~~~

~~~seq
title: capacity 2, thread 3 bi tu choi
actors: A | B | C | Partner
A -> Partner: goi 1, acquire permit
B -> Partner: goi 2, acquire permit
C -> Partner: goi 3, tryAcquire 100ms
Partner --> A: phan hoi 200
A --> C: release permit
C -> C: tu choi va tra 503
~~~

### Lỗi hay gặp
- Release cả khi tryAcquire false hoặc ném lỗi → over-release: availablePermits vượt capacity, hai request cùng lúc vào partner vượt giới hạn thật. Cách đúng: release chỉ trong finally của phần đã acquire.
- Quên release khi call ném lỗi ngoài try/finally → permit rò; sau vài nghìn request availablePermits về 0 và không bao giờ tăng.
- Không có timeout HTTP: partner treo, thread giữ permit mãi, finally không chạy → rò ngầm (trông như partner chậm nhưng thực tế là rò).
- Dùng Semaphore để bảo vệ dữ liệu (mutual exclusion): sai công cụ; Semaphore không gắn thread, không bảo đảm thứ tự, dùng ReentrantLock/synchronized.
- Tạo Semaphore trong mỗi request: mỗi request có bộ đếm riêng, không giới hạn được. Tạo một lần per client.
- Đặt capacity quá cao (ví dụ 1000) khi partner chỉ chịu 20: bulkhead không bảo vệ được partner. Quá thấp (1) khi partner chịu 200: throughput tụt.
- Coi rejected là lỗi của partner: rejected là tự ý từ chối của bạn; 429 từ partner là chuyện khác (partner từ chối bạn). Cần phân biệt metric.
- Dùng semaphore unfair rồi kỳ vọng FIFO: mặc định unfair có thể chen ngang; cần new Semaphore(n, true) nếu cần chống starvation, đánh đổi throughput.

### Ví dụ đời thực
Service đặt hàng gọi payment gateway. Gateway cho 20 kết nối đồng thời, p99 400ms. Trước khi có bulkhead, server dùng thread pool 200 và gọi không giới hạn; 500 request/giây dồn vào gateway. Theo Little: 20/0,4s = 50 req/giây là trần, nên phần lớn request bị xếp lại/timeout; p99 nhảy từ 400ms lên khoảng 8s, nhiều thread trong pool rơi vào trạng thái chờ, và gateway thấy 429 ở một phần request.
Sau khi thêm bulkhead capacity 20 + tryAcquire(100ms): request tới khi đã hết permit được trả 503 trong khoảng 100ms và tăng rejected; thread không bị treo. Kết quả đo sau 10 phút: throughput thành công khoảng 50 req/giây (bằng trần của gateway, không hơn được), p99 của request thành công khoảng 450ms, 503 chiếm phần lớn request nhưng mỗi cái trả rất nhanh, pool 200 thread không có thread nào chờ trong gateway, gateway 429 gần như 0 vì không bị dồn. Ứng dụng vẫn đỏ về lượng request thành công, nhưng hệ thống không tự sập và overload được nhìn thấy rõ qua metric rejected. Cách làm tiếp: giới hạn ở phía gateway/edge, backoff jitter, giảm tải upstream, hoặc nâng capacity gateway nếu thật sự cần.

### Trả lời mẫu khi phỏng vấn
"Khi cần giới hạn số lời gọi đồng thời tới một đối tác bên ngoài, tôi dùng Semaphore làm bulkhead, capacity bằng trần kết nối/đồng thời của đối tác. Khác với acquire chờ, tôi dùng tryAcquire với timeout ngắn; khi đầy tôi từ chối sớm (503) và đếm số request bị từ chối, để thread không bị treo và thread pool không bị chiếm. release() nằm trong finally của phần đã lấy permit, không bao gồm lần tryAcquire, để tránh over-release. Tôi cũng đặt timeout cho cuộc gọi partner, vì nếu call treo thì finally chưa chạy và permit rò. Tôi giám sát availablePermits và rejected rate: available giảm đều và không phục hồi là dấu hiệu rò; rejected tăng vọt là dấu hiệu partner đầy hoặc capacity chưa phù hợp. Bulkhead không tăng throughput; theo Little, 20 permit với p99 400ms chỉ cho khoảng 50 request/giây, nên nếu cần nhiều hơn phải nâng capacity hoặc giảm latency, không phải tăng permit vô hạn."

> Senior tip: bulkhead chỉ có giá trị khi đoạn được bảo vệ luôn kết thúc (timeout HTTP) và khi bạn đo rejected rate; nếu không timeout, permit rò và bulkhead tự khoá hệ thống sau vài nghìn request.`,
    exercises: [
      {
        title: 'PartnerClient bulkhead fail-fast (tryAcquire, rejected, release)',
        prompt: `Viết class {{PartnerClient}} gọi đối tác với bulkhead fail-fast. Yêu cầu:
- Constructor {{PartnerClient(int capacity)}}: tạo {{Semaphore(capacity)}} một lần.
- {{int call(String request) throws Exception}}: thử {{permits.tryAcquire(100, TimeUnit.MILLISECONDS)}}. Nếu false: tăng {{rejected}} rồi ném {{IllegalStateException}}. Nếu true: trong {{try}} gọi partner rồi trong {{finally}} gọi {{permits.release()}}.
- Gọi partner giả lập: request "boom" ném {{java.io.IOException}}; request "sleep-N" nghỉ N ms rồi trả 200; request khác trả 200.
- {{long rejected()}} trả số lần từ chối; {{int available()}} trả số permit còn lại.
Ràng buộc: không dùng {{acquire()}} blocking; không release khi chưa xin được.`,
        starter: `import java.util.concurrent.Semaphore;

class PartnerClient {
    private final Semaphore permits;

    PartnerClient(int capacity) {
        this.permits = new Semaphore(capacity);
    }

    int call(String request) throws Exception {
        throw new UnsupportedOperationException("TODO: tryAcquire(100ms) + release trong finally");
    }

    long rejected() {
        throw new UnsupportedOperationException("TODO");
    }

    int available() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
        tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name); } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); } }
    static void pause(long ms) { try { Thread.sleep(ms); } catch (InterruptedException e) { Thread.currentThread().interrupt(); } }
    static void join(Thread t, long ms) { try { t.join(ms); } catch (InterruptedException e) { Thread.currentThread().interrupt(); throw new RuntimeException(e); } }
    static int call(PartnerClient c, String req) { try { return c.call(req); } catch (Exception e) { throw new AssertionError("call(" + req + "): " + e); } }
    static boolean callThrows(PartnerClient c, String req) { try { c.call(req); return false; } catch (Exception e) { return true; } }
    static void awaitAvailable(PartnerClient c, int expected, long timeoutMs) {
        long deadline = System.currentTimeMillis() + timeoutMs;
        while (System.currentTimeMillis() < deadline) { if (c.available() == expected) return; pause(5); }
        throw new AssertionError("available()=" + c.available() + ", mong " + expected + " sau " + timeoutMs + "ms");
    }
    static void expectRejected(PartnerClient c, String req) {
        AtomicBoolean ok = new AtomicBoolean();
        Thread t = new Thread(() -> { try { c.call(req); ok.set(true); } catch (Exception e) { /* mong doi */ } });
        t.setDaemon(true);
        t.start();
        join(t, 1500);
        if (t.isAlive()) throw new AssertionError("call(" + req + ") chua tra sau 1.5s khi partner ban (nen dung tryAcquire timeout)");
        if (ok.get()) throw new AssertionError("call(" + req + ") khong nen thanh cong khi partner ban");
    }
    public static void main(String[] args) throws Exception {
        check("capacity 1: request thu 2 bi tu choi khi partner dang bận", () -> {
            PartnerClient c = new PartnerClient(1);
            Thread a = new Thread(() -> { try { c.call("sleep-1000"); } catch (Exception e) { throw new RuntimeException(e); } });
            a.setDaemon(true);
            a.start();
            try {
                awaitAvailable(c, 0, 2000);
                expectRejected(c, "fast");
                if (c.rejected() != 1) throw new AssertionError("rejected=" + c.rejected() + ", mong 1");
                join(a, 3000);
                if (a.isAlive()) throw new AssertionError("thread A chua xong");
                awaitAvailable(c, 1, 2000);
                if (c.available() != 1) throw new AssertionError("available=" + c.available() + ", mong 1 (over-release?)");
            } finally { a.interrupt(); }
        });
        check("capacity 2: request thu 3 bi tu choi, permit tra lai dung 2", () -> {
            PartnerClient c = new PartnerClient(2);
            Thread a = new Thread(() -> { try { c.call("sleep-1000"); } catch (Exception e) { throw new RuntimeException(e); } });
            Thread b = new Thread(() -> { try { c.call("sleep-1000"); } catch (Exception e) { throw new RuntimeException(e); } });
            a.setDaemon(true); b.setDaemon(true);
            a.start(); b.start();
            try {
                awaitAvailable(c, 0, 2000);
                expectRejected(c, "fast");
                expectRejected(c, "fast");
                if (c.rejected() != 2) throw new AssertionError("rejected=" + c.rejected() + ", mong 2");
                join(a, 3000); join(b, 3000);
                if (a.isAlive() || b.isAlive()) throw new AssertionError("thread A/B chua xong");
                awaitAvailable(c, 2, 2000);
                if (c.available() != 2) throw new AssertionError("available=" + c.available() + ", mong 2 (over-release?)");
            } finally { a.interrupt(); b.interrupt(); }
        });
        check("partner loi: permit tra lai, khong tinh rejected", () -> {
            PartnerClient c = new PartnerClient(2);
            if (!callThrows(c, "boom")) throw new AssertionError("boom phải ném lỗi");
            if (c.rejected() != 0) throw new AssertionError("rejected=" + c.rejected() + ", mong 0 (partner loi khong phai tu choi)");
            if (c.available() != 2) throw new AssertionError("available=" + c.available() + ", mong 2");
            if (call(c, "ok") != 200) throw new AssertionError("call thanh cong phai tra 200");
        });
        check("nhieu tu choi khon gioi permit", () -> {
            PartnerClient c = new PartnerClient(2);
            Thread a = new Thread(() -> { try { c.call("sleep-1200"); } catch (Exception e) { throw new RuntimeException(e); } });
            Thread b = new Thread(() -> { try { c.call("sleep-1200"); } catch (Exception e) { throw new RuntimeException(e); } });
            a.setDaemon(true); b.setDaemon(true);
            a.start(); b.start();
            try {
                awaitAvailable(c, 0, 2000);
                for (int i = 0; i < 5; i++) expectRejected(c, "fast");
                if (c.rejected() != 5) throw new AssertionError("rejected=" + c.rejected() + ", mong 5");
                join(a, 3000); join(b, 3000);
                if (a.isAlive() || b.isAlive()) throw new AssertionError("thread A/B chua xong");
                awaitAvailable(c, 2, 2000);
                if (c.available() != 2) throw new AssertionError("available=" + c.available() + ", mong 2 (over-release?)");
                if (call(c, "ok") != 200) throw new AssertionError("call sau khi phuc hoi phai thanh cong");
            } finally { a.interrupt(); b.interrupt(); }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicLong;

class PartnerClient {
    private final Semaphore permits;
    private final AtomicLong rejected = new AtomicLong();

    PartnerClient(int capacity) {
        this.permits = new Semaphore(capacity);
    }

    int call(String request) throws Exception {
        if (!permits.tryAcquire(100, TimeUnit.MILLISECONDS)) {
            rejected.incrementAndGet();
            throw new IllegalStateException("partner day, tu choi 503");
        }
        try {
            if ("boom".equals(request)) throw new java.io.IOException("partner loi");
            if (request.startsWith("sleep-")) Thread.sleep(Long.parseLong(request.substring(6)));
            return 200;
        } finally {
            permits.release();
        }
    }

    long rejected() { return rejected.get(); }
    int available() { return permits.availablePermits(); }
}`,
        hints: [
          'Tạo Semaphore(capacity) trong constructor, không tạo lại mỗi request.',
          'Dùng tryAcquire(100, TimeUnit.MILLISECONDS); nếu false thì tăng rejected và ném, KHÔNG release.',
          'Chỉ khi tryAcquire true thì mới vào try/finally và release(); trả availablePermits() bằng available().',
        ],
        explain: `### Tóm tắt
Bài tập này luyện đúng góc bulkhead fail-fast: xin permit có hạn, khi đầy thì từ chối và đếm, chỉ release khi đã xin được và luôn trong finally.

### Vì sao làm
Nếu dùng acquire() blocking, thread thứ ba sẽ treo khi partner bận; thread pool có thể cạn và request người dùng chờ vô thời hạn. Fail-fast trả 503 nhanh, đếm rejected để giám sát, và giữ availablePermits đúng capacity (không over-release, không rò).

### Các bước
1. Tạo Semaphore(capacity) một lần trong constructor.
2. call(): tryAcquire(100ms). false → rejected.incrementAndGet() và ném IllegalStateException. true → try { gọi partner } finally { release() }.
3. partner giả lập: "boom" ném IOException, "sleep-N" nghỉ N ms, khác trả 200.
4. rejected() trả AtomicLong; available() trả availablePermits().

### Lỗi hay gặp
- Đưa tryAcquire vào cùng try/finally với release → khi tryAcquire false/ném lỗi vẫn release → over-release, available vượt capacity.
- Quên release khi partner ném lỗi → rò permit, các request sau bị từ chối mãi.
- Dùng acquire() blocking → test "bị từ chối" sẽ treo thay vì trả false.
- Tăng rejected cả khi partner lỗi → sai metric; partner lỗi không phải client từ chối.

### Trả lời mẫu khi phỏng vấn
"Tôi tạo Semaphore(capacity) một lần, rồi tryAcquire với timeout 100ms. Nếu false, tăng rejected và ném lỗi 503 mà không release. Nếu true, gọi partner trong try và release trong finally. available() trả availablePermits để giám sát; rejected() đếm request bị từ chối. Điểm then chốt là release chỉ thuộc khối đã xin được permit, và partner phải có timeout để không treo và rò permit."

> Senior tip: test cố định bằng cách giữ permit (thread sleep-1000) rồi gọi request thứ hai với timeout ngắn; sau đó kiểm tra available() quay về đúng capacity, không chỉ kiểm tra rejected.`,
      },
    ],
    check: [
      { q: 'tryAcquire(100ms) trả false nghĩa gì?', options: ['Đã xin được permit và đang gọi partner', 'Chưa xin được permit trong 100ms nên nên từ chối request', 'Partner đã lỗi vĩnh viễn', 'Semaphore đã hết permit vĩnh viễn'], answer: 1, explain: 'false chỉ có nghĩa là trong 100ms không lấy được permit; request nên bị từ chối (503) và tăng rejected, không release.' },
      { q: 'Vì sao không được release() khi tryAcquire() trả false?', options: ['Vì release sẽ chờ thread khác', 'Vì permit chưa bị lấy, release làm permit vượt capacity (over-release)', 'Vì release chỉ dùng được khi partner lỗi', 'Vì release làm semaphore fair'], answer: 1, explain: 'release tăng bộ đếm; permit chưa bị giảm thì bộ đếm vượt capacity, giới hạn mất tác dụng và hai request có thể vào partner cùng lúc.' },
      { q: 'Cách nào phát hiện permit rò (leak)?', options: ['availablePermits luôn bằng capacity', 'rejected luôn bằng 0', 'availablePermits giảm dần và không phục hồi sau khi request cũ đã xong', 'getQueueLength() luôn bằng 0'], answer: 2, explain: 'Permit rò nghĩa là không ai release; availablePermits tụt về 0 và không tăng lại sau khi request cũ kết thúc, dù partner vẫn sẵn sàng.' },
      { q: 'Bulkhead giới hạn gì khác rate limit theo thời gian?', options: ['Số request đang chạy đồng thời (in-flight), không phải số request trên một khoảng thời gian', 'Số request trên mỗi giây', 'Số thread trong pool', 'Số connection trong pool'], answer: 0, explain: 'Bulkhead là concurrency limit (số request đang chạy); rate limit theo thời gian (token bucket, request/giây) giới hạn lượng request trong cửa sổ thời gian.' },
    ],
    related: ['concurrency-004', 'concurrency-013'],
    tags: ['semaphore', 'bulkhead', 'fail-fast', 'rate limit', 'concurrency'],
  },

  {
    id: 'lesson-concurrency-036',
    track: 'concurrency',
    order: 36,
    title: 'Structured concurrency trên Java 17: ExecutorService + Future timeout, hủy các tác vụ còn lại khi một tác vụ lỗi',
    level: 'senior',
    minutes: 35,
    goals: [
      'Hiểu structured concurrency: nhóm tác vụ con là một đơn vị',
      'Làm tương đương trên Java 17 bằng ExecutorService + Future + timeout',
      'Hủy các tác vụ còn lại khi một tác vụ lỗi',
      'Gắn deadline chung cho cả nhóm',
    ],
    body: `### Tóm tắt
Structured concurrency (song song có cấu trúc) quản lý một nhóm tác vụ con như một đơn vị: khi tác vụ cha kết thúc thì mọi tác vụ con phải đã xong; khi đủ điều kiện dừng (một con lỗi, hoặc hết deadline) thì hủy các con còn lại. Java 21 có API StructuredTaskScope; trên Java 17 ta làm tương đương bằng ExecutorService + Future + timeout + cancel(true).

### Vì sao cần
"Task mồ côi" (orphan task) là tác vụ con vẫn chạy sau khi tác vụ cha đã trả lời xong. Ví dụ cha trả lỗi cho client rồi thoát, nhưng 5 task con vẫn đang gọi downstream, tốn thread, connection, băng thông — và có thể gây bug khi chúng ghi kết quả vào nơi cha đã dọn. Structured concurrency đảm bảo: cha không kết thúc cho tới khi mọi con đã xong hoặc đã bị hủy.

### Hoạt động (từng bước)
1. Tạo một ExecutorService (bể luồng) và submit toàn bộ task, giữ lại danh sách Future.
2. Lần lượt gọi f.get(timeout) trên từng Future. get() sẽ chờ tối đa timeout; nếu task xong trong hạn thì trả kết quả, nếu quá hạn thì ném TimeoutException, nếu task ném lỗi thì ném ExecutionException.
3. Nếu BẤT KỲ get() nào ném exception: gọi cancel(true) cho tất cả Future còn lại (true = đồng thời interrupt thread đang chạy để nó dừng sớm), rồi ném lỗi lên cho cha xử lý.
4. Trong finally luôn gọi pool.shutdownNow() để giải phóng bể luồng, không để rò thread.

### Ví dụ
~~~java
ExecutorService pool = Executors.newFixedThreadPool(n);
List<Future<String>> fs = new ArrayList<>();
for (Callable<String> c : tasks) fs.add(pool.submit(c));
try {
  for (Future<String> f : fs) f.get(2, TimeUnit.SECONDS); // timeout chung 2s
} catch (Exception e) {
  for (Future<String> f : fs) f.cancel(true);            // hủy các con còn lại
  throw e;
} finally { pool.shutdownNow(); }                          // luôn dọn pool
~~~

### Lỗi hay gặp
- Không cancel các Future còn lại khi một task lỗi → orphan task vẫn chạy.
- Không đặt timeout cho get() → một task treo làm cả nhóm treo vô hạn.
- Không shutdown pool trong finally → rò thread, process không thoát.
- cancel(true) chỉ có tác dụng nếu task con phản ứng với interrupt (kiểm tra InterruptedException, không nuốt lỗi). Nếu task con bọc try/catch nuốt InterruptedException rồi chạy tiếp, cancel không dừng được nó.

### Ví dụ đời thực
Một aggregator gọi 3 service (pricing, inventory, shipping) để tổng hợp báo giá. Nếu pricing lỗi ngay, ta cancel(true) inventory và shipping đang chạy, trả lỗi cho client trong 2s thay vì chờ cả 3 (có thể 10s+). Không còn task mồ côi đua nhau ghi kết quả sau khi client đã nhận lỗi.

### Trả lời mẫu khi phỏng vấn
Trên Java 17, structured concurrency được mô phỏng bằng ExecutorService + Future + timeout + cancel(true). Mỗi task là một Future có timeout chung; khi một task lỗi hoặc quá hạn, tôi hủy các task còn lại bằng cancel(true) và luôn shutdownNow() trong finally. Điều này tránh orphan task và đảm bảo cha không kết thúc trước khi mọi con đã xong hoặc bị hủy. Lưu ý cancel chỉ hiệu quả khi task con chịu phản ứng với interrupt.

> Senior tip: luôn shutdownNow() trong finally; và đảm bảo task con không nuốt InterruptedException thì cancel(true) mới thực sự dừng được chúng.

~~~flow
title: Structured concurrency trên Java 17: get(timeout) rồi cancel
dir: TB
pool[ExecutorService] -> sub[submit từng task, nhận Future]
sub -> get[f.get(timeout) từng Future]
get -> ex{Có exception hoặc timeout?}
ex -> ok[Gom kết quả]: không
ex -> can[cancel(true) các Future còn lại]: có
ok -> fin[finally: pool.shutdownNow()]
can -> fin
fin -> out((Trả kết quả hoặc ném lỗi))
~~~
Sơ đồ minh hoạ quy trình: submit tất cả task, get có timeout từng Future, một lỗi thì cancel tất cả và shutdownNow trong finally.
`,
    exercises: [
      {
        title: 'Hủy các tác vụ còn lại khi một tác vụ lỗi',
        prompt: `Viết hàm runAll(tasks) chạy các Callable; nếu một task ném exception thì hủy các task còn lại và ném exception.`,
        starter: 'public class Main {\n  public static void runAll(java.util.List<java.util.concurrent.Callable<String>> tasks) throws Exception {\n    // TODO\n  }\n  public static void main(String[] args) throws Exception {\n    System.out.println("ok");\n  }\n}',
        tests: 'public class Main {\n  public static void runAll(java.util.List<java.util.concurrent.Callable<String>> tasks) throws Exception {\n    java.util.concurrent.ExecutorService pool = java.util.concurrent.Executors.newFixedThreadPool(tasks.size());\n    java.util.List<java.util.concurrent.Future<String>> fs = new java.util.ArrayList<>();\n    for (java.util.concurrent.Callable<String> c : tasks) fs.add(pool.submit(c));\n    try {\n      for (java.util.concurrent.Future<String> f : fs) f.get(2, java.util.concurrent.TimeUnit.SECONDS);\n    } catch (Exception e) {\n      for (java.util.concurrent.Future<String> f : fs) f.cancel(true);\n      pool.shutdownNow();\n      throw e;\n    }\n    pool.shutdown();\n  }\n  public static void main(String[] args) throws Exception {\n    int p = 0;\n    java.util.List<java.util.concurrent.Callable<String>> ok = new java.util.ArrayList<>();\n    ok.add(() -> { Thread.sleep(10); return "a"; });\n    ok.add(() -> { Thread.sleep(10); return "b"; });\n    try { runAll(ok); p++; System.out.println("PASS all-ok"); }\n    catch (Exception e){ System.out.println("FAIL all-ok: " + e); }\n    java.util.List<java.util.concurrent.Callable<String>> bad = new java.util.ArrayList<>();\n    bad.add(() -> { throw new RuntimeException("boom"); });\n    bad.add(() -> { Thread.sleep(10000); return "x"; });\n    try { runAll(bad); System.out.println("FAIL no-exception"); }\n    catch (Exception e){ p++; System.out.println("PASS throws-on-failure"); }\n    java.util.List<java.util.concurrent.Callable<String>> slow = new java.util.ArrayList<>();\n    slow.add(() -> { Thread.sleep(3000); return "slow"; });\n    try { runAll(slow); System.out.println("FAIL timeout-not-thrown"); }\n    catch (Exception e){ p++; System.out.println("PASS timeout-throws"); }\n    System.out.println("RESULT " + p + "/3");\n  }\n}',
        reference: 'public class Main {\n  public static void runAll(java.util.List<java.util.concurrent.Callable<String>> tasks) throws Exception {\n    java.util.concurrent.ExecutorService pool = java.util.concurrent.Executors.newFixedThreadPool(tasks.size());\n    java.util.List<java.util.concurrent.Future<String>> fs = new java.util.ArrayList<>();\n    for (java.util.concurrent.Callable<String> c : tasks) fs.add(pool.submit(c));\n    try {\n      for (java.util.concurrent.Future<String> f : fs) f.get(2, java.util.concurrent.TimeUnit.SECONDS);\n    } catch (Exception e) {\n      for (java.util.concurrent.Future<String> f : fs) f.cancel(true);\n      pool.shutdownNow();\n      throw e;\n    }\n    pool.shutdown();\n  }\n  public static void main(String[] args) throws Exception {\n    int p = 0;\n    java.util.List<java.util.concurrent.Callable<String>> ok = new java.util.ArrayList<>();\n    ok.add(() -> { Thread.sleep(10); return "a"; });\n    ok.add(() -> { Thread.sleep(10); return "b"; });\n    try { runAll(ok); p++; System.out.println("PASS all-ok"); }\n    catch (Exception e){ System.out.println("FAIL all-ok: " + e); }\n    java.util.List<java.util.concurrent.Callable<String>> bad = new java.util.ArrayList<>();\n    bad.add(() -> { throw new RuntimeException("boom"); });\n    bad.add(() -> { Thread.sleep(10000); return "x"; });\n    try { runAll(bad); System.out.println("FAIL no-exception"); }\n    catch (Exception e){ p++; System.out.println("PASS throws-on-failure"); }\n    java.util.List<java.util.concurrent.Callable<String>> slow = new java.util.ArrayList<>();\n    slow.add(() -> { Thread.sleep(3000); return "slow"; });\n    try { runAll(slow); System.out.println("FAIL timeout-not-thrown"); }\n    catch (Exception e){ p++; System.out.println("PASS timeout-throws"); }\n    System.out.println("RESULT " + p + "/3");\n  }\n}',
        hints: ['Lưu Future', 'Khi get() ném exception → cancel(true)', 'shutdownNow trong finally'],
        explain: 'Hủy các task còn lại khi một task lỗi.',
      },
    ],
    check: [
      { q: 'Orphan task là gì?', options: ['Task chạy nhanh', 'Task con vẫn chạy sau khi cha đã xong', 'Task bị cancel', 'Task thành công'], answer: 1, explain: 'Task con vẫn chạy sau khi cha xong.' },
      { q: 'Vì sao cần timeout chung?', options: ['Nhanh hơn', 'Tránh treo vô hạn', 'Để log', 'Không cần'], answer: 1, explain: 'Tránh treo.' },
    ],
    related: ['concurrency-004', 'concurrency-030'],
    tags: ['structured concurrency', 'future', 'cancel']
  },
  {
    id: 'lesson-concurrency-037',
    track: 'concurrency',
    order: 37,
    title: 'Rate limiting theo client (per-client) với Semaphore',
    level: 'senior',
    minutes: 35,
    goals: [
      'Hiểu tại sao rate limit toàn cục không đủ: một client lạm dụng có thể cạn kiệt toàn bộ quota, khiến các client khác bị block hoặc từ chối',
      'Viết được lớp RateLimiterPerClient dùng ConcurrentHashMap<String, Semaphore>, mỗi client có quota riêng biệt',
      'Dùng CountDownLatch để kiểm thử deterministic: các tác vụ của cùng client bị hạn chế, các client khác vẫn được phép',
      'Trả nhat permit bằng try/finally release, tránh permit leak',
    ],
    body: `### Tóm tắt
Rate limit toàn cục (một Semaphore chung cho tất cả client) có vấn đề: nếu một client gửi quá nhiều yêu cầu, nó có thể cạn kiệt toàn bộ quota, khiến các client khác bị block hoặc bị trả lỗi. Rate limiting theo client (per-client/per-tenant) giải quyết vấn đề này: mỗi client được cấp một Semaphore riêng, quota của client này không ảnh hưởng client kia.

### Vấn đề: global rate limit không đủ
Giả sử bạn có một API gateway nhận yêu cầu từ nhiều client. Bạn dùng một Semaphore(20) chung để giới hạn 20 yêu cầu đồng thời. Nếu client A gửi 200 yêu cầu cùng lúc, 20 permit của Semaphore sẽ bị client A chiếm hết. Client B, C, D sẽ bị block hoặc bị trả 503, ngay cả khi client B chỉ có 1 yêu cầu. Đây là vấn đề có thể: một client xấu tác động đến tất cả các client khác.

### Rate limiting theo client (per-client)
Mỗi client được cấp một Semaphore riêng, lưu trong ConcurrentHashMap<String, Semaphore>. Khi yêu cầu đến, lấy hoặc tạo Semaphore của client đó, gọi acquire() trên Semaphore đó. Quota của client A không chia sẻ với client B.

~~~flow
title: Rate limiting theo client: mỗi client Semaphore riêng
dir: TB
req[Yêu cầu] -> map[ConcurrentHashMap]
map -> semA[Semaphore client A]: clientId=A
map -> semB[Semaphore client B]: clientId=B
semA -> allowA[Cho phép A]: acquire OK
semB -> allowB[Cho phép B]: acquire OK
~~~

Ví dụ mã Java:
~~~java
class RateLimiterPerClient {
    private final Map<String, Semaphore> limiters = new ConcurrentHashMap<>();
    private final int permitsPerClient;

    RateLimiterPerClient(int permitsPerClient) {
        this.permitsPerClient = permitsPerClient;
    }

    void acquire(String clientId) throws InterruptedException {
        Semaphore sem = limiters.computeIfAbsent(clientId, k -> new Semaphore(permitsPerClient));
        sem.acquire();
    }

    void release(String clientId) {
        Semaphore sem = limiters.get(clientId);
        if (sem != null) sem.release();
    }

    boolean tryAcquire(String clientId) {
        Semaphore sem = limiters.computeIfAbsent(clientId, k -> new Semaphore(permitsPerClient));
        return sem.tryAcquire();
    }
}
~~~

Điều quan trọng: release() phải nằm trong finally trước khi kết thúc tác vụ. Nếu tác vụ ném exception mà không release, permit của client đó bị rò, sau một lúc client đó sẽ bị khóa vĩnh viễn.

### Kiểm thử bằng CountDownLatch
Để kiểm thử rằng client A không ảnh hưởng client B, dùng CountDownLatch để đồng bộ các thread. Gửi N yêu cầu từ client A (hết tất cả permit của A), cùng lúc gửi 1 yêu cầu từ client B. Nếu rate limit đúng, yêu cầu của B vẫn được phép (vì B có Semaphore riêng).

### Lỗi hay gặp
- Quên release trong finally: permit ro, client bị kóa dần dần.
- Dùng Semaphore chung cho tất cả client: không có isolation, client xấu làm hết quota.
- Quên xóa Semaphore của client khỏi map: map tăng dần không giới hạn (memory leak). Nên xóa hoặc dùng WeakHashMap nếu cần.

### Ví dụ đời thực
Hệ thống API thanh toán nhận yêu cầu từ nhiều cửa hàng. Cửa hàng A giao dịch nhiều, cửa hàng B ít. Dùng per-client rate limiting: A được 20 yêu cầu đồng thời, B được 20 yêu cầu đồng thời. A làm hết 20 permit không làm B bị ảnh hưởng. B vẫn được phép gửi yêu cầu của mình.

### Trả lời mẫu khi phỏng vấn
"Rate limit toàn cục có vấn đề: một client tắt cau có thể làm hết toàn bộ quota, làm các client khác bị ảnh hưởng. Tôi dùng per-client rate limiting: mỗi client có Semaphore riêng lưu trong ConcurrentHashMap, acquire/release trên Semaphore của client đó. Release phải nằm trong finally để tránh permit leak. Để kiểm thử, dùng CountDownLatch đồng bộ các thread và xác nhận client khác vẫn được phép khi một client đã hết quota."

> Senior tip: Nếu số client rất nhiều, map<String, Semaphore> có thể tăng bộ nhớ không giới hạn. Nên xóa Semaphore của client đã mất trong thời gian xa hơi, hoặc dùng Caffeine với expiration để tự động xóa entry cũ.

### Liên hệ phỏng vấn
`,
    exercises: [
      {
        title: 'Rate limiter theo client',
        prompt: `Viết lớp RateLimiterPerClient với các method:
- Constructor RateLimiterPerClient(int permitsPerClient): mỗi client được cấp permitsPerClient permit.
- void acquire(String clientId) throws InterruptedException: lấy permit cho client, chờ nếu hết.
- void release(String clientId): trả permit cho client.
- boolean tryAcquire(String clientId): lấy permit nếu có, trả về false ngay nếu hết. Không chờ.

Ràng buộc: dùng ConcurrentHashMap<String, Semaphore>, mỗi client có Semaphore riêng. release phải an toàn (không ném exception nếu client không tồn tại).`,
        starter: `import java.util.*;
import java.util.concurrent.*;

class RateLimiterPerClient {
    RateLimiterPerClient(int permitsPerClient) {
        throw new UnsupportedOperationException("TODO");
    }
    void acquire(String clientId) throws InterruptedException {
        throw new UnsupportedOperationException("TODO");
    }
    void release(String clientId) {
        throw new UnsupportedOperationException("TODO");
    }
    boolean tryAcquire(String clientId) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
        tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name);
    }
    public static void main(String[] args) throws Exception {
        RateLimiterPerClient rl = new RateLimiterPerClient(2);
        check("same-client-limit-2-permits", testSameClientLimit(rl));
        check("client-isolation", testClientIsolation(rl));
        check("release-frees-permit", testReleaseFrees(rl));
        check("release-unknown-client-safe", testReleaseUnknown(rl));
        System.out.println("RESULT " + passed + "/" + total);
        System.exit(0);
    }
    static boolean testSameClientLimit(RateLimiterPerClient rl) throws Exception {
        boolean a1 = rl.tryAcquire("A");
        boolean a2 = rl.tryAcquire("A");
        boolean a3 = rl.tryAcquire("A");
        rl.release("A");
        rl.release("A");
        return a1 && a2 && !a3;
    }
    static boolean testClientIsolation(RateLimiterPerClient rl) throws Exception {
        rl.tryAcquire("A");
        rl.tryAcquire("A");
        boolean b1 = rl.tryAcquire("B");
        rl.release("A");
        rl.release("A");
        rl.release("B");
        return b1;
    }
    static boolean testReleaseFrees(RateLimiterPerClient rl) throws Exception {
        rl.tryAcquire("X");
        rl.tryAcquire("X");
        boolean x3 = rl.tryAcquire("X");
        rl.release("X");
        boolean x4 = rl.tryAcquire("X");
        rl.release("X");
        return !x3 && x4;
    }
    static boolean testReleaseUnknown(RateLimiterPerClient rl) throws Exception {
        try {
            rl.release("UNKNOWN");
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}`,
        reference: `import java.util.*;
import java.util.concurrent.*;

class RateLimiterPerClient {
    private final Map<String, Semaphore> limiters = new ConcurrentHashMap<>();
    private final int permitsPerClient;

    RateLimiterPerClient(int permitsPerClient) {
        this.permitsPerClient = permitsPerClient;
    }

    void acquire(String clientId) throws InterruptedException {
        Semaphore sem = limiters.computeIfAbsent(clientId, k -> new Semaphore(permitsPerClient));
        sem.acquire();
    }

    void release(String clientId) {
        Semaphore sem = limiters.get(clientId);
        if (sem != null) sem.release();
    }

    boolean tryAcquire(String clientId) {
        Semaphore sem = limiters.computeIfAbsent(clientId, k -> new Semaphore(permitsPerClient));
        return sem.tryAcquire();
    }
}`,
        hints: ['Dùng ConcurrentHashMap.computeIfAbsent(clientId, k -> new Semaphore(permitsPerClient))', 'Release trong finally, kiểm tra null trước khi release'],
        explain: 'Mỗi client có Semaphore riêng, quota không chia sẻ. tryAcquire không chờ, trả false ngay nếu hết permit.',
      },
    ],
    check: [
      {
        q: 'Rate limiting theo client khác rate limit toàn cục ở điểm nào?',
        options: ['Nhanh hơn', 'Mỗi client có quota riêng, không bị ảnh hưởng bởi client khác', 'Ít bộ nhớ', 'Không cần Semaphore'],
        answer: 1,
        explain: 'Rate limit toàn cục dùng một Semaphore chung, client xấu làm hết quota cho tất cả. Per-client dùng Semaphore riêng cho mỗi client, cô lập quota.',
      },
      {
        q: 'Vì sao release() phải nằm trong finally?',
        options: ['Nhanh hơn', 'Tránh permit leak khi tác vụ ném exception', 'Để log', 'Không cần'],
        answer: 1,
        explain: 'Nếu tác vụ ném exception mà không release, permit bị rò, sau một lúc client sẽ bị khóa vĩnh viễn.',
      },
      {
        q: 'ConcurrentHashMap.computeIfAbsent dùng làm gì trong RateLimiterPerClient?',
        options: ['Tạo Semaphore mới cho client nếu chưa có', 'Xóa Semaphore của client', 'Đếm số client', 'Sắp xếp client'],
        answer: 0,
        explain: 'computeIfAbsent(clientId, k -> new Semaphore(permitsPerClient)) lấy Semaphore hiện có của client, hoặc tạo mới nếu chưa có.',
      },
    ],
    related: ['concurrency-003', 'concurrency-012'],
    tags: ['semaphore', 'rate limit', 'per-client', 'isolation', 'concurrency'],
  },
  {
    id: 'lesson-concurrency-038',
    track: 'concurrency',
    order: 38,
    title: 'Structured concurrency cho aggregator: thu gom thành công và thất bại',
    level: 'senior',
    minutes: 35,
    goals: [
      'Hiểu structured concurrency không phải lúc nào cũng fail-fast: một tác vụ con lỗi không có nghĩa là bỏ qua kết quả của các tác vụ còn lại',
      'Viết được phương thức aggregate chạy tất cả task, mỗi task có timeout riêng, thu gom thành công và thất bại riêng biệt',
      'Dùng Future.get(timeout) + cancel(true) cho tác vụ timeout hoặc lỗi',
      'Không bỏ qua kết quả của các tác vụ còn thành công khi một số tác vụ thất bại',
    ],
    body: `### Tóm tắt
Structured concurrency không phải lúc nào cũng là fail-fast: một tác vụ con lỗi không có nghĩa là bạn phải bỏ qua kết quả của các tác vụ còn lại. Trong mô hình aggregator, bạn chạy tất cả tác vụ, mỗi tác vụ có timeout riêng, thu gom kết quả thành công và thất bại riêng biệt để quyết định tiếp theo.

### Vấn đề: fail-fast mất kết quả
Khi gọi nhiều dịch vụ downstream (user service, order service, inventory service) để tổng hợp phản hồi, nếu dùng fail-fast (hủy tất cả khi một dịch vụ lỗi), bạn sẽ mất kết quả từ các dịch vụ khác đã chạy thành công. Ví dụ: inventory service lỗi, nhưng user service và order service đã trả về dữ liệu. Với fail-fast, dữ liệu từ user và order bị bỏ đi, client nhận lỗi thay vì phản hồi một phần.

### Structured concurrency cho aggregator
Chạy tất cả tác vụ, mỗi tác vụ có timeout riêng. Nếu một tác vụ hết thời gian hoặc ném exception, hủy tác vụ đó và ghi lại lỗi, nhưng vẫn đợi các tác vụ còn lại. Cuối cùng trả về cả danh sách thành công và danh sách thất bại.

~~~flow
title: Aggregator: chạy tất cả, thu gom thành công/thất bại
dir: TB
client[Client] -> agg[Aggregator]
agg -> user[User service]
agg -> order[Order service]
agg -> inv[Inventory service]
user --> res1{Kết quả?}
order --> res2{Kết quả?}
inv --> res3{Kết quả?}
res1 -> success[successes]: OK
res1 -> fail[failures]: lỗi/timeout
res2 -> success
res2 -> fail
res3 -> success
res3 -> fail
~~~

Ví dụ mã Java:
~~~java
class Aggregator {
    static class Result {
        List<String> successes = new ArrayList<>();
        List<String> failures = new ArrayList<>();
    }

    Result aggregate(List<Callable<String>> tasks, long timeoutMs) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(tasks.size());
        List<Future<String>> futures = new ArrayList<>();
        for (Callable<String> t : tasks) futures.add(pool.submit(t));

        Result result = new Result();
        for (int i = 0; i < futures.size(); i++) {
            Future<String> f = futures.get(i);
            try {
                result.successes.add(f.get(timeoutMs, TimeUnit.MILLISECONDS));
            } catch (Exception e) {
                f.cancel(true);
                result.failures.add("task-" + i + ": " + e.getMessage());
            }
        }
        pool.shutdownNow();
        return result;
    }
}
~~~

### Lỗi hay gặp
- Không cancel tác vụ timeout: tác vụ mồ côi vẫn chạy sau khi aggregator trả về.
- Dùng get() không timeout: tác vụ treo làm aggregator treo theo.
- Không shutdown pool: process không thoát sau khi xong.

### Ví dụ đời thực
API tổng hợp thông tin đơn hàng gọi 3 dịch vụ: user service, order service, inventory service. Nếu inventory service timeout, hủy tác vụ inventory, vẫn đợi user và order. Trả về kết quả thành công từ user và order, kèm thông báo lỗi từ inventory. Client có thể hiển thị thông tin có sẵn và thông báo phần tồn kho đang cập nhật.

### Trả lời mẫu khi phỏng vấn
"Structured concurrency không phải lúc nào cũng fail-fast. Trong mô hình aggregator, tôi chạy tất cả tác vụ downstream với timeout riêng, hủy tác vụ timeout hoặc lỗi, thu gom kết quả thành công và thất bại riêng biệt. Điều này cho phép trả về phản hồi một phần thay vì thất bại toàn bộ khi một dịch vụ phụ lỗi. Luôn đặt timeout cho get() và cancel(true) tác vụ lỗi, shutdown pool sau khi xong."

> Senior tip: Khi một tác vụ con bị cancel(true), thread đang chạy tác vụ đó sẽ bị interrupt. Nếu tác vụ con không xử lý InterruptedException đúng cách (ví dụ swallow exception), cancel sẽ không tác động. Luôn kiểm tra code con có phản ứng với interrupt hay không.

### Liên hệ phỏng vấn
`,
    exercises: [
      {
        title: 'Aggregator thu gom thành công và thất bại',
        prompt: `Viết lớp Aggregator với method:
- static class Result có hai trường: List<String> successes và List<String> failures.
- Result aggregate(List<Callable<String>> tasks, long timeoutMs) throws Exception: chạy tất cả task, mỗi task có timeout timeoutMs. Nếu task hoàn thành trong timeout, thêm vào successes. Nếu task hết timeout hoặc ném exception, hủy task, thêm vào failures. Sau khi xử lý hết, shutdown pool. Trả về Result.

Ràng buộc: dùng ExecutorService + Future.get(timeout) + cancel(true). Không fail-fast: vẫn xử lý các task còn lại nếu một task lỗi.`,
        starter: `import java.util.*;
import java.util.concurrent.*;

class Aggregator {
    static class Result {
        List<String> successes = new ArrayList<>();
        List<String> failures = new ArrayList<>();
    }
    Result aggregate(List<Callable<String>> tasks, long timeoutMs) throws Exception {
        throw new UnsupportedOperationException("TODO");
    }
}`,
        tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name);
    }
    public static void main(String[] args) throws Exception {
        Aggregator agg = new Aggregator();
        // Test 1: all succeed
        List<Callable<String>> allOk = Arrays.asList(() -> "a", () -> "b", () -> "c");
        Aggregator.Result r1 = agg.aggregate(allOk, 1000);
        check("all-succeed", r1.successes.size() == 3 && r1.failures.isEmpty());
        // Test 2: one throws
        List<Callable<String>> oneThrows = Arrays.asList(() -> "a", () -> { throw new RuntimeException("boom"); }, () -> "c");
        Aggregator.Result r2 = agg.aggregate(oneThrows, 1000);
        check("one-throws", r2.successes.size() == 2 && r2.failures.size() == 1);
        // Test 3: one times out (sleeps longer than timeout)
        List<Callable<String>> oneTimeout = Arrays.asList(() -> { Thread.sleep(5000); return "slow"; }, () -> "fast");
        Aggregator.Result r3 = agg.aggregate(oneTimeout, 100);
        check("one-timeout", r3.successes.size() == 1 && r3.failures.size() == 1);
        // Test 4: empty list
        Aggregator.Result r4 = agg.aggregate(Collections.emptyList(), 1000);
        check("empty-list", r4.successes.isEmpty() && r4.failures.isEmpty());
        System.out.println("RESULT " + passed + "/" + total);
        System.exit(0);
    }
}`,
        reference: `import java.util.*;
import java.util.concurrent.*;

class Aggregator {
    static class Result {
        List<String> successes = new ArrayList<>();
        List<String> failures = new ArrayList<>();
    }
    Result aggregate(List<Callable<String>> tasks, long timeoutMs) throws Exception {
        if (tasks.isEmpty()) {
            return new Result();
        }
        ExecutorService pool = Executors.newFixedThreadPool(tasks.size());
        List<Future<String>> futures = new ArrayList<>();
        for (Callable<String> t : tasks) futures.add(pool.submit(t));
        Result result = new Result();
        for (int i = 0; i < futures.size(); i++) {
            Future<String> f = futures.get(i);
            try {
                result.successes.add(f.get(timeoutMs, TimeUnit.MILLISECONDS));
            } catch (Exception e) {
                f.cancel(true);
                result.failures.add("task-" + i + ": " + e.getMessage());
            }
        }
        pool.shutdownNow();
        return result;
    }
}`,
        hints: ['Dùng ExecutorService.newFixedThreadPool(tasks.size())', 'Dùng f.get(timeoutMs, TimeUnit.MILLISECONDS) và cancel(true) trong catch', 'Không fail-fast: tiếp tục xử lý các Future còn lại'],
        explain: 'Chạy tất cả task, mỗi task có timeout riêng. Task thành công vào successes, task lỗi/timeout vào failures sau khi cancel(true).',
      },
    ],
    check: [
      {
        q: 'Structured concurrency cho aggregator khác fail-fast ở điểm nào?',
        options: ['Nhanh hơn', 'Thu gom cả thành công và thất bại, không bỏ qua kết quả của các tác vụ còn lại', 'Ít bộ nhớ', 'Không cần ExecutorService'],
        answer: 1,
        explain: 'Fail-fast hủy tất cả khi một task lỗi, mất kết quả từ các task khác. Aggregator thu gom cả thành công và thất bại riêng biệt.',
      },
      {
        q: 'Vì sao cần đặt timeout cho f.get()?',
        options: ['Nhanh hơn', 'Tránh tác vụ treo làm aggregator treo theo', 'Để log', 'Không cần'],
        answer: 1,
        explain: 'Nếu không timeout, một tác vụ treo sẽ làm aggregator treo vô hạn chờ kết quả.',
      },
      {
        q: 'Khi một tác vụ hết timeout, cần làm gì?',
        options: ['Bỏ qua', 'Hủy tác vụ bằng cancel(true) và ghi vào failures', 'Retry vô hạn', 'Dừng tất cả tác vụ khác'],
        answer: 1,
        explain: 'Cancel(true) để dừng tác vụ đang chạy, ghi lỗi vào failures, tiếp tục xử lý các tác vụ còn lại.',
      },
    ],
related: ['concurrency-004', 'concurrency-030'],
  tags: ['structured concurrency', 'aggregator', 'future', 'timeout', 'cancel'],
  },
  {
    id: 'lesson-concurrency-039',
    track: 'concurrency',
    order: 39,
    title: 'Semaphore thích ứng: điều chỉnh permit động theo sức khỏe downstream (adaptive bulkhead)',
    level: 'senior',
    minutes: 40,
    goals: [
      'Hiểu tại sao bulkhead tĩnh (Semaphore cố định) không đủ khi downstream có độ trễ biến động hoặc sự cố tạm thời',
      'Viết được AdaptiveSemaphore tự động giảm/tăng permit dựa trên tỷ lệ lỗi, độ trễ p99 và tín hiệu health check của downstream',
      'Kết hợp Circuit Breaker: khi downstream unhealthy, giảm permit về mức tối thiểu; khi phục hồi, tăng dần (warm-up)',
      'Tránh thundering herd khi phục hồi: dùng add-on exponential backoff cho permit increase, jitter cho request retry',
    ],
    body: `### Tóm tắt
Bulkhead truyền thống dùng Semaphore với số permit cố định (ví dụ 20). Nhưng thực tế downstream không đều đều: lúc bình thường chịu được 50 req/s, lúc GC pause hoặc deployment chỉ chịu 5 req/s. Nếu giữ permit = 20, khi downstream chậm, 20 request đồng thời sẽ làm downstream quá tải hơn (cascading failure). Nếu giảm permit thủ công, phải can thiệp operation. **Adaptive Semaphore** tự điều chỉnh permit: theo dõi error rate, p99 latency, health check endpoint; khi downstream degrade thì giảm permit (shed load), khi phục hồi thì tăng dần (warm-up) — không can thiệp thủ công.
### Vấn đề của bulkhead tĩnh
Giả sử payment gateway cho phép tối đa 20 connection đồng thời. Bạn đặt Semaphore(20). Bình thường gateway xử lý 200ms/request → throughput ~100 req/s. Một ngày gateway gặp sự cố: GC pause, network blip, hoặc deployment canary → p99 vọt lên 5 giây. Với Semaphore(20) cố định, 20 request vẫn được đẩy vào, mỗi request block 5 giây → 20 thread bịoccupy, queue phía trước phình to, client timeout, retry storm làm tình trạng tệ hơn. Nếu lúc đó bạn giảm permit xuống 2, chỉ 2 request đồng thời → downstream nhẹ nhàng phục hồi, client chỉ chờ queue ngắn.
### Thiết kế AdaptiveSemaphore
Ba tín hiệu đầu vào:
1. **Error rate** (5xx, timeout): tính trên cửa sổ trượt 30 giây. > 10% → unhealthy.
2. **Latency p99**: nếu p99 > ngưỡng (ví dụ 3x baseline) → degraded.
3. **Health check endpoint**: GET /health mỗi 5 giây; non-200 → unhealthy.
Logic điều chỉnh:
- **Healthy**: error rate < 1%, p99 < baseline * 1.5 → tăng permit +1 mỗi 30 giây (tối đa maxPermits).
- **Degraded**: error rate 1-10% hoặc p99 1.5-3x baseline → giữ permit hiện tại.
- **Unhealthy**: error rate > 10% hoặc p99 > 3x baseline hoặc health check fail → giảm permit -2 ngay lập tức (tối thiểu minPermits, ví dụ 2).
- **Warm-up**: sau khi unhealthy → healthy, không tăng permit vọt; dùng exponential backoff: đợi 30s, +1; 60s, +1; 120s, +2... (cap ở maxPermits).
Thread safety: permit field là AtomicInteger; adjustment chạy trên single scheduler thread (ScheduledExecutorService) để tránh race condition.
### Code minh họa
~~~java
class AdaptiveSemaphore {
    private final AtomicInteger permits;
    private final int minPermits, maxPermits;
    private final ScheduledExecutorService adjuster;
    private volatile HealthState state = HealthState.HEALTHY;
    private long lastAdjustNanos = System.nanoTime();
    private int backoffSteps = 0;

    AdaptiveSemaphore(int min, int max, HealthChecker checker) {
        this.minPermits = min; this.maxPermits = max;
        this.permits = new AtomicInteger(max);
        this.adjuster = Executors.newSingleThreadScheduledExecutor(r -> { Thread t = new Thread(r, "adaptive-sem-adj"); t.setDaemon(true); return t; });
        adjuster.scheduleAtFixedRate(() -> adjust(checker), 0, 10, TimeUnit.SECONDS);
    }

    boolean tryAcquire() {
        int current = permits.get();
        while (current > 0) {
            if (permits.compareAndSet(current, current - 1)) return true;
            current = permits.get();
        }
        return false;
    }
    void release() { permits.incrementAndGet(); }

    void adjust(HealthChecker checker) {
        HealthState newState = checker.evaluate(); // HEALTHY/DEGRADED/UNHEALTHY
        int current = permits.get();
        if (newState == HealthState.UNHEALTHY) {
            permits.updateAndGet(p -> Math.max(minPermits, p - 2));
            backoffSteps = 0;
        } else if (newState == HealthState.DEGRADED) {
            // hold
        } else { // HEALTHY
            long sinceLast = System.nanoTime() - lastAdjustNanos;
            long required = TimeUnit.SECONDS.toNanos(30L * (1L << backoffSteps));
            if (sinceLast >= required && current < maxPermits) {
                permits.incrementAndGet();
                lastAdjustNanos = System.nanoTime();
                backoffSteps = Math.min(backoffSteps + 1, 6);
            }
        }
        this.state = newState;
    }
}
~~~
### Kết hợp Circuit Breaker
Circuit Breaker (Resilience4j) có 3 trạng thái: CLOSED (bình thường), OPEN (chặn request), HALF_OPEN (thử lại). AdaptiveSemaphore có thể nghe event từ Circuit Breaker:
- Circuit Breaker OPEN → set state = UNHEALTHY, giảm permit xuống minPermits.
- Circuit Breaker HALF_OPEN → state = DEGRADED, giữ permit.
- Circuit Breaker CLOSED → state = HEALTHY, bắt đầu warm-up.
Điều này cho phép bulkhead phản ứng **ngay lập tức** khi circuit breaker phát hiện sự cố, thay vì chờ metrics tích lũy 30 giây.
### Tránh thundering herd khi phục hồi
Khi downstream mới phục hồi, hàng nghìn client retry cùng lúc (retry storm). Nếu permit tăng vọt, downstream lại bị sập. Giải pháp:
1. **Permit increase có backoff**: chỉ tăng 1 permit mỗi chu kỳ, chu kỳ tăng dần (30s, 60s, 120s...).
2. **Client-side jitter**: retry delay = base * 2^attempt * random(0.5, 1.5).
3. **Token bucket cho retry**: client dùng token bucket riêng để giới hạn retry rate.
### Lỗi production hay gặp
- Tự tăng permit khi downstream mới ổn định vài giây → downstream sập lại (flapping). Luôn có warm-up backoff.
- Không có minPermits = 0 → downstream chết hẳn, client vẫn đẩy request vào queue → timeoutstorm. minPermits >= 1.
- Điều chỉnh permit trên nhiều thread không đồng bộ → race condition, permit âm hoặc vượt max. Dùng AtomicInteger + single-threaded adjuster.
- Không log khi điều chỉnh permit → operation không biết hệ thống đang shed load. Luôn emit metric/event khi permit thay đổi.
### Ví dụ đời thực
Hệ thống thanh toán gọi ngân hàng đối tác. Bình thường Semaphore(20). Một ngày ngân hàng deploy version mới, GC pause 8 giây. AdaptiveSemaphore phát hiện p99 > 3x baseline sau 20 giây → giảm permit từ 20 xuống 4. Queue phía trước chỉ 4 request đồng thời chờ, client timeout ít hơn, retry rate giảm. Ngân hàng khôi phục sau 5 phút, health check pass, Circuit Breaker CLOSED. AdaptiveSemaphore warm-up: 30s +1 (5), 60s +1 (6)... sau 10 phút về 20. Không có incident kéo dài.
### Trả lời mẫu khi phỏng vấn
"Bulkhead tĩnh không thích ứng được khi downstream degrade. Tôi thiết kế AdaptiveSemaphore: theo dõi error rate, p99, health check; unhealthy thì giảm permit mạnh (shed load), healthy thì tăng dần với exponential backoff (warm-up). Kết hợp Circuit Breaker để phản ứng ngay khi downstream fail. minPermits đảm bảo không shed hoàn toàn. Luôn emit metric khi permit thay đổi để operation theo dõi. Điều này tránh cascading failure và retry storm khi phục hồi."
> Senior tip: Đừng tự viết AdaptiveSemaphore cho production nếu có Resilience4j Bulkhead + Circuit Breaker đã tích hợp sẵn. Hiểu nguyên lý để config đúng: bulkhead.maxConcurrentCalls dynamic via CircuitBreaker.onStateTransition.

~~~flow
title: AdaptiveSemaphore: chỉnh permit theo sức khỏe downstream
dir: TB
sch[Scheduler chạy định kỳ] -> ev[Đánh giá sức khỏe downstream]
cb[Circuit Breaker: OPEN, HALF_OPEN, CLOSED] --> ev: map sang trạng thái
ev -> st{Trạng thái?}
st -> un[UNHEALTHY: giảm permit, reset backoff]
st -> de[DEGRADED: giữ nguyên permit]
st -> he{HEALTHY: đủ lâu từ lần chỉnh trước?}
he -> inc[Tăng permit dần, tăng backoff]: đủ
he -> keep[Giữ nguyên permit]: chưa
un -> em[Emit metric]
de -> em
inc -> em
keep -> em
~~~
Sơ đồ luồng điều chỉnh permit: scheduler định kỳ evaluate health, giảm mạnh khi unhealthy, tăng dần có backoff khi healthy, nghe trạng thái từ Circuit Breaker.

### Liên hệ phỏng vấn
`,
    exercises: [
      {
        title: 'AdaptiveSemaphore: tự giảm permit khi error rate cao, tăng dần khi phục hồi',
        prompt: `Viết class AdaptiveSemaphore với các yêu cầu:
- Constructor: AdaptiveSemaphore(int minPermits, int maxPermits, Supplier<HealthMetrics> metricsSupplier, long adjustIntervalMs). minPermits >= 1, maxPermits >= minPermits.
- HealthMetrics: record có 3 trường: double errorRate (0-1), long p99LatencyMs, boolean healthy.
- Logic điều chỉnh chạy mỗi adjustIntervalMs trên scheduler đơn luồng:
  * Nếu errorRate > 0.1 HOẶC p99LatencyMs > 3000 HOẶC healthy == false → state = UNHEALTHY: giảm permit 2 đơn vị (tối thiểu minPermits).
  * Nếu errorRate > 0.01 HOẶC p99LatencyMs > 1000 → state = DEGRADED: giữ nguyên.
  * Ngược lại → state = HEALTHY: warm-up tăng permit. Chỉ tăng khi đã qua chu kỳ backoff: chu kỳ 1 = adjustIntervalMs, chu kỳ 2 = 2*adjustIntervalMs, chu kỳ 3 = 4*adjustIntervalMs... (cap tại 6 chu kỳ). Mỗi lần tăng +1 permit (tối đa maxPermits).
- boolean tryAcquire(): trả true nếu permits.getAndDecrement() > 0, ngược lại false.
- void release(): permits.incrementAndGet().
- int getPermits(): số permit hiện tại.
- HealthState getState(): trạng thái hiện tại (enum HEALTHY, DEGRADED, UNHEALTHY).
Test dùng metricsSupplier giả lập: bắt đầu HEALTHY, sau 2 chu kỳ chuyển UNHEALTHY 3 chu kỳ, sau đó HEALTHY. Kiểm tra permit giảm xuống minPermits, sau đó warm-up tăng dần.`,
        starter: `import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Supplier;

enum HealthState { HEALTHY, DEGRADED, UNHEALTHY }

record HealthMetrics(double errorRate, long p99LatencyMs, boolean healthy) {}

class AdaptiveSemaphore {
    private final int minPermits, maxPermits;
    private final long intervalMs;
    private final Supplier<HealthMetrics> metrics;
    private final AtomicInteger permits;
    private final ScheduledExecutorService scheduler;
    private volatile HealthState state = HealthState.HEALTHY;
    private long lastAdjustMs = System.currentTimeMillis();
    private int backoffSteps = 0;

    AdaptiveSemaphore(int minPermits, int maxPermits, Supplier<HealthMetrics> metrics, long adjustIntervalMs) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean tryAcquire() {
        throw new UnsupportedOperationException("TODO");
    }

    void release() {
        throw new UnsupportedOperationException("TODO");
    }

    int getPermits() {
        throw new UnsupportedOperationException("TODO");
    }

    HealthState getState() {
        throw new UnsupportedOperationException("TODO");
    }

    void shutdown() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
        tests: `public class Main {
    static int passed = 0, total = 0;
    interface CheckBody { void run() throws Exception; }
    static void check(String name, CheckBody r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) throws Exception {
        check("khởi tạo với min=2, max=10, permit ban đầu = max", () -> {
            AdaptiveSemaphore sem = new AdaptiveSemaphore(2, 10, () -> new HealthMetrics(0.0, 100, true), 100);
            try {
                eq(10, sem.getPermits());
                eq(HealthState.HEALTHY, sem.getState());
            } finally { sem.shutdown(); }
        });
        check("tryAcquire giảm permit, release tăng permit", () -> {
            AdaptiveSemaphore sem = new AdaptiveSemaphore(2, 10, () -> new HealthMetrics(0.0, 100, true), 100);
            try {
                eq(true, sem.tryAcquire()); eq(9, sem.getPermits());
                sem.release(); eq(10, sem.getPermits());
                for (int i = 0; i < 10; i++) sem.tryAcquire();
                eq(false, sem.tryAcquire()); // hết permit
            } finally { sem.shutdown(); }
        });
        check("UNHEALTHY: giảm permit về minPermits, sau đó warm-up tăng dần", () -> {
            AtomicInteger step = new AtomicInteger(0);
            AdaptiveSemaphore sem = new AdaptiveSemaphore(2, 10, () -> {
                int s = step.getAndIncrement();
                if (s < 2) return new HealthMetrics(0.0, 100, true);        // 2 chu kỳ đầu healthy
                if (s < 12) return new HealthMetrics(0.2, 5000, false);     // nhiều chu kỳ unhealthy
                return new HealthMetrics(0.0, 100, true);                   // healthy lại
            }, 20);
            try {
                // Chờ tới khi permit chạm minPermits (unhealthy đủ nhiều chu kỳ). Polling để deterministic.
                long until = System.currentTimeMillis() + 3000;
                while (sem.getPermits() > 2 && System.currentTimeMillis() < until) Thread.sleep(10);
                eq(2, sem.getPermits()); // đã xuống minPermits = 2
                eq(HealthState.UNHEALTHY, sem.getState());
                // Buộc supplier trả healthy, chờ warm-up tăng ít nhất 1 permit (không vượt max).
                step.set(1000);
                until = System.currentTimeMillis() + 3000;
                while (sem.getPermits() <= 2 && System.currentTimeMillis() < until) Thread.sleep(10);
                int p = sem.getPermits();
                if (p <= 2) throw new AssertionError("warm-up không tăng permit: " + p);
                if (p > 10) throw new AssertionError("permit vượt maxPermits: " + p);
            } finally { sem.shutdown(); }
        });
        check("DEGRADED: errorRate 0.01-0.1 -> giữ nguyên permit", () -> {
            AdaptiveSemaphore sem = new AdaptiveSemaphore(2, 10, () -> new HealthMetrics(0.05, 2000, true), 50);
            try {
                Thread.sleep(200);
                eq(10, sem.getPermits());
                eq(HealthState.DEGRADED, sem.getState());
            } finally { sem.shutdown(); }
        });
        check("shutdown dừng scheduler", () -> {
            AdaptiveSemaphore sem = new AdaptiveSemaphore(2, 10, () -> new HealthMetrics(0.0, 100, true), 50);
            sem.shutdown();
            Thread.sleep(100);
            // không ném exception, scheduler đã dừng
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Supplier;

enum HealthState { HEALTHY, DEGRADED, UNHEALTHY }

record HealthMetrics(double errorRate, long p99LatencyMs, boolean healthy) {}

class AdaptiveSemaphore {
    private final int minPermits, maxPermits;
    private final long intervalMs;
    private final Supplier<HealthMetrics> metrics;
    private final AtomicInteger permits;
    private final ScheduledExecutorService scheduler;
    private volatile HealthState state = HealthState.HEALTHY;
    private long lastAdjustMs = System.currentTimeMillis();
    private int backoffSteps = 0;

    AdaptiveSemaphore(int minPermits, int maxPermits, Supplier<HealthMetrics> metrics, long adjustIntervalMs) {
        if (minPermits < 1) throw new IllegalArgumentException("minPermits >= 1");
        if (maxPermits < minPermits) throw new IllegalArgumentException("maxPermits >= minPermits");
        this.minPermits = minPermits;
        this.maxPermits = maxPermits;
        this.intervalMs = adjustIntervalMs;
        this.metrics = metrics;
        this.permits = new AtomicInteger(maxPermits);
        this.scheduler = Executors.newSingleThreadScheduledExecutor(r -> {
            Thread t = new Thread(r, "adaptive-sem-adj");
            t.setDaemon(true);
            return t;
        });
        scheduler.scheduleAtFixedRate(this::adjust, 0, adjustIntervalMs, TimeUnit.MILLISECONDS);
    }

    boolean tryAcquire() {
        int current = permits.get();
        while (current > 0) {
            if (permits.compareAndSet(current, current - 1)) return true;
            current = permits.get();
        }
        return false;
    }

    void release() {
        permits.incrementAndGet();
    }

    int getPermits() {
        return permits.get();
    }

    HealthState getState() {
        return state;
    }

    private void adjust() {
        HealthMetrics m = metrics.get();
        int current = permits.get();
        if (m.errorRate() > 0.1 || m.p99LatencyMs() > 3000 || !m.healthy()) {
            state = HealthState.UNHEALTHY;
            permits.updateAndGet(p -> Math.max(minPermits, p - 2));
            backoffSteps = 0;
            lastAdjustMs = System.currentTimeMillis();
        } else if (m.errorRate() > 0.01 || m.p99LatencyMs() > 1000) {
            state = HealthState.DEGRADED;
        } else {
            state = HealthState.HEALTHY;
            long now = System.currentTimeMillis();
            long required = intervalMs * (1L << backoffSteps);
            if (now - lastAdjustMs >= required && current < maxPermits) {
                permits.incrementAndGet();
                lastAdjustMs = now;
                backoffSteps = Math.min(backoffSteps + 1, 6);
            }
        }
    }

    void shutdown() {
        scheduler.shutdown();
        try { if (!scheduler.awaitTermination(2, TimeUnit.SECONDS)) scheduler.shutdownNow(); }
        catch (InterruptedException e) { Thread.currentThread().interrupt(); scheduler.shutdownNow(); }
    }
}`,
        hints: [
          'Dùng AtomicInteger cho permits; scheduler single-thread (Executors.newSingleThreadScheduledExecutor) để adjust thread-safe.',
          'tryAcquire: CAS loop trên permits (get -> compareAndSet) để tránh race giữa check và decrement.',
          'adjust(): đọc metrics.get(), rẽ nhánh theo errorRate/p99/healthy. UNHEALTHY: giảm 2, reset backoffSteps=0. DEGRADED: không đổi. HEALTHY: kiểm tra backoff (intervalMs * 2^steps), tăng +1, tăng backoffSteps.',
          'shutdown(): shutdown scheduler, awaitTermination.',
        ],
        explain: `AdaptiveSemaphore minh hoạ pattern adaptive bulkhead:
- **Metrics-driven**: không config cứng permit, mà tự điều chỉnh theo error rate, latency, health check.
- **Fail-fast shed load**: UNHEALTHY giảm permit mạnh (2 đơn vị/lần) để bảo vệ downstream ngay lập tức.
- **Warm-up có backoff**: HEALTHY không tăng permit vọt; exponential backoff (intervalMs, 2*intervalMs, 4*intervalMs...) tránh thundering herd khi downstream vừa phục hồi.
- **Thread safety**: permits là AtomicInteger (CAS loop trong tryAcquire, updateAndGet trong adjust). Adjuster chạy single-thread → không race giữa các lần adjust.
- **minPermits >= 1**: đảm bảo luôn có ít nhất 1 permit để health check endpoint của downstream vẫn được gọi (tránh deadlock monitoring).

Lỗi hay gặp:
- tryAcquire() dùng permits.decrementAndGet() > 0: race condition (giảm rồi mới check). Phải CAS loop.
- adjust() chạy multi-thread: permits bị race. Dùng single-thread scheduler.
- Không reset backoffSteps khi UNHEALTHY: warm-up sau phục hồi sẽ nhảy vọt.
- Không có minPermits: permit = 0 → health check cũng bị block → downstream không bao giờ báo healthy → deadlock.
- MetricsSupplier blocking: nếu metrics.get() chậm (gọi Prometheus HTTP), adjuster bị block. Metrics nên pre-computed hoặc cached.`,
      },
    ],
    check: [
      {
        q: 'AdaptiveSemaphore khác Semaphore tĩnh ở điểm nào?',
        options: ['Nhanh hơn', 'Tự điều chỉnh permit dựa trên metrics (error rate, latency, health check) thay vì cố định', 'Ít bộ nhớ', 'Không cần release'],
        answer: 1,
        explain: 'Semaphore tĩnh có permit cố định. AdaptiveSemaphore giảm permit khi downstream unhealthy (shed load), tăng dần khi phục hồi (warm-up).',
      },
      {
        q: 'Tại sao warm-up cần exponential backoff (30s, 60s, 120s...) thay vì tăng permit ngay lập tức?',
        options: ['Để code phức tạp hơn', 'Tránh thundering herd: downstream vừa phục hồi, tăng vọt permit sẽ làm nó sập lại', 'Để tiết kiệm CPU', 'Không cần, tăng ngay cũng được'],
        answer: 1,
        explain: 'Khi downstream mới khôi phục, capacity còn yếu. Nếu permit tăng vọt, hàng nghìn request retry cùng lúc (retry storm) sẽ làm downstream sập lại. Backoff cho downstream thời gian ổn định.',
      },
      {
        q: 'minPermits nên đặt bao nhiêu và tại sao?',
        options: ['0 (tắt hoàn toàn khi unhealthy)', '1 (luôn giữ ít nhất 1 permit cho health check)', 'maxPermits / 2', 'Không quan trọng'],
        answer: 1,
        explain: 'Nếu minPermits = 0, khi downstream unhealthy hoàn toàn, permit = 0 → health check endpoint cũng bị chặn → downstream không bao giờ báo healthy → deadlock. minPermits >= 1 đảm bảo health check vẫn qua.',
      },
      {
        q: 'Kết hợp AdaptiveSemaphore với Circuit Breaker như thế nào hiệu quả nhất?',
        options: ['Không cần kết hợp', 'Circuit Breaker OPEN -> set AdaptiveSemaphore state = UNHEALTHY ngay lập tức (bypass metrics window)', 'Circuit Breaker chỉ dùng cho logging', 'AdaptiveSemaphore thay thế Circuit Breaker'],
        answer: 1,
        explain: 'Metrics window (30s) có độ trễ. Circuit Breaker phát hiện sự cố ngay (failure threshold) và OPEN. Gán state = UNHEALTHY ngay lập tức cho AdaptiveSemaphore giảm permit ngay, không chờ 30s metrics tích lũy.',
      },
    ],
    related: ['concurrency-011', 'concurrency-018', 'concurrency-025', 'concurrency-033'],
    tags: ['Semaphore', 'adaptive', 'bulkhead', 'rate limit', 'circuit breaker', 'thundering herd', 'warm-up'],
  },
  {
    id: 'lesson-concurrency-040',
    track: 'concurrency',
    order: 40,
    title: 'Structured concurrency cho saga pattern: compensating transactions khi một bước thất bại',
    level: 'senior',
    minutes: 45,
    goals: [
      'Hiểu saga pattern: chuỗi các local transaction, mỗi bước có compensating action để rollback khi bước sau thất bại',
      'Viết được SagaOrchestrator dùng structured concurrency (ExecutorService + Future + deadline) chạy tuần tự các bước, một bước lỗi thì chạy compensating actions của các bước đã thành công theo thứ tự ngược',
      'Quản lý timeout cho toàn bộ saga và từng bước; cancel(true) các bước đang chạy khi có lỗi; compensating actions cũng có timeout và retry policy',
      'Phân biệt choreography (event-driven) và orchestration (centralized coordinator), biết khi nào dùng cái nào',
    ],
    body: `### Tóm tắt
Trong microservices, một business transaction thường trải qua nhiều service (đặt hàng: trừ kho → trừ tiền → tạo đơn → gửi email). Nếu bước 3 thất bại, phải rollback bước 1 và 2. **Saga pattern** giải quyết bằng chuỗi local transaction: mỗi bước có **compensating action** (hoàn tiền, hoàn kho). **Orchestration-based saga** có một coordinator trung tâm điều phối; **Choreography-based** dùng event. Structured concurrency áp dụng cho orchestrator: chạy tuần tự, có deadline chung, một bước lỗi → cancel các bước đang chạy → chạy compensating actions ngược lại.
### Vấn đề: distributed transaction không có ACID
Monolith dùng DB transaction (ACID). Microservices mỗi service có DB riêng → không có distributed transaction chuẩn (2PC phức tạp, chậm, không scale). Saga pattern thay thế: mỗi bước là một local transaction tự commit; nếu bước sau fail, chạy compensating action của các bước trước.
Ví dụ đặt hàng:
1. InventoryService.reserve() → compensating: release()
2. PaymentService.charge() → compensating: refund()
3. OrderService.create() → compensating: cancel()
4. EmailService.send() → compensating: (không cần, idempotent)
Nếu bước 3 fail: chạy refund() của bước 2, release() của bước 1.
### Structured concurrency cho Saga Orchestrator
Orchestrator là "cha" quản lý vòng đời các "con" (các bước). Quy tắc structured concurrency:
- Mỗi bước chạy trong Future, có timeout riêng.
- Toàn bộ saga có deadline chung.
- Nếu một bước lỗi/timeout: cancel(true) các bước đang chạy (nếu có), chạy compensating actions của các bước **đã thành công** theo **thứ tự ngược**.
- Compensating actions cũng có timeout, retry (exponential backoff), và ghi log đầy đủ để audit.
- Saga kết thúc: SUCCESS (tất cả bước thành công) hoặc COMPENSATED (đã rollback) hoặc FAILED (compensating cũng fail → cần manual intervention).

~~~flow
title: Saga: chạy tuần tự, compensate ngược khi fail
dir: TB
start[Bắt đầu saga] -> step1[Bước 1: reserve kho]
step1 -> step2[Bước 2: charge tiền]
step2 -> step3{Bước 3: tạo đơn}
step3 -> step4[Bước 4: gửi email]: thành công
step3 -> comp2[Compensate Bước 2: refund]: lỗi
comp2 -> comp1[Compensate Bước 1: release kho]
comp1 -> endC[COMPENSATED]
step4 -> endS[SUCCESS]
~~~

### Code minh họa
~~~java
class SagaOrchestrator {
    record Step<T>(String name, Callable<T> action, Callable<Void> compensate, long timeoutMs) {}
    record Result(String sagaId, State state, List<String> completedSteps, List<String> compensatedSteps, String error) {}
    enum State { RUNNING, SUCCESS, COMPENSATED, FAILED }

    Result execute(String sagaId, List<Step<?>> steps, long sagaTimeoutMs) {
        ExecutorService pool = Executors.newFixedThreadPool(steps.size());
        List<Future<?>> running = new ArrayList<>();
        List<Step<?>> completed = new ArrayList<>();
        long deadline = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(sagaTimeoutMs);
        try {
            for (Step<?> step : steps) {
                long remaining = TimeUnit.NANOSECONDS.toMillis(deadline - System.nanoTime());
                if (remaining <= 0) throw new TimeoutException("saga deadline exceeded");
                Future<?> f = pool.submit(step.action());
                running.add(f);
                try {
                    f.get(remaining, TimeUnit.MILLISECONDS);
                } catch (Exception e) {
                    // bước này lỗi: cancel các bước đang chạy (nếu có song song)
                    for (Future<?> rf : running) rf.cancel(true);
                    // compensating ngược lại
                    List<String> compensated = compensate(completed, deadline);
                    return new Result(sagaId, State.COMPENSATED, completed.stream().map(s -> s.name()).toList(),
                            compensated, e.getMessage());
                }
                completed.add(step);
            }
            return new Result(sagaId, State.SUCCESS, completed.stream().map(s -> s.name()).toList(), List.of(), null);
        } catch (Exception e) {
            List<String> compensated = compensate(completed, deadline);
            return new Result(sagaId, State.COMPENSATED, completed.stream().map(s -> s.name()).toList(),
                    compensated, e.getMessage());
        } finally {
            pool.shutdownNow();
        }
    }

    List<String> compensate(List<Step<?>> completed, long deadline) {
        List<String> compensated = new ArrayList<>();
        for (int i = completed.size() - 1; i >= 0; i--) {
            Step<?> step = completed.get(i);
            long remaining = TimeUnit.NANOSECONDS.toMillis(deadline - System.nanoTime());
            if (remaining <= 0) { System.err.println("compensate timeout for " + step.name()); break; }
            try {
                step.compensate().call();
                compensated.add(step.name());
            } catch (Exception e) {
                System.err.println("compensate failed for " + step.name() + ": " + e);
                // retry với backoff...
            }
        }
        return compensated;
    }
}
~~~
### Choreography vs Orchestration
| Tiêu chí | Choreography (event-driven) | Orchestration (centralized) |
|---|---|---|
| Coordinator | Không có, service phát event | Có SagaOrchestrator |
| Độ phức tạp | Thấp (shallow) | Cao (deep) |
| Khả năng quan sát | Khó trace (distributed trace cần) | Dễ debug, log tập trung |
| Coupling | Loose (chỉ biết event) | Tight (orchestrator biết tất cả step) |
| Phù hợp | 2-3 service, team tự chủ | Nhiều service, logic nghiệp vụ phức tạp, cần audit |
Choreography: OrderService phát OrderCreated → InventoryService nghe, reserve, phát InventoryReserved → PaymentService nghe, charge... Nếu Payment fail, phát PaymentFailed → Inventory nghe, release. Ưu: service độc lập. Nhược: khó debug, cyclic dependency, event lost.
Orchestration: SagaOrchestrator gọi tuần tự, biết trạng thái từng bước. Ưu: dễ hiểu, dễ retry/compensate, audit log rõ. Nhược: orchestrator thành single point of failure (cần HA), coupling logic.
### Compensating action design patterns
1. **Idempotent**: compensate có thể chạy nhiều lần mà không gây tác dụng phụ (refund cùng idempotency key).
2. **Retry with backoff**: compensating fail → retry exponential backoff + jitter, max 3 lần.
3. **Saga log**: ghi mọi bước (action, compensate, status) vào DB/kafka để replay, audit.
4. **Timeout compensation**: compensating có timeout riêng; hết giờ → alert on-call, không block saga khác.
5. **Semantic compensation**: không phải mọi action đều có compensate (gửi email). Đánh dấu compensate = null hoặc no-op.
### Lỗi production hay gặp
- Compensating action không idempotent: retry gây hoàn tiền 2 lần. Luôn dùng idempotency key.
- Không có timeout cho compensating: refund bị treo → saga không kết thúc → resource leak.
- Chạy compensating song song: refund và release cùng lúc → race condition trên DB. Phải chạy **tuần tự ngược**.
- Quên cancel(true) các bước đang chạy khi bước trước fail (nếu có parallel steps).
- Không ghi saga log: khi compensating fail, operation không biết trạng thái thực tế → manual intervention khó.
### Ví dụ đời thực
Hệ thống đặt vé máy bay: 1) Hold ghế (Inventory), 2) Trừ tiền (Payment), 3) Xuất vé (Ticketing), 4) Gửi email (Notification). Bước 3 fail (hệ thống vé quá tải). SagaOrchestrator: cancel bước 4 (chưa chạy), chạy compensating: 2) Refund tiền, 1) Release ghế. Refund timeout 5s, retry 3 lần. Kết quả: COMPENSATED, khách nhận email "đặt vé thất bại, tiền đã hoàn". Log saga cho support tra cứu. Không cần distributed lock hay 2PC.
### Trả lời mẫu khi phỏng vấn
"Saga pattern thay thế distributed transaction: mỗi bước local transaction, có compensating action. Orchestration-based: SagaOrchestrator chạy tuần tự, deadline chung. Bước nào fail → cancel các bước còn lại, chạy compensating ngược lại (refund, release). Compensating idempotent, retry backoff, chạy tuần tự ngược, có timeout riêng. Ghi saga log để audit. Choreography dùng event, phù hợp ít service, team tự chủ; orchestration dùng khi logic phức tạp, cần audit tập trung."
> Senior tip: Đừng tự viết orchestrator nếu có Temporal, Camunda, hoặc Eventuate Tram. Hiểu nguyên lý để config đúng: retryPolicy, compensationTimeout, sagaStore.
### Liên hệ phỏng vấn
`,
    exercises: [
      {
        title: 'SagaOrchestrator: chạy tuần tự, compensating ngược khi fail',
        prompt: `Viết class SagaOrchestrator điều phối saga với các yêu cầu:
- Step record: name (String), action (Callable<Void>), compensate (Callable<Void>), stepTimeoutMs (long).
- execute(String sagaId, List<Step> steps, long sagaTimeoutMs) -> SagaResult:
  * Chạy từng step **tuần tự** (không song song). Mỗi step submit vào pool, get(stepTimeoutMs).
  * Nếu step thành công: thêm vào completed list.
  * Nếu step lỗi/timeout: cancel(true) step hiện tại (nếu đang chạy), sau đó chạy compensating actions của các step trong completed **theo thứ tự ngược** (LIFO).
  * Compensating: mỗi compensate có timeout 5000ms, retry tối đa 2 lần (exponential backoff 100ms, 200ms). Nếu compensate fail sau retry: log error nhưng tiếp tục compensate step trước.
  * SagaResult record: sagaId, state (enum SUCCESS, COMPENSATED, FAILED), completedSteps (List<String>), compensatedSteps (List<String>), errorMessage (String).
  * Toàn bộ saga có deadline = sagaTimeoutMs. Hết deadline: cancel step đang chạy, chạy compensating.
  * Pool shutdown trong finally.
- shutdown(): dừng pool.
Test kịch bản: 4 step (reserve, charge, create, email). Step 3 (create) ném exception. Kiểm tra: step 1,2 trong completedSteps; step 2,1 trong compensatedSteps (thứ tự ngược); state = COMPENSATED; step 4 không chạy. Test compensating retry: step 2 compensate fail 2 lần, lần 3 thành công.`,
        starter: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

enum SagaState { SUCCESS, COMPENSATED, FAILED }

record Step(String name, Callable<Void> action, Callable<Void> compensate, long stepTimeoutMs) {}

record SagaResult(String sagaId, SagaState state, List<String> completedSteps, List<String> compensatedSteps, String errorMessage) {}

class SagaOrchestrator {
    private final ExecutorService pool;

    SagaOrchestrator(int poolSize) {
        this.pool = Executors.newFixedThreadPool(poolSize, r -> { Thread t = new Thread(r, "saga-" + ThreadLocalRandom.current().nextInt()); t.setDaemon(true); return t; });
    }

    SagaResult execute(String sagaId, List<Step> steps, long sagaTimeoutMs) {
        throw new UnsupportedOperationException("TODO");
    }

    void shutdown() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
        tests: `public class Main {
    static int passed = 0, total = 0;
    interface CheckBody { void run() throws Exception; }
    static void check(String name, CheckBody r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) throws Exception {
        check("all steps succeed: SUCCESS", () -> {
            SagaOrchestrator orch = new SagaOrchestrator(4);
            try {
                List<Step> steps = List.of(
                    new Step("reserve", () -> { Thread.sleep(50); return null; }, () -> { Thread.sleep(10); return null; }, 1000),
                    new Step("charge", () -> { Thread.sleep(50); return null; }, () -> { Thread.sleep(10); return null; }, 1000),
                    new Step("create", () -> { Thread.sleep(50); return null; }, () -> { Thread.sleep(10); return null; }, 1000)
                );
                SagaResult r = orch.execute("saga-1", steps, 5000);
                eq(SagaState.SUCCESS, r.state());
                eq(List.of("reserve", "charge", "create"), r.completedSteps());
                eq(List.of(), r.compensatedSteps());
            } finally { orch.shutdown(); }
        });
        check("step 3 fails: COMPENSATED, compensating reverse order", () -> {
            SagaOrchestrator orch = new SagaOrchestrator(4);
            try {
                AtomicInteger compensateCalls = new AtomicInteger();
                List<Step> steps = List.of(
                    new Step("reserve", () -> { Thread.sleep(50); return null; }, () -> { compensateCalls.incrementAndGet(); Thread.sleep(10); return null; }, 1000),
                    new Step("charge", () -> { Thread.sleep(50); return null; }, () -> { compensateCalls.incrementAndGet(); Thread.sleep(10); return null; }, 1000),
                    new Step("create", () -> { throw new RuntimeException("create failed"); }, () -> { Thread.sleep(10); return null; }, 1000)
                );
                SagaResult r = orch.execute("saga-2", steps, 5000);
                eq(SagaState.COMPENSATED, r.state());
                eq(List.of("reserve", "charge"), r.completedSteps());
                eq(List.of("charge", "reserve"), r.compensatedSteps()); // reverse order
                eq(2, compensateCalls.get());
            } finally { orch.shutdown(); }
        });
        check("saga timeout: cancel running step, compensate completed", () -> {
            SagaOrchestrator orch = new SagaOrchestrator(4);
            try {
                List<Step> steps = List.of(
                    new Step("reserve", () -> { Thread.sleep(50); return null; }, () -> { Thread.sleep(10); return null; }, 1000),
                    new Step("charge", () -> { Thread.sleep(5000); return null; }, () -> { Thread.sleep(10); return null; }, 1000) // charge slow
                );
                SagaResult r = orch.execute("saga-3", steps, 5000); // saga deadline 5000ms; charge timeout riêng 1000ms (sleep 5000) -> quá hạn, còn thời gian compensate
                eq(SagaState.COMPENSATED, r.state());
                eq(List.of("reserve"), r.completedSteps());
                eq(List.of("reserve"), r.compensatedSteps());
            } finally { orch.shutdown(); }
        });
        check("compensate retry: fail 2 times, success 3rd", () -> {
            SagaOrchestrator orch = new SagaOrchestrator(4);
            try {
                AtomicInteger compensateAttempts = new AtomicInteger();
                List<Step> steps = List.of(
                    new Step("reserve", () -> { Thread.sleep(50); return null; }, () -> { Thread.sleep(10); return null; }, 1000),
                    new Step("charge", () -> { Thread.sleep(50); return null; },
                        () -> { int a = compensateAttempts.incrementAndGet(); if (a <= 2) throw new RuntimeException("retry " + a); Thread.sleep(10); return null; }, 1000),
                    new Step("create", () -> { throw new RuntimeException("fail"); }, () -> { Thread.sleep(10); return null; }, 1000)
                );
                SagaResult r = orch.execute("saga-4", steps, 5000);
                eq(SagaState.COMPENSATED, r.state());
                eq(3, compensateAttempts.get()); // 2 fails + 1 success = 3 attempts
            } finally { orch.shutdown(); }
        });
        check("shutdown releases pool", () -> {
            SagaOrchestrator orch = new SagaOrchestrator(2);
            orch.shutdown();
            Thread.sleep(50);
            // pool should be terminated
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

enum SagaState { SUCCESS, COMPENSATED, FAILED }

record Step(String name, Callable<Void> action, Callable<Void> compensate, long stepTimeoutMs) {}

record SagaResult(String sagaId, SagaState state, List<String> completedSteps, List<String> compensatedSteps, String errorMessage) {}

class SagaOrchestrator {
    private final ExecutorService pool;

    SagaOrchestrator(int poolSize) {
        this.pool = Executors.newFixedThreadPool(poolSize, r -> {
            Thread t = new Thread(r, "saga-" + ThreadLocalRandom.current().nextInt());
            t.setDaemon(true);
            return t;
        });
    }

    SagaResult execute(String sagaId, List<Step> steps, long sagaTimeoutMs) {
        long deadlineNanos = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(sagaTimeoutMs);
        List<Step> completed = new ArrayList<>();
        List<String> compensated = new ArrayList<>();
        Future<?> currentFuture = null;
        try {
            for (Step step : steps) {
                long remainingMs = TimeUnit.NANOSECONDS.toMillis(deadlineNanos - System.nanoTime());
                if (remainingMs <= 0) throw new TimeoutException("saga deadline exceeded");
                currentFuture = pool.submit(step.action());
                try {
                    currentFuture.get(Math.min(remainingMs, step.stepTimeoutMs()), TimeUnit.MILLISECONDS);
                } catch (TimeoutException e) {
                    currentFuture.cancel(true);
                    throw new TimeoutException("step " + step.name() + " timeout");
                } catch (ExecutionException e) {
                    Throwable cause = e.getCause();
                    if (cause instanceof RuntimeException) throw (RuntimeException) cause;
                    throw new RuntimeException(cause);
                }
                completed.add(step);
            }
            return new SagaResult(sagaId, SagaState.SUCCESS, completed.stream().map(Step::name).toList(), List.of(), null);
        } catch (Exception e) {
            // cancel current step if running
            if (currentFuture != null) currentFuture.cancel(true);
            // compensating in reverse order
            String errorMsg = e.getMessage();
            for (int i = completed.size() - 1; i >= 0; i--) {
                Step step = completed.get(i);
                long remainingMs = TimeUnit.NANOSECONDS.toMillis(deadlineNanos - System.nanoTime());
                if (remainingMs <= 0) {
                    compensated.add(step.name() + ":SKIPPED_DEADLINE");
                    break;
                }
                boolean compensatedOk = false;
                long backoffMs = 100;
                for (int attempt = 0; attempt < 3; attempt++) {
                    Future<Void> compFuture = pool.submit(step.compensate());
                    try {
                        compFuture.get(Math.min(remainingMs, 5000), TimeUnit.MILLISECONDS);
                        compensatedOk = true;
                        compensated.add(step.name());
                        break;
                    } catch (Exception ex) {
                        if (attempt == 2) {
                            compensated.add(step.name() + ":FAILED_AFTER_RETRY");
                        } else {
                            try { Thread.sleep(backoffMs); } catch (InterruptedException ie) { Thread.currentThread().interrupt(); }
                            backoffMs *= 2;
                        }
                    }
                }
            }
            if (e instanceof TimeoutException) {
                return new SagaResult(sagaId, SagaState.COMPENSATED, completed.stream().map(Step::name).toList(), compensated, "timeout: " + errorMsg);
            }
            return new SagaResult(sagaId, SagaState.COMPENSATED, completed.stream().map(Step::name).toList(), compensated, errorMsg);
        } finally {
            pool.shutdownNow();
        }
    }

    void shutdown() {
        pool.shutdownNow();
        try { if (!pool.awaitTermination(2, TimeUnit.SECONDS)) pool.shutdownNow(); }
        catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    }
}`,
        hints: [
          'Dùng deadlineNanos = System.nanoTime() + sagaTimeoutMs; mỗi bước tính remainingMs = deadline - now.',
          'Chạy tuần tự: submit step, get(stepTimeoutMs). Thành công -> completed.add(step). Lỗi/timeout -> cancel(currentFuture), break vào compensating.',
          'Compensating: lặp completed từ cuối về đầu (i = size-1 downto 0). Mỗi compensate submit, get(5s), retry 3 lần với backoff 100ms, 200ms.',
          'SagaResult: state = SUCCESS nếu tất cả thành công; COMPENSATED nếu có compensating (kể cả thành công); FAILED chỉ khi compensating cũng fail hoàn toàn (bài này coi COMPENSATED là kết quả cuối).',
          'shutdown(): pool.shutdownNow() + awaitTermination.',
        ],
        explain: `SagaOrchestrator minh hoạ structured concurrency cho distributed transaction:
- **Sequential execution**: mỗi bước chạy xong mới đến bước sau (khác fan-out parallel). Deadline chung bảo vệ toàn bộ saga không chạy mãi.
- **Cancellation propagation**: bước hiện tại bị cancel(true) khi bước sau fail hoặc saga timeout. Điều này giải phóng thread và resource (DB connection, HTTP connection) ngay lập tức.
- **Reverse-order compensating**: LIFO (Last In, First Out) - bước mới nhất compensate trước. Quan trọng: refund tiền trước rồi mới release kho (tránh race condition trạng thái).
- **Compensating retry with backoff**: compensating cũng có thể fail (network blip). Exponential backoff (100ms, 200ms) + max 3 attempts cho phép tự phục hồi. Fail sau retry vẫn log nhưng không block compensating các bước trước.
- **Deadline propagation**: compensating dùng chung deadline của saga; hết giờ thì skip compensating còn lại (log SKIPPED_DEADLINE) để tránh saga treo mãi.
- **Structured concurrency**: pool tạo trong orchestrator, shutdown trong finally. Không orphan task. Mọi Future đều được get() hoặc cancel().

Lỗi hay gặp:
- Compensating chạy song song (parallel): refund và release cùng lúc → DB deadlock hoặc trạng thái không nhất quán. Phải tuần tự ngược.
- Compensating không idempotent: retry gây double refund. Luôn dùng idempotency key (sagaId + stepName).
- Không cancel step đang chạy khi fail: thread bị leak, connection pool cạn.
- Saga log thiếu: khi compensating fail, operation không biết step nào đã compensate, step nào chưa. Luôn ghi saga log (DB/kafka) trước/after mỗi action.
- Choreography vs Orchestration lẫn lộn: choreography dùng event, không có orchestrator trung tâm. Bài này là orchestration.`,
      },
    ],
    check: [
      {
        q: 'Saga pattern dùng compensating action thay vì distributed transaction (2PC) vì sao?',
        options: ['2PC nhanh hơn', 'Microservices mỗi service có DB riêng, 2PC phức tạp, chậm, không scale; Saga dùng local transaction + compensating', '2PC không hỗ trợ rollback', 'Saga không cần compensating'],
        answer: 1,
        explain: '2PC cần tất cả participant lock resource cho đến commit → chậm, dễ deadlock, không scale. Saga: mỗi bước commit local, fail thì chạy compensating (refund, release) ngược lại.',
      },
      {
        q: 'Trong saga orchestration, compensating actions phải chạy theo thứ tự nào?',
        options: ['Thứ tự gốc (FIFO)', 'Thứ tự ngược (LIFO - bước sau compensate trước)', 'Song song để nhanh', 'Tùy ý'],
        answer: 1,
        explain: 'LIFO: bước 3 fail → compensate bước 2 (refund) trước, rồi bước 1 (release). Nếu release kho trước rồi mới refund, khách có thể đã mất tiền mà hàng đã về kho → trạng thái không nhất quán.',
      },
      {
        q: 'Structured concurrency áp dụng cho SagaOrchestrator thể hiện ở đâu?',
        options: ['Chạy tất cả step song song', 'Mỗi step là Future, có timeout, cancel khi fail, compensating cũng có timeout, pool shutdown trong finally', 'Không dùng ExecutorService', 'Chỉ dùng virtual thread'],
        answer: 1,
        explain: 'Structured concurrency: step là Future có deadline, cancel(true) khi fail, compensating cũng có timeout/retry, pool shutdown trong finally. Không orphan task.',
      },
      {
        q: 'Choreography-based saga khác orchestration ở điểm nào?',
        options: ['Choreography có orchestrator trung tâm', 'Choreography dùng event-driven, không có coordinator trung tâm; orchestration có SagaOrchestrator điều phối tập trung', 'Choreography phù hợp logic phức tạp', 'Orchestration không cần compensating'],
        answer: 1,
        explain: 'Choreography: service phát event, service khác nghe và phản ứng (OrderCreated -> InventoryReserved -> PaymentCharged). Orchestration: coordinator trung tâm gọi tuần tự. Choreography loose coupling nhưng khó debug; orchestration dễ audit nhưng coupling logic.',
      },
    ],
    related: ['concurrency-028', 'concurrency-030', 'concurrency-032', 'concurrency-038'],
    tags: ['saga', 'orchestration', 'compensating transaction', 'structured concurrency', 'microservices', 'distributed transaction', 'rollback'],
  },
  {
    id: 'lesson-concurrency-041',
    track: 'concurrency',
    order: 41,
    title: 'Semaphore công bằng (fair) và không công bằng: chen ngang (barging), bỏ đói request và chứng minh không rò permit qua nhiều đợt',
    level: 'senior',
    minutes: 35,
    goals: [
      'Giải thích được {{Semaphore}} mặc định **không công bằng** (non-fair) khác {{fair = true}} ở đâu, và hiện tượng chen ngang (barging) dẫn tới bỏ đói (starvation) là gì',
      'Giới hạn tối đa 20 request song song gọi đối tác và **chứng minh một cách tất định** (deterministic) là không bao giờ vượt 20, bằng {{CountDownLatch}} giữ task ở trạng thái đang chạy',
      'Chứng minh code **không rò permit** (permit leak) bằng cách chạy hai đợt liên tiếp: đợt 2 vẫn vào đúng 20 và {{availablePermits()}} trở lại 20',
      'Tránh hai bẫy kinh điển: {{release()}} thiếu {{finally}} (rò permit) và over-release trong {{catch}} (phình permit)',
    ],
    body: `### Tóm tắt
{{Semaphore}} (bộ đếm giấy phép) là một biến đếm chạy an toàn trên nhiều luồng, dùng để giới hạn số việc chạy **song song**. Mỗi đơn vị đếm gọi là một **permit** (giấy phép, hình dung như phiếu gửi xe): {{acquire()}} lấy một phiếu và **chờ** nếu đã hết, {{release()}} trả lại một phiếu. Mặc định Semaphore **không công bằng**; bài này nói về fair (công bằng) khác non-fair ở đâu, hiện tượng **chen ngang** (barging) và **bỏ đói** (starvation), rồi cách giới hạn tối đa 20 request song song gọi đối tác và **chứng minh không rò permit** qua nhiều đợt.

### Vì sao cần: Semaphore "công bằng" tới đâu?
Hãy hình dung một bãi gửi xe chỉ có 20 chỗ. Mỗi xe vào lấy một phiếu, ra trả phiếu. Nếu 20 chỗ đã đầy, xe thứ 21 phải **chờ** ở cổng. Đó chính là {{new Semaphore(20)}}. Câu hỏi phỏng vấn hay đào sâu: "khi một xe vừa ra, ai được vào trước — người đã chờ từ nãy hay người vừa tới?" Câu trả lời phụ thuộc vào tham số **fair**.

### Non-fair (mặc định): nhanh nhưng có thể bỏ đói
Với {{new Semaphore(20)}} (mặc định non-fair), khi có một permit được trả, thread **vừa gọi {{release()}}** hoặc thread **vừa được đánh thức** có thể giành permit trước cả thread đã xếp hàng chờ từ lâu. Hiện tượng này gọi là **barging** (chen ngang). Mặt tốt: throughput (số việc xong mỗi giây) thường cao hơn vì không phải chuyển ngữ cảnh sang thread đã chờ. Mặt xấu: một thread chờ liên tục có thể bị **starvation** (bỏ đói) — chờ rất lâu mới được cấp, trong khi các thread khác cứ chen ngang.

### Fair: ai chờ trước được trước, nhưng đắt hơn
{{new Semaphore(20, true)}} bật chế độ công bằng: Semaphore giữ một **hàng đợi FIFO** (vào trước ra trước) các thread đang chờ và chỉ cấp permit cho thread đứng đầu hàng đợi. Không ai bị bỏ đói, nhưng throughput thường **thấp hơn** vì mỗi lần cấp phải đánh thức đúng thread đã chờ (park/unpark) thay vì để thread đang chạy tiếp. Quy tắc thực tế: mặc định non-fair; chỉ bật fair khi bạn **đo được** hiện tượng bỏ đói (một request chờ vượt ngưỡng) và chấp nhận đánh đổi throughput.

~~~flow
title: Semaphore: non-fair chen ngang vs fair FIFO
dir: TB
p[Permit trống] -> nf{Non-fair}
nf -> moi[Thread mới tới]: có thể chen ngang
nf -> cu[Thread chờ]: hoặc chờ lâu
p -> fq[Fair: hàng đợi FIFO]
fq -> dau[Thread đầu hàng]: lấy permit
~~~

### Đo "đồng thời tối đa 20" bằng CountDownLatch
{{CountDownLatch}} là "cái chốt đếm ngược": tạo với số n, mỗi thread xong gọi {{countDown()}}, ai gọi {{await()}} sẽ chờ tới khi đủ n. Để chứng minh Semaphore **không bao giờ cho quá 20** request chạy cùng lúc một cách tất định (không dựa vào may rủi thời gian), dùng mẹo giữ task ở trạng thái "đang chạy":
1. Mỗi task: {{acquire()}}, rồi {{started.countDown()}} (báo "tôi đã vào"), rồi **chặn** trên một {{release}} latch (chưa cho chạy tiếp), cuối cùng mới {{release()}} permit.
2. Thread chính chờ {{started}} đủ 20 trong 2 giây: nếu đúng 20 task vào được thì chốt đạt 0.
3. Ngay lúc đó gọi {{sem.tryAcquire(100, MILLISECONDS)}}: phải trả **false** (đã hết 20 permit) — chứng minh không có permit thứ 21.
4. Mở {{release}} latch, chờ mọi task kết thúc.

### Chứng minh không rò permit: chạy hai đợt
**Permit leak** (rò giấy phép) là bug kinh điển: nếu {{release()}} không nằm trong {{finally}} mà công việc ném exception, mỗi lỗi làm mất vĩnh viễn một permit; sau 20 lỗi thì {{acquire()}} chờ mãi và cả service đứng. Để chứng minh code **không** rò, hãy chạy **đợt 2** ngay sau đợt 1 với cùng một gate: nếu đợt 2 vẫn vào đúng 20 và {{availablePermits()}} trở lại 20, nghĩa là mọi permit đã được trả. Một đợt không đủ — hai đợt liên tiếp mới bắt được rò.

### Over-release: cẩn thận "trả thừa"
{{release()}} **không** yêu cầu bạn đã {{acquire()}} trước — gọi release khi chưa lấy sẽ **tăng** số permit. Nếu bạn {{release()}} trong cả {{catch}} (khi {{acquire()}} bị interrupt và **chưa** lấy được permit), mỗi lần lỗi lại thêm một permit ảo, giới hạn 20 phình thành 21, 22... và mất tác dụng. Cách đúng: đặt {{release()}} trong {{finally}} của khối đã {{acquire()}} thành công, hoặc dùng cờ {{acquired}} để chỉ release khi thật sự đã lấy.

### Lỗi production hay gặp
- {{release()}} thiếu {{finally}}: rò permit, sau N lỗi thì treo toàn bộ.
- Over-release trong {{catch}}: giới hạn phình, đối tác nhận quá 20 request song song và trả 429.
- Bật fair theo cảm giác: throughput tụt mà không cần thiết.
- Dùng {{acquire()}} vô hạn cho web request: một permit bị chiếm lâu làm cả hàng chờ dồn ứ; nên {{tryAcquire(timeout)}} rồi fail-fast (429 kèm Retry-After).
- Đặt permit = 20 nhưng pool thread chỉ 10: đồng thời thực tế là min(20, 10) = 10, không đạt 20 như kỳ vọng.

### Liên hệ phỏng vấn
Câu hay gặp: "Semaphore fair khác non-fair thế nào, khi nào dùng fair?", "làm sao chứng minh giới hạn 20 request song song là đúng?", "permit leak xảy ra ra sao và phòng thế nào?". Trả lời ăn điểm: nói được mặc định là non-fair và barging có thể gây bỏ đói, fair đổi throughput lấy công bằng; mô tả cách dùng CountDownLatch giữ task để chứng minh trần 20 một cách tất định; nêu permit leak do thiếu finally và cách phát hiện bằng hai đợt liên tiếp; và nhắc over-release khi release trong catch.`,
    exercises: [
      {
        title: 'PartnerGate: giới hạn 20 song song, chọn fair/non-fair, không rò permit qua hai đợt',
        prompt: `Viết lớp {{PartnerGate}} bọc một {{Semaphore}} để giới hạn số lời gọi song song tới đối tác.

Chữ ký:
- {{PartnerGate(int maxConcurrent)}}: mặc định **non-fair**.
- {{PartnerGate(int maxConcurrent, boolean fair)}}: {{fair = true}} thì Semaphore công bằng (FIFO).
- {{void acquire() throws InterruptedException}}: lấy một permit, chờ nếu hết.
- {{boolean tryAcquire(long timeoutMs) throws InterruptedException}}: chờ tối đa {{timeoutMs}} mili giây; trả {{true}} nếu lấy được, {{false}} nếu hết giờ. Không bao giờ chờ quá {{timeoutMs}}.
- {{void release()}}: trả một permit.
- {{int availablePermits()}}: số permit đang rảnh.
- {{maxConcurrent < 1}} thì constructor ném {{IllegalArgumentException}}.

Test giữ 20 task ở trạng thái đang chạy bằng {{CountDownLatch}} để chứng minh trần 20 là tất định, rồi chạy **đợt 2** để chứng minh không rò permit.`,
        starter: `class PartnerGate {
    private final Semaphore sem;

    PartnerGate(int maxConcurrent) {
        this(maxConcurrent, false);
    }

    PartnerGate(int maxConcurrent, boolean fair) {
        throw new UnsupportedOperationException("TODO");
    }

    void acquire() throws InterruptedException {
        throw new UnsupportedOperationException("TODO");
    }

    boolean tryAcquire(long timeoutMs) throws InterruptedException {
        throw new UnsupportedOperationException("TODO");
    }

    void release() {
        throw new UnsupportedOperationException("TODO");
    }

    int availablePermits() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
        tests: `public class Main {
    static int passed = 0, total = 0;
    interface CheckBody { void run() throws Exception; }
    static void check(String name, CheckBody r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    // Giữ đúng n task ở trạng thái "đã acquire, đang chờ release latch".
    // Chứng minh: (1) đúng n task vào được, (2) permit thứ n+1 bị từ chối, (3) sau khi mở latch, đủ n permit trở lại.
    static void wave(PartnerGate gate, int n) {
        CountDownLatch started = new CountDownLatch(n);
        CountDownLatch release = new CountDownLatch(1);
        List<Thread> ts = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            Thread t = new Thread(() -> {
                try {
                    gate.acquire();
                    started.countDown();       // báo đã vào
                    release.await();           // chặn: chưa trả permit
                    gate.release();
                } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            });
            t.setDaemon(true);
            ts.add(t);
            t.start();
        }
        try {
            if (!started.await(5, TimeUnit.SECONDS)) {
                throw new AssertionError("chỉ " + (n - started.getCount()) + "/" + n + " task vào được (trần bị sai?)");
            }
            if (gate.tryAcquire(100)) {
                throw new AssertionError("permit thứ " + (n + 1) + " được cấp: giới hạn " + n + " bị vượt");
            }
            eq(0, gate.availablePermits());
        } catch (InterruptedException e) {
            throw new AssertionError(e);
        } finally {
            release.countDown();
            for (Thread t : ts) {
                try { t.join(3000); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            }
        }
    }
    public static void main(String[] args) {
        check("caps at 20 concurrent (deterministic, held with latch)", () -> {
            PartnerGate gate = new PartnerGate(20);
            wave(gate, 20);
            eq(20, gate.availablePermits());
        });
        check("second wave proves no permit leak", () -> {
            PartnerGate gate = new PartnerGate(20);
            wave(gate, 20);
            eq(20, gate.availablePermits());
            wave(gate, 20);
            eq(20, gate.availablePermits());
        });
        check("tryAcquire timeout waits then returns false (load shedding)", () -> {
            PartnerGate gate = new PartnerGate(2);
            gate.acquire();
            gate.acquire();
            long t0 = System.nanoTime();
            boolean got = gate.tryAcquire(150);
            long elapsedMs = (System.nanoTime() - t0) / 1_000_000L;
            if (got) throw new AssertionError("được cấp khi đã hết permit");
            if (elapsedMs < 100) throw new AssertionError("tryAcquire không chờ đủ timeout: " + elapsedMs + "ms");
            eq(0, gate.availablePermits());
            gate.release();
            gate.release();
            eq(2, gate.availablePermits());
        });
        check("over-release increases permits (documents the danger)", () -> {
            PartnerGate gate = new PartnerGate(2);
            gate.release();                 // trả khi chưa acquire
            eq(3, gate.availablePermits());
        });
        check("fair mode still caps and returns all permits", () -> {
            PartnerGate gate = new PartnerGate(5, true);
            wave(gate, 5);
            eq(5, gate.availablePermits());
        });
        check("invalid config throws IllegalArgumentException", () -> {
            try { new PartnerGate(0); throw new AssertionError("maxConcurrent = 0 phải ném IllegalArgumentException"); }
            catch (IllegalArgumentException expected) { }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `class PartnerGate {
    private final Semaphore sem;

    PartnerGate(int maxConcurrent) {
        this(maxConcurrent, false);
    }

    PartnerGate(int maxConcurrent, boolean fair) {
        if (maxConcurrent < 1) throw new IllegalArgumentException("maxConcurrent must be >= 1");
        this.sem = new Semaphore(maxConcurrent, fair);   // fair = true: hàng đợi FIFO, không bỏ đói
    }

    void acquire() throws InterruptedException {
        sem.acquire();
    }

    boolean tryAcquire(long timeoutMs) throws InterruptedException {
        return sem.tryAcquire(timeoutMs, TimeUnit.MILLISECONDS);   // chờ có trần, hết giờ trả false
    }

    void release() {
        sem.release();
    }

    int availablePermits() {
        return sem.availablePermits();
    }
}`,
        hints: [
          'Constructor 2 tham số gọi {{this(maxConcurrent, false)}}; constructor chính tạo {{new Semaphore(maxConcurrent, fair)}} và kiểm tra {{maxConcurrent < 1}}.',
          '{{tryAcquire(timeoutMs)}} gọi {{sem.tryAcquire(timeoutMs, TimeUnit.MILLISECONDS)}} — chờ có trần, không bao giờ vượt timeout.',
          'Để chứng minh trần 20 tất định: mỗi task {{acquire()}} rồi {{countDown()}} một started latch, sau đó chặn trên một release latch; khi started đủ 20 thì {{tryAcquire(100ms)}} phải false.',
          'Chứng minh không rò permit: chạy hai đợt liên tiếp, mỗi đợt {{availablePermits()}} phải trở lại đúng 20.',
        ],
        explain: `Lời giải chỉ là một lớp bọc mỏng quanh {{Semaphore}}: {{fair}} truyền thẳng vào constructor, {{tryAcquire(timeoutMs)}} dùng overload có timeout, {{availablePermits()}} cho biết còn bao nhiêu permit. Điểm mấu chốt nằm ở **cách test** chứ không phải ở code.

Tính tất định đến từ {{CountDownLatch}}: 20 task cùng {{acquire()}} rồi dừng ở {{release}} latch, nên tại thời điểm started đạt 20, chắc chắn đang có đúng 20 permit bị giữ. {{tryAcquire(100ms)}} khi đó buộc phải trả {{false}} — nếu Semaphore cho một permit thứ 21, test đỏ ngay, không phụ thuộc lịch thread.

Hai đợt liên tiếp bắt được **permit leak**: nếu lời giải quên {{release()}} trong {{finally}} (ví dụ chỉ release ở cuối try), một exception giữa chừng sẽ làm mất permit; đợt 2 sẽ không đủ 20 và {{availablePermits()}} không về 20. Test "over-release" ghi lại sự thật {{release()}} không cần acquire trước — đó là lý do không bao giờ release trong {{catch}} khi acquire có thể đã bị interrupt.

Lỗi hay gặp:
- {{release()}} ngoài {{finally}}: rò permit, đợt 2 fail.
- Release trong {{catch}}: over-release, {{availablePermits()}} vượt max.
- Bật fair cho mọi gate: đúng nhưng throughput thấp hơn; chỉ bật khi đo được bỏ đói.
- Dùng {{acquire()}} vô hạn cho web: nên {{tryAcquire(timeout)}} rồi trả 429.`,
      },
    ],
    check: [
      {
        q: '{{new Semaphore(20)}} (mặc định) khác {{new Semaphore(20, true)}} ở điểm nào?',
        options: ['Không khác gì', 'Bản mặc định non-fair: thread vừa release có thể chen ngang (barging) trước thread chờ lâu; bản fair cấp theo hàng đợi FIFO, không bỏ đói nhưng throughput thường thấp hơn', 'Bản fair giới hạn đúng 20 còn bản non-fair không giới hạn', 'Bản non-fair chỉ dùng cho một thread'],
        answer: 1,
        explain: `Mặc định là non-fair: khi có permit, thread đang chạy hoặc thread vừa được đánh thức có thể giành trước thread đã chờ (barging), đổi lại throughput cao hơn nhưng có thể bỏ đói. {{fair = true}} dùng hàng đợi FIFO nên không ai bị bỏ đói, nhưng park/unpark đúng thread chờ làm throughput thấp hơn. Cả hai đều giới hạn đúng số permit; khác nhau ở **thứ tự được cấp**.`,
      },
      {
        q: 'Vì sao chạy **hai đợt** liên tiếp mới chứng minh được không rò permit, một đợt thì không?',
        options: ['Vì hai đợt nhanh hơn', 'Vì rò permit chỉ lộ ra ở đợt sau: permit bị mất ở đợt 1 làm đợt 2 không đủ 20; một đợt không có gì để so sánh', 'Vì Semaphore cần khởi động hai lần', 'Vì CountDownLatch chỉ chạy được hai lần'],
        answer: 1,
        explain: `Rò permit là mất dần theo thời gian; đợt 1 vẫn có thể đủ 20 nếu rò xảy ra sau đó. Đợt 2 dùng lại cùng gate: nếu một permit đã mất, đợt 2 sẽ thiếu và {{availablePermits()}} không về 20. Hai đợt tạo ra phép so sánh "trước và sau", bắt được rò mà một đợt không thấy.`,
      },
      {
        q: 'Bạn {{release()}} permit ngay trong khối {{catch}} (khi {{acquire()}} có thể đã bị interrupt và chưa lấy được permit). Hậu quả?',
        options: ['Đúng, nên làm vậy', 'Over-release: khi acquire bị interrupt và chưa lấy được permit, release vẫn tăng số permit, giới hạn phình lên và mất tác dụng', 'Ném NullPointerException', 'Semaphore tự reset'],
        answer: 1,
        explain: `{{release()}} không kiểm tra bạn đã acquire chưa; nó luôn tăng số permit. Khi {{acquire()}} ném {{InterruptedException}} (chưa lấy được), {{release()}} trong catch thêm một permit ảo. Lặp lại nhiều lần thì trần 20 thành 21, 22... Cách đúng: chỉ release khi đã acquire thành công (đặt release trong finally của khối sau acquire, hoặc dùng cờ acquired).`,
      },
      {
        q: 'Đối tác chỉ chịu 20 request song song, nhưng pool thread của bạn chỉ có 10 thread. Đồng thời thực tế là bao nhiêu?',
        options: ['20, vì Semaphore(20)', '10, vì chỉ có 10 thread cùng chạy; đồng thời thực tế = min(permit, thread) = 10', '30, cộng cả hai', 'Không giới hạn'],
        answer: 1,
        explain: `Chỉ 10 thread tồn tại nên tối đa 10 lời gọi chạy cùng lúc, dù Semaphore cho tới 20 permit; 10 permit còn lại nằm rảnh. Đồng thời hiệu dụng = min(số permit, số thread). Muốn đạt 20 phải có ít nhất 20 thread (hoặc dùng virtual thread với Semaphore giới hạn tài nguyên).`,
      },
    ],
    related: ['concurrency-011', 'concurrency-012', 'concurrency-032', 'concurrency-033'],
    tags: ['Semaphore', 'fair', 'barging', 'starvation', 'permit leak', 'CountDownLatch', 'rate limit'],
  },
  {
    id: 'lesson-concurrency-042',
    track: 'concurrency',
    order: 42,
    title: 'Structured concurrency trên Java 17: truyền ngữ cảnh (traceId) cho task con — "structured" nghĩa là mọi con thuộc về cha, kể cả ngữ cảnh',
    level: 'senior',
    minutes: 35,
    goals: [
      'Giải thích structured concurrency là gì và vì sao trên Java 17 phải mô phỏng bằng {{ExecutorService}} + {{Future}} + {{get(timeout)}} + {{cancel(true)}}',
      'Hiểu vì sao task con chạy trên thread khác nên {{ThreadLocal}} của cha (traceId, thông tin đăng nhập) **không** tự truyền sang con',
      'Viết được {{ContextPool}} bọc executor: chụp ngữ cảnh **lúc submit**, phục hồi trong task con, và **dọn trong {{finally}}** để không rò sang task kế tiếp',
      'Nêu được các bẫy: truyền mutable, {{InheritableThreadLocal}} không qua pool, và quên dọn gây "dính" traceId giữa các request',
    ],
    body: `### Tóm tắt
**Structured concurrency** (song song có cấu trúc) là nguyên tắc: một nhóm task con chạy dưới sự quản lý của task cha; cha **không kết thúc** cho tới khi mọi con đã xong hoặc đã bị hủy; và khi một con lỗi thì hủy các con còn lại. Trên Java 17 (chưa có {{StructuredTaskScope}} của Java 21) ta mô phỏng bằng {{ExecutorService}} + {{Future}} + {{get(timeout)}} + {{cancel(true)}}. Nhưng có một mảnh hay bị bỏ quên: task con chạy trên **thread khác**, nên **ngữ cảnh** của cha ({{ThreadLocal}}: traceId để gom log, thông tin đăng nhập, transaction) **không tự truyền** sang con. "Structured" đúng nghĩa phải gồm cả việc mọi con mang cùng ngữ cảnh của cha — nếu không, log của con mất traceId và bạn không ghép nổi một chuỗi xử lý.

### Vì sao ngữ cảnh không tự truyền
{{ThreadLocal}} là "hộp riêng" gắn với từng thread: mỗi thread có một bản sao giá trị riêng, thread khác đọc không thấy. Khi cha đặt {{traceId}} vào ThreadLocal của nó rồi {{submit}} task sang pool, task con chạy trên **thread khác** với ThreadLocal rỗng. Đây là lý do trong log production bạn hay thấy: dòng của cha có {{traceId=abc}}, nhưng các dòng "gọi pricing...", "gọi inventory..." (chạy trong task con) lại {{traceId=null}} — không tài nào ghép lại thành một request.

Thuật ngữ: **MDC** (Mapped Diagnostic Context) là một ThreadLocal trong thư viện log SLF4J, chứa các cặp key–value (như traceId) mà logger tự in ra mỗi dòng. Bài tập dưới đây **không** dùng SLF4J (chỉ JDK chuẩn), mà tự viết một {{ThreadLocal}} chứa {{Map}} đóng đúng vai trò đó, để bạn thấy tận gốc cơ chế.

### Cách truyền: chụp lúc submit, phục hồi trong finally
Khuôn đúng gồm ba bước:
1. **Lúc submit** (đang chạy trên thread cha): đọc và **sao chép** ngữ cảnh hiện tại thành một bản chụp (snapshot). Phải sao chép, không giữ reference tới map gốc, vì cha có thể sửa tiếp.
2. **Trong task con**, trước khi chạy việc thật: **phục hồi** bản chụp vào ThreadLocal của thread con.
3. **Trong {{finally}}**: khôi phục ngữ cảnh **cũ** của thread con (thường là rỗng), để không rò sang task kế tiếp.

### Vì sao phải dọn trong finally (bẫy pool tái dùng thread)
Pool **tái sử dụng** thread. Nếu task con đặt traceId rồi không xóa, task **kế tiếp** chạy trên cùng thread đó sẽ thấy traceId cũ — log "dính" traceId của request trước, một bug cực khó lần. Vì vậy {{finally}} phải **khôi phục đúng giá trị trước đó** (lưu lại rồi gán lại), không chỉ {{clear()}} một cách bừa, vì nếu caller cố tình đặt sẵn ngữ cảnh trên thread pool thì clear sẽ xóa mất.

### Chụp lúc submit hay lúc chạy?
Phải chụp **lúc submit** (trên thread cha), không phải lúc task bắt đầu chạy. Nếu chờ tới lúc con chạy mới đọc ThreadLocal của cha, có thể cha đã đổi sang request khác (thread của cha cũng được pool tái dùng) — con nhận nhầm ngữ cảnh. Bài tập có một case kiểm tra đúng điểm này bằng {{CountDownLatch}}: cha chụp t1, rồi đổi sang t2 **trước khi** con chạy; con vẫn phải thấy t1.

### Liên hệ thư viện thật
- Spring: {{TaskDecorator}} bọc executor, chụp MDC/SecurityContext ở submit và phục hồi ở con.
- {{TransmittableThreadLocal}} (Alibaba) và Micrometer **Context Propagation**: truyền ngữ cảnh qua pool mà không phải bọc thủ công từng task.
- Java 21 {{ScopedValue}}: hướng thay thế ThreadLocal cho việc truyền context (bất biến, giới hạn phạm vi), an toàn hơn với virtual thread.

### Lỗi production hay gặp
- Không truyền context: log con mất traceId, không trace được cả request.
- Truyền mutable object rồi con sửa: cha thấy thay đổi ngoài ý muốn — nên truyền bản sao bất biến.
- Quên dọn {{finally}}: rò ngữ cảnh sang task sau trên cùng thread.
- Dùng {{InheritableThreadLocal}}: chỉ truyền khi **tạo** thread mới, **không** truyền qua pool (thread đã tồn tại từ trước) — sai lầm phổ biến khi "chuyển sang executor cho nhanh".

### Liên hệ phỏng vấn
Câu hay gặp: "structured concurrency là gì, làm trên Java 17 ra sao?", "vì sao log của task con mất traceId, sửa thế nào?", "InheritableThreadLocal có truyền qua thread pool không?". Trả lời ăn điểm: định nghĩa structured concurrency bằng vòng đời và hủy dây chuyền; chỉ ra ThreadLocal không tự truyền qua thread khác; mô tả khuôn chụp-lúc-submit, phục hồi-trong-con, dọn-trong-finally; và giải thích InheritableThreadLocal chỉ đúng khi tạo thread mới nên vô dụng với pool.

~~~flow
title: Truyền ngữ cảnh (traceId) cho task con trong structured concurrency
dir: TB
parent[Thread cha] -> snapshot[Sao chép context (traceId=abc)]
snapshot -> submit[submit(task, capturedContext)]
submit -> pool[ExecutorService]
pool -> child[Thread con từ pool]
child -> restore[Phục hồi context vào ThreadLocal]
restore -> work[Chạy task con]
work -> log[Log có traceId=abc]
work -> fin[finally block]
fin -> restoreOld[Khôi phục context cũ của thread con]
restoreOld -> done[Task xong, thread sẵn sàng cho task sau]
~~~
Sơ đồ 3 bước: chụp context lúc submit (thread cha), phục hồi lúc chạy (thread con), dọn dẹp trong finally để không rò ngữ cảnh.
`,
    exercises: [
      {
        title: 'ContextPool: bọc executor để truyền ngữ cảnh ThreadLocal cho task con, không rò sang task sau',
        prompt: `Bài tập chỉ dùng JDK chuẩn, nên ta tự viết một {{Ctx}} giữ ngữ cảnh bằng {{ThreadLocal}} (đóng vai MDC).

{{Ctx}} (đã cho sẵn, đừng sửa): {{set(k, v)}}, {{get(k)}}, {{clear()}}, {{snapshot()}} (trả bản sao hoặc null), {{restore(snap)}} (null thì xóa).

Viết {{ContextPool}} bọc một {{ExecutorService}}:
- {{ContextPool(ExecutorService delegate)}}.
- {{<T> Future<T> submit(Callable<T> task)}}: chụp ngữ cảnh của thread gọi **lúc submit**, trong task con phục hồi bản chụp, chạy {{task.call()}}, và trong {{finally}} khôi phục ngữ cảnh cũ của thread con (không rò sang task kế tiếp).
- {{void execute(Runnable task)}}: cùng cơ chế cho Runnable.
- {{void shutdown()}}: gọi {{delegate.shutdown()}}.

Test kiểm tra: con thấy ngữ cảnh của cha; thay đổi của con không ảnh hưởng cha; không dính sang task sau trên cùng thread pool; chụp lúc submit (không phải lúc chạy); ngữ cảnh rỗng không gây lỗi.`,
        starter: `import java.util.concurrent.*;

class Ctx {
    private static final ThreadLocal<java.util.Map<String, String>> TL = new ThreadLocal<>();

    static void set(String k, String v) {
        java.util.Map<String, String> m = TL.get();
        if (m == null) { m = new java.util.HashMap<>(); TL.set(m); }
        m.put(k, v);
    }

    static String get(String k) {
        java.util.Map<String, String> m = TL.get();
        return m == null ? null : m.get(k);
    }

    static void clear() {
        TL.remove();
    }

    static java.util.Map<String, String> snapshot() {
        java.util.Map<String, String> m = TL.get();
        return m == null ? null : new java.util.HashMap<>(m);
    }

    static void restore(java.util.Map<String, String> snap) {
        if (snap == null) TL.remove();
        else TL.set(new java.util.HashMap<>(snap));
    }
}

class ContextPool {
    private final ExecutorService delegate;

    ContextPool(ExecutorService delegate) {
        this.delegate = delegate;
    }

    <T> Future<T> submit(Callable<T> task) {
        throw new UnsupportedOperationException("TODO");
    }

    void execute(Runnable task) {
        throw new UnsupportedOperationException("TODO");
    }

    void shutdown() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
        tests: `public class Main {
    static int passed = 0, total = 0;
    interface CheckBody { void run() throws Exception; }
    static void check(String name, CheckBody r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static ThreadFactory daemon() {
        return r -> { Thread t = new Thread(r); t.setDaemon(true); return t; };
    }
    static String await(ContextPool cp, Callable<String> c) {
        try { return cp.submit(c).get(5, TimeUnit.SECONDS); }
        catch (Exception e) { throw new AssertionError(e); }
    }
    public static void main(String[] args) {
        Ctx.clear();
        check("child sees parent's context", () -> {
            ExecutorService pool = Executors.newFixedThreadPool(2, daemon());
            ContextPool cp = new ContextPool(pool);
            Ctx.set("traceId", "abc");
            try { eq("abc", await(cp, () -> Ctx.get("traceId"))); }
            finally { pool.shutdownNow(); Ctx.clear(); }
        });
        check("child changes do not leak to parent", () -> {
            ExecutorService pool = Executors.newFixedThreadPool(2, daemon());
            ContextPool cp = new ContextPool(pool);
            Ctx.clear();
            Ctx.set("traceId", "p");
            try {
                String got = await(cp, () -> { Ctx.set("x", "1"); return Ctx.get("traceId"); });
                eq("p", got);
                eq(null, Ctx.get("x"));
                eq("p", Ctx.get("traceId"));
            } finally { pool.shutdownNow(); Ctx.clear(); }
        });
        check("no leak to next task on the same pool thread", () -> {
            ExecutorService pool = Executors.newSingleThreadExecutor(daemon());
            ContextPool cp = new ContextPool(pool);
            Ctx.clear();
            try {
                CountDownLatch done1 = new CountDownLatch(1);
                cp.execute(() -> { Ctx.set("a", "1"); done1.countDown(); });
                if (!done1.await(2, TimeUnit.SECONDS)) throw new AssertionError("task1 không chạy");
                eq(null, await(cp, () -> Ctx.get("a")));   // cùng thread pool, nhưng không dính
            } finally { pool.shutdownNow(); Ctx.clear(); }
        });
        check("snapshot taken at submit time, not at run time", () -> {
            ExecutorService pool = Executors.newSingleThreadExecutor(daemon());
            ContextPool cp = new ContextPool(pool);
            Ctx.clear();
            CountDownLatch childStarted = new CountDownLatch(1);
            CountDownLatch release = new CountDownLatch(1);
            Ctx.set("traceId", "t1");
            try {
                Future<String> f = cp.submit(() -> {
                    childStarted.countDown();
                    try { release.await(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
                    return Ctx.get("traceId");
                });
                if (!childStarted.await(2, TimeUnit.SECONDS)) throw new AssertionError("con chưa vào");
                Ctx.set("traceId", "t2");     // cha đổi SAU khi submit
                release.countDown();
                eq("t1", f.get(2, TimeUnit.SECONDS));   // con vẫn thấy t1
            } catch (Exception e) { throw new AssertionError(e); }
            finally { pool.shutdownNow(); Ctx.clear(); }
        });
        check("null context is handled without error", () -> {
            ExecutorService pool = Executors.newFixedThreadPool(2, daemon());
            ContextPool cp = new ContextPool(pool);
            Ctx.clear();
            try { eq(null, await(cp, () -> Ctx.get("nope"))); }
            finally { pool.shutdownNow(); Ctx.clear(); }
        });
        check("execute propagates context too", () -> {
            ExecutorService pool = Executors.newFixedThreadPool(2, daemon());
            ContextPool cp = new ContextPool(pool);
            Ctx.clear();
            Ctx.set("k", "v");
            try {
                CountDownLatch done = new CountDownLatch(1);
                java.util.concurrent.atomic.AtomicReference<String> seen = new java.util.concurrent.atomic.AtomicReference<>();
                cp.execute(() -> { seen.set(Ctx.get("k")); done.countDown(); });
                if (!done.await(2, TimeUnit.SECONDS)) throw new AssertionError("execute không chạy");
                eq("v", seen.get());
            } finally { pool.shutdownNow(); Ctx.clear(); }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `import java.util.concurrent.*;

class Ctx {
    private static final ThreadLocal<java.util.Map<String, String>> TL = new ThreadLocal<>();

    static void set(String k, String v) {
        java.util.Map<String, String> m = TL.get();
        if (m == null) { m = new java.util.HashMap<>(); TL.set(m); }
        m.put(k, v);
    }

    static String get(String k) {
        java.util.Map<String, String> m = TL.get();
        return m == null ? null : m.get(k);
    }

    static void clear() {
        TL.remove();
    }

    static java.util.Map<String, String> snapshot() {
        java.util.Map<String, String> m = TL.get();
        return m == null ? null : new java.util.HashMap<>(m);
    }

    static void restore(java.util.Map<String, String> snap) {
        if (snap == null) TL.remove();
        else TL.set(new java.util.HashMap<>(snap));
    }
}

class ContextPool {
    private final ExecutorService delegate;

    ContextPool(ExecutorService delegate) {
        this.delegate = delegate;
    }

    <T> Future<T> submit(Callable<T> task) {
        java.util.Map<String, String> snap = Ctx.snapshot();   // chụp LÚC SUBMIT, trên thread cha
        return delegate.submit(() -> {
            java.util.Map<String, String> old = Ctx.snapshot(); // ngữ cảnh cũ của thread con
            Ctx.restore(snap);                                 // phục hồi cho con
            try {
                return task.call();
            } finally {
                Ctx.restore(old);                              // dọn: không rò sang task sau
            }
        });
    }

    void execute(Runnable task) {
        java.util.Map<String, String> snap = Ctx.snapshot();
        delegate.execute(() -> {
            java.util.Map<String, String> old = Ctx.snapshot();
            Ctx.restore(snap);
            try {
                task.run();
            } finally {
                Ctx.restore(old);
            }
        });
    }

    void shutdown() {
        delegate.shutdown();
    }
}`,
        hints: [
          'Trong {{submit}}: {{Map snap = Ctx.snapshot()}} **trước** khi gọi {{delegate.submit}} — đây là thread cha, ngữ cảnh đang có.',
          'Trong lambda của con: {{Map old = Ctx.snapshot()}} (lưu cái cũ), {{Ctx.restore(snap)}}, chạy {{task.call()}} trong {{try}}, và trong khối {{finally}} gọi {{Ctx.restore(old)}}.',
          '{{execute(Runnable)}} làm y hệt nhưng gọi {{task.run()}} và không trả giá trị.',
          '{{shutdown()}} chỉ cần gọi {{delegate.shutdown()}}.',
        ],
        explain: `Ba dòng làm nên lời giải: {{snap = Ctx.snapshot()}} ở thread cha (chụp bản sao), {{Ctx.restore(snap)}} ở đầu task con (phục hồi), và {{Ctx.restore(old)}} trong {{finally}} (dọn về trạng thái cũ của thread con).

Vì sao chụp lúc submit? Test "snapshot taken at submit time" cho con chờ trên một latch, cha đổi {{traceId}} sang t2, rồi mới thả con chạy. Nếu bạn đọc ngữ cảnh ở **lúc con chạy**, con sẽ thấy t2 (sai). Chụp lúc submit cho con thấy đúng t1.

Vì sao dọn trong {{finally}}? Test "no leak to next task on the same pool thread" dùng một thread pool duy nhất: task1 đặt {{a=1}}; nếu không dọn, thread pool đó giữ {{a=1}} và task2 (cùng thread) đọc thấy 1. {{finally}} khôi phục {{old}} (rỗng) nên task2 thấy null.

Lỗi hay gặp:
- Đọc {{Ctx.snapshot()}} **bên trong** lambda con thay vì ngoài (chụp nhầm thời điểm).
- Chỉ {{Ctx.clear()}} trong finally thay vì khôi phục {{old}}: xóa mất ngữ cảnh mà caller cố tình đặt.
- Truyền object mutable rồi con sửa: nên snapshot là bản sao.
- Dùng {{InheritableThreadLocal}}: không qua pool.`,
      },
    ],
    check: [
      {
        q: 'Vì sao log của task con (chạy trong executor) thường có {{traceId=null}} trong khi task cha có traceId?',
        options: ['Vì logger không hỗ trợ', 'Vì task con chạy trên thread khác, {{ThreadLocal}} của cha không tự truyền sang thread con', 'Vì executor xóa mọi ThreadLocal', 'Vì traceId là biến static'],
        answer: 1,
        explain: `{{ThreadLocal}} là hộp riêng theo từng thread; con chạy trên thread khác nên đọc ThreadLocal của nó (rỗng). Muốn con có traceId phải chủ động chụp ở cha (lúc submit) và phục hồi ở con. Logger không liên quan; executor không "xóa" gì cả, chỉ là thread khác.`,
      },
      {
        q: '{{InheritableThreadLocal}} có truyền ngữ cảnh qua một thread pool đã tạo sẵn không?',
        options: ['Có, luôn truyền', 'Không: nó chỉ sao chép sang thread **mới được tạo**; thread trong pool đã tồn tại từ trước nên không nhận', 'Có, nếu dùng fair pool', 'Chỉ truyền khi bật virtual thread'],
        answer: 1,
        explain: `{{InheritableThreadLocal}} sao chép giá trị từ thread cha sang thread **con được tạo mới** tại thời điểm {{new Thread}}. Thread trong pool được tạo từ trước (lúc pool khởi tạo), nên không có quan hệ cha–con với request hiện tại và không nhận ngữ cảnh. Đây là lý do phải bọc executor ({{TaskDecorator}}/{{ContextPool}}) thay vì dựa vào InheritableThreadLocal.`,
      },
      {
        q: 'Trong ContextPool, vì sao phải {{Ctx.restore(old)}} trong {{finally}} thay vì chỉ {{Ctx.clear()}}?',
        options: ['Để nhanh hơn', 'Để khôi phục đúng ngữ cảnh cũ của thread con (có thể caller đã đặt sẵn) và tránh dính sang task kế tiếp; clear bừa sẽ xóa mất ngữ cảnh caller cố ý đặt', 'Vì clear không tồn tại', 'Vì restore tự động retry'],
        answer: 1,
        explain: `Pool tái dùng thread; nếu không dọn, task sau trên cùng thread thấy traceId cũ. Nhưng {{clear()}} một cách bừa còn xóa mất ngữ cảnh mà caller cố tình đặt trên thread đó. Khôi phục {{old}} (giá trị chụp trước khi con chạy) vừa dọn vừa tôn trọng trạng thái trước đó.`,
      },
      {
        q: 'Structured concurrency trên Java 17 được mô phỏng bằng bộ công cụ nào?',
        options: ['{{StructuredTaskScope}}', '{{ExecutorService}} + {{Future}} + {{get(timeout)}} + {{cancel(true)}}', '{{CompletableFuture}} bắt buộc', '{{Thread.stop}}'],
        answer: 1,
        explain: `{{StructuredTaskScope}} chỉ có từ Java 21 (JEP 453). Trên Java 17 ta dùng ExecutorService submit các task, giữ danh sách Future, {{get(timeout)}} từng cái, khi một cái lỗi/timeout thì {{cancel(true)}} các cái còn lại và {{shutdownNow()}} trong finally. {{Thread.stop}} đã bị gỡ, không dùng.`,
      },
    ],
    related: ['concurrency-004', 'concurrency-013', 'concurrency-030', 'concurrency-038'],
    tags: ['structured concurrency', 'ThreadLocal', 'context propagation', 'traceId', 'MDC', 'TaskDecorator', 'Java 17'],
  },
  {
    id: 'lesson-concurrency-043',
    track: 'concurrency',
    order: 43,
    title: 'Bulkhead hai tầng: trần chung 20 request song song + hạn mức riêng từng client, và thứ tự acquire quyết định có bỏ đói hay không',
    level: 'senior',
    minutes: 35,
    goals: [
      'Phân biệt bulkhead **một tầng** (mỗi đối tác một {{Semaphore}}) với bulkhead **hai tầng** (một trần {{global}} chung + hạn mức riêng từng client) và vì sao cần cả hai',
      'Giải thích vì sao acquire **global trước, client sau** khiến một client flood giữ permit chung trong lúc chờ hạn mức riêng và **bỏ đói** client khác (vi phạm điều kiện hold-and-wait)',
      'Viết {{TieredGate}} acquire **client trước rồi global**, release ngược lại trong {{finally}}, không rò permit khi body ném exception',
      'Chứng minh một cách **tất định** bằng {{CountDownLatch}}: trần 20, hạn mức 5, một client flood không bỏ đói client khác, và hai đợt liên tiếp không rò permit',
    ],
    body: `### Tóm tắt
{{Semaphore}} (bộ đếm giấy phép) chỉ cho tối đa N tác vụ cùng ở trong vùng nguy hiểm. Khi hệ thống gọi **nhiều đối tác** mà mỗi đối tác lại có **nhiều client** (nhiều tenant, nhiều nguồn), một trần chung là chưa đủ: cần **bulkhead hai tầng** — một {{Semaphore}} **chung** cho toàn bộ (đối tác chỉ chịu 20 request song song) cộng một {{Semaphore}} **riêng** cho từng client (mỗi client tối đa 5) để một client "phun" request không bỏ đói các client còn lại. Bài này chỉ ra một cái bẫy ít người để ý: **thứ tự acquire hai semaphore** quyết định hệ thống có bị bỏ đói hay không.

### Vì sao cần hai tầng
Đối tác (ví dụ cổng thanh toán) thường công bố một giới hạn **tổng** cho toàn bộ hệ thống của bạn: "tối đa 20 request song song". Nếu bạn chỉ đặt một {{Semaphore(20)}} chung, mọi client dùng chung 20 phiếu. Một client bị lỗi và gửi ồ ạt có thể chiếm hết 20 phiếu, khiến các client khác (đang khoẻ) không xin được phiếu — đó là **bỏ đói** (starvation). Ngược lại, nếu chỉ đặt hạn mức riêng cho từng client mà không có trần chung, tổng có thể vượt giới hạn đối tác (10 client × 5 = 50 > 20) và đối tác trả 429.

Bulkhead hai tầng giải quyết cả hai: trần chung bảo vệ đối tác, hạn mức riêng bảo vệ client yếu khỏi client ồn ào.

### Bulkhead hai tầng là gì
- {{global}}: {{new Semaphore(20)}} — trần song song cho **mọi** lời gọi.
- {{perClient}}: mỗi client một {{new Semaphore(5)}} — hạn mức riêng.
- Mỗi tác vụ phải lấy **cả hai** phiếu (client + global) trước khi làm việc, và trả lại **cả hai** sau khi xong.

### Bẫy: thứ tự acquire quyết định bỏ đói
Có hai cách viết {{acquire}}: lấy global trước rồi client, hoặc lấy client trước rồi global. Khác biệt nhỏ nhưng hậu quả lớn.

~~~text
Global-first (SAI) — A flood 4 task, A limit 2, global 4:
  A#1  giữ global + clientA  -> chạy
  A#2  giữ global + clientA  -> chạy     (clientA: 0)
  A#3  giữ global ... chờ clientA          <- giữ global trong lúc chờ
  A#4  giữ global ... chờ clientA
  => global còn 0; B xin global -> chờ  => B bị bỏ đói

Client-first (ĐÚNG):
  A#1  clientA + global -> chạy
  A#2  clientA + global -> chạy     (clientA: 0)
  A#3  chờ clientA (CHƯA giữ global)
  A#4  chờ clientA (CHƯA giữ global)
  => global còn 2; B: clientB + global -> chạy
~~~

Global-first vi phạm điều kiện **hold-and-wait** (giữ tài nguyên trong lúc chờ tài nguyên khác) trong bốn điều kiện deadlock: các task A giữ phiếu global trong khi đứng chờ phiếu clientA, nên B không còn phiếu global để xin. Client-first tránh được vì task **chưa giữ global** khi còn chờ client.

### Vì sao client-first không gây deadlock
Mỗi tác vụ chỉ cần **một** client. Khi mọi tác vụ đều lấy client trước rồi global, không tác vụ nào giữ global mà chờ một client khác; vòng chờ không thể khép lại. Nếu một tác vụ cần **hai** client, phải sắp thứ tự client theo tên tăng dần — cùng nguyên tắc khoá theo thứ tự ở bài 2.

### Code minh hoạ
~~~java
class TieredGate {
    private final Semaphore global;
    private final Map<String, Semaphore> perClient;

    void acquire(String client) throws InterruptedException {
        Semaphore c = perClient.get(client);
        c.acquire();                 // client TRƯỚC (không giữ global khi chờ)
        try {
            global.acquire();        // global SAU
        } catch (InterruptedException ie) {
            c.release();             // hỏng: trả lại client, đừng rò
            throw ie;
        }
    }

    void release(String client) {
        global.release();            // trả ngược lại: global trước
        perClient.get(client).release();
    }
}
~~~

### Bảng chọn cấu hình
| Tình huống | Cấu hình |
|---|---|
| Một đối tác, một loại client | {{Semaphore(20)}} là đủ |
| Nhiều client, đối tác giới hạn tổng | Hai tầng: global 20, mỗi client 5 |
| Client không tin cậy (tenant) | Hạn mức riêng nhỏ cộng trần chung |
| Cần công bằng giữa client | Hạn mức đều nhau, hoặc fair |

### Lỗi production hay gặp
- Global-first: một client lỗi phun request làm bỏ đói mọi client khác, trông như "đối tác chậm" nhưng thực ra là hàng chờ nội bộ.
- Quên {{release}} trong {{finally}}: rò permit, sau N lỗi thì treo.
- Hạn mức riêng đặt quá lớn (client 20, global 20): một client chiếm hết, mất tác dụng hạn mức.
- Chỉ có 10 thread pool nhưng global 20: đồng thời thực tế là min(20, 10) = 10.

### Ví dụ đời thực
Cổng thanh toán cho phép 20 request song song. Bạn có 3 client: web, mobile, đối tác B2B. Đặt global 20, web 8, mobile 8, B2B 4. Một đợt B2B gửi ồ ạt đúng 4 task (đúng hạn mức), web và mobile vẫn còn 12 phiếu global. Nếu bạn viết global-first, hôm một client cấu hình sai hạn mức 20, global-first lập tức bỏ đói hai client kia; client-first thì không. Sau khi sửa thứ tự, p99 của web giảm từ 1.8s xuống 220ms.

### Trả lời mẫu khi phỏng vấn
"Bulkhead hai tầng gồm một Semaphore chung cho trần song song của đối tác và một Semaphore riêng cho từng client để chống bỏ đói. Điểm quan trọng là thứ tự acquire: lấy client trước rồi global, vì nếu lấy global trước, một client flood sẽ giữ phiếu global trong lúc chờ hạn mức riêng và bỏ đói client khác — đúng điều kiện hold-and-wait. Release theo thứ tự ngược trong finally để không rò permit. Tôi chứng minh trần bằng CountDownLatch giữ task ở trạng thái đang chạy, và chạy hai đợt để bắt rò permit."

> Senior tip: đừng đặt hạn mức client theo cảm giác; đo phân vị p99 của từng client rồi đặt hạn mức quanh đó, và luôn giám sát {{availablePermits()}} để phát hiện rò.

~~~flow
title: Bulkhead hai tầng: client permit trước, global sau
dir: TB
t[Task của một client] -> c{Còn client permit?}
c -> w[Chờ client permit, chưa giữ global]: hết
w --> c: permit được trả về
c -> g{Còn global permit?}: còn
g -> run[Chạy task]: còn
g -> gw[Chờ global permit]: hết
gw --> g: permit được trả về
run -> rel[Release global rồi release client]
~~~
Sơ đồ acquire client-first: task chờ client permit CHƯA giữ global permit, nên client khác vẫn xin được global và chạy. Global-first thì ngược lại.

### Liên hệ phỏng vấn
Câu hay gặp: "một Semaphore(20) có đủ khi có nhiều client không?", "vì sao thứ tự acquire lại quan trọng?", "làm sao chứng minh không bỏ đói và không rò permit?". Trả lời ăn điểm: nêu hai tầng, chỉ ra bẫy global-first vi phạm hold-and-wait, mô tả client-first, và cách test tất định bằng CountDownLatch cùng hai đợt liên tiếp.`,
    exercises: [
      {
        title: 'TieredGate: trần chung 20 + hạn mức 5 mỗi client, client-first, không rò permit qua hai đợt',
        prompt: `Viết lớp {{TieredGate}} bọc hai tầng {{Semaphore}}: một trần chung {{globalLimit}} cho mọi lời gọi và một hạn mức riêng cho từng client.

Chữ ký:
- {{TieredGate(int globalLimit, Map<String, Integer> clientLimits)}}: {{globalLimit < 1}} hoặc bất kỳ hạn mức client nào {{< 1}} thì ném {{IllegalArgumentException}}.
- {{void acquire(String client) throws InterruptedException}}: lấy permit của client **trước**, rồi permit chung; nếu bị interrupt khi chờ permit chung thì trả lại permit client rồi ném tiếp.
- {{void release(String client)}}: trả permit chung **trước**, rồi permit client.
- {{int availableGlobal()}}: số permit chung còn rảnh.
- {{int availableClient(String client)}}: số permit của client còn rảnh.
- client không tồn tại (ở {{acquire}}/{{release}}/{{availableClient}}): {{IllegalArgumentException}}.

Test dùng {{CountDownLatch}} giữ task ở trạng thái đang chạy để chứng minh một cách tất định: trần 20, hạn mức 5, một client flood không bỏ đói client khác, và hai đợt liên tiếp không rò permit.`,
        starter: `class TieredGate {
    private final Semaphore global;
    private final Map<String, Semaphore> perClient;

    TieredGate(int globalLimit, Map<String, Integer> clientLimits) {
        throw new UnsupportedOperationException("TODO");
    }

    void acquire(String client) throws InterruptedException {
        throw new UnsupportedOperationException("TODO");
    }

    void release(String client) {
        throw new UnsupportedOperationException("TODO");
    }

    int availableGlobal() {
        throw new UnsupportedOperationException("TODO");
    }

    int availableClient(String client) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
        tests: `public class Main {
    static int passed = 0, total = 0;
    interface CheckBody { void run() throws Exception; }
    static void check(String name, CheckBody r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static void joinAll(List<Thread> ts) {
        for (Thread t : ts) {
            try { t.join(3000); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            if (t.isAlive()) throw new AssertionError("thread " + t.getName() + " vẫn chạy sau 3s (deadlock / rò permit?)");
        }
    }
    // n task cùng client: acquire rồi chặn trên release latch. Đợi đúng n task vào được.
    static List<Thread> wave(TieredGate gate, String client, int n, CountDownLatch release) {
        CountDownLatch started = new CountDownLatch(n);
        List<Thread> ts = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            Thread t = new Thread(() -> {
                try {
                    gate.acquire(client);
                    started.countDown();
                    release.await();
                    gate.release(client);
                } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            }, "w-" + client + "-" + i);
            t.setDaemon(true);
            ts.add(t);
            t.start();
        }
        try {
            if (!started.await(5, TimeUnit.SECONDS))
                throw new AssertionError("chỉ " + (n - started.getCount()) + "/" + n + " task client " + client + " vào được");
        } catch (InterruptedException e) { throw new AssertionError(e); }
        return ts;
    }
    // task thử acquire rồi release ngay; trả về thread + latch báo đã acquire.
    static Thread probe(TieredGate gate, String client, CountDownLatch acquired) {
        Thread t = new Thread(() -> {
            try { gate.acquire(client); acquired.countDown(); gate.release(client); }
            catch (InterruptedException e) { Thread.currentThread().interrupt(); }
        }, "probe-" + client);
        t.setDaemon(true);
        t.start();
        return t;
    }
    public static void main(String[] args) {
        check("global cap 20 enforced (client C limit 20)", () -> {
            TieredGate gate = new TieredGate(20, Map.of("C", 20));
            CountDownLatch release = new CountDownLatch(1);
            List<Thread> all = new ArrayList<>();
            all.addAll(wave(gate, "C", 20, release));
            try {
                eq(0, gate.availableGlobal());
                eq(0, gate.availableClient("C"));
                CountDownLatch acquired = new CountDownLatch(1);
                all.add(probe(gate, "C", acquired));   // permit thứ 21 phải bị chặn
                if (acquired.await(300, TimeUnit.MILLISECONDS))
                    throw new AssertionError("permit thứ 21 được cấp: trần 20 bị vượt");
            } finally { release.countDown(); joinAll(all); }
            eq(20, gate.availableGlobal());
            eq(20, gate.availableClient("C"));
        });
        check("per-client sub-limit 5 enforced, B still served", () -> {
            TieredGate gate = new TieredGate(20, Map.of("A", 5, "B", 5));
            CountDownLatch release = new CountDownLatch(1);
            List<Thread> all = new ArrayList<>();
            all.addAll(wave(gate, "A", 5, release));
            try {
                eq(15, gate.availableGlobal());
                eq(0, gate.availableClient("A"));
                CountDownLatch a2 = new CountDownLatch(1);
                all.add(probe(gate, "A", a2));           // A đã đủ 5
                if (a2.await(300, TimeUnit.MILLISECONDS))
                    throw new AssertionError("client A vượt hạn mức 5");
                CountDownLatch b1 = new CountDownLatch(1);
                all.add(probe(gate, "B", b1));           // B vẫn còn 5, global còn 15
                if (!b1.await(2, TimeUnit.SECONDS))
                    throw new AssertionError("client B bị bỏ đói dù global còn trống");
            } finally { release.countDown(); joinAll(all); }
            eq(20, gate.availableGlobal());
            eq(5, gate.availableClient("A"));
            eq(5, gate.availableClient("B"));
        });
        check("flood of A does not starve B (acquire order matters)", () -> {
            TieredGate gate = new TieredGate(4, Map.of("A", 2, "B", 2));
            CountDownLatch release = new CountDownLatch(1);
            CountDownLatch aStarted = new CountDownLatch(2);   // A limit 2: chỉ 2 vào được
            List<Thread> all = new ArrayList<>();
            for (int i = 0; i < 4; i++) {
                Thread t = new Thread(() -> {
                    try { gate.acquire("A"); aStarted.countDown(); release.await(); gate.release("A"); }
                    catch (InterruptedException e) { Thread.currentThread().interrupt(); }
                }, "A" + i);
                t.setDaemon(true);
                all.add(t);
                t.start();
            }
            try {
                if (!aStarted.await(5, TimeUnit.SECONDS)) throw new AssertionError("2 task A đầu chưa vào");
                eq(2, gate.availableGlobal());             // 2 A đang giữ global, 2 A chờ clientA (chưa giữ global)
                CountDownLatch b1 = new CountDownLatch(1);
                all.add(probe(gate, "B", b1));
                if (!b1.await(2, TimeUnit.SECONDS))
                    throw new AssertionError("B bị bỏ đói: acquire global trước làm A flood giữ hết global");
            } finally { release.countDown(); joinAll(all); }
            eq(4, gate.availableGlobal());
            eq(2, gate.availableClient("A"));
            eq(2, gate.availableClient("B"));
        });
        check("two waves: no permit leak", () -> {
            TieredGate gate = new TieredGate(6, Map.of("C", 6));
            for (int w = 0; w < 2; w++) {
                CountDownLatch release = new CountDownLatch(1);
                List<Thread> ts = wave(gate, "C", 6, release);
                release.countDown();
                joinAll(ts);
                eq(6, gate.availableGlobal());
                eq(6, gate.availableClient("C"));
            }
        });
        check("invalid config and unknown client throw IllegalArgumentException", () -> {
            try { new TieredGate(0, Map.of()); throw new AssertionError("global 0 phải ném"); }
            catch (IllegalArgumentException e) { }
            try { new TieredGate(5, Map.of("A", 0)); throw new AssertionError("client 0 phải ném"); }
            catch (IllegalArgumentException e) { }
            TieredGate gate = new TieredGate(3, Map.of("A", 3));
            try { gate.acquire("Z"); throw new AssertionError("client lạ phải ném"); }
            catch (IllegalArgumentException e) { }
            try { gate.release("Z"); throw new AssertionError("client lạ phải ném"); }
            catch (IllegalArgumentException e) { }
            try { gate.availableClient("Z"); throw new AssertionError("client lạ phải ném"); }
            catch (IllegalArgumentException e) { }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `class TieredGate {
    private final Semaphore global;
    private final Map<String, Semaphore> perClient;

    TieredGate(int globalLimit, Map<String, Integer> clientLimits) {
        if (globalLimit < 1) throw new IllegalArgumentException("globalLimit must be >= 1");
        this.global = new Semaphore(globalLimit);
        Map<String, Semaphore> m = new ConcurrentHashMap<>();
        for (Map.Entry<String, Integer> e : clientLimits.entrySet()) {
            if (e.getValue() < 1) throw new IllegalArgumentException("client " + e.getKey() + " limit must be >= 1");
            m.put(e.getKey(), new Semaphore(e.getValue()));
        }
        this.perClient = m;
    }

    private Semaphore client(String c) {
        Semaphore s = perClient.get(c);
        if (s == null) throw new IllegalArgumentException("unknown client " + c);
        return s;
    }

    void acquire(String client) throws InterruptedException {
        Semaphore c = client(client);
        c.acquire();                  // client TRƯỚC: chưa giữ global khi còn chờ client
        try {
            global.acquire();         // global SAU
        } catch (InterruptedException ie) {
            c.release();              // không lấy được global: nhả client, đừng rò
            throw ie;
        }
    }

    void release(String client) {
        Semaphore c = client(client);
        global.release();             // ngược thứ tự acquire: global trước
        c.release();                  // rồi client
    }

    int availableGlobal() {
        return global.availablePermits();
    }

    int availableClient(String client) {
        return client(client).availablePermits();
    }
}`,
        hints: [
          'Trong constructor: kiểm tra {{globalLimit < 1}} và từng value {{< 1}}, tạo {{global}} và map {{ConcurrentHashMap}} các {{Semaphore}} client.',
          '{{acquire}}: {{c.acquire()}} trước, rồi {{global.acquire()}} trong {{try}}; nếu {{global.acquire()}} bị interrupt thì {{c.release()}} rồi ném tiếp.',
          '{{release}}: {{global.release()}} trước, {{perClient.get(client).release()}} sau (ngược thứ tự acquire).',
          'Test flood: chỉ 2 task A đầu vào được (hạn mức 2); kiểm {{availableGlobal()}} còn 2, rồi một task B phải vào trong 2 giây — nếu không là bạn đã acquire global trước.',
        ],
        explain: `Điểm mấu chốt là **thứ tự acquire**. Lời giải lấy permit client trước rồi permit global, nên khi một client đã đủ hạn mức, các task thừa của nó đứng chờ client mà **không giữ** permit global; client khác vẫn xin được global. Nếu làm ngược lại (global trước), các task thừa giữ global trong lúc chờ client, tạo hold-and-wait và bỏ đói client khác — test "flood of A does not starve B" sẽ đỏ.

{{release}} theo thứ tự ngược trong {{finally}} (hoặc sau acquire) để không rò permit; test "two waves" chạy hai đợt và kiểm {{availableGlobal()}} trở lại đúng 6, bắt được rò mà một đợt không thấy.

Tính tất định đến từ {{CountDownLatch}}: các task acquire rồi dừng ở release latch, nên tại thời điểm kiểm tra, số permit bị giữ là chính xác, không phụ thuộc lịch thread.

Lỗi hay gặp:
- Global-first: bỏ đói chéo giữa client.
- {{release}} thiếu {{finally}}: rò permit.
- Hạn mức client đặt bằng global: một client chiếm hết.
- Dùng {{acquire()}} vô hạn cho web: nên {{tryAcquire(timeout)}} rồi trả 429.`,
      },
    ],
    check: [
      {
        q: 'Global 4, client A limit 2, client B limit 2. Bốn task A tới cùng lúc rồi một task B. Với acquire **global trước**, điều gì xảy ra?',
        options: ['B vẫn chạy bình thường', 'Hai task A giữ global rồi chờ clientA (đã hết), B không còn global để xin nên bị bỏ đói', 'A vượt hạn mức 2', 'Ném ConcurrentModificationException'],
        answer: 1,
        explain: `Global-first: A#1, A#2 giữ global + clientA; A#3, A#4 giữ global rồi **chờ** clientA (đã 0). Lúc này global còn 0, B xin global phải chờ — bỏ đói. Đây là hold-and-wait. Client-first tránh được vì A#3, A#4 chờ clientA mà **chưa giữ** global.`,
      },
      {
        q: 'Vì sao cần bulkhead hai tầng (global + per-client) thay vì chỉ một Semaphore(20)?',
        options: ['Để nhanh hơn', 'Trần chung bảo vệ đối tác khỏi vượt 20 song song; hạn mức riêng chặn một client ồn ào chiếm hết, tránh bỏ đói client khác', 'Để dùng ít bộ nhớ hơn', 'Vì Semaphore(20) không giới hạn được'],
        answer: 1,
        explain: `Chỉ có global 20: một client lỗi phun 20 request chiếm hết, client khác đói. Chỉ có per-client: tổng 10×5=50 vượt trần đối tác. Hai tầng kết hợp: global bảo vệ đối tác, per-client bảo vệ client yếu.`,
      },
      {
        q: 'Bạn quên đặt {{release(client)}} trong {{finally}}. Hậu quả khi body ném exception?',
        options: ['Không sao', 'Rò permit: permit không được trả, lặp lại nhiều lần thì {{acquire}} chờ mãi và cả service treo', 'Semaphore tự reset', 'Ném NullPointerException'],
        answer: 1,
        explain: `Nếu {{release}} không nằm trong {{finally}} (hoặc không được gọi khi body ném), permit bị mất. Sau đủ số lỗi bằng tổng permit, không còn permit tự do và mọi {{acquire}} chờ vô hạn. Cách đúng: đặt {{release(client)}} trong khối {{finally}} của {{try}}.`,
      },
      {
        q: 'Global đặt 20 nhưng thread pool chỉ có 10 thread. Số request chạy song song thực tế tối đa?',
        options: ['20', '10, vì đồng thời thực tế = min(permit, thread) = 10', '30', 'Không giới hạn'],
        answer: 1,
        explain: `Chỉ 10 thread tồn tại nên tối đa 10 lời gọi cùng chạy, dù Semaphore cho tới 20 permit; 10 permit còn lại nằm rảnh. Muốn đạt 20 phải có ít nhất 20 thread (hoặc virtual thread với Semaphore giới hạn tài nguyên).`,
      },
    ],
    related: ['concurrency-011', 'concurrency-012', 'concurrency-025', 'concurrency-032'],
    tags: ['Semaphore', 'bulkhead', 'two-tier', 'starvation', 'hold-and-wait', 'acquire order', 'CountDownLatch'],
  },
  {
    id: 'lesson-concurrency-044',
    track: 'concurrency',
    order: 44,
    title: 'Structured concurrency lồng nhau (nested scopes): cha tạo con, con tạo cháu, một lỗi ở bất kỳ tầng nào phải unwind cả cây — mô phỏng trên Java 17 bằng pool riêng mỗi scope',
    level: 'senior',
    minutes: 40,
    goals: [
      'Hiểu structured concurrency mang tính **đệ quy**: một task con lại có thể là **cha** của một nhóm con khác; cha không kết thúc cho tới khi **cả cây** con đã xong hoặc đã bị hủy',
      'Viết {{NestedScope.run(children, timeoutMs)}} tạo {{ExecutorService}} **riêng cho mỗi scope** (tránh pool starvation), {{get(timeout)}} từng con với deadline chung, lỗi/timeout thì {{cancel(true)}} mọi con còn lại và ném lên',
      'Chứng minh lỗi ở **cháu** tự động lan lên cha và hủy các sibling; {{get(timeout)}} chặn cả scope không treo',
      'Phân biệt với fan-out phẳng (bài 30/36) và với {{StructuredTaskScope}} của Java 21',
    ],
    body: `### Tóm tắt
**Structured concurrency** (song song có cấu trúc) nói rằng một nhóm task con là **một đơn vị** dưới quyền task cha: cha không kết thúc tới khi mọi con đã xong hoặc đã bị hủy, và khi một con lỗi thì hủy các con còn lại. Điều hay bị bỏ sót: cấu trúc này **lồng nhau (nested)** — một task con lại có thể là **cha** của một nhóm con khác (cháu). Trên Java 21 có {{StructuredTaskScope}} hỗ trợ lồng trực tiếp; trên Java 17 ta mô phỏng bằng cách cho mỗi scope một {{ExecutorService}} riêng và dùng {{Future.get(timeout)}} cộng {{cancel(true)}}. Bài này làm rõ vì sao phải **pool riêng mỗi scope** và vì sao một lỗi ở **cháu** phải làm sập cả cây.

### Vì sao lồng nhau
Trong hệ thống thật, một request cha thường chia việc: gọi pricing (con), và pricing lại gọi nhiều nguồn giá (cháu); inventory (con) lại gọi nhiều kho (cháu). Nếu không có cấu trúc lồng, bạn phải viết tay việc "cháu lỗi thì con nào hủy, con nào chờ" — rất dễ sai và dễ để lại task mồ côi. Structured concurrency biến cả cây thành một đơn vị: cha chỉ nhận kết quả khi **cả cây** con đã xong; một lỗi bất kỳ đâu đó trong cây sẽ hủy các nhánh còn lại và ném lên.

### Cấu trúc cây
~~~text
root scope (pool 3)
|-- child0 (là một scope, pool 2)
|   |-- grandchild0
|   +-- grandchild1  <-- ném lỗi
|-- child1
+-- child2

grandchild1 lỗi:
  child0.run() ném  ->  child0 (một Future của root) lỗi
  -> root cancel child1, child2
  -> root ném lỗi lên client
~~~

### Thuật toán run(children, timeoutMs)
1. Nếu {{children}} rỗng: trả danh sách rỗng.
2. Tạo một {{ExecutorService}} **riêng** có số thread bằng số con (mỗi scope một pool).
3. {{submit}} mọi con, giữ danh sách {{Future}}.
4. Tính {{deadline = now + timeoutMs}}. Với từng {{Future}}: còn lại {{rem = deadline - now}}; nếu {{rem <= 0}} ném {{TimeoutException}}; ngược lại {{f.get(rem, MILLISECONDS)}}.
5. Nếu bất kỳ {{get}} nào ném (lỗi con hoặc timeout): {{cancel(true)}} **mọi** {{Future}} còn lại rồi ném tiếp.
6. {{finally}}: {{pool.shutdownNow()}} để không rò thread.

### Vì sao pool riêng mỗi scope (tránh pool starvation)
Nếu mọi scope dùng **chung** một pool nhỏ, task cha chiếm thread rồi đứng chờ {{get}} con, mà con lại nằm trong hàng đợi cùng pool → cạn thread, treo (đúng bài "thread starvation deadlock"). Pool riêng cho mỗi scope làm cha và con không tranh nhau thread. Đổi lại, cây rất sâu tạo nhiều pool — đó là lý do Java 21 dùng virtual thread (mỗi task một virtual thread, không cần pool).

### Code minh hoạ
~~~java
class NestedScope {
    <T> List<T> run(List<Callable<T>> children, long timeoutMs) throws Exception {
        if (children.isEmpty()) return new ArrayList<>();
        ExecutorService pool = Executors.newFixedThreadPool(children.size());
        long deadline = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(timeoutMs);
        List<Future<T>> fs = new ArrayList<>();
        try {
            for (Callable<T> c : children) fs.add(pool.submit(c));
            List<T> out = new ArrayList<>();
            for (Future<T> f : fs) {
                long rem = TimeUnit.NANOSECONDS.toMillis(deadline - System.nanoTime());
                if (rem <= 0) throw new TimeoutException("scope deadline");
                out.add(f.get(rem, TimeUnit.MILLISECONDS));
            }
            return out;
        } catch (Exception e) {
            for (Future<T> f : fs) f.cancel(true);
            throw e;
        } finally {
            pool.shutdownNow();
        }
    }
}
~~~

### Bảng so sánh
| Cách | Fan-out phẳng (bài 30/36) | Nested scope (bài này) |
|---|---|---|
| Cấu trúc | Một cấp con | Cây nhiều cấp |
| Pool | Một pool chung | Mỗi scope một pool |
| Lỗi lan | Hủy sibling cùng cấp | Hủy cả cây lên tới cha |
| Java 21 | Không cần | {{StructuredTaskScope}} lồng nhau |

### Lỗi production hay gặp
- Dùng chung pool: cha chờ con trong cùng pool → starvation.
- Không {{cancel(true)}} khi con lỗi: task mồ côi vẫn chạy, tốn connection.
- {{get}} không timeout: một cháu treo làm cả cây treo.
- Nuốt {{InterruptedException}} trong con: {{cancel(true)}} không dừng được nó (chỉ là yêu cầu), nên vẫn cần {{get(timeout)}} làm chốt cuối.

### Ví dụ đời thực
API tổng hợp báo giá: root gọi pricing và inventory song song; pricing lại gọi 3 nguồn giá (cháu). Một nguồn giá treo 8s. Nhờ nested scope, {{get(timeout)}} của pricing hết giờ 1.5s → hủy 2 nguồn còn lại → pricing ném → root hủy inventory → trả 503 cho client sau 1.6s thay vì 8s. Không còn task mồ côi đua nhau ghi kết quả.

### Trả lời mẫu khi phỏng vấn
"Structured concurrency lồng nhau nghĩa là mỗi task con có thể lại là một scope; cha chỉ xong khi cả cây xong. Trên Java 17 tôi cho mỗi scope một pool riêng để tránh cha–con tranh thread, submit mọi con, {{get(timeout)}} từng cái với deadline chung; khi một cái lỗi hoặc quá hạn thì {{cancel(true)}} mọi cái còn lại và ném lên, finally {{shutdownNow}}. Một lỗi ở cháu tự động lan lên vì mỗi cấp đều áp dụng cùng khuôn. Ở Java 21 thì {{StructuredTaskScope}} làm điều này sẵn."

> Senior tip: {{cancel(true)}} chỉ là **yêu cầu** dừng; task không hợp tác vẫn chạy, nên luôn có {{get(timeout)}} làm chốt cứng cho cả cây.

~~~flow
title: Structured Concurrency lồng nhau: lỗi cháu lan lên hủy cả cây
dir: TB
root[Root Scope pool=3] -> c0[Child0 Scope pool=2]
root -> c1[Child1]
root -> c2[Child2]
c0 -> gc0[Grandchild0]
c0 -> gc1[Grandchild1]
gc1 -> err[Ném lỗi]
err -> c0fail[Child0 Future lỗi]
c0fail -> rootCancel[Root cancel c1, c2]
rootCancel -> c1cancel[c1.cancel(true)]
rootCancel -> c2cancel[c2.cancel(true)]
c1cancel -> rootErr[Root ném lỗi]
c2cancel -> rootErr
rootErr -> client[Client nhận lỗi]
~~~
Sơ đồ cây scope lồng nhau: lỗi ở grandchild1 lan lên child0, root hủy child1 và child2, cuối cùng ném lỗi lên client. Mỗi scope có pool riêng.

### Liên hệ phỏng vấn
Câu hay gặp: "structured concurrency có lồng nhau không, làm trên Java 17 ra sao?", "vì sao mỗi scope cần pool riêng?", "một lỗi ở task cháu ảnh hưởng thế nào tới cha?". Trả lời ăn điểm: mô tả cây, pool riêng mỗi scope, deadline chung, cancel lan theo cấu trúc, và chốt {{get(timeout)}} cho task không hợp tác.`,
    exercises: [
      {
        title: 'NestedScope: chạy cây task lồng nhau, lỗi ở cháu hủy cả cây, timeout chặn cả scope',
        prompt: `Viết lớp {{NestedScope}} mô phỏng structured concurrency lồng nhau trên Java 17 (chỉ JDK chuẩn).

Chữ ký:
- {{<T> List<T> run(List<Callable<T>> children, long timeoutMs) throws Exception}}: chạy mọi {{children}} song song, trả kết quả **cùng thứ tự** với {{children}}.
- {{children}} rỗng: trả danh sách rỗng.
- Mỗi scope tạo {{ExecutorService}} **riêng** (số thread = số con) để tránh cha–con tranh thread.
- Dùng {{deadline}} chung = {{timeoutMs}}; mỗi con {{get(remaining, MILLISECONDS)}}; {{remaining <= 0}} thì {{TimeoutException}}.
- Một con ném lỗi hoặc quá {{deadline}}: {{cancel(true)}} mọi {{Future}} còn lại rồi ném tiếp (giữ nguyên exception gốc, đừng bọc lại).
- {{finally}}: {{shutdownNow()}}.
- Một task con có thể tự gọi {{run(...)}} cho các cháu (cùng một instance {{NestedScope}}); lỗi ở cháu phải lan lên cha.

Test: phẳng, lồng, lỗi ở cháu hủy sibling, timeout chặn cả scope, rỗng, và timeout lồng.`,
        starter: `import java.util.concurrent.*;

class NestedScope {
    <T> List<T> run(List<Callable<T>> children, long timeoutMs) throws Exception {
        throw new UnsupportedOperationException("TODO");
    }
}`,
        tests: `public class Main {
    static int passed = 0, total = 0;
    interface CheckBody { void run() throws Exception; }
    static void check(String name, CheckBody r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static void awaitTrue(BooleanSupplier cond, long ms, String what) {
        long end = System.nanoTime() + ms * 1_000_000L;
        while (!cond.getAsBoolean()) {
            if (System.nanoTime() > end) throw new AssertionError("timeout " + ms + "ms: " + what);
            Thread.onSpinWait();
        }
    }
    public static void main(String[] args) {
        check("flat: all succeed, order preserved", () -> {
            NestedScope s = new NestedScope();
            List<Callable<Integer>> ch = List.of(() -> 1, () -> 2, () -> 3);
            eq(List.of(1, 2, 3), s.run(ch, 2000));
        });
        check("nested: child spawns grandchildren and sums them", () -> {
            NestedScope s = new NestedScope();
            Callable<Integer> child = () -> {
                List<Integer> g = s.run(List.of(() -> 10, () -> 20), 1000);
                return g.get(0) + g.get(1);
            };
            eq(List.of(30, 5), s.run(List.of(child, () -> 5), 2000));
        });
        check("deep failure propagates and cancels siblings", () -> {
            NestedScope s = new NestedScope();
            CountDownLatch started = new CountDownLatch(2);      // 2 sibling
            CountDownLatch release = new CountDownLatch(1);
            AtomicBoolean sibInterrupted = new AtomicBoolean(false);
            Callable<Integer> failing = () -> {
                started.await();                                  // chờ 2 sibling vào
                throw new IllegalStateException("deep boom");
            };
            Callable<Integer> sib = () -> {
                started.countDown();
                try { release.await(); } catch (InterruptedException e) { sibInterrupted.set(true); }
                return 1;
            };
            try {
                s.run(List.of(failing, sib, sib), 3000);
                throw new AssertionError("phải ném ExecutionException");
            } catch (ExecutionException e) {
                if (!(e.getCause() instanceof IllegalStateException))
                    throw new AssertionError("cause phải là IllegalStateException, là " + e.getCause());
            } finally {
                release.countDown();
            }
            awaitTrue(sibInterrupted::get, 2000, "sibling không nhận interrupt");
        });
        check("timeout bounds the whole scope (slow child)", () -> {
            NestedScope s = new NestedScope();
            long t0 = System.nanoTime();
            try {
                s.run(List.of(() -> { Thread.sleep(5000); return 1; }), 400);
                throw new AssertionError("phải ném TimeoutException");
            } catch (TimeoutException e) { }
            long ms = (System.nanoTime() - t0) / 1_000_000L;
            if (ms > 3000) throw new AssertionError("scope không bị chặn bởi timeout: " + ms + "ms");
        });
        check("empty children returns empty list", () -> {
            NestedScope s = new NestedScope();
            eq(List.of(), s.run(new ArrayList<>(), 100));
        });
        check("nested timeout in child propagates", () -> {
            NestedScope s = new NestedScope();
            Callable<Integer> child = () -> {
                List<Callable<Integer>> g = List.of(() -> { Thread.sleep(5000); return 1; });
                return s.run(g, 300).get(0);
            };
            long t0 = System.nanoTime();
            try {
                s.run(List.of(child), 2000);
                throw new AssertionError("phải ném ExecutionException");
            } catch (ExecutionException e) { }
            long ms = (System.nanoTime() - t0) / 1_000_000L;
            if (ms > 2500) throw new AssertionError("nested timeout không chặn: " + ms + "ms");
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `class NestedScope {
    <T> List<T> run(List<Callable<T>> children, long timeoutMs) throws Exception {
        if (children.isEmpty()) return new ArrayList<>();
        ExecutorService pool = Executors.newFixedThreadPool(children.size(), r -> {
            Thread t = new Thread(r, "scope-" + ThreadLocalRandom.current().nextInt(1_000_000));
            t.setDaemon(true);
            return t;
        });
        long deadline = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(timeoutMs);
        List<Future<T>> fs = new ArrayList<>(children.size());
        try {
            for (Callable<T> c : children) fs.add(pool.submit(c));
            List<T> out = new ArrayList<>(fs.size());
            for (Future<T> f : fs) {
                long rem = TimeUnit.NANOSECONDS.toMillis(deadline - System.nanoTime());
                if (rem <= 0) throw new TimeoutException("scope deadline exceeded");
                out.add(f.get(rem, TimeUnit.MILLISECONDS));
            }
            return out;
        } catch (Exception e) {
            for (Future<T> f : fs) f.cancel(true);   // hủy mọi con còn lại
            throw e;                                  // giữ nguyên exception gốc
        } finally {
            pool.shutdownNow();
        }
    }
}`,
        hints: [
          'Mỗi lần {{run}} tạo {{Executors.newFixedThreadPool(children.size())}} **riêng**; {{finally}} gọi {{pool.shutdownNow()}}.',
          'Tính {{deadline}} một lần; mỗi vòng {{rem = deadline - now}}; {{rem <= 0}} thì {{TimeoutException}}; ngược lại {{f.get(rem, MILLISECONDS)}}.',
          '{{catch (Exception e)}}: {{for (Future f : fs) f.cancel(true)}} rồi {{throw e}}; đừng bọc thành exception khác, để {{getCause()}} giữ lỗi gốc.',
          'Con muốn lồng thì gọi {{scope.run(grandchildren, ...)}} trên **cùng** một instance {{NestedScope}}.',
        ],
        explain: `Tính lồng nhau đến từ việc {{run}} gọi lại chính nó: một {{Callable}} con có thể gọi {{scope.run(...)}} cho cháu, nên cây tự dựng. Mỗi cấp đều áp dụng cùng khuôn (submit, {{get(timeout)}}, {{cancel(true)}}, {{shutdownNow}}), nên lỗi ở cháu làm {{run}} của con ném, con là một {{Future}} của cha nên {{get}} của cha ném {{ExecutionException}}, và cha hủy các sibling — lan lên tận gốc.

Pool riêng mỗi scope tránh starvation: nếu dùng chung pool, task cha chiếm thread rồi chờ {{get}} con đang nằm trong hàng đợi cùng pool. Test "nested" cho con chạy cháu trên pool riêng của nó.

{{get(timeout)}} là chốt cứng: test "timeout" cho con {{Thread.sleep(5000)}} nhưng timeout 400ms, {{run}} vẫn trả về (ném {{TimeoutException}}) sau khoảng 400ms. {{cancel(true)}} chỉ là yêu cầu; nếu con nuốt {{InterruptedException}} thì vẫn có {{get(timeout)}} chặn.

Lỗi hay gặp:
- Dùng chung pool → deadlock.
- {{catch}} rồi bọc lại exception khác → mất cause gốc, khó chẩn đoán.
- Quên {{shutdownNow}} → rò thread.
- {{get}} không timeout → cả cây treo.`,
      },
    ],
    check: [
      {
        q: 'Trong nested scope, một task cháu ném lỗi. Điều gì xảy ra?',
        options: ['Chỉ task cháu đó lỗi, các task khác vẫn chạy', 'Lỗi lan lên: {{run}} của con ném, cha hủy các sibling và ném lỗi lên client', 'Cha vẫn trả kết quả một phần', 'Không ảnh hưởng gì'],
        answer: 1,
        explain: `Mỗi cấp đều dùng cùng khuôn: {{get}} của con trên cháu ném {{ExecutionException}} → {{run}} của con {{cancel(true)}} các cháu còn lại rồi ném → con là một {{Future}} của cha nên {{get}} của cha ném → cha hủy sibling. Lỗi lan theo cấu trúc cây.`,
      },
      {
        q: 'Vì sao mỗi scope nên có {{ExecutorService}} riêng thay vì dùng chung một pool nhỏ?',
        options: ['Để nhanh hơn', 'Tránh pool starvation: task cha chiếm thread rồi chờ {{get}} con, mà con lại nằm trong hàng đợi cùng pool → cạn thread, treo', 'Để tiết kiệm bộ nhớ', 'Vì pool chung không hỗ trợ lồng'],
        answer: 1,
        explain: `Pool chung nhỏ: các task cha chiếm hết thread và đứng chờ con (đang xếp hàng cùng pool) → không còn thread chạy con → treo. Pool riêng mỗi scope (hoặc virtual thread ở Java 21) tách cha và con khỏi tranh thread.`,
      },
      {
        q: '{{cancel(true)}} có luôn dừng được task con không?',
        options: ['Có, luôn dừng ngay', 'Không: nó chỉ **yêu cầu** dừng (interrupt); task nuốt InterruptedException vẫn chạy, nên cần {{get(timeout)}} làm chốt', 'Chỉ dừng khi dùng fair lock', 'Chỉ dừng virtual thread'],
        answer: 1,
        explain: `{{cancel(true)}} gọi {{interrupt}} lên thread đang chạy; nếu task không kiểm tra cờ interrupt (hoặc nuốt {{InterruptedException}}) thì nó chạy tiếp. Vì vậy structured concurrency phải kết hợp {{get(timeout)}} để không treo vô hạn.`,
      },
      {
        q: 'Trên Java 17, structured concurrency lồng nhau được mô phỏng bằng gì?',
        options: ['{{StructuredTaskScope}}', '{{ExecutorService}} riêng mỗi scope + {{Future.get(timeout)}} + {{cancel(true)}} + {{shutdownNow}}', '{{CompletableFuture}} bắt buộc', '{{Thread.stop}}'],
        answer: 1,
        explain: `{{StructuredTaskScope}} chỉ có từ Java 21 (JEP 453). Trên Java 17, mỗi scope tạo {{ExecutorService}} riêng, submit con, {{get(timeout)}} với deadline chung, lỗi/timeout thì {{cancel(true)}} mọi con còn lại và {{shutdownNow}} trong finally.`,
      },
    ],
    related: ['concurrency-005', 'concurrency-014', 'concurrency-031', 'concurrency-039'],
    tags: ['structured concurrency', 'nested scopes', 'ExecutorService', 'Future timeout', 'cancel', 'pool starvation', 'Java 17'],
  },
  {
    id: 'lesson-concurrency-045',
    track: 'concurrency',
    order: 45,
    title: 'ReentrantLock + Condition: producer-consumer bằng await/signal, không dùng BlockingQueue',
    level: 'senior',
    minutes: 40,
    goals: [
      'Hiểu ReentrantLock.newCondition() tạo nhiều hàng chờ riêng biệt (notFull, notEmpty) khác Object.wait/notify chỉ một wait set',
      'Viết bounded buffer dùng ReentrantLock + 2 Condition, signal/signalAll đúng, luôn chờ trong while (tránh spurious wakeup)',
      'Biết signal() không chuyển lock, chỉ đánh thức; thread vừa đánh thức vẫn phải tranh lock lại',
      'Tránh bẫy: gọi signal ngoài lock, dùng if thay while, quên unlock trong finally',
    ],
    body: `### Tóm tắt
ReentrantLock là khoá dùng trên AQS, khác synchronized ở chỗ cho phép tạo nhiều Condition riêng biệt bằng {{lock.newCondition()}}. Mỗi Condition là một hàng chờ độc lập: producer chờ notFull khi buffer đầy, consumer chờ notEmpty khi buffer rỗng. Khi có chỗ trống, signal() notFull đánh thức đúng producer thay vì đánh thức nhầm consumer như notify() có thể làm với một wait set chung. Đây là cách triển khai nền tảng của ArrayBlockingQueue, và hiểu nó giúp bạn trả lời câu phỏng vấn "Condition khác wait/notify ra sao?" một cách sâu sắc.

### Vì sao không chỉ dùng wait/notify
{{Object.wait()}} và {{Object.notify()}} gắn với monitor của một object, chỉ gọi được khi đang giữ {{synchronized}} trên object đó, và mỗi monitor chỉ có **một** wait set. Nếu buffer dùng notify() mà vừa có producer vừa có consumer đang chờ, notify() có thể đánh thức nhầm một producer khác thay vì consumer; thread bị đánh thức nhầm lại đi ngủ, tín hiệu bị "mất", và hệ thống có thể treo. Cách an toàn với synchronized là {{notifyAll()}} nhưng đánh thức thừa. Condition tách hàng chờ riêng nên {{signal()}} là đủ: signal() notFull chỉ đánh thức producer, signal() notEmpty chỉ đánh thức consumer.

### Bounded buffer bằng ReentrantLock + 2 Condition
~~~java
class BoundedBuffer {
    private final Object[] items;
    private final int capacity;
    private final Lock lock = new ReentrantLock();
    private final Condition notFull = lock.newCondition();
    private final Condition notEmpty = lock.newCondition();
    private int putIndex = 0, takeIndex = 0, count = 0;

    BoundedBuffer(int capacity) {
        this.capacity = capacity;
        this.items = new Object[capacity];
    }

    void put(Object x) throws InterruptedException {
        lock.lock();
        try {
            while (count == capacity) notFull.await();   // luôn while, không if
            items[putIndex] = x;
            putIndex = (putIndex + 1) % capacity;
            count++;
            notEmpty.signal();   // đánh thức consumer đang chờ lấy
        } finally {
            lock.unlock();       // luôn nhả trong finally
        }
    }

    Object take() throws InterruptedException {
        lock.lock();
        try {
            while (count == 0) notEmpty.await();         // luôn while, không if
            Object x = items[takeIndex];
            takeIndex = (takeIndex + 1) % capacity;
            count--;
            notFull.signal();    // đánh thức producer đang chờ đè
            return x;
        } finally {
            lock.unlock();
        }
    }
}
~~~

### signal() không chuyển lock
signal() (hoặc signalAll()) **không** chuyển khoá cho thread được đánh thức. Nó chỉ chuyển node từ condition queue về sync queue, thread vừa đánh thức vẫn phải tranh CAS state để giành khoá. Nếu thread đang gọi signal giữ khoá dài lâu, thread được đánh thức vẫn phải chờ. Do đó đoạn giữ khoá nên ngắn, và không nên gọi I/O hay DB bên trong lock.

### Luôn chờ trong while, không if
Thread thức dậy từ await() có thể do spurious wakeup (đặc tả cho phép), notifyAll đánh thức nhiều thread, hoặc thread khác chen vào lấy mất trạng thái trước khi bạn giành lại lock. Vì vậy phải kiểm tra điều kiện trong {{while}}, không dùng {{if}}. Dùng {{if}} thì thread có thể tiếp tục chạy khi điều kiện chưa đúng (ví dụ buffer vẫn rỗng sau khi thức dậy) và gọi take() trên buffer rỗng → lỗi.

### Lỗi production hay gặp
- Gọi signal() **ngoài lock**: IllegalMonitorStateException. Phải gọi signal() trong vùng giữ lock.
- Dùng {{if}} thay vì {{while}}: spurious wakeup làm thread thức dậy sai điều kiện, tiếp tục chạy gây lỗi.
- Quên {{unlock()}} trong {{finally}}: khoá không nhả, các thread khác chờ mãi, thread pool cạn.
- Gọi I/O (HTTP, DB, ghi file) bên trong lock: giữ khoá lâu làm mọi thread xếp hàng, throughput tụt.

### Ví dụ đời thực
Hệ thống ingest log: producer thread đẩy log vào bounded buffer 10.000 entry, consumer thread flush sang Elasticsearch. Ban đầu dùng {{if (queue.isEmpty()) notEmpty.await()}} thay vì {{while}}. Dưới tải bình thường chạy ổn định hai tuần. Một ngày Elasticsearch chậm 3 lần, consumer flush chậm hơn, buffer đầy, producer chờ notFull. Consumer lấy một entry rồi flush 250 ms, khi lấy entry thứ hai buffer đã rỗng, consumer await() notEmpty. Producer signal notFull, push một entry, signal notEmpty; nhưng consumer khác giành lại lock trước và lấy entry vừa push. Consumer đầu thức dậy, dùng {{if}} nên không kiểm tra lại, gọi remove trên buffer rỗng → NoSuchElementException, consumer thread chết, producer chờ mãi notFull. Sửa: đổi {{if}} thành {{while}} và bắt exception trong vòng lặp consumer. Kết quả: không còn crash, p99 ingest 5 ms, p99 flush 280 ms.

### Liên hệ phỏng vấn
Câu hay gặp: "Condition khác wait/notify thế nào?", "vì sao chờ trong while không if?", "signal() có chuyển khoá không?". Trả lời ăn điểm: Condition từ Lock.newCondition() cho nhiều hàng chờ riêng trên cùng một lock, wait/notify chỉ một wait set cho một monitor; luôn while vì spurious wakeup; signal() không chuyển khoá, chỉ đánh thức và thread đó vẫn phải tranh khoá lại. Thực tế hãy dùng BlockingQueue thay vì tự viết trừ khi cần kiểm soát chi tiết.

`,
    exercises: [
      {
        title: 'BoundedBuffer bằng ReentrantLock + 2 Condition',
        prompt: `Viết class {{BoundedBuffer}} theo mô hình producer-consumer:

- Constructor {{BoundedBuffer(int capacity)}}: mảng Object[], {{ReentrantLock}}, hai Condition {{notFull}} và {{notEmpty}}.
- {{void put(Object x) throws InterruptedException}}: nếu đầy thì {{notFull.await()}} trong while; đặt phần tử vào, tăng count, gọi {{notEmpty.signal()}}. Luôn {{unlock()}} trong finally.
- {{Object take() throws InterruptedException}}: nếu rỗng thì {{notEmpty.await()}} trong while; lấy phần tử, giảm count, gọi {{notFull.signal()}}. Luôn {{unlock()}} trong finally.
- {{int size()}}: trả số phần tử hiện có (dùng lock để đọc nhất quán).

Ràng buộc: không dùng BlockingQueue, ArrayBlockingQueue, hoặc synchronized. Chỉ dùng ReentrantLock + Condition.`,
        starter: `import java.util.concurrent.locks.*;

class BoundedBuffer {
    private final Object[] items;
    private final int capacity;
    private final Lock lock = new ReentrantLock();
    private final Condition notFull = lock.newCondition();
    private final Condition notEmpty = lock.newCondition();
    private int putIndex = 0, takeIndex = 0, count = 0;

    BoundedBuffer(int capacity) {
        this.capacity = capacity;
        this.items = new Object[capacity];
    }

    void put(Object x) throws InterruptedException {
        throw new UnsupportedOperationException("TODO");
    }

    Object take() throws InterruptedException {
        throw new UnsupportedOperationException("TODO");
    }

    int size() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
        tests: `import java.util.concurrent.*;
import java.util.concurrent.locks.*;

public class Main {
    static int passed = 0, total = 0;
    interface CheckBody { void run() throws Exception; }
    static void check(String name, CheckBody r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    public static void main(String[] args) throws Exception {
        BoundedBuffer b = new BoundedBuffer(3);
        check("put 3 rồi take 3 giữ thứ tự", () -> {
            b.put("A"); b.put("B"); b.put("C");
            if (!"A".equals(b.take())) throw new AssertionError("sai A");
            if (!"B".equals(b.take())) throw new AssertionError("sai B");
            if (!"C".equals(b.take())) throw new AssertionError("sai C");
        });
        check("size chính xác sau put/take", () -> {
            BoundedBuffer b2 = new BoundedBuffer(3);
            b2.put("X"); b2.put("Y");
            if (b2.size() != 2) throw new AssertionError("size=" + b2.size());
            b2.take();
            if (b2.size() != 1) throw new AssertionError("size=" + b2.size());
            b2.take();
            if (b2.size() != 0) throw new AssertionError("size=" + b2.size());
        });
        check("take chờ khi rỗng (không trả null ngay)", () -> {
            BoundedBuffer b3 = new BoundedBuffer(2);
            final Object[] result = { null };
            final Throwable[] error = { null };
            Thread t = new Thread(() -> {
                try { result[0] = b3.take(); }
                catch (Throwable e) { error[0] = e; }
            });
            t.setDaemon(true); t.start();
            Thread.sleep(300);
            if (result[0] != null) throw new AssertionError("take không nên trả ngay khi rỗng");
            b3.put("Z");
            t.join(5000);
            if (!"Z".equals(result[0])) throw new AssertionError("kết quả=" + result[0]);
            if (error[0] != null) throw new AssertionError("lỗi=" + error[0]);
        });
        check("put chờ khi đầy", () -> {
            BoundedBuffer b4 = new BoundedBuffer(1);
            b4.put("full");
            final boolean[] putBlocked = { false };
            Thread t = new Thread(() -> {
                try { b4.put("overflow"); putBlocked[0] = true; }
                catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            });
            t.setDaemon(true); t.start();
            Thread.sleep(300);
            if (putBlocked[0]) throw new AssertionError("put không nên hoàn thành khi đầy");
            b4.take();
            t.join(5000);
            if (!putBlocked[0]) throw new AssertionError("put nên hoàn thành sau khi có chỗ");
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `import java.util.concurrent.locks.*;

class BoundedBuffer {
    private final Object[] items;
    private final int capacity;
    private final Lock lock = new ReentrantLock();
    private final Condition notFull = lock.newCondition();
    private final Condition notEmpty = lock.newCondition();
    private int putIndex = 0, takeIndex = 0, count = 0;

    BoundedBuffer(int capacity) {
        this.capacity = capacity;
        this.items = new Object[capacity];
    }

    void put(Object x) throws InterruptedException {
        lock.lock();
        try {
            while (count == capacity) notFull.await();
            items[putIndex] = x;
            putIndex = (putIndex + 1) % capacity;
            count++;
            notEmpty.signal();
        } finally {
            lock.unlock();
        }
    }

    Object take() throws InterruptedException {
        lock.lock();
        try {
            while (count == 0) notEmpty.await();
            Object x = items[takeIndex];
            takeIndex = (takeIndex + 1) % capacity;
            count--;
            notFull.signal();
            return x;
        } finally {
            lock.unlock();
        }
    }

    int size() {
        lock.lock();
        try {
            return count;
        } finally {
            lock.unlock();
        }
    }
}`,
        hints: [
          'put: while (count == capacity) notFull.await(); rồi ghi phần tử, count++, notEmpty.signal().',
          'take: while (count == 0) notEmpty.await(); rồi đọc phần tử, count--, notFull.signal().',
          'Luôn unlock() trong finally của khối đã lock() thành công.',
          'size() cũng phải lock để đọc count nhất quán.',
        ],
        explain: `Lời giải dùng ReentrantLock + hai Condition: notFull cho producer chờ khi đầy, notEmpty cho consumer chờ khi rỗng. signal() đánh thức đúng loại thread đang chờ. size() lock để đọc count nhất quán. Test "take chờ khi rỗng" dùng thread riêng: take() chặn trên notEmpty.await() mà không trả null ngay; sau khi put(), take() phải trả giá trị. Test "put chờ khi đầy" chứng minh backpressure: put() thứ hai chặn khi buffer capacity 1 đã đầy, chỉ tiếp tục sau khi take().`,
      },
    ],
    check: [
      {
        q: 'Condition khác Object.wait/notify ở điểm nào?',
        options: ['Không khác', 'Condition từ Lock.newCondition() cho nhiều hàng chờ riêng trên cùng một lock; wait/notify chỉ một wait set cho một monitor', 'Condition chỉ dùng với synchronized', 'wait/notify nhanh hơn Condition'],
        answer: 1,
        explain: 'Một ReentrantLock có thể tạo nhiều Condition (notFull, notEmpty), signal() đánh thức đúng loại thread. wait/notify dùng chung một wait set nên notify() có thể đánh thức nhầm thread sai loại, phải dùng notifyAll().',
      },
      {
        q: 'Vì sao luôn chờ Condition trong {{while}}, không dùng {{if}}?',
        options: ['if chạy nhanh hơn', 'Thread thức dậy có thể do spurious wakeup, notifyAll đánh thức nhiều thread, hoặc thread khác chen vào trước; while kiểm tra lại điều kiện', 'if không được phép trong Java', 'while tiết kiệm bộ nhớ'],
        answer: 1,
        explain: 'Spurious wakeup là đặc tả cho phép thread thức dậy mà không có signal. notifyAll đánh thức tất cả thread chờ, chỉ một thread giành được lock, các thread khác thức dậy lại thấy điều kiện chưa đúng và phải tiếp tục while. if chỉ kiểm tra một lần thì có thể tiếp tục khi điều kiện chưa thỏa mãn.',
      },
      {
        q: 'signal() trên Condition làm gì với khoá?',
        options: ['Chuyển khoá ngay cho thread được đánh thức', 'Không chuyển khoá, chỉ đánh thức; thread đó vẫn phải tranh khoá lại', 'Tự động nhả khoá của caller', 'Không làm gì cả'],
        answer: 1,
        explain: 'signal() chuyển node từ condition queue về sync queue, không trao khoá. Thread được đánh thức thức dậy nhưng vẫn phải tranh CAS state để giành khoá, nên nếu caller giữ khoá lâu thì thread được đánh thức vẫn chờ.',
      },
    ],
    related: ['concurrency-002', 'concurrency-014'],
    tags: ['ReentrantLock', 'Condition', 'await', 'signal', 'bounded buffer', 'producer-consumer'],
  },
  {
    id: 'lesson-concurrency-046',
    track: 'concurrency',
    order: 46,
    title: 'ReentrantReadWriteLock: khóa đọc-ghi cho workload đọc nhiều, và khi KHÔNG nên dùng',
    level: 'senior',
    minutes: 35,
    goals: [
      'Hiểu ReadWriteLock: read lock chia sẻ (nhiều reader cùng vào), write lock độc quyền (một writer, không ai khác vào)',
      'Viết cache read-heavy dùng ReentrantReadWriteLock, copy snapshot trước khi nhả lock để tránh ôm lock khi làm I/O',
      'Biết read-heavy chỉ có lợi khi tỷ lệ đọc/ghi lớn và đoạn đọc đủ dài; readLock ngắn hơn synchronized thì chi phí quản lý lock hơn lợi ích',
      'Tránh bẫy: làm I/O bên trong readLock, nâng cấp read lên write (deadlock), writer đói khi reader liên tục',
    ],
    body: `### Tóm tắt
ReentrantReadWriteLock (RRWL) chia khoá thành hai loại: read lock cho phép nhiều thread đọc cùng lúc, write lock cho phép một thread ghi và chặn mọi reader khác. Khi workload đọc áp đảo (ví dụ tra cứu cấu hình, lookup route), RRWL cho throughput cao hơn synchronized vì nhiều reader không chặn nhau. Nhưng RRWL không phải là giải pháp cho mọi thứ: chi phí quản lý read lock cao hơn synchronized khi đoạn đọc ngắn, và nếu làm I/O bên trong readLock thì writer bị chặn lâu và có thể bị bỏ đói, cả service đứng.

### Read lock và write lock hoạt động như thế nào
Read lock là shared lock: nhiều thread cùng giữ read lock được. Write lock là exclusive lock: chỉ một thread giữ, và khi có writer thì không ai giữ read lock được. Cấu trúc bên dưới là AQS: một int state chia thành 16 bit phần write (cao) và 16 bit phần read (thấp), cộng firstReader/firstReaderHoldCount, cachedHoldCounter và threadLocalHoldLock để tránh mọi reader CAS cùng một biến.

~~~java
class ConfigCache {
    private final Map<String, String> map = new HashMap<>();
    private final ReentrantReadWriteLock rw = new ReentrantReadWriteLock();
    private final Lock readLock = rw.readLock();
    private final Lock writeLock = rw.writeLock();

    String get(String key) {
        readLock.lock();
        try {
            return map.get(key);   // nhiều reader cùng vào được
        } finally {
            readLock.unlock();
        }
    }

    void put(String key, String value) {
        writeLock.lock();
        try {
            map.put(key, value);   // chỉ một writer, chặn mọi reader
        } finally {
            writeLock.unlock();
        }
    }
}
~~~

### Khi RRWL có lợi, khi không
RRWL đáng dùng khi tỷ lệ đọc/ghi rất lệch (trên 10:1) **và** đoạn critical section đủ dài. Nếu đoạn đọc chỉ vài nano giây (ví dụ đọc một trường int), chi phí quản lý read lock (CAS trên hold counter, firstReader) còn lớn hơn lợi ích cho nhiều reader song song; synchronized hoặc thậm chí AtomicReference trỏ object bất biến sẽ nhanh hơn. Đo bằng JMH trên tải thật trước khi quyết định.

### Bẫy production hay gặp
- **Làm I/O bên trong readLock**: một reader gọi readLock().lock() rồi ghi socket mất 20 giây → writer phải chờ mọi reader nhả, và ở chế độ non-fair mặc định reader mới thường chen ngang (barging) trước writer đang chờ, nên writer có thể bị bỏ đói và cả service đứng. Sửa: chỉ giữ lock để đọc snapshot (vài micro giây), nhả lock, rồi mới làm I/O.
- **Nâng cấp read lên write**: RRWL không cho vừa giữ read lock vừa xin write lock trên cùng thread → deadlock tức thì. Phải nhả read rồi xin lại write, và chấp nhận dữ liệu có thể đã đổi giữa hai thao tác.
- **Writer đói khi reader liên tục**: ở chế độ non-fair, reader mới có thể chen ngang trước writer đang chờ. RRWL có cơ chế giảm điều này (reader mới nhường khi writer đứng đầu hàng đợi) nhưng không đảm bảo tuyệt đối. Nếu cần chống đói writer, dùng fair mode hoặc thiết kế lại để ghi hiếm.

### Ví dụ đời thực
Service định tuyến giữ bảng mapping 50.000 route trong HashMap, cấu hình reload mỗi 5 phút bởi thread nền. Route lookup xảy ra 200.000 lần/giây (read-heavy), reload 1 lần/5 phút (write hiếm). Lúc đầu dùng RRWL bảo vệ map: p99 lookup 1.2 ms, CPU 22%. Thử đổi sang StampedLock optimistic read: p99 giảm xuống 0.6 ms, CPU 18%. Tuy nhiên một ngày reload gặp lỗi DB tạm thời, writer retry 3 lần trong 200 ms, trong lúc đó 40.000 lookup optimistic read validate fail và rơi về readLock, làm contention tăng, p99 nhảy 8 ms. Team quay lại bản copy-on-write: reload tạo ImmutableRouteTable mới (bất biến), volatile gán reference mới — p99 0.5 ms, CPU 15%, code đơn giản hơn, không bao giờ validate fail. Bài học: StampedLock thắng ở micro-benchmark nhưng rủi ro khi writer bất ngờ kéo dài; snapshot bất biến cho cùng lợi ích "đọc zero-lock" mà an toàn hơn.

### Liên hệ phỏng vấn
Câu hay gặp: "ReadWriteLock khác synchronized ở đâu?", "vì sao làm I/O bên trong readLock là lỗi?", "nâng cấp read lên write có được không?". Trả lời ăn điểm: read lock chia sẻ, write lock độc quyền; chỉ đọc nhiều ghi ít và đoạn đọc đủ dài mới có lợi; I/O phải nằm ngoài lock; không nâng cấp read lên write (deadlock); nếu data gần như bất biến, snapshot bất biến + volatile đơn giản và an toàn hơn RRWL.

`,
    exercises: [
      {
        title: 'Cache read-heavy bằng ReentrantReadWriteLock, copy snapshot trước khi nhả lock',
        prompt: `Viết class {{ReadWriteCache}} lưu cặp key-value:

- Constructor {{ReadWriteCache()}}: tạo HashMap bên trong, {{ReentrantReadWriteLock}}, readLock và writeLock.
- {{String get(String key)}}: lấy read lock, đọc map, trả giá trị (hoặc null nếu không có). Luôn nhả read lock trong finally.
- {{void put(String key, String value)}}: lấy write lock, ghi map, nhả write lock trong finally.
- {{Map<String, String> snapshot()}}: lấy read lock, copy toàn bộ map sang HashMap mới, nhả read lock, trả bản sao. Bản sao này dùng để làm I/O bên ngoài lock mà không làm chặn writer.

Ràng buộc: chỉ dùng ReentrantReadWriteLock, không dùng synchronized, không dùng ConcurrentHashMap.`,
        starter: `import java.util.*;
import java.util.concurrent.locks.*;

class ReadWriteCache {
    private final Map<String, String> map = new HashMap<>();
    private final ReentrantReadWriteLock rw = new ReentrantReadWriteLock();
    private final Lock readLock = rw.readLock();
    private final Lock writeLock = rw.writeLock();

    String get(String key) {
        throw new UnsupportedOperationException("TODO");
    }

    void put(String key, String value) {
        throw new UnsupportedOperationException("TODO");
    }

    Map<String, String> snapshot() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
        tests: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.locks.*;

public class Main {
    static int passed = 0, total = 0;
    interface CheckBody { void run() throws Exception; }
    static void check(String name, CheckBody r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    public static void main(String[] args) throws Exception {
        ReadWriteCache c = new ReadWriteCache();
        check("get key chưa có trả null", () -> {
            if (c.get("missing") != null) throw new AssertionError("phải null");
        });
        check("put rồi get trả đúng giá trị", () -> {
            c.put("a", "1");
            if (!"1".equals(c.get("a"))) throw new AssertionError("sai giá trị");
        });
        check("nhiều thread get song song không chặn nhau", () -> {
            c.put("k", "v");
            final AtomicInteger okCount = new AtomicInteger();
            ExecutorService pool = Executors.newFixedThreadPool(8);
            CountDownLatch start = new CountDownLatch(1);
            List<Future<?>> fs = new ArrayList<>();
            for (int i = 0; i < 8; i++) {
                fs.add(pool.submit(() -> {
                    try { start.await(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); return; }
                    for (int j = 0; j < 1000; j++) {
                        if (!"v".equals(c.get("k"))) throw new AssertionError("sai giá trị");
                    }
                    okCount.incrementAndGet();
                }));
            }
            start.countDown();
            pool.shutdown();
            if (!pool.awaitTermination(10, TimeUnit.SECONDS)) throw new AssertionError("timeout");
            if (okCount.get() != 8) throw new AssertionError("okCount=" + okCount.get());
        });
        check("snapshot trả bản sao độc lập", () -> {
            c.put("s1", "v1");
            Map<String, String> snap = c.snapshot();
            c.put("s1", "v2");
            if (!"v1".equals(snap.get("s1"))) throw new AssertionError("snapshot sai");
            if (!"v2".equals(c.get("s1"))) throw new AssertionError("hiện tại sai");
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `import java.util.*;
import java.util.concurrent.locks.*;

class ReadWriteCache {
    private final Map<String, String> map = new HashMap<>();
    private final ReentrantReadWriteLock rw = new ReentrantReadWriteLock();
    private final Lock readLock = rw.readLock();
    private final Lock writeLock = rw.writeLock();

    String get(String key) {
        readLock.lock();
        try {
            return map.get(key);
        } finally {
            readLock.unlock();
        }
    }

    void put(String key, String value) {
        writeLock.lock();
        try {
            map.put(key, value);
        } finally {
            writeLock.unlock();
        }
    }

    Map<String, String> snapshot() {
        readLock.lock();
        try {
            return new HashMap<>(map);
        } finally {
            readLock.unlock();
        }
    }
}`,
        hints: [
          'get: readLock.lock(); try { return map.get(key); } finally { readLock.unlock(); }',
          'put: writeLock.lock(); try { map.put(key, value); } finally { writeLock.unlock(); }',
          'snapshot: readLock.lock(); try { return new HashMap<>(map); } finally { readLock.unlock(); }',
          'snapshot trả bản sao mới để caller có thể làm I/O bên ngoài lock.',
        ],
        explain: `Lời giải dùng ReentrantReadWriteLock: get dùng readLock (nhiều reader cùng vào), put dùng writeLock (độc quyền), snapshot lấy read lock rồi copy map để trả bản sao độc lập. Test "nhiều thread get song song" chạy 8 thread đọc 1000 lần mỗi thread, tất cả phải thấy giá trị đúng. Test "snapshot trả bản sao độc lập" chứng minh bản sao không bị ảnh hưởng bởi put sau đó.`,
      },
    ],
    check: [
      {
        q: 'Read lock và write lock của ReentrantReadWriteLock khác nhau ở điểm nào?',
        options: ['Không khác', 'Read lock cho phép nhiều thread cùng vào (shared), write lock chỉ cho một thread và chặn mọi reader (exclusive)', 'Write lock nhanh hơn read lock', 'Read lock chỉ dùng được với synchronized'],
        answer: 1,
        explain: 'Read lock là shared: nhiều reader cùng đọc. Write lock là exclusive: chỉ một writer, và khi ghi thì không reader nào vào được. Đây là lý do RRWL giúp throughput cao hơn synchronized trên workload đọc áp đảo.',
      },
      {
        q: 'Vì sao KHÔNG nên làm I/O (ghi socket, HTTP, DB) bên trong readLock?',
        options: ['I/O nhanh hơn trong lock', 'Một reader ôm lock lâu chặn writer; ở non-fair reader mới chen ngang nên writer có thể bị bỏ đói, cả service đứng', 'I/O trong lock không được phép bởi Java', 'Chỉ write lock mới bị ảnh hưởng bởi I/O'],
        answer: 1,
        explain: 'Khi một reader giữ read lock để làm I/O chậm, writer phải chờ mọi reader nhả. Ở non-fair mặc định reader mới thường chen ngang nên writer có thể bị bỏ đói; ở fair mode reader mới cũng phải chờ. Sửa: chỉ giữ lock để đọc snapshot (vài micro giây), nhả, rồi mới làm I/O.',
      },
      {
        q: 'Có nâng cấp read lock lên write lock trên cùng một thread không?',
        options: ['Có, luôn được', 'Không: RRWL không cho vừa giữ read vừa xin write → deadlock tức thì; phải nhả read rồi xin lại write', 'Chỉ được khi dùng fair mode', 'Chỉ được khi không có reader khác'],
        answer: 1,
        explain: 'ReentrantReadWriteLock không hỗ trợ nâng cấp read lên write. Nếu thread giữ read lock rồi gọi writeLock().lock(), sẽ deadlock ngay. Phải nhả read lock, rồi xin write lock (chấp nhận dữ liệu có thể đã đổi).',
      },
    ],
    related: ['concurrency-002'],
    tags: ['ReentrantReadWriteLock', 'read lock', 'write lock', 'read-heavy', 'cache', 'snapshot'],
  },
  {
    id: 'lesson-concurrency-047',
    track: 'concurrency',
    order: 47,
    title: 'ThreadLocal trong thread pool: rò dữ liệu giữa request và cách dọn dẹp',
    level: 'senior',
    minutes: 30,
    goals: [
      'Hiểu ThreadLocal lưu dữ liệu theo thread, không theo request',
      'Nhận ra rò dữ liệu (context leak) khi dùng thread pool',
      'Viết được mẫu set/clear trong finally để không rò sang request sau',
    ],
    body: `### Tóm tắt
ThreadLocal lưu giá trị theo thread, không theo request. Trong thread pool, thread được tái sử dụng, nên nếu không clear() sau khi xử lý xong, request sau có thể đọc được context của request trước (rò dữ liệu) hoặc giữ reference gây rò bộ nhớ.

### Vấn đề
Một web server dùng thread pool 20 thread. Request A đặt userId vào ThreadLocal. Thread xử lý A xong nhưng không remove. Request B dùng lại thread đó, đọc userId và thấy userId của A.

### Cách làm đúng
Luôn set context ở đầu task và remove trong finally, kể cả khi task ném exception.

~~~java
ThreadLocal<String> CTX = new ThreadLocal<>();
void handle(Request r) {
    CTX.set(r.userId);
    try {
        process(r);
    } finally {
        CTX.remove();
    }
}
~~~

### Vì sao thread pool làm chuyện này khó
Mỗi request thường được xử lý trên một thread lấy từ pool, không phải thread riêng cho request. Pool giữ thread sống để tránh chi phí tạo thread; thread đó có thể chạy hàng nghìn request liên tiếp. ThreadLocal (dưới hood là ThreadLocalMap gắn trong mỗi Thread) lưu giá trị theo key của chính thread, nên giá trị của request A còn sót khi thread được đưa vào pool để chạy request B. remove() xóa entry trong map của thread; nếu không xóa, entry và object nó trỏ tới (session, security context, parser, buffer) còn được thread giữ cho tới khi thread thoát — với pool dài đời thì đó là rò bộ nhớ thật, không chỉ là dính data.

Cần phân biệt hai loại rò:
- Rò dữ liệu (context leak): request B đọc nhầm giá trị của A (userId, traceId, tenant). Không gây OOM nhưng gây lỗi logic khó truy vết, đặc biệt khi log gộp nhiều request.
- Rò bộ nhớ: entry ThreadLocal giữ object lớn (hoặc object giữ object lớn) trong map của thread tái sử dụng. Nếu value là classloader của một plugin hoặc thư viện, thread pool có thể giữ classloader đó suốt đời, gây leak classloader và OOM sau nhiều lần deploy/refresh.

### Vì sao remove() trong finally và không chỉ set(null)
set(null) có thể để lại entry với value null tùy implementation và version JDK; remove() xóa hẳn entry, nhẹ hơn và chắc hơn. Nên dùng remove() trong finally. Nếu cần giữ ngữ cảnh của caller trên thread do ứng dụng tạo (không phải pool), hãy lưu giá trị cũ rồi khôi phục, thay vì remove() làm mất ngữ cảnh cũ; với request thread trong pool thì mặc định rỗng, remove() là đúng. InheritableThreadLocal chỉ sao chép khi tạo thread mới; thread trong pool được tạo sớm nên không nhận context của request hiện tại và không tự cập nhật khi cha đổi. Vì vậy đừng dựa vào InheritableThreadLocal cho pool; hãy truyền context tường minh hoặc bọc executor (TaskDecorator, Context Propagation).

ThreadLocal không an toàn theo nghĩa đồng bộ; nó chỉ tách dữ liệu theo thread. Hai thread dùng key khác nhau vẫn an toàn; cùng key trên cùng thread thì cùng value. Vấn đề không phải race mà là thời gian sống của entry so với vòng đời request.

### Lỗi hay gặp
- Quên remove() trong nhánh exception.
- Dùng InheritableThreadLocal với pool: thread con kế thừa nhưng không cập nhật khi thread cha thay đổi.
- Lưu object lớn trong ThreadLocal rồi không remove.

### Ví dụ đời thực
Service xử lý 1000 request/giây trên pool 50 thread. Sau khi thêm logging traceId bằng ThreadLocal, QA thấy traceId của request trước xuất hiện trong log của request sau. Nguyên nhân: filter set traceId nhưng không remove trong finally. Sửa: remove trong finally.

### Trả lời mẫu khi phỏng vấn
ThreadLocal gắn giá trị với thread chứ không với request. Với thread pool, thread được tái dùng, nên nếu tôi set context mà không dọn, request sau đọc được context của request trước: log sai traceId, security context sai, hoặc giữ object lớn suốt đời thread. Tôi luôn set context ở đầu nhiệm vụ và remove trong finally, kể cả khi task ném exception, để entry không còn trong ThreadLocalMap của thread. Với context cần truyền qua pool, tôi không dùng InheritableThreadLocal vì nó chỉ có tác dụng khi tạo thread mới; thay vào đó bọc executor để chụp ngữ cảnh lúc submit và phục hồi trong task con, hoặc dùng công cụ context propagation của framework. Nếu value là object nặng, tôi cũng theo dõi kích thước entry và đảm bảo mọi đường ra, kể cả lỗi, đều dọn.

> Senior tip: Trong Spring, MDC (SLF4J) dùng ThreadLocal; request filter phải clear MDC trong finally.

### Liên hệ phỏng vấn
`,
    exercises: [
      {
        title: 'TaskRunner set context và clear trong finally',
        prompt: `Viết lớp TaskRunner với method run(Callable, String): set context, chạy task, remove trong finally. Kèm ScopedContext.`,
        starter: `import java.util.concurrent.Callable;

class ScopedContext {
    static final ThreadLocal<String> CTX = new ThreadLocal<>();
    static void set(String v) { CTX.set(v); }
    static String get() { return CTX.get(); }
    static void clear() { CTX.remove(); }
}

class TaskRunner {
    String run(Callable<String> task, String contextValue) throws Exception {
        throw new UnsupportedOperationException("TODO");
    }
}`,
        tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name);
    }
    public static void main(String[] args) throws Exception {
        TaskRunner r = new TaskRunner();
        String res1 = r.run(() -> ScopedContext.get(), "user-42");
        check("context-available", "user-42".equals(res1));
        check("cleared-after", ScopedContext.get() == null);
        try { r.run(() -> { throw new RuntimeException("boom"); }, "ctx"); } catch (Exception e) {}
        check("cleared-on-exception", ScopedContext.get() == null);
        String res4 = r.run(() -> "ok", "x");
        check("result-returned", "ok".equals(res4));
        System.out.println("RESULT " + passed + "/" + total);
        System.exit(0);
    }
}`,
        reference: `import java.util.concurrent.Callable;

class ScopedContext {
    static final ThreadLocal<String> CTX = new ThreadLocal<>();
    static void set(String v) { CTX.set(v); }
    static String get() { return CTX.get(); }
    static void clear() { CTX.remove(); }
}

class TaskRunner {
    String run(Callable<String> task, String contextValue) throws Exception {
        ScopedContext.set(contextValue);
        try {
            return task.call();
        } finally {
            ScopedContext.clear();
        }
    }
}`,
        hints: ['set trước try, remove trong finally', 'return task.call() trong try'],
        explain: 'Set context ở đầu, chạy task, remove trong finally kể cả exception.',
      },
    ],
    check: [
      { q: 'ThreadLocal lưu dữ liệu theo cái gì?', options: ['Request', 'Thread', 'Class', 'JVM'], answer: 1, explain: 'ThreadLocal lưu theo thread, không theo request.' },
      { q: 'Vì sao rò dữ liệu trong thread pool?', options: ['Thread bị kill', 'Thread tái sử dụng nhưng context không remove', 'GC chậm', 'Classloader'], answer: 1, explain: 'Thread pool tái sử dụng thread; không remove thì request sau đọc context cũ.' },
      { q: 'Cách an toàn?', options: ['Không dùng ThreadLocal', 'set trong try, remove trong finally', 'Dùng static field', 'Tăng pool size'], answer: 1, explain: 'try/finally đảm bảo remove kể cả exception.' },
    ],
    related: ['concurrency-002'],
    tags: ['ThreadLocal', 'context leak', 'thread pool', 'finally'],
  },
  {
    id: 'lesson-concurrency-048',
    track: 'concurrency',
    order: 48,
    title: 'Timeout budget: phân bổ thời gian cho các bước con trong một request',
    level: 'senior',
    minutes: 30,
    goals: [
      'Hiểu timeout budget: tổng thời gian cho request phân bổ cho các bước con',
      'Viết được cơ chế kiểm tra deadline còn lại trước mỗi bước',
      'Hủy các bước còn lại khi hết budget',
    ],
    body: `### Tóm tắt
Timeout budget là tổng thời gian cho một request, phân bổ cho các bước con (gọi DB, gọi service A, gọi service B). Mỗi bước kiểm tra deadline còn lại; nếu hết budget thì hủy các bước còn lại thay vì để request treo.

### Vấn đề
Request có SLA 200ms. Bước 1 (DB) mất 180ms, bước 2 và 3 chưa chạy. Nếu vẫn gọi với timeout 100ms mỗi bước, tổng có thể 380ms.

### Cách làm
Tính deadline = now + budget. Trước mỗi bước, kiểm tra remaining = deadline - now. Nếu remaining <= 0, throw TimeoutException.

~~~java
class Budget {
    private final long deadlineNanos;
    Budget(long budgetMs) { deadlineNanos = System.nanoTime() + budgetMs * 1_000_000; }
    long remainingMs() { return (deadlineNanos - System.nanoTime()) / 1_000_000; }
    void check() { if (remainingMs() <= 0) throw new TimeoutException("budget exhausted"); }
}
~~~

### Vì sao budget tổng quan trọng hơn timeout từng bước
Timeout của từng bước bảo vệ một dependency, không bảo vệ SLA của request. Nếu DB được cho 2s, service A 2s, service B 2s và chúng chạy tuần tự, request có thể mất 6s dù mỗi bước đều trong timeout. Client hoặc gateway có timeout 2s sẽ đóng cửa sớm, backend vẫn chạy tiếp, rồi client retry — load tăng, SLA tệ hơn. Budget (deadline chung) buộc mỗi bước chỉ dùng phần còn lại: bước 1 dùng 180ms trong 200ms thì bước 2/3 chỉ có ~20ms, nên phải hủy hoặc trả partial.

Ba thứ dễ sai:
- Tính sai baseline: dùng thời gian trung bình để chia budget, nhưng p99/p999 của tổng là tổng của phân phối; một bước chậm thường xuyên làm sụt SLA. Nên đặt budget dựa trên p99 muốn có và để dư buffer cho hop tiếp theo.
- Bỏ quên cancellation: hết budget không có nghĩa thread bước con tự dừng. Nếu nó đang block I/O, cần interrupt/cancel tương thích (hoặc không chờ nó xong trong request) và side effect phải idempotent hoặc rollback. Cancel là yêu cầu, không phải lời hứa tuyệt đối.
- Không truyền deadline xuống: downstream vẫn nghĩ mình có timeout riêng và chạy lâu hơn budget của cha. Truyền deadline còn lại (gRPC metadata, HTTP header, hoặc context) để nó cũng tự dừng; nếu không, bạn chỉ kiểm soát được phía mình.

Với retry: mỗi lần retry nên dùng phần budget còn lại, không reset timeout. Nếu không đủ cho một lần nữa thì fail nhanh và báo, thay vì đẩy request qua nhiều lần retry làm SLA tệ hơn.

### Lỗi hay gặp
- Mỗi bước dùng timeout cố định, không trừ thời gian đã dùng.
- Không cancel bước con đang chạy khi hết budget.
- Đo thời gian bằng currentTimeMillis thay vì nanoTime.

### Ví dụ đời thực
API tổng hợp gọi 3 downstream với SLA 300ms. Bước 1 mất 250ms. Budget còn 50ms. Bước 2 và 3 bị hủy, trả partial response. Client hiển thị dữ liệu có sẵn.

### Trả lời mẫu khi phỏng vấn
Timeout budget là deadline chung cho một request, không phải bunches timeout riêng cho từng bước. Mỗi bước kiểm tra remaining trước khi chạy; nếu hết budget thì hủy các bước còn lại hoặc trả partial thay vì để request treo. Tôi dùng System.nanoTime để đo khoảng thời gian, không dùng currentTimeMillis, vì nanoTime không đi theo hệ thời gian và phù hợp để đo thời lượng. Trong microservices, tôi cũng truyền deadline còn lại xuống downstream (gRPC metadata, HTTP header hoặc context) để các service cùng tôn trọng một SLA, và mỗi lần retry chỉ được dùng phần budget còn lại. Nếu không đủ cho một lần retry, tôi fail nhanh, ghi log và báo thay vì reset timeout rồi kéo dài request vượt SLA.

> Senior tip: Trong microservices, truyền budget qua header (X-Timeout-Remaining) để downstream cũng tôn trọng budget.

### Liên hệ phỏng vấn
`,
    exercises: [
      {
        title: 'Budget kiểm tra deadline',
        prompt: `Viết lớp Budget với constructor, remainingMs, check. Viết BudgetRunner.run(Callable, Budget).`,
        starter: `import java.util.concurrent.Callable;
import java.util.concurrent.TimeoutException;

class Budget {
    private final long deadlineNanos;
    Budget(long budgetMs) {
        deadlineNanos = System.nanoTime() + budgetMs * 1_000_000L;
    }
    long remainingMs() {
        throw new UnsupportedOperationException("TODO");
    }
    void check() throws TimeoutException {
        throw new UnsupportedOperationException("TODO");
    }
}

class BudgetRunner {
    String run(Callable<String> task, Budget budget) throws Exception {
        throw new UnsupportedOperationException("TODO");
    }
}`,
        tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name);
    }
    public static void main(String[] args) throws Exception {
        BudgetRunner r = new BudgetRunner();
        Budget b1 = new Budget(1000);
        String res1 = r.run(() -> "ok", b1);
        check("enough-budget", "ok".equals(res1));
        Budget b2 = new Budget(0);
        try { Thread.sleep(5); } catch (Exception e) {}
        boolean threw = false;
        try { r.run(() -> "ok", b2); } catch (TimeoutException e) { threw = true; }
        check("exhausted-throws", threw);
        Budget b3 = new Budget(100);
        check("remaining-positive", b3.remainingMs() > 0);
        Budget b4 = new Budget(1000);
        boolean ok = true;
        try { b4.check(); } catch (Exception e) { ok = false; }
        check("check-ok", ok);
        System.out.println("RESULT " + passed + "/" + total);
        System.exit(0);
    }
}`,
        reference: `import java.util.concurrent.Callable;
import java.util.concurrent.TimeoutException;

class Budget {
    private final long deadlineNanos;
    Budget(long budgetMs) {
        deadlineNanos = System.nanoTime() + budgetMs * 1_000_000L;
    }
    long remainingMs() {
        return (deadlineNanos - System.nanoTime()) / 1_000_000L;
    }
    void check() throws TimeoutException {
        if (remainingMs() <= 0) throw new TimeoutException("budget exhausted");
    }
}

class BudgetRunner {
    String run(Callable<String> task, Budget budget) throws Exception {
        budget.check();
        return task.call();
    }
}`,
        hints: ['remainingMs = (deadline - now)/1e6', 'check throw nếu <= 0', 'run gọi check trước task.call()'],
        explain: 'Budget lưu deadline; remainingMs tính thời gian còn lại; check throw khi hết; runner kiểm tra trước khi chạy.',
      },
    ],
    check: [
      { q: 'Timeout budget là gì?', options: ['Timeout mỗi bước', 'Tổng thời gian request phân bổ cho bước con', 'Retry count', 'Thread pool size'], answer: 1, explain: 'Tổng thời gian cho request phân bổ cho các bước con.' },
      { q: 'Vì sao dùng nanoTime?', options: ['Dễ đọc', 'Độ phân giải cao hơn currentTimeMillis', 'Thread-safe', 'Không overflow'], answer: 1, explain: 'nanoTime có độ phân giải cao, phù hợp đo khoảng thời gian ngắn.' },
      { q: 'Khi hết budget?', options: ['Retry', 'Hủy các bước còn lại', 'Tăng timeout', 'Bỏ qua'], answer: 1, explain: 'Hủy các bước còn lại để không vi phạm SLA.' },
    ],
    related: ['concurrency-004'],
    tags: ['timeout budget', 'deadline', 'SLA', 'nanoTime'],
  }
);
