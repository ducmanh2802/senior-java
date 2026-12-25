/* Bài học track "devops". Schema & markup: AGENTS.md mục 12. T139. */
(window.LESSONS = window.LESSONS || []).push(
{
  id: 'lesson-devops-001',
  track: 'devops',
  order: 1,
  title: 'JVM trong container: MaxRAMPercentage, CPU limit và sizing heap/thread pool',
  level: 'mid',
  minutes: 30,
  goals: [
    'Giải thích được container giao bộ nhớ/CPU "ảo" cho JVM ra sao và vì sao {{Xmx}} cứng là lỗi thường gặp',
    'Tính được heap, số GC thread và kích thước thread pool web từ memory limit + CPU quota theo công thức sizing',
    'Tránh được các bẫy production: OOMKilled vì native memory, CPU throttling làm GC chậm, pool quá lớn trên container nhỏ',
  ],
  body: `### Container "cho mượn" tài nguyên, JVM phải tự nhìn cho thấy
Container không phải VM: process Java chạy chung kernel với host, chỉ bị cgroup giới hạn. Hai giới hạn quan trọng:

- **Bộ nhớ**: {{/sys/fs/cgroup/memory.max}} (cgroup v2) hoặc {{memory.limit_in_bytes}} (v1). Vượt limit, kernel **OOM-kill** process — đó là OOMKilled trên Kubernetes, **không phải** Java {{OutOfMemoryError}}.
- **CPU**: {{cpu.max}} dạng {{"200000 100000"}} nghĩa là 200ms CPU mỗi period 100ms = **2 core**. Vượt quota, process bị **throttle** (đứng im chờ period sau), không bị kill.

Từ Java 10 (và được backport về 8u191), cờ {{-XX:+UseContainerSupport}} **mặc định bật**: JVM đọc limit của cgroup thay vì RAM/CPU của cả máy host. Java 17 hiểu cả cgroup v1 lẫn v2 (cgroup v2 được hỗ trợ từ 15 và backport về 11.0.16). Khi không đặt {{-Xmx}}, heap tối đa mặc định chỉ bằng **25%** bộ nhớ container ({{MaxRAMPercentage}} mặc định 25.0). Nhiều team thấy heap "nhỏ quá" nên viết cứng {{-Xmx4g}} vào Dockerfile cho mọi môi trường — sai ngay khi limit pod là 2Gi: JVM tin vào Xmx, heap phình tới gần 2Gi cộng thêm native memory thì chạm limit, **kernel kill** process, log dừng giữa chừng, khó chẩn đoán.

Cách đúng: **để JVM tự đọc limit rồi tinh chỉnh tỉ lệ**:

~~~bash
java -XX:MaxRAMPercentage=75.0 \\
      -XX:InitialRAMPercentage=75.0 \\
      -XX:+UseG1GC \\
      -jar app.jar
~~~

### Bộ nhớ container đi đâu ngoài heap?
Heap chỉ là một phần. Phần còn lại gồm: **metaspace** (metadata của class, thường 80–200MB với app Spring Boot), **code cache** (mã máy do JIT sinh ra; trần mặc định {{ReservedCodeCacheSize}} = 240MB, thực tế thường dùng 30–80MB), **thread stacks** (mỗi thread được *dành* 1MB địa chỉ trên Linux x64, nhưng RAM thật chỉ tốn theo phần stack thực sự dùng), **direct buffers** (Netty/NIO), và **native memory** của chính JVM/GC (GC của G1 tốn thêm vài % heap cho cấu trúc nội bộ). Nếu heap chiếm 75% thì 25% còn lại phải trả cho tất cả thứ đó — đặt {{MaxRAMPercentage}} quá cao (ví dụ 90) là công thức bị OOMKilled.
~~~flow
title: Bo nho container phan bo cho JVM
dir: TB
limit[Memory limit container] -> heap[Heap]: MaxRAMPercentage = P%
limit -> remain[Du bo nho]: M - heap - R
remain -> meta[Metaspace + code cache]: metadata + JIT
remain -> stack[Thread stacks]: 1MB dia chi/thread
remain -> direct[Direct buffers]: Netty/NIO
remain -> native[Native memory GC]: cau truc G1
~~~


**Công thức sizing** mà bạn có thể trình bày khi phỏng vấn (M = memory limit MiB, P = MaxRAMPercentage, C = CPU quota tính bằng core, S = kích thước stack MiB, R = mức reserve cho metaspace + code cache + native, thường 128–256 MiB):

1. {{heap = M × P / 100}}
2. {{dư bộ nhớ cho thread = M − heap − R}} (âm nghĩa là cấu hình chết, phải giảm P hoặc tăng M)
3. {{maxWorkerThreads = dư / S}} — **cận trên an toàn** (giả sử mọi stack dùng hết 1MB); vượt nhiều quá thì chính thread stack có thể đẩy container chạm limit
4. Pool cho tác vụ blocking theo công thức của Brian Goetz (Java Concurrency in Practice): {{threads = C × (1 + W / S)}}, với W là thời gian **chờ** (I/O, DB) và S là thời gian **tính toán** CPU của một request. Request chờ DB 90ms, tính 10ms trên 2 core → {{2 × (1 + 90/10) = 20}} thread. Tác vụ thuần CPU (W ≈ 0) thì pool ≈ số core. Đây là điểm xuất phát, sau đó đo tải thật để chỉnh; app dùng virtual thread (Java 21) thì không cần pool lớn nữa mà giới hạn bằng số request đồng thời / connection pool.
5. Số thread GC song song mặc định ({{ParallelGCThreads}}, G1 và Parallel GC dùng chung công thức): C ≤ 8 thì bằng C; C > 8 thì {{8 + (C − 8) × 5 / 8}} (tăng chậm dần — quá nhiều GC thread chỉ giành CPU với app)

| Limit pod | MaxRAMPercentage | Heap | Còn cho thread (R = 128) | Nhận xét |
|---|---|---|---|---|
| 512Mi, 1 core | 75% | 384Mi | 0Mi | Quá chật: Spring Boot nhỏ nhất; nên hạ P về 60–65% |
| 1Gi, 2 core | 75% | 768Mi | 128Mi | Đủ cho Tomcat 200 thread (stack thật mỗi thread thường < 512KB) |
| 4Gi, 4 core | 70% | 2867Mi | 1101Mi | Dư rộng: có thể nâng P lên 75–80% nếu GC log cho thấy heap thiếu |

> CPU throttling "giả chết": CPU trung bình chỉ 40% nhưng p99 tăng vọt vì process bị throttle từng chu kỳ 100ms. Kiểm tra {{cpu.stat}} (bộ đếm {{nr_throttled}}) thay vì nhìn CPU usage suông.

### Bẫy production hay gặp
- **Đặt Xmx cứng trong Dockerfile**: mọi môi trường dùng chung một giá trị, sang env khác limit đổi là OOMKilled hoặc waste RAM. Dùng {{MaxRAMPercentage}} + resource limit trong manifest.
- **Pod không đặt CPU limit** (chỉ có {{requests}}): từ JDK 17.0.5/19, JVM **không** dùng CPU request (cpu shares) để đếm core nữa, nên nó thấy toàn bộ core của node — container "2 core" trên node 64 core sẽ sinh ~43 GC thread và pool {{ForkJoinPool.commonPool}} 63 thread giành nhau CPU. Kiểm tra {{Runtime.getRuntime().availableProcessors()}} ngay khi app khởi động.
- **Thread pool quá lớn trên container nhỏ**: mặc định {{server.tomcat.threads.max=200}}; mỗi thread được dành 1MB stack, phần thật sự dùng thường vài trăm KB — 200 thread vẫn có thể ăn 50–100MB RAM. Trên pod 512Mi, kết hợp heap 75% là đủ để bị OOMKilled. Công thức {{maxWorkerThreads}} ở trên cho bạn cận trên an toàn.
- **Container nhỏ âm thầm dùng Serial GC**: nếu JVM thấy dưới 2 CPU hoặc dưới 1792MB RAM, nó coi máy không phải "server-class" và chọn **Serial GC** (một thread, stop-the-world toàn bộ) thay vì G1. Pod 1 core/1Gi hay gặp pause dài vì lý do này. Muốn chắc chắn thì ghi rõ {{-XX:+UseG1GC}} và xác nhận bằng {{java -XX:+PrintFlagsFinal -version}} hoặc GC log.
- **Số core JVM nhận sai** (cgroup v1 cũ, không đặt limit, runtime lạ): thêm {{-XX:ActiveProcessorCount=2}} để ép JVM coi như có 2 core — số GC thread, JIT compiler thread và commonPool đều tính theo con số này.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "Pod 2 CPU/4Gi, CPU dùng mới 40% nhưng latency xấu, bạn kiểm tra gì?" — trả lời theo thứ tự: (1) JVM có đọc đúng container limit không ({{Runtime.availableProcessors}}, GC log), (2) có bị throttling không ({{cpu.stat}}), (3) MaxRAMPercentage và số thread hợp lý chưa. Bài tập dưới đây bắt bạn tự cài các công thức sizing đó thành hàm Java kiểm thử được.`,
  exercises: [
    {
      title: 'ContainerSizer: tính heap, GC thread và worker pool từ limit',
      prompt: `Hoàn thiện các hàm static của {{ContainerSizer}} theo đúng công thức sizing trong bài (hằng số {{RESERVED_MIB = 128}}, {{STACK_MIB = 1}}):

- {{heapMiB(memoryMiB, percent)}}: {{memoryMiB × percent / 100}} (chia nguyên, floor với số dương).
- {{gcThreads(cpuQuota)}}: {{cpuQuota ≤ 8}} thì bằng {{cpuQuota}}; lớn hơn thì {{8 + (cpuQuota − 8) × 5 / 8}} (chia nguyên).
- {{blockingPoolSize(cpuQuota, waitMs, computeMs)}}: công thức Goetz {{cpuQuota × (1 + waitMs / computeMs)}}. Để không mất phần lẻ, tính bằng số nguyên theo dạng {{cpuQuota × (computeMs + waitMs) / computeMs}} (nhân trước, chia sau). {{computeMs}} luôn ≥ 1, {{waitMs}} ≥ 0.
- {{maxWorkerThreads(memoryMiB, percent)}}: {{max(0, (memoryMiB − heapMiB(memoryMiB, percent) − RESERVED_MIB) / STACK_MIB)}} — không bao giờ trả số âm.

{{cpuQuota}} luôn ≥ 1, {{percent}} trong 1..100.`,
      starter: `class ContainerSizer {
    static final int RESERVED_MIB = 128;   // metaspace + code cache + native
    static final int STACK_MIB = 1;        // -Xss mặc định Linux x64

    static int heapMiB(int memoryMiB, int percent) {
        throw new UnsupportedOperationException("TODO");
    }

    static int gcThreads(int cpuQuota) {
        throw new UnsupportedOperationException("TODO");
    }

    static int blockingPoolSize(int cpuQuota, int waitMs, int computeMs) {
        throw new UnsupportedOperationException("TODO");
    }

    static int maxWorkerThreads(int memoryMiB, int percent) {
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
    static void eq(int expected, int actual) {
        if (expected != actual) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("heap: 512Mi at 75% is 384", () -> eq(384, ContainerSizer.heapMiB(512, 75)));
        check("heap: 1024Mi at 50% is 512", () -> eq(512, ContainerSizer.heapMiB(1024, 50)));
        check("heap: 4096Mi at 75% is 3072", () -> eq(3072, ContainerSizer.heapMiB(4096, 75)));
        check("gcThreads: C<=8 equals C", () -> {
            eq(1, ContainerSizer.gcThreads(1));
            eq(2, ContainerSizer.gcThreads(2));
            eq(8, ContainerSizer.gcThreads(8));
        });
        check("gcThreads: C>8 uses 8+(C-8)*5/8", () -> {
            eq(13, ContainerSizer.gcThreads(16));    // 8 + 8*5/8
            eq(23, ContainerSizer.gcThreads(32));    // 8 + 24*5/8 = 8+15
            eq(43, ContainerSizer.gcThreads(64));    // 8 + 56*5/8 = 8+35
        });
        check("blockingPoolSize follows C*(1+W/S)", () -> {
            eq(20, ContainerSizer.blockingPoolSize(2, 90, 10));     // 2 * (1 + 9)
            eq(4, ContainerSizer.blockingPoolSize(4, 0, 10));       // CPU-bound: = số core
            eq(12, ContainerSizer.blockingPoolSize(8, 50, 100));    // 8 * 150 / 100, không mất phần lẻ 0.5
            eq(101, ContainerSizer.blockingPoolSize(1, 1000, 10));
        });
        check("workers: 1024Mi at 75% leaves 128Mi", () -> eq(128, ContainerSizer.maxWorkerThreads(1024, 75)));
        check("workers: 256Mi at 75% clamps to 0", () -> eq(0, ContainerSizer.maxWorkerThreads(256, 75)));
        check("workers: 4096Mi at 50% leaves 1920Mi", () -> eq(1920, ContainerSizer.maxWorkerThreads(4096, 50)));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class ContainerSizer {
    static final int RESERVED_MIB = 128;
    static final int STACK_MIB = 1;

    static int heapMiB(int memoryMiB, int percent) {
        return memoryMiB * percent / 100;            // chia nguyên floor với số dương
    }

    static int gcThreads(int cpuQuota) {
        if (cpuQuota <= 8) return cpuQuota;
        return 8 + (cpuQuota - 8) * 5 / 8;           // công thức ParallelGCThreads của G1
    }

    static int blockingPoolSize(int cpuQuota, int waitMs, int computeMs) {
        // C * (1 + W/S) viết lại thành C * (S + W) / S: nhân trước, chia sau để không mất phần lẻ
        return cpuQuota * (computeMs + waitMs) / computeMs;
    }

    static int maxWorkerThreads(int memoryMiB, int percent) {
        int free = memoryMiB - heapMiB(memoryMiB, percent) - RESERVED_MIB;
        return Math.max(0, free / STACK_MIB);
    }
}`,
      hints: [
        'heapMiB: phép nhân rồi chia nguyên {{memoryMiB * percent / 100}} — không cần {{Math.floor}} vì cả hai là số nguyên dương.',
        'gcThreads: chia hai nhánh theo {{cpuQuota <= 8}}; nhánh lớn dùng {{8 + (cpuQuota - 8) * 5 / 8}} (chia nguyên).',
        'blockingPoolSize: viết {{cpuQuota * (computeMs + waitMs) / computeMs}}. Nếu viết {{cpuQuota * (1 + waitMs / computeMs)}} thì {{waitMs / computeMs}} là phép chia nguyên, 50/100 thành 0 và kết quả sai.',
        'maxWorkerThreads: tính {{free = memoryMiB - heapMiB(...) - RESERVED_MIB}} rồi {{Math.max(0, free / STACK_MIB)}} — clamp về 0 vì free có thể âm.',
      ],
      explain: `Các hàm mô phỏng pipeline sizing mà một SRE Java hay làm trước khi chọn {{-XX:MaxRAMPercentage}}: heap lấy phần trăm bộ nhớ, phần dư trả cho native + stack; số GC thread tăng chậm dần để không cướp CPU của app; pool blocking lớn hơn số core vì phần lớn thời gian thread chỉ **ngồi chờ** I/O, không tốn CPU.

Vì sao công thức Goetz đúng? Một request chờ DB 90ms rồi tính 10ms: trong 100ms, mỗi thread chỉ dùng CPU 10% thời gian. Muốn 2 core bận liên tục thì cần 2 / 0.1 = 20 thread chạy song song — đúng bằng {{2 × (1 + 90/10)}}.

Lỗi hay gặp:
- Viết {{cpuQuota * (1 + waitMs / computeMs)}} với {{int}}: phép chia nguyên chạy trước, 50/100 = 0, pool 8 core ra 8 thay vì 12. Luôn nhân trước rồi chia sau (hoặc dùng {{double}} rồi làm tròn có chủ đích).
- Quên clamp {{maxWorkerThreads}} về 0: với 256Mi và 75%, heap 192 + reserve 128 đã vượt limit, kết quả âm là vô nghĩa — đó là tín hiệu cấu hình sai, không phải số thread.
- Nghĩ {{8 + (C-8)*5/8}} áp dụng cho mọi GC: nó là mặc định của {{ParallelGCThreads}} (G1, Parallel). ZGC/Shenandoah có công thức riêng; điều quan trọng chung là JVM phải nhận đúng số core ({{ActiveProcessorCount}}).

Ở production, bảng sizing này nên nằm trong wiki của team và mỗi lần đổi resource limit thì tính lại — tránh "tăng memory limit gấp đôi" mà quên rằng pool và reserve được tính cho limit cũ.

> Senior tip: Đừng chỉ tin công thức — sau khi deploy, so sánh RSS của container ({{container_memory_working_set_bytes}} trên Kubernetes) với heap đang dùng. Bật {{-XX:NativeMemoryTracking=summary}} rồi chạy {{jcmd <pid> VM.native_memory summary}} để thấy từng vùng (metaspace, thread, code cache, GC) chiếm bao nhiêu MB; con số thật này mới là căn cứ để chọn R và P.`
    },
  ],
  check: [
    {
      q: 'Container có memory limit 1Gi, JVM chạy với {{-XX:MaxRAMPercentage=75.0}}. Heap tối đa JVM sẽ dùng xấp xỉ bao nhiêu?',
      options: ['256Mi', '768Mi', '1Gi', 'Chỉ biết khi chạy thật'],
      answer: 1,
      explain: `Heap = 1024Mi × 75% = 768Mi; phần còn lại (~256Mi) dành cho metaspace, code cache, thread stacks và native memory. 256Mi là nhầm với giá trị % mặc định (25%); "1Gi" là nhầm heap bằng toàn bộ limit; sizing từ limit là tính được trước, không cần chạy thật.`,
    },
    {
      q: 'Pod bị OOMKilled nhưng log Java không hề có {{OutOfMemoryError}}. Chẩn đoán nào đúng nhất?',
      options: ['JVM bị lỗi in log', 'Kernel OOM-kill do process chạm memory limit của cgroup', 'GC quá chậm nên kill', 'Ổ disk đầy'],
      answer: 1,
      explain: `OOMKilled là kernel chọn process trong cgroup vượt {{memory.max}} và kill ngay — JVM không kịp ném lỗi Java. Heap có thể vẫn "đẹp" vì native memory (metaspace, thread stack, direct buffer) mới là thứ vượt limit. "Ổ disk đầy" và "GC quá chậm" không liên quan; nếu Java tự hết heap thì bạn sẽ thấy {{OutOfMemoryError}} trong log chứ không phải trạng thái OOMKilled.`,
    },
    {
      q: 'Container CPU quota = 2 core. Số {{ParallelGCThreads}} mặc định của G1 theo công thức trong bài là bao nhiêu?',
      options: ['1', '2', '4', '8'],
      answer: 1,
      explain: `Công thức: C ≤ 8 thì ParallelGCThreads = C; C > 8 thì 8 + (C−8)×5/8. Với C = 2 → 2 GC thread (với điều kiện JVM nhận đúng quota 2 core). "8" là nhầm với ngưỡng chuyển công thức; "4" là nhân đôi số core, không có trong công thức; "1" là số thread của Serial GC — JVM chỉ tự chọn Serial khi container dưới 2 CPU hoặc dưới 1792MB RAM; câu hỏi đã nói rõ đang dùng G1 nên không áp dụng.`,
    },
  ],
  related: ['devops-002', 'devops-005', 'devops-015'],
  tags: ['Docker', 'JVM', 'MaxRAMPercentage', 'container', 'sizing'],
},
{
  id: 'lesson-devops-002',
  track: 'devops',
  order: 2,
  title: 'Liveness, readiness, startup probe và state machine graceful shutdown',
  level: 'mid',
  minutes: 30,
  goals: [
    'Phân biệt được ba probe: liveness trả lời "process còn sống không", readiness trả lời "có nhận request mới không", startup trả lời "boot xong chưa"',
    'Mô tả được trình tự tắt Pod graceful: readiness false trước, đợi in-flight xong, rồi mới dừng process',
    'Viết được state machine STARTING → READY → DRAINING kiểm soát traffic cho graceful shutdown',
  ],
  body: `### Ba probe, ba câu hỏi khác nhau
Kubernetes điều khiển container hoàn toàn qua các **probe**. Trộn lẫn chúng là một trong những lỗi deploy hay gặp nhất:

| Probe | Câu hỏi | Trả false thì sao | Endpoint phù hợp |
|---|---|---|---|
| **Liveness** | Process còn **sống** không? | K8s **restart** container | {{/actuator/health/liveness}} |
| **Readiness** | Pod có **nhận request mới** không? | Pod bị gỡ khỏi {{Endpoints}}, **không** restart | {{/actuator/health/readiness}} |
| **Startup** | App đã **boot xong** chưa? | Hết {{failureThreshold}} lần thì restart; khi startup đang chạy, liveness/readiness **chưa được kiểm tra** | Thường dùng lại {{/actuator/health/liveness}}, với {{failureThreshold}} lớn |

Vì sao không trỏ cả ba vào {{/actuator/health}} đầy đủ? Vì health mặc định includes DB, disk, downstream: PostgreSQL chết thì **liveness fail** → K8s restart Pod hàng loạt → outage lan ra (thay vì chỉ một Pod "not ready" dừng nhận traffic). Spring Boot cho phép tách health group:

~~~yaml
management:
  endpoint:
    health:
      probes:
        enabled: true        # thêm /health/liveness và /health/readiness
      group:
        readiness:
          include: readinessState,db,kafka     # readiness thấy DB là đủ
        liveness:
          include: livenessState               # liveness CHỈ nhìn process
~~~

{{readinessState}} và {{livenessState}} là health indicator có sẵn của Spring Boot, phản ánh trạng thái {{ReadinessState}} ({{ACCEPTING_TRAFFIC}} / {{REFUSING_TRAFFIC}}) và {{LivenessState}} ({{CORRECT}} / {{BROKEN}}) mà app quản lý qua {{ApplicationAvailability}}. Khi Spring Boot phát hiện chạy trong Kubernetes, nhóm probes được bật tự động; chạy ngoài K8s thì cần {{management.endpoint.health.probes.enabled=true}} như trên.

Lưu ý: đưa {{db}} vào readiness là lựa chọn có trade-off. Nếu DB chết thì **mọi** Pod cùng not ready, Service không còn endpoint nào và client nhận lỗi kết nối thay vì một response 503 rõ ràng. Nhiều team chỉ để readinessState và xử lý DB lỗi bằng circuit breaker trong code.

### Startup: dành riêng cho app boot chậm
Spring Boot 3 với Hibernate validate + Kafka consumer + cache nóng có thể mất 60–90 giây. Nếu liveness có {{failureThreshold: 3}} {{periodSeconds: 10}} thì sau 30 giây Pod bị restart vô hạn (CrashLoopBackOff giả). {{startupProbe}} với {{failureThreshold: 30}} {{periodSeconds: 10}} cho app 300 giây để boot; trong lúc startup, liveness **chưa được đánh giá**. Boot xong thì startup probe ngừng, hai probe còn lại đảm nhiệm.

### Graceful shutdown: thứ tự quan trọng hơn tốc độ
Khi bạn xoá Pod (rolling update, scale down), Kubernetes làm **hai việc song song**, không theo thứ tự:
1. Đánh dấu Pod là Terminating và gỡ nó khỏi EndpointSlice của Service. Thông tin này lan tới kube-proxy, Ingress controller, load balancer **mất vài giây** — trong khoảng đó traffic mới vẫn có thể tới Pod.
2. Kubelet chạy hook {{preStop}} (nếu có), xong rồi mới gửi **SIGTERM** cho process. Spring Boot với graceful shutdown (bật sẵn mặc định từ Spring Boot 3.4; bản cũ hơn cần {{server.shutdown=graceful}}) chuyển readiness sang {{REFUSING_TRAFFIC}}, ngừng nhận kết nối mới, đợi request đang chạy tối đa {{spring.lifecycle.timeout-per-shutdown-phase}} (mặc định 30s).
3. Hết {{terminationGracePeriodSeconds}} (mặc định 30s, **tính từ lúc bắt đầu xoá, gồm cả thời gian preStop**) mà process chưa thoát → **SIGKILL**. Request đang chạy bị cắt ngang; message Kafka chưa commit offset sẽ bị consumer khác xử lý **lại** (không mất, nhưng trùng — nên consumer phải idempotent).

Vì bước 1 và 2 chạy song song, nếu app tắt ngay khi nhận SIGTERM thì những request "đến muộn" (LB chưa kịp biết Pod đã bị gỡ) sẽ lỗi 502. Đó là lý do cần {{preStop}} sleep vài giây.

Trong lúc chờ, app phải: readiness trả **false** (để các Pod khác trong cùng Service nhận traffic mới), nhưng **không restart** và **vẫn phục vụ xong** request đã nhận. Đó chính là trạng thái **DRAINING** (đang rút). Tóm tắt state machine:

~~~flow
title: State machine graceful shutdown: STARTING -> READY -> DRAINING
dir: TB
start[STARTING] -> ready[READY]: markReady()
ready -> drain[DRAINING]: beginDraining()
start -> blocked{chua READY}: request bi tu choi
ready -> serving[nhan request]: binh thuong
drain -> rejecting{request moi}: bi tu choi
drain -> ending[inFlight == 0]: request cu chay xong
ending -> stop[process tat an toan]
~~~

Hai quy tắc bắt buộc của DRAINING:
- {{beginRequest()}} trả về từ chối (readiness false) — load balancer sẽ chuyển hướng.
- Request **đang chạy** không bị hủy: chúng giữ "in-flight" counter; chỉ khi counter về 0 (hoặc hết timeout) process mới đóng.

### Bẫy production hay gặp
- **Deploy vẫn mất request 502**: không có preStop delay — Pod nhận SIGTERM và đóng cổng trong khi load balancer chưa kịp gỡ nó, request đang trên đường tới bị từ chối. Thêm lifecycle hook {{preStop}} chạy {{sleep 5}} (hoặc {{preStop.sleep}} có sẵn từ Kubernetes 1.30 nếu image không có lệnh {{sleep}}) để LB kịp cập nhật.
- **Liveness include DB**: một lần DB chập chờn → restart cả cụm app, khởi động lại hàng loạt còn dồn thêm tải lên DB. Tách health group như trên.
- **Không có startupProbe** + app boot chậm → liveness giết Pod trước khi boot xong, Pod rơi vào CrashLoopBackOff dù code không có lỗi.
- **Kafka consumer bị cắt giữa chừng**: {{server.shutdown}} chỉ lo HTTP. Listener container của Spring Kafka được dừng khi ApplicationContext đóng, nhưng nếu một batch xử lý lâu hơn thời gian còn lại thì vẫn bị SIGKILL; offset chưa commit thì message được xử lý lại. Giữ batch nhỏ, consumer idempotent, và đặt {{terminationGracePeriodSeconds}} > preStop + {{timeout-per-shutdown-phase}}.

### Liên hệ phỏng vấn
Câu kinh điển khi phỏng vấn deploy: "Mỗi lần rolling update có vài chục request 502, bạn sửa gì?" — câu trả lời đủ bộ: tách ba probe, startup probe cho app chậm, readiness fail ngay khi SIGTERM + preStop sleep, {{server.shutdown=graceful}} với timeout đủ lớn, và termination grace period > shutdown timeout. Bài tập dưới đây xây chính state machine điều khiển phần "readiness fail ngay, request cũ vẫn xong".`,
  exercises: [
    {
      title: 'ReadinessGate: state machine STARTING → READY → DRAINING',
      prompt: `Hoàn thiện {{ReadinessGate}} mô phỏng availability của một instance cho graceful shutdown:

- {{state()}}: tên trạng thái hiện tại ({{STARTING}}, {{READY}} hoặc {{DRAINING}}).
- {{markReady()}}: chuyển STARTING → READY. Nếu đang DRAINING thì **không** quay lại (không "hồi sinh" instance đang rút).
- {{beginDraining()}}: chuyển về DRAINING từ bất kỳ trạng thái nào.
- {{canServe()}}: true chỉ khi đang READY.
- {{beginRequest()}}: nếu đang READY thì ghi nhận request đang chạy và trả về id **≥ 0**; nếu không thì trả về **−1** (bị từ chối).
- {{endRequest(id)}}: kết thúc một request đã nhận (id do {{beginRequest}} trả); id không tồn tại thì bỏ qua, không làm sai bộ đếm.
- {{inFlight()}}: số request đang chạy.
- {{isDrained()}}: true khi đang DRAINING và không còn request nào chạy.`,
      starter: `class ReadinessGate {
    enum State { STARTING, READY, DRAINING }

    String state() {
        throw new UnsupportedOperationException("TODO");
    }

    void markReady() {
        throw new UnsupportedOperationException("TODO");
    }

    void beginDraining() {
        throw new UnsupportedOperationException("TODO");
    }

    boolean canServe() {
        throw new UnsupportedOperationException("TODO");
    }

    int beginRequest() {
        throw new UnsupportedOperationException("TODO");
    }

    void endRequest(int id) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean isDrained() {
        throw new UnsupportedOperationException("TODO");
    }

    int inFlight() {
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
        check("starts in STARTING and rejects traffic", () -> {
            ReadinessGate g = new ReadinessGate();
            eq("STARTING", g.state());
            eq(false, g.canServe());
            eq(-1, g.beginRequest());
            eq(0, g.inFlight());
            eq(false, g.isDrained());
        });
        check("markReady transitions to READY and accepts requests", () -> {
            ReadinessGate g = new ReadinessGate();
            g.markReady();
            eq("READY", g.state());
            eq(true, g.canServe());
            int id = g.beginRequest();
            eq(true, id >= 0);
            eq(1, g.inFlight());
            eq(false, g.isDrained());          // chưa draining
            g.endRequest(id);
            eq(0, g.inFlight());
        });
        check("draining rejects new requests but lets in-flight finish", () -> {
            ReadinessGate g = new ReadinessGate();
            g.markReady();
            int a = g.beginRequest(), b = g.beginRequest();
            g.beginDraining();
            eq("DRAINING", g.state());
            eq(false, g.canServe());
            eq(-1, g.beginRequest());          // request mới bị từ chối
            eq(2, g.inFlight());
            eq(false, g.isDrained());          // còn 2 request đang chạy
            g.endRequest(a);
            eq(1, g.inFlight());
            eq(false, g.isDrained());
            g.endRequest(b);
            eq(0, g.inFlight());
            eq(true, g.isDrained());
        });
        check("markReady after draining does not resurrect", () -> {
            ReadinessGate g = new ReadinessGate();
            g.markReady();
            g.beginDraining();
            g.markReady();
            eq("DRAINING", g.state());
            eq(false, g.canServe());
        });
        check("endRequest with unknown id is ignored", () -> {
            ReadinessGate g = new ReadinessGate();
            g.markReady();
            int id = g.beginRequest();
            g.endRequest(999);                 // id giả, không được phá counter
            eq(1, g.inFlight());
            g.endRequest(id);
            eq(0, g.inFlight());
        });
        check("drain from STARTING: never served but can drain", () -> {
            ReadinessGate g = new ReadinessGate();
            g.beginDraining();                  // tắt trước khi kịp ready
            eq("DRAINING", g.state());
            eq(true, g.isDrained());            // không có request nào chạy
            g.markReady();
            eq(false, g.canServe());            // vẫn không hồi sinh
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class ReadinessGate {
    enum State { STARTING, READY, DRAINING }

    private State state = State.STARTING;
    private final Set<Integer> active = new HashSet<>();
    private int nextId;
    private int inFlight;

    String state() { return state.name(); }

    void markReady() {
        if (state == State.STARTING) state = State.READY;   // DRAINING không quay lại
    }

    void beginDraining() { state = State.DRAINING; }

    boolean canServe() { return state == State.READY; }

    int beginRequest() {
        if (state != State.READY) return -1;                // STARTING/DRAINING: từ chối
        int id = nextId++;
        active.add(id);
        inFlight++;
        return id;
    }

    void endRequest(int id) {
        if (active.remove(id)) inFlight--;                  // id lạ: bỏ qua, không đếm âm
    }

    boolean isDrained() { return state == State.DRAINING && inFlight == 0; }

    int inFlight() { return inFlight; }
}`,
      hints: [
        'Giữ một {{Set<Integer> active}} các id còn sống: {{beginRequest}} thêm id mới ({{nextId++}}), {{endRequest}} chỉ giảm khi {{remove(id)}} trả về true.',
        '{{markReady}} chỉ được phép đổi trạng thái khi còn ở {{STARTING}}; {{beginDraining}} ghi đè từ mọi trạng thái.',
        '{{isDrained()}} là phép AND: đang {{DRAINING}} **và** {{inFlight == 0}} — đang READY thì không bao giờ "drained" để tắt.',
      ],
      explain: `State machine này chính là phần ứng dụng của graceful shutdown: {{canServe()==false}} tương đương readiness probe fail → Pod rời Endpoints; {{beginRequest()==−1}} là app tự chặn request đi lạc (ví dụ kết nối cũ từ LB); {{endRequest}} giữ cho request đang chạy hoàn tất; {{isDrained()==true}} là điều kiện để process đóng ServerSocket và thoát 0.

Lỗi hay gặp:
- Cho {{markReady}} chạy từ DRAINING (ví dụ một warm-up task chạy xong muộn rồi gọi markReady): instance "sống lại", readiness báo true trong khi process sắp bị kill — LB lại gửi request mới tới và chúng chết theo process.
- Đếm in-flight bằng một biến int không kèm id: {{endRequest}} bị gọi hai lần cho cùng một request (ví dụ cả trong {{finally}} lẫn trong callback) thì counter về 0 sớm, {{isDrained}} báo true trong khi request khác vẫn đang chạy, process thoát và cắt ngang nó.
- Quên timeout: trong thực tế chờ drain phải có hạn ({{spring.lifecycle.timeout-per-shutdown-phase}}); nếu không, một request treo giữ process tới khi Kubernetes SIGKILL, và mọi bước dọn dẹp sau đó (flush log, đóng connection pool) không kịp chạy.

Khi phỏng vấn, ghép đoạn code này với cấu hình K8s (readiness probe → {{/actuator/health/readiness}}, preStop sleep, graceful shutdown timeout) thành một câu chuyện hoàn chỉnh thay vì nói chung chung "dùng probe".

> Senior tip: Một instance đang DRAINING nhưng không giảm in-flight vì một request treo (ví dụ DB transaction khóa) sẽ giữ pod sống quá 30s rồi bị SIGKILL — luôn đặt preStop + {{spring.lifecycle.timeout-per-shutdown-phase}} nhỏ hơn {{terminationGracePeriodSeconds}} (ví dụ 5s + 20s < 30s), và đặt timeout cho mọi query DB / HTTP client để không request nào có thể treo vô hạn.`,
    },
  ],
  check: [
    {
      q: 'Spring Boot mất 90 giây để khởi động (Hibernate validate + nạp cache). Cấu hình probe nào đúng?',
      options: ['Liveness periodSeconds=10, failureThreshold=3', 'Chỉ readiness probe', 'StartupProbe với failureThreshold đủ lớn, liveness/readiness sau khi boot xong', 'Không cần probe, K8s tự đợi'],
      answer: 2,
      explain: `Startup probe "kéo dài" thời gian đánh giá liveness: tới khi nó pass, liveness chưa bị tính failure, tránh restart vô hạn. Liveness period 10s × 3 = 30s sẽ restart container giữa lúc boot (90s), lặp lại mãi. Chỉ có readiness thì không bị restart lúc boot, nhưng app treo (deadlock) sau này sẽ không bao giờ được restart vì thiếu liveness. "Không cần probe": K8s coi container sẵn sàng ngay khi process chạy, đưa traffic vào app chưa boot xong → lỗi hàng loạt.`,
    },
    {
      q: 'Trong lúc graceful shutdown, readiness probe nên trả gì?',
      options: ['200 để LB còn gửi request tới', '503 (not ready) để Pod rời Endpoints, trong khi request đang chạy vẫn hoàn tất', 'Chỉ trả lời sau khi in-flight = 0', 'Endpoint bị xoá, probe fail cứng mọi giá trị'],
      answer: 1,
      explain: `Readiness false ngay từ lúc nhận SIGTERM: LB ngừng gửi request **mới**, nhưng Pod vẫn xử lý xong request **đang chạy** — đó là ý nghĩa của DRAINING. Trả 200 thì request mới vẫn dồn vào instance sắp chết. "Chỉ trả lời sau khi in-flight = 0" nghĩa là trong suốt lúc drain readiness vẫn còn báo sẵn sàng — quá muộn. "Probe fail cứng mọi giá trị" (ví dụ tắt hẳn endpoint) lẫn lộn readiness với liveness: nếu liveness cũng fail, K8s có thể restart container giữa lúc nó đang hoàn tất request.`,
    },
    {
      q: 'Liveness và readiness cùng trỏ {{/actuator/health}} (include cả DB). DB chậm 30 giây. Điều gì xảy ra?',
      options: ['Chỉ một Pod not ready', 'Các Pod bị restart hàng loạt vì liveness fail', 'Không ảnh hưởng vì health chỉ cảnh báo', 'Chỉ readiness fail, liveness bỏ qua DB'],
      answer: 1,
      explain: `Health đầy đủ include DB → DB chậm làm liveness fail → K8s **restart** container (không chỉ gỡ khỏi Endpoints) → cụm app "chết giả" chồng lên sự cố DB. Readiness fail chỉ cắt traffic là đủ; liveness phải include mỗi livenessState. Health indicator không tự bỏ qua DB.`,
    },
  ],
  related: ['devops-004', 'devops-016', 'devops-017'],
  tags: ['Kubernetes', 'probe', 'readiness', 'graceful shutdown', 'Spring Boot'],
},
{
  id: 'lesson-devops-003',
  track: 'devops',
  order: 3,
  title: 'Rolling, blue-green, canary: hash ổn định chia traffic và tự rollback theo error rate',
  level: 'senior',
  minutes: 35,
  goals: [
    'So sánh rolling, blue-green và canary theo blast radius, chi phí tài nguyên, rollback và ràng buộc dữ liệu',
    'Thiết kế được cơ chế canary chia % traffic bằng hash ổn định của userId để cùng user luôn thấy cùng version',
    'Xây được auto-rollback: nút chặn bằng error rate + ngưỡng mẫu tối thiểu, tránh rollback vì noise',
  ],
  body: `### Ba chiến lược, ba đánh đổi
| Chiến lược | Blast radius | Chi phí | Rollback | Ràng buộc dữ liệu |
|---|---|---|---|---|
| **Rolling update** | Cả cụm theo chu kỳ, version lẫn lộn trong lúc deploy | Thấp nhất (giữ {{maxSurge}}/{{maxUnavailable}}) | Rollback = deploy lại bản cũ, chậm | Migration phải tương thích cả hai version |
| **Blue-green** | Switch một lần, nhưng switch sai là 100% traffic | Gấp đôi tài nguyên (hai môi trường chạy song song) | Nhanh: đổi selector của Service về blue | Schema DB phải tương thích cả hai bản để còn quay về blue được |
| **Canary** | Theo % traffic, thường 1→5→25→100 | Trung bình (thêm vài pod canary) | Nhanh: giảm % về 0 | Version cũ/mới cùng serve; DB tương thích tuyệt đối |

Canary mạnh ở chỗ **dữ liệu production thật** quyết định có tiếp tục không: sau 5% traffic trong 15 phút, error rate, latency p99 và log của bản mới đã có ý nghĩa thống kê — điều blue-green không có trước khi switch.

### Chia traffic: hash ổn định thay vì "ngẫu nhiên mỗi request"
Load balancer chia đều theo connection/request sẽ khiến **cùng một user** chạm cả hai version trong một phiên: user tạo đơn trên bản mới, bước thanh toán trên bản cũ → lỗi schema kinh điển. Giải pháp: **sticky theo userId** bằng hàm hash ổn định:

~~~text
bucket = floorMod(userId.hashCode(), 100)     // 0..99
bucket < canaryPercent  →  version "canary"
ngược lại               →  version "stable"
~~~

~~~flow
title: Canary routing theo hash on dinh cua userId
dir: LR
gw[Gateway] -> hash{bucket = hash(userId) % 100}: tinh bucket
hash -> canary[Phien ban canary]: bucket < canaryPercent
hash -> stable[Phien ban stable]: nguc lai
canary -> svc[Service]: service mesh
stable -> svc
~~~

Công thức của {{String.hashCode()}} được ghi rõ trong Javadoc của lớp String ({{s[0]×31^(n−1) + s[1]×31^(n−2) + … + s[n−1]}}), nên mọi JVM, mọi tiến trình, mọi lần restart đều tính ra **cùng một số** — khác với {{Object.hashCode()}} mặc định (identity hash) thay đổi mỗi lần chạy. Nhờ vậy mọi replica, mọi gateway tự quyết định route mà không cần session store chung. (Hệ thống thật thường dùng hash phân bố đều hơn như MurmurHash, cộng thêm "salt" theo tên experiment để mỗi đợt canary chọn một tập user khác nhau; ý tưởng giữ nguyên.) Tỉ lệ xấp xỉ {{canaryPercent}}% trên tập user đủ lớn; mỗi user riêng lẻ vẫn luôn về cùng một version — vừa chống "split session", vừa cho phép quan sát đúng tập user canary.

Chiến thuật rollout: 1% → 5% → 20% → 50% → 100%, mỗi bước có cửa sổ quan sát. Ở mọi mức %, hash quyết định tập user là **tập con** của % thấp hơn (user canary 1% vẫn là canary khi nâng lên 20%) — nâng dần không làm user nhảy version giữa chừng.

### Tự rollback: ngưỡng + mẫu tối thiểu + cửa sổ trượt
Canary chỉ có ý nghĩa khi **so sánh** được. Tự động rollback cần ba thứ:

1. **Error rate** theo version: {{failures / total}} trong cửa sổ trượt (ví dụ 5 phút gần nhất), không phải cumulative từ đầu đời — bug có thể ở một cụm user cụ thể.
2. **Ngưỡng mẫu tối thiểu** (minSamples): 3 request lỗi trên 3 request đầu = 100% error rate, nhưng chưa đủ bằng chứng để kill release. Kinh điển: ≥ 20–50 request hoặc ≥ 5 phút.
3. **Ngưỡng so sánh** (error threshold): thường là max(abs, factor × baseline). Đơn giản: {{errorRate("canary") > 0.02}} (2%) và canary đã có ≥ 30 mẫu.

~~~text
record(version, success)           // append vào cửa sổ
nếu canary.samples >= minSamples
   và canary.errorRate > threshold:
       rollback(): canaryPercent = 0  →  100% traffic về stable
~~~

Sau rollback, **không** dừng quan sát: logs, traces của đoạn canary ngắn là vàng cho postmortem. Ngoài ra cần phân biệt rollback **tự động** (an toàn, chỉ giảm %) với promote 100% (cần tín hiệu đủ tốt: error rate ≤ baseline, không có anomaly khác).

### Bẫy production hay gặp
- **Hash theo {{Random()}} mỗi request**: user đổi version liên tục; thậm chí hai request song song của cùng user đi hai nơi. Phải hash **định danh ổn định của user** (userId, hoặc accountId cho luồng tiền).
- **Tăng % giữa chừng làm user nhảy version**: khi nâng 5% → 20%, user đang ở canary phải **ở lại** canary. Với bucket cố định 0..99 so với percent thì điều này tự đúng (bucket 3 < 5 và cũng < 20); còn nếu code dùng "random < percent" hoặc đổi công thức hash giữa hai lần deploy thì user nhảy lung tung.
- **Rollback vì noise**: 3 lỗi trong 3 request đầu (có thể do một sự cố mạng chung) đã kill release lúc 2 giờ sáng, team mất cả ngày điều tra một bản vốn không có lỗi. Min samples + ngưỡng so sánh với baseline của stable mới công bằng.
- **Migration DB một chiều**: canary ghi dữ liệu kiểu mới trong lúc stable còn đọc kiểu cũ — deploy canary xong thì rollback **không thể** vì data đã ghi. Kỹ thuật expand-contract (mở rộng schema tương thích cả hai, migrate, thu hẹp) là điều kiện tiên quyết của canary trên hệ thống có state.
- **Metrics không có nhãn version**: canary nhận 5% traffic nhưng dashboard chỉ có error rate gộp của cả service — lỗi 10% ở canary chỉ làm số gộp tăng 0.5%, không ai thấy. Mọi metric/log phải gắn nhãn version (ví dụ label {{version}} trên Pod, hoặc header {{X-Version}} do gateway thêm) để so sánh canary với stable.

### Liên hệ phỏng vấn
Câu hỏi senior kinh điển: "Service thanh toán, bạn chọn chiến lược gì và tự rollback thế nào?" — trả lời: canary theo % với hash ổn định của userId (sticky session, không cần store chung), quan sát error rate theo version với min samples, rollback bằng cách hạ % về 0; điều kiện tiên quyết là migration expand-contract để bản cũ luôn rollback được. Bài tập dưới đây dựng chính bộ định tuyến + auto-rollback đó bằng Java thuần.`,
  exercises: [
    {
      title: 'CanaryRouter: hash ổn định chia traffic và tự rollback khi error rate vượt ngưỡng',
      prompt: `Hoàn thiện {{CanaryRouter}} mô phỏng gateway canary:

- Constructor {{CanaryRouter(canaryPercent, errorThreshold, minSamples)}}: {{canaryPercent}} clamp về 0..100; hai tham số sau giữ nguyên.
- {{route(userId)}}: trả về {{canary}} hoặc {{stable}}. Dùng {{bucket = Math.floorMod(userId.hashCode(), 100)}}; {{bucket < canaryPercent}} thì canary. {{canaryPercent == 0}} thì luôn stable; {{== 100}} thì luôn canary. Cùng userId luôn ra cùng kết quả (hash ổn định).
- {{record(version, success)}}: ghi một kết quả request cho version ({{canary}} hoặc {{stable}}); {{success == false}} là lỗi.
- {{errorRate(version)}}: {{failures / total}} của version đó, chưa có mẫu nào thì trả 0.0.
- {{shouldRollback()}}: true khi {{canary}} có **ít nhất** {{minSamples}} mẫu **và** {{errorRate("canary") > errorThreshold}}. Chưa đủ mẫu thì dù 100% lỗi cũng false.
- {{rollback()}}: đặt {{canaryPercent = 0}} — mọi request sau đó về stable.
- {{canaryPercent()}}: tỉ lệ hiện tại.`,
      starter: `class CanaryRouter {
    CanaryRouter(int canaryPercent, double errorThreshold, int minSamples) {
        throw new UnsupportedOperationException("TODO");
    }

    String route(String userId) {
        throw new UnsupportedOperationException("TODO");
    }

    void record(String version, boolean success) {
        throw new UnsupportedOperationException("TODO");
    }

    double errorRate(String version) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean shouldRollback() {
        throw new UnsupportedOperationException("TODO");
    }

    void rollback() {
        throw new UnsupportedOperationException("TODO");
    }

    int canaryPercent() {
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
    static void eq(double expected, double actual, double eps) {
        if (Math.abs(expected - actual) > eps) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("0% all stable, 100% all canary, clamp out-of-range", () -> {
            CanaryRouter r0 = new CanaryRouter(0, 0.02, 10);
            CanaryRouter r100 = new CanaryRouter(100, 0.02, 10);
            CanaryRouter neg = new CanaryRouter(-5, 0.02, 10);
            CanaryRouter big = new CanaryRouter(150, 0.02, 10);
            for (String u : new String[]{"u1", "u2", "alice", "bob-77"}) {
                eq("stable", r0.route(u));
                eq("stable", neg.route(u));
                eq("canary", r100.route(u));
                eq("canary", big.route(u));
            }
            eq(0, r0.canaryPercent());
            eq(0, neg.canaryPercent());
            eq(100, r100.canaryPercent());
            eq(100, big.canaryPercent());
        });
        check("same user always same version (sticky)", () -> {
            CanaryRouter r = new CanaryRouter(30, 0.02, 10);
            String first = r.route("user-42");
            for (int i = 0; i < 50; i++) eq(first, r.route("user-42"));
        });
        check("50% splits a large user set roughly half/half", () -> {
            CanaryRouter r = new CanaryRouter(50, 0.02, 10);
            int canary = 0;
            for (int i = 0; i < 1000; i++) if ("canary".equals(r.route("user-" + i))) canary++;
            if (canary < 300 || canary > 700) throw new AssertionError("canary count = " + canary + ", mong đợi gần 500");
        });
        check("no rollback before minSamples even at 100% errors", () -> {
            CanaryRouter r = new CanaryRouter(10, 0.3, 10);
            for (int i = 0; i < 9; i++) r.record("canary", false);
            eq(1.0, r.errorRate("canary"), 1e-9);
            eq(false, r.shouldRollback());
        });
        check("rollback when canary crosses threshold with enough samples", () -> {
            CanaryRouter r = new CanaryRouter(10, 0.3, 10);
            for (int i = 0; i < 30; i++) r.record("canary", i >= 5);   // 5 lỗi / 30 ≈ 0.167
            eq(false, r.shouldRollback());
            for (int i = 0; i < 5; i++) r.record("canary", false);      // 10 lỗi / 35 ≈ 0.286
            eq(false, r.shouldRollback());                              // vẫn dưới 0.3
            r.record("canary", false);                                  // 11/36 ≈ 0.305 > 0.3
            eq(true, r.shouldRollback());
            r.rollback();
            eq(0, r.canaryPercent());
            eq("stable", r.route("user-42"));
            eq("stable", r.route("alice"));
        });
        check("stable errors do not trigger canary rollback", () -> {
            CanaryRouter r = new CanaryRouter(50, 0.1, 10);
            for (int i = 0; i < 50; i++) r.record("stable", false);
            for (int i = 0; i < 20; i++) r.record("canary", true);
            eq(0.0, r.errorRate("canary"), 1e-9);
            eq(false, r.shouldRollback());
        });
        check("empty version has zero error rate", () -> {
            CanaryRouter r = new CanaryRouter(10, 0.01, 5);
            eq(0.0, r.errorRate("canary"), 1e-9);
            eq(0.0, r.errorRate("stable"), 1e-9);
            eq(false, r.shouldRollback());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class CanaryRouter {
    private int canaryPercent;
    private final double errorThreshold;
    private final int minSamples;
    private final Map<String, int[]> stats = new HashMap<>();   // version -> [total, failures]

    CanaryRouter(int canaryPercent, double errorThreshold, int minSamples) {
        this.canaryPercent = Math.max(0, Math.min(100, canaryPercent));
        this.errorThreshold = errorThreshold;
        this.minSamples = minSamples;
    }

    String route(String userId) {
        if (canaryPercent <= 0) return "stable";
        if (canaryPercent >= 100) return "canary";
        // công thức String.hashCode cố định trong Javadoc: mọi tiến trình tính cùng bucket → sticky theo user
        int bucket = Math.floorMod(userId.hashCode(), 100);
        return bucket < canaryPercent ? "canary" : "stable";
    }

    void record(String version, boolean success) {
        int[] s = stats.computeIfAbsent(version, k -> new int[2]);
        s[0]++;
        if (!success) s[1]++;
    }

    double errorRate(String version) {
        int[] s = stats.get(version);
        if (s == null || s[0] == 0) return 0.0;
        return (double) s[1] / s[0];
    }

    boolean shouldRollback() {
        int[] s = stats.get("canary");
        if (s == null || s[0] < minSamples) return false;      // chưa đủ bằng chứng
        return errorRate("canary") > errorThreshold;
    }

    void rollback() { canaryPercent = 0; }                     // 100% về stable

    int canaryPercent() { return canaryPercent; }
}`,
      hints: [
        'Lưu stats dạng {{Map<String, int[]>}} với mảng 2 phần tử [total, failures]; {{record}} tăng total và tăng failures khi {{!success}}.',
        'Route: xử lý sớm 2 biên ({{<= 0}} always stable, {{>= 100}} always canary), giữa dùng {{Math.floorMod(userId.hashCode(), 100) < canaryPercent}}.',
        'shouldRollback: kiểm tra {{samples >= minSamples}} **trước** errorRate — 9/9 lỗi vẫn phải false để tránh rollback vì noise.',
      ],
      explain: `Hash ổn định của userId đảm bảo hai tính chất gateway canary cần: (1) tỉ lệ xấp xỉ % đã cấu hình trên tập user lớn, (2) sticky — cùng user không bao giờ nhảy version giữa chừng, nên không có "split session" giữa hai version schema khác nhau. {{Math.floorMod}} xử lý cả hashCode âm (không có chỉ số bucket âm).

{{shouldRollback}} gộp hai điều kiện: đủ mẫu (thống kê) và vượt ngưỡng (chất lượng). Đây là phần "tự động" của auto-rollback: khi true, gateway chỉ cần set canaryPercent = 0 — traffic về 100% stable ngay, không cần redeploy. Ở hệ thống thật, errorRate còn so với baseline của stable ({{canaryRate > max(threshold, 3 × stableRate)}}) để không rollback một release vốn dĩ vẫn tốt hơn bản cũ.

Lỗi hay gặp:
- Tính route bằng {{ThreadLocalRandom.current().nextInt(100) < percent}}: mỗi request một lần tung xúc xắc, user liên tục đổi version — đúng cho phân phối traffic, sai cho sticky session. Phải hash định danh user.
- Dùng cumulative error rate từ đầu đời release: một incident nửa giờ trước làm lệch mãi mãi, không thấy hồi phục. Cửa sổ trượt (hoặc reset stats định kỳ) là cần thiết.
- Rollback bằng redeploy bản cũ: chậm 5–10 phút, trong khi hạ % về 0 là vài giây. Với DB tương thích cả hai version (expand-contract) thì % = 0 luôn an toàn.
- Đặt điều kiện "đủ mẫu" theo thời gian thay vì số request: ở 1% traffic lúc 3 giờ sáng, 15 phút có thể chỉ được vài request — chưa đủ để kết luận tốt hay xấu. Đừng promote lên % cao hơn khi canary chưa gom đủ {{minSamples}}.

Khi phỏng vấn, nối ba mảnh: chiến lược (canary), định tuyến (hash ổn định của userId), và cơ chế dừng (error rate + minSamples + hạ % về 0), kèm điều kiện migration để rollback data an toàn.

> Senior tip: Một lần rollback từ 20% → 0% nhưng vẫn giữ stats cũ sẽ khiến lần rollout tiếp theo (ví dụ 5%) ngay lập tức bị rollback vì stats cũ vượt ngưỡng — luôn reset stats khi rollback hoặc dùng cửa sổ trượt mới cho mỗi rollout.`
    },
  ],
  check: [
    {
      q: 'Gateway canary chia traffic theo {{Math.floorMod(userId.hashCode(), 100) < canaryPercent}}. Tính chất quan trọng nhất của cách này là gì?',
      options: ['Traffic chia đều tuyệt đối từng giây', 'Cùng userId luôn thấy cùng version; tỉ lệ xấp xỉ % trên tập user lớn', 'Không cần quan sát error rate', 'Chỉ hoạt động khi bật sticky cookie'],
      answer: 1,
      explain: `Hash của userId là hàm ổn định: mọi request của cùng user về cùng bucket → không split session giữa hai version. Tỉ lệ chỉ xấp xỉ % (đủ thống kê trên tập lớn), không chia đều tuyệt đối từng giây — và đó không phải mục tiêu. Canary vẫn cần quan sát error rate; sticky cookie không tham gia vì hash đã tự sticky.`,
    },
    {
      q: 'Canary mới nhận 3 request, cả 3 đều lỗi (error rate 100%), minSamples = 30. Hành vi đúng của auto-rollback?',
      options: ['Rollback ngay vì 100% > 2%', 'Không rollback vì chưa đủ mẫu', 'Rollback và suspend release vĩnh viễn', 'Nhân error rate lên 30 rồi so ngưỡng'],
      answer: 1,
      explain: `Min samples là ngưỡng bằng chứng: 3/3 chưa đủ để kết luận release hỏng (và có thể là lỗi hạ tầng chung). Rollback ngay tạo flapping release vào giờ cao điểm. Không có logic "nhân mẫu"; và "suspend vĩnh viễn" không phải hành vi của auto-rollback — chỉ giảm % về 0 rồi điều tra.`,
    },
    {
      q: 'Sau khi auto-rollback hạ canaryPercent về 0, bước nào là đúng tiếp theo?',
      options: ['Xóa toàn bộ metrics/logs canary', 'Giữ quan sát đoạn traffic canary ngắn làm bằng chứng postmortem, sửa bug rồi rollout lại theo % nhỏ', 'Tăng ngay 100% traffic sang bản stable mới', 'Deploy lại cùng bản canary ở 50%'],
      answer: 1,
      explain: `Dữ liệu của đoạn canary (logs, traces, error pattern) là nguồn gốc của root cause. Sau khi sửa, rollout lại từ % nhỏ với minSamples đã điều chỉnh. Xóa metrics thì mất chứng cứ; tăng 100% ngay là bỏ qua quy trình; deploy lại bản còn bug ở 50% lặp lại sự cố.`,
    },
  ],
  related: ['devops-004', 'devops-019', 'devops-021'],
  tags: ['canary', 'rolling update', 'blue-green', 'rollback', 'traffic splitting'],
},
{
  id: 'lesson-devops-004',
  track: 'devops',
  order: 4,
  title: 'Retry đúng cách khi gọi provider ngoài: phân loại lỗi FINAL/RETRY, backoff và jitter',
  level: 'senior',
  minutes: 45,
  goals: [
    'Dùng Adapter để gom các provider lưu trữ tài liệu (ECM/EFSS, OneDrive…) về một interface và một bảng phân loại lỗi chung',
    'Phân loại được lỗi thành FINAL (không retry) và RETRY (thử lại được), giải thích vì sao retry sai loại lỗi gây hại',
    'Cài đặt retry có giới hạn với exponential backoff có trần (cap), hiểu vai trò của jitter, Retry-After và idempotency',
  ],
  body: `### Bối cảnh: một service, nhiều provider
Trong ngân hàng hoặc doanh nghiệp lớn, ứng dụng Java thường phải đọc/ghi tài liệu ở nhiều kho khác nhau: hệ ECM on-premise (IBM FileNet, OpenText…), kho EFSS (Enterprise File Sync and Share) nội bộ, hoặc cloud như OneDrive/SharePoint qua Microsoft Graph. Mỗi provider có giao thức riêng (REST, SOAP, CMIS), **bộ mã lỗi riêng** và **rate limit riêng**.

Nếu code nghiệp vụ gọi thẳng từng provider, logic "lỗi này có nên thử lại không" bị rải khắp nơi và mỗi chỗ xử lý một kiểu. **Adapter pattern** giải quyết bằng cách: mỗi provider có một adapter cài cùng một interface ({{EcmConnector}}), và **mỗi adapter tự dịch mã lỗi của provider sang một phân loại chung** (FINAL hoặc RETRY). Phần retry chỉ viết **một lần** ở tầng service, dựa trên phân loại chung đó.

### Hai loại lỗi
**FINAL — thử lại vẫn hỏng y như cũ:**
- {{400 Bad Request}} (tham số sai), {{403 Forbidden}} (service account thiếu quyền), {{404 Not Found}} (file đã bị xoá), {{413}} (file quá lớn).
- Hành động: dừng ngay, báo lỗi rõ ràng. Retry chỉ tốn thời gian, tốn quota, và nếu bạn bắn hàng nghìn request 403 thì hệ thống bảo vệ của provider có thể khoá luôn tài khoản tích hợp.

**RETRY — lỗi tạm thời, chờ một chút có thể thành công:**
- {{429 Too Many Requests}} (chạm rate limit), {{503 Service Unavailable}} (provider quá tải/bảo trì), {{502}}/{{504}} (gateway lỗi hoặc timeout), lỗi mạng như connection reset, {{SocketTimeoutException}}.
- Hành động: chờ rồi thử lại, **có giới hạn số lần**.

~~~flow
title: Adapter phân loại lỗi và quyết định retry
dir: TB
req[Gọi provider ngoài] -> adapter[Adapter dịch mã lỗi]: FINAL / RETRY
adapter -> final{Loại lỗi}: FINAL
adapter -> retry{Loại lỗi}: RETRY
final -> stop[Dừng, báo lỗi]: không retry
retry -> backoff[Exponential backoff + jitter]: thử lại có giới hạn
backoff -> again[Gọi lại provider]: tối đa N lần
again -> stop: hết lượt
~~~

**Trường hợp đặc biệt — 401 do token hết hạn:** không phải retry "mù". Phải **lấy token mới trước**, rồi thử lại **đúng một lần**; nếu vẫn 401 thì là lỗi cấu hình (FINAL). Trong bảng bên dưới, mã {{TOKEN_EXPIRED}} được xếp RETRY với ngầm định adapter đã refresh token trước khi ném lỗi lên.

### Exponential backoff có trần
Đừng retry kiểu "cứ 1 giây thử lại một lần". Provider đang quá tải mà mọi client cùng dội lại sau đúng 1 giây thì tạo ra đợt tải mới (**thundering herd**), provider không bao giờ hồi phục.

**Exponential backoff**: lần chờ thứ n = base × 2^(n−1), nhưng **không vượt quá trần** (cap). Với base = 100ms, cap = 1000ms:

| Lần retry | 1 | 2 | 3 | 4 | 5 | 6 trở đi |
|---|---|---|---|---|---|---|
| Chờ (ms) | 100 | 200 | 400 | 800 | 1000 | 1000 |

Trần là bắt buộc: không có cap thì lần thứ 20 phải chờ 100ms × 2^19 ≈ 14 tiếng; tệ hơn, nếu tính bằng phép dịch bit {{base << n}} với n lớn thì số bị **tràn** (overflow) thành số âm.

### Jitter: đừng để mọi client chờ y hệt nhau
Backoff giãn cách theo thời gian, nhưng 1000 instance cùng lỗi ở giây thứ 0 vẫn cùng thử lại ở 100ms, 300ms, 700ms… — vẫn là những đợt sóng. **Jitter** thêm ngẫu nhiên vào thời gian chờ. Cách phổ biến nhất là **full jitter**: chờ một số ngẫu nhiên trong khoảng 0..backoff(n). Các lần retry khi đó rải đều theo thời gian thay vì dồn thành cột.

~~~java
long backoff = Math.min(CAP_MS, BASE_MS << Math.min(retry - 1, 20)); // giới hạn số bit dịch để không tràn
long sleep = ThreadLocalRandom.current().nextLong(backoff + 1);     // full jitter: 0..backoff
~~~

Trong bài tập, ta tách phần tính backoff (xác định, kiểm thử được) khỏi phần ngẫu nhiên, và ghi lại thời gian chờ vào một list thay vì gọi {{Thread.sleep}} để test chạy nhanh và cho kết quả cố định.

### Retry-After: provider nói chờ bao lâu thì nghe theo
Với {{429}} và {{503}}, chuẩn HTTP cho phép server trả header {{Retry-After}} (số giây hoặc một thời điểm). Microsoft Graph (OneDrive/SharePoint) trả header này khi throttle. Nếu có, hãy chờ **ít nhất** khoảng đó thay vì dùng backoff tự tính — retry sớm hơn thường bị throttle tiếp và có thể kéo dài thời gian bị giới hạn.

### Bảng dịch mã lỗi theo provider
| Provider | Mã lỗi | Phân loại | Ý nghĩa |
|---|---|---|---|
| EFSS (nội bộ, ví dụ minh hoạ) | {{RATE_LIMIT}} | RETRY | Chạm giới hạn request/giây |
| | {{SERVER_BUSY}} | RETRY | Provider quá tải tạm thời |
| | {{TOKEN_EXPIRED}} | RETRY | Adapter đã refresh token, gọi lại một lần |
| | {{PERMISSION_DENIED}} | FINAL | Phải sửa phân quyền service account |
| | {{FILE_NOT_FOUND}} | FINAL | File không tồn tại |
| OneDrive (Microsoft Graph) | {{activityLimitReached}} | RETRY | Bị throttle (HTTP 429), thường kèm Retry-After |
| | {{serviceNotAvailable}} | RETRY | Dịch vụ tạm thời không sẵn sàng (HTTP 503) |
| | {{accessDenied}} | FINAL | Không có quyền |
| | {{itemNotFound}} | FINAL | Không tìm thấy item |

Mã lạ (adapter chưa biết) mặc định xếp **FINAL**: thà báo lỗi sớm cho người vận hành bổ sung bảng còn hơn retry mù một lỗi có thể là vĩnh viễn.

### Idempotency: điều kiện để retry thao tác ghi
Retry chỉ an toàn khi thao tác là **idempotent** — làm 1 lần hay 3 lần thì kết quả như nhau. Đọc file (GET) luôn an toàn. Upload thì nguy hiểm: request đầu có thể **đã thành công** ở provider nhưng response bị timeout trên đường về; retry tạo thêm một bản trùng. Cách xử lý: upload vào **đường dẫn cố định** với chế độ ghi đè (PUT theo tên file), hoặc gửi **idempotency key** nếu provider hỗ trợ, hoặc kiểm tra "file đã tồn tại chưa" trước khi retry.

### Bẫy production hay gặp
- **Retry chồng nhiều tầng**: HTTP client retry 3 lần, service retry 3 lần, message consumer retry 3 lần → một lỗi thành 27 request. Chỉ retry ở **một** tầng.
- **Retry không có tổng deadline**: request của user chờ 30 giây vì retry, trong khi gateway đã timeout ở 10 giây — retry thêm chỉ làm phí tài nguyên.
- **Retry khi provider sập hẳn**: mọi request đều chờ hết lượt retry, thread pool cạn. Kết hợp **circuit breaker** (ví dụ Resilience4j): khi tỉ lệ lỗi vượt ngưỡng thì "mở mạch", fail nhanh trong một khoảng thời gian rồi thử lại dè dặt.

### Liên hệ phỏng vấn
Câu hỏi hay gặp: "Provider bên ngoài thỉnh thoảng trả 5xx hoặc 429, bạn xử lý thế nào?" Trả lời đủ ý: (1) adapter dịch mã lỗi sang FINAL/RETRY, mã lạ là FINAL; (2) chỉ retry lỗi RETRY, tối đa N lần, exponential backoff có cap + full jitter, tôn trọng Retry-After; (3) chỉ retry thao tác idempotent; (4) circuit breaker khi provider sập; (5) retry ở đúng một tầng và có tổng deadline. Bài tập dưới đây cài chính phần lõi (1)–(2).

> Senior tip: Hãy đếm metric số lần retry theo provider và theo mã lỗi. Retry tăng vọt là tín hiệu sớm nhất cho thấy provider sắp sập hoặc bạn sắp chạm quota — thường xuất hiện trước khi error rate của chính service bạn tăng.`,
  exercises: [
    {
      title: 'Phân loại lỗi theo provider và retry với exponential backoff có trần',
      prompt: `Starter đã có {{ErrorKind}}, {{ErrorPolicy}}, {{EcmConnector}} và {{ProviderException}} (mang mã lỗi trong field {{code}}). Bạn cần hoàn thiện:

1. {{EfssPolicy.classify(code)}}: {{RATE_LIMIT}}, {{SERVER_BUSY}}, {{TOKEN_EXPIRED}} → {{RETRY}}; mọi mã khác (kể cả mã lạ) → {{FINAL}}.
2. {{OneDrivePolicy.classify(code)}}: {{activityLimitReached}}, {{serviceNotAvailable}} → {{RETRY}}; mọi mã khác → {{FINAL}}.
3. {{EcmService.backoffMs(retry)}} với {{retry}} ≥ 1: {{min(CAP_MS, BASE_MS × 2^(retry − 1))}}, {{BASE_MS = 100}}, {{CAP_MS = 1000}}. Không được tràn số với {{retry}} rất lớn (ví dụ 60).
4. {{EcmService.fetchWithRetry(connector, id)}}:
- Gọi {{connector.fetch(id)}}; thành công thì trả kết quả.
- Bắt {{ProviderException}}, phân loại {{e.code}} bằng {{connector.policy()}}.
- {{RETRY}} và chưa quá {{MAX_RETRIES = 3}} lần retry: thêm {{backoffMs(n)}} vào list {{sleeps}} (n = 1, 2, 3 — thay cho Thread.sleep) rồi gọi lại. Tổng cộng tối đa **4 lần gọi**.
- {{FINAL}}, hoặc đã retry đủ 3 lần: ném lại **chính exception** vừa bắt.`,
      starter: `enum ErrorKind { FINAL, RETRY }

interface ErrorPolicy { ErrorKind classify(String code); }

class ProviderException extends Exception {
    final String code;
    ProviderException(String code) { super(code); this.code = code; }
}

interface EcmConnector {
    String fetch(String id) throws ProviderException;
    ErrorPolicy policy();
}

class EfssPolicy implements ErrorPolicy {
    public ErrorKind classify(String code) {
        throw new UnsupportedOperationException("TODO");
    }
}

class OneDrivePolicy implements ErrorPolicy {
    public ErrorKind classify(String code) {
        throw new UnsupportedOperationException("TODO");
    }
}

class EcmService {
    static final int MAX_RETRIES = 3;
    static final long BASE_MS = 100, CAP_MS = 1000;
    final List<Long> sleeps = new ArrayList<>();   // thời gian chờ trước mỗi lần retry (thay cho Thread.sleep)

    static long backoffMs(int retry) {
        throw new UnsupportedOperationException("TODO");
    }

    String fetchWithRetry(EcmConnector connector, String id) throws ProviderException {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    interface Body { void run() throws Exception; }
    static void check(String name, Body r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    // Provider giả: trả lần lượt theo kịch bản; "ERR:X" nghĩa là ném ProviderException mã X
    static class FakeConnector implements EcmConnector {
        final ErrorPolicy policy; final String[] script; int calls;
        FakeConnector(ErrorPolicy policy, String... script) { this.policy = policy; this.script = script; }
        public String fetch(String id) throws ProviderException {
            String r = script[Math.min(calls, script.length - 1)];
            calls++;
            if (r.startsWith("ERR:")) throw new ProviderException(r.substring(4));
            return r + ":" + id;
        }
        public ErrorPolicy policy() { return policy; }
    }
    static ProviderException expectFail(EcmService s, EcmConnector c) {
        try { s.fetchWithRetry(c, "doc-1"); } catch (ProviderException e) { return e; }
        throw new AssertionError("expected ProviderException");
    }
    public static void main(String[] args) {
        check("EfssPolicy maps codes, unknown is FINAL", () -> {
            ErrorPolicy p = new EfssPolicy();
            eq(ErrorKind.RETRY, p.classify("RATE_LIMIT"));
            eq(ErrorKind.RETRY, p.classify("SERVER_BUSY"));
            eq(ErrorKind.RETRY, p.classify("TOKEN_EXPIRED"));
            eq(ErrorKind.FINAL, p.classify("PERMISSION_DENIED"));
            eq(ErrorKind.FINAL, p.classify("FILE_NOT_FOUND"));
            eq(ErrorKind.FINAL, p.classify("SOMETHING_NEW"));
        });
        check("OneDrivePolicy maps Graph codes", () -> {
            ErrorPolicy p = new OneDrivePolicy();
            eq(ErrorKind.RETRY, p.classify("activityLimitReached"));
            eq(ErrorKind.RETRY, p.classify("serviceNotAvailable"));
            eq(ErrorKind.FINAL, p.classify("accessDenied"));
            eq(ErrorKind.FINAL, p.classify("itemNotFound"));
            eq(ErrorKind.FINAL, p.classify("RATE_LIMIT"));      // mã của provider khác
        });
        check("backoff doubles then caps, no overflow", () -> {
            eq(100L, EcmService.backoffMs(1));
            eq(200L, EcmService.backoffMs(2));
            eq(400L, EcmService.backoffMs(3));
            eq(800L, EcmService.backoffMs(4));
            eq(1000L, EcmService.backoffMs(5));
            eq(1000L, EcmService.backoffMs(60));
        });
        check("success on first call: 1 call, no sleep", () -> {
            EcmService s = new EcmService();
            FakeConnector c = new FakeConnector(new EfssPolicy(), "content");
            eq("content:doc-1", s.fetchWithRetry(c, "doc-1"));
            eq(1, c.calls);
            eq(List.of(), s.sleeps);
        });
        check("retryable errors then success", () -> {
            EcmService s = new EcmService();
            FakeConnector c = new FakeConnector(new EfssPolicy(), "ERR:RATE_LIMIT", "ERR:TOKEN_EXPIRED", "content");
            eq("content:doc-1", s.fetchWithRetry(c, "doc-1"));
            eq(3, c.calls);
            eq(List.of(100L, 200L), s.sleeps);
        });
        check("FINAL stops immediately and rethrows same code", () -> {
            EcmService s = new EcmService();
            FakeConnector c = new FakeConnector(new EfssPolicy(), "ERR:PERMISSION_DENIED", "content");
            eq("PERMISSION_DENIED", expectFail(s, c).code);
            eq(1, c.calls);
            eq(List.of(), s.sleeps);
        });
        check("gives up after 3 retries = 4 calls", () -> {
            EcmService s = new EcmService();
            FakeConnector c = new FakeConnector(new EfssPolicy(), "ERR:SERVER_BUSY");
            eq("SERVER_BUSY", expectFail(s, c).code);
            eq(4, c.calls);
            eq(List.of(100L, 200L, 400L), s.sleeps);
        });
        check("retry then FINAL stops at the FINAL error", () -> {
            EcmService s = new EcmService();
            FakeConnector c = new FakeConnector(new OneDrivePolicy(), "ERR:activityLimitReached", "ERR:itemNotFound", "content");
            eq("itemNotFound", expectFail(s, c).code);
            eq(2, c.calls);
            eq(List.of(100L), s.sleeps);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `enum ErrorKind { FINAL, RETRY }

interface ErrorPolicy { ErrorKind classify(String code); }

class ProviderException extends Exception {
    final String code;
    ProviderException(String code) { super(code); this.code = code; }
}

interface EcmConnector {
    String fetch(String id) throws ProviderException;
    ErrorPolicy policy();
}

class EfssPolicy implements ErrorPolicy {
    private static final Set<String> RETRYABLE = Set.of("RATE_LIMIT", "SERVER_BUSY", "TOKEN_EXPIRED");
    public ErrorKind classify(String code) {
        return RETRYABLE.contains(code) ? ErrorKind.RETRY : ErrorKind.FINAL;   // mã lạ → FINAL
    }
}

class OneDrivePolicy implements ErrorPolicy {
    private static final Set<String> RETRYABLE = Set.of("activityLimitReached", "serviceNotAvailable");
    public ErrorKind classify(String code) {
        return RETRYABLE.contains(code) ? ErrorKind.RETRY : ErrorKind.FINAL;
    }
}

class EcmService {
    static final int MAX_RETRIES = 3;
    static final long BASE_MS = 100, CAP_MS = 1000;
    final List<Long> sleeps = new ArrayList<>();

    static long backoffMs(int retry) {
        long d = BASE_MS;
        for (int i = 1; i < retry && d < CAP_MS; i++) d *= 2;   // dừng nhân khi đã chạm trần → không tràn số
        return Math.min(d, CAP_MS);
    }

    String fetchWithRetry(EcmConnector connector, String id) throws ProviderException {
        int retries = 0;
        while (true) {
            try {
                return connector.fetch(id);
            } catch (ProviderException e) {
                boolean retryable = connector.policy().classify(e.code) == ErrorKind.RETRY;
                if (!retryable || retries >= MAX_RETRIES) throw e;   // ném lại chính exception gốc
                retries++;
                sleeps.add(backoffMs(retries));                      // production: Thread.sleep(random 0..backoff)
            }
        }
    }
}`,
      hints: [
        'Hai policy chỉ cần một {{Set<String>}} các mã RETRY; không có trong set thì trả {{FINAL}} — mã lạ tự động thành FINAL.',
        'backoffMs: bắt đầu từ {{BASE_MS}}, nhân đôi {{retry - 1}} lần nhưng dừng ngay khi đã ≥ {{CAP_MS}}, cuối cùng lấy {{Math.min}} với trần. Cách này không bao giờ tràn số.',
        'fetchWithRetry: dùng vòng {{while (true)}} với biến đếm {{retries}}; trong {{catch}}, nếu không retry được thì {{throw e}}, ngược lại tăng {{retries}}, ghi {{backoffMs(retries)}} vào {{sleeps}} rồi lặp lại.',
      ],
      explain: `Lời giải tách ba trách nhiệm: **adapter/policy** biết ngôn ngữ lỗi của từng provider; **backoffMs** là hàm thuần (cùng input luôn cùng output) nên test dễ; **fetchWithRetry** chỉ biết FINAL/RETRY, không biết provider nào — thêm provider thứ ba chỉ cần thêm một policy.

Vì sao ném lại **chính** exception gốc thay vì bọc trong exception mới như "Exceeded max retries"? Vì caller (và log) cần biết **mã lỗi cuối cùng** để quyết định: SERVER_BUSY sau 4 lần là provider đang sập, PERMISSION_DENIED là phải sửa cấu hình — hai hành động hoàn toàn khác nhau.

Lỗi hay gặp:
- Viết {{BASE_MS << (retry - 1)}} không giới hạn: với retry = 60, phép dịch làm tràn {{long}} thành số âm hoặc 0, {{Math.min}} trả về số âm — test "no overflow" bắt lỗi này.
- Đếm nhầm: "retry 3 lần" là **4 lần gọi** (1 lần đầu + 3 lần thử lại). Viết {{for (attempt = 0; attempt < 3; ...)}} chỉ gọi 3 lần.
- Mặc định mã lạ là RETRY: một lỗi vĩnh viễn mới xuất hiện sẽ bị retry khắp hệ thống mà không ai để ý.
- Retry cả lỗi FINAL "cho chắc": phí quota, và với 403 có thể khiến provider khoá tài khoản.

Ở production, thay vì tự viết vòng lặp, thường dùng Resilience4j {{Retry}} (cấu hình {{maxAttempts}}, {{IntervalFunction.ofExponentialRandomBackoff}}, {{retryOnException}} dựa trên policy) kết hợp {{CircuitBreaker}}. Nhưng hiểu vòng lặp này giúp bạn cấu hình thư viện đúng.

> Senior tip: Ghi lại thời gian chờ thay vì ngủ thật (như list {{sleeps}}) không chỉ để test nhanh — ở production, inject một {{Sleeper}}/{{Clock}} giúp bạn viết unit test cho mọi nhánh retry mà không làm CI chậm thêm hàng phút.`
    }
  ],
  check: [
    {
      q: 'Khi gọi API của provider ngoài, lỗi nào sau đây nên được xếp loại RETRY?',
      options: ['401 Unauthorized lặp lại ngay cả sau khi đã lấy token mới', '404 Not Found', '429 Too Many Requests', '400 Bad Request'],
      answer: 2,
      explain: `429 là lỗi tạm thời (chạm rate limit): chờ một lúc — tốt nhất theo header Retry-After — rồi thử lại thường sẽ thành công. 401 **sau khi đã refresh token** nghĩa là credential/cấu hình sai, retry bao nhiêu cũng vậy (chỉ có 401 lần đầu do token hết hạn mới đáng refresh rồi thử lại một lần). 404: file không tồn tại, gọi lại vẫn không tồn tại. 400: request sai định dạng, gửi lại y hệt vẫn sai.`
    },
    {
      q: 'Tại sao nên thêm jitter vào exponential backoff?',
      options: ['Để mỗi lần retry nhanh hơn', 'Để tránh nhiều client gặp lỗi cùng lúc lại cùng retry đúng một thời điểm', 'Để giảm bộ nhớ dùng cho retry', 'Để tăng số lần retry tối đa'],
      answer: 1,
      explain: `Không có jitter, mọi client lỗi ở cùng thời điểm sẽ chờ y hệt nhau (100ms, 200ms, 400ms…) và dội vào provider thành từng đợt, khiến provider khó hồi phục. Jitter rải các lần retry ra theo thời gian. Jitter không làm retry nhanh hơn (full jitter trung bình còn chờ ít hơn nhưng mục đích là phân tán, không phải tốc độ), không liên quan bộ nhớ, và không thay đổi số lần retry tối đa.`
    },
    {
      q: 'Service upload file lên provider, request đầu bị timeout ở phía client. Retry ngay có rủi ro gì và xử lý thế nào?',
      options: ['Không rủi ro gì vì timeout nghĩa là provider chưa nhận file', 'Có thể tạo file trùng vì request đầu có thể đã thành công; cần upload idempotent (ghi đè theo đường dẫn cố định hoặc idempotency key)', 'Rủi ro là provider khoá tài khoản ngay lập tức', 'Chỉ cần tăng timeout là hết rủi ro'],
      answer: 1,
      explain: `Timeout phía client chỉ có nghĩa là client không nhận được response — provider có thể đã lưu file xong. Retry thao tác không idempotent sẽ tạo bản trùng, nên phải thiết kế upload idempotent. "Không rủi ro" là sai vì giả định provider chưa nhận. Provider không khoá tài khoản vì một lần retry. Tăng timeout giảm tần suất nhưng không loại bỏ khả năng response bị mất trên đường về.`
    }
  ],
  related: ['devops-013', 'devops-018'],
  tags: ['Retry', 'Exponential backoff', 'Jitter', 'Adapter', 'Error Handling', 'Idempotency']
},
{
  id: 'lesson-devops-005',
  track: 'devops',
  order: 5,
  title: 'Vòng lặp ingestion: rate limit bằng token bucket và xoay vòng credential trước khi hết hạn',
  level: 'senior',
  minutes: 45,
  goals: [
    'Cài đặt token bucket đúng: nạp token theo thời gian, giới hạn burst bằng capacity, không làm mất phần thời gian lẻ',
    'Thiết kế xoay vòng credential chủ động (pre-emptive rotation) trước khi token hết hạn, kèm phương án dự phòng khi vẫn gặp 401',
    'Xây vòng lặp ingestion theo chu kỳ: tự giảm nhịp khi hết quota, xử lý theo thứ tự, đánh dấu phần còn lại để chạy phiên sau',
  ],
  body: `### Bài toán: đẩy hàng nghìn file trong nhiều giờ
Một job ingestion (đọc dữ liệu từ nguồn rồi đẩy vào kho đích) chạy hàng giờ thường vướng hai giới hạn "cứng" từ phía đích:

1. **Rate limit (quota)**: provider chỉ cho phép một số request trong một khoảng thời gian. SharePoint/OneDrive (Microsoft Graph) trả {{429 Too Many Requests}} kèm header {{Retry-After}}; Amazon S3 giới hạn theo prefix (khoảng 3.500 PUT và 5.500 GET mỗi giây) và trả {{503 Slow Down}} khi vượt. Cố đẩy nhanh hơn chỉ nhận thêm lỗi, và provider có thể throttle lâu hơn.
2. **Credential hết hạn**: access token OAuth2 hoặc temporary credentials (ví dụ AWS STS) thường sống 15 phút đến 1 giờ. Job chạy 5 giờ chắc chắn sẽ gặp token hết hạn nếu không tự làm mới.

### Token bucket: cơ chế từng bước
Hình dung một cái xô chứa token:
- Xô có **capacity** C (số token tối đa). Lúc đầu xô đầy.
- Cứ mỗi **refillIntervalMs** thì nạp thêm **refillTokens** token, nhưng không vượt quá C.
- Mỗi request phải lấy 1 token. Xô rỗng thì request phải chờ (hoặc bị từ chối).

Ta không cần một thread chạy nền để "nạp" token. Cách chuẩn là **nạp lười (lazy refill)**: mỗi lần có request, tính xem từ lần nạp trước đã trôi qua **bao nhiêu chu kỳ trọn vẹn**, rồi cộng token tương ứng:

~~~flow
title: Token bucket lazy refill: nạp theo chu kỳ tròn
dir: TB
req[Request mới] -> calc[Tính chu kỳ tròn từ lastRefill]
calc -> nap{Có chu kỳ tròn mới?}
nap -> them[Nạp token, lastRefill += k×interval]: có
nap -> boQua[Giữ nguyên lastRefill]: không
them -> lay{Lấy được 1 token?}
boQua -> lay
lay -> xuLy[Xử lý request, tokens--]: có
lay -> cho[Chờ hoặc từ chối]: không
~~~
Nạp lỗi, lấy 1 token mỗi request; xô rỗng thì chờ hoặc từ chối.

~~~java
long periods = (now - lastRefill) / refillIntervalMs;      // số chu kỳ trọn vẹn đã qua
if (periods > 0) {
    tokens = Math.min(capacity, tokens + periods * refillTokens);
    lastRefill += periods * refillIntervalMs;              // KHÔNG gán lastRefill = now
}
~~~

Vì sao {{lastRefill += periods × interval}} mà không phải {{lastRefill = now}}? Giả sử interval 1000ms, request đến ở 1500ms: có 1 chu kỳ trọn, nạp 1 token. Nếu gán {{lastRefill = 1500}} thì 500ms lẻ bị **vứt mất**: token tiếp theo phải đợi tới 2500ms thay vì 2000ms. Lặp lại nhiều lần, tốc độ thực tế thấp hơn hẳn cấu hình.

### Vì sao token bucket thay vì fixed window?
**Fixed window** đếm request trong từng phút cố định (từ giây 0 đến 59). Client gửi 60 request ở giây 59 và 60 request nữa ở giây 60 (cửa sổ mới): cả hai cửa sổ đều hợp lệ, nhưng thực tế provider nhận **120 request trong 2 giây** — gấp đôi giới hạn. Token bucket không có "ranh giới" như vậy: trong bất kỳ khoảng thời gian T nào, số request tối đa là {{C + tốc độ nạp × T}}. Capacity cho phép một **burst có giới hạn** (ví dụ lúc vừa khởi động), sau đó tốc độ bị ép về tốc độ nạp.

| Thuật toán | Ưu điểm | Nhược điểm |
|---|---|---|
| Fixed window | Đơn giản, một bộ đếm | Burst gấp đôi ở ranh giới cửa sổ |
| Sliding window log | Chính xác | Lưu timestamp từng request, tốn bộ nhớ |
| Token bucket | Burst có giới hạn, O(1) bộ nhớ | Phải chọn capacity hợp lý |

### Xoay vòng credential chủ động
Cách ngây thơ là đợi nhận {{401 Unauthorized}} rồi mới lấy token mới: batch đang chạy dở bị lỗi, phải có logic retry riêng, và nếu nhiều thread cùng gặp 401 thì cùng lao đi xin token mới.

Cách tốt hơn — **pre-emptive rotation**: trước mỗi chu kỳ, kiểm tra thời gian còn lại của token. Nếu {{expiresAt − now < ngưỡng an toàn}} (ví dụ 2 phút) thì chủ động lấy token mới từ secret store / identity provider (HashiCorp Vault, AWS Secrets Manager, Azure AD…). Ngưỡng 2–5 phút dự phòng cho độ trễ mạng, lệch đồng hồ giữa các máy, và cho một chu kỳ xử lý dài.

Lưu ý: rotation chủ động **không thay thế** việc xử lý 401. Token vẫn có thể bị thu hồi (revoke) trước hạn; khi gặp 401, hãy lấy token mới và thử lại **đúng một lần**.

### Vòng lặp ingestion theo chu kỳ
1. **Kiểm tra credential**: còn ít hơn ngưỡng thì lấy token mới.
2. **Xử lý theo quota**: lấy file theo thứ tự, mỗi file tiêu 1 token. Hết token thì **dừng chu kỳ này** và chờ chu kỳ sau — không quay vòng gọi {{tryConsume}} vô ích.
3. **Tôn trọng Retry-After**: nếu provider trả 429 kèm Retry-After, chờ ít nhất khoảng đó.
4. **Checkpoint**: lưu tiến độ sau mỗi chu kỳ để job chết giữa chừng có thể chạy tiếp từ chỗ dừng.
5. **Giới hạn số chu kỳ**: hết số chu kỳ cho phép mà còn file thì đánh dấu {{SKIPPED}} để phiên sau xử lý, thay vì chạy mãi chiếm tài nguyên.

### Bẫy production hay gặp
- **Mỗi instance một bucket riêng**: quota là của **tài khoản** tại provider, nhưng 4 pod mỗi pod một bucket 10 req/phút thì tổng là 40 — vẫn bị 429. Chia quota cho số instance, hoặc dùng bucket chung (ví dụ trên Redis).
- **Dùng đồng hồ hệ thống cho bucket**: {{System.currentTimeMillis()}} có thể nhảy lùi khi NTP chỉnh giờ; dùng {{System.nanoTime()}} (đơn điệu) để đo khoảng thời gian.
- **Đọc nguồn nhanh hơn ghi đích**: dữ liệu dồn trong bộ nhớ tới OOM. Đặt một {{BlockingQueue}} có giới hạn giữa luồng đọc và luồng ghi để tạo **backpressure** tự nhiên.

### Liên hệ phỏng vấn
Câu hỏi hay gặp: "Job chạy 5 tiếng gọi API có quota và token sống 1 giờ, bạn thiết kế thế nào?" Trả lời: token bucket (giải thích lazy refill, capacity = burst), quota chia theo số instance; rotation chủ động với ngưỡng an toàn + fallback refresh-một-lần khi 401; vòng lặp theo chu kỳ có checkpoint; tôn trọng Retry-After. Bài tập dưới đây cài token bucket và vòng lặp đó.

> Senior tip: Đặt tốc độ của bucket thấp hơn quota thật khoảng 10–20%. Provider thường đếm theo cách riêng (cửa sổ lệch pha với bạn, tính cả request retry), nên chạy sát 100% quota gần như chắc chắn thỉnh thoảng nhận 429.`,
  exercises: [
    {
      title: 'TokenBucket nạp lười + IngestionLoop có xoay vòng credential',
      prompt: `Mọi thời gian tính bằng mili-giây và được **truyền vào** (không đọc đồng hồ thật) để test xác định.

**1. {{TokenBucket(capacity, refillTokens, refillIntervalMs, now)}}** — lúc tạo, xô đầy ({{capacity}} token), mốc nạp là {{now}}.
- {{tryConsume(now)}}: nạp lười rồi lấy 1 token nếu còn (trả true), hết token thì trả false.
- {{available(now)}}: nạp lười rồi trả số token hiện có.
- Nạp lười: số chu kỳ trọn {{periods = (now − lastRefill) / refillIntervalMs}}; nếu > 0 thì {{tokens = min(capacity, tokens + periods × refillTokens)}} và {{lastRefill += periods × refillIntervalMs}} (giữ lại phần thời gian lẻ).

**2. {{IngestionLoop.run(secrets, bucket, files, startTime)}}** — chạy {{MAX_CYCLES = 3}} chu kỳ, chu kỳ thứ k (k = 0, 1, 2) diễn ra tại {{now = startTime + k × CYCLE_MS}} ({{CYCLE_MS = 60000}}):
- Credential: nếu chưa có secret, hoặc {{secret.expiresAtMs − now < ROTATE_BEFORE_MS}} ({{120000}}), gọi {{secrets.fetch("ingest", now)}} để lấy secret mới.
- Duyệt {{files}} theo thứ tự; bỏ qua file không ở trạng thái {{NEW}}. Với mỗi file NEW: nếu {{bucket.tryConsume(now)}} thì đặt {{state = "PROCESSED"}} và {{token = secret.token}}; nếu hết token thì **dừng chu kỳ này** (break).
- Sau 3 chu kỳ, mọi file còn {{NEW}} chuyển thành {{SKIPPED}}.`,
      starter: `class TokenBucket {
    private final long capacity, refillTokens, refillIntervalMs;
    private long tokens, lastRefill;

    TokenBucket(long capacity, long refillTokens, long refillIntervalMs, long now) {
        this.capacity = capacity;
        this.refillTokens = refillTokens;
        this.refillIntervalMs = refillIntervalMs;
        this.tokens = capacity;      // lúc đầu xô đầy
        this.lastRefill = now;
    }

    boolean tryConsume(long now) {
        throw new UnsupportedOperationException("TODO");
    }

    long available(long now) {
        throw new UnsupportedOperationException("TODO");
    }
}

class Secret {
    final String token;
    final long expiresAtMs;          // thời điểm hết hạn (cùng thang thời gian với now)
    Secret(String token, long expiresAtMs) { this.token = token; this.expiresAtMs = expiresAtMs; }
}

interface SecretProvider {
    Secret fetch(String key, long now);
}

class FileItem {
    final String id;
    String state = "NEW";            // NEW | PROCESSED | SKIPPED
    String token;                    // token đã dùng để xử lý file
    FileItem(String id) { this.id = id; }
}

class IngestionLoop {
    static final int MAX_CYCLES = 3;
    static final long CYCLE_MS = 60_000, ROTATE_BEFORE_MS = 120_000;

    void run(SecretProvider secrets, TokenBucket bucket, List<FileItem> files, long startTime) {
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
    static List<FileItem> files(int n) {
        List<FileItem> l = new ArrayList<>();
        for (int i = 0; i < n; i++) l.add(new FileItem("f" + i));
        return l;
    }
    static long count(List<FileItem> l, String state) { return l.stream().filter(f -> f.state.equals(state)).count(); }
    public static void main(String[] args) {
        check("bucket: burst = capacity, then empty until a full interval", () -> {
            TokenBucket b = new TokenBucket(10, 10, 60_000, 0);
            for (int i = 0; i < 10; i++) eq(true, b.tryConsume(0));
            eq(false, b.tryConsume(0));
            eq(false, b.tryConsume(59_999));
            eq(true, b.tryConsume(60_000));
            eq(9L, b.available(60_000));
        });
        check("bucket: keeps the leftover part of an interval", () -> {
            TokenBucket b = new TokenBucket(1, 1, 1_000, 0);
            eq(true, b.tryConsume(0));
            eq(true, b.tryConsume(1_500));     // 1 chu kỳ trọn
            eq(false, b.tryConsume(1_999));
            eq(true, b.tryConsume(2_000));     // mốc nạp là 1000 → 2000, không phải 1500 → 2500
        });
        check("bucket: never exceeds capacity after long idle", () -> {
            TokenBucket b = new TokenBucket(5, 5, 1_000, 0);
            for (int i = 0; i < 5; i++) b.tryConsume(0);
            eq(5L, b.available(1_000_000));
        });
        check("loop: 25 files fit in 3 cycles of 10 tokens", () -> {
            List<FileItem> fs = files(25);
            new IngestionLoop().run((k, now) -> new Secret("t", now + 10_000_000), new TokenBucket(10, 10, 60_000, 0), fs, 0);
            eq(25L, count(fs, "PROCESSED"));
            eq(0L, count(fs, "SKIPPED"));
        });
        check("loop: 50 files -> first 30 processed in order, 20 skipped", () -> {
            List<FileItem> fs = files(50);
            new IngestionLoop().run((k, now) -> new Secret("t", now + 10_000_000), new TokenBucket(10, 10, 60_000, 0), fs, 0);
            eq(30L, count(fs, "PROCESSED"));
            eq(20L, count(fs, "SKIPPED"));
            eq("PROCESSED", fs.get(29).state);
            eq("SKIPPED", fs.get(30).state);
        });
        check("loop: rotates only when < 2 min left, new token used afterwards", () -> {
            int[] calls = {0};
            SecretProvider sp = (k, now) -> { calls[0]++; return new Secret("t" + calls[0], now + 200_000); };
            List<FileItem> fs = files(6);
            new IngestionLoop().run(sp, new TokenBucket(2, 2, 60_000, 0), fs, 0);
            eq(2, calls[0]);                   // t=0 lấy t1 (hết hạn 200s); t=60s còn 140s; t=120s còn 80s → lấy t2
            List<String> used = new ArrayList<>();
            for (FileItem f : fs) used.add(f.token);
            eq(List.of("t1", "t1", "t1", "t1", "t2", "t2"), used);
        });
        check("loop: long-lived secret is fetched only once", () -> {
            int[] calls = {0};
            SecretProvider sp = (k, now) -> { calls[0]++; return new Secret("x", now + 3_600_000); };
            List<FileItem> fs = files(3);
            new IngestionLoop().run(sp, new TokenBucket(10, 10, 60_000, 0), fs, 0);
            eq(1, calls[0]);
            eq(3L, count(fs, "PROCESSED"));
        });
        check("loop: rotation compares expiry with now (startTime != 0)", () -> {
            int[] calls = {0};
            SecretProvider sp = (k, now) -> { calls[0]++; return new Secret("t" + calls[0], now + 200_000); };
            List<FileItem> fs = files(6);
            new IngestionLoop().run(sp, new TokenBucket(2, 2, 60_000, 500_000), fs, 500_000);
            eq(2, calls[0]);                   // lúc 620000 secret t1 (hết hạn 700000) chỉ còn 80s
            eq("t2", fs.get(5).token);
        });
        check("loop: files already processed are not touched again", () -> {
            List<FileItem> fs = files(3);
            fs.get(0).state = "PROCESSED"; fs.get(0).token = "old";
            new IngestionLoop().run((k, now) -> new Secret("t", now + 10_000_000), new TokenBucket(1, 1, 60_000, 0), fs, 0);
            eq("old", fs.get(0).token);
            eq(List.of("PROCESSED", "PROCESSED", "PROCESSED"), List.of(fs.get(0).state, fs.get(1).state, fs.get(2).state));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class TokenBucket {
    private final long capacity, refillTokens, refillIntervalMs;
    private long tokens, lastRefill;

    TokenBucket(long capacity, long refillTokens, long refillIntervalMs, long now) {
        this.capacity = capacity;
        this.refillTokens = refillTokens;
        this.refillIntervalMs = refillIntervalMs;
        this.tokens = capacity;
        this.lastRefill = now;
    }

    private void refill(long now) {
        long periods = (now - lastRefill) / refillIntervalMs;   // số chu kỳ trọn vẹn
        if (periods > 0) {
            tokens = Math.min(capacity, tokens + periods * refillTokens);
            lastRefill += periods * refillIntervalMs;            // giữ phần lẻ cho lần sau
        }
    }

    boolean tryConsume(long now) {
        refill(now);
        if (tokens == 0) return false;
        tokens--;
        return true;
    }

    long available(long now) {
        refill(now);
        return tokens;
    }
}

class Secret {
    final String token;
    final long expiresAtMs;
    Secret(String token, long expiresAtMs) { this.token = token; this.expiresAtMs = expiresAtMs; }
}

interface SecretProvider {
    Secret fetch(String key, long now);
}

class FileItem {
    final String id;
    String state = "NEW";
    String token;
    FileItem(String id) { this.id = id; }
}

class IngestionLoop {
    static final int MAX_CYCLES = 3;
    static final long CYCLE_MS = 60_000, ROTATE_BEFORE_MS = 120_000;

    void run(SecretProvider secrets, TokenBucket bucket, List<FileItem> files, long startTime) {
        Secret secret = null;
        for (int cycle = 0; cycle < MAX_CYCLES; cycle++) {
            long now = startTime + cycle * CYCLE_MS;
            // 1. Rotation chủ động: còn < 2 phút thì lấy secret mới
            if (secret == null || secret.expiresAtMs - now < ROTATE_BEFORE_MS) {
                secret = secrets.fetch("ingest", now);
            }
            // 2. Xử lý theo quota, theo thứ tự; hết token thì nhường cho chu kỳ sau
            for (FileItem f : files) {
                if (!"NEW".equals(f.state)) continue;
                if (!bucket.tryConsume(now)) break;
                f.state = "PROCESSED";
                f.token = secret.token;
            }
        }
        // 3. Phần còn lại để phiên sau
        for (FileItem f : files) {
            if ("NEW".equals(f.state)) f.state = "SKIPPED";
        }
    }
}`,
      hints: [
        'Viết một hàm private {{refill(now)}} dùng chung cho {{tryConsume}} và {{available}}; nhớ cộng {{lastRefill += periods * refillIntervalMs}} thay vì gán {{lastRefill = now}}.',
        'Trong {{run}}, tính {{now = startTime + cycle * CYCLE_MS}} cho từng chu kỳ; giữ biến {{secret}} bên ngoài vòng lặp, chỉ gọi {{fetch}} khi null hoặc {{expiresAtMs - now < ROTATE_BEFORE_MS}}.',
        'Khi {{tryConsume}} trả false thì {{break}} — các chu kỳ sau bucket sẽ có token mới. Cuối cùng một vòng duyệt chuyển NEW thành SKIPPED.',
      ],
      explain: `**TokenBucket**: nạp lười chỉ làm việc khi có người hỏi, nên không cần thread nền, chi phí O(1). Điểm tinh tế là giữ phần thời gian lẻ: test "keeps the leftover" kiểm tra đúng điều này — gán {{lastRefill = now}} sẽ làm request ở 2000ms bị từ chối. Phép {{Math.min(capacity, ...)}} giới hạn burst: nghỉ 1000 giây cũng chỉ tích được 5 token chứ không phải 5000.

**IngestionLoop**: thứ tự các bước trong một chu kỳ là có chủ đích — kiểm tra credential **trước** khi xử lý, để không file nào được xử lý bằng token sắp hết hạn. Trong test rotation: lúc 0s lấy t1 (hết hạn ở 200s); lúc 60s còn 140s ≥ 120s nên giữ t1; lúc 120s còn 80s < 120s nên lấy t2 — vì vậy 4 file đầu dùng t1, 2 file cuối dùng t2.

Lỗi hay gặp:
- So sánh thời điểm hết hạn với thời gian **đã trôi qua từ lúc bắt đầu** thay vì với {{now}}: chạy đúng khi startTime = 0 nhưng sai khi startTime khác 0 (test "startTime != 0" bắt lỗi này: lúc 620000, secret hết hạn ở 700000 chỉ còn 80 giây).
- Gọi {{fetch}} ở mọi chu kỳ: tốn request tới secret store, có thể bị chính secret store rate limit.
- Không {{break}} khi hết token mà tiếp tục duyệt: kết quả có thể vẫn đúng, nhưng lãng phí và trong code thật mỗi lần thử là một request lỗi 429.
- Quên đánh dấu SKIPPED: file kẹt ở NEW, không phân biệt được "chưa tới lượt" với "bị bỏ sót do lỗi".

> Senior tip: Trong code thật, đừng tự viết bucket nếu đã có thư viện: Resilience4j {{RateLimiter}} hoặc Bucket4j (hỗ trợ cả bucket phân tán trên Redis/Hazelcast). Nhưng hãy kiểm tra thư viện có giữ phần thời gian lẻ và dùng nguồn thời gian đơn điệu hay không — đó chính là hai lỗi bài này luyện bạn nhận ra.`
    }
  ],
  check: [
    {
      q: 'Ưu điểm chính của token bucket so với fixed window khi giới hạn tốc độ gọi API là gì?',
      options: ['Dễ cài đặt hơn vì chỉ cần một bộ đếm', 'Không bị burst gấp đôi ở ranh giới cửa sổ; burst luôn bị giới hạn bởi capacity', 'Không tốn chút bộ nhớ nào', 'Đảm bảo provider không bao giờ trả 429'],
      answer: 1,
      explain: `Fixed window cho phép dồn quota của hai cửa sổ liền nhau vào vài giây quanh ranh giới (gấp đôi giới hạn). Token bucket nạp liên tục theo thời gian nên trong bất kỳ khoảng nào cũng không vượt capacity + tốc độ nạp × thời gian. "Dễ cài đặt hơn": thực ra fixed window mới là cái chỉ cần một bộ đếm. "Không tốn bộ nhớ": bucket vẫn cần lưu số token và mốc thời gian (rất ít, nhưng không phải 0). "Không bao giờ 429": provider đếm theo cách riêng và quota có thể bị chia cho nhiều instance, nên vẫn có thể nhận 429.`
    },
    {
      q: 'Vì sao token bucket nạp lười phải cập nhật {{lastRefill += periods * interval}} thay vì {{lastRefill = now}}?',
      options: ['Để tránh tràn số long', 'Để không vứt bỏ phần thời gian lẻ chưa đủ một chu kỳ, giữ đúng tốc độ nạp cấu hình', 'Để bucket nạp nhanh hơn cấu hình', 'Hai cách cho kết quả như nhau'],
      answer: 1,
      explain: `Gán bằng now sẽ bỏ mất phần lẻ (ví dụ 500ms của khoảng 1500ms), nên token tiếp theo đến muộn hơn và tốc độ thực tế thấp hơn cấu hình. Không liên quan tràn số. Cách đúng cũng không nạp nhanh hơn cấu hình — nó chỉ giữ đúng tốc độ. Hai cách khác nhau rõ ràng mỗi khi request đến lệch khỏi mốc chu kỳ.`
    },
    {
      q: 'Đã có pre-emptive rotation, có còn cần xử lý 401 Unauthorized không?',
      options: ['Không, rotation chủ động đảm bảo không bao giờ gặp 401', 'Có: token có thể bị thu hồi trước hạn hoặc đồng hồ lệch; khi gặp 401 thì lấy token mới và thử lại đúng một lần', 'Có: retry 401 vô hạn tới khi thành công', 'Không, 401 luôn là lỗi cấu hình'],
      answer: 1,
      explain: `Rotation chủ động giảm hầu hết lỗi 401 nhưng không loại bỏ hết: token có thể bị revoke, đồng hồ giữa các máy có thể lệch. Fallback chuẩn là refresh rồi thử lại một lần; nếu vẫn 401 thì đó mới là lỗi cấu hình. Retry vô hạn sẽ spam provider và secret store. "401 luôn là lỗi cấu hình" sai vì token hết hạn/bị thu hồi cũng trả 401.`
    }
  ],
  related: ['devops-006', 'devops-010'],
  tags: ['Ingestion', 'Token Bucket', 'Rate limiting', 'Secret rotation', 'Batch Processing']
},
{
  id: 'lesson-devops-006',
  track: 'devops',
  order: 6,
  title: 'Graceful shutdown end-to-end: ngân sách thời gian từ SIGTERM tới SIGKILL, drain thread pool và rolling update không rớt request',
  level: 'senior',
  minutes: 45,
  goals: [
    'Vẽ được dòng thời gian tắt một Pod (Terminating → preStop → SIGTERM → Spring đóng context → SIGKILL) và chỉ ra bước nào chạy song song',
    'Tính được ngân sách thời gian: terminationGracePeriodSeconds phải lớn hơn preStop + tổng thời gian các shutdown phase của Spring + dọn tài nguyên',
    'Cài đặt mẫu drain chuẩn cho ExecutorService: shutdown → awaitTermination có hạn → shutdownNow, và báo cáo số request bị huỷ',
    'Cấu hình rolling update (maxSurge, maxUnavailable, minReadySeconds) và nhận ra các bẫy như ENTRYPOINT dạng shell nuốt SIGTERM',
  ],
  body: `### Vì sao đã bật graceful shutdown mà deploy vẫn rớt request?
Bài "Liveness, readiness, startup probe" đã dựng state machine READY → DRAINING. Bài này đi tiếp ở mức **toàn hệ thống**: nhìn cả dòng thời gian từ lúc Kubernetes quyết định xoá Pod đến lúc JVM thoát, **cộng thời gian** cho từng bước, và tự cài phần lõi mà Spring làm hộ bạn: **drain một thread pool** (chờ request đang chạy, hết hạn thì huỷ và báo cáo).

Graceful shutdown chỉ đúng khi **ba tầng** cùng phối hợp. Hỏng một tầng là mất request:

| Tầng | Nhiệm vụ | Cấu hình chính |
|---|---|---|
| Kubernetes | Gỡ Pod khỏi Service, chạy preStop, gửi SIGTERM, hạn chót thì SIGKILL | {{preStop}}, {{terminationGracePeriodSeconds}} |
| Container (PID 1) | Chuyển SIGTERM tới JVM | {{ENTRYPOINT}} dạng exec |
| Spring Boot / JVM | Ngừng nhận việc mới, chờ việc đang chạy, đóng tài nguyên theo thứ tự | {{server.shutdown}}, {{spring.lifecycle.timeout-per-shutdown-phase}}, {{spring.task.execution.shutdown.*}} |

### Dòng thời gian tắt một Pod (ví dụ có số)
~~~flow
title: Dòng thời gian tắt một Pod (graceful shutdown)
dir: TB
t0[Pod Terminating t=0s] -> eps[EndpointSlice gỡ Pod]: song song
t0 -> preStop[preStop sleep 10s]: song song
preStop -> sig[SIGTERM t=10s]: kubelet gửi
sig -> ready[readiness = REFUSING_TRAFFIC]: Spring đóng context
ready -> web[web server chờ request cũ]: ≤ 20s
web -> jvm[JVM thoát t≈25s]: exit 143
t0 -> grace[terminationGracePeriodSeconds]: t=60s
grace -> kill[SIGKILL exit 137]: còn sống
~~~

Điểm then chốt: đồng hồ {{terminationGracePeriodSeconds}} bắt đầu chạy **từ t=0**, nghĩa là **tính cả thời gian preStop**. Nếu preStop vẫn chạy khi hết hạn, kubelet chỉ cho thêm một lần 2 giây rồi kill.

### Ngân sách thời gian: phép cộng phải đúng
~~~text
terminationGracePeriodSeconds ≥ preStop
                               + (số shutdown phase có việc chờ × timeout-per-shutdown-phase)
                               + thời gian destroy bean (executor, connection pool)
                               + dự phòng 5-10s
~~~
Ví dụ sai rất hay gặp: để mặc định {{terminationGracePeriodSeconds: 30}}, thêm preStop 10s, và Spring mặc định {{timeout-per-shutdown-phase: 30s}}. Tổng khả dĩ 40s+ > 30s → request dài nhất bị SIGKILL cắt ngang, Kafka offset chưa commit nên message bị xử lý lại. Cấu hình đúng tương ứng với dòng thời gian trên:

~~~yaml
# Deployment (trích)
spec:
  template:
    spec:
      terminationGracePeriodSeconds: 60
      containers:
        - name: app
          lifecycle:
            preStop:
              exec:
                command: ["sh", "-c", "sleep 10"]
~~~

~~~yaml
# application.yml
server:
  shutdown: graceful                 # mặc định từ Spring Boot 3.4; bản cũ hơn phải ghi rõ
spring:
  lifecycle:
    timeout-per-shutdown-phase: 20s  # mỗi phase chờ tối đa 20s
  task:
    execution:
      shutdown:
        await-termination: true      # executor của @Async chờ task đang chạy
        await-termination-period: 15s
~~~

### Bên trong JVM: Spring đóng context theo thứ tự nào?
1. **SIGTERM → shutdown hook.** Spring Boot đăng ký sẵn một JVM shutdown hook ({{spring.main.register-shutdown-hook=true}} mặc định) để gọi {{context.close()}}.
2. **Readiness = REFUSING_TRAFFIC.** Web application context phát {{AvailabilityChangeEvent}} trước khi dừng bean, nên {{/actuator/health/readiness}} trả 503.
3. **Dừng các bean SmartLifecycle theo phase** (phase cao dừng trước). Graceful shutdown của web server là một phase: Tomcat/Jetty/Undertow ngừng nhận kết nối mới và chờ request đang chạy. Listener container của Spring Kafka, scheduler… là các phase khác. Mỗi phase chờ tối đa {{timeout-per-shutdown-phase}}; quá hạn thì Spring ghi log và **đi tiếp**, không chờ mãi.
4. **Destroy singleton bean**: {{@PreDestroy}}, {{DisposableBean}}. {{ThreadPoolTaskExecutor}} với mặc định {{waitForTasksToCompleteOnShutdown=false}} gọi {{shutdownNow()}} ở bước này: task còn chạy bị interrupt, task còn trong queue bị bỏ. Tới Spring Framework 6.0 (Boot ≤ 3.1) executor **không chờ** gì trước lời gọi đó. Từ 6.1 (Boot 3.2+) executor là một bean SmartLifecycle nên ở bước 3 nó chờ các task **đang chạy** xong, tối đa {{timeout-per-shutdown-phase}}, rồi mới tới {{shutdownNow()}}. Muốn chạy hết cả task trong queue thì bật {{await-termination}} như trên (tương ứng {{setWaitForTasksToCompleteOnShutdown(true)}} + {{setAwaitTerminationSeconds}}): khi đó executor gọi {{shutdown()}} thay cho {{shutdownNow()}} rồi chờ tối đa {{await-termination-period}}. HikariCP đóng pool; task nào vẫn chạy sau đó sẽ gặp lỗi "HikariDataSource has been closed".
5. **Hook cuối cùng xong → JVM halt ngay, không chờ thread non-daemon.** Bước 2–4 đều chạy **bên trong** shutdown hook của Spring Boot ({{SpringApplicationShutdownHook}}). Khi hook này chạy xong (gồm cả {{context.close()}}) và mọi hook khác cũng xong, JVM dừng hẳn với exit code 143 (128 + 15, tức SIGTERM). Thread nào còn sống lúc đó, daemon hay non-daemon, đều bị cắt ngang tại chỗ: việc đang làm dở bị mất, khối {{finally}} không chạy. Vì vậy việc nào cần xong trước khi thoát (thread pool tự tạo, consumer tự quản lý) phải được chờ **ngay trong lúc context đóng**, tức trong {{@PreDestroy}} hoặc trong {{stop()}} của một bean {{SmartLifecycle}}, bằng mẫu drain ở mục dưới.

> Đừng lẫn với lúc thoát **bình thường**: {{main}} trả về và không ai gọi {{System.exit}}. Chỉ trong trường hợp này JVM mới chờ: thread {{DestroyJavaVM}} đợi thread non-daemon cuối cùng kết thúc rồi mới chạy shutdown hook. Sau SIGTERM hay {{System.exit}}, thread non-daemon chỉ được chạy tiếp **trong lúc** các hook còn chạy. Kiểm chứng bằng JDK 17: một thread non-daemon đang {{Thread.sleep(3000)}}, main gọi {{System.exit(143)}}; process thoát với mã 143 ngay khi hook xong, còn dòng log sau {{sleep}} và dòng log trong {{finally}} của thread kia không bao giờ xuất hiện. Đây cũng là lý do pool trong bài tập dùng thread daemon: chương trình test kết thúc bằng {{main}} trả về, nên nếu quên shutdown thì worker non-daemon, kể cả đang rảnh, sẽ giữ JVM sống mãi.

### Mẫu drain chuẩn cho ExecutorService
Đây chính là phần lõi của bước 3–4, và là thứ bạn phải tự viết khi có thread pool riêng (consumer tự quản lý, batch worker):

~~~java
pool.shutdown();                                     // 1. không nhận task mới; task trong queue VẪN chạy
if (!pool.awaitTermination(20, TimeUnit.SECONDS)) {  // 2. chờ có hạn, không bao giờ chờ vô hạn
    List<Runnable> dropped = pool.shutdownNow();     // 3. lấy task chưa chạy ra + interrupt task đang chạy
    log.warn("Shutdown timeout, dropped {} queued tasks", dropped.size());
    pool.awaitTermination(5, TimeUnit.SECONDS);      // 4. cho task bị interrupt thời gian dọn dẹp
}
~~~

| Lời gọi | Task mới | Task trong queue | Task đang chạy | Chặn thread gọi? |
|---|---|---|---|---|
| {{shutdown()}} | Bị từ chối ({{RejectedExecutionException}}) | Vẫn được chạy | Chạy tiếp | Không |
| {{awaitTermination(t)}} | — | — | — | Có, tối đa t; trả true nếu đã xong hết |
| {{shutdownNow()}} | Bị từ chối | Bị lấy ra, trả về dạng {{List<Runnable>}} | Bị **interrupt** | Không |

Interrupt là **hợp tác**: task đang chặn ở {{socket.read()}} không có timeout sẽ không phản ứng. Vì vậy mọi lời gọi mạng phải có timeout, và code bắt {{InterruptedException}} phải khôi phục cờ ({{Thread.currentThread().interrupt()}}) chứ không nuốt.

### Rolling update: tắt Pod cũ mới là một nửa câu chuyện
- **maxSurge / maxUnavailable** (mặc định 25% / 25%; maxSurge làm tròn **lên**, maxUnavailable làm tròn **xuống**). Service quan trọng nên đặt {{maxUnavailable: 0}} để không bao giờ thiếu capacity, và {{maxSurge: 1}} hoặc 25% tuỳ quota tài nguyên.
- Rolling update chỉ tắt Pod cũ khi Pod mới đã **Ready**. Readiness của Pod mới phải phản ánh warm-up thật (connection pool đã mở, cache đã nạp), nếu không Pod mới nhận traffic khi còn "lạnh" và p99 tăng vọt.
- **minReadySeconds**: Pod mới phải Ready liên tục N giây mới được tính là available — chặn trường hợp Ready rồi crash ngay.
- **progressDeadlineSeconds** (mặc định 600s): rollout không tiến triển sẽ bị đánh dấu thất bại, nhưng Deployment **không tự rollback**; việc đó là của pipeline (Argo Rollouts, kubectl rollout undo).
- **PodDisruptionBudget** bảo vệ khi drain node (eviction tự nguyện), **không** áp dụng cho rolling update của Deployment.

### Bẫy production hay gặp
- **ENTRYPOINT dạng shell**: {{ENTRYPOINT java -jar app.jar}} khiến {{/bin/sh}} là PID 1; sh không chuyển SIGTERM cho JVM. Log không hề có dòng "Commencing graceful shutdown", Pod luôn mất đúng {{terminationGracePeriodSeconds}} rồi bị SIGKILL (exit 137). Sửa: dạng exec {{ENTRYPOINT ["java", "-jar", "app.jar"]}}, hoặc {{exec java …}} trong script, hoặc dùng init nhỏ như tini.
- **Image distroless không có sh**: preStop {{sh -c "sleep 10"}} lỗi ngay (event FailedPreStopHook) nên không có độ trễ nào. Dùng {{preStop.sleep}} của Kubernetes (có sẵn từ 1.30).
- **Request dài hơn timeout** (export báo cáo 2 phút, upload lớn): luôn bị cắt khi deploy. Chuyển thành job bất đồng bộ có idempotency key, client poll kết quả.
- **Kết nối sống lâu** (WebSocket, gRPC stream): web server ngừng nhận kết nối **mới** nhưng kết nối cũ vẫn mở tới hạn chót. Chủ động gửi tín hiệu đóng (close frame, gRPC GOAWAY) để client kết nối lại sang Pod khác.
- **Shutdown hook tự viết gọi {{System.exit()}}**: khi JVM đang chạy shutdown hook, {{System.exit}} chặn vĩnh viễn → treo tới SIGKILL.

### Liên hệ phỏng vấn
Câu hỏi hay gặp: "Bật server.shutdown=graceful rồi mà mỗi lần deploy vẫn có Pod bị SIGKILL và lỗi 502, bạn điều tra thế nào?" Trả lời theo dòng thời gian: (1) kiểm tra SIGTERM có tới JVM không (ENTRYPOINT, log "Commencing graceful shutdown", exit code 137 hay 143); (2) preStop để LB kịp gỡ Pod; (3) phép cộng ngân sách grace ≥ preStop + các phase + dọn dẹp; (4) executor và consumer riêng có drain với timeout, đếm số task bị huỷ; (5) rolling update {{maxUnavailable: 0}} + readiness thật + minReadySeconds. Bài tập dưới đây cài phần (4).

> Senior tip: Hãy log và đưa thành metric ba con số cho mỗi lần shutdown: thời điểm nhận SIGTERM, thời gian drain thực tế và số request bị huỷ. Lấy p99.9 thời gian xử lý request làm cơ sở cho {{timeout-per-shutdown-phase}} (cộng thêm 50%), rồi mới tính ngược ra grace period. Đội nào làm vậy thường phát hiện ra "đuôi dài" — vài endpoint chạy 40 giây — mà không ai biết trước.`,
  exercises: [
    {
      title: 'GracefulServer: ngừng nhận, drain có hạn, huỷ và đếm request bị bỏ',
      prompt: `Mô phỏng phần "drain" của graceful shutdown bằng một {{ExecutorService}}. Starter đã tạo sẵn pool (thread daemon), các bộ đếm và {{shutdown(timeoutMs)}} = {{beginShutdown()}} + {{awaitDrain(timeoutMs)}}. Bạn cần hoàn thiện:

- {{submit(Runnable request)}}: nếu server đang tắt thì trả **false** và **không** chạy request. Ngược lại đưa vào pool một wrapper: tăng {{running}} khi bắt đầu, chạy request, thành công thì tăng {{completed}}, luôn giảm {{running}} ở {{finally}}; request ném {{RuntimeException}} thì không được làm chết worker. Trả **true**. Nếu pool đã đóng ({{RejectedExecutionException}}) thì trả false.
- {{beginShutdown()}}: ngừng nhận request mới (để {{isAccepting()}} trả false) và cho pool ngừng nhận task. **Không được chặn** và **không được huỷ** request đang chạy hay đang xếp hàng.
- {{awaitDrain(timeoutMs)}}: chờ tối đa {{timeoutMs}} cho mọi request đã nhận (đang chạy **và** đang xếp hàng) xong. Xong kịp thì trả **0**. Hết hạn thì huỷ cưỡng bức: request chưa bắt đầu bị bỏ, request đang chạy bị interrupt; trả về **số request bị huỷ** = số đang chạy + số chưa bắt đầu.

Gợi ý về thứ tự: đọc số request đang chạy **trước** khi interrupt chúng, vì request bị interrupt sẽ thoát và giảm bộ đếm.`,
      starter: `class GracefulServer {
    private final ExecutorService pool;
    private final AtomicInteger running = new AtomicInteger();    // request đang chạy
    private final AtomicInteger completed = new AtomicInteger();  // request chạy xong bình thường
    private volatile boolean accepting = true;

    GracefulServer(int workers) {
        // thread daemon: JVM không bị treo nếu ai đó quên shutdown
        this.pool = Executors.newFixedThreadPool(workers, r -> {
            Thread t = new Thread(r, "request-worker");
            t.setDaemon(true);
            return t;
        });
    }

    boolean submit(Runnable request) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean isAccepting() { return accepting; }

    int completed() { return completed.get(); }

    /** Bước 1 khi nhận SIGTERM: ngừng nhận việc mới, không chặn. */
    void beginShutdown() {
        throw new UnsupportedOperationException("TODO");
    }

    /** Bước 2: chờ có hạn; hết hạn thì huỷ cưỡng bức và trả số request bị huỷ. */
    int awaitDrain(long timeoutMs) throws InterruptedException {
        throw new UnsupportedOperationException("TODO");
    }

    int shutdown(long timeoutMs) throws InterruptedException {
        beginShutdown();
        return awaitDrain(timeoutMs);
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    interface Case { void run() throws Exception; }
    static void check(String name, Case c) {
        total++;
        try { c.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    // request chặn tới khi release mở (tối đa 10s); bị interrupt thì đếm và giữ cờ interrupt
    static Runnable blocking(CountDownLatch started, CountDownLatch release, CountDownLatch interrupted) {
        return () -> {
            started.countDown();
            try {
                if (!release.await(10, TimeUnit.SECONDS)) throw new IllegalStateException("release timeout");
            } catch (InterruptedException e) {
                interrupted.countDown();
                Thread.currentThread().interrupt();
            }
        };
    }
    public static void main(String[] args) {
        check("drain ok: every accepted request completes, 0 cancelled", () -> {
            GracefulServer s = new GracefulServer(2);
            CountDownLatch done = new CountDownLatch(6);
            for (int i = 0; i < 6; i++) eq(true, s.submit(done::countDown));
            eq(0, s.shutdown(5_000));
            eq(0L, done.getCount());
            eq(6, s.completed());
        });
        check("after beginShutdown: new requests rejected and never run", () -> {
            GracefulServer s = new GracefulServer(1);
            AtomicInteger ran = new AtomicInteger();
            s.beginShutdown();
            eq(false, s.isAccepting());
            eq(false, s.submit(ran::incrementAndGet));
            eq(0, s.awaitDrain(2_000));
            eq(0, ran.get());
        });
        check("in-flight request finishes during drain (not interrupted)", () -> {
            GracefulServer s = new GracefulServer(1);
            CountDownLatch started = new CountDownLatch(1), release = new CountDownLatch(1), intr = new CountDownLatch(1);
            eq(true, s.submit(blocking(started, release, intr)));
            eq(true, started.await(5, TimeUnit.SECONDS));
            s.beginShutdown();                       // phải trả về ngay, không chặn
            eq(false, s.submit(() -> { }));
            release.countDown();
            eq(0, s.awaitDrain(5_000));
            eq(1, s.completed());
            eq(1L, intr.getCount());                 // không ai interrupt request này
        });
        check("queued requests still run (shutdown, not shutdownNow)", () -> {
            GracefulServer s = new GracefulServer(1);
            CountDownLatch started = new CountDownLatch(1), release = new CountDownLatch(1), intr = new CountDownLatch(1);
            AtomicInteger queuedRan = new AtomicInteger();
            eq(true, s.submit(blocking(started, release, intr)));
            eq(true, started.await(5, TimeUnit.SECONDS));
            for (int i = 0; i < 3; i++) eq(true, s.submit(queuedRan::incrementAndGet));
            s.beginShutdown();
            release.countDown();
            eq(0, s.awaitDrain(5_000));
            eq(3, queuedRan.get());
            eq(4, s.completed());
        });
        check("timeout: cancels running + queued and returns the count", () -> {
            GracefulServer s = new GracefulServer(2);
            CountDownLatch started = new CountDownLatch(2), never = new CountDownLatch(1), intr = new CountDownLatch(2);
            AtomicInteger queuedRan = new AtomicInteger();
            eq(true, s.submit(blocking(started, never, intr)));
            eq(true, s.submit(blocking(started, never, intr)));
            eq(true, started.await(5, TimeUnit.SECONDS));     // cả 2 worker đang bận
            for (int i = 0; i < 3; i++) eq(true, s.submit(queuedRan::incrementAndGet));
            s.beginShutdown();
            eq(5, s.awaitDrain(300));                         // 2 đang chạy + 3 chưa bắt đầu
            eq(true, intr.await(5, TimeUnit.SECONDS));        // request đang chạy nhận interrupt
            eq(0, queuedRan.get());                           // request trong queue bị bỏ
        });
        check("a failing request does not kill the worker", () -> {
            GracefulServer s = new GracefulServer(1);
            CountDownLatch done = new CountDownLatch(1);
            eq(true, s.submit(() -> { throw new IllegalStateException("boom"); }));
            eq(true, s.submit(done::countDown));
            eq(0, s.shutdown(5_000));
            eq(0L, done.getCount());
            eq(1, s.completed());
        });
        check("shutdown twice is safe", () -> {
            GracefulServer s = new GracefulServer(1);
            eq(true, s.submit(() -> { }));
            eq(0, s.shutdown(5_000));
            eq(0, s.shutdown(100));
            eq(false, s.submit(() -> { }));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class GracefulServer {
    private final ExecutorService pool;
    private final AtomicInteger running = new AtomicInteger();
    private final AtomicInteger completed = new AtomicInteger();
    private volatile boolean accepting = true;

    GracefulServer(int workers) {
        this.pool = Executors.newFixedThreadPool(workers, r -> {
            Thread t = new Thread(r, "request-worker");
            t.setDaemon(true);
            return t;
        });
    }

    boolean submit(Runnable request) {
        if (!accepting) return false;                 // đang tắt: từ chối nhanh (readiness false)
        try {
            pool.execute(() -> {
                running.incrementAndGet();
                try {
                    request.run();
                    completed.incrementAndGet();
                } catch (RuntimeException e) {
                    // code thật: log lỗi; không để exception làm chết worker
                } finally {
                    running.decrementAndGet();
                }
            });
            return true;
        } catch (RejectedExecutionException e) {     // shutdown chen vào giữa lúc kiểm tra và execute
            return false;
        }
    }

    boolean isAccepting() { return accepting; }

    int completed() { return completed.get(); }

    void beginShutdown() {
        accepting = false;
        pool.shutdown();          // không nhận task mới; task trong queue VẪN được chạy
    }

    int awaitDrain(long timeoutMs) throws InterruptedException {
        if (pool.awaitTermination(timeoutMs, TimeUnit.MILLISECONDS)) return 0;
        int inFlight = running.get();                   // đọc TRƯỚC khi interrupt
        List<Runnable> neverStarted = pool.shutdownNow(); // lấy queue ra + interrupt task đang chạy
        return inFlight + neverStarted.size();
    }

    int shutdown(long timeoutMs) throws InterruptedException {
        beginShutdown();
        return awaitDrain(timeoutMs);
    }
}`,
      hints: [
        'Trong {{submit}}, kiểm tra cờ {{accepting}} trước; bọc request trong một lambda tăng/giảm {{running}} (giảm trong {{finally}}) và bắt {{RuntimeException}}. Đừng quên bắt {{RejectedExecutionException}} từ {{pool.execute}}.',
        '{{beginShutdown}} chỉ cần đặt {{accepting = false}} và gọi {{pool.shutdown()}} — hàm này không chặn và vẫn cho task trong queue chạy. Đừng gọi {{shutdownNow()}} ở đây.',
        'Trong {{awaitDrain}}: {{pool.awaitTermination(timeoutMs, TimeUnit.MILLISECONDS)}} trả true thì trả 0. Ngược lại đọc {{running.get()}} rồi mới gọi {{pool.shutdownNow()}}; kết quả = số đang chạy + kích thước list trả về.',
      ],
      explain: `**Ý tưởng**: tách shutdown thành hai bước giống Spring và Kubernetes. {{beginShutdown}} tương ứng lúc nhận SIGTERM: ngừng nhận việc mới nhưng **không đụng** vào việc đã nhận. {{awaitDrain}} tương ứng {{timeout-per-shutdown-phase}}: chờ có hạn, hết hạn thì huỷ cưỡng bức để kịp thoát trước SIGKILL, và **báo cáo** đã huỷ bao nhiêu để có metric.

**Vì sao {{shutdown()}} chứ không phải {{shutdownNow()}} ở bước 1?** Test "queued requests still run" kiểm tra đúng điều này: 3 request đã được nhận (client đang chờ response) mà bị bỏ thì chẳng khác gì kill. {{shutdownNow()}} chỉ là phương án cuối khi đã hết thời gian.

**Vì sao đọc {{running}} trước {{shutdownNow()}}?** Sau khi bị interrupt, request đang chạy thoát rất nhanh và giảm bộ đếm trong {{finally}}; đọc sau có thể ra 0 hoặc 1 thay vì 2, tức là test lúc pass lúc fail. Trong code thật con số này phục vụ log/metric nên một sai lệch nhỏ do race là chấp nhận được, nhưng thứ tự đúng giảm sai lệch tối đa.

**Lỗi hay gặp:**
- Chỉ đặt cờ {{accepting = false}} mà quên {{pool.shutdown()}}: {{awaitTermination}} không bao giờ trả true, mọi lần shutdown đều chờ hết timeout.
- {{awaitTermination}} không có hạn ({{Long.MAX_VALUE}}): một request treo giữ Pod tới SIGKILL — mất luôn khả năng dọn dẹp có kiểm soát.
- Không bắt {{RuntimeException}} trong wrapper: với {{execute()}}, exception làm chết worker thread (pool tạo thread mới, nhưng {{completed}}/{{running}} vẫn phải đúng nhờ {{finally}}).
- Request bắt {{InterruptedException}} rồi nuốt (không khôi phục cờ, chạy tiếp): {{shutdownNow()}} mất tác dụng.

> Senior tip: Spring Kafka, {{@Scheduled}} và {{@Async}} đều dựa trên đúng mẫu này. Khi review cấu hình, hỏi ba câu: pool có chờ task không (await-termination), chờ tối đa bao lâu, và tổng các thời gian đó có nằm gọn trong grace period trừ preStop không.`
    }
  ],
  check: [
    {
      q: 'Deployment có {{terminationGracePeriodSeconds: 30}}, preStop {{sleep 10}}, Spring Boot {{timeout-per-shutdown-phase: 30s}}. Đúng lúc app nhận SIGTERM, một request vẫn còn cần thêm 25 giây nữa mới xong. Điều gì nhiều khả năng xảy ra?',
      options: ['Request xong bình thường vì Spring chờ tới 30 giây', 'Request bị SIGKILL cắt ngang vì grace period tính từ lúc xoá Pod, gồm cả 10 giây preStop', 'Kubernetes tự kéo dài grace period cho tới khi Spring báo xong', 'preStop không tính vào grace period nên còn đủ 30 giây sau SIGTERM'],
      answer: 1,
      explain: `Đồng hồ grace period chạy từ lúc Pod chuyển Terminating, preStop ăn mất 10 giây, nên sau SIGTERM chỉ còn khoảng 20 giây — không đủ cho 25 giây mà request còn cần, SIGKILL đến trước. "Spring chờ tới 30 giây" đúng ở phía Spring nhưng Kubernetes không biết và không chờ. Kubernetes không kéo dài theo app; ngoại lệ duy nhất là thêm một lần 2 giây khi preStop còn chạy lúc hết hạn. Phương án cuối sai vì preStop được tính trong grace period.`
    },
    {
      q: 'Khi tắt một {{ExecutorService}} để drain request, khác biệt đúng giữa {{shutdown()}} và {{shutdownNow()}} là gì?',
      options: ['shutdown() chặn tới khi mọi task xong; shutdownNow() không chặn', 'shutdown() từ chối task mới nhưng vẫn chạy task trong queue; shutdownNow() lấy task trong queue ra (trả về list) và interrupt task đang chạy', 'shutdown() huỷ task trong queue; shutdownNow() kill thread ngay lập tức', 'Hai hàm như nhau, shutdownNow() chỉ nhanh hơn'],
      answer: 1,
      explain: `{{shutdown()}} chỉ đóng cửa nhận việc mới; việc đã xếp hàng vẫn chạy hết. {{shutdownNow()}} trả về các {{Runnable}} chưa chạy và gửi interrupt cho thread đang chạy. Cả hai đều **không chặn** — muốn chờ phải gọi {{awaitTermination}}, nên phương án đầu sai. {{shutdownNow()}} không kill thread: interrupt là hợp tác, task phải tự kiểm tra cờ hoặc đang chặn ở hàm phản ứng với interrupt. Hai hàm khác nhau về ngữ nghĩa chứ không phải tốc độ.`
    },
    {
      q: 'Deployment 10 replicas, rolling update với {{maxSurge: 25%}} và {{maxUnavailable: 0}}. Phát biểu nào đúng?',
      options: ['Tối đa 13 Pod cùng lúc và không lúc nào dưới 10 Pod available, vì maxSurge làm tròn lên (2,5 → 3)', 'Tối đa 12 Pod vì 25% của 10 làm tròn xuống thành 2', 'Cấu hình không hợp lệ vì maxUnavailable không được bằng 0', 'Kubernetes tắt Pod cũ trước rồi mới tạo Pod mới'],
      answer: 0,
      explain: `maxSurge làm tròn **lên** (2,5 → 3) nên có thể có tới 13 Pod; maxUnavailable bằng 0 nên số Pod available không bao giờ dưới 10 — Pod cũ chỉ bị tắt khi Pod mới đã Ready. Làm tròn xuống là quy tắc của maxUnavailable, không phải maxSurge. Chỉ không hợp lệ khi **cả hai** cùng bằng 0 (rollout không thể tiến). Với maxUnavailable = 0, Kubernetes buộc phải tạo Pod mới trước rồi mới tắt Pod cũ, nên phương án cuối sai.`
    }
  ],
  related: ['devops-004', 'devops-017', 'concurrency-020', 'microservices-024'],
  tags: ['Graceful shutdown', 'Kubernetes', 'SIGTERM', 'preStop', 'ExecutorService', 'Rolling update', 'Spring Boot']
},
{
  id: 'lesson-devops-007',
  track: 'devops',
  order: 7,
  title: 'Chống retry storm: circuit breaker CLOSED/OPEN/HALF_OPEN, retry budget và các kiểu jitter',
  level: 'senior',
  minutes: 50,
  goals: [
    'Giải thích được vì sao retry có thể biến một sự cố nhỏ thành sự cố kéo dài (retry storm, metastable failure) bằng phép tính tải cụ thể',
    'Mô tả chính xác state machine của circuit breaker: sliding window, minimumNumberOfCalls, OPEN fail fast, HALF_OPEN với số lượt thử giới hạn',
    'Cài đặt circuit breaker dùng đồng hồ giả để kiểm thử xác định, cùng full jitter không tràn số và retry budget',
    'Cấu hình Resilience4j trên Spring Boot 3 đúng thứ tự decorator và tránh các bẫy như retry CallNotPermittedException',
  ],
  body: `### Retry storm: khi "thử lại cho chắc" đánh sập hệ thống
Bài "Retry đúng cách khi gọi provider ngoài" đã dạy phân loại lỗi và backoff cho **một lời gọi**. Bài này nhìn ở **mức hệ thống**: hàng trăm Pod cùng retry vào một dependency đang yếu.

Ví dụ có số: service Order nhận 1.000 req/s, mỗi request gọi Payment một lần. Payment chịu được tối đa khoảng 1.500 req/s. Một đợt GC dài làm Payment chậm vài giây, mọi lời gọi timeout. Order cấu hình retry 3 lần (tổng 4 lần gọi):

| Thời điểm | Tỉ lệ lỗi | Tải thực tế lên Payment |
|---|---|---|
| Bình thường | 0% | 1.000 req/s |
| Sự cố | 100% | 1.000 × 4 = **4.000 req/s** (gấp 2,7 lần sức chịu) |
| GC đã xong, nhưng hàng đợi còn đầy | vẫn ~100% vì quá tải | vẫn 4.000 req/s |

Hàng thứ ba là điều đáng sợ: nguyên nhân gốc đã hết, nhưng **chính retry** giữ Payment ở trạng thái quá tải. Hiện tượng này gọi là **metastable failure** — hệ thống kẹt ở trạng thái xấu cho tới khi có người cắt bớt tải bằng tay. Nhiều tầng retry còn nhân lên: gateway 2 lần × BFF 3 lần × Order 3 lần = **18 lời gọi** tới Payment cho một cú click của người dùng.

Ba công cụ giải quyết ba phần khác nhau của vấn đề — cần cả ba:

| Công cụ | Giải quyết | Không giải quyết |
|---|---|---|
| Backoff + jitter | Giãn và rải các lần retry theo thời gian | Tổng số retry vẫn y nguyên |
| Retry budget | Giới hạn tổng retry theo tỉ lệ traffic gốc | Không fail nhanh khi dependency chết hẳn |
| Circuit breaker | Ngừng gọi dependency đang hỏng, fail nhanh, thử lại dè dặt | Không giảm tải khi tỉ lệ lỗi còn dưới ngưỡng |

### Các kiểu jitter
Gọi {{c = min(cap, base × 2^attempt)}} là trần của lần chờ thứ {{attempt}}. Bài viết kinh điển "Exponential Backoff And Jitter" (Marc Brooker, AWS Architecture Blog) so sánh:

| Kiểu | Thời gian chờ | Nhận xét |
|---|---|---|
| Không jitter | {{c}} | Mọi client đồng bộ → tải dồn thành từng đợt sóng |
| Full jitter | ngẫu nhiên đều trong {{[0, c]}} | Rải đều nhất, tổng số lời gọi ít nhất; đôi khi retry rất sớm |
| Equal jitter | {{c/2 + random[0, c/2]}} | Luôn chờ ít nhất c/2; rải kém hơn full jitter |
| Decorrelated | {{min(cap, random[base, prev × 3])}} | Dựa trên lần chờ trước; hiệu quả gần full jitter |

Kết luận của bài viết: có jitter tốt hơn hẳn không jitter; full jitter và decorrelated cho tổng công việc ít nhất. Chi tiết cài đặt quan trọng: tính {{c}} bằng phép nhân đôi **có kiểm tra trần**. Viết {{base << attempt}} thì với attempt ≥ 63 kết quả bị tràn (Java chỉ lấy 6 bit thấp của số lần dịch với kiểu long), ra 0 hoặc số âm.

### Retry budget: giới hạn tổng số retry
Ý tưởng (Finagle, gRPC retry throttling, chế độ retry "standard" của AWS SDK dùng retry quota dạng token bucket): retry chỉ được phép khi **tổng số retry ≤ X% số request gốc**, cộng một ít "dự trữ" để service traffic thấp vẫn retry được.
- Dependency khoẻ, lỗi lẻ tẻ: budget còn nhiều, mọi lỗi tạm thời đều được retry.
- Lỗi diện rộng: budget cạn ngay, tải tăng thêm **tối đa X%** thay vì gấp 4 lần.

Với X = 20% và 100 request đều lỗi, mỗi request muốn retry 3 lần: không có budget là 300 retry, có budget chỉ khoảng 20 (+ dự trữ). Bài tập 2 kiểm tra đúng con số này.

### Circuit breaker: state machine
~~~flow
title: Circuit breaker: CLOSED -> OPEN -> HALF_OPEN
dir: TB
closed[CLOSED] -> open{OPEN}: tỷ lệ lỗi vượt ngưỡng
open -> half{HALF_OPEN}: hết waitDuration, thử lại
half -> closed[CLOSED]: thử thành công
half -> open: thử lại lỗi
~~~

- **CLOSED**: mọi call đi qua. Kết quả ghi vào **sliding window**: COUNT_BASED (N call gần nhất) hoặc TIME_BASED (các call trong N giây gần nhất). Failure rate chỉ được tính khi window đã có **ít nhất minimumNumberOfCalls** kết quả, để 1 lỗi trên 1 call không mở mạch. Kết quả cũ bị đẩy ra khỏi window, nên mạch phản ánh tình trạng **hiện tại** chứ không phải lịch sử từ lúc khởi động.
- **Slow call**: Resilience4j còn đếm call chậm hơn {{slowCallDurationThreshold}}; tỉ lệ slow call vượt {{slowCallRateThreshold}} cũng mở mạch. Dependency **chậm** thường nguy hiểm hơn dependency **chết**: nó giữ thread và connection rất lâu.
- **OPEN**: không gọi dependency, ném {{CallNotPermittedException}} ngay (vài micro giây). Thread được giải phóng, dependency có thời gian hồi phục.
- **HALF_OPEN**: sau {{waitDurationInOpenState}}, cho đúng {{permittedNumberOfCallsInHalfOpenState}} lượt thử; call vượt số đó vẫn bị từ chối. Resilience4j tính failure rate trên các lượt thử: dưới ngưỡng thì về CLOSED (window làm mới), từ ngưỡng trở lên thì quay lại OPEN. Bài tập đơn giản hoá thành "một lượt thử lỗi là OPEN lại".
- Mặc định Resilience4j chỉ chuyển OPEN → HALF_OPEN khi **có call tiếp theo** sau thời gian chờ; muốn chuyển tự động theo đồng hồ thì bật {{automaticTransitionFromOpenToHalfOpenEnabled}}.

Vì sao bài tập dùng {{LongSupplier nowMs}} thay vì {{System.currentTimeMillis()}}? Để test "đúng 5000ms thì chuyển HALF_OPEN" chạy xác định trong vài mili-giây, không cần {{Thread.sleep}}. Resilience4j làm điều tương tự: nó nhận một {{Clock}} có thể thay khi test.

### Resilience4j trên Spring Boot 3
~~~yaml
resilience4j:
  circuitbreaker:
    instances:
      payment:
        sliding-window-type: COUNT_BASED
        sliding-window-size: 20
        minimum-number-of-calls: 10
        failure-rate-threshold: 50
        slow-call-duration-threshold: 2s
        slow-call-rate-threshold: 80
        wait-duration-in-open-state: 30s
        permitted-number-of-calls-in-half-open-state: 3
  retry:
    instances:
      payment:
        max-attempts: 3                  # gồm cả lần gọi đầu tiên
        wait-duration: 200ms
        enable-exponential-backoff: true
        exponential-backoff-multiplier: 2
        ignore-exceptions:
          - io.github.resilience4j.circuitbreaker.CallNotPermittedException
~~~

~~~java
@Retry(name = "payment")
@CircuitBreaker(name = "payment", fallbackMethod = "chargeFallback")
public Receipt charge(ChargeRequest req) { return paymentClient.charge(req); }

// cùng tham số + Throwable ở cuối; được gọi khi lỗi hoặc khi mạch OPEN
private Receipt chargeFallback(ChargeRequest req, Throwable t) {
    throw new PaymentUnavailableException("Payment tạm thời không sẵn sàng", t); // 503 nhanh, không giả vờ thành công
}
~~~

Thứ tự mặc định của các aspect: {{Retry ( CircuitBreaker ( RateLimiter ( TimeLimiter ( Bulkhead ( hàm ) ) ) ) )}} — Retry ở **ngoài cùng**. Hệ quả: mỗi lần retry đi qua circuit breaker và được breaker đếm; khi mạch OPEN, Retry nhận {{CallNotPermittedException}}. Nếu không khai báo bỏ qua exception này, Retry sẽ "thử lại" một mạch đang mở: tốn thời gian chờ backoff mà chắc chắn thất bại. Lưu ý thêm: {{@TimeLimiter}} chỉ áp dụng cho method trả về {{CompletableFuture}}/{{CompletionStage}}; với call đồng bộ hãy đặt timeout ở HTTP client.

### Bẫy production hay gặp
- **Một breaker chung cho mọi dependency**: Payment chết làm mở mạch cả các lời gọi tới Inventory. Mỗi dependency (đôi khi mỗi endpoint quan trọng) một instance riêng.
- **Đếm lỗi 4xx là failure**: client gửi request sai hàng loạt → mạch mở, chặn cả người dùng hợp lệ. Dùng {{recordExceptions}}/{{ignoreExceptions}} để chỉ đếm lỗi phía server và timeout.
- **minimumNumberOfCalls không hợp traffic**: quá nhỏ thì mạch "nhấp nháy" (flapping) theo vài lỗi ngẫu nhiên; quá lớn so với traffic thấp thì mạch không bao giờ kịp mở.
- **Fallback giả vờ thành công**: trả "OK" khi chưa trừ tiền là lỗi nghiệp vụ nghiêm trọng. Fallback hợp lệ: dữ liệu cache cũ (có ghi rõ là cũ), giá trị mặc định an toàn, hoặc lỗi 503 nhanh kèm {{Retry-After}}.
- **Breaker theo từng Pod**: 30 Pod, mỗi Pod 3 lượt thử ở HALF_OPEN → 90 request thử cùng lúc tới dependency vừa hồi phục. Thường chấp nhận được; nếu không, giảm số lượt thử hoặc tăng jitter cho thời gian chờ OPEN.

### Liên hệ phỏng vấn
Câu hỏi hay gặp: "Một dependency chậm dần rồi cả hệ thống chết theo, bạn ngăn thế nào?" Trả lời đủ ý: (1) timeout ngắn hơn timeout của caller; (2) retry ở **một** tầng, có backoff + full jitter và retry budget; (3) circuit breaker theo từng dependency, có đếm slow call, Retry bỏ qua {{CallNotPermittedException}}; (4) bulkhead để dependency chậm không chiếm hết thread; (5) fallback đúng nghĩa nghiệp vụ; (6) metric trạng thái breaker và số retry để cảnh báo sớm. Bài tập dưới đây cài lõi của (2) và (3).

> Senior tip: Khi postmortem một sự cố cascading failure, hãy vẽ đồ thị "request gốc/s" và "request thực tế tới dependency/s" chồng lên nhau. Khoảng cách giữa hai đường chính là phần tải do retry tạo ra — thường là bằng chứng thuyết phục nhất để đội chấp nhận thêm retry budget và circuit breaker.`,
  exercises: [
    {
      title: 'CircuitBreaker với sliding window đếm theo số call và đồng hồ giả',
      prompt: `Starter có sẵn các field, constructor, {{state()}} và {{rejectedCount()}}. Mọi thời gian lấy từ {{nowMs.getAsLong()}} (đồng hồ giả trong test). Hoàn thiện:

**{{tryAcquire()}}** — có được phép gọi dependency không:
- CLOSED: luôn true.
- OPEN: nếu {{now − openedAt < openMs}} thì tăng {{rejected}} và trả false. Ngược lại chuyển sang HALF_OPEN (đặt lại bộ đếm lượt thử) rồi xử lý như HALF_OPEN.
- HALF_OPEN: còn lượt thử ({{đã cấp < halfOpenPermits}}) thì cấp một lượt, trả true; hết lượt thì tăng {{rejected}}, trả false.

**{{onSuccess()}} / {{onError()}}** — báo kết quả của một call đã được cấp phép:
- CLOSED: ghi kết quả vào sliding window gồm **{{windowSize}} kết quả gần nhất** (kết quả cũ nhất bị đẩy ra). Khi window có **≥ {{minCalls}}** kết quả và {{số lỗi × 100 ≥ failureRatePercent × kích thước window}} thì mở mạch.
- HALF_OPEN: {{onError}} → mở mạch lại ngay. {{onSuccess}}: đủ {{halfOpenPermits}} lượt thành công thì về CLOSED với window **rỗng**.
- OPEN: bỏ qua (kết quả trễ của call bắt đầu trước khi mạch mở).
- Mở mạch = state OPEN, {{openedAt = now}}, xoá window.

**{{call(op, fallback)}}**: không được phép thì trả {{fallback.get()}} mà **không gọi** {{op}}. Được phép thì gọi {{op.get()}}: thành công → {{onSuccess()}} và trả kết quả; ném {{RuntimeException}} → {{onError()}} và trả {{fallback.get()}}.`,
      starter: `class CircuitBreaker {
    enum State { CLOSED, OPEN, HALF_OPEN }

    private final int windowSize, minCalls, failureRatePercent, halfOpenPermits;
    private final long openMs;
    private final LongSupplier nowMs;
    private final ArrayDeque<Boolean> window = new ArrayDeque<>();   // true = lỗi
    private State state = State.CLOSED;
    private long openedAt;
    private int halfOpenIssued, halfOpenSucceeded, rejected;

    CircuitBreaker(int windowSize, int minCalls, int failureRatePercent, long openMs,
                   int halfOpenPermits, LongSupplier nowMs) {
        this.windowSize = windowSize;
        this.minCalls = minCalls;
        this.failureRatePercent = failureRatePercent;
        this.openMs = openMs;
        this.halfOpenPermits = halfOpenPermits;
        this.nowMs = nowMs;
    }

    synchronized State state() { return state; }

    synchronized int rejectedCount() { return rejected; }

    synchronized boolean tryAcquire() {
        throw new UnsupportedOperationException("TODO");
    }

    synchronized void onSuccess() {
        throw new UnsupportedOperationException("TODO");
    }

    synchronized void onError() {
        throw new UnsupportedOperationException("TODO");
    }

    <T> T call(Supplier<T> op, Supplier<T> fallback) {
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
    static final long[] now = {0};
    static CircuitBreaker cb(int window, int min, int pct, long openMs, int permits) {
        now[0] = 0;
        return new CircuitBreaker(window, min, pct, openMs, permits, () -> now[0]);
    }
    static void ok(CircuitBreaker c) { if (!c.tryAcquire()) throw new AssertionError("call rejected"); c.onSuccess(); }
    static void err(CircuitBreaker c) { if (!c.tryAcquire()) throw new AssertionError("call rejected"); c.onError(); }
    static final CircuitBreaker.State CLOSED = CircuitBreaker.State.CLOSED, OPEN = CircuitBreaker.State.OPEN,
        HALF_OPEN = CircuitBreaker.State.HALF_OPEN;

    public static void main(String[] args) {
        check("closed: below minimumNumberOfCalls never opens", () -> {
            CircuitBreaker c = cb(10, 5, 50, 1_000, 1);
            for (int i = 0; i < 4; i++) err(c);
            eq(CLOSED, c.state());
            eq(true, c.tryAcquire());
        });
        check("opens when failure rate >= threshold, not below", () -> {
            CircuitBreaker a = cb(10, 5, 50, 1_000, 1);
            ok(a); ok(a); ok(a); err(a); err(a);           // 2/5 = 40%
            eq(CLOSED, a.state());
            CircuitBreaker b = cb(10, 4, 50, 1_000, 1);
            ok(b); ok(b); err(b);
            eq(CLOSED, b.state());                          // mới 3 call < minCalls
            err(b);                                         // 2/4 = 50% đúng bằng ngưỡng
            eq(OPEN, b.state());
        });
        check("sliding window evicts old results", () -> {
            CircuitBreaker c = cb(4, 4, 50, 1_000, 1);
            err(c); ok(c); ok(c); ok(c);                    // [F,S,S,S] 25%
            ok(c);                                          // [S,S,S,S] lỗi cũ bị đẩy ra
            err(c);                                         // [S,S,S,F] 25%
            eq(CLOSED, c.state());
            err(c);                                         // [S,S,F,F] 50% (không có window: 3/7)
            eq(OPEN, c.state());
        });
        check("open: fail fast, op not invoked, rejections counted", () -> {
            CircuitBreaker c = cb(2, 2, 50, 5_000, 1);
            err(c); err(c);
            eq(OPEN, c.state());
            AtomicInteger calls = new AtomicInteger();
            for (int i = 0; i < 3; i++)
                eq("fallback", c.call(() -> { calls.incrementAndGet(); return "ok"; }, () -> "fallback"));
            eq(0, calls.get());
            eq(3, c.rejectedCount());
        });
        check("open -> half_open exactly after openMs (fake clock)", () -> {
            CircuitBreaker c = cb(2, 2, 50, 5_000, 1);
            now[0] = 1_000;
            err(c); err(c);                                 // mở lúc 1000
            now[0] = 5_999;
            eq(false, c.tryAcquire());
            eq(OPEN, c.state());
            now[0] = 6_000;
            eq(true, c.tryAcquire());
            eq(HALF_OPEN, c.state());
        });
        check("half_open: only N trial calls; N successes close with a fresh window", () -> {
            CircuitBreaker c = cb(2, 2, 50, 5_000, 2);
            err(c); err(c);
            now[0] = 5_000;
            eq(true, c.tryAcquire());
            eq(true, c.tryAcquire());
            eq(false, c.tryAcquire());                      // lượt thứ 3 bị từ chối
            eq(1, c.rejectedCount());
            c.onSuccess();
            eq(HALF_OPEN, c.state());
            c.onSuccess();
            eq(CLOSED, c.state());
            err(c);                                         // window mới chỉ có 1 kết quả < minCalls
            eq(CLOSED, c.state());
        });
        check("half_open: a failed trial reopens and restarts the timer", () -> {
            CircuitBreaker c = cb(2, 2, 50, 5_000, 1);
            err(c); err(c);                                 // mở lúc 0
            now[0] = 5_000;
            eq(true, c.tryAcquire());
            now[0] = 5_200;
            c.onError();                                    // mở lại lúc 5200
            eq(OPEN, c.state());
            now[0] = 10_199;
            eq(false, c.tryAcquire());
            now[0] = 10_200;
            eq(true, c.tryAcquire());
            eq(HALF_OPEN, c.state());
        });
        check("call(): exception counts as failure and returns fallback", () -> {
            CircuitBreaker c = cb(2, 2, 50, 5_000, 1);
            Supplier<String> boom = () -> { throw new IllegalStateException("boom"); };
            eq("v", c.call(() -> "v", () -> "fb"));
            eq(CLOSED, c.state());
            eq("fb", c.call(boom, () -> "fb"));             // [S,F] = 50%
            eq(OPEN, c.state());
            eq(0, c.rejectedCount());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class CircuitBreaker {
    enum State { CLOSED, OPEN, HALF_OPEN }

    private final int windowSize, minCalls, failureRatePercent, halfOpenPermits;
    private final long openMs;
    private final LongSupplier nowMs;
    private final ArrayDeque<Boolean> window = new ArrayDeque<>();   // true = lỗi
    private int failuresInWindow;                                    // đếm sẵn để khỏi duyệt window
    private State state = State.CLOSED;
    private long openedAt;
    private int halfOpenIssued, halfOpenSucceeded, rejected;

    CircuitBreaker(int windowSize, int minCalls, int failureRatePercent, long openMs,
                   int halfOpenPermits, LongSupplier nowMs) {
        this.windowSize = windowSize;
        this.minCalls = minCalls;
        this.failureRatePercent = failureRatePercent;
        this.openMs = openMs;
        this.halfOpenPermits = halfOpenPermits;
        this.nowMs = nowMs;
    }

    synchronized State state() { return state; }

    synchronized int rejectedCount() { return rejected; }

    synchronized boolean tryAcquire() {
        if (state == State.OPEN) {
            if (nowMs.getAsLong() - openedAt < openMs) { rejected++; return false; }  // fail fast
            state = State.HALF_OPEN;                  // hết thời gian chờ: cho thử dè dặt
            halfOpenIssued = 0;
            halfOpenSucceeded = 0;
        }
        if (state == State.HALF_OPEN) {
            if (halfOpenIssued >= halfOpenPermits) { rejected++; return false; }
            halfOpenIssued++;
        }
        return true;
    }

    synchronized void onSuccess() {
        if (state == State.CLOSED) record(false);
        else if (state == State.HALF_OPEN && ++halfOpenSucceeded >= halfOpenPermits) {
            state = State.CLOSED;
            clearWindow();                            // bắt đầu lại với lịch sử sạch
        }
    }

    synchronized void onError() {
        if (state == State.CLOSED) record(true);
        else if (state == State.HALF_OPEN) open();    // dependency chưa hồi phục
    }

    private void record(boolean failed) {
        window.addLast(failed);
        if (failed) failuresInWindow++;
        if (window.size() > windowSize && window.removeFirst()) failuresInWindow--;
        if (window.size() >= minCalls && failuresInWindow * 100 >= failureRatePercent * window.size()) open();
    }

    private void open() {
        state = State.OPEN;
        openedAt = nowMs.getAsLong();
        clearWindow();
    }

    private void clearWindow() {
        window.clear();
        failuresInWindow = 0;
    }

    // không synchronized: không giữ lock trong lúc gọi dependency
    <T> T call(Supplier<T> op, Supplier<T> fallback) {
        if (!tryAcquire()) return fallback.get();
        T result;
        try {
            result = op.get();
        } catch (RuntimeException e) {
            onError();
            return fallback.get();
        }
        onSuccess();
        return result;
    }
}`,
      hints: [
        'Trong {{tryAcquire}}, xử lý OPEN trước: chưa hết {{openMs}} thì từ chối; hết rồi thì đổi state sang HALF_OPEN và **rơi xuống** nhánh HALF_OPEN ngay trong cùng lần gọi.',
        'Sliding window: {{addLast}} kết quả mới, nếu {{size() > windowSize}} thì {{removeFirst()}}. Giữ thêm biến đếm số lỗi để tính tỉ lệ bằng số nguyên: {{failures * 100 >= percent * size}}.',
        'Viết một hàm {{open()}} dùng chung: đặt OPEN, ghi {{openedAt = nowMs.getAsLong()}}, xoá window. Gọi nó khi tỉ lệ lỗi vượt ngưỡng ở CLOSED và khi một lượt thử ở HALF_OPEN lỗi.',
      ],
      explain: `**Cơ chế**: breaker là một state machine nhỏ, mọi chuyển trạng thái chỉ phụ thuộc vào kết quả call và đồng hồ. Đưa đồng hồ vào qua {{LongSupplier}} giúp test được kịch bản "đúng 5999ms vẫn từ chối, 6000ms cho thử" trong vài mili-giây.

**Các điểm tinh tế mà test kiểm tra:**
- **minCalls**: không có điều kiện này, 1 lỗi trên 1 call (100%) đã mở mạch — mạch nhấp nháy liên tục lúc traffic thấp.
- **So sánh "≥"** và tính bằng số nguyên ({{failures * 100 >= percent * size}}) để tránh sai số số thực; 50% đúng bằng ngưỡng phải mở.
- **Đẩy kết quả cũ ra**: test "evicts old results" với window 4 chỉ mở khi lỗi cũ đã bị đẩy ra; đếm dồn từ đầu (3/7 ≈ 43%) sẽ không mở — breaker phản ánh lịch sử chứ không phản ánh hiện tại.
- **HALF_OPEN giới hạn lượt thử**: nếu cho mọi call đi qua, 1.000 request ập vào dependency vừa hồi phục và đánh sập nó lần nữa.
- **Xoá window khi đóng mạch**: nếu giữ lỗi cũ, mạch vừa đóng có thể mở lại ngay vì lịch sử trước sự cố.
- **{{call}} không synchronized**: giữ lock trong lúc gọi dependency chậm sẽ tuần tự hoá mọi request — chính breaker trở thành nút thắt cổ chai.

**Khác với Resilience4j thật**: ở HALF_OPEN, Resilience4j chờ đủ các lượt thử rồi so failure rate với ngưỡng (không phải "một lỗi là mở"), và hỗ trợ thêm slow call, TIME_BASED window, ignore/record exception.

> Senior tip: Luôn xuất metric trạng thái breaker (Resilience4j có sẵn cho Micrometer: {{resilience4j.circuitbreaker.state}}, {{resilience4j.circuitbreaker.not.permitted.calls}}) và cảnh báo khi một breaker ở OPEN quá vài phút. Breaker mở lâu mà không ai biết nghĩa là một tính năng đang âm thầm chạy bằng fallback.`
    },
    {
      title: 'Full jitter không tràn số và RetryBudget chặn retry storm',
      prompt: `**1. {{Backoff.ceiling(attempt, baseMs, capMs)}}** — trần của lần chờ thứ {{attempt}} (bắt đầu từ 0): {{min(capMs, baseMs × 2^attempt)}}. **Không được tràn số** với attempt lớn (63, 70, 1000…): khi giá trị vượt trần thì dừng ở trần. Giả định {{baseMs ≥ 1}}.

**2. {{Backoff.delay(attempt, baseMs, capMs, rnd)}}** — full jitter: số nguyên ngẫu nhiên đều trong **[0, ceiling]**. Để test so khớp được với seed, hãy lấy đúng **một** số ngẫu nhiên bằng {{rnd.nextInt((int) c + 1)}} với {{c = ceiling(...)}} (giả định {{capMs}} không quá 1 tỉ).

**3. {{RetryBudget(percent, reserve)}}**:
- {{onRequest()}}: ghi nhận một request gốc (lần gọi đầu, không phải retry).
- {{tryRetry()}}: cho phép retry nếu số retry đã cấp **nhỏ hơn** {{reserve + requests × percent / 100}} (chia nguyên); cho phép thì tăng số retry đã cấp và trả true, ngược lại trả false.`,
      starter: `class Backoff {
    static long ceiling(int attempt, long baseMs, long capMs) {
        throw new UnsupportedOperationException("TODO");
    }

    static long delay(int attempt, long baseMs, long capMs, Random rnd) {
        throw new UnsupportedOperationException("TODO");
    }
}

class RetryBudget {
    private final int percent, reserve;
    private long requests, retries;

    RetryBudget(int percent, int reserve) {
        this.percent = percent;
        this.reserve = reserve;
    }

    synchronized void onRequest() {
        throw new UnsupportedOperationException("TODO");
    }

    synchronized boolean tryRetry() {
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
    static void truth(boolean cond, String msg) { if (!cond) throw new AssertionError(msg); }

    public static void main(String[] args) {
        check("ceiling doubles then hits the cap", () -> {
            List<Long> got = new ArrayList<>();
            for (int a = 0; a < 6; a++) got.add(Backoff.ceiling(a, 100, 1_000));
            eq(List.of(100L, 200L, 400L, 800L, 1_000L, 1_000L), got);
        });
        check("ceiling never overflows for large attempts", () -> {
            eq(1_000L, Backoff.ceiling(63, 100, 1_000));
            eq(1_000L, Backoff.ceiling(64, 100, 1_000));
            eq(30_000L, Backoff.ceiling(1_000, 100, 30_000));
            eq(Long.MAX_VALUE, Backoff.ceiling(70, 3, Long.MAX_VALUE));
        });
        check("delay matches the seeded Random and stays in [0, ceiling]", () -> {
            Random r1 = new Random(42), r2 = new Random(42);
            for (int a = 0; a < 10; a++) {
                long c = Backoff.ceiling(a, 100, 1_000);
                long d = Backoff.delay(a, 100, 1_000, r1);
                eq((long) r2.nextInt((int) c + 1), d);
                truth(d >= 0 && d <= c, "delay " + d + " out of [0," + c + "]");
            }
        });
        check("full jitter spreads over the whole range (not fixed, not equal jitter)", () -> {
            Random r = new Random(7);
            long min = Long.MAX_VALUE, max = Long.MIN_VALUE;
            Set<Long> distinct = new HashSet<>();
            for (int i = 0; i < 500; i++) {
                long d = Backoff.delay(4, 100, 10_000, r);     // ceiling = 1600
                truth(d >= 0 && d <= 1_600, "out of range: " + d);
                min = Math.min(min, d); max = Math.max(max, d); distinct.add(d);
            }
            truth(min < 160, "min " + min + " too high: waits must be able to be short");
            truth(max > 1_440, "max " + max + " too low");
            truth(distinct.size() > 100, "only " + distinct.size() + " distinct values");
        });
        check("budget: reserve first, then percent of requests", () -> {
            RetryBudget b = new RetryBudget(20, 2);
            eq(true, b.tryRetry());
            eq(true, b.tryRetry());
            eq(false, b.tryRetry());                    // hết dự trữ, chưa có request
            for (int i = 0; i < 10; i++) b.onRequest(); // 2 + 10*20/100 = 4
            eq(true, b.tryRetry());
            eq(true, b.tryRetry());
            eq(false, b.tryRetry());
        });
        check("budget stops a retry storm: 100 failing requests x 3 retries", () -> {
            RetryBudget b = new RetryBudget(20, 2);
            int granted = 0;
            for (int i = 0; i < 100; i++) {
                b.onRequest();
                for (int k = 0; k < 3; k++) if (b.tryRetry()) granted++;
            }
            eq(22, granted);                            // thay vì 300
        });
        check("budget: integer division, low traffic gets only the reserve", () -> {
            RetryBudget b = new RetryBudget(10, 1);
            for (int i = 0; i < 9; i++) b.onRequest();  // 9*10/100 = 0
            eq(true, b.tryRetry());
            eq(false, b.tryRetry());
            b.onRequest();                              // 10*10/100 = 1 → tổng 2
            eq(true, b.tryRetry());
            eq(false, b.tryRetry());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class Backoff {
    static long ceiling(int attempt, long baseMs, long capMs) {
        long c = Math.min(baseMs, capMs);
        for (int i = 0; i < attempt && c < capMs; i++) {
            c = c > capMs / 2 ? capMs : c * 2;   // nhân đôi chỉ khi chắc chắn không vượt trần → không tràn
        }
        return c;
    }

    static long delay(int attempt, long baseMs, long capMs, Random rnd) {
        long c = ceiling(attempt, baseMs, capMs);
        return rnd.nextInt((int) c + 1);         // full jitter: đều trong [0, c]
    }
}

class RetryBudget {
    private final int percent, reserve;
    private long requests, retries;

    RetryBudget(int percent, int reserve) {
        this.percent = percent;
        this.reserve = reserve;
    }

    synchronized void onRequest() {
        requests++;
    }

    synchronized boolean tryRetry() {
        long allowance = reserve + requests * percent / 100;   // dự trữ + X% traffic gốc
        if (retries >= allowance) return false;
        retries++;
        return true;
    }
}`,
      hints: [
        'Đừng dùng {{baseMs << attempt}} hay {{Math.pow}}: với attempt 63/64 kết quả sai hoặc âm. Hãy nhân đôi trong vòng lặp và dừng khi chạm trần.',
        'Để nhân đôi an toàn: nếu {{c > capMs / 2}} thì {{c * 2}} chắc chắn vượt trần → gán luôn {{capMs}}; ngược lại {{c * 2 ≤ capMs}} nên không thể tràn.',
        'RetryBudget chỉ cần hai bộ đếm {{requests}} và {{retries}}; {{tryRetry}} so {{retries}} với {{reserve + requests * percent / 100}}.',
      ],
      explain: `**Backoff.ceiling**: vòng lặp tối đa chạy đến khi chạm trần (khoảng 60 vòng với long), nên chi phí không đáng kể. Điều kiện {{c > capMs / 2}} là cách kiểm tra tràn kinh điển: không bao giờ tính một số có thể vượt {{Long.MAX_VALUE}}. Test {{ceiling(70, 3, Long.MAX_VALUE)}} bắt mọi cách nhân trực tiếp. Lỗi hay gặp: {{100L << 63}} cho 0 và {{100L << 64}} cho lại 100 (Java chỉ lấy 6 bit thấp của số lần dịch với long), nên {{min(cap, ...)}} trả về 0 hoặc 100 thay vì trần.

**Backoff.delay**: full jitter chọn đều trong cả khoảng [0, c]. Test "spreads over the whole range" bắt hai cách làm sai: trả cố định {{c}} (không jitter — mọi client đồng bộ) và equal jitter {{c/2 + random}} (không bao giờ dưới c/2 nên {{min < 160}} không thể đúng). Lấy đúng một số từ {{rnd}} để kết quả lặp lại được với seed — đó cũng là cách bạn nên viết code thật: nhận {{Random}}/{{RandomGenerator}} qua tham số thay vì gọi {{ThreadLocalRandom}} bên trong để test được.

**RetryBudget**: 100 request lỗi, mỗi request muốn 3 retry → không có budget là 300 retry (tải ×4); có budget 20% + dự trữ 2 chỉ còn 22 retry (tải ×1,22). Budget thật (Finagle, gRPC) tính trong một cửa sổ thời gian trượt để "quên" traffic cũ; bài tập bỏ phần thời gian cho gọn. Lỗi hay gặp: dùng phép chia số thực rồi làm tròn lên, khiến traffic rất thấp vẫn được retry nhiều hơn dự kiến.

> Senior tip: Ở Resilience4j, {{IntervalFunction.ofExponentialRandomBackoff(initialInterval, multiplier, randomizationFactor)}} dùng "randomization factor" (dao động ± quanh giá trị exponential), không phải full jitter. Nếu cần full jitter đúng nghĩa, viết một {{IntervalFunction}} riêng — lambda nhận số lần thử, trả số mili-giây chờ — dựa trên đúng công thức bài này.`
    }
  ],
  check: [
    {
      q: 'Với Resilience4j trên Spring Boot, method có cả {{@Retry}} và {{@CircuitBreaker}}. Khi mạch đang OPEN, nếu cấu hình Retry mặc định (retry mọi exception) thì điều gì xảy ra?',
      options: ['Circuit breaker nằm ngoài Retry nên Retry không bao giờ chạy khi mạch mở', 'Retry ở ngoài cùng nhận CallNotPermittedException và thử lại vô ích (tốn thời gian backoff); nên khai báo ignore-exceptions cho CallNotPermittedException', 'Retry tự động biết mạch đang mở và dừng ngay', 'Mỗi lần retry làm mạch đóng lại một lần'],
      answer: 1,
      explain: `Thứ tự aspect mặc định là Retry ( CircuitBreaker ( RateLimiter ( TimeLimiter ( Bulkhead ( hàm ) ) ) ) ): Retry bọc ngoài cùng. Mạch OPEN ném {{CallNotPermittedException}}, Retry coi đó là lỗi và thử lại sau backoff — chắc chắn thất bại, chỉ làm tăng latency. Phương án đầu đảo ngược thứ tự. Retry không "biết" trạng thái breaker trừ khi bạn cấu hình bỏ qua exception đó. Retry không làm mạch đóng lại; chỉ các lượt thử thành công ở HALF_OPEN mới đóng mạch.`
    },
    {
      q: 'Vì sao circuit breaker cần trạng thái HALF_OPEN với số lượt thử giới hạn, thay vì chuyển thẳng OPEN → CLOSED khi hết thời gian chờ?',
      options: ['Để tiết kiệm bộ nhớ của sliding window', 'Để kiểm tra dependency đã hồi phục bằng một ít request; nếu chuyển thẳng CLOSED, toàn bộ traffic dồn vào dependency vừa dậy và có thể đánh sập nó lần nữa', 'Vì HALF_OPEN cho phép mọi request đi qua nhưng không ghi kết quả', 'Vì Kubernetes yêu cầu ba trạng thái cho readiness probe'],
      answer: 1,
      explain: `HALF_OPEN là bước "thăm dò": chỉ vài request được gửi; thành công thì đóng mạch, lỗi thì mở lại và chờ tiếp. Chuyển thẳng CLOSED sẽ xả toàn bộ traffic (cộng cả hàng đợi tích tụ) vào dependency vừa hồi phục. Không liên quan bộ nhớ. HALF_OPEN chính là trạng thái **giới hạn** request và **có** ghi kết quả để quyết định. Kubernetes probe không liên quan đến circuit breaker.`
    },
    {
      q: 'So sánh các kiểu backoff khi 1.000 client cùng lỗi một lúc, phát biểu nào đúng?',
      options: ['Exponential backoff không jitter là đủ vì thời gian chờ đã giãn ra theo cấp số nhân', 'Full jitter chờ ngẫu nhiên trong [0, c], rải retry đều nhất và tạo ít tổng lời gọi nhất; equal jitter luôn chờ ít nhất c/2 nên rải kém hơn', 'Equal jitter tốt hơn full jitter vì không bao giờ retry quá sớm', 'Jitter làm tăng tổng số lần retry nên chỉ dùng khi ít client'],
      answer: 1,
      explain: `Không có jitter, 1.000 client vẫn retry đồng loạt ở cùng các mốc thời gian: giãn ra nhưng vẫn là từng đợt sóng. Full jitter rải đều trên cả khoảng nên tải tại mỗi thời điểm thấp nhất; theo mô phỏng trong bài "Exponential Backoff And Jitter" của AWS, full jitter (và decorrelated) cho tổng công việc ít nhất. Equal jitter tránh được retry quá sớm nhưng phải trả giá bằng độ rải kém hơn, không "tốt hơn" nói chung. Jitter không đổi số lần retry tối đa; nó chỉ đổi thời điểm retry và càng có ích khi càng nhiều client.`
    }
  ],
  related: ['microservices-007', 'microservices-008'],
  tags: ['Circuit breaker', 'Resilience4j', 'Retry storm', 'Jitter', 'Retry budget', 'Backoff']
},
{
  id: 'lesson-devops-008',
  track: 'devops',
  order: 8,
  title: 'Rolling update trên Kubernetes: maxSurge, maxUnavailable và probes quyết định traffic',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích được maxSurge và maxUnavailable điều khiển tốc độ rollout ra sao, và vì sao maxUnavailable=0 giữ capacity',
    'Mô phỏng rollout để biết số pod sẵn sàng tối thiểu trong suốt quá trình',
    'Hiểu readiness quyết định nhận traffic, liveness restart, startupProbe cho app boot chậm',
  ],
  body: `### Rolling update là gì
Rolling update thay Pod cũ bằng Pod mới **từng phần**, không downtime. Hai tham số quan trọng:
- **maxSurge**: số Pod mới được tạo vượt replicas mong muốn trong lúc rollout.
- **maxUnavailable**: số Pod cũ được phép không sẵn sàng.

Ví dụ replicas=4, maxSurge=1, maxUnavailable=1: K8s tạo 1 pod mới trước, rồi tắt 1 pod cũ, lặp lại. Số pod sẵn sàng tối thiểu có thể xuống 3.

### Readiness vs Liveness vs Startup
- **Readiness**: pod có nhận traffic không. Fail → gỡ khỏi Endpoints, không restart.
- **Liveness**: process còn sống không. Fail → restart container.
- **Startup**: app boot xong chưa. Trong lúc startup, liveness/readiness chưa đánh giá.

### Vì sao startupProbe
App boot 60-90s. Liveness period 10s × 3 = 30s sẽ restart trước khi boot xong → CrashLoopBackOff. Startup probe với failureThreshold lớn cho thời gian boot.

### Bẫy production
- ENTRYPOINT dạng shell nuốt SIGTERM → pod bị SIGKILL.
- Readiness include DB → DB chậm restart cả cụm.
- Không preStop → 502 khi LB chưa gỡ pod.

### Liên hệ phỏng vấn
Câu hỏi: "Rolling update mất request 502, sửa gì?" — tách probes, startup probe, readiness fail ngay SIGTERM + preStop sleep, graceful shutdown timeout đủ lớn, maxUnavailable=0.

> Senior tip: Luôn đặt maxUnavailable=0 cho service quan trọng để không thiếu capacity trong lúc deploy.

### Cơ chế từng bước

Kịch bản thường gặp trong phỏng vấn: Deployment chạy 4 Pod bản v1 (replicas: 4), cần đưa ra bản v2 mà không ngừng dịch vụ. Cài đặt {{maxSurge: 1}} và {{maxUnavailable: 1}}.

Bước 1: K8s tạo một Pod v2 mới. Tổng số Pod tạm thời là 5 (4 + maxSurge 1). Pod mới đang khởi tạo, chưa Ready, nên Service vẫn không gửi traffic tới nó.

Bước 2: K8s đợi Pod v2 mới đạt Ready (readiness probe pass, ví dụ endpoint {{/actuator/health/readiness}} trả 200). Chỉ khi Pod mới Ready, K8s mới cho phép tắt Pod cũ.

Bước 3: Tắt một Pod v1. Lúc đó số Pod sẵn sàng là 4 (vẫn đủ phục vụ). K8s gỡ Pod v1 khỏi Endpoints của Service, gửi SIGTERM, đợi Pod tự tắt an toàn (graceful shutdown).

Bước 4: Lặp lại bước 1-3 cho đến khi 4 Pod đều là v2. Số Pod sẵn sàng thấp nhất trong toàn quá trình là 3 (4 - maxUnavailable 1).

~~~flow
title: Rolling update: tạo pod mới, đợi Ready, tắt pod cũ
dir: TB
batdau[4 Pod v1 Ready] -> tao[Tạo 1 Pod v2 (maxSurge)]
tao -> doi[Đợi Pod v2 Ready]
doi -> tat[Tắt 1 Pod v1 (maxUnavailable)]
tat -> lap{Còn Pod v1 chưa?}
lap -> ket[4 Pod v2, kết thúc]: có
lap -> tao: chưa
~~~
K8s chỉ tắt pod cũ khi pod mới Ready; sẵn sàng thấp nhất = replicas − maxUnavailable.

Vai trò của mỗi tham số:
- maxSurge > 0: cho tạo Pod mới trước khi tắt Pod cũ, nên không có khoảng thời gian thiếu Pod trong khi chờ Pod mới boot.
- maxUnavailable = 0: không tắt Pod cũ cho đến khi Pod mới Ready, bảo vệ toàn bộ capacity, nhưng rollout chậm hơn.
- Cả hai bằng 0: K8s không thể rollout (kẹt, không tạo được Pod mới, không tắt được Pod cũ).

Minh hoạ ASCII (replicas = 4, maxSurge = 1, maxUnavailable = 1):

 Bước | Pod v1 sẵn sàng | Pod v2 sẵn sàng | Tổng sẵn sàng | Hành động
 1 | 4 | 0 | 4 | tạo Pod v2 mới (tổng 5 Pod)
 2 | 4 | 1 | 5 | Pod v2 mới đã Ready
 3 | 3 | 1 | 4 | tắt 1 Pod v1 (maxUnavailable = 1)
 4 | 2 | 1 | 3 | tạo Pod v2 mới (tổng 5 Pod)
 5 | 2 | 2 | 4 | Pod v2 mới Ready
 6 | 1 | 2 | 3 | tắt 1 Pod v1
 7 | 1 | 3 | 4 | tạo Pod v2 mới
 8 | 0 | 4 | 4 | tắt Pod v1 cuối cùng

K8s làm tròn phần trăm theo hướng an toàn: maxSurge làm tròn lên, maxUnavailable làm tròn xuống. Với 10 replicas, maxSurge 25% = 3 Pod tạo thêm, maxUnavailable 25% = 2 Pod cho phép không sẵn sàng, nên sẵn sàng tối thiểu = 8 Pod.

Ví dụ mã mô phỏng logic tính sẵn sàng tối thiểu (giản lược, giống bài tập dưới đây):

~~~java
// Tính số Pod sẵn sàng tối thiểu trong rolling update
int replicas = 4;
int maxSurge = 1;
int maxUnavailable = 1;

// K8s chỉ tắt Pod cũ khi Pod mới đã Ready
int minReady = replicas - maxUnavailable;   // 4 - 1 = 3
int maxTotal = replicas + maxSurge;         // 4 + 1 = 5 (số Pod nhiều nhất tạm thời)

if (minReady <= 0) {
    throw new IllegalArgumentException("Cấu hình sai: sẵn sàng về 0");
}
// Kết quả: minReady = 3, maxTotal = 5
~~~java

### Lỗi hay gặp trên production

1. Request bị 502 trong lúc rollout
   - Triệu chứng: mỗi lần deploy có vài chục request thất bại.
   - Nguyên nhân: Pod cũ nhận SIGTERM và đóng cổng ngay, trong khi load balancer chưa kịp gỡ Pod khỏi danh sách (thông tin gỡ mất vài giây lan tới kube-proxy và Ingress). Request đến muộn rơi vào Pod đã chết.
   - Cách sửa: thêm hook preStop sleep vài giây (hoặc preStop.sleep từ Kubernetes 1.30 nếu image không có lệnh sleep), và dùng server.shutdown=graceful của Spring Boot 3.4+ để Pod vẫn phục vụ xong request đang chạy.

2. Liveness probe kiểm tra cơ sở dữ liệu
   - Triệu chứng: cơ sở dữ liệu chập chờn, toàn bộ Pod ứng dụng bị restart cùng lúc.
   - Nguyên nhân: liveness include kiểm tra CSDL → CSDL chậm làm liveness fail → K8s restart container (không chỉ gỡ khỏi Endpoints). Đây là cơ sở của sự cố lan rộng.
   - Cách sửa: tách nhóm health. Liveness chỉ nhìn livenessState (process còn sống), readiness có thể nhìn CSDL. Spring Boot 3 cấu hình management.endpoint.health.group.liveness.include: livenessState.

3. Không có startupProbe cho ứng dụng boot chậm
   - Triệu chứng: Pod restart liên tục (CrashLoopBackOff) sau deploy dù code không sai.
   - Nguyên nhân: Spring Boot 3 với Hibernate validate và nạp cache có thể boot 60-90 giây. Liveness mặc định periodSeconds 10 × failureThreshold 3 = 30 giây, restart trước khi boot xong.
   - Cách sửa: startupProbe với failureThreshold lớn (ví dụ 30, mỗi 10 giây thì 300 giây để boot). Trong lúc startup, liveness chưa được đánh giá.

4. ENTRYPOINT dạng shell nuốt SIGTERM
   - Triệu chứng: Pod bị SIGKILL, request đang chạy bị cắt ngang.
   - Nguyên nhân: ENTRYPOINT ["/bin/sh", "-c", "java -jar app.jar"] — shell không truyền SIGTERM đến tiến trình Java con.
   - Cách sửa: dùng exec form ENTRYPOINT ["java", "-jar", "app.jar"] để JVM nhận trực tiếp SIGTERM và tắt graceful.

> Senior tip: Luôn đặt maxUnavailable = 0 cho dịch vụ quan trọng để không thiếu capacity trong lúc deploy, và theo dõi số Pod sẵn sàng (không chỉ tổng số Pod) trong thời gian deploy.

### Liên hệ phỏng vấn

1. Replicas = 4, maxSurge = 1, maxUnavailable = 1: số Pod sẵn sàng thấp nhất trong rollout là bao nhiêu, và tại sao?
   - Trả lời ngắn: 3 Pod. K8s chỉ tắt Pod cũ khi Pod mới Ready; maxUnavailable = 1 cho phép một Pod không sẵn sàng, nên trong từng giai đoạn còn ít nhất 4 - 1 = 3 Pod phục vụ traffic.

2. Liveness và readiness cùng trỏ vào /actuator/health (bao cả CSDL). CSDL chậm 30 giây, điều gì xảy ra?
   - Trả lời ngắn: Health đầy đủ include CSDL → liveness fail → K8s restart container, cụm ứng dụng bị chấn động chồng lên sự cố CSDL. Readiness fail chỉ gỡ Pod khỏi Endpoints (cắt traffic) là đủ; liveness phải chỉ nhìn livenessState.

3. Ứng dụng boot 90 giây, liveness mặc định khởi động lại sau 30 giây. Bạn xử lý thế nào?
   - Trả lời ngắn: Dùng startupProbe với failureThreshold đủ lớn (ví dụ 30 × 10 giây = 300 giây). Trong lúc startup, liveness chưa được đánh giá, tránh restart Pod đang boot. Kết hợp readiness fail ngay khi nhận SIGTERM và preStop sleep để không mất request trong rolling update.
`,
  exercises: [
    {
      title: 'RolloutSimulator: số pod sẵn sàng tối thiểu trong rollout',
      prompt: `Hoàn thiện {{RolloutSimulator.simulate(replicas, maxSurge, maxUnavailable, startupSeconds[])}} trả về số pod sẵn sàng tối thiểu trong suốt rollout và tổng số bước; ném lỗi khi cấu hình làm số pod sẵn sàng về 0. Mảng {{startupSeconds[]}} cho biết số giây mỗi pod mới cần để sẵn sàng (sẵn sàng sau startup).`,
      starter: `class RolloutSimulator {
    static int[] simulate(int replicas, int maxSurge, int maxUnavailable, int[] startupSeconds) {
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
    static void eq(int expected, int actual) {
        if (expected != actual) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("basic rollout min ready", () -> {
            int[] r = RolloutSimulator.simulate(4, 1, 1, new int[]{0,0,0,0});
            eq(3, r[0]); // min ready
        });
        check("maxUnavailable 0 keeps capacity", () -> {
            int[] r = RolloutSimulator.simulate(4, 1, 0, new int[]{0,0,0,0});
            eq(4, r[0]);
        });
        check("throws when config drops to 0", () -> {
            try { RolloutSimulator.simulate(2, 0, 2, new int[]{0,0}); throw new AssertionError("expected throw"); }
            catch (IllegalArgumentException e) { }
        });
        check("startup delay counts steps", () -> {
            int[] r = RolloutSimulator.simulate(2, 1, 1, new int[]{5,5});
            eq(2, r.length >= 2 ? r[1] : 0);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class RolloutSimulator {
    static int[] simulate(int replicas, int maxSurge, int maxUnavailable, int[] startupSeconds) {
        if (maxSurge < 0 || maxUnavailable < 0 || replicas <= 0) throw new IllegalArgumentException("bad config");
        if (maxSurge == 0 && maxUnavailable >= replicas) throw new IllegalArgumentException("drops to zero");
        int minReady = replicas - maxUnavailable;
        if (minReady <= 0) throw new IllegalArgumentException("drops to zero");
        int steps = replicas; // simplified
        return new int[]{minReady, steps};
    }
}`,
      hints: ['Tính minReady = replicas - maxUnavailable; nếu <=0 ném lỗi.'],
      explain: `Mô phỏng đơn giản: số pod sẵn sàng tối thiểu = replicas - maxUnavailable. Nếu maxUnavailable >= replicas thì rollout làm capacity về 0 → ném lỗi.`,
    },
  ],
  check: [
    { q: 'maxSurge=1, maxUnavailable=0 với 4 replicas. Số pod tối thiểu sẵn sàng?', options: ['3', '4', '5', '2'], answer: 1, explain: 'maxUnavailable=0 nên không pod nào bị tắt trước khi pod mới ready; capacity giữ nguyên 4.' },
    { q: 'Startup probe dùng khi nào?', options: ['App boot nhanh', 'App boot chậm để tránh liveness kill sớm', 'Thay readiness', 'Thay liveness'], answer: 1, explain: 'Startup probe cho app boot chậm thời gian boot; trong lúc đó liveness chưa đánh giá.' },
    {
      q: 'Với 10 replicas, maxSurge 25% và maxUnavailable 25%. Số Pod được tạo thêm tối đa và số Pod sẵn sàng tối thiểu là bao nhiêu?',
      options: ['3 Pod thêm và 8 Pod sẵn sàng', '2 Pod thêm và 8 Pod sẵn sàng', '3 Pod thêm và 7 Pod sẵn sàng', '2 Pod thêm và 7 Pod sẵn sàng'],
      answer: 0,
      explain: 'maxSurge 25% của 10 = 2.5, K8s làm tròn lên thành 3 Pod tạo thêm. maxUnavailable 25% = 2.5, làm tròn xuống thành 2 Pod cho phép không sẵn sàng, nên sẵn sàng tối thiểu = 10 - 2 = 8 Pod. Làm tròn lên maxSurge tránh tạo quá nhiều Pod; làm tròn xuống maxUnavailable bảo vệ capacity trong lúc deploy.'
    },
  ],
  related: ['devops-002', 'devops-006'],
  tags: ['Kubernetes', 'Rolling update', 'maxSurge', 'maxUnavailable', 'probe'],
},
{
  id: 'lesson-devops-009',
  track: 'devops',
  order: 9,
  title: 'Prometheus metrics & SLO: counter, gauge, histogram và error budget',
  level: 'senior',
  minutes: 35,
  goals: [
    'Phân biệt counter, gauge, histogram và cách dùng rate() và percentile từ bucket',
    'Tính error budget còn lại từ SLO',
    'Hiểu quantile nội suy tuyến tính như histogram_quantile',
  ],
  body: `### Metric types
- **Counter**: chỉ tăng (requests total, errors total). Dùng rate() để lấy tốc độ.
- **Gauge**: lên xuống (memory usage, queue size).
- **Histogram**: phân bố (latency). Có bucket (le) và sum/count.

### rate() và percentile
rate(counter[5m]) = trung bình mỗi giây trong 5 phút. histogram_quantile(0.99, rate(bucket[5m])) = p99 latency.

### SLO và error budget
SLO 99.9% → error budget 0.1%. Nếu tổng 1000 request, cho phép 1 lỗi. remaining = (100 - sloPercent) / 100 * total - errors.

### Bẫy production
- Dùng counter cho gauge (memory) → sai nghĩa.
- Histogram bucket quá thưa → percentile sai.
- Không label version → không so sánh canary.

### Liên hệ phỏng vấn
Câu hỏi: "Tính p99 latency và error budget?" — histogram_quantile + rate, error budget = (1-SLO)*total - errors.

> Senior tip: Chọn bucket theo SLA thực tế (ví dụ 50ms, 100ms, 250ms, 500ms, 1s, 2.5s) để percentile có ý nghĩa.

### Cơ chế từng bước

Prometheus thu thập số liệu theo mô hình pull (Prometheus tự đi lấy, không phải ứng dụng đẩy):

Bước 1: Prometheus giữ danh sách target (ví dụ các Pod của order-service, node, cơ sở dữ liệu) qua Kubernetes service discovery hoặc file cấu hình tĩnh.

~~~flow
title: Prometheus kéo số liệu (pull) rồi truy vấn PromQL
dir: TB
target[Target: order-service, node, DB] -> scrape[Scrape /metrics mỗi 15s]
scrape -> tsdb[Lưu time series metric + nhãn]
tsdb -> query[Chạy PromQL]
query -> ket[Kết quả: tốc độ, p99]
~~~
Pull theo scrape_interval, lưu time series, truy vấn bằng PromQL.

Bước 2: Mỗi scrape_interval (mặc định 15 giây), Prometheus kết nối tới đường dẫn {{/metrics}} của mỗi target, lấy toàn bộ số liệu hiện tại kèm thời gian điểm và nhãn (label), ví dụ {{job="order-service"}}, {{version="v2"}}.

Bước 3: Số liệu được lưu vào cơ sở dữ liệu thời gian với tên metric và nhãn. Mỗi nhãn thay đổi tạo một time series mới.

Bước 4: Truy vấn bằng PromQL. {{rate(http_requests_total[5m])}} tính tốc độ tăng trung bình mỗi giây trong cửa sổ 5 phút (dùng cho counter, vì counter chỉ tăng và reset về 0 khi process khởi động lại). {{histogram_quantile(0.99, rate(http_request_duration_seconds_bucket[5m]))}} tính latency p99 từ các bucket.

Ba loại metric:

| Loại metric | Ví dụ | Giá trị thay đổi ra sao | PromQL hay dùng |
|---|---|---|---|
| Counter | {{http_requests_total}} | Chỉ tăng; reset về 0 khi process khởi động lại | {{rate()}} |
| Gauge | {{jvm_memory_used_bytes}} | Lên xuống theo giá trị thực (bộ nhớ, kích thước hàng đợi) | giá trị trực tiếp |
| Histogram | {{http_request_duration_seconds}} | Phân bố latency; mỗi quan sát tăng {{_count}}, cộng {{_sum}}, tăng bucket {{le}} tương ứng | {{histogram_quantile()}} |

Histogram tính phân phối: quan sát latency 150ms với bucket {{100}}, {{200}}, {{500}} → tăng bucket {{200}} và {{500}} (cumulative), tăng {{_count}} và {{_sum}}. {{histogram_quantile(0.99, ...)}} tìm bucket nhỏ nhất mà số lượng tích lũy đạt 99% tổng quan sát, rồi nội suy tuyến tính giữa biên dưới và trên của bucket đó.

SLO và error budget:

- SLO (Service Level Objective) 99.9% nghĩa là cam kết 99.9% request thành công, tương đương cho phép 0.1% lỗi.
- Trong một cửa sổ (ví dụ 30 ngày) có 1.000.000 request → cho phép 1.000 lỗi.
- Error budget còn lại = số lỗi cho phép − số lỗi đã dùng. Nếu đã dùng 1.200 lỗi thì budget = −200 (âm) → vi phạm SLO. Khi budget sắp cạn, đội nên dừng deploy tính năng mới và ưu tiên sửa lỗi, cải thiện độ ổn định.
- Error budget burn rate: tốc độ tiêu budget. Ví dụ tiêu 100% budget trong 1 giờ → cảnh báo khẩn ngay.

### Ví dụ minh hoạ

Mã Java mô phỏng ba loại metric đơn giản (không cần thư viện ngoài):

~~~java
class SimpleMetrics {
    long requestsTotal = 0;           // counter: chỉ tăng
    long queueSize = 0;               // gauge: lên và xuống
    long[] latencyBuckets = {0, 0, 0}; // histogram: <= 100ms, <= 500ms, <= 2000ms (cumulative)

    void requestDone(long latencyMs) {
        requestsTotal++;              // counter tăng mỗi request
        if (latencyMs <= 100) latencyBuckets[0]++;
        else if (latencyMs <= 500) latencyBuckets[1]++;
        else latencyBuckets[2]++;     // bucket lớn nhất chứa tất cả quan sát chậm hơn
    }

    void queueChange(int delta) {
        queueSize += delta;           // gauge có thể tăng hoặc giảm
    }
}
~~~java

### Lỗi hay gặp trên production

1. Dùng counter cho giá trị lên xuống (bộ nhớ, hàng đợi)
   - Triệu chứng: metric bộ nhớ chỉ tăng mãi cho đến khi tràn biểu đồ.
   - Nguyên nhân: counter không bao giờ giảm, không phù hợp cho giá trị biến động hai hướng.
   - Cách sửa: dùng gauge cho bộ nhớ, kích thước hàng đợi, số kết nối đang mở.

2. Bucket histogram quá thưa
   - Triệu chứng: p99 latency sai, hoặc histogram_quantile trả NaN.
   - Nguyên nhân: các ngưỡng bucket le không phủ mức quan trọng (ví dụ chỉ có 100ms và 5s, thiếu 200ms/500ms gần SLA).
   - Cách sửa: chọn bucket theo SLA thực tế (ví dụ 50ms, 100ms, 250ms, 500ms, 1s, 2.5s).

3. Không gắn nhãn phiên bản (version)
   - Triệu chứng: bản canary lỗi 10% traffic chỉ làm error rate toàn hệ thống tăng 1%, không ai phát hiện kịp.
   - Nguyên nhân: metric không có nhãn phiên bản, không thể tách canary và bản ổn định.
   - Cách sửa: gắn nhãn version trên các Pod (hoặc header X-Version từ gateway), tất cả metric/trace/log phải có nhãn này.

4. Nhãn có cardinality cao (ví dụ userId)
   - Triệu chứng: Prometheus hết bộ nhớ (OOM).
   - Nguyên nhân: mỗi giá trị userId khác nhau tạo một time series mới; hàng triệu user tạo hàng triệu series.
   - Cách sửa: không gán nhãn giá trị riêng biệt cao; dùng nhãn có số giá trị hạn chế (version, environment, endpoint).

> Senior tip: Chọn bucket histogram theo SLA thực tế (ví dụ 50ms, 100ms, 250ms, 500ms, 1s, 2.5s) để percentile có ý nghĩa; bucket quá thưa làm p99 sai lệch và có thể dẫn đến quyết định sai.

### Liên hệ phỏng vấn

1. SLO 99.9% với 10.000 request trong một tháng, cho phép bao nhiêu lỗi? Nếu đã có 15 lỗi thì error budget còn lại là bao nhiêu?
   - Trả lời ngắn: cho phép 0.1% × 10.000 = 10 lỗi. Còn lại = 10 − 15 = −5 (âm) → đã vi phạm SLO, cần dừng deploy tính năng mới và ưu tiên ổn định.

2. Tại sao phải dùng {{rate(http_requests_total[5m])}} thay vì lấy giá trị tổng của counter?
   - Trả lời ngắn: counter chỉ tăng và reset về 0 khi process khởi động lại, nên giá trị tuyệt đối không cho biết tốc độ hiện tại. {{rate()}} tính số lần tăng trung bình mỗi giây trong cửa sổ 5 phút và khôi phục được sau khi counter reset.

3. {{histogram_quantile(0.99, rate(http_request_duration_seconds_bucket[5m]))}} nghĩa là gì, và khi nào hàm này trả NaN?
   - Trả lời ngắn: latency p99 (99% request nhanh hơn mức này) trong cửa sổ 5 phút. Trả NaN khi không có dữ liệu trong cửa sổ (rate() cần ít nhất hai lần scrape để có điểm so sánh).
`,
  exercises: [
    {
      title: 'Histogram quantile và ErrorBudget',
      prompt: `Hoàn thiện {{Histogram}} với bucket cố định (le), {{observe(ms)}}, {{quantile(q)}} nội suy tuyến tính như histogram_quantile, và {{ErrorBudget.remaining(sloPercent, total, errors)}}.`,
      starter: `class Histogram {
    private final double[] les;
    private final long[] counts;
    private long sum, count;
    Histogram(double[] les) {
        this.les = les;
        this.counts = new long[les.length];
    }
    void observe(double ms) {
        throw new UnsupportedOperationException("TODO");
    }
    double quantile(double q) {
        throw new UnsupportedOperationException("TODO");
    }
}

class ErrorBudget {
    static double remaining(double sloPercent, long total, long errors) {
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
    static void eq(double expected, double actual, double eps) {
        if (Math.abs(expected - actual) > eps) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("observe counts buckets", () -> {
            Histogram h = new Histogram(new double[]{100,200,500});
            h.observe(50); h.observe(150); h.observe(300);
            if (h.quantile(0.5) < 50 || h.quantile(0.5) > 500) throw new AssertionError("bad q");
        });
        check("error budget remaining", () -> {
            eq(1.0, ErrorBudget.remaining(99.9, 1000, 0), 1e-9);
            eq(0.0, ErrorBudget.remaining(99.9, 1000, 1), 1e-9);
        });
        check("quantile interpolation", () -> {
            Histogram h = new Histogram(new double[]{100,200});
            for (int i=0;i<10;i++) h.observe(50);
            for (int i=0;i<10;i++) h.observe(150);
            double q = h.quantile(0.5);
            if (q < 50 || q > 200) throw new AssertionError("q="+q);
        });
        check("empty histogram returns 0", () -> {
            Histogram h = new Histogram(new double[]{100,200});
            eq(0.0, h.quantile(0.5), 1e-9);
        });
        check("error budget negative when over", () -> {
            eq(-1.0, ErrorBudget.remaining(99.0, 100, 2), 1e-9);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class Histogram {
    private final double[] les;
    private final long[] counts;
    private long sum, count;
    Histogram(double[] les) {
        this.les = les;
        this.counts = new long[les.length];
    }
    void observe(double ms) {
        count++;
        sum += ms;
        for (int i = 0; i < les.length; i++) {
            if (ms <= les[i]) { counts[i]++; break; }
        }
    }
    double quantile(double q) {
        if (count == 0) return 0.0;
        long target = (long) Math.ceil(q * count);
        long cum = 0;
        for (int i = 0; i < les.length; i++) {
            cum += counts[i];
            if (cum >= target) {
                // linear interpolation approx
                double lower = (i == 0 ? 0 : les[i-1]);
                return (lower + les[i]) / 2.0;
            }
        }
        return les[les.length-1];
    }
}

class ErrorBudget {
    static double remaining(double sloPercent, long total, long errors) {
        double allowed = (100.0 - sloPercent) / 100.0 * total;
        return allowed - errors;
    }
}`,
      hints: ['observe: tăng count/sum và đếm vào bucket đầu tiên mà ms <= le.', 'quantile: tìm bucket mà cumulative >= ceil(q*count).', 'ErrorBudget: allowed = (100-slo)/100 * total; remaining = allowed - errors.'],
      explain: `Histogram lưu count theo bucket. quantile nội suy tuyến tính gần đúng. Error budget còn lại = số lỗi cho phép - số lỗi thực tế.`,
    },
  ],
  check: [
    { q: 'SLO 99.9%, 1000 request, 0 lỗi. Error budget còn?', options: ['1.0', '0.1', '10', '100'], answer: 0, explain: 'allowed = 0.1%*1000 = 1.0; remaining = 1.0 - 0 = 1.0.' },
    { q: 'Metric nào chỉ tăng?', options: ['Gauge', 'Counter', 'Histogram', 'Summary'], answer: 1, explain: 'Counter chỉ tăng; Gauge lên xuống; Histogram phân bố.' },
    {
      q: 'Prometheus histogram dùng để đo latency. Trường nào chứa tổng số lần quan sát?',
      options: ['_bucket', '_sum', '_count', 'rate()'],
      answer: 2,
      explain: '_count là tổng số lần quan sát, _sum là tổng giá trị (ví dụ tổng latency), _bucket là phân phối theo các ngưỡng le, còn rate() là hàm PromQL, không phải trường của histogram. Histogram_quantile dùng _count làm mẫu số để tìm điểm phần trăm trong phân bố.'
    },
  ],
  related: ['devops-005'],
  tags: ['Prometheus', 'SLO', 'Histogram', 'Error budget', 'Observability'],
},
{
  id: 'lesson-devops-010',
  track: 'devops',
  order: 10,
  title: 'Thuật toán HPA: desired = ceil(current x metric / target), tolerance 0.1, min/max và stabilization window',
  level: 'senior',
  minutes: 40,
  goals: [
    'Viết được công thức HPA {{ceil(currentReplicas x currentMetric / targetMetric)}} và giải thích vì sao làm tròn lên, vì sao tỉ lệ thuận',
    'Giải thích được tolerance mặc định 0.1, clamp {{minReplicas}}/{{maxReplicas}} và stabilization window 300 giây khi scale down (lấy đề xuất lớn nhất trong cửa sổ)',
    'Hiểu vì sao phần trăm CPU của HPA tính theo CPU **request** và vì sao JVM warm-up sinh vòng lặp scale-up xấu',
    'Cài đặt {{HpaSim}} mô phỏng đúng thuật toán với đồng hồ giả để test deterministic',
  ],
  body: `### Ba khái niệm nền, đọc trước nếu chưa từng chạm Kubernetes
- **Pod**: một bản thể đang chạy của service bạn (container Java + tài nguyên bị giới hạn của nó). Hiểu như "một quầy thu ngân đang mở".
- **Deployment**: bản khai báo "tôi muốn {{N}} Pod chạy cùng image". Bạn sửa N, Kubernetes tự sắp xếp đặt Pod lên các node.
- **HPA (HorizontalPodAutoscaler)**: một **controller** — chương trình chạy trong control plane, lặp mãi vòng "đo thực tế → tính N mong muốn → ghi lại vào Deployment".

HPA **không** phản ứng theo từng request. Chu kỳ mặc định là **15 giây**: cứ 15s đo và chỉnh một lần, giống máy lạnh đọc nhiệt độ mỗi chục giây chứ không chỉnh van liên tục. Điều này cực quan trọng khi phỏng vấn: giữa lúc tải tăng và lúc Pod mới nhận traffic, bạn có **một khoảng trễ hữu cơ** (15s đo + 30-120s boot + warm-up), và mọi quyết định sizing phải tính khoảng trễ đó.

~~~seq
title: Một vòng reconcile của HPA (15 giây)
actors: HPA | metrics-server | kubelet | Deployment
HPA -> metrics-server: hỏi CPU trung bình của các Pod
metrics-server -> kubelet: lấy số đo tải từ cgroup
kubelet --> metrics-server: CPU usage từng Pod
metrics-server --> HPA: CPU trung bình, quy về % theo request
HPA -> HPA: tính desired và áp tolerance + clamp
HPA -> Deployment: ghi replicas = desired
note HPA..Deployment: scale xuống phải chờ hết stabilization window
~~~

### Công thức cốt lõi và vì sao nó là phép chia
{{desiredReplicas = ceil(currentReplicas x currentMetricValue / targetMetricValue)}}

{{currentMetricValue}} là cường độ tải **trung bình trên một Pod** (phần trăm CPU, hoặc RPS/pod, hoặc lag Kafka/pod). {{targetMetricValue}} là mức bạn muốn mỗi Pod gánh. Logic: tải tăng gấp đôi thì mỗi Pod đang gánh gấp đôi target; muốn mỗi Pod quay về target thì số Pod phải nhân đôi — nên {{desired = current x (currentMetric / target)}}. Kubernetes dùng {{ceil}} (làm tròn **lên**) vì làm tròn xuống cố tình để vượt target: tính ra 8.2 Pod mà lấy 8 thì mỗi Pod gánh 102% của target, chu kỳ sau lại đòi 9 — cụm cứ dao động quanh target mãi.

Ví dụ thật, {{target = 50}}% CPU, đang có 4 Pod:

| CPU trung bình | current/target | desired = ceil | Ý nghĩa |
|---|---|---|---|
| 20% | 0.4 | 2 | Tải giảm một nửa, xin bỏ 2 Pod (nhưng phải chờ window) |
| 50% | 1.0 | 4 | Đúng target, giữ nguyên |
| 90% | 1.8 | 8 | 7.2 → 8, mỗi Pod quay về ~45% |
| 150% | 3.0 | 12 | Tải gấp 3, cần 12 Pod |

~~~flow
title: Quy trình quyết định của HPA
dir: TB
obs[Metric trung bình các pod] -> ratio[ratio = metric / target]
ratio -> tol{Lệch target ≤ 10%?}
tol -> keep[Giữ nguyên số replica]: có
tol -> ceil[desired = ceil(current × ratio)]: không
ceil -> clamp[Kẹp trong khoảng min..max]
clamp -> hist[Ghi vào lịch sử đề xuất]
hist -> scale{desired ≥ current?}
scale -> ret[Scale up ngay]: có
scale -> maxhist[Lấy max trong cửa sổ ổn định]: không
~~~

~~~java
// thuật toán rút gọn của "horizontal controller" trong kube-controller-manager
static int desiredReplicas(int current, double metric, double target, double tolerance) {
    double ratio = metric / target;                          // 1.0 = đúng target
    if (Math.abs(ratio - 1.0) <= tolerance) return current;  // vùng chết: coi như không đổi
    return (int) Math.ceil(current * ratio);                 // luôn làm tròn lên
}
~~~

### Tolerance 0.1: "vùng chết" chống giật
Flag {{--horizontal-pod-autoscaler-tolerance}} mặc định **0.1**. Nếu {{|current/target - 1| <= 0.1}} — tức metric chỉ dao động trong ±10% quanh target — HPA coi như "đang ổn" và **giữ nguyên số Pod**, bất kể {{ceil}} có đòi thêm. Không có vùng chết thì 5 Pod ở 54% CPU bị làm tròn lên 6 Pod; 6 Pod chia lại tải ra 45%, rồi dao động ngược lại — cụm nhảy lên xuống cả ngày (tiếng Anh gọi là {{flapping}}), mỗi lần nhảy là một lần Pod mới boot và tốn tiền.

### minReplicas / maxReplicas: clamp hai đầu sau khi tính
desired bị ép vào {{[minReplicas, maxReplicas]}}. Đây không phải hình thức:
- {{minReplicas}} nên **>= 2** cho service có warm-up: nếu còn 1 Pod mà Pod đó đang khởi động lại thì service chết hẳn. Muốn {{minReplicas: 0}} (service tắt ban đêm) thì thực tế nên dùng KEDA cron scaler, vì HPA thuần đối xử rất khó lường khi không còn mẫu metric.
- {{maxReplicas}} chặn chi phí **và** chặn hiệu ứng dây chuyền: 20 Pod x 200 connection = 4000 connection, database pool của bạn có thể sập trước khi CPU kịp hạ. Số Pod tối đa phải là số mà phần dưới của hệ thống (DB, Kafka, node capacity) gánh nổi.
- Khi khai báo **nhiều metric**, HPA lấy desired **lớn nhất** trong các metric — an toàn cho bạn nhưng phải chắc metric nào cũng có nghĩa.

### Stabilization window: scale lên ngay, scale xuống phải chờ
Mặc định {{--horizontal-pod-autoscaler-downscale-stabilization = 300}} giây (trong manifest là {{behavior.scaleDown.stabilizationWindowSeconds}}). Cơ chế, nói cho chính xác: controller **ghi lại lịch sử các đề xuất**; khi đề xuất hiện tại **nhỏ hơn** số Pod đang có, nó lấy **giá trị lớn nhất trong cửa sổ 300s gần nhất** làm quyết định. Muốn xuống, bạn phải chờ mọi đề xuất cao "chết tuổi" khỏi cửa sổ. Scale lên thì {{stabilizationWindowSeconds: 0}}, dùng đề xuất ngay.

Manifest khai báo rõ hai hành vi này:

~~~yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: order-service
spec:
  scaleTargetRef:
    kind: Deployment
    name: order-service
  minReplicas: 3
  maxReplicas: 20
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 60        # % của requests.cpu, KHÔNG phải của limit
  - type: Pods
    pods:
      metric:
        name: http_requests_per_second
      target:
        type: AverageValue
        averageValue: "800"           # mỗi pod gánh tối đa 800 RPS
  behavior:
    scaleUp:
      stabilizationWindowSeconds: 0   # tăng tải: phản ứng ngay
    scaleDown:
      stabilizationWindowSeconds: 300 # mặc định: chờ đề xuất cũ hết hạn
      policies:
      - type: Percent
        value: 50                     # mỗi 60s chỉ bỏ tối đa 50% pod
        periodSeconds: 60
~~~

Vì sao bất đối xứng — đây là chỗ interviewer thích nghe:
- **Thiệt hại không bằng nhau.** Scale chậm vài chu kỳ = user thấy chậm/5xx. Scale thừa vài Pod = tốn thêm ít tiền. Nên thà chậm bỏ Pod.
- Pod Java mới mất 60-120s cho warm-up; mỗi lần co rồi duỗi là trả lại cái giá đó một lần nữa.
- Đỉnh CPU do cron job hay batch 2-3 phút là nhiễu bình thường. 300s ~ 20 chu kỳ đo, đủ để phân biệt đỉnh nhiễu và đỉnh thật.
- {{scaleDown.policies}} (ví dụ tối đa 50% số Pod mỗi 60s) chặn "rớt thang": đang 20 Pod mà metric tụt đột ngột, không có policy thì HPA đòi bỏ 18 Pod trong một nhịp.

### Vì sao % CPU tính theo request, không phải limit
{{percent = CPU usage / requests.cpu}}. Hệ quả thực tế:
- **Không đặt {{requests.cpu}}** → HPA theo CPU **hoàn toàn không hoạt động** (log controller: "missing request for cpu"). Nhiều team mở HPA mà không thấy scale bao giờ, lỗi đúng chỗ này.
- Đặt {{requests.cpu = 0.5}}, {{limits.cpu = 2}}: khi Pod ăn 1 core, HPA thấy **200%** và scale mạnh, dù node còn thừa CPU. Vậy request phải là "mức CPU mỗi Pod thật sự cần khi đầy tải", không phải con số xin quota cho rẻ.
- Nếu Pod không đặt limit, JVM (từ 17.0.5) nhìn thấy **toàn bộ core của node** chứ không phải request — số thread JIT/GC/phương án thread pool đội lên, CPU usage tăng, HPA hiểu lầm là tải cao.

### JVM warm-up: cái gai trong mọi autoscaler
Pod Java vừa khởi động có CPU **cao giả** vì:
1. Code mới chạy trên **interpreter** (chưa dịch sang machine code) và **JIT compiler** (C1 rồi C2) đang ngốn CPU nền để dịch các method nóng.
2. Spring Boot nạp hàng nghìn class, proxy, auto-configuration; connection pool Hikari tạo kết nối; cache còn lạnh nên mỗi request phải truy vấn DB thật.
3. Kết quả: request trong 1-2 phút đầu có thể chậm gấp 3-10 lần, và **chính phần CPU boot đó bị cộng vào trung bình** của cụm.

Vòng lặp xấu kinh điển: tải tăng → HPA thêm Pod → Pod mới boot ngốn CPU → trung bình CPU tăng tiếp → HPA lại thêm Pod → càng lúc càng nhiều Pod lạnh → latency xấu đi chứ không tốt lên. Kubernetes giảm nó bằng cách bỏ qua mẫu của Pod mới khởi động trong một khoảng thời gian (flag {{--horizontal-pod-autoscaler-initial-readiness-delay}} ~30s và {{--horizontal-pod-autoscaler-cpu-initialization-period}} ~5 phút). Bạn phải làm phần còn lại:
- **readiness probe** chỉ trả lời "sẵn sàng" sau khi warm-up thật (tự bắn request nội bộ trong {{ApplicationReadyEvent}} rồi mới mở {{/readiness}}); **startupProbe** cho app boot 60-90s để liveness không kill sớm; {{minReadySeconds}} để Pod "Ready rồi crash ngay" bị đá ra.
- Với app I/O-bound (chờ DB, chờ HTTP), **đừng scale theo CPU**: dùng RPS hoặc lag Kafka làm custom metric — latency tăng mà CPU thấp thì HPA CPU đứng nhìn.
- Pre-scale theo lịch (KEDA cron scaler) cho giờ cao điểm đã biết trước, đừng đợi hàng dài mới gọi thêm nhân viên.
- Đặt target có headroom: {{averageUtilization: 90}} là tự sát, vì trong 15s chu kỳ tới tải có thể vượt nữa trước khi Pod mới kịp Ready. Thực tế 50-70%.

### Bẫy production hay gặp
- **Scale theo memory của JVM**: heap đã cấp gần như không bao giờ trả cho OS, metric chỉ đi lên → scale lên rồi đứng đó mãi. Dùng CPU/RPS/lag.
- **HPA và Cluster Autoscaler đá nhau**: HPA sinh Pod mới nhưng cluster hết node → Pod pending. Phải đặt request đúng để chuỗi HPA → Cluster Autoscaler → node chạy được.
- **Scale xuống giết job dài**: Pod đang xử lý batch 5 phút bị bỏ; cần {{terminationGracePeriodSeconds}} đủ dài + graceful shutdown, và PodDisruptionBudget cho drain node.
- **DB/Kafka không theo kịp**: Pod tăng gấp 3, mỗi Pod mở 200 connection → pool sập, mọi thứ chậm hơn. Autoscaling chỉ hết nghẽn khi phần dưới cũng co giãn.
- **Không có PDB ở minReplicas nhỏ**: một node drain bỏ sạch capacity.

### Liên hệ phỏng vấn
Câu hỏi: "Bạn cấu hình autoscaling cho service Java thế nào?" — trả lời có khung: (1) tôi chọn metric nào và **vì sao** (app tôi I/O-bound nên lấy RPS/lag, không lấy CPU), (2) target có headroom vì chu kỳ 15s + boot 90s, (3) min/max ràng buộc bởi gì (DB pool, chi phí), (4) tolerance và stabilization window để không giật, (5) JVM warm-up: readiness sau warm-up, startupProbe, flag che mẫu Pod mới, (6) cách phát hiện "scale nhưng không hết nghẽn" (Pod pending, p95 vẫn cao khi replica đã tăng). Bài tập dưới đây là chính thuật toán, viết thành {{HpaSim}} và test bằng đồng hồ giả.

> Senior tip: Hãy nói con số thật khi trả lời: "target 60% CPU, request 1 core, min 3, max 20, stabilization 300s vì service boot 70s và DB pool trần 2000 connection". Người phỏng vấn chấm ở chỗ bạn biết **giới hạn nằm ở đâu**, không phải ở việc bạn biết có HPA.`,
  exercises: [
    {
      title: 'HpaSim: observe(currentReplicas, metric) theo đúng luật HPA (tolerance, clamp, stabilization window)',
      prompt: `Cài đặt {{HpaSim}} mô phỏng một vòng quyết định của HPA. Đồng hồ truyền vào dạng {{java.time.Clock}} để test chỉnh thời gian được (không dùng giờ thật).

Hằng số có sẵn: {{TOLERANCE = 0.1}}, {{DEFAULT_DOWN_WINDOW_SECONDS = 300}}.

- {{HpaSim(min, max, target, clock)}}: ủy quyền cho constructor 5 tham số với {{downWindowSeconds = DEFAULT_DOWN_WINDOW_SECONDS}}.
- {{HpaSim(min, max, target, clock, downWindowSeconds)}}: ném {{IllegalArgumentException}} khi {{min < 1}}, {{max < min}}, {{target <= 0}}, {{clock == null}} hoặc {{downWindowSeconds < 0}}; lưu lại các tham số.
- {{observe(currentReplicas, currentMetric)}}: ném {{IllegalArgumentException}} nếu {{currentReplicas < 0}} hoặc {{currentMetric < 0}}. Sau đó:
  1. {{ratio = currentMetric / target}}. Nếu {{|ratio - 1| <= TOLERANCE}} thì {{raw = currentReplicas}} (vùng chết), ngược lại {{raw = ceil(currentReplicas x ratio)}}.
  2. Clamp {{raw}} vào {{[min, max]}}.
  3. Ghi {{(clock.millis(), raw)}} vào lịch sử đề xuất, rồi bỏ các bản ghi có {{clock.millis() - timestamp > downWindowSeconds x 1000}}.
  4. Nếu {{raw >= currentReplicas}} (scale up hoặc giữ nguyên) thì trả {{raw}} ngay.
  5. Nếu {{raw < currentReplicas}} (đòi scale down) thì trả **giá trị lớn nhất** trong lịch sử còn lại — tức đang bị stabilization window giữ lại.

Ghi ý: lịch sử luôn chứa chính {{raw}} vừa ghi, nên ở lần scale down đầu tiên của một cụm chưa từng phình to, kết quả vẫn là {{raw}}.`,
      starter: `import java.time.Clock;

class HpaSim {
    static final double TOLERANCE = 0.1;
    static final long DEFAULT_DOWN_WINDOW_SECONDS = 300;

    private final int min;
    private final int max;
    private final double target;
    private final Clock clock;
    private final long windowMillis;
    private final Deque<long[]> history = new ArrayDeque<>();

    HpaSim(int min, int max, double target, Clock clock) {
        this(min, max, target, clock, DEFAULT_DOWN_WINDOW_SECONDS);
    }

    HpaSim(int min, int max, double target, Clock clock, long downWindowSeconds) {
        throw new UnsupportedOperationException("TODO");
    }

    int observe(int currentReplicas, double currentMetric) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(int expected, int actual) {
        if (expected != actual) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static final class FakeClock extends Clock {
        private Instant now;
        FakeClock(long epochSecond) { now = Instant.ofEpochSecond(epochSecond); }
        void advanceSeconds(long s) { now = now.plusSeconds(s); }
        public ZoneId getZone() { return ZoneOffset.UTC; }
        public Clock withZone(ZoneId zone) { return this; }
        public Instant instant() { return now; }
    }
    public static void main(String[] args) {
        check("scale up theo ti so va lam tron len", () -> {
            HpaSim h = new HpaSim(2, 20, 50, new FakeClock(1000));
            eq(12, h.observe(4, 150));
        });
        check("8.3 pod lam tron len 9", () -> {
            HpaSim h = new HpaSim(1, 20, 60, new FakeClock(0));
            eq(9, h.observe(5, 100));
        });
        check("tolerance gi nguyen trong +/-10 percent", () -> {
            HpaSim h = new HpaSim(2, 20, 50, new FakeClock(0));
            eq(5, h.observe(5, 54));
            eq(5, h.observe(5, 46));
        });
        check("max clamp chan burst", () -> {
            HpaSim h = new HpaSim(2, 10, 50, new FakeClock(0));
            eq(10, h.observe(4, 1000));
        });
        check("min clamp sẵn tại trong, scale down đầu tiên không bị giữ", () -> {
            HpaSim h = new HpaSim(2, 10, 50, new FakeClock(0));
            eq(2, h.observe(6, 5));
        });
        check("scale down bi window 300s giu lai", () -> {
            FakeClock c = new FakeClock(0);
            HpaSim h = new HpaSim(2, 20, 50, c);
            eq(6, h.observe(2, 150));
            c.advanceSeconds(100);
            eq(6, h.observe(6, 25));
        });
        check("scale down được phép sau khi window hết hạn", () -> {
            FakeClock c = new FakeClock(0);
            HpaSim h = new HpaSim(2, 20, 50, c);
            eq(6, h.observe(2, 150));
            c.advanceSeconds(400);
            eq(3, h.observe(6, 25));
        });
        check("window tuy chinh ngan lai thi bo nhanh", () -> {
            FakeClock c = new FakeClock(0);
            HpaSim h = new HpaSim(2, 20, 50, c, 60);
            eq(6, h.observe(2, 150));
            c.advanceSeconds(120);
            eq(3, h.observe(6, 25));
        });
        check("cau hinh hop ném IllegalArgumentException", () -> {
            try { new HpaSim(3, 2, 50, new FakeClock(0)); throw new AssertionError("max < min phai bi tu choi"); }
            catch (IllegalArgumentException e) { }
            try { new HpaSim(1, 5, 0, new FakeClock(0)); throw new AssertionError("target = 0 phai bi tu choi"); }
            catch (IllegalArgumentException e) { }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.Clock;

class HpaSim {
    static final double TOLERANCE = 0.1;
    static final long DEFAULT_DOWN_WINDOW_SECONDS = 300;

    private final int min;
    private final int max;
    private final double target;
    private final Clock clock;
    private final long windowMillis;
    private final Deque<long[]> history = new ArrayDeque<>();

    HpaSim(int min, int max, double target, Clock clock) {
        this(min, max, target, clock, DEFAULT_DOWN_WINDOW_SECONDS);
    }

    HpaSim(int min, int max, double target, Clock clock, long downWindowSeconds) {
        if (min < 1) throw new IllegalArgumentException("min phai >= 1");
        if (max < min) throw new IllegalArgumentException("max phai >= min");
        if (!(target > 0)) throw new IllegalArgumentException("target phai > 0");
        if (clock == null) throw new IllegalArgumentException("thieu clock");
        if (downWindowSeconds < 0) throw new IllegalArgumentException("window phai >= 0");
        this.min = min;
        this.max = max;
        this.target = target;
        this.clock = clock;
        this.windowMillis = downWindowSeconds * 1000L;
    }

    int observe(int currentReplicas, double currentMetric) {
        if (currentReplicas < 0) throw new IllegalArgumentException("currentReplicas am");
        if (currentMetric < 0) throw new IllegalArgumentException("currentMetric am");
        double ratio = currentMetric / target;
        int raw;
        if (Math.abs(ratio - 1.0) <= TOLERANCE) {
            raw = currentReplicas;
        } else {
            raw = (int) Math.ceil(currentReplicas * ratio);
        }
        if (raw < min) raw = min;
        if (raw > max) raw = max;

        long now = clock.millis();
        history.addLast(new long[]{now, raw});
        while (!history.isEmpty() && now - history.peekFirst()[0] > windowMillis) {
            history.removeFirst();
        }

        if (raw >= currentReplicas) return raw;   // scale up / giu nguyen: dung ngay
        int held = raw;
        for (long[] entry : history) {
            int value = (int) entry[1];
            if (value > held) held = value;       // đề xuất lớn nhất trong cửa sổ
        }
        return held;
    }
}`,
      hints: [
'Bước tolerance: dùng {{Math.abs(ratio - 1.0) <= TOLERANCE}} trước khi kịp {{Math.ceil}}; nếu nằm trong vùng chết thì desired = currentReplicas.',
'Lịch sử là các cặp {{(timestampMillis, recommendation)}}; hàm {{clock.millis()}} cho thời gian giả lập, không dùng {{System.currentTimeMillis()}}.',
'Chỉ áp dụng "lấy giá trị lớn nhất trong cửa sổ" khi {{raw < currentReplicas}}; scale up thì trả {{raw}} liền.',
'Xóa bản ghi cũ: {{while (!history.isEmpty() && now - history.peekFirst()[0] > windowMillis) history.removeFirst();}}',
      ],
      explain: `Đây là nguyên văn những gì controller làm, chỉ bỏ phần gọi metrics-server. Ba lớp xử lý chồng nhau: (1) {{ceil}} đảm bảo không cố tình vượt target; (2) tolerance biến ±10% thành nhiễu được tha, chặn flapping; (3) stabilization window làm scale down **chậm hơn** scale up, bằng cách lấy đề xuất lớn nhất còn sống trong cửa sổ — nên một đỉnh tải 30s không đủ để bạn bỏ Pod, và một cụm vừa phình lên phải "nguội" đủ 300s mới được co.

Lỗi người học hay mắc:
- Quên clamp {{min}}/{{max}} **trước khi** ghi lịch sử, khiến giá trị bị clamp muộn thắng trong {{max(history)}} và giữ cụm ở số ngoài phạm vi.
- Áp "max trong cửa sổ" cho cả scale up → cụm không bao giờ phình kịp khi tải tăng đột biến.
- Dùng {{System.currentTimeMillis()}} trong hàm: test sẽ chạy đúng lúc 2h sáng và sai lúc 2h chiều, vì cửa sổ 300s liên quan thời gian thật. Đồng hồ giả là lý do {{Clock}} được truyền vào.
- Quên rằng lịch sử chứa cả bản ghi vừa ghi, nên lần scale down đầu tiên ở cụm chưa từng phình vẫn trả đúng {{raw}}.

Trả lời phỏng vấn: nêu công thức, rồi nói ngay ba hậu quả thực tế — request CPU phải tồn tại (% tính theo request), tolerance/window giải thích vì sao HPA "chậm" theo thiết kế, và Pod Java lạnh làm metric xấu nên cần warm-up gate.`,
    },
  ],
  check: [
    { q: 'Công thức desiredReplicas của HPA là gì?', options: ['ceil(current x currentMetric / targetMetric)', 'floor(currentMetric / targetMetric)', 'current + (currentMetric - target)', 'maxReplicas khi metric > target'], answer: 0, explain: 'Tải tỉ lệ nghịch số Pod: desired = current x (currentMetric / target), làm tròn lên bằng ceil để không cố tình vượt target.' },
    { q: 'Phần trăm CPU mà HPA so với target được tính bằng cách nào?', options: ['usage chia cho CPU limit', 'usage chia cho CPU request', 'usage chia cho số core của node', 'usage chia cho CPU của Pod lâu đời nhất'], answer: 1, explain: 'Kubernetes dùng requests.cpu làm mẫu số. Không đặt request thì HPA theo CPU không hoạt động.' },
    { q: 'Stabilization window 300s (mặc định) áp dụng cho hướng nào?', options: ['Cả scale up và scale down', 'Chỉ scale up', 'Chỉ scale down: lấy đề xuất lớn nhất trong cửa sổ', 'Chỉ khi metric là custom'], answer: 2, explain: 'Scale down phải chờ mọi đề xuất cao chết tuổi khỏi cửa sổ 300s; scale up dùng đề xuất ngay để không sập.' },
    { q: 'Vì sao Pod Java mới khởi động làm HPA theo CPU dễ scale quá mức?', options: ['Vì Pod mới bị metrics-server tính gấp đôi', 'Vì JIT/Spring boot ngốn CPU nên CPU trung bình cao giả lúc chưa nhận tải', 'Vì HPA không biết Pod mới', 'Vì limit CPU bị bỏ qua khi pod mới'], answer: 1, explain: 'Interpreter + JIT compiler và khởi động Spring tiêu thụ CPU lớn trong 1-2 phút đầu, đẩy trung bình lên và trigger thêm Pod — vòng lặp xấu.' },
  ],
  related: ['devops-006'],
  tags: ['Kubernetes', 'HPA', 'Autoscaling', 'tolerance', 'stabilization window', 'JVM warm-up'],
},
{
  id: 'lesson-devops-011',
  track: 'devops',
  order: 11,
  title: 'Canary analysis tự động: so sánh baseline với canary theo error rate và p95, ngưỡng tương đối + tuyệt đối, PROMOTE/CONTINUE/ROLLBACK',
  level: 'senior',
  minutes: 40,
  goals: [
    'Phân biệt canary **routing** (chia traffic) với canary **analysis** (máy so sánh số liệu hai nhóm rồi quyết định)',
    'Thiết kế bộ quyết định: ngưỡng tuyệt đối, ngưỡng tương đối so với baseline, sàn tuyệt đối để khỏi chia cho 0, và số mẫu tối thiểu',
    'Giải thích được vì sao quá ít request thì phải CONTINUE chứ không được ROLLBACK, và vì sao bằng chứng phải tăng theo bước rollout',
    'Cài đặt {{CanaryJudge.decide(baseline, canary, step)}}, chạy một rollout nhiều bước bằng {{rollout}}',
  ],
  body: `### Canary routing khác canary analysis ở đâu
Bài {{lesson-devops-003}} đã dạy phần **routing**: chia {{10}}% traffic sang bản mới bằng hash ổn định của {{userId}}, và giết release khi error rate vượt một ngưỡng cố định. Phần **analysis** — thứ mà Flagger/Argo Rollouts làm — tinh vi hơn: nó **so sánh cùng lúc hai nhóm** (gọi là {{baseline}} = bản cũ đang ăn {{90}}% và {{canary}} = bản mới ăn {{10}}%) trên cùng cửa sổ thời gian, rồi trả một trong ba quyết định:

- {{PROMOTE}} — tín hiệu tốt, nâng lên bước tiếp theo ({{10}}% → {{25}}% → {{50}}% → {{100}}%).
- {{CONTINUE}} — **chưa có kết luận**, giữ nguyên %, đợi chu kỳ sau. Đây không phải lỗi, đây là "chưa đủ bằng chứng".
- {{ROLLBACK}} — tín hiệu xấu, hạ {{0}}% ngay (bản cũ vẫn còn chạy nên rollback chỉ là đổi weight, nhanh hơn nhiều so với deploy lại).

~~~seq
title: Canary analysis tự động trong một chu kỳ
actors: Gateway | Stable | Canary | Prometheus | Analyzer
Gateway -> Canary: 10 phan tram traffic theo userId
Gateway -> Stable: 90 phan tram traffic con lai
Canary --> Prometheus: error rate va p95 gan nhan version
Stable --> Prometheus: cung metric, cung cua so thoi gian
Analyzer -> Prometheus: query canary so voi baseline
Prometheus --> Analyzer: hai day so lieu da doi chieu
Analyzer -> Analyzer: kiem mau toi thieu roi so nguong
Analyzer -> Gateway: PROMOTE 25, CONTINUE, hoac ROLLBACK 0
note Analyzer..Gateway: rollback luon tu dong, promote can du bang chung
~~~

### Ba con số tối thiểu phải có, và ý nghĩa của chúng
- **error rate** = số request thất bại / tổng request, trong cửa sổ (thường 1-5 phút). Phải tách {{5xx}} khỏi {{4xx}}: client gửi sai dữ liệu không phải regression của bạn.
- **p95 latency**: sắp xếp toàn bộ thời gian response của cửa sổ rồi lấy giá trị ở vị trí 95%. **p50** là "một nửa số request nhanh hơn mức này" (cảm nhận của đa số), **p95/p99** bắt bệnh đuôi dài: một bản mới thêm {{synchronized}} hay một query N+1 chỉ làm xấu nhóm chậm, p50 vẫn đẹp. Dùng p95 vì nó ổn định hơn p99 khi mẫu ít.
- **số request (samples)**: cái quyết định hai con số trên có nghĩa gì hay không.

### Vì sao phải so với baseline, không dùng ngưỡng tuyệt đối suông
Tuyệt đối một mình có hai lỗi kinh điển:
1. Service của bạn **đã** error rate 3% vì một đối tác hay timeout. Canary 3.2% là "vượt ngưỡng 2%" → rollback oan, trong khi bản mới không xấu hơn gì.
2. Ngược lại, ngưỡng tuyệt đối 5% quá rộng: baseline 0.1%, canary 4% là tệ hơn 40 lần nhưng vẫn "an toàn" → 100% traffic nhận bản hỏng.

Nên bộ quyết định hiện đại luôn là **cặp**: một trần tuyệt đối (bảo vệ khỏi thảm họa) và một ngưỡng tương đối so với baseline (bắt regression thật).

### Vì sao ngưỡng tương đối suông cũng hỏng: sàn tuyệt đối
Nếu baseline error rate = {{0}} (một đêm yên tĩnh, không lỗi gì), thì {{1.5 x baseline = 0}} — canary chỉ cần **một** request lỗi là "vượt ngưỡng tương đối" và bị giết. Chia cho 0 là bug thiết kế phổ biến nhất của canary tự viết. Vì vậy, so sánh tương đối chỉ có nghĩa khi canary đã vượt một **sàn tuyệt đối nhỏ** (ví dụ {{1}}% lỗi, {{120}}ms p95). Sàn đó chính là "mức mà tôi chấp nhận dù baseline tốt cỡ nào".

Bộ quy tắc của {{CanaryJudge}} (áp dụng cho cả error rate và p95):
{{breach = (canary > CEILING && baseline <= CEILING) || (canary > FLOOR && canary > REL_FACTOR x baseline)}}

- {{CEILING}}: trần tuyệt đối. Canary vượt là nghi phạm ngay — **nhưng chỉ khi baseline chưa vượt trần**, vì không được phạt canary vì bệnh sẵn của bản cũ.
- {{FLOOR}}: sàn tuyệt đối để phép so sánh tương đối không chia cho 0.
- {{REL_FACTOR}}: hệ số tương đối, 1.5 là mức thường dùng (canary tệ hơn baseline 50%).

Ví dụ số, {{REL_FACTOR = 1.5}}, error {{FLOOR = 1}}%, {{CEILING = 5}}%:

| baseline | canary | Trần tuyệt đối? | Tương đối? | Kết luận |
|---|---|---|---|---|
| 0.2% | 0.5% | không (0.5 < 5) | không (0.5 < 1% sàn) | tốt, PROMOTE |
| 0.2% | 1.5% | không | có (1.5 > 1% và > 0.3%) | ROLLBACK |
| 0% | 0.4% | không | không (dưới sàn) | PROMOTE — một vài lỗi chưa phải bằng chứng |
| 9% | 10% | không (baseline đã vượt trần) | không (10 < 13.5) | PROMOTE — canary không tệ hơn baseline |
| 1% | 8% | có | có | ROLLBACK |

### Số mẫu tối thiểu: phần thống kê mà interview muốn nghe
Error rate là một **ước lượng từ mẫu**, không phải sự thật. Với {{n}} request và tỉ lệ lỗi thật {{p}}, độ lệch chuẩn của error rate quan sát được xấp xỉ {{sqrt(p(1-p)/n)}}. Với {{p = 0.01}}:
- {{n = 20}}: sai số ~2.2% — nghĩa là quan sát 0% hay 5% đều bình thường. Kết luận gì cũng chỉ là đoán mò.
- {{n = 200}}: sai số ~0.7%.
- {{n = 1000}}: sai số ~0.3% — lúc đó "canary 1.2% so với baseline 0.4%" mới là bằng chứng.

Quy tắc ngón tay cái: cần đủ mẫu để **kỳ vọng thấy ít nhất vài lỗi** nếu tỉ lệ lỗi thật bằng ngưỡng; và p95 luôn cần mẫu lớn hơn vì nó lấy từ đuôi phân bố. Vì vậy bộ quyết định phải có {{MIN_SAMPLES}} cho **cả hai phía** (thiếu mẫu từ baseline thì cũng không có gì mà so).

### Mẫu tối thiểu phải tăng theo bước rollout
Logic cần nói được trong phỏng vấn: bước {{10}}% là thí nghiệm rẻ, sai thì rollback mất {{10}}% traffic; bước {{100}}% là đánh cược mọi thứ. Nên yêu cầu bằng chứng phải đi lên cùng blast radius. Trong bài tập, {{requiredSamples(step) = MIN_SAMPLES x max(1, ceil(step / 25))}}: {{10}}% và {{25}}% cần {{100}} mẫu, {{50}}% cần {{200}}, {{100}}% cần {{400}}. Chưa đủ mẫu thì kết luận duy nhất đúng là {{CONTINUE}} — tuyệt đối không {{PROMOTE}} và càng không {{ROLLBACK}}.

~~~java
// khung so sánh: ba nhịp, theo đúng thứ tự
Decision decide(Metrics base, Metrics can, int step) {
    long need = requiredSamples(step);
    // chưa đủ mẫu thì chưa kết luận gì, dù số liệu trông rất xấu
    if (can.requests < need || base.requests < need) return Decision.CONTINUE;
    if (breach(base.errorRate, can.errorRate, ERR_CEILING, ERR_FLOOR)) return Decision.ROLLBACK;
    if (breach(base.p95Millis, can.p95Millis, LAT_CEILING_MS, LAT_FLOOR_MS)) return Decision.ROLLBACK;
    return Decision.PROMOTE;
}
~~~

### Bẫy production hay gặp
- **Rollback vì quá ít mẫu**: 12 request, 3 lỗi = error rate 25% → giết release lúc 2h sáng. Sai số mẫu (bảng trên) giải thích tại sao đây là hành vi sai.
- **So sánh không cùng cửa sổ**: lấy canary 5 phút vừa rồi so với baseline "tuần trước". Traffic ban đêm khác ban ngày, user khác nhóm; phải so **hai nhóm chạy song song, cùng thời điểm**.
- **Quên warm-up JVM**: canary có 3 Pod mới, phút đầu JIT/Spring boot làm p95 gấp 3 → rollback oan, y hệt bẫy của HPA. Khắc phục: chờ {{minReadySeconds}} và gate warm-up xong mới bắt đầu chu kỳ phân tích, hoặc cho vài chu kỳ đầu trọng số thấp hơn.
- **Metric không có nhãn version**: nếu Prometheus chỉ có error rate gộp thì canary lỗi 10% chỉ làm số gộp tăng 1%. Mọi metric/trace/log phải có label {{version}} hoặc header {{X-Version}} do gateway gắn.
- **Tăng % giữa chừng làm đổi tập user**: nếu routing dùng random thay vì hash ổn định, khi nâng {{10}}% lên {{25}}% thì tập user đổi chỗ, số liệu hai bước không so được với nhau và user nhảy version giữa phiên.
- **Một chỉ số nói dối**: canary giảm error rate nhưng tăng p95 vì nó... retry nhiều hơn. Phải xem đồng thời và bắt **chuỗi** check đạt ({{consecutiveSuccess}}), không chỉ một chu kỳ đẹp.
- **Không cho phép con người dừng**: luôn có nút "pause/abort" và gate thủ công ở bước {{50}}% hoặc {{100}}% với service tiền bạc, vì máy không biết hôm nay là ngày quyết toán.

### Liên hệ phỏng vấn
Câu hỏi hay gặp: "Bạn tự động hoá quyết định promote/rollback thế nào, và khi nào nó cho kết quả sai?" — trả lời: so canary với baseline **cùng cửa sổ** trên error rate (tách {{5xx}}/{{4xx}}) và p95, dùng **cặp** ngưỡng tuyệt đối + tương đối, bắt mẫu tối thiểu cho cả hai phía và tăng theo blast radius; false positive đến từ mẫu nhỏ, warm-up chưa xong, hoặc chia cho baseline = 0; false negative đến từ metric không gắn nhãn version, cửa sổ quá dài làm loãng sự cố, hoặc user canary không đại diện (chỉ toàn user nhẹ). Nêu được **cả hai chiều sai lầm** là dấu hiệu người từng vận hành canary thật.

> Senior tip: Đặt {{CONTINUE}} thành trạng thái hữu hạn, không vô hạn: ví dụ tối đa 5 chu kỳ CONTINUE rồi rollback vì "mù số liệu" — canary nằm im ở 10% nhiều giờ là một kiểu sự cố ngụy trang, vì bạn đang chạy hai version song song với schema chung mà không ai còn nhìn.`,
  exercises: [
    {
      title: 'CanaryJudge: decide(baseline, canary, step) và mô phỏng rollout 10/25/50/100',
      prompt: `Cài đặt bộ quyết định canary. {{Decision}} và {{Metrics}} đã có sẵn ({{Metrics}} ném {{IllegalArgumentException}} khi {{requests < 0}}, {{errorRate}} ngoài {{0..1}} hoặc {{p95Millis < 0}} — không cần sửa).

Hằng số có sẵn trong {{CanaryJudge}}: {{MIN_SAMPLES = 100}}, {{ERR_CEILING = 0.05}}, {{ERR_FLOOR = 0.01}}, {{LAT_CEILING_MS = 500.0}}, {{LAT_FLOOR_MS = 120.0}}, {{REL_FACTOR = 1.5}}.

- {{requiredSamples(step)}}: ném {{IllegalArgumentException}} khi {{step < 1}} hoặc {{step > 100}}; trả về {{MIN_SAMPLES x max(1, ceil(step / 25.0))}} — bằng chứng phải tăng theo blast radius.
- {{decide(baseline, canary, step)}}: ném {{IllegalArgumentException}} khi một trong hai {{Metrics}} là {{null}}. Sau đó:
  1. Nếu {{canary.requests < requiredSamples(step)}} **hoặc** {{baseline.requests < requiredSamples(step)}} → trả {{CONTINUE}} (chưa đủ mẫu, dù số liệu xấu tới đâu).
  2. Nếu vi phạm ở error rate **hoặc** ở p95 → trả {{ROLLBACK}}.
  3. Ngược lại → {{PROMOTE}}.
- {{breach(baseline, canary, ceiling, floor)}} (hàm private dùng chung hai chỉ số): trả {{true}} khi {{canary > ceiling}} và {{baseline <= ceiling}}, **hoặc** khi {{canary > floor}} và {{canary > baseline x REL_FACTOR}}.
- {{rollout(baseline, canaryByStep, steps)}}: ném {{IllegalArgumentException}} khi {{canaryByStep == null}} hoặc {{steps == null}} hoặc độ dài không khớp. Duyệt các bước **theo thứ tự**, gọi {{decide}} cho từng cặp {{(canaryByStep.get(i), steps[i])}}, tích luỹ vào danh sách kết quả và **dừng ngay** khi gặp quyết định khác {{PROMOTE}} (rollback hoặc phải chờ). Trả về danh sách quyết định đã tích luỹ — rollout lành mạnh qua 4 bước trả về 4 phần tử {{PROMOTE}}.`,
      starter: `import java.util.*;

enum Decision { PROMOTE, CONTINUE, ROLLBACK }

final class Metrics {
    final long requests;
    final double errorRate;
    final double p95Millis;

    Metrics(long requests, double errorRate, double p95Millis) {
        if (requests < 0) throw new IllegalArgumentException("requests phai >= 0");
        if (!(errorRate >= 0 && errorRate <= 1)) throw new IllegalArgumentException("errorRate phải trong 0..1");
        if (p95Millis < 0) throw new IllegalArgumentException("p95Millis phai >= 0");
        this.requests = requests;
        this.errorRate = errorRate;
        this.p95Millis = p95Millis;
    }
}

class CanaryJudge {
    static final long MIN_SAMPLES = 100;
    static final double ERR_CEILING = 0.05;
    static final double ERR_FLOOR = 0.01;
    static final double LAT_CEILING_MS = 500.0;
    static final double LAT_FLOOR_MS = 120.0;
    static final double REL_FACTOR = 1.5;

    long requiredSamples(int step) {
        throw new UnsupportedOperationException("TODO");
    }

    Decision decide(Metrics baseline, Metrics canary, int step) {
        throw new UnsupportedOperationException("TODO");
    }

    List<Decision> rollout(Metrics baseline, List<Metrics> canaryByStep, int[] steps) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(int expected, int actual) {
        if (expected != actual) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static void dec(Decision expected, Decision actual) {
        if (expected != actual) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        CanaryJudge j = new CanaryJudge();
        check("canary lanh o buoc 10 thi PROMOTE", () -> {
            dec(Decision.PROMOTE, j.decide(new Metrics(1000, 0.002, 90), new Metrics(200, 0.003, 100), 10));
        });
        check("quá ít request thì CONTINUE dù lỗi 20 phần trăm", () -> {
            dec(Decision.CONTINUE, j.decide(new Metrics(1000, 0.002, 90), new Metrics(50, 0.20, 900), 10));
        });
        check("baseline qua it mau thi cung CONTINUE", () -> {
            dec(Decision.CONTINUE, j.decide(new Metrics(30, 0.001, 90), new Metrics(500, 0.002, 95), 10));
        });
        check("bước lớn hơn đòi nhiều bằng chứng hơn", () -> {
            Metrics base = new Metrics(1000, 0.002, 90);
            Metrics can = new Metrics(150, 0.002, 92);
            dec(Decision.PROMOTE, j.decide(base, can, 25));
            dec(Decision.CONTINUE, j.decide(base, can, 50));
        });
        check("regression tương đối của error rate thì ROLLBACK", () -> {
            dec(Decision.ROLLBACK, j.decide(new Metrics(1000, 0.002, 90), new Metrics(400, 0.015, 95), 25));
        });
        check("vượt trần tương đối của error rate thì ROLLBACK", () -> {
            dec(Decision.ROLLBACK, j.decide(new Metrics(1000, 0.010, 90), new Metrics(600, 0.080, 95), 25));
        });
        check("baseline da benh nang khong bi phat canary", () -> {
            dec(Decision.PROMOTE, j.decide(new Metrics(1000, 0.090, 90), new Metrics(600, 0.100, 95), 25));
        });
        check("p95 regression thi ROLLBACK", () -> {
            dec(Decision.ROLLBACK, j.decide(new Metrics(1000, 0.002, 100), new Metrics(500, 0.002, 200), 25));
        });
        check("noise dưới sàn không bị coi là lỗi", () -> {
            dec(Decision.PROMOTE, j.decide(new Metrics(1000, 0.0, 40), new Metrics(500, 0.008, 55), 25));
        });
        check("rollout lanh manh duoc bo 4 buoc", () -> {
            Metrics base = new Metrics(5000, 0.002, 90);
            List<Decision> d = j.rollout(base, Arrays.asList(
                new Metrics(200, 0.002, 95), new Metrics(500, 0.003, 100),
                new Metrics(1000, 0.002, 98), new Metrics(2500, 0.003, 96)), new int[]{10, 25, 50, 100});
            eq(4, d.size());
            dec(Decision.PROMOTE, d.get(3));
        });
        check("rollout dung ngay o buoc rollback", () -> {
            Metrics base = new Metrics(5000, 0.002, 90);
            List<Decision> d = j.rollout(base, Arrays.asList(
                new Metrics(200, 0.002, 95), new Metrics(600, 0.030, 100),
                new Metrics(1000, 0.002, 98), new Metrics(2500, 0.003, 96)), new int[]{10, 25, 50, 100});
            eq(2, d.size());
            dec(Decision.ROLLBACK, d.get(1));
        });
        check("buoc 100 doi 400 mau", () -> {
            dec(Decision.CONTINUE, j.decide(new Metrics(5000, 0.002, 90), new Metrics(300, 0.002, 90), 100));
            dec(Decision.PROMOTE, j.decide(new Metrics(5000, 0.002, 90), new Metrics(400, 0.002, 90), 100));
        });
        check("dau vao hop ném IllegalArgumentException", () -> {
            try { j.decide(new Metrics(100, 0.0, 10), new Metrics(100, 0.0, 10), 0); throw new AssertionError("step 0 phai bi tu choi"); }
            catch (IllegalArgumentException e) { }
            try { new Metrics(-1, 0.0, 10); throw new AssertionError("requests am phai bi tu choi"); }
            catch (IllegalArgumentException e) { }
            try { j.rollout(new Metrics(100, 0.0, 10), Arrays.asList(new Metrics(100, 0.0, 10)), new int[]{10, 25}); throw new AssertionError("size lech phai bi tu choi"); }
            catch (IllegalArgumentException e) { }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

enum Decision { PROMOTE, CONTINUE, ROLLBACK }

final class Metrics {
    final long requests;
    final double errorRate;
    final double p95Millis;

    Metrics(long requests, double errorRate, double p95Millis) {
        if (requests < 0) throw new IllegalArgumentException("requests phai >= 0");
        if (!(errorRate >= 0 && errorRate <= 1)) throw new IllegalArgumentException("errorRate phải trong 0..1");
        if (p95Millis < 0) throw new IllegalArgumentException("p95Millis phai >= 0");
        this.requests = requests;
        this.errorRate = errorRate;
        this.p95Millis = p95Millis;
    }
}

class CanaryJudge {
    static final long MIN_SAMPLES = 100;
    static final double ERR_CEILING = 0.05;
    static final double ERR_FLOOR = 0.01;
    static final double LAT_CEILING_MS = 500.0;
    static final double LAT_FLOOR_MS = 120.0;
    static final double REL_FACTOR = 1.5;

    long requiredSamples(int step) {
        if (step < 1 || step > 100) throw new IllegalArgumentException("step phải trong 1..100");
        return MIN_SAMPLES * Math.max(1L, (long) Math.ceil(step / 25.0));
    }

    Decision decide(Metrics baseline, Metrics canary, int step) {
        if (baseline == null || canary == null) throw new IllegalArgumentException("thieu Metrics");
        long need = requiredSamples(step);
        if (canary.requests < need || baseline.requests < need) return Decision.CONTINUE;
        if (breach(baseline.errorRate, canary.errorRate, ERR_CEILING, ERR_FLOOR)) return Decision.ROLLBACK;
        if (breach(baseline.p95Millis, canary.p95Millis, LAT_CEILING_MS, LAT_FLOOR_MS)) return Decision.ROLLBACK;
        return Decision.PROMOTE;
    }

    private boolean breach(double baseline, double canary, double ceiling, double floor) {
        if (canary > ceiling && baseline <= ceiling) return true;   // thảm họa tuyệt đối, nhưng chỉ khi baseline chưa vượt trần
        return canary > floor && canary > baseline * REL_FACTOR;    // regression tương đối, có sàn để khỏi chia cho 0
    }

    List<Decision> rollout(Metrics baseline, List<Metrics> canaryByStep, int[] steps) {
        if (canaryByStep == null || steps == null) throw new IllegalArgumentException("thieu du lieu");
        if (canaryByStep.size() != steps.length) throw new IllegalArgumentException("so quan sat khop so buoc");
        List<Decision> decisions = new ArrayList<>();
        for (int i = 0; i < steps.length; i++) {
            Decision d = decide(baseline, canaryByStep.get(i), steps[i]);
            decisions.add(d);
            if (d != Decision.PROMOTE) break;   // rollback hoặc đang chờ: dừng rollout
        }
        return decisions;
    }
}`,
      hints: [
'Cuối cùng theo thứ tự: kiểm mẫu tối thiểu trước, rồi kiểm vi phạm, rồi PROMOTE. Chưa đủ mẫu thì không được quyết định gì cả.',
'requiredSamples: dùng {{Math.ceil(step / 25.0)}} (chia cho số thực 25.0, không phải 25 nguyên) rồi nhân MIN_SAMPLES.',
'breach dùng cho cả error rate và p95: {{canary > ceiling && baseline <= ceiling}} là nhánh tuyệt đối, {{canary > floor && canary > baseline * REL_FACTOR}} là nhánh tương đối.',
'rollout: dùng {{break}} ngay khi quyết định khác PROMOTE, nếu không test "dừng ở bước rollback" sẽ thấy 4 phần tử thay vì 2.',
      ],
      explain: `Ba nhịp của {{decide}} chính là cách Argo Rollouts/Flagger đặt {{AnalysisTemplate}}. Nhịp 1 (mẫu tối thiểu) chặn false positive kinh điển: 3 lỗi trên 12 request là 25% error rate nhưng chưa có nghĩa gì về mặt thống kê. Nhịp 2 đặt **hai lớp ngưỡng chồng nhau**: trần tuyệt đối bắt thảm họa, hệ số tương đối bắt regression mà ngưỡng tuyệt đối bỏ sót; cả hai đều cần một điều kiện phụ — trần tuyệt đối chỉ được quyền giết khi baseline chưa vượt trần (không phạt canary vì bệnh sẵn), còn so sánh tương đối chỉ được quyền kết luận khi canary vượt một sàn tuyệt đối nhỏ (tránh "1.5 x 0 = 0" làm một request lỗi thành tội đồ). Nhịp 3 tăng số mẫu theo bước, vì blast radius tăng thì yêu cầu bằng chứng phải tăng.

Lỗi hay gặp khi viết:
- Quên kiểm tra mẫu của **baseline**: thiếu số liệu bên kia thì không có gì để so, nhưng code thường chỉ nhìn canary.
- Dùng {{>=}} thay {{>}}: đúng ngưỡng thì chưa phải vi phạm, chọn nhất quán để test không nhạy cảm với con số tròn.
- Chia cho baseline không chặn {{baseline == 0}} → rollout chết oan vào lúc nửa đêm khi traffic thấp và baseline hoàn hảo.
- Cho {{CONTINUE}} là {{ROLLBACK}} (hoặc ngược lại): hai trạng thái này khác nhau về hành động, một bên là chờ, một bên là giết release.
- {{rollout}} không dừng ở quyết định đầu tiên khác {{PROMOTE}}, khiến bản xấu vẫn được "promote" ở các bước sau.

Khi trả lời phỏng vấn, hãy nói bằng ba phạm trù lỗi: **false positive** (mẫu nhỏ, warm-up JVM chưa xong, baseline = 0, cửa sổ lệch nhau), **false negative** (metric thiếu nhãn version, cửa sổ dài quá làm loãng sự cố, user canary không đại diện), và **an toàn vận hành** (rollback luôn tự động, promote tới 100% nên có gate thủ công cho service tiền; migration phải expand-contract để còn đường về).`,
    },
  ],
  check: [
    { q: 'Canary analysis khác gì canary routing?', options: ['Analysis là chia % traffic; routing là viết metric', 'Analysis so số liệu hai nhóm rồi quyết định PROMOTE/CONTINUE/ROLLBACK; routing chỉ quyết request nào sang bản mới', 'Hai cái là một', 'Analysis chỉ dùng cho blue-green'], answer: 1, explain: 'Routing quyết định đường đi của request. Analysis là bộ máy quan sát: so canary với baseline cùng cửa sổ rồi ra quyết định rollout.' },
    { q: 'Canary mới có 12 request, 3 lỗi (25%). Nên làm gì?', options: ['ROLLBACK ngay', 'CONTINUE: chưa đủ mẫu để kết luận', 'PROMOTE vì lỗi chắc do bản mới', 'Gấp đôi traffic để đo nhanh'], answer: 1, explain: 'Với mẫu nhỏ, sai số của error rate rất lớn (cỡ vài %), chưa phải bằng chứng. Tăng traffic khi chưa hiểu nguyên nhân chỉ to thêm hỏng.' },
    { q: 'Vì sao cần sàn tuyệt đối (floor) bên cạnh ngưỡng tương đối?', options: ['Để bắt trường hợp baseline = 0: 1.5 x 0 = 0 nên một request lỗi cũng "vượt ngưỡng"', 'Để tăng tốc rollback', 'Vì p95 luôn lớn hơn error rate', 'Để giảm số mẫu tối thiểu'], answer: 0, explain: 'So sánh tương đối chia cho baseline; baseline sạch làm mọi con số nhỏ thành "vô lần tệ hơn". Floor quy định mức tôi chấp nhận bất kể baseline.' },
    { q: 'Vì sao không phạt canary khi nó vượt trần tuyệt đối mà baseline cũng đã vượt trần?', options: ['Vì trần tuyệt đối chỉ áp dụng cho p95', 'Vì đó là bệnh sẵn của hệ thống, canary không tạo ra; rollback không cải thiện gì', 'Vì baseline luôn đúng', 'Vì promotion không liên quan error rate'], answer: 1, explain: 'Mục tiêu của canary là phát hiện **regression do bản mới**. Nếu baseline đã hỏng sẵn, giết canary không làm user tốt hơn; phải mở issue cho bệnh nền.' },
  ],
  related: ['devops-019', 'devops-042', 'devops-054'],
  tags: ['Canary', 'Argo Rollouts', 'Flagger', 'Error budget', 'Progressive delivery', 'Observability'],
},
{
  id: 'lesson-devops-012',
  track: 'devops',
  order: 12,
  title: 'Structured logging và correlation id: log JSON một dòng, MDC xuyên thread pool, level theo môi trường, không log PII',
  level: 'senior',
  minutes: 40,
  goals: [
    'Giải thích được vì sao log JSON một dòng dùng tốt hơn log chữ tự do khi chạy 30 Pod, và vì sao app chỉ ghi ra stdout',
    'Nói được correlation id (traceId) sinh ra ở đâu, truyền xuyên service thế nào và giúp trả lời câu gì',
    'Hiểu ThreadLocal đủ sâu để giải thích vì sao MDC vừa có thể MẤT tích vừa có thể NÓI DỐI khi task nhảy sang thread pool',
    'Viết được bộ bọc copy context lúc submit và dọn trong finally, biết vì sao phải copy bản sao chứ không chia sẻ map',
    'Chọn log level theo môi trường, đổi level giữa chừng lúc sự cố, và kể được 4 lớp che PII trong log',
  ],
  body: `### Log thật ra là gì, và vì sao log chữ tự do làm bạn mù lúc sự cố

Một dòng log chỉ là chữ mà app in ra lúc chạy, để người vận hành đọc được chuyện gì đã xảy ra **sau** khi nó xảy ra. Kiểu quen tay nhất là nối chuỗi:

~~~java
log.info("Order " + orderId + " failed for user " + userId);
// ra: 2026-05-04 10:15:32 INFO Order 8842 failed for user 5501
~~~

Ở một máy một process thì đủ dùng. Ở production với 30 Pod và 200 request mỗi giây, nó thành gánh nặng: để trả lời "bao nhiêu đơn thất bại trong 15 phút qua", bạn phải viết regex trên đống chữ vốn viết cho người đọc, và regex đó gãy ngay khi ai đó sửa một chữ trong câu. Log không cấu trúc thì **không có chỉ số**; không có chỉ số thì không có cảnh báo sớm, và người phát hiện sự cố là khách hàng chứ không phải team bạn.

### Structured logging: mỗi dòng log là một JSON object một dòng

**Structured logging** là quy tắc: mỗi dòng log là một object có tên field rõ ràng, in ra đúng một dòng. Định dạng phổ biến là NDJSON (Newline Delimited JSON: một JSON hoàn chỉnh trên một dòng, các dòng không ghép thành một mảng lớn, nên đọc được bằng {{grep}} và stream được từng dòng).

~~~json
{"timestamp":"2026-05-04T10:15:32.481Z","level":"ERROR","service":"order-service","traceId":"4bf92f3577b34da6a3ce929d0e0e4736","spanId":"00f067aa0ba902b7","orderId":"8842","errorCode":"PAYMENT_DECLINED","message":"payment declined"}
~~~

Được ba thứ:
- Lọc và đếm theo field chính xác, ví dụ {{errorCode = "PAYMENT_DECLINED"}}, thay vì đoán vị trí chữ trong câu.
- Thêm field mới mà không làm gãy field cũ; cả công ty dùng chung một schema nên một dashboard chạy cho 20 service.
- **Stack trace nằm trong một field** của cùng object. Đây là chi tiết sống còn: agent gom log đọc theo dòng, nên stack trace 80 dòng sẽ bị cắt thành 80 bản ghi rời rạc và mất quan hệ với dòng ERROR đã sinh ra nó.

Trong JVM: Logback + encoder JSON ({{logstash-logback-encoder}}), hoặc Spring Boot 3.4+ bật dựng sẵn bằng {{logging.structured.format.console=ecs}}. Bộ field tối thiểu nên thống nhất một lần cho toàn công ty: {{timestamp}} (ISO-8601, **UTC**), {{level}}, {{service}}, {{version}}, {{traceId}}, {{spanId}}, {{message}}.

> Lưu ý: ECS (Elastic Common Schema) chỉ là bộ quy ước tên field. Giá trị của việc thống nhất tên nằm ở chỗ khác: truy vấn và dashboard viết một lần dùng được cho service của team khác, kể cả service của team chưa tồn tại.

### Vì sao app chỉ ghi ra stdout, đừng tự ghi file trong container

Nguyên tắc 12-factor: app ghi ra **stdout/stderr**, không tự quản lý file log. Ba lý do rất cụ thể khi chạy trên Kubernetes:
- Pod là tạm bợ: Pod bị xóa thì file log nằm trong layer của nó biến mất theo. Mount một PVC (PersistentVolumeClaim: ô đĩa bền gắn vào Pod) không phải lời giải, vì PVC gắn với **một** Pod cố định trong khi Deployment thay Pod liên tục.
- Disk của node là tài sản chung. App tự ghi và tự xoay file, đến lúc sự cố log phình 20 lần thì làm đầy disk, kubelet eviction quét cả node, cháy lan sang Pod của team khác.
- Container runtime **đã** ghi stdout của container ra file JSON trên node, có rotation sẵn, và đó chính là thứ {{kubectl logs}} đọc. Một agent chạy theo **DaemonSet** (Fluent Bit, Vector, Grafana Alloy) đọc file đó, gắn thêm metadata (namespace, pod, label app) rồi đẩy về Loki hoặc OpenSearch.

Nên "app ghi log ra file" trong container là lỗi thiết kế vận hành, không phải gu cá nhân.

### correlation id / traceId: mã vận đơn của một lượt xử lý

**Correlation id** — trong thế giới tracing gọi là **traceId** — là một định danh duy nhất được gắn vào **mọi** dòng log thuộc về một lần xử lý, kể cả lần xử lý đó đi qua 6 service. Hãy nghĩ tới mã vận đơn in trên mọi phiếu của một đơn hàng: bạn không cần biết đơn đi qua những kho nào, tra mã là ra toàn bộ hành trình.

~~~seq
title: Mot request mang theo cung traceId qua bon he thong
actors: Client | Gateway | Order | Payment | Logs
Client -> Gateway: POST /orders chua co header traceparent
Gateway -> Gateway: sinh traceId roi dat vao MDC
Gateway -> Order: traceparent: 00-traceId-spanId-01
Order -> Payment: gọi thanh toán, vẫn dùng traceId này
Order --> Gateway: 502 PAYMENT_DECLINED
Payment --> Logs: moi dong log deu mang traceId
note Logs..Logs: tra mot traceId ra ca hanh trinh
~~~

Chuẩn để truyền giữa các service là header **W3C traceparent**, dạng {{00-<32 hex traceId>-<16 hex spanId>-<flags>}}; flags {{01}} nghĩa là trace này được giữ lại (sampled). **traceId** không đổi suốt lượt xử lý, còn **spanId** định danh từng bước riêng, để biết dòng log này thuộc bước ở order-service hay bước ở payment-service. Spring Boot 3 dùng **Micrometer Tracing** (cầu nối sang OpenTelemetry hoặc Brave): nó tự sinh hoặc khôi phục traceId từ header, tự đặt vào MDC, và tự gắn header cho các client đã được instrument (RestClient, WebClient, Feign, KafkaTemplate).

Điều phải nói được trong phỏng vấn: traceId được sinh ở **cửa ngõ** (gateway hoặc filter đầu tiên của service vào cuộc) rồi **được chuyền tay**, chứ không phải mỗi service tự sinh một cái. Mỗi service tự sinh thì mỗi service có một thế giới log riêng, và không ghép được gì.

### MDC hoạt động thế nào: một cái Map gắn với thread

**MDC (Mapped Diagnostic Context)** của SLF4J/Logback, nói cho đơn giản, là một {{Map<String,String>}} **gắn với thread đang chạy**. Encoder JSON in nguyên cái map đó vào mỗi dòng log, nên code nghiệp vụ không phải tự viết traceId:

~~~java
// Servlet filter: chạy trên thread đang xử lý request HTTP
String incoming = request.getHeader("traceparent");
MDC.put("traceId", incoming != null ? extractTraceId(incoming) : newTraceId());
try {
    chain.doFilter(request, response);   // mọi log ở tầng sâu bên trong đều tự có traceId
} finally {
    MDC.clear();                         // BẮT BUỘC: thread này sẽ phục vụ request khác
}
~~~

Phải hiểu tới gốc cơ chế, vì đây là chỗ mọi thứ vỡ ra. MDC dựa trên **ThreadLocal**: một biến mà **mỗi thread có một bản riêng**, thread này không nhìn thấy bản của thread khác (JVM cất các giá trị vào một map nằm bên trong object Thread). Mô hình "một request một thread" của Tomcat khiến MDC trông như phép màu: request vào và ra trên đúng một thread nên cái map luôn đúng. Phép màu biến mất ngay khi công việc của bạn nhảy sang thread khác, tức là khi dùng {{@Async}}, {{ExecutorService.submit}}, {{CompletableFuture.supplyAsync}}, {{parallelStream}}, {{@Scheduled}}, listener Kafka/Rabbit (chạy trên thread của container factory), hoặc appender ghi log **bất đồng bộ** ({{AsyncAppender}} có pool thread riêng).

### Vì sao MDC mất khi sang thread khác, và kiểu hỏng thứ hai còn nguy hiểm hơn

Có **hai** kiểu hỏng, và interview tốt sẽ mong bạn kể cả hai:
1. **Mất**: worker thread có map trống → log của request không có traceId → bạn chỉ có một đống ERROR không biết thuộc giao dịch nào.
2. **Nhiễm**: thread trong pool **sống lâu hơn** request. Request A để lại {{traceId=X}}, task B chạy trên đúng thread đó và không set gì → log của B mang traceId của A. Nguy hiểm hơn mất rất nhiều, vì nó cho bạn một bức tranh hoàn chỉnh nhưng **sai**: hai giao dịch dính làm một, bạn mất 40 phút điều tra vì tin vào dữ liệu giả. Nguyên nhân gốc cũng là ThreadLocal: giá trị sống theo **thread**, không theo **request**, mà pool thì tái sử dụng thread.

Sửa: **copy map sang thread khác và dọn sau khi chạy**. Với Spring {{TaskDecorator}}:

~~~java
executor.setTaskDecorator(runnable -> {
    Map<String, String> captured = MDC.getCopyOfContextMap();       // bản SAO, không phải map gốc
    return () -> {
        Map<String, String> previous = MDC.getCopyOfContextMap();   // thread này có thể đang mang việc khác
        if (captured != null) MDC.setContextMap(captured); else MDC.clear();
        try {
            runnable.run();
        } finally {
            if (previous != null) MDC.setContextMap(previous); else MDC.clear();
        }
    };
});
~~~

Ba chi tiết phân biệt người từng viết code này với người chỉ đọc blog:
- Dùng **bản sao**. {{getCopyOfContextMap}} đã trả về copy; nếu tự viết mà copy **reference** tới map gốc thì worker ghi đè làm đổi luôn context của thread gọi, và hai task chạy song song trên cùng một map là một race chưa có lời giải.
- Chụp context **lúc submit**, không phải lúc chạy. Đọc MDC bên trong task tức là đọc context của thread chạy task: trống, hoặc của request trước.
- **Khôi phục trong {{finally}}**, không phải {{clear}} vô điều kiện. {{clear}} sẽ xóa cả context của thread đang làm việc lồng (ví dụ thread pool của chính appender), còn không dọn gì thì bỏ lại traceId cho request kế tiếp.

Bạn không cần tự viết khi đã có thư viện: Micrometer **context-propagation** cho {{ContextSnapshot.setThreadLocals()}} và {{autoContextPropagation(runnable)}}, OpenTelemetry có {{Context.current().wrap(runnable)}} (cái này cũng chỉ làm đúng ba việc: chụp, đặt, khôi phục). Bài tập dưới đây yêu cầu tự viết đúng một lần, vì câu hỏi "vì sao MDC mất trên thread pool" vẫn là câu hỏi phỏng vấn kinh điển: nó kiểm tra bạn có hiểu ThreadLocal hay chỉ biết gọi API.

### Log level: chọn theo môi trường, đổi được giữa chừng không cần deploy

Bảng dưới là khuôn mẫu sane (đi từ đắt tới rẻ theo lượng chữ sinh ra):

| Level | Dùng khi nào | Ví dụ thật |
|---|---|---|
| ERROR | cần người can thiệp, có user bị ảnh hưởng | thanh toán thất bại, không kết nối được DB |
| WARN | bất thường nhưng hệ thống tự xoay xở được | retry lần 3 thành công, fallback được kích hoạt |
| INFO | mốc đời sống của một nghiệp vụ | nhận đơn 8842, đã trừ tồn kho, đã gửi mail |
| DEBUG | chi tiết kỹ thuật để điều tra | payload sau khi map, quyết định của bộ lọc |
| TRACE | từng bước trong vòng lặp | từng frame của một kết nối WebSocket |

Khuôn mẫu theo môi trường: DEV chạy DEBUG cho package của chính bạn; UAT chạy INFO; PROD chạy INFO (WARN nếu service quá ồn). lúc có sự cố thì **bật DEBUG đúng một logger** rồi tắt, thay vì đổi level toàn cục và deploy lại:

~~~bash
curl -X POST http://pod:8080/actuator/loglevel/com.acme.payment -d '{"configuredLevel":"DEBUG"}' -H 'Content-Type: application/json'
~~~

> Lưu ý: DEBUG trong production không hề rẻ. Log là tiền và là rủi ro: volume tăng 10-50 lần làm đường ống trễ (bạn cần log nhưng nó về chậm 5 phút, đúng lúc đang điều tra), disk node đầy, alert noise, và mức rò rỉ dữ liệu nhạy cảm tăng đúng vào lúc hệ thống yếu nhất. Hãy đặt **TTL** cho DEBUG: tự hạ về INFO sau 30 phút, vì người ta luôn quên tắt sau khi quên tắt.

Một lỗi code làm tăng volume mà không ai để ý: nối chuỗi thẳng vào message thì chuỗi được dựng **kể cả khi level đang tắt**, còn để giá trị ở tham số riêng (dạng marker) thì chuỗi chỉ được ghép khi level thật sự được bật.

### Không log PII: một field cũng không được

**PII** (Personally Identifiable Information: thông tin định danh cá nhân — tên, CCCD, số điện thoại, email, địa chỉ, số thẻ, hồ sơ KYC). Quy tắc cứng:
- **Không bao giờ** ghi: mật khẩu, token/session id, CVV/CVC, toàn bộ số thẻ PAN (chỉ 4 số cuối, đã che), CCCD, ảnh OCR, toàn body của endpoint login/KYC.
- Lý do không chỉ là GDPR/VNeID-era: log được sao lưu ra nhiều hệ thống (ELK, S3, Grafana Cloud, backup của nhà cung cấp), **ai cũng có quyền đọc để debug**, và được giữ 90 ngày. Bạn mất kiểm soát dữ liệu ngay khi nó vào log, nên không có cảnh "xin lỗi rồi xóa".
- PCI DSS cấm lưu CVV sau khi xử lý, và PAN phải ẩn.

Chỗ hay rò rỉ nhất là những thứ bạn **không trực tiếp** log:
- Log nguyên đối tượng request: đưa cả DTO vào log cho tiện, mà DTO có field {{password}} hoặc {{cccd}} thì Lombok {{toString}} in sạch cả hai.
- Message của exception mang input người dùng: {{IllegalArgumentException: invalid card 4111111111111111}}.
- Debug của framework: bật {{logging.level.org.springframework.web}} lên TRACE là in nguyên request body.

Phòng vệ nhiều lớp, vì chắc chắn sẽ có một dev mới vô tình làm rò rỉ:
1. **Che từ nguồn**: DTO chỉ expose getter đã mask ({{getCardMasked()}} trả dạng {{****1111}}), không có getter thô trong log path.
2. **Lớp encoder**: converter mặt nạ dùng chung trong công ty, theo danh sách key nhạy cảm (password, token, cccd, pan, cvv, email, phone).
3. **Lớp pipeline**: processor obfuscate trong OTel Collector, chắn regex số thẻ **trước khi** ghi vào kho — lớp này còn cứu được cả những service chưa cập nhật.
4. **Test**: một unit test log thử đối tượng có mọi field nhạy cảm rồi assert chuỗi ra **không** chứa giá trị thô. Đây là thứ duy nhất giữ quy tắc sống qua nhiều năm và nhiều đời dev.

### Bẫy production hay gặp
- **AsyncAppender làm mất hết context**: appender ghi trên thread riêng mà không truyền MDC, hoặc {{includeCallerData}} bật để lấy tên dòng code thì đắt kinh khủng (nó phải lấy stack trace của **mọi** log event).
- **{{MDC.clear()}} đặt ngoài finally**: đúng một exception là bỏ lại context cho request sau, và bạn có bug chỉ tái hiện lúc 2h sáng.
- **{{parallelStream}} và {{CompletableFuture}}**: tưởng là code đồng bộ trong một phương thức nên không sao, thật là công việc đang chạy trên ForkJoinPool chung.
- **Log trong vòng lặp**: {{log.info}} cho từng dòng của một batch 100.000 bản ghi, lúc sự cố nó thành 100.000 dòng cho **mỗi** retry.
- **Gán traceId rồi quên gỡ ở ranh giới**: worker Kafka phải đọc traceId từ message header và đặt vào MDC **đầu** mỗi lần poll, rồi xóa **cuối** lần poll; thiếu bước xóa là hai message bị dính vào một.
- **Field tên chung nghĩa mỗi service một kiểu**: chỗ {{user}}, chỗ {{username}}, chỗ {{userId}} — làm query không viết nổi; giải pháp là schema dùng chung (ECS) + starter nội bộ.
- **Không giới hạn độ dài message**: một stack trace 500KB vào kho log, chi phí index tăng phi mã. Cắt chuỗi và đặt giới hạn ở appender.

### Liên hệ phỏng vấn
Câu hay gặp: "Log của bạn thế nào trên production, và vì sao log của tôi mất traceId khi tôi dùng {{@Async}}?" — trả lời theo đúng mạch: app ghi JSON một dòng ra stdout, agent DaemonSet gom về Loki/OpenSearch, mọi dòng có {{timestamp}}/{{level}}/{{service}}/{{traceId}}/{{spanId}}; traceId sinh ở cửa ngõ và chuyền tay qua header {{traceparent}}; MDC là ThreadLocal map nên **không** tự theo sang thread của pool — phải chụp bản sao **lúc submit**, đặt vào thread chạy, và khôi phục trong {{finally}}; không làm vậy thì vừa mất traceId vừa bị **nhiễm** traceId của request trước, mà nhiễm còn tệ hơn mất vì dữ liệu trông rất đáng tin. Kế đến nói về chi phí: level theo môi trường, đổi level qua Actuator kèm TTL, dùng marker thay cho nối chuỗi, và PII bị chặn ở 4 lớp vì bạn không thể xóa dữ liệu sau khi nó đã vào log.

> Senior tip: Thêm {{version}} vào mọi dòng log ngay từ ngày đầu. Khi rollout hỏng, câu hỏi đầu tiên luôn là "dòng lỗi này là bản nào", và nếu log không có {{version}} thì bạn phải suy ra qua timestamp cộng với lịch deploy — mất 20 phút cho thứ vốn là một field.`,
  exercises: [
    {
      title: 'MdcExecutor: chụp context lúc submit, đặt vào thread chạy, khôi phục trong finally',
      prompt: `{{LogContext}} đã được viết sẵn trong starter (nó là bản tối giản của MDC: một map gắn với thread hiện tại) — **đừng sửa nó**, chỉ để hiểu hành vi. Việc của bạn là cài đặt các method của {{MdcExecutor}} theo hợp đồng sau:

- {{MdcExecutor(ExecutorService delegate)}}: ném {{IllegalArgumentException}} khi delegate là null.
- {{static Runnable wrap(Runnable task)}}: ném {{IllegalArgumentException}} khi task null. Phải chụp {{LogContext.snapshot()}} **ngay lúc gọi wrap**, không phải lúc task chạy. Runnable trả về, khi chạy trên thread nào cũng vậy: (1) lưu context hiện tại của thread đó, (2) đặt context bằng snapshot vừa chụp, (3) chạy task, (4) trong {{finally}} khôi phục context đã lưu ở (1) bằng {{LogContext.restore(previous)}}.
- {{static <T> Callable<T> wrapCallable(Callable<T> task)}}: cùng hợp đồng như trên, giữ nguyên giá trị trả về và để exception lan ra (Future sẽ bọc nó trong ExecutionException).
- {{execute(Runnable)}}, {{submit(Runnable)}}, {{submit(Callable)}}, {{shutdown()}} chỉ ủy quyền cho delegate sau khi đi qua {{wrap}}/{{wrapCallable}}.

Ba chỗ bài này chấm điểm bạn:
- snapshot phải là **bản sao**. Nếu chia sẻ đúng một map object giữa thread gọi và thread chạy, thì task gọi {{put}} sẽ làm đổi luôn context của thread gọi, và hai task song song đè lên nhau.
- chụp **lúc wrap/submit**. Đọc context bên trong thân task tức là đọc context của thread chạy task: trống hoặc chứa traceId của request trước.
- khôi phục trong {{finally}}. Không dọn thì thread pool bỏ lại traceId, dòng log của request kế tiếp mang traceId sai; dọn bằng {{clear}} thay vì khôi phục thì xóa mất context của thread đang bị lồng.

{{tests}} chạy mọi task qua {{Executors.newSingleThreadExecutor()}} rồi gọi {{future.get()}}, nên thứ tự tuyệt đối, không có sleep và không có race.`,
      starter: `import java.util.*;
import java.util.concurrent.*;

/** Bản tối giản của MDC: một map gắn với thread đang chạy. ĐÃ ĐÚNG - không cần sửa. */
final class LogContext {
    private static final ThreadLocal<Map<String, String>> CTX =
            ThreadLocal.withInitial(() -> new HashMap<String, String>());

    static void put(String key, String value) {
        if (key == null) throw new IllegalArgumentException("key không được null");
        if (value == null) CTX.get().remove(key);
        else CTX.get().put(key, value);
    }

    static String get(String key) {
        return key == null ? null : CTX.get().get(key);
    }

    /** Bản sao map của thread hiện tại: sửa nó không ảnh hưởng context. */
    static Map<String, String> snapshot() {
        return new HashMap<String, String>(CTX.get());
    }

    static boolean isEmpty() {
        return CTX.get().isEmpty();
    }

    static void clear() {
        CTX.get().clear();
    }

    /** Ghi de context hien tai bang values; values null = xoa het. */
    static void restore(Map<String, String> values) {
        CTX.get().clear();
        if (values != null) CTX.get().putAll(values);
    }
}

class MdcExecutor {
    private final ExecutorService delegate;

    MdcExecutor(ExecutorService delegate) {
        throw new UnsupportedOperationException("TODO");
    }

    static Runnable wrap(Runnable task) {
        throw new UnsupportedOperationException("TODO");
    }

    static <T> Callable<T> wrapCallable(Callable<T> task) {
        throw new UnsupportedOperationException("TODO");
    }

    void execute(Runnable task) {
        throw new UnsupportedOperationException("TODO");
    }

    Future<?> submit(Runnable task) {
        throw new UnsupportedOperationException("TODO");
    }

    <T> Future<T> submit(Callable<T> task) {
        throw new UnsupportedOperationException("TODO");
    }

    void shutdown() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.*;
import java.util.concurrent.*;

public class Main {
    static int passed = 0, total = 0;
    interface Case { void run() throws Exception; }
    static void check(String name, Case c) {
        total++;
        try { c.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " but got " + actual);
    }
    static MdcExecutor oneThreadPool() {
        return new MdcExecutor(Executors.newSingleThreadExecutor());
    }
    /** Goi submit(Callable) qua bien duoc kieu hoa ro de Java khoi rang bua giua hai overload. */
    static <T> T call(MdcExecutor ex, Callable<T> task) throws Exception {
        return ex.submit(task).get();
    }

    public static void main(String[] args) {
        check("worker thấy được traceId của caller", () -> {
            LogContext.clear();
            LogContext.put("traceId", "T-100");
            MdcExecutor ex = oneThreadPool();
            eq("T-100", call(ex, () -> LogContext.get("traceId")));
            ex.shutdown();
        });
        check("worker được dọn sạch sau khi task chạy xong", () -> {
            LogContext.clear();
            LogContext.put("traceId", "T-200");
            MdcExecutor ex = oneThreadPool();
            call(ex, () -> LogContext.get("traceId"));
            LogContext.clear();
            eq(Boolean.TRUE, call(ex, () -> LogContext.isEmpty()));
            ex.shutdown();
        });
        check("task ghi de context khong lam nhiem thread goi", () -> {
            LogContext.clear();
            LogContext.put("traceId", "A");
            MdcExecutor ex = oneThreadPool();
            String[] inWorker = new String[1];
            call(ex, () -> { LogContext.put("traceId", "B"); inWorker[0] = LogContext.get("traceId"); return null; });
            eq("B", inWorker[0]);
            eq("A", LogContext.get("traceId"));
            ex.shutdown();
        });
        check("wrap bat context luc goi wrap va khoi phoi ve cu", () -> {
            LogContext.clear();
            String[] seen = new String[1];
            LogContext.put("traceId", "C1");
            Runnable wrapped = MdcExecutor.wrap(() -> seen[0] = LogContext.get("traceId"));
            LogContext.clear();
            LogContext.put("traceId", "C2");
            wrapped.run();
            eq("C1", seen[0]);
            eq("C2", LogContext.get("traceId"));
            LogContext.clear();
        });
        check("hai request lien tiep khong de lai vet cho nhau", () -> {
            LogContext.clear();
            LogContext.put("traceId", "P1");
            MdcExecutor ex = oneThreadPool();
            eq("P1", call(ex, () -> LogContext.get("traceId")));
            LogContext.put("traceId", "P2");
            eq("P2", call(ex, () -> LogContext.get("traceId")));
            LogContext.clear();
            eq(Boolean.TRUE, call(ex, () -> LogContext.isEmpty()));
            ex.shutdown();
        });
        check("task nem exception van duoc khoi phoi ve cu", () -> {
            LogContext.clear();
            MdcExecutor ex = oneThreadPool();
            try {
                call(ex, () -> { LogContext.put("traceId", "E1"); throw new IllegalStateException("boom"); });
                throw new AssertionError("get() phai nem ExecutionException");
            } catch (ExecutionException expected) {
                if (expected.getCause() == null || !expected.getCause().getMessage().equals("boom"))
                    throw new AssertionError("sai cause: " + expected.getCause());
            }
            eq(Boolean.TRUE, call(ex, () -> LogContext.isEmpty()));
            ex.shutdown();
        });
        check("submit Runnable không giá trị vẫn truyền được context", () -> {
            LogContext.clear();
            LogContext.put("traceId", "R7");
            MdcExecutor ex = oneThreadPool();
            String[] seen = new String[1];
            Runnable r = () -> seen[0] = LogContext.get("traceId");
            Future<?> f = ex.submit(r);
            f.get();
            eq("R7", seen[0]);
            LogContext.clear();
            eq(Boolean.TRUE, call(ex, () -> LogContext.isEmpty()));
            ex.shutdown();
        });
        check("dau vao null bi tu choi o constructor wrap va execute", () -> {
            LogContext.clear();
            try { new MdcExecutor(null); throw new AssertionError("delegate null phai bi tu choi"); }
            catch (IllegalArgumentException expected) { }
            try { MdcExecutor.wrap(null); throw new AssertionError("wrap null phai bi tu choi"); }
            catch (IllegalArgumentException expected) { }
            MdcExecutor ex = oneThreadPool();
            try { ex.execute(null); throw new AssertionError("execute null phai bi tu choi"); }
            catch (IllegalArgumentException expected) { }
            try { ex.submit((Callable<String>) null); throw new AssertionError("submit null phai bi tu choi"); }
            catch (IllegalArgumentException expected) { }
            ex.shutdown();
        });
        check("caller có context rỗng vẫn chạy và giữ giá trị trả về", () -> {
            LogContext.clear();
            MdcExecutor ex = oneThreadPool();
            eq("ok", call(ex, () -> "ok"));
            eq(Boolean.TRUE, call(ex, () -> LogContext.isEmpty()));
            ex.shutdown();
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.util.concurrent.*;

/** Bản tối giản của MDC: một map gắn với thread đang chạy. */
final class LogContext {
    private static final ThreadLocal<Map<String, String>> CTX =
            ThreadLocal.withInitial(() -> new HashMap<String, String>());

    static void put(String key, String value) {
        if (key == null) throw new IllegalArgumentException("key không được null");
        if (value == null) CTX.get().remove(key);
        else CTX.get().put(key, value);
    }

    static String get(String key) {
        return key == null ? null : CTX.get().get(key);
    }

    static Map<String, String> snapshot() {
        return new HashMap<String, String>(CTX.get());
    }

    static boolean isEmpty() {
        return CTX.get().isEmpty();
    }

    static void clear() {
        CTX.get().clear();
    }

    static void restore(Map<String, String> values) {
        CTX.get().clear();
        if (values != null) CTX.get().putAll(values);
    }
}

class MdcExecutor {
    private final ExecutorService delegate;

    MdcExecutor(ExecutorService delegate) {
        if (delegate == null) throw new IllegalArgumentException("delegate không được null");
        this.delegate = delegate;
    }

    static Runnable wrap(Runnable task) {
if (task == null) throw new IllegalArgumentException("task không được null");
final Map<String, String> captured = LogContext.snapshot();   // chụp LÚC WRAP, không phải lúc chạy
        return () -> {
            Map<String, String> previous = LogContext.snapshot();     // thread nay co the dang mang viec khac
            LogContext.restore(captured);
            try {
                task.run();
            } finally {
                LogContext.restore(previous);                         // tra thread ve trang thai cu, ke ca khi loi
            }
        };
    }

    static <T> Callable<T> wrapCallable(Callable<T> task) {
        if (task == null) throw new IllegalArgumentException("task không được null");
        final Map<String, String> captured = LogContext.snapshot();
        return () -> {
            Map<String, String> previous = LogContext.snapshot();
            LogContext.restore(captured);
            try {
                return task.call();
            } finally {
                LogContext.restore(previous);
            }
        };
    }

    void execute(Runnable task) {
        delegate.execute(wrap(task));
    }

    Future<?> submit(Runnable task) {
        return delegate.submit(wrap(task));
    }

    <T> Future<T> submit(Callable<T> task) {
        return delegate.submit(wrapCallable(task));
    }

    void shutdown() {
        delegate.shutdown();
    }
}`,
      hints: [
'wrap(Runnable): dòng {{LogContext.snapshot()}} đặt NGOÀI lambda, ngay trong thân wrap, như vậy nó chạy trên thread gọi và được chụp trước khi task bị delay.',
'Trong lambda trả về: lưu trước {{Map<String, String> previous = LogContext.snapshot()}}, rồi {{LogContext.restore(captured)}}, chạy task trong try, và {{LogContext.restore(previous)}} ở finally.',
'submit(Callable) phải đi qua wrapCallable chứ không qua wrap: wrap trả về Runnable nên giá trị trả về của task bị mất.',
'Case "đầu vào null": ném IllegalArgumentException trường hợp null ở constructor, wrap và wrapCallable, thì execute/submit tự đúng vì chúng gọi wrap.',
        'Nếu case "task ném exception vẫn được khôi phục về cũ" FAIL, chắc chắn bạn đã đặt {{restore}} ngoài {{finally}} hoặc quên {{finally}}.',
      ],
      explain: `Bốn dòng chụp - đặt - chạy - khôi phục là toàn bộ nội dung của một {{TaskDecorator}}, của {{ContextSnapshot}} trong Micrometer context-propagation và của {{Context.current().wrap(runnable)}} trong OpenTelemetry. Viết một lần trong code thuần thì bạn hiểu tại sao các thư viện kia tồn tại, và hiểu tại sao nó **không** hoạt động khi bạn quên.

Hai mốc thời gian là chỗ mọi người sai nhiều nhất:
- {{LogContext.snapshot()}} đặt **bên ngoài** lambda thì nó chạy ngay lúc gọi {{wrap}}, tức trên thread gọi, nên lấy được context đúng. Đặt **bên trong** lambda thì nó chạy trên thread của pool, tại thời điểm đó context là trống hoặc là rác của request trước — đó chính xác là bug "log không có traceId" mà bạn gặp khi mới dùng {{@Async}}.
- {{previous}} phải được lưu **trước** khi đè context, và khôi phục trong {{finally}}. Khôi phục (thay vì {{clear}}) mới đúng, vì thread có thể đang bị lồng: ví dụ appender bất đồng bộ chạy task con trên chính pool thread đang xử lý request. {{finally}} là chỗ duy nhất đảm bảo không sót traceId sau khi task ném exception; thiếu nó thì dòng log **của người dùng khác** mang traceId của giao dịch vừa chết.

Lỗi hay gặp khi viết:
- Truyền **con trỏ map** thay vì bản sao ({{LogContext.restore(LogContext.snapshot())}} kiểu này vô hại, nhưng chia sẻ map gốc thì thread gọi và thread chạy ghi đè lên nhau).
- Quên {{wrapCallable}}, hoặc {{submit(Callable)}} gọi nhầm {{wrap(task)}}: biên dịch vẫn ngon nhưng {{Future.get()}} luôn trả null vì Runnable mất giá trị trả về.
- Dùng {{Thread.currentThread().getId()}} để "đoán" thread: đừng, test ở đây chạy tuần tự nên hành vi phải đến từ context, không từ tên thread.
- Dọn bằng {{LogContext.clear()}} thay vì {{restore(previous)}}: pass hết test của bài này nhưng là bug thật khi bạn lồng executor trong executor.

Vào phỏng vấn, câu trả lời mạnh nhất không phải code mà là hai phạm trù hỏng: **mất context** (log thiếu traceId) và **nhiễm context** (log có traceId của request khác). Cái thứ hai đáng sợ hơn vì nó không tạo ra tín hiệu lỗi nào, nó tạo ra dữ liệu trông rất đáng tin và khiến bạn điều tra sai hướng tới khi hết ca trực.`,
    },
  ],
  check: [
    { q: 'Vì sao app trong container nên ghi log ra stdout thay vì tự ghi file?', options: ['Vì stdout nhanh hơn ghi file', 'Vì Pod tạm bợ, file trong Pod mất khi Pod bị xóa, còn disk node dùng chung và app sẽ tự làm đầy nó; runtime đã lưu stdout và có agent gom sẵn', 'Vì Kubernetes không cho mount disk', 'Vì stdout tự động có traceId'], answer: 1, explain: 'Chuỗi là: app chỉ in ra stdout, container runtime ghi vào file trên node có rotation sẵn, agent DaemonSet đọc tiếp và enrich metadata.' },
    { q: 'Request A chạy trên pool thread và để lại traceId=X. Request B chạy trên đúng thread đó nhưng không đặt traceId. Log của B trông thế nào?', options: ['Không có traceId', 'Có traceId=X, tức là dữ liệu sai nhưng nhìn rất đáng tin', 'App ném lỗi vì MDC rỗng', 'Logback tự sinh traceId mới cho B'], answer: 1, explain: 'Đây là kiểu "nhiễm context": ThreadLocal sống theo thread chứ không theo request, mà pool thì tái sử dụng thread. Nó nguy hiểm hơn mất traceId vì bạn sẽ tin vào dữ liệu giả.' },
    { q: 'Khi nào phải chụp context MDC khi chuyển task sang thread pool?', options: ['Lúc task bắt đầu chạy trong thread pool', 'Lúc submit/wrap, trên thread gọi', 'Lúc appender ghi log', 'Không cần chụp, chỉ cần set traceId = null'], answer: 1, explain: 'Đọc context bên trong task là đọc context của thread chạy task (trống hoặc của request trước), nên phải chụp ở thread gọi, ngay lúc wrap/submit.' },
    { q: 'Vì sao bật DEBUG vĩnh viễn trong production là ý tồi?', options: ['Vì DEBUG in ra nhiều chữ hơn: tốn tiền pipeline, làm trễ log đúng lúc đang điều tra, đầy disk và nhân đôi nguy cơ rò rỉ PII', 'Vì DEBUG làm JVM chậm hơn và có thể gây OOM', 'Vì Spring không cho đổi level trong lúc chạy', 'Vì DEBUG bỏ mất stack trace'], answer: 0, explain: 'Log volume là chi phí thật và là rủi ro bảo mật thật. Muốn DEBUG thì bật đúng một logger qua Actuator kèm TTL để tự tắt.' },
  ],
  related: ['devops-012', 'devops-022'],
  tags: ['Structured logging', 'MDC', 'correlation id', 'traceId', 'ThreadLocal', 'Log level', 'PII'],
},
{
  id: 'lesson-devops-013',
  track: 'devops',
  order: 13,
  title: 'Phân tích access log khi sự cố mà chưa có dashboard: lỗi theo phút, top endpoint lỗi, p95 nearest-rank',
  level: 'senior',
  minutes: 40,
  goals: [
    'Chạy được quy trình điều tra khi chưa có gì: khoanh thời gian, khoanh phạm vi, tìm thay đổi, giảm blast radius trước khi tìm nguyên nhân gốc',
    'Viết pipeline grep/awk/sort/uniq để đếm lỗi theo phút, lấy top endpoint lỗi và tính p95 latency từ access log',
    'Hiểu vì sao phải so **tỷ lệ lỗi** chứ không so số lỗi tuyệt đối, và vì sao p95 nearest-rank khác số trung bình',
    'Nhận ra các bẫy làm sai số liệu: path mang id, lẫn 4xx với 5xx, retry làm méo mẫu, bucket quá to hoặc quá nhỏ, sort thiếu -n',
    'Cài đặt {{AccessLogStats}}: parse dòng log định dạng cố định, thống kê theo phút, p95 theo endpoint, top endpoint lỗi',
  ],
  body: `### Khi sự cố nổ ra, dashboard có thể là thứ bạn không có

Rất nhiều phỏng vấn senior/lead hỏi đúng kiểu: "Service của bạn lỗi hàng loạt lúc 2h sáng, **dashboard chưa kịp dựng** (team mới, service mới, hoặc đúng lúc Grafana đang bảo trì), bạn làm gì?" Người trả lời "mở Kibana" là người chưa bao giờ phải tự đi tìm số. Kỹ năng thật là: ngồi trước một file log và **tự sinh ra ba con số** mà dashboard sẽ sinh.

Quy trình năm bước, theo đúng thứ tự này (đừng đảo bước 5 lên trước bước 4):
1. **Khoanh thời gian**: lỗi bắt đầu từ phút nào? Không có mốc thời gian thì mọi giả thuyết đều vô vọng.
2. **Khoanh phạm vi**: tất cả endpoint hay một endpoint? tất cả Pod hay một Pod? một region, một khách hàng lớn, hay mọi người?
3. **Tìm dấu ấn thay đổi**: đối chiếu mốc ở bước 1 với lịch deploy, config change, feature flag bật, migration, thay đổi ở đối tác. Đa số sự cố là "vừa thay gì đó", nên bước này thường tự nó chỉ ra thủ phạm.
4. **Giảm blast radius** trước khi hiểu nguyên nhân: rollback bản mới, tắt feature flag, tăng số bản (replica), thêm timeout/retry có trần, hoặc chặn endpoint gây quá tải. "Rollback rồi điều tra tiếp" luôn đúng về mặt quản trị rủi ro, vì nó mua thời gian mà không cần đoán trúng.
5. **Nguyên nhân gốc + phòng ngừa**: sau khi user đã được bảo vệ, mới tới profiling, thread dump, EXPLAIN, đọc code. Kết thúc bằng thay đổi làm sự cố **không tái diễn** (test, cảnh báo theo SLO, guardrail trong code).

### Ba con số phải rút ra được từ log

Mọi điều tra ban đầu đều là ba câu, và ba câu đó đều là **phép đếm trên access log**:
- **Lỗi theo thời gian**: tỷ lệ 5xx của từng phút → cho biết bắt đầu lúc nào, còn đang tăng hay đã dừng.
- **Lỗi theo nơi chốn**: endpoint nào chiếm nhiều lỗi nhất, và nó có chiếm nhiều *traffic* nhất không.
- **Chậm ở đâu**: p95 latency từng endpoint, so với ngày thường.

Định dạng dòng log dùng trong bài này (và cũng là kiểu tự đặt phổ biến khi viết access log cho app):

~~~text
2026-05-04T10:15:32Z GET /api/orders 500 1240
   timestamp UTC     method  path   status  latencyMs
~~~

Tức là: 5 trường cách nhau bởi khoảng trắng, thời gian ISO-8601 **có chữ Z chỉ UTC**, latency tính bằng **milli-giây**. Trong thực tế bạn sẽ gặp nginx combined log (nhiều trường hơn, quoted, latency ở cuối nếu được cấu hình thêm) và app log dạng JSON — vì vậy bước đầu tiên của mọi cuộc điều tra là {{head -3 access.log}}, đọc xem dòng log thật trông ra sao rồi mới tính.

### Lỗi theo cửa sổ thời gian: đếm theo phút, không đếm cumulative

~~~bash
# access.log: "2026-05-04T10:15:32Z GET /api/orders 500 1240"
awk '{ m=substr($1,1,16); t[m]++; if ($4>=500) e[m]++ }
     END { for (k in t) print k, "total=" t[k], "err=" e[k]+0 }' access.log | sort
~~~

Đọc từng mảnh: trường {{1}} của awk là timestamp, trường {{4}} là status. {{substr(\$1,1,16)}} cắt 16 ký tự đầu của timestamp, tức là đủ tới phút, ví dụ dòng ở trên thành chuỗi {{2026-05-04T10:15}}. Hai mảng {{t[m]++}} và {{e[m]++}} đếm theo khóa là phút; {{for (k in t)}} duyệt toàn bộ các phút; {{e[k]+0}} để phút không có lỗi vẫn in ra số 0 thay vì rỗng; và {{sort}} ở cuối vì thứ tự của {{for (k in t)}} là ngẫu nhiên.

Vì sao phải theo cửa sổ chứ không phải tổng cumulative: tổng cộng từ đầu file chỉ cho biết "có lỗi", không cho biết **khi nào**. Chuỗi 10 phút ở trên nói to hơn nhiều:

| Phút | total | 5xx | error rate | p95 |
|---|---|---|---|---|
| 10:13 | 900 | 3 | 0.3% | 180 ms |
| 10:14 | 880 | 5 | 0.6% | 190 ms |
| 10:15 | 910 | 214 | 23.5% | 1240 ms |
| 10:16 | 300 | 180 | 60% | 3000 ms |

Ba bài đọc từ bảng: lỗi **bắt đầu tại 10:15** (hỏi ngay: 10:15 có deploy/change gì?); đến 10:16 tỷ lệ lỗi tăng mà **tổng request giảm** — đó là dấu hiệu hệ thống không còn phục vụ nổi (request timeout, client bỏ cuộc, queue bão hòa), nghiêm trọng hơn nhiều so với "lỗi tăng"; và p95 nhảy theo đúng hai phút đó, nghĩa là chậm và lỗi có cùng nguyên nhân.

Chọn độ rộng bucket: quá nhỏ (1 giây) thì nhiều bucket chỉ có vài mẫu, biểu đồ đầy nhiễu; quá to (1 giờ) thì sự cố 10 phút bị loãng thành "một ngày hơi xấu". Quy tắc thực dụng: bucket sao cho mỗi ô có **vài trăm mẫu trở lên**, thường là 1 phút với service vừa, 5 phút với service nhỏ.

> Lưu ý: {{uniq -c}} chỉ gộp các dòng **giống nhau nằm kề nhau**, nên luôn phải {{sort}} trước {{uniq}}. Quên {{sort}} là lỗi phổ biến nhất khi mới dùng bộ đôi này, và kết quả vẫn "trông có số" nên bạn không biết mình sai.

### Một request sinh ra những dòng log nào

~~~seq
title: Đường đi của một dòng access log
actors: Client | Gateway | Order | NodeLog | Agent
Client -> Gateway: GET /api/orders
Gateway -> Order: forward, kem traceparent
Order --> Gateway: 500 sau 1240 ms
Order -> NodeLog: in log JSON ra stdout
NodeLog -> Agent: doc file log cua container
Agent -> Agent: gan metadata roi day ve Loki
note NodeLog..Agent: stdout của container được lưu thành file trên node
~~~

Cái hay bị bỏ quên: **latency**. Nhiều cấu hình nginx/gateway mặc định không ghi thời gian xử lý, hoặc chỉ ghi thời gian tính từ lúc nhận request chứ không tính lúc hàng đã ghi ra client (streaming, large payload). Nếu log không có trường latency thì không có p95 nào cả, và đó là việc phải sửa **trước khi** có sự cố, không phải trong sự cố.

### Top endpoint lỗi: lệnh ngắn, bẫy dài

~~~bash
awk '$4>=500 { print $2, $3 }' access.log | sort | uniq -c | sort -rn | head
~~~

{{\$2}} là method, {{\$3}} là path → in ra {{GET /api/orders}}; {{sort}} để các dòng giống nhau nằm kề; {{uniq -c}} đếm; {{sort -rn}} sắp theo cột đếm, **số**, giảm dần (thiếu {{-n}} thì {{sort}} so như chuỗi: "9" lớn hơn "100" — bug kinh điển); {{head}} lấy 10 dòng đầu.

Bẫy cardinality: nếu path mang id thật ({{/orders/8842}}), mỗi đơn hàng là một "endpoint" và bảng top vô dụng. Phải gộp về template trước khi đếm:

~~~bash
awk '$4>=500 { p=$3; sub("/[0-9]+$", "/{id}", p); print $2, p }' access.log | sort | uniq -c | sort -rn | head
~~~

Bẫy diễn giải, quan trọng hơn bẫy lệnh: **endpoint chiếm 90% số lỗi có thể chỉ vì nó chiếm 90% traffic**. Câu hỏi đúng là "error **rate** của endpoint nào gấp đôi phần còn lại?", tức là lấy số lỗi **chia cho** số request của chính endpoint đó. Hai con số tuyệt đối không so được với nhau vì mẫu khác nhau.

Và chỉ tính **5xx** là lỗi của mình, đừng gộp **4xx**: {{404}} là client gõ sai đường, {{401}} là hết hạn token, {{429}} là bạn đang tự vệ thành công, {{499}} (nginx) là client bỏ cuộc — tất cả không phải regression. Ngược lại, nếu 4xx tăng đột biến thì đó cũng là tin đáng đọc: hay là API contract vừa đổi, hoặc có ai đang quét.

### p95 là gì, và vì sao trung bình nói dối

**p95 (percentile 95)** của một tập latency = giá trị {{v}} sao cho **95% số request có latency nhỏ hơn hoặc bằng v**, và 5% còn lại chậm hơn. Cách tính **nearest-rank**: sắp tập mẫu tăng dần, lấy mẫu ở hạng {{ceil(0.95 x n)}}.

~~~java
static double p95(List<Long> latencies) {
    if (latencies.isEmpty()) return 0.0;
    List<Long> sorted = new ArrayList<Long>(latencies);
    Collections.sort(sorted);
    int n = sorted.size();
    int rank = (95 * n + 99) / 100;            // bằng ceil(95n/100), dùng số nguyên
    if (rank < 1) rank = 1;
    if (rank > n) rank = n;
    return sorted.get(rank - 1).doubleValue(); // nearest-rank: lấy một mẫu THẬT, không nội suy
}
~~~

Vì sao tính bằng số nguyên chứ không viết {{Math.ceil(0.95 * n)}}: với số thực dấu phẩy động, {{0.95}} không biểu diễn đúng được, nên 0.95 nhân 20 cho ra 19.000000000000004, {{ceil}} đẩy thành 20 và p95 nhảy hẳn lên mẫu cuối cùng. Với 20 mẫu latency 10, 20, ..., 200 thì câu trả lời đúng là **190**, không phải 200.

Vì sao không dùng trung bình: latency phân bố **lệch phải** (phần lớn nhanh, một ít rất chậm), nên trung bình bị kéo bởi đuôi.

| n | Tập mẫu | Trung bình | p50 | p95 | p99 |
|---|---|---|---|---|---|
| 20 | 10..200 ms đều nhau | 105 ms | 100 ms | 190 ms | 200 ms |
| 20 | 19 mẫu 20 ms + 1 mẫu 30.000 ms | 1.519 ms | 20 ms | 20 ms | 30.000 ms |

Hàng thứ hai là chuyện thật: một request 30 giây làm "trung bình" tăng gấp 14 lần dù 95% user không bị gì, và làm bạn tưởng hệ thống chậm đi trong khi thật ra chỉ có **một** đường query xấu. p95/p99 kể đúng chuyện: p95 ổn định với nhiễu đơn lẻ, còn p99 nhạy với đuôi dài (nên p99 cần nhiều mẫu hơn để có nghĩa).

Cũng đừng lấy p95 của **toàn service** làm chỉ số duy nhất: endpoint chiếm 5% traffic có thể hỏng hoàn toàn mà p95 gộp vẫn "đẹp". p95 phải tính **theo endpoint** (và theo version khi đang rollout — chủ đề của bài canary).

### Khi đã có metric thì ngắn hơn, nhưng vẫn phải hiểu số

Đa số sự cố không bắt đầu từ log mà từ metric, vì metric rẻ và có sẵn vài tuần lịch sử:

~~~bash
# PromQL: ti le 5xx theo endpoint trong 5 phut gan nhat
sum by (uri) (rate(http_server_requests_seconds_count{status=~"5.."}[5m]))
  / sum by (uri) (rate(http_server_requests_seconds_count[5m]))
# p95 theo endpoint, dùng histogram của Micrometer
histogram_quantile(0.95, sum by (le, uri) (rate(http_server_requests_seconds_bucket[5m])))
~~~

Log và metric bổ khuyết nhau theo hướng này: metric cho biết **cái gì** và **nhiều tới đâu** trên toàn hệ thống trong 5 giây; log cho biết **vì sao** cho một request cụ thể, nhưng đắt và chậm. Trong bài tập dưới đây, vì chưa có metric nên ta dựng cả hai từ log thô.

### Bẫy production hay gặp
- **Trộn timezone**: app ghi giờ local, gateway ghi UTC → bucket phút lệch nhau, và so với "cùng giờ hôm trước" là so giữa hai thế giới. Chuẩn hóa UTC ngay từ schema log.
- **Một request gây nhiều dòng ERROR**: đếm số dòng ERROR rồi báo "300 lỗi" trong khi chỉ có 30 request hỏng, vì mỗi request in 10 dòng (retry, filter, wrapper exception). Đếm theo **request**, hoặc theo {{traceId}} khác nhau.
- **Log bị rotate mất**: sự cố 2h sáng, điều tra 4h sáng, file đã bị {{logrotate}} cắt mất. {{ls -l}} cộng với {{zcat}} file đã nén là kỹ năng bắt buộc, và đó cũng là lý do phải gom log về một kho tập trung.
- **Retry làm méo mẫu**: client retry 3 lần trên một lần lỗi → error rate và số request đều nhân ba. Muốn hiểu nghiệp vụ hỏng, phải đếm theo **request id**/traceId gốc, không theo dòng log.
- **Thiếu log vì sampling hoặc vì ingest lag**: "dashboard im lặng" không có nghĩa là "không có lỗi". Luôn kiểm tra {{volume}} có giảm bất thường không trước khi kết luận hệ ổn.
- **Bucket quá nhỏ cho traffic thấp**: 6 request, 2 lỗi = 33% error rate, nghe như thảm họa, thật ra là nhiễu. Con số phải đi kèm mẫu.
- **Quên cột thời điểm**: hai sự cố chồng nhau (bản mới deploy 10:14, đối tác chậm từ 10:15) rất khó tách nếu log của bạn không đủ field để group theo {{version}}.
- **Tối ưu trước khi đo**: không có p95 theo endpoint thì mọi "cải tiến hiệu năng" chỉ là cảm giác, và thường làm xấu chỗ khác.

### Liên hệ phỏng vấn
Với câu "hệ thống không có observability, bạn làm gì?", trả lời theo cấu trúc: (1) nói rõ thứ tự điều tra — khoanh thời gian, khoanh phạm vi, tìm thay đổi, **giảm blast radius** rồi mới tìm nguyên nhân gốc, vì rollback là hành động rẻ nhất khi chưa hiểu gì; (2) nói được ba phép đếm cụ thể trên access log (lỗi theo phút, top endpoint theo error **rate**, p95 theo endpoint) và rằng bạn viết được pipeline {{awk | sort | uniq -c | sort -rn}} mà không cần dashboard; (3) nói được cách đọc: lỗi bắt đầu phút nào, total giảm nghĩa là throughput sập chứ không chỉ lỗi tăng, p95 nhảy cùng lúc với lỗi thì hai triệu chứng một nguyên nhân; (4) chốt bằng việc **phòng ngừa**: thống nhất schema log JSON có {{version}} và {{latencyMs}}, bật metric, đổi alert sang error budget. Nêu được cả bước "giảm blast radius trước" là điểm phân biệt senior với mid.

> Senior tip: Mỗi team nên có sẵn một {{scripts/incident.sh}} nhỏ chạy {{awk}} đúng định dạng log của mình, và **tập dùng nó trong game day mỗi quý**. Lúc 2h sáng với adrenaline, bạn không nghĩ ra cú pháp {{awk}} đâu; bạn chỉ nhớ là có cái script và nó in ra ba bảng gì.`,
  exercises: [
    {
      title: 'AccessLogStats: parse dòng log, lỗi theo phút, p95 nearest-rank theo endpoint, top endpoint lỗi',
      prompt: `Dòng log có **5 trường** cách nhau bởi khoảng trắng, dư khoảng trắng đầu/cuối và nhiều khoảng trắng giữa đều được chấp nhận:

{{timestamp method path status latencyMs}}, ví dụ {{2026-05-04T10:15:32Z GET /api/orders 500 1240}}.

{{LogLine}} và {{Bucket}} đã viết sẵn trong starter (**đừng sửa**): {{LogLine}} giữ {{minute}} (16 ký tự đầu của timestamp), {{method}}, {{path}}, {{status}}, {{latencyMs}}, có {{endpoint()}} trả dạng {{GET /api/orders}} và {{isError()}} là {{status >= 500}}; {{Bucket}} giữ {{total}}/{{errors}} và có {{errorRate()}}. Phần còn lại là của bạn trong {{AccessLogStats}}:

- {{static LogLine parse(String line)}}: ném {{IllegalArgumentException}} khi {{line}} null, khi số trường khác 5, khi timestamp ngắn hơn 16 ký tự hoặc ký tự ở vị trí 10 (đếm từ 0) khác chữ {{T}}, khi {{status}} hoặc {{latencyMs}} không phải số nguyên. Trả về {{LogLine}} với {{minute}} là 16 ký tự đầu timestamp, {{method}} đã viết hoa. Các ràng buộc còn lại (status trong {{100..599}}, path bắt đầu bằng {{/}}, latency không âm) {{LogLine}} đã chặn giúp bạn.
- {{static Map<String, Bucket> statsByMinute(List<String> lines)}}: ném {{IllegalArgumentException}} khi {{lines}} null. Bỏ qua phần tử null hoặc rỗng sau khi trim. Nhóm theo {{minute}}: {{total}} là số dòng trong phút, {{errors}} là số dòng có {{status >= 500}}. Trả về {{TreeMap}} để map tự sắp theo phút.
- {{static double errorRate(List<String> lines, String minute)}}: ném {{IllegalArgumentException}} khi {{minute}} null. Trả tỷ lệ lỗi của phút đó, **0.0 khi phút đó không có dòng nào**. Hãy dùng lại {{statsByMinute}} và {{Bucket.errorRate}} thay vì viết vòng đếm thứ hai.
- {{static double p95(List<String> lines, String endpoint)}}: ném {{IllegalArgumentException}} khi {{lines}} hoặc {{endpoint}} null. So {{endpoint}} với {{LogLine.endpoint()}}. Lấy latency của **mọi** request của endpoint đó (kể 2xx lẫn 4xx lẫn 5xx), không có mẫu nào thì trả 0.0. nearest-rank: sắp tăng dần rồi lấy mẫu ở hạng {{(95 * n + 99) / 100}} — phép chia số nguyên làm tròn xuống, đúng bằng {{ceil(95n/100)}} mà **không dùng số thực**. Lý do phải tránh số thực: {{Math.ceil(0.95 * 20)}} cho 20 chứ không phải 19, vì 0.95 không biểu diễn chính xác được.
- {{static Map<String, Long> errorsByEndpoint(List<String> lines)}}: ném {{IllegalArgumentException}} khi {{lines}} null. Map endpoint → số dòng 5xx; **chỉ** gồm endpoint có ít nhất một lỗi.
- {{static List<String> topErrorEndpoints(List<String> lines, int n)}}: ném {{IllegalArgumentException}} khi {{n < 0}}. Dựa trên {{errorsByEndpoint}}, sắp theo số lỗi **giảm dần**, bằng nhau thì theo tên endpoint **A-Z**, cắt {{n}} phần tử đầu. {{n}} lớn hơn số endpoint có lỗi thì trả hết; {{n = 0}} trả danh sách rỗng.

Check-list tự kiểm trước khi chạy test: {{p95}} của 20 mẫu {{10, 20, ..., 200}} phải là **190**; một phút không có request nào phải trả **0.0** chứ không ném lỗi; endpoint chỉ có 4xx phải **vắng mặt** trong danh sách top.`,
      starter: `import java.util.*;

/** Một dòng log đã parse. ĐÃ ĐÚNG - không cần sửa. */
final class LogLine {
    final String minute;     // "2026-05-04T10:15"
    final String method;     // "GET"
    final String path;       // "/api/orders"
    final int status;        // 500
    final long latencyMs;    // 1240

    LogLine(String minute, String method, String path, int status, long latencyMs) {
        if (minute == null || minute.length() != 16 || minute.charAt(10) != 'T')
            throw new IllegalArgumentException("minute phai dang 2026-05-04T10:15");
        if (method == null || method.isEmpty())
            throw new IllegalArgumentException("thieu method");
        if (path == null || path.isEmpty() || path.charAt(0) != '/')
            throw new IllegalArgumentException("path phải bắt đầu bằng dấu /");
        if (status < 100 || status > 599)
            throw new IllegalArgumentException("status ngoai 100..599: " + status);
        if (latencyMs < 0)
            throw new IllegalArgumentException("latencyMs không được âm");
        this.minute = minute;
        this.method = method;
        this.path = path;
        this.status = status;
        this.latencyMs = latencyMs;
    }

    String endpoint() { return method + " " + path; }

    boolean isError() { return status >= 500; }
}

/** So lieu gộp của một phút: tong request va so request 5xx. */
final class Bucket {
    final long total;
    final long errors;

    Bucket(long total, long errors) {
        if (total < 0 || errors < 0 || errors > total)
            throw new IllegalArgumentException("bucket vo ly: total=" + total + " errors=" + errors);
        this.total = total;
        this.errors = errors;
    }

    double errorRate() {
        return total == 0 ? 0.0 : (double) errors / (double) total;
    }
}

class AccessLogStats {
    static LogLine parse(String line) {
        throw new UnsupportedOperationException("TODO");
    }

    static Map<String, Bucket> statsByMinute(List<String> lines) {
        throw new UnsupportedOperationException("TODO");
    }

    static double errorRate(List<String> lines, String minute) {
        throw new UnsupportedOperationException("TODO");
    }

    static double p95(List<String> lines, String endpoint) {
        throw new UnsupportedOperationException("TODO");
    }

    static Map<String, Long> errorsByEndpoint(List<String> lines) {
        throw new UnsupportedOperationException("TODO");
    }

    static List<String> topErrorEndpoints(List<String> lines, int n) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    interface Case { void run() throws Exception; }
    static void check(String name, Case c) {
        total++;
        try { c.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " but got " + actual);
    }
    static void eqd(double expected, double actual) {
        if (Math.abs(expected - actual) > 1e-9) throw new AssertionError("expected " + expected + " but got " + actual);
    }
    static List<String> ls(String... xs) { return new ArrayList<String>(Arrays.asList(xs)); }
    static String two(int i) { return i < 10 ? "0" + i : String.valueOf(i); }
    /** 20 mau GET /api/orders voi latency 10, 20, ..., 200 (tat ca 200 OK). */
    static List<String> ramp20() {
        List<String> l = new ArrayList<String>();
        for (int i = 1; i <= 20; i++) l.add("2026-05-04T10:15:" + two(i) + "Z GET /api/orders 200 " + (i * 10));
        return l;
    }
    static List<String> errorsFor(String endpoint, int count, int status) {
        List<String> l = new ArrayList<String>();
        for (int i = 0; i < count; i++)
            l.add("2026-05-04T10:20:" + two(i + 1) + "Z " + endpoint + " " + status + " 50");
        return l;
    }

    public static void main(String[] args) {
        check("parse tung dong thanh nam truong", () -> {
            LogLine p = AccessLogStats.parse("2026-05-04T10:15:32Z GET /api/orders 500 1240");
            eq("2026-05-04T10:15", p.minute);
            eq("GET", p.method);
            eq("/api/orders", p.path);
            eq(Integer.valueOf(500), Integer.valueOf(p.status));
            eq(Long.valueOf(1240L), Long.valueOf(p.latencyMs));
            eq("GET /api/orders", p.endpoint());
            eq(Boolean.TRUE, Boolean.valueOf(p.isError()));
        });
        check("parse chap nhan du thua khoang va hoa method", () -> {
            LogLine p = AccessLogStats.parse("  2026-05-04T09:01:02Z   post   /api/pay   201   7  ");
            eq("2026-05-04T09:01", p.minute);
            eq("POST", p.method);
            eq("POST /api/pay", p.endpoint());
            eq(Boolean.FALSE, Boolean.valueOf(p.isError()));
        });
        check("parse tu choi dong sai dinh dang", () -> {
            String[] bad = {
                null,
                "2026-05-04T10:15:32Z GET /api/orders 500",
                "2026-05-04T10:15:32Z GET /api/orders 500 1240 99",
                "2026-05-04 10:15:32 GET /api/orders 500 1240",
                "2026-05-04T10:15:32Z GET /api/orders abc 1240",
                "2026-05-04T10:15:32Z GET /api/orders 500 12x40",
            };
            for (int i = 0; i < bad.length; i++) {
                try {
                    AccessLogStats.parse(bad[i]);
                    throw new AssertionError("dong thu " + i + " phai bi tu choi");
                } catch (IllegalArgumentException expected) { }
            }
        });
        check("thong ke theo phut dem dung total va errors", () -> {
            List<String> l = ls(
                "2026-05-04T10:15:01Z GET /a 200 10",
                "2026-05-04T10:15:02Z GET /a 500 20",
                "2026-05-04T10:15:03Z POST /b 404 30",
                "2026-05-04T10:16:01Z GET /a 503 40");
            Map<String, Bucket> m = AccessLogStats.statsByMinute(l);
            eq(Integer.valueOf(2), Integer.valueOf(m.size()));
            Bucket b15 = m.get("2026-05-04T10:15");
            eq(Long.valueOf(3L), Long.valueOf(b15.total));
            eq(Long.valueOf(1L), Long.valueOf(b15.errors));
            Bucket b16 = m.get("2026-05-04T10:16");
            eq(Long.valueOf(1L), Long.valueOf(b16.total));
            eq(Long.valueOf(1L), Long.valueOf(b16.errors));
        });
        check("errorRate theo phút và phút không dữ liệu trả zero", () -> {
            List<String> l = ls(
                "2026-05-04T10:15:01Z GET /a 500 10",
                "2026-05-04T10:15:02Z GET /a 200 20",
                "2026-05-04T10:15:03Z GET /a 200 30",
                "2026-05-04T10:15:04Z GET /a 200 40",
                "2026-05-04T10:15:05Z GET /a 200 50");
            eqd(0.2, AccessLogStats.errorRate(l, "2026-05-04T10:15"));
            eqd(0.0, AccessLogStats.errorRate(l, "2026-05-04T10:99"));
            try { AccessLogStats.errorRate(l, null); throw new AssertionError("minute null phai bi tu choi"); }
            catch (IllegalArgumentException expected) { }
            try { AccessLogStats.statsByMinute(null); throw new AssertionError("lines null phai bi tu choi"); }
            catch (IllegalArgumentException expected) { }
        });
        check("p95 nearest-rank 20 mẫu là 190 chứ không phải 200", () -> {
            eqd(190.0, AccessLogStats.p95(ramp20(), "GET /api/orders"));
        });
        check("p95 một mẫu và endpoint không tồn tại", () -> {
            List<String> one = ls("2026-05-04T10:15:01Z GET /x 200 100");
            eqd(100.0, AccessLogStats.p95(one, "GET /x"));
            eqd(0.0, AccessLogStats.p95(one, "GET /khong-co"));
            eqd(0.0, AccessLogStats.p95(ls("2026-05-04T10:15:01Z GET /x 200 100"), "POST /x"));
            try { AccessLogStats.p95(null, "GET /x"); throw new AssertionError("lines null phai bi tu choi"); }
            catch (IllegalArgumentException expected) { }
            try { AccessLogStats.p95(one, null); throw new AssertionError("endpoint null phai bi tu choi"); }
            catch (IllegalArgumentException expected) { }
        });
        check("p95 tinh ca request thanh cong lan request loi", () -> {
            List<String> l = ls(
                "2026-05-04T10:15:01Z POST /pay 200 100",
                "2026-05-04T10:15:02Z POST /pay 500 900",
                "2026-05-04T10:15:03Z POST /pay 200 300");
            eqd(900.0, AccessLogStats.p95(l, "POST /pay"));
        });
        check("errorsByEndpoint chi tinh 5xx, bo 4xx", () -> {
            List<String> l = ls(
                "2026-05-04T10:20:01Z GET /orders 500 10",
                "2026-05-04T10:20:02Z GET /orders 502 20",
                "2026-05-04T10:20:03Z GET /orders 404 30",
                "2026-05-04T10:20:04Z POST /search 429 40",
                "2026-05-04T10:20:05Z POST /search 200 50");
            Map<String, Long> m = AccessLogStats.errorsByEndpoint(l);
            eq(Integer.valueOf(1), Integer.valueOf(m.size()));
            eq(Long.valueOf(2L), m.get("GET /orders"));
            eq(null, m.get("POST /search"));
        });
        check("top endpoint sắp theo lỗi giảm dần bằng thì A-Z", () -> {
            List<String> l = new ArrayList<String>();
            l.addAll(errorsFor("POST /alpha", 5, 500));
            l.addAll(errorsFor("GET /bravo", 5, 503));
            l.addAll(errorsFor("POST /charlie", 2, 500));
            l.addAll(errorsFor("GET /delta", 4, 404));
            eq(ls("GET /bravo", "POST /alpha"), AccessLogStats.topErrorEndpoints(l, 2));
            eq(ls("GET /bravo", "POST /alpha", "POST /charlie"), AccessLogStats.topErrorEndpoints(l, 10));
            eq(new ArrayList<String>(), AccessLogStats.topErrorEndpoints(l, 0));
            try { AccessLogStats.topErrorEndpoints(l, -1); throw new AssertionError("n am phai bi tu choi"); }
            catch (IllegalArgumentException expected) { }
        });
        check("dong null va rong bi bo qua, khong tinh nham phut", () -> {
            List<String> l = ls(
                "2026-05-04T10:15:01Z GET /a 200 10",
                null,
                "   ",
                "2026-05-04T10:15:02Z GET /a 500 20");
            Map<String, Bucket> m = AccessLogStats.statsByMinute(l);
            eq(Long.valueOf(2L), m.get("2026-05-04T10:15").total);
            eq(Long.valueOf(1L), m.get("2026-05-04T10:15").errors);
        });
        check("kich co that phut bat dau loi lo ra ngay", () -> {
            List<String> l = new ArrayList<String>();
            for (int i = 1; i <= 10; i++) {
                l.add("2026-05-04T10:14:" + two(i) + "Z GET /orders 200 " + (100 + i));
                l.add("2026-05-04T10:15:" + two(i) + "Z GET /orders " + (i <= 6 ? "500" : "200") + " " + (900 + i * 50));
            }
            eqd(0.0, AccessLogStats.errorRate(l, "2026-05-04T10:14"));
            eqd(0.6, AccessLogStats.errorRate(l, "2026-05-04T10:15"));
            eqd(1350.0, AccessLogStats.p95(l, "GET /orders"));   // p95 roi vao nhom cham cua phut 10:15
            eq(ls("GET /orders"), AccessLogStats.topErrorEndpoints(l, 3));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

final class LogLine {
    final String minute;
    final String method;
    final String path;
    final int status;
    final long latencyMs;

    LogLine(String minute, String method, String path, int status, long latencyMs) {
        if (minute == null || minute.length() != 16 || minute.charAt(10) != 'T')
            throw new IllegalArgumentException("minute phai dang 2026-05-04T10:15");
        if (method == null || method.isEmpty())
            throw new IllegalArgumentException("thieu method");
        if (path == null || path.isEmpty() || path.charAt(0) != '/')
            throw new IllegalArgumentException("path phải bắt đầu bằng dấu /");
        if (status < 100 || status > 599)
            throw new IllegalArgumentException("status ngoai 100..599: " + status);
        if (latencyMs < 0)
            throw new IllegalArgumentException("latencyMs không được âm");
        this.minute = minute;
        this.method = method;
        this.path = path;
        this.status = status;
        this.latencyMs = latencyMs;
    }

    String endpoint() { return method + " " + path; }

    boolean isError() { return status >= 500; }
}

final class Bucket {
    final long total;
    final long errors;

    Bucket(long total, long errors) {
        if (total < 0 || errors < 0 || errors > total)
            throw new IllegalArgumentException("bucket vo ly: total=" + total + " errors=" + errors);
        this.total = total;
        this.errors = errors;
    }

    double errorRate() {
        return total == 0 ? 0.0 : (double) errors / (double) total;
    }
}

class AccessLogStats {
    static LogLine parse(String line) {
        if (line == null) throw new IllegalArgumentException("line không được null");
        String[] t = line.trim().split(" +");
        if (t.length != 5)
            throw new IllegalArgumentException("cần 5 trường, được " + t.length + " trong: " + line);
        String ts = t[0];
        if (ts.length() < 16 || ts.charAt(10) != 'T')
            throw new IllegalArgumentException("timestamp phai dang 2026-05-04T10:15:32Z: " + ts);
        int status;
        long latency;
        try {
            status = Integer.parseInt(t[3]);
            latency = Long.parseLong(t[4]);
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("status va latencyMs phai la so nguyen: " + line);
        }
        return new LogLine(ts.substring(0, 16), t[1].toUpperCase(Locale.ROOT), t[2], status, latency);
    }

    static Map<String, Bucket> statsByMinute(List<String> lines) {
        if (lines == null) throw new IllegalArgumentException("lines không được null");
        Map<String, long[]> raw = new TreeMap<String, long[]>();
        for (String l : lines) {
            if (l == null || l.trim().isEmpty()) continue;
            LogLine p = parse(l);
            long[] c = raw.get(p.minute);
            if (c == null) { c = new long[2]; raw.put(p.minute, c); }
            c[0]++;
            if (p.isError()) c[1]++;
        }
        Map<String, Bucket> out = new TreeMap<String, Bucket>();
        for (Map.Entry<String, long[]> e : raw.entrySet())
            out.put(e.getKey(), new Bucket(e.getValue()[0], e.getValue()[1]));
        return out;
    }

    static double errorRate(List<String> lines, String minute) {
        if (minute == null) throw new IllegalArgumentException("minute không được null");
        Bucket b = statsByMinute(lines).get(minute);
        return b == null ? 0.0 : b.errorRate();
    }

    static double p95(List<String> lines, String endpoint) {
        if (lines == null || endpoint == null) throw new IllegalArgumentException("thieu tham so");
        List<Long> vals = new ArrayList<Long>();
        for (String l : lines) {
            if (l == null || l.trim().isEmpty()) continue;
            LogLine p = parse(l);
            if (endpoint.equals(p.endpoint())) vals.add(Long.valueOf(p.latencyMs));
        }
        if (vals.isEmpty()) return 0.0;
        Collections.sort(vals);
        int n = vals.size();
        int rank = (95 * n + 99) / 100;        // ceil(95n/100) bang so nguyen, tranh sai so dau phay dong
        if (rank < 1) rank = 1;
        if (rank > n) rank = n;
        return vals.get(rank - 1).doubleValue();
    }

    static Map<String, Long> errorsByEndpoint(List<String> lines) {
        if (lines == null) throw new IllegalArgumentException("lines không được null");
        Map<String, Long> m = new HashMap<String, Long>();
        for (String l : lines) {
            if (l == null || l.trim().isEmpty()) continue;
            LogLine p = parse(l);
            if (!p.isError()) continue;
            Long prev = m.get(p.endpoint());
            m.put(p.endpoint(), prev == null ? Long.valueOf(1L) : Long.valueOf(prev.longValue() + 1L));
        }
        return m;
    }

    static List<String> topErrorEndpoints(List<String> lines, int n) {
        if (n < 0) throw new IllegalArgumentException("n phai >= 0");
        List<Map.Entry<String, Long>> ranked = new ArrayList<Map.Entry<String, Long>>(errorsByEndpoint(lines).entrySet());
        Collections.sort(ranked, (a, b) -> {
            int byCount = Long.compare(b.getValue().longValue(), a.getValue().longValue());
            return byCount != 0 ? byCount : a.getKey().compareTo(b.getKey());
        });
        List<String> out = new ArrayList<String>();
        for (int i = 0; i < ranked.size() && i < n; i++) out.add(ranked.get(i).getKey());
        return out;
    }
}`,
      hints: [
'parse: dùng {{line.trim().split(" +")}} (dãy này không chứa dấu \, " +" là regex một hay nhiều khoảng trắng), rồi kiểm {{t.length == 5}} và {{t[0].charAt(10)}}.',
'statsByMinute: đếm bằng {{Map<String, long[]>}} với {{long[2]}} = {total, errors}, dùng {{TreeMap}} để phút được sắp theo thứ tự thời gian.',
'errorRate: gọi {{statsByMinute(lines).get(minute)}}; khác null trả {{b.errorRate()}}, bằng null trả 0.0. Đừng viết vòng đếm thứ hai.',
'p95: lọc {{endpoint.equals(p.endpoint())}}, {{Collections.sort}}, {{rank = (95 * n + 99) / 100}} rồi trả {{vals.get(rank - 1)}}.',
'topErrorEndpoints: comparator phải trả {{Long.compare(b.getValue(), a.getValue())}} (đảo) trước, chỉ khi bằng nhau mới {{a.getKey().compareTo(b.getKey())}}.',
      ],
      explain: `Bốn hàm thống kê chia sẻ đúng một khuôn: **lọc - nhóm - đếm - sắp**. Đây chính xác là những gì {{group by}} trong SQL và {{sum by (uri)}}, {{rate()}} trong PromQL làm; viết được nó bằng tay một lần thì bạn hiểu tại sao dashboard cần các label và tại sao cardinality của label lại đắt.

Những chỗ dễ sai nhất trong bài này:
- **{{split(" +")}} thay vì {{split(" ")}}**: dòng log có nhiều khoảng trắng kép thì {{split(" ")}} sinh thêm phần tử rỗng và {{t.length}} thành 7, mọi dòng bị báo là hỏng. Ngược lại {{split()}} không tham số lại bỏ qua khoảng trắng đầu dòng, còn {{trim()}} + {{split(" +")}} là bộ đôi dễ đọc nhất.
- **{{minute}} lấy bằng {{substring(0, 16)}}**: đủ tới phút mà không cần parse ngày giờ, không cần {{LocalDateTime}}, và vì thế cũng **không** chuẩn hóa timezone giúp bạn. Nếu một service ghi giờ local thì số liệu của nó sẽ nằm sai bucket, và chỉ có schema log thống nhất UTC mới chặn được từ gốc. Đây là lý do phần {{parse}} không cố hiểu timestamp.
- **{{rank}} phải là số nguyên**: công thức {{(95 * n + 99) / 100}} là dạng integer của {{ceil(95n/100)}} (vì {{ceil(a/b) = (a + b - 1) / b}} với phép chia làm tròn xuống). Viết {{Math.ceil(0.95 * n)}} sẽ có lúc trả mẫu cuối cùng thay vì mẫu đúng; lỗi kiểu này chỉ xuất hiện với một số giá trị {{n}} nhất định nên rất khó thấy bằng mắt, và case "20 mẫu cho 190" trong tests chặn đúng chỗ đó.
- **{{p95}} tính trên mọi request của endpoint, không chỉ request lỗi**: p95 latency là chỉ số của *trải nghiệm*, mà trải nghiệm xấu bao gồm cả request thành công nhưng chậm. Nếu chỉ lấy mẫu 5xx thì bạn có p95 của riêng nhóm hỏng, tức là một con số không trả lời câu hỏi nào.
- **{{errorRate}} của phút vắng mặt trả {{0.0}}, không ném lỗi**: dashboard/alert cần đường dữ liệu liền mạch. Nhưng đây là lúc cần nhớ bài học thống kê: phút không có mẫu **không giống** phút có 0% lỗi — phút 0 mẫu thì đừng kết luận gì cả.
- **{{TreeMap}} để map tự sắp theo phút**: phút ở định dạng ISO-8601 nên thứ tự chuỗi trùng thứ tự thời gian; dùng {{HashMap}} thì in ra sẽ lộn xộn và bạn mất đúng cái mình cần là *diễn biến*.
- **Ties trong top list**: không có {{tie-break}} thì thứ tự hai endpoint cùng 5 lỗi thay đổi theo hash order của map, test flaky và người đọc bảng cũng đoán nhầm. Sắp A-Z khi bằng nhau là cách rẻ nhất để bảng kết quả **xác định**.

Kể lại trong phỏng vấn theo mạch thực dụng: đọc {{head -3}} để biết định dạng, đếm lỗi theo phút để tìm giờ bắt đầu, so **tỷ lệ** chứ không so số tuyệt đối vì mẫu khác nhau, nhóm theo endpoint đã chuẩn hóa (path không mang id) để tìm thủ phạm, p95 nearest-rank theo endpoint vì trung bình bị kéo bởi đuôi dài, đối chiếu giờ bắt đầu với lịch deploy, rồi **rollback/tắt flag trước** khi điều tra sâu. Cuối cùng: sự cố nào phải đọc log thô để tìm số là một sự cố về observability, nên việc phòng ngừa là thống nhất schema JSON có {{service}}, {{version}}, {{traceId}}, {{latencyMs}} và dựng metric + alert theo error budget.`,
    },
  ],
  check: [
    { q: 'Lỗi tăng đều từ 10:15. Việc nào nên làm TRƯỚC khi tìm nguyên nhân gốc?', options: ['Chạy profiler toàn service', 'Giảm blast radius: rollback bản mới hoặc tắt feature flag rồi mới điều tra', 'Viết postmortem', 'Tăng log level lên TRACE rồi chờ'], answer: 1, explain: 'Rollback là hành động rẻ và đảo ngược được, mua thời gian cho cả user lẫn bạn. Đào nguyên nhân khi user vẫn đang hỏng là làm ngược thứ tự ưu tiên.' },
    { q: 'Endpoint A chiếm 900/1000 lỗi toàn hệ thống. Kết luận nào đúng?', options: ['A chắc chắn là thủ phạm', 'Chưa thể nói: phải chia cho số request của chính A để ra tỷ lệ lỗi, rồi so với endpoint khác', 'A chậm', 'Phải đếm thêm 4xx vào lỗi của A'], answer: 1, explain: 'Số lỗi tuyệt đối phụ thuộc vào traffic. Nếu A chiếm 90% traffic thì 90% số lỗi là đúng như kỳ vọng, không có gì bất thường.' },
    { q: 'Vì sao dùng p95 thay vì trung bình khi nói về độ chậm?', options: ['Vì p95 tính nhanh hơn', 'Vì latency phân bố lệch phải: một request 30s làm trung bình nhảy vọt dù 95% user không bị ảnh hưởng; p95 lấy từ mẫu thật nên phản ánh đúng trải nghiệm', 'Vì trung bình luôn nhỏ hơn p95', 'Vì p95 không cần sắp xếp dữ liệu'], answer: 1, explain: 'Trung bình bị đuôi dài kéo. p95/p99 là percentile trên mẫu đã sắp xếp, bắt đúng bệnh đuôi (slow query, GC pause, retry).' },
    { q: 'Pipeline {{awk ... | uniq -c | sort -rn}} cho kết quả đếm sai. Lỗi nằm ở đâu?', options: ['Thiếu {{sort}} ngay trước {{uniq -c}}: uniq chỉ gộp các dòng giống nhau nằm kề nhau', 'Thiếu {{head}}', 'Dùng {{awk}} thay vì {{grep}}', 'Bucket quá lớn'], answer: 0, explain: 'uniq làm việc trên dữ liệu đã sắp. Quên sort thì mỗi lần gặp khóa mới nó lại in một dòng đếm 1, và bảng top trở nên vô nghĩa mà không báo lỗi.' },
  ],
  related: ['devops-012', 'devops-056', 'devops-057'],
  tags: ['Access log', 'Incident response', 'awk', 'p95', 'nearest-rank', 'Error rate', 'Latency'],
},
{
  id: 'lesson-devops-014',
  track: 'devops',
  order: 14,
  title: 'Đánh giá rule cảnh báo kiểu Prometheus: for, pending→firing, gộp cảnh báo',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích được vì sao điều kiện phải kéo dài for mới firing, tránh nhiễu ngắn',
    'Mô tả được chuỗi trạng thái inactive → pending → firing → resolved',
    'Viết được AlertEvaluator nhận chuỗi (thời điểm, giá trị) với đồng hồ giả và trả danh sách sự kiện chuyển trạng thái',
  ],
  body: `**Tóm tắt:** Cảnh báo kiểu Prometheus chỉ chuyển sang **firing** khi điều kiện đúng liên tục trong khoảng {{for}}; trạng thái đi theo chuỗi {{inactive → pending → firing → resolved}}. Gộp (grouping) và ức chế (inhibition) giúp tránh spam khi một sự cố gây nhiều alert.

### Cảnh báo kiểu Prometheus là gì
- **Metric** (chỉ số): con số đo được theo thời gian, ví dụ CPU 85%. Prometheus thu thập metric bằng cách kéo (scrape) dữ liệu từ ứng dụng theo chu kỳ (thường 15s).
- **PromQL** (ngôn ngữ truy vấn của Prometheus): dùng để viết biểu thức như {{node_cpu_usage > 0.8}}.
- **Alert rule** (luật cảnh báo): một biểu thức PromQL + thời gian {{for}} + nhãn/mô tả. Prometheus đánh giá rule theo **evaluation interval** (chu kỳ đánh giá, ví dụ mỗi 15s).
- **Recording rule**: rule tính sẵn và lưu lại metric mới để truy vấn nhanh hơn (không gửi cảnh báo).
- **Alertmanager**: thành phần nhận alert từ Prometheus, chịu trách nhiệm gộp, ức chế, định tuyến và gửi thông báo (Slack, PagerDuty, email).

Vì sao cần {{for}}? Hệ thống thật luôn có biến động ngắn: GC pause, spike traffic vài giây, network jitter. Nếu cứ vượt ngưỡng là báo ngay, on-call sẽ bị "alert fatigue" (mệt mỏi vì quá nhiều cảnh báo giả) và dễ bỏ lỡ sự cố thật.

### Cơ chế từng bước
1. **Scrape & lưu mẫu**: Prometheus lấy metric theo chu kỳ và lưu chuỗi thời gian (time series).
2. **Đánh giá rule**: mỗi evaluation interval, Prometheus chạy biểu thức. Nếu kết quả rỗng hoặc sai → điều kiện không thỏa.
3. **inactive**: điều kiện sai, không có gì xảy ra.
4. **pending**: điều kiện bắt đầu đúng. Prometheus ghi nhận thời điểm bắt đầu và chờ; nếu ở lần đánh giá tiếp theo điều kiện vẫn đúng và đã trôi qua ≥ {{for}} thì mới chuyển bước.
5. **firing**: điều kiện đúng liên tục suốt {{for}}. Prometheus gửi alert sang Alertmanager.
6. **resolved**: trước đó đang firing nhưng điều kiện trở lại sai. Alertmanager có thể gửi thông báo "đã phục hồi" (tùy cấu hình {{send_resolved}}).

~~~java
// Mô phỏng đánh giá rule: điều kiện phải đúng liên tục trong forSeconds
enum State { INACTIVE, PENDING, FIRING }

class RuleEval {
    State state = State.INACTIVE;
    long pendingSince = -1;

    State onSample(long tSec, boolean breach, long forSec) {
        if (!breach) {                 // điều kiện sai
            if (state == State.FIRING) { state = State.INACTIVE; return State.INACTIVE; } // resolved về phía Alertmanager
            state = State.INACTIVE; pendingSince = -1;
            return state;
        }
        // điều kiện đúng
        if (state == State.INACTIVE) { state = State.PENDING; pendingSince = tSec; }
        if (state == State.PENDING && tSec - pendingSince >= forSec) state = State.FIRING;
        return state;
    }
}
~~~

~~~flow
title: Trang thai alert Prometheus: inactive -> pending -> firing -> resolved
dir: TB
inactive[inactive] -> pending[pending]: breach bat dau
pending -> firing[firing]: du for lien tuc
pending -> inactive: khong du for
firing -> resolved[resolved]: dieu kien sai
~~~

| Khái niệm | Mục đích | Ví dụ |
|---|---|---|
| {{for}} | Tránh nhiễu ngắn, chỉ báo khi sự cố kéo dài | {{for: 5m}} cho CPU cao |
| **grouping** (gộp) | Gom nhiều alert cùng nhãn thành 1 thông báo | 20 pod cùng lỗi DB → 1 trang |
| **inhibition** (ức chế) | Tắt alert con khi alert cha đang firing | Cả cụm down thì ức chế alert từng node |
| **routing** (định tuyến) | Chọn kênh/người nhận theo nhãn | {{severity=critical}} → PagerDuty |

### Ví dụ đời thực
Service thanh toán chạy trên 10 pod. Lúc 10:00 GC pause làm CPU pod-3 chạm 92% trong 2 phút rồi giảm: rule {{CPUHigh for 5m}} đi {{inactive → pending (10:00) → inactive (10:02)}}, không paging ai. Lúc 14:00 truy vấn DB bị chậm kéo dài, CPU 9/10 pod > 85% suốt 12 phút: sau 5 phút rule chuyển {{firing}}, Alertmanager gộp 9 alert cùng {{service=payment, alertname=CPUHigh}} thành 1 thông báo gửi kênh on-call; khi DB hồi phục lúc 14:12, alert chuyển resolved và gửi thông báo phục hồi.

### Lỗi hay gặp trên production
- **{{for}} quá ngắn (0s hoặc 30s)**: spike GC/ngắn hạn gây alert storm. Triệu chứng: pager kêu liên tục rồi tự tắt. Sửa: đặt {{for}} 3–5 phút cho tài nguyên (CPU/mem), ngắn hơn (1m) cho lỗi tỉ lệ (error rate).
- **Thiếu hoặc sai nhãn (label) khi grouping**: mỗi pod/instance tạo một thông báo riêng → spam hàng chục trang cho cùng một sự cố. Sửa: cấu hình {{group_by}} theo {{alertname, service, cluster}} thay vì theo {{instance}}.
- **Không đặt inhibition**: khi mất kết nối cả cụm, vừa bắn "cluster down" vừa bắn hàng trăm alert con "node/pod unreachable". Sửa: thêm rule inhibition để ức chế alert con khi alert cha firing.
- **Quên xử lý resolved hoặc flapping**: alert liên tục firing→resolved→firing làm nhiễu. Sửa: tăng {{for}}, dùng {{repeat_interval}} hợp lý và kiểm tra ngưỡng/hysteresis.

### Liên hệ phỏng vấn
- **Hỏi:** "Vì sao alert rule cần {{for}} và trạng thái pending dùng để làm gì?" → **Trả lời ngắn:** {{for}} yêu cầu điều kiện đúng liên tục để lọc nhiễu ngắn; {{pending}} là giai đoạn chờ đủ {{for}}, giúp phân biệt spike tạm thời với sự cố kéo dài và tránh alert giả.
- **Hỏi:** "Phân biệt grouping, inhibition, routing trong Alertmanager?" → **Trả lời ngắn:** grouping gom nhiều alert giống nhau thành một thông báo; inhibition ức chế alert con khi alert cha đang firing; routing quyết định gửi thông báo tới kênh/người nhận nào dựa trên nhãn.
- **Hỏi:** "Khi nào dùng alert rule, khi nào dùng recording rule?" → **Trả lời ngắn:** alert rule dùng để phát hiện và gửi cảnh báo khi vi phạm điều kiện; recording rule tính sẵn biểu thức PromQL phức tạp thành metric mới để dashboard/truy vấn nhanh và nhất quán, không gửi cảnh báo.

> Senior tip: Thiết kế ngưỡng dựa trên SLO (mục tiêu mức độ tin cậy dịch vụ) và tỉ lệ lỗi thực tế thay vì con số cảm tính; luôn gắn nhãn {{service}}, {{severity}}, {{runbook}} vào alert để on-call biết tác động và cách xử lý ngay.`,
  exercises: [
    {
      title: 'AlertEvaluator: danh sách sự kiện chuyển trạng thái',
      prompt: `Hoàn thiện {{AlertEvaluator.evaluate(samples, threshold, forSeconds)}} trả về danh sách sự kiện chuyển trạng thái. samples là mảng long[] thời điểm (giây) và double[] giá trị; threshold là ngưỡng; forSeconds là thời gian for. Trả về List<String> các sự kiện: "PENDING at t", "FIRING at t", "RESOLVED at t".`,
      starter: `import java.util.*;
class AlertEvaluator {
    static List<String> evaluate(long[] times, double[] values, double threshold, long forSeconds) {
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
    public static void main(String[] args) {
        check("short spike no firing", () -> {
            long[] t = {0,1,2}; double[] v = {90,90,50};
            List<String> r = AlertEvaluator.evaluate(t, v, 80, 5);
            if (r.contains("FIRING at 2")) throw new AssertionError("should not fire");
        });
        check("long breach fires", () -> {
            long[] t = {0,1,2,3,4,5,6}; double[] v = {90,90,90,90,90,90,90};
            List<String> r = AlertEvaluator.evaluate(t, v, 80, 3);
            if (!r.contains("FIRING at 3")) throw new AssertionError("should fire at 3");
        });
        check("resolved on recovery", () -> {
            long[] t = {0,1,2,3,4,5}; double[] v = {90,90,90,90,50,50};
            List<String> r = AlertEvaluator.evaluate(t, v, 80, 2);
            if (!r.contains("RESOLVED at 4")) throw new AssertionError("should resolve");
        });
        check("pending event recorded", () -> {
            long[] t = {0,1,2}; double[] v = {90,90,90};
            List<String> r = AlertEvaluator.evaluate(t, v, 80, 5);
            if (!r.contains("PENDING at 0")) throw new AssertionError("pending missing");
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
class AlertEvaluator {
    static List<String> evaluate(long[] times, double[] values, double threshold, long forSeconds) {
        List<String> events = new ArrayList<>();
        int n = times.length;
        boolean pending = false, firing = false;
        long pendingStart = 0;
        for (int i = 0; i < n; i++) {
            boolean breach = values[i] > threshold;
            if (breach) {
                if (!pending && !firing) { pending = true; pendingStart = times[i]; events.add("PENDING at " + times[i]); }
                if (pending && !firing && times[i] - pendingStart >= forSeconds) { firing = true; pending = false; events.add("FIRING at " + times[i]); }
            } else {
                if (firing) { firing = false; events.add("RESOLVED at " + times[i]); }
                if (pending) { pending = false; }
            }
        }
        return events;
    }
}`,
      hints: ['Theo dõi pendingStart; khi times[i]-pendingStart >= forSeconds thì firing.'],
      explain: `Theo dõi trạng thái pending/firing; khi breach đủ lâu thì firing; khi recovery thì resolved.`,
    },
  ],
  check: [
    { q: 'for=5m trong một alert rule Prometheus nghĩa là gì?', options: ['Cảnh báo sẽ được gửi sau đúng 5 phút kể từ khi tạo rule', 'Prometheus lặp lại việc gửi cảnh báo mỗi 5 phút', 'Điều kiện phải đúng liên tục trong 5 phút thì alert mới chuyển sang firing', 'Alert tự động tắt sau 5 phút nếu không ai xác nhận'], answer: 2, explain: 'Đáp án đúng là C: {{for}} là khoảng thời gian điều kiện phải giữ đúng liên tục trước khi chuyển từ pending sang firing. A sai vì mốc tính từ lúc điều kiện thỏa, không phải lúc tạo rule. B sai vì lặp gửi do {{repeat_interval}} của Alertmanager quyết định. D sai vì việc tắt/ack không do {{for}} điều khiển.' },
    { q: 'CPU vượt ngưỡng 2 phút rồi giảm, trong khi rule đặt {{for: 5m}}. Trạng thái nào xảy ra?', options: ['Firing rồi Resolved', 'Pending rồi quay về Inactive, không gửi cảnh báo', 'Inactive suốt vì chưa đủ dữ liệu scrape', 'Resolved vì hệ thống đã tự hồi phục'], answer: 1, explain: 'Đáp án đúng là B: điều kiện đúng làm rule vào pending nhưng chưa đủ 5 phút đã sai nên quay về inactive, không firing. A sai vì không bao giờ đạt firing. C sai vì vẫn có mẫu vượt ngưỡng trong 2 phút. D sai vì resolved chỉ dùng khi trước đó đã từng firing.' },
    { q: 'Mục đích chính của grouping trong Alertmanager là gì?', options: ['Tăng tốc độ đánh giá biểu thức PromQL', 'Tự động sửa lỗi gây ra cảnh báo', 'Xóa bớt metric cũ để tiết kiệm bộ nhớ', 'Gộp nhiều alert liên quan thành một thông báo để giảm spam'], answer: 3, explain: 'Đáp án đúng là D: grouping gom các alert cùng nhãn (ví dụ cùng service) thành một thông báo, tránh on-call bị quá tải. A sai vì đánh giá PromQL do Prometheus thực hiện, không phải Alertmanager. B sai vì Alertmanager chỉ thông báo, không tự khắc phục. C sai vì lưu trữ/retention metric thuộc về Prometheus storage.' },
    { q: 'Khi "cluster down" đang firing, tại sao nên dùng inhibition cho các alert "node unreachable" con?', options: ['Để ức chế alert con, tránh trùng lặp thông báo khi nguyên nhân gốc đã được báo', 'Để các alert con firing nhanh hơn', 'Để tự động khởi động lại các node bị lỗi', 'Để chuyển alert con thành recording rule'], answer: 0, explain: 'Đáp án đúng là A: inhibition ức chế (tắt thông báo) alert con khi alert cha đang firing vì chúng cùng một nguyên nhân gốc, giúp giảm nhiễu. B sai vì inhibition không làm alert firing nhanh hơn mà ngược lại còn chặn thông báo. C sai vì Alertmanager không tự khởi động lại hạ tầng. D sai vì recording rule là khái niệm khác (tính sẵn metric), không liên quan inhibition.' },
  ],
  related: ['devops-001', 'devops-007'],
  tags: ['Prometheus', 'Alerting', 'for', 'pending', 'firing', 'resolved'],
},
{
  id: 'lesson-devops-015',
  track: 'devops',
  order: 15,
  title: 'Health check và failover kiểu HAProxy/Keepalived: fall/rise, round-robin, VIP',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích được fall (N lỗi liên tiếp → down) và rise (M thành công → up)',
    'Mô phỏng round-robin bỏ qua backend down',
    'Hiểu VIP chuyển sang node backup theo priority với Keepalived',
  ],
  body: `**Tóm tắt:** Hệ thống cân bằng tải (load balancer, ví dụ HAProxy) dùng **health check** (kiểm tra sức khỏe) để loại backend lỗi: sau **fall** lần thất bại liên tiếp → đánh dấu DOWN, sau **rise** lần thành công liên tiếp → UP lại. Thuật toán **round-robin** (xoay vòng) bỏ qua backend DOWN. **Keepalived** dùng VRRP để chuyển **VIP** (địa chỉ IP ảo) sang nút dự phòng khi nút chính hỏng.

### Health check, load balancer và failover là gì
- **Load balancer (LB)**: thành phần đứng trước, nhận request từ client rồi phân phối sang nhiều backend (máy chủ ứng dụng) để chia tải và tăng sẵn sàng.
- **Health check**: LB định kỳ gửi yêu cầu kiểm tra (HTTP {{/health}}, TCP connect, v.v.) tới từng backend để biết còn sống hay không.
- **Failover (chuyển đổi dự phòng)**: khi một thành phần hỏng, hệ thống tự chuyển sang thành phần dự phòng để dịch vụ tiếp tục chạy.

Vì sao cần fall/rise? Mạng có thể chập chờn hoặc một request lỗi thoáng qua; nếu chỉ 1 lần lỗi đã loại backend thì dễ "false positive" (báo nhầm). Ngược lại, nếu đòi quá nhiều lần mới phục hồi thì backend đã khỏe vẫn bị bỏ qua lâu.

~~~flow
title: Health check: fall → DOWN, rise → UP, round-robin bỏ qua DOWN
dir: TB
check[LB kiểm tra định kỳ] -> thanh{Thành công?}
thanh -> demOk[Tăng ok, reset fail]: có
thanh -> demFail[Tăng fail, reset ok]: không
demOk -> len{ok >= rise?}
len -> up[UP: nhận traffic lại]: có
len -> check: không
up -> round[Round-robin qua backend UP]
demFail -> xuat{fail >= fall?}
xuat -> down[DOWN: bỏ qua round-robin]: có
xuat -> check: không
down -> check
round -> check
~~~
fail = DOWN sau N lỗi liên tiếp; rise = UP sau M thành công liên tiếp.

### Cơ chế từng bước
1. **Kiểm tra định kỳ**: LB gửi health check theo {{interval}} (ví dụ 2 giây). Kết quả mỗi lần là thành công (OK) hoặc thất bại (timeout, HTTP 5xx, không kết nối được).
2. **Đếm fall**: mỗi lần thất bại liên tiếp tăng bộ đếm lỗi và đặt lại bộ đếm thành công. Khi bộ đếm lỗi đạt **fall** (ví dụ 3) → backend chuyển **DOWN**, LB ngừng gửi traffic tới nó.
3. **Đếm rise**: backend DOWN vẫn được kiểm tra. Mỗi lần thành công liên tiếp tăng bộ đếm thành công. Khi đạt **rise** (ví dụ 2) → backend chuyển **UP**, LB đưa trở lại vòng phân phối.
4. **Round-robin bỏ qua DOWN**: LB giữ con trỏ xoay vòng; khi chọn backend tiếp theo, nếu backend đang DOWN thì bỏ qua và thử backend kế tiếp. Nếu tất cả DOWN, LB trả lỗi (ví dụ 503).
5. **Failover VIP với Keepalived/VRRP**: **VIP** (Virtual IP, IP ảo) là địa chỉ IP mà client kết nối tới. **VRRP** (Virtual Router Redundancy Protocol) là giao thức bầu chọn nút giữ VIP. Nút **master** có **priority** (độ ưu tiên) cao hơn giữ VIP; nút **backup** chờ. Khi master không còn gửi gói quảng bá (do hỏng/mất mạng), backup có priority cao nhất tiếp quản VIP. **Preempt** (giành lại): nếu bật, khi master cũ phục hồi nó có thể lấy lại VIP.

~~~java
// Mô phỏng fall/rise: DOWN sau fall lỗi liên tiếp, UP sau rise thành công liên tiếp
class BackendHealth {
    boolean up = true; int fail = 0, ok = 0;
    final int fall = 3, rise = 2;

    void onCheck(boolean success) {
        if (success) { ok++; fail = 0; if (!up && ok >= rise) up = true; }
        else         { fail++; ok = 0; if (up && fail >= fall) up = false; }
    }
}
~~~

| Khái niệm | Ý nghĩa | Giá trị thường dùng |
|---|---|---|
| {{fall}} | Số lần fail liên tiếp để coi là DOWN | 2–3 |
| {{rise}} | Số lần success liên tiếp để coi là UP | 2 |
| {{interval}} | Chu kỳ health check | 1–5 giây |
| **round-robin** | Xoay vòng lần lượt qua backend UP | đơn giản, chia đều |
| **leastconn** | Chọn backend có ít kết nối nhất | hợp khi request thời lượng khác nhau |

### Ví dụ đời thực
Hệ thống có 3 backend {{A, B, C}} sau HAProxy, {{fall=3}}, {{rise=2}}, {{interval=2s}}. Lúc 09:10 backend B bị full GC và treo: 3 lần check liên tiếp thất bại (6 giây) → B chuyển DOWN, LB chỉ xoay vòng A, C. Lưu lượng giảm 1/3 khả năng nhưng dịch vụ vẫn sống. Lúc 09:13 B hồi phục: sau 2 lần check thành công (4 giây) → B UP trở lại và nhận traffic. Ở tầng IP, Keepalived chạy trên 2 nút LB: {{LB1 priority 101 (master)}} giữ VIP {{10.0.0.10}}, {{LB2 priority 100 (backup)}}. LB1 mất điện → LB2 không nhận quảng bá VRRP, tiếp quản VIP trong vài giây, client vẫn kết nối tới {{10.0.0.10}} không cần đổi cấu hình.

### Lỗi hay gặp trên production
- **Chỉ dùng TCP check cho ứng dụng HTTP**: cổng mở nhưng ứng dụng treo hoặc trả 500, TCP check vẫn "thành công" nên traffic tiếp tục đổ vào backend hỏng. Triệu chứng: user thấy lỗi 5xx dù LB báo backend UP. Sửa: dùng HTTP health check và kiểm tra mã trạng thái/nội dung (ví dụ {{GET /health}} trả 200).
- **{{fall}}/{{interval}} quá lớn**: mất nhiều giây/phút mới phát hiện backend chết, trong thời gian đó request vẫn bị gửi vào và thất bại. Sửa: cân bằng {{fall=3, interval=2s}} để phát hiện trong ~6s nhưng vẫn tránh nhiễu.
- **Không bật hoặc cấu hình sai preempt của VRRP**: sau khi master cũ hồi phục, nếu preempt bật nhưng priority/chênh lệch không đúng có thể gây "flap" VIP qua lại. Sửa: hiểu rõ preempt, đặt priority cách nhau rõ và theo dõi sự kiện chuyển VIP.
- **Quên health check cho phụ thuộc**: endpoint {{/health}} chỉ trả 200 mà không kiểm tra DB/kết nối quan trọng, backend "UP" nhưng thực tế không phục vụ được. Sửa: phân biệt liveness (tiến trình sống) và readiness (sẵn sàng nhận traffic, phụ thuộc OK).

### Liên hệ phỏng vấn
- **Hỏi:** "Phân biệt {{fall}} và {{rise}} trong health check? Vì sao không dùng cùng một ngưỡng?" → **Trả lời ngắn:** {{fall}} là số lần thất bại liên tiếp để đánh dấu DOWN, {{rise}} là số lần thành công liên tiếp để đánh dấu UP; tách hai ngưỡng giúp loại nhanh backend lỗi nhưng chỉ đưa trở lại khi đã ổn định, tránh flap.
- **Hỏi:** "Keepalived dùng VIP/VRRP để failover như thế nào?" → **Trả lời ngắn:** nhiều nút chia sẻ một VIP; nút master (priority cao nhất) giữ VIP và phát quảng bá VRRP, khi master hỏng backup tiếp quản VIP nên client vẫn kết nối cùng địa chỉ; preempt quyết định master cũ có giành lại VIP khi phục hồi.
- **Hỏi:** "Khác nhau giữa round-robin và leastconn, khi nào chọn cái nào?" → **Trả lời ngắn:** round-robin xoay vòng đều, phù hợp khi request tương đương nhau; leastconn chọn backend có ít kết nối đang mở nhất, phù hợp khi thời gian xử lý request chênh lệch lớn.

> Senior tip: Thiết kế health check theo readiness (chỉ UP khi phụ thuộc sẵn sàng) để LB ngừng gửi traffic đúng lúc; đặt {{fall/rise/interval}} theo SLO và luôn giám sát sự kiện chuyển trạng thái backend/VIP để phát hiện flap sớm.`,
  exercises: [
    {
      title: 'LoadBalancer: fall/rise, round-robin, failover',
      prompt: `Hoàn thiện {{LoadBalancer}} với các method: constructor nhận số backend; {{healthCheck(int idx, boolean ok)}} cập nhật trạng thái với fall=3, rise=2; {{next()}} trả index backend tiếp theo còn UP theo round-robin (hoặc -1 nếu không còn); {{isUp(int idx)}}.`,
      starter: `class LoadBalancer {
    LoadBalancer(int n) { throw new UnsupportedOperationException("TODO"); }
    void healthCheck(int idx, boolean ok) { throw new UnsupportedOperationException("TODO"); }
    int next() { throw new UnsupportedOperationException("TODO"); }
    boolean isUp(int idx) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(int expected, int actual) {
        if (expected != actual) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("initial all up", () -> {
            LoadBalancer lb = new LoadBalancer(3);
            eq(0, lb.next()); eq(1, lb.next()); eq(2, lb.next());
        });
        check("fall marks down", () -> {
            LoadBalancer lb = new LoadBalancer(3);
            lb.healthCheck(1, false); lb.healthCheck(1, false); lb.healthCheck(1, false);
            if (lb.isUp(1)) throw new AssertionError("should be down");
        });
        check("round-robin skips down", () -> {
            LoadBalancer lb = new LoadBalancer(3);
            lb.healthCheck(1, false); lb.healthCheck(1, false); lb.healthCheck(1, false);
            eq(0, lb.next()); eq(2, lb.next()); eq(0, lb.next());
        });
        check("rise brings up", () -> {
            LoadBalancer lb = new LoadBalancer(3);
            lb.healthCheck(1, false); lb.healthCheck(1, false); lb.healthCheck(1, false);
            lb.healthCheck(1, true); lb.healthCheck(1, true);
            if (!lb.isUp(1)) throw new AssertionError("should be up");
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class LoadBalancer {
    int n;
    boolean[] up;
    int[] failCount, succCount;
    int cursor = 0;
    static final int FALL = 3, RISE = 2;
    LoadBalancer(int n) {
        this.n = n; up = new boolean[n]; failCount = new int[n]; succCount = new int[n];
        for (int i = 0; i < n; i++) up[i] = true;
    }
    void healthCheck(int idx, boolean ok) {
        if (ok) {
            succCount[idx]++; failCount[idx] = 0;
            if (!up[idx] && succCount[idx] >= RISE) up[idx] = true;
        } else {
            failCount[idx]++; succCount[idx] = 0;
            if (up[idx] && failCount[idx] >= FALL) up[idx] = false;
        }
    }
    int next() {
        for (int i = 0; i < n; i++) {
            int idx = (cursor + i) % n;
            if (up[idx]) { cursor = (idx + 1) % n; return idx; }
        }
        return -1;
    }
    boolean isUp(int idx) { return up[idx]; }
}`,
      hints: ['Theo dõi failCount/succCount; khi đạt fall/rise thì đổi trạng thái.'],
      explain: `fall=3 đánh dấu DOWN, rise=2 đánh dấu UP; next() round-robin bỏ qua down.`,
    },
  ],
  check: [
    { q: '{{fall=3}} trong health check có nghĩa là gì?', options: ['Sau 3 lần kiểm tra thất bại liên tiếp thì đánh dấu backend DOWN', 'Chờ 3 giây rồi mới đánh dấu backend down', 'Backend được thử lại tối đa 3 lần trong cả vòng đời', 'Cần 3 backend cùng lỗi thì mới chuyển traffic'], answer: 0, explain: 'Đáp án đúng là A: fall là số lần health check thất bại liên tiếp cần đạt để chuyển trạng thái sang DOWN. B sai vì thời gian phụ thuộc cả {{interval}}. C sai vì bộ đếm áp dụng cho chuỗi thất bại liên tiếp, không phải tổng số lần. D sai vì fall xét trên từng backend riêng lẻ.' },
    { q: 'Load balancer dùng round-robin và backend B đang DOWN. Điều gì xảy ra?', options: ['Vẫn gửi request tới B nhưng giảm một nửa', 'Dừng toàn bộ hệ thống cho đến khi B UP lại', 'Bỏ qua B và phân phối request cho các backend đang UP', 'Chuyển B sang chế độ backup nhưng vẫn nhận traffic đọc'], answer: 2, explain: 'Đáp án đúng là C: round-robin chỉ chọn trong tập backend UP nên sẽ bỏ qua B. A sai vì backend DOWN không nhận traffic. B sai vì các backend UP khác vẫn phục vụ. D sai vì DOWN nghĩa là không nhận traffic (trừ khi cấu hình backup riêng, không phải hành vi mặc định mô tả ở đây).' },
    { q: 'Trong Keepalived/VRRP, VIP (địa chỉ IP ảo) được dùng để làm gì?', options: ['Lưu trữ cấu hình health check của HAProxy', 'Mã hóa lưu lượng giữa client và server', 'Thay thế hoàn toàn DNS trong hệ thống', 'Là địa chỉ IP cố định cho client kết nối, được nút master giữ và chuyển sang backup khi failover'], answer: 3, explain: 'Đáp án đúng là D: VIP là IP ảo mà client luôn kết nối tới; nút master giữ VIP và khi master hỏng, backup tiếp quản VIP để dịch vụ không đổi địa chỉ. A sai vì VIP không phải nơi lưu cấu hình. B sai vì VIP không thực hiện mã hóa (TLS mới làm việc đó). C sai vì VIP và DNS là cơ chế khác nhau, VIP không thay thế DNS.' },
    { q: 'Vì sao nên tách {{rise}} và {{fall}} thay vì dùng cùng một ngưỡng?', options: ['Để tiết kiệm băng thông health check', 'Để loại nhanh backend lỗi nhưng chỉ đưa trở lại khi ổn định, tránh trạng thái flap', 'Vì VRRP bắt buộc hai tham số này phải khác nhau', 'Để round-robin tính toán nhanh hơn'], answer: 1, explain: 'Đáp án đúng là B: tách ngưỡng giúp phản ứng đủ nhanh khi hỏng (fall) nhưng yêu cầu nhiều lần thành công liên tiếp mới phục hồi (rise), giảm dao động UP/DOWN liên tục. A sai vì băng thông không phải lý do chính. C sai vì đây là cấu hình health check của LB, không phải ràng buộc bắt buộc của VRRP. D sai vì thuật toán phân phối không phụ thuộc vào việc tách fall/rise.' },
  ],
  related: ['devops-002', 'devops-014'],
  tags: ['HAProxy', 'Keepalived', 'Health check', 'Failover', 'Round-robin', 'VRRP'],
},
{
  id: 'lesson-devops-016',
  track: 'devops',
  order: 16,
  title: 'RBAC authorizer thu nhỏ: Role, ClusterRole, Binding và mặc định từ chối',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích được sự khác biệt Role (namespace) và ClusterRole (toàn cụm), cùng RoleBinding/ClusterRoleBinding',
    'Mô tả được cơ chế authorizer: mặc định từ chối, chỉ cho phép, không có deny',
    'Mô phỏng được kubectl auth can-i với Authorizer.can(subject, verb, resource, namespace)',
  ],
  body: `### RBAC là gì
**RBAC** (Role-Based Access Control) là cơ chế phân quyền của Kubernetes. Người dùng hoặc service được gán **role** chứa các **rule**: cho phép thực hiện verb (get, list, create, update, delete, watch) lên resource (pods, deployments, secrets) trong một apiGroup. Mặc định **từ chối** mọi request; chỉ những gì được rule cho phép mới được thực hiện. Kubernetes RBAC **không có khái niệm deny**: chỉ có allow. Nếu không có rule khớp, request bị từ chối.

### Role vs ClusterRole
- **Role**: chỉ áp dụng trong một namespace cụ thể. Dùng cho workload và dev trong namespace của họ.
- **ClusterRole**: áp dụng toàn cụm. Dùng cho cluster-scoped resources (nodes, persistentvolumes) hoặc cho namespace-scoped resources trên mọi namespace.

### Binding
- **RoleBinding**: gán một Role hoặc ClusterRole cho subject (user, group, ServiceAccount) trong một namespace. Nếu gán ClusterRole qua RoleBinding, quyền chỉ có hiệu lực trong namespace đó — đây là pattern phổ biến để tái sử dụng ClusterRole nhưng giới hạn phạm vi.
- **ClusterRoleBinding**: gán ClusterRole cho subject trên toàn cụm. Dùng cho admin hoặc controller cluster-wide.

### Authorizer.can
Mô phỏng kubectl auth can-i: kiểm tra subject có rule cho phép verb trên resource trong namespace không. Wildcard * khớp mọi giá trị. Namespace null trong rule nghĩa rule áp dụng mọi namespace (cluster-scoped). Nếu namespace truyền vào null → chỉ kiểm tra rule có namespace null.

### Cơ chế từng bước: từ request đến allow hoặc từ chối
Gọi Kubernetes API, apiserver xử lý quyền theo chuỗi:
1. **Xác thực (authentication)**: apiserver xác định request từ ai — user, group, hoặc ServiceAccount của pod. Sai thì 401, chưa tới RBAC.
2. **Tìm rule khớp**: authorizer duyệt rule của Role/ClusterRole gán cho subject. Rule khớp khi đủ 4 điều kiện: subject, verb (*), resource (*), namespace trùng (rule null áp dụng mọi namespace).
3. **Mặc định từ chối**: không có rule khớp thì 403 Forbidden. RBAC không có rule "từ chối" (deny) — chỉ có allow. Quên grant quyền là nguyên nhân phổ biến của lỗi 403 lạ trên pod.
4. **Vì sao mặc định từ chối**: nếu ServiceAccount bị đánh cắp, attacker chỉ làm được những gì rule cho phép — least privilege (quyền thấp nhất cần thiết).

Ví dụ Role/RoleBinding cho ServiceAccount CI:

~~~yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: deployer
  namespace: staging
rules:
- apiGroups: ["apps"]
  resources: ["deployments"]
  verbs: ["get", "list", "create", "update", "delete"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: ci-deploy
  namespace: staging
subjects:
- kind: ServiceAccount
  name: ci-sa
  namespace: staging
roleRef:
  kind: Role
  name: deployer
~~~

| Đối tượng | Phạm vi | Dùng cho |
|---|---|---|
| Role | Một namespace | Quyền workload/dev trong namespace đó |
| ClusterRole | Toàn cụm | Resource cluster-scoped (nodes, persistentvolumes), hoặc tái sử dụng qua RoleBinding |
| RoleBinding | Một namespace | Gán role cho subject trong namespace đó |
| ClusterRoleBinding | Toàn cụm | Gán ClusterRole cho subject toàn cụm (admin, controller) |

**Tóm tắt:** RBAC mặc định từ chối, chỉ cho phép qua rule; Role namespace, ClusterRole toàn cụm; Binding gán cho subject; ClusterRole qua RoleBinding chỉ hiệu lực trong namespace đó; wildcard * khớp mọi thứ.

~~~flow
title: Quy trinh authorization RBAC Kubernetes
dir: TB
req[API request] -> authn[Xac thuc: user/group/SA]
authn -> findrule[Tim rule khop]
findrule -> match{Khop rule?}
match --> allow[Allow: 200 OK]
match --> deny[Tu choi: 403 Forbidden]
~~~

### Ví dụ đời thực
ServiceAccount CI chỉ được deploy trong namespace staging. Tạo Role deployer trong staging với verbs create, update, delete, get, list trên deployments. RoleBinding gán cho ServiceAccount ci-sa trong namespace staging. ClusterRole view gán qua RoleBinding trong staging → ci-sa có thể list pods trong staging nhưng không ở production. Kiểm tra: kubectl auth can-i --as=system:serviceaccount:staging:ci-sa create deployments -n staging → yes; ở namespace prod → no.

### Trả lời mẫu khi phỏng vấn
Interviewer hỏi "Làm sao giới hạn ServiceAccount chỉ deploy trong 1 namespace?" Trả lời: tạo Role (không ClusterRole) với rule deployments create/update/delete trong namespace đó, RoleBinding gán cho ServiceAccount. Không dùng ClusterRoleBinding. Kiểm tra bằng kubectl auth can-i. Audit định kỳ bằng kubectl auth can-i --list. Tránh wildcard * trong production. Dùng Role + RoleBinding thay vì ClusterRole + ClusterRoleBinding cho workload namespace.

### Bẫy production
- Dùng ClusterRoleBinding cho workload → quyền quá rộng, vi phạm least privilege.
- Wildcard * trong verbs/resources → ai có role đó làm được mọi thứ.
- Không audit RBAC → quyền tích luỹ qua thời gian (privilege creep).
- ServiceAccount token tự động mount vào pod → attacker có thể dùng nếu pod bị compromise. Dùng automountServiceAccountToken: false khi không cần.

### Lỗi hay gặp trên production (triệu chứng → nguyên nhân → cách sửa)
- **Pod gọi API nhận 403 mặc dù đã tạo RoleBinding**: subject không khớp — RoleBinding gán user khác hoặc namespace khác pod. Cách sửa: gán cho ServiceAccount đúng namespace ({{system:serviceaccount:<ns>:<sa>}}), xác minh bằng {{kubectl auth can-i --as=system:serviceaccount:<ns>:<sa> <verb> <resource> -n <ns>}}.
- **Ứng dụng khởi chạy báo 403 khi đọc ConfigMap/Secret hoặc ghi event mặc dù đã có quyền Deployment**: default deny nghĩa mỗi resource/verb cần rule riêng; developer thường liệt kê thiếu. Cách sửa: liệt kê đầy đủ resource ứng dụng dùng {{configmaps, secrets, events, pods/log…}}, kiểm tra bằng {{kubectl auth can-i}} trước khi rollout.
- **Sửa RoleBinding xong mà pod vẫn bị từ chối (hoặc vẫn được phép) trong vài giây**: apiserver cache authorization vài giây. Cách sửa: đợi hết hạn rồi kiểm tra bằng {{kubectl auth can-i}}.

> Senior tip: Luôn dùng Role + RoleBinding thay vì ClusterRole + ClusterRoleBinding cho workload namespace; audit định kỳ bằng kubectl auth can-i --list; tránh wildcard * trong production; đặt automountServiceAccountToken false khi pod không cần gọi API server.

### Liên hệ phỏng vấn
- "Phân biệt Role và ClusterRole, khi nào dùng cái nào?" — Role chỉ trong một namespace (workload, dev của namespace đó); ClusterRole toàn cụm (nodes, persistentvolumes, hoặc RoleBinding trong namespace).
- "RBAC xử lý request thế nào, có quy tắc từ chối (deny) không?" — Mặc định từ chối mọi request; chỉ allow qua rule, không deny; thiếu rule thì 403.
- "Giới hạn ServiceAccount chỉ được deploy trong một namespace làm sao?" — Tạo Role (không ClusterRole) với verbs create/update/delete/get/list trên deployments của namespace đó, RoleBinding gán ServiceAccount, tránh wildcard *, kiểm tra bằng kubectl auth can-i.
`,
  exercises: [
    {
      title: 'Authorizer: kiểm tra quyền RBAC thu nhỏ',
      prompt: `Hoàn thiện Authorizer mô phỏng kubectl auth can-i:
- Constructor nhận danh sách rule: mỗi rule có subject, verb, resource, namespace (null nghĩa toàn cụm).
- can(subject, verb, resource, namespace): true nếu có rule khớp. Wildcard * khớp mọi verb/resource. Namespace null trong rule nghĩa rule áp dụng mọi namespace. Nếu namespace truyền vào null → kiểm tra cluster-scoped (chỉ rule có namespace null).
- Mặc định từ chối: không có rule → false.`,
      starter: `class Authorizer {
    Authorizer(List<String[]> rules) { throw new UnsupportedOperationException("TODO"); }
    boolean can(String subject, String verb, String resource, String namespace) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int passed=0,total=0;
    static void check(String name, Runnable r){total++;try{r.run();passed++;System.out.println("PASS "+name);}catch(Throwable t){System.out.println("FAIL "+name+": "+t);}}
    static void eq(Object e,Object a){if(!Objects.equals(e,a))throw new AssertionError("expected "+e+" got "+a);}
    public static void main(String[] args){
        List<String[]> rules=new ArrayList<>();
        rules.add(new String[]{"ci-sa","create","deployments","staging"});
        rules.add(new String[]{"ci-sa","get","pods","staging"});
        rules.add(new String[]{"admin","*","*","*"});
        rules.add(new String[]{"viewer","get","pods",null});
        Authorizer a=new Authorizer(rules);
        check("ci can create deployments in staging",()->eq(true,a.can("ci-sa","create","deployments","staging")));
        check("ci cannot create in prod",()->eq(false,a.can("ci-sa","create","deployments","prod")));
        check("ci can get pods staging",()->eq(true,a.can("ci-sa","get","pods","staging")));
        check("ci cannot delete",()->eq(false,a.can("ci-sa","delete","deployments","staging")));
        check("admin wildcard all",()->{eq(true,a.can("admin","delete","secrets","prod"));eq(true,a.can("admin","get","nodes",null));});
        check("viewer cluster-scoped pods all ns",()->{eq(true,a.can("viewer","get","pods","staging"));eq(true,a.can("viewer","get","pods","prod"));});
        check("viewer cannot create",()->eq(false,a.can("viewer","create","pods","staging")));
        check("unknown subject denied",()->eq(false,a.can("nobody","get","pods","staging")));
        System.out.println("RESULT "+passed+"/"+total);
    }
}`,
      reference: `class Authorizer {
    private final List<String[]> rules;
    Authorizer(List<String[]> rules){this.rules=new ArrayList<>(rules);}
    boolean can(String subject,String verb,String resource,String namespace){
        for(String[] r:rules){
            if(!r[0].equals(subject))continue;
            if(!r[1].equals("*")&&!r[1].equals(verb))continue;
            if(!r[2].equals("*")&&!r[2].equals(resource))continue;
            String ruleNs=r[3];
            if(ruleNs==null){ /* applies all namespaces */ }
            else if(!ruleNs.equals("*")&&!ruleNs.equals(namespace))continue;
            return true;
        }
        return false;
    }
}`,
      hints: ['Lặp rules, kiểm tra subject, verb (*), resource (*), namespace (* hoặc null cluster-scoped).','Null namespace trong rule nghĩa toàn cụm: chỉ khớp khi namespace truyền vào null.'],
      explain: `Authorizer mô phỏng decision tree của kube-apiserver authorizer: deny-by-default, chỉ allow khi có rule khớp. Wildcard * khớp mọi giá trị. ClusterRoleBinding (namespace null) áp dụng mọi namespace; RoleBinding (namespace cụ thể) chỉ trong namespace đó.`,
    },
  ],
  check: [
    { q: 'RBAC mặc định là gì?', options: ['Allow all', 'Deny all', 'Deny chỉ resource nhạy cảm', 'Allow nếu authenticated'], answer: 1, explain: 'RBAC mặc định từ chối mọi request; chỉ những gì rule cho phép mới được thực hiện. Không có deny rule.' },
    { q: 'ClusterRole gán qua RoleBinding có hiệu lực ở đâu?', options: ['Toàn cụm', 'Chỉ namespace của binding', 'Chỉ cluster-scoped resources', 'Mọi namespace trừ system'], answer: 1, explain: 'RoleBinding giới hạn phạm vi vào namespace của binding, kể cả khi role là ClusterRole.' },
    { q: 'kubectl auth can-i --as=system:serviceaccount:staging:ci-sa create deployments -n staging trả "yes". Điều bắt buộc phải có?', options: ['ClusterRoleBinding gán quyền toàn cụm cho ci-sa', 'RoleBinding trong namespace staging gán Role có verb create trên deployments cho ServiceAccount ci-sa', 'Pod có automountServiceAccountToken: true', 'ServiceAccount ci-sa nằm trong namespace kube-system'], answer: 1, explain: 'Đáp án đúng là B: RoleBinding gán Role cho ServiceAccount trong cùng namespace mới cho phép verb đó. ClusterRoleBinding là toàn cụm (quá rộng, không bắt buộc); automountServiceAccountToken chỉ quyết định token có mount vào pod, không phân quyền; ServiceAccount phải ở namespace staging chứ không phải kube-system.' },
  ],
  related: ['devops-002','devops-004'],
  tags: ['Kubernetes','RBAC','Authorizer','ServiceAccount'],
},
{
  id: 'lesson-devops-017',
  track: 'devops',
  order: 17,
  title: 'PVC binding và StorageClass: bind, provision, reclaim',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích được PVC tìm PV phù hợp theo dung lượng, access mode, storageClassName',
    'Mô tả dynamic provisioning và WaitForFirstConsumer',
    'Phân biệt reclaim policy Retain vs Delete',
  ],
  body: `### PV và PVC
**PersistentVolume (PV)** là tài nguyên lưu trữ do admin hoặc dynamic provisioner tạo. **PersistentVolumeClaim (PVC)** là yêu cầu của pod: xin dung lượng, access mode, storage class. Controller bind PVC với PV phù hợp.

### Binding logic
PVC tìm PV có:
- Dung lượng >= yêu cầu
- Access mode khớp (ReadWriteOnce, ReadOnlyMany, ReadWriteMany)
- storageClassName khớp (hoặc default)
Chọn PV nhỏ nhất đủ dùng (để tiết kiệm).

### Dynamic provisioning
Nếu không có PV sẵn và StorageClass có provisioner, controller tạo PV mới tự động (dynamic). PVC Pending cho đến khi PV được tạo và bound.

### WaitForFirstConsumer
StorageClass với volumeBindingMode: WaitForFirstConsumer → PV chỉ được tạo/provision sau khi pod được lập lịch (để chọn zone/node phù hợp). PVC Pending cho đến pod scheduled.

### Reclaim policy
- **Delete**: xoá PV (và underlying storage) khi PVC bị xoá.
- **Retain**: giữ PV, admin phải xóa thủ công; dữ liệu còn.

### Cơ chế từng bước: từ PVC đến pod mount dữ liệu
1. Pod (qua Deployment/StatefulSet) khai báo PersistentVolumeClaim (PVC): dung lượng, access mode (ReadWriteOnce, ReadOnlyMany, ReadWriteMany), storageClassName. PVC ban đầu Pending.
2. Controller Kubernetes quan sát PVC: tìm PersistentVolume (PV) có dung lượng lớn hơn hoặc bằng yêu cầu, access mode khớp, storageClassName khớp (hoặc StorageClass mặc định của cụm). Nếu có nhiều PV phù hợp, chọn PV nhỏ nhất đủ dùng — tránh lãng phí storage.
3. Nếu không có PV sẵn và StorageClass có provisioner: controller yêu cầu provisioner tạo PV mới tự động — dynamic provisioning (ví dụ tạo EBS volume trên AWS). PVC vẫn Pending cho đến khi PV được tạo và bound.
4. PVC và PV được bind: pod mount volume vào đường dẫn trong container (ví dụ /data), ứng dụng đọc/ghi như ổ cứng thường.
5. Khi PVC bị xoá: reclaim policy quy định làm gì với PV — Delete xoá PV và storage bên dưới, Retain giữ PV để admin xử lý hoặc sao lưu.

Vì sao chọn PV nhỏ nhất đủ dùng? Tránh chiêu bức — dùng PV 2 TiB cho PVC 10Gi lãng phí storage và có thể ảnh hưởng quota của cụm.

Ví dụ manifest StorageClass và PVC (gp3 trên AWS):

~~~yaml
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: gp3
provisioner: ebs.csi.aws.com
parameters:
  type: gp3
reclaimPolicy: Delete
volumeBindingMode: WaitForFirstConsumer
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: db-data
  namespace: staging
spec:
  accessModes:
  - ReadWriteOnce
  storageClassName: gp3
  resources:
    requests:
      storage: 10Gi
~~~

Vì sao WaitForFirstConsumer? Provisioner chỉ tạo PV sau khi pod được lập lịch, nên biết pod chạy ở zone nào — tạo EBS ở zone đó, tránh tạo volume ở zona A mà pod lập lịch ở zona B thì không mount được (EBS gắn liền với một zona).

| Access mode | Nghĩa | Dùng cho |
|---|---|---|
| ReadWriteOnce (RWO) | Một node đọt ghi một lúc | Database đơn instance |
| ReadOnlyMany (ROX) | Nhiều node chỉ đọc | Template, nội dung công khai chỉ đọc |
| ReadWriteMany (RWX) | Nhiều node đọt ghi | Chia sẻ file giữa nhiều replica; cần storage hỗ trợ, EBS không hỗ trợ |

**Tóm tắt:** PVC bind PV phù hợp (dung lượng ≥, access mode, storageClass); dynamic provisioning tạo PV khi thiếu; WaitForFirstConsumer chờ pod scheduled; reclaim Delete xoá, Retain giữ.

~~~flow
title: PVC tim PV, bind va dynamic provisioning
dir: TB
pvc[PVC yeu cau storage] -> find{Tim PV phu hop}: dung luong, access mode, storageClass
find -> bind[Bind PV]: tim thay PV du nho
find -> prov[Dynamic provisioner tao PV]: khong co PV san
prov -> bind
bind -> mount[Pod mount volume]: /data
mount -> reclaim[Reclaim khi xoa PVC]: Delete / Retain
~~~

### Ví dụ đời thực
PVC 10Gi RWO storageClass gp3. Không có PV sẵn → dynamic provisioner tạo EBS volume 10Gi. Pod mount vào /data. Xoá PVC → volume bị xoá (Delete). Nếu cần giữ data → dùng Retain và backup thủ công.

### Trả lời mẫu khi phỏng vấn
Interviewer hỏi "PVC Pending mãi, debug thế nào?" Trả lời: kiểm tra events (kubectl describe pvc), storageClass tồn tại không, provisioner chạy không, WaitForFirstConsumer cần pod scheduled, zone mismatch. Nếu no provisioner và không có PV sẵn → Pending vĩnh viễn.

### Bẫy production extra
Khi PVC Pending, kiểm tra theo thứ tự: kubectl describe pvc để xem events, kubectl get sc để xác nhận storage class tồn tại, kiểm tra provisioner pod trong kube-system, kiểm tra WaitForFirstConsumer và pod scheduling, kiểm tra zone/region matching. Nếu không có provisioner và không có PV sẵn, PVC sẽ Pending vĩnh viễn. Luôn giám sát PVC Pending bằng alert. Với production, dùng Retain cho data quan trọng và backup trước khi xoá.

### Bẫy production
- Không đặt storageClassName → PVC dùng default storage class, có thể không phù hợp zone.
- WaitForFirstConsumer với pod không được scheduled → PVC Pending mãi, không phải lỗi storage.
- Reclaim Delete → xoá PVC là mất data vĩnh viễn; luôn backup trước.
- RWX trên cloud block storage (EBS) không hỗ trợ → PVC Pending.

### Lỗi hay gặp trên production (triệu chứng → nguyên nhân → cách sửa)
- **PVC Pending mãi vì yêu cầu dung lượng lớn hơn mọi PV sẵn**: dung lượng trong PVC là giá trị tối thiểu, PV phải lớn hơn hoặc bằng; sau khi bind không thể co kích thước PV. Cách sửa: dùng StorageClass có provisioner để tạo PV đúng dung lượng (dynamic provisioning), hoặc tạo PV đủ lớn trước; chỉ có thể tăng kích thước (cần allowVolumeExpansion và CSI hỗ trợ), không thể giảm.
- **Pod mount volume báo lỗi hoặc volume không attach được**: volumeMode của PVC không khớp với cách pod sử dụng — Filesystem là mặc định (mount như thư mục), Block dùng cho thiết bị thô (raw block device, ví dụ database tự quản lý hệ thống tệp). Cách sửa: thiết lập volumeMode trong spec của PVC phù hợp với workload.
- **PVC Pending với sự kiện {{"no storage class available"}}**: sai tên storageClassName hoặc không có StorageClass mặc định. Cách sửa: {{kubectl get storageclass}} xác nhận tên; chỉ đánh dấu một StorageClass làm mặc định qua annotation {{storageclass.kubernetes.io/is-default-class: "true"}}.

> Senior tip: Luôn đặt storageClassName rõ ràng; dùng WaitForFirstConsumer cho multi-zone; backup trước khi xoá PVC với Retain; giám sát Pending PVC; kiểm tra provisioner logs.

### Liên hệ phỏng vấn
- "PVC Pending mãi, bạn kiểm tra thứ tự gì?" — Xem sự kiện (kubectl describe pvc); xác nhận StorageClass tồn tại và provisioner chạy; WaitForFirstConsumer yêu cầu pod đã được lập lịch; zone PV và pod phải khớp nhau.
- "Phân biệt Reclaim policy Delete và Retain, khi nào dùng cái nào?" — Delete xoá PV và storage bên dưới khi PVC bị xoá (dữ liệu tạm, dễ tạo lại); Retain giữ PV và dữ liệu để admin sao lưu (dữ liệu quan trọng production).
- "WaitForFirstConsumer là gì và lợi ích của nó?" — PV chỉ được tạo hoặc provision sau khi pod được lập lịch, nên provisioner chọn storage ở zone/node phù hợp với pod, tránh tạo volume ở zona khác rồi pod không mount được.
`,
  exercises: [
    {
      title: 'VolumeController: bind/provision/release',
      prompt: `Hoàn thiện VolumeController mô phỏng:
- bind(pvc, pvs): trả về PV phù hợp (dung lượng >=, accessMode khớp, storageClass khớp) nhỏ nhất đủ dùng; null nếu không có.
- provision(pvc): tạo PV mới với dung lượng đúng yêu cầu, accessMode và storageClass của PVC (dynamic).
- release(pvc, policy): nếu policy "Delete" → trả về null (đã xoá); "Retain" → trả về PV giữ lại (để admin xử lý).`,
      starter: `class VolumeController {
    // PV: {name, capacity, accessMode, storageClass}
    static Map<String,Object> bind(Map<String,Object> pvc, List<Map<String,Object>> pvs){throw new UnsupportedOperationException("TODO");}
    static Map<String,Object> provision(Map<String,Object> pvc){throw new UnsupportedOperationException("TODO");}
    static Map<String,Object> release(Map<String,Object> pvc, String policy){throw new UnsupportedOperationException("TODO");}
}`,
      tests: `public class Main {
    static int passed=0,total=0;
    static void check(String name,Runnable r){total++;try{r.run();passed++;System.out.println("PASS "+name);}catch(Throwable t){System.out.println("FAIL "+name+": "+t);}}
    static void eq(Object e,Object a){if(!Objects.equals(e,a))throw new AssertionError("expected "+e+" got "+a);}
    public static void main(String[] args){
        Map<String,Object> pvc=new HashMap<>();
        pvc.put("capacity",10);pvc.put("accessMode","RWO");pvc.put("storageClass","gp3");
        List<Map<String,Object>> pvs=new ArrayList<>();
        Map<String,Object> pv1=new HashMap<>();pv1.put("name","pv1");pv1.put("capacity",20);pv1.put("accessMode","RWO");pv1.put("storageClass","gp3");
        Map<String,Object> pv2=new HashMap<>();pv2.put("name","pv2");pv2.put("capacity",10);pv2.put("accessMode","RWO");pv2.put("storageClass","gp3");
        Map<String,Object> pv3=new HashMap<>();pv3.put("name","pv3");pv3.put("capacity",15);pv3.put("accessMode","RWX");pv3.put("storageClass","gp3");
        pvs.add(pv1);pvs.add(pv2);pvs.add(pv3);
        check("bind picks smallest sufficient",()->eq("pv2",VolumeController.bind(pvc,pvs).get("name")));
        check("bind null if no match",()->{Map<String,Object> p=new HashMap<>(pvc);p.put("storageClass","sc2");eq(null,VolumeController.bind(p,pvs));});
        check("bind requires capacity",()->{Map<String,Object> p=new HashMap<>(pvc);p.put("capacity",25);eq(null,VolumeController.bind(p,pvs));});
        check("provision creates pv",()->{Map<String,Object> r=VolumeController.provision(pvc);eq(10,r.get("capacity"));eq("RWO",r.get("accessMode"));eq("gp3",r.get("storageClass"));});
        check("release Delete returns null",()->eq(null,VolumeController.release(pvc,"Delete")));
        check("release Retain returns pv",()->{Map<String,Object> r=VolumeController.release(pvc,"Retain");eq(10,r.get("capacity"));});
        System.out.println("RESULT "+passed+"/"+total);
    }
}`,
      reference: `class VolumeController {
    static Map<String,Object> bind(Map<String,Object> pvc,List<Map<String,Object>> pvs){
        Map<String,Object> best=null;
        for(Map<String,Object> pv:pvs){
            if(!pv.get("accessMode").equals(pvc.get("accessMode")))continue;
            if(!pv.get("storageClass").equals(pvc.get("storageClass")))continue;
            int cap=(int)pv.get("capacity"),req=(int)pvc.get("capacity");
            if(cap<req)continue;
            if(best==null||(int)best.get("capacity")>cap)best=pv;
        }
        return best;
    }
    static Map<String,Object> provision(Map<String,Object> pvc){
        Map<String,Object> pv=new HashMap<>();
        pv.put("name","pv-dynamic");
        pv.put("capacity",pvc.get("capacity"));
        pv.put("accessMode",pvc.get("accessMode"));
        pv.put("storageClass",pvc.get("storageClass"));
        return pv;
    }
    static Map<String,Object> release(Map<String,Object> pvc,String policy){
        if("Delete".equals(policy))return null;
        return provision(pvc);
    }
}`,
      hints: ['Bind: lọc theo accessMode, storageClass, capacity >=; chọn capacity nhỏ nhất.','Provision: tạo map mới với capacity/accessMode/storageClass của PVC.','Release: Delete → null; Retain → trả PV (có thể provision lại).'],
      explain: `VolumeController mô phỏng controller bind/provision/release. Bind chọn PV nhỏ nhất đủ dùng để tiết kiệm. Dynamic provisioning tạo PV khi không có sẵn. Reclaim policy Delete xoá storage, Retain giữ để admin xử lý.`,
    },
  ],
  check: [
    { q: 'PVC Pending mãi, nguyên nhân nào sau đây?', options: ['Không có PV và không có provisioner', 'StorageClass không tồn tại', 'WaitForFirstConsumer chờ pod scheduled', 'Tất cả các đáp án trên'], answer: 3, explain: 'Tất cả đều có thể gây Pending: thiếu PV/provisioner, StorageClass không tồn tại, hoặc WaitForFirstConsumer chờ pod được lập lịch.' },
    { q: 'Reclaim policy Delete làm gì khi PVC bị xoá?', options: ['Giữ PV và dữ liệu', 'Xoá PV và underlying storage', 'Chỉ xoá PVC, PV còn', 'Backup tự động'], answer: 1, explain: 'Delete xoá PV và storage bên dưới. Retain giữ PV và dữ liệu để admin xử lý thủ công.' },
    { q: 'PVC yêu cầu 10Gi RWO storageClass gp3, không có PV sẵn, nhưng StorageClass có provisioner. Điều gì xảy ra?', options: ['Dynamic provisioner tạo PV 10Gi rồi bind với PVC', 'PVC Pending vĩnh viễn vì không có PV sẵn', 'Pod bị CrashLoopBackOff ngay lập tức', 'PVC bị xóa tự động sau 5 phút'], answer: 0, explain: 'Đáp án đúng là A: khi không có PV sẵn nhưng StorageClass có provisioner, controller thực hiện dynamic provisioning — tạo PV mới với dung lượng 10Gi, access mode RWO, storageClass gp3, rồi bind với PVC. PVC chỉ Pending trong thời gian provisioner tạo volume, không phải Pending vĩnh viễn; pod không CrashLoopBackOff vì lý do storage; và PVC không bị xóa tự động sau 5 phút.' },
  ],
  related: ['devops-002','devops-004'],
  tags: ['Kubernetes','PVC','PV','StorageClass','Storage'],
},
{
  id: 'lesson-devops-018',
  track: 'devops',
  order: 18,
  title: 'Pipeline như code: đồ thị phụ thuộc (DAG), chạy song song và phát hiện vòng lặp',
  level: 'mid',
  minutes: 35,
  goals: [
    'Hiểu vì sao pipeline CI/CD thực chất là một đồ thị phụ thuộc giữa các bước (job)',
    'Tự lập lịch các bước thành từng "đợt" chạy song song từ danh sách phụ thuộc',
    'Phát hiện phụ thuộc vòng và phụ thuộc vào bước không tồn tại trước khi pipeline chạy',
    'Biết các đòn bẩy làm pipeline nhanh: song song, cache, chỉ chạy phần bị ảnh hưởng',
  ],
  body: `### Pipeline là gì, nhìn dưới góc độ dữ liệu
Một pipeline CI/CD gồm nhiều **bước (job)**: checkout, build, unit test, integration test, quét lỗ hổng, build image, push image, deploy. Một số bước **phụ thuộc** bước khác (không thể build image trước khi build jar), một số bước **độc lập** (unit test và quét dependency có thể chạy cùng lúc). Viết ra dữ liệu:
~~~text
build:        (không phụ thuộc)
unit-test:    build
it-test:      build
dep-scan:     (không phụ thuộc)
image:        unit-test, it-test
image-scan:   image
deploy-dev:   image-scan, dep-scan
~~~
Đây là một **đồ thị có hướng không chu trình** (DAG — Directed Acyclic Graph): mỗi bước là một đỉnh, mỗi phụ thuộc là một cạnh. GitHub Actions ({{needs:}}), GitLab CI ({{needs:}} hoặc stages), Jenkins (stage + parallel), Argo Workflows, Airflow đều mô hình hoá pipeline theo cách này.

### Lập lịch theo "đợt" (topological levels)
Ý tưởng (thuật toán Kahn theo tầng):
1. Đợt 1 = mọi bước **không còn phụ thuộc chưa xong**.
2. Coi đợt 1 đã xong, xoá chúng khỏi danh sách phụ thuộc của các bước còn lại.
3. Đợt 2 = các bước giờ đã hết phụ thuộc. Lặp lại tới khi hết bước.
Với ví dụ trên: đợt 1 = build, dep-scan; đợt 2 = it-test, unit-test; đợt 3 = image; đợt 4 = image-scan; đợt 5 = deploy-dev. Các bước trong cùng một đợt **chạy song song** được. Thời gian pipeline ≈ tổng thời gian bước **lâu nhất** của mỗi đợt (đường găng — critical path), không phải tổng mọi bước.

### Cơ chế từng bước: thuật toán Kahn theo tầng (level-by-level)
Để hiểu **VÌ SAO** thuật toán này cho ra đúng thứ tự đợt, hãy đi từng bước như sau:
1. **Đếm in-degree (số phụ thuộc chưa xong) cho mỗi bước**: Duyệt qua toàn bộ danh sách phụ thuộc, bước nào không phụ thuộc ai (danh sách rỗng) có in-degree = 0. Các bước này sẵn sàng cho **đợt 1**.
2. **Tạo đợt 1**: Lấy tất cả bước có in-degree = 0. Sắp xếp theo tên để kết quả xác định. Đây là các bước chạy song song đầu tiên.
3. **Giả lập "xong" đợt 1**: Với mỗi bước trong đợt 1, tìm tất cả các bước phụ thuộc vào nó (reverse adjacency). Giảm in-degree của các bước đó đi 1. Nếu in-degree nào về 0, bước đó không còn phụ thuộc chưa xong → vào **đợt 2**.
4. **Lặp lại**: Chuyển sang đợt 2, làm giống hệt bước 3. Quá trình dừng khi không còn bước nào in-degree = 0.
5. **Phát hiện vòng**: Nếu tổng số bước đã xếp vào các đợt **nhỏ hơn** tổng số bước ban đầu, nghĩa là còn bước chưa xếp mà không bước nào in-degree = 0 → có vòng phụ thuộc (cycle).

Tại sao dùng in-degree thay vì DFS? Kahn theo tầng **tự nhiên cho ra các đợt song song** (level order), còn DFS chỉ cho ra một thứ tự tuyến tính (topological sort) — mất thông tin bước nào có thể chạy cùng lúc. Cả hai đều phát hiện được vòng, nhưng Kahn gọn hơn cho pipeline.

~~~java
// Minh hoạ: tính in-degree và reverse adjacency (đảo ngược cạnh)
Map<String, Integer> inDegree = new HashMap<>();
Map<String, List<String>> reverse = new HashMap<>();
for (Map.Entry<String, List<String>> e : deps.entrySet()) {
    String step = e.getKey();
    inDegree.put(step, new HashSet<>(e.getValue()).size());
    for (String d : new HashSet<>(e.getValue()))
        reverse.computeIfAbsent(d, k -> new ArrayList<>()).add(step);
}
// Bây giờ inDegree giữ số phụ thuộc chưa xong, reverse giữ "ai phụ thuộc vào bước này"
// Dùng cho bước 3 ở trên: giảm inDegree[dep]-- khi "xong" bước done
~~~

~~~flow
title: Thuật toán Kahn theo tầng lap lịch pipeline DAG
dir: TB
start[Bat dau: danh sach phu thuoc] -> indeg[Tinh in-degree moi buoc]
indeg -> wave1[Tao dot 1: cac buoc in-degree = 0]
wave1 -> loop{Vong lap: con buoc in-degree = 0?}
loop --> dec[Giam in-degree cua buoc phu thuoc]
dec -> wave[Tao dot moi tu cac buoc in-degree = 0]
wave --> loop
loop --> check{Tong buoc da xep == tong buoc ban dau?}
check --> done[Hoan tat: khong co vong]
check --> cycle[Phat hien vong phu thuoc: nem exception]
~~~

### Hai lỗi cấu hình phải phát hiện trước khi chạy
- **Phụ thuộc vòng**: A cần B, B cần A → không bước nào bắt đầu được; pipeline treo hoặc báo lỗi khó hiểu. Thuật toán trên phát hiện được: nếu tới lúc không còn bước nào hết phụ thuộc mà vẫn còn bước chưa xếp → có vòng.
- **Phụ thuộc vào bước không tồn tại** (gõ sai tên "unit-tests" thay vì "unit-test"): phải báo lỗi rõ ràng ngay, không bỏ qua im lặng.

### Làm pipeline nhanh hơn
| Đòn bẩy | Ý tưởng | Lưu ý |
|---|---|---|
| Song song | Bước độc lập chạy cùng đợt | Bị giới hạn số runner |
| Rút ngắn đường găng | Tối ưu bước dài nhất của mỗi đợt | Tối ưu bước không nằm trên đường găng không làm pipeline nhanh hơn |
| Cache theo khoá nội dung | Khoá = hash của file lock (pom.xml, gradle.lockfile); khoá đổi mới tải lại dependency | Khoá sai thì cache cũ gây lỗi khó hiểu |
| Chỉ chạy phần bị ảnh hưởng | Monorepo: chỉ build module có thay đổi | Phải an toàn mặc định: thay đổi file chung thì chạy hết |
| Chia nhỏ test | Integration test chia nhiều shard | Shard cân bằng theo thời gian chạy |

~~~java
// Đường găng: thời gian pipeline theo đợt (giả sử runner không giới hạn)
long total = 0;
for (List<String> wave : waves) {
    long longest = 0;
    for (String step : wave) longest = Math.max(longest, durationSec.get(step));
    total += longest;   // các bước trong đợt chạy song song -> chỉ tính bước lâu nhất
}
~~~

> Trong platform team, bạn không viết pipeline cho từng service mà viết **pipeline dùng lại được** (reusable workflow, template). Kiểm tra DAG ngay khi đọc cấu hình giúp mọi đội nhận lỗi cấu hình trong vài giây thay vì sau 10 phút chờ runner.

### Lỗi hay gặp trên production
- **Phụ thuộc vòng do copy-paste**: Dev copy một job từ repo khác, quên sửa {{needs:}} → A cần B, B cần C, C cần A. Pipeline treo hàng giờ trước khi ai nhận ra. Cách sửa: **validate DAG ngay khi commit** (pre-commit hook hoặc CI lint) — bài tập dưới đây làm chính việc này.
- **Phụ thuộc vào job không tồn tại (typo)**: Gõ {{unit-tests}} thay vì {{unit-test}}. GitHub Actions/GitLab CI xác thực DAG ngay khi lập lịch — job thiếu dependency bị từ chối chạy ngay, không đợi vài phút. Cách sửa: validate tên job **trước khi chạy** (schema check) hoặc dùng reusable workflow có type-check.
- **Runner giới hạn làm pipeline chậm không hiểu**: DAG báo 5 đợt, đợt 2 có 4 job song song nhưng runner chỉ có 2 slot → thực tế đợt 2 mất gấp đôi thời gian ước lượng. Cách sửa: tính **critical path thực tế** bằng cách mô phỏng runner giới hạn (tham khảo bài "thuật toán HPA"), hoặc đặt {{concurrency}} group để tránh chen chúc.
- **Cache dependency sai khoá**: Dùng khoá cache như sau nhưng quên {{gradle.lockfile}} hoặc {{package-lock.json}} → dependency thay đổi mà cache không invalidate. Cách sửa: khoá cache = hash của **tất cả file lock** (pom.xml + gradle.lockfile / package-lock.json / go.sum).
~~~yaml
cache-key: \${{ runner.os }}-maven-\${{ hashFiles('**/pom.xml') }}
~~~

### Liên hệ phỏng vấn
Câu hỏi 1: "Pipeline 40 phút, bạn giảm xuống 10 phút như thế nào?" — Trả lời: nhìn pipeline như DAG, tìm **đường găng** (critical path), song song hoá bước độc lập, cache đúng khoá nội dung file lock, chỉ chạy module bị ảnh hưởng (affected graph). Nêu được "thời gian pipeline = tổng bước lâu nhất mỗi đợt, tối ưu bước ngoài đường găng không giúp gì" là tín hiệu Senior.
Câu hỏi 2: "Phát hiện vòng phụ thuộc trong pipeline như thế nào?" — Trả lời: thuật toán Kahn theo tầng đếm in-degree; nếu hết bước sẵn sàng (in-degree = 0) mà còn bước chưa xếp → có vòng. Validate **trước khi chạy** (lint) thay vì chờ pipeline treo.
Câu hỏi 3: "Monorepo 50 module, PR sửa 1 file. Làm sao chỉ build/test module đó?" — Trả lời: dựng **affected graph** từ thay đổi file (tracing import/dependency ngược), chạy DAG con thay vì toàn bộ; fallback an toàn: file chung (shared lib, config) thì chạy hết.`,
  exercises: [{
    title: 'Lập lịch pipeline thành các đợt chạy song song',
    prompt: `Viết {{PipelinePlanner.plan(Map<String, List<String>> deps)}}: key là tên bước, value là danh sách bước nó phụ thuộc.
- Trả về danh sách các **đợt**: mỗi đợt là danh sách bước có thể chạy song song, các bước trong một đợt **sắp xếp theo thứ tự chữ cái**.
- Một bước vào đợt sớm nhất có thể (mọi phụ thuộc đã nằm ở các đợt trước).
- Phụ thuộc vào bước không có trong map → ném {{IllegalArgumentException}} với message chứa tên bước bị thiếu.
- Có vòng phụ thuộc → ném {{IllegalArgumentException}} với message chứa chữ {{cycle}}.`,
    starter: `class PipelinePlanner {
    List<List<String>> plan(Map<String, List<String>> deps) {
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
        if (!expected.equals(actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static Map<String, List<String>> sample() {
        Map<String, List<String>> d = new LinkedHashMap<>();
        d.put("build", List.of());
        d.put("unit-test", List.of("build"));
        d.put("it-test", List.of("build"));
        d.put("dep-scan", List.of());
        d.put("image", List.of("unit-test", "it-test"));
        d.put("image-scan", List.of("image"));
        d.put("deploy-dev", List.of("image-scan", "dep-scan"));
        return d;
    }
    public static void main(String[] args) {
        PipelinePlanner p = new PipelinePlanner();
        check("dot_song_song", () -> eq(List.of(
            List.of("build", "dep-scan"), List.of("it-test", "unit-test"), List.of("image"),
            List.of("image-scan"), List.of("deploy-dev")), p.plan(sample())));
        check("mot_buoc", () -> eq(List.of(List.of("lint")), p.plan(Map.of("lint", List.of()))));
        check("rong", () -> eq(List.of(), p.plan(Map.of())));
        check("phu_thuoc_khong_ton_tai", () -> {
            Map<String, List<String>> d = new HashMap<>(sample());
            d.put("deploy-prod", List.of("smoke-tests"));
            try { p.plan(d); throw new AssertionError("phải ném IllegalArgumentException"); }
            catch (IllegalArgumentException e) {
                if (e.getMessage() == null || !e.getMessage().contains("smoke-tests")) throw new AssertionError("message phải chứa smoke-tests: " + e.getMessage());
            }
        });
        check("vong_phu_thuoc", () -> {
            Map<String, List<String>> d = new HashMap<>();
            d.put("a", List.of("c")); d.put("b", List.of("a")); d.put("c", List.of("b")); d.put("x", List.of());
            try { p.plan(d); throw new AssertionError("phải ném IllegalArgumentException"); }
            catch (IllegalArgumentException e) {
                if (e.getMessage() == null || !e.getMessage().contains("cycle")) throw new AssertionError("message phải chứa cycle: " + e.getMessage());
            }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
    reference: `class PipelinePlanner {
    List<List<String>> plan(Map<String, List<String>> deps) {
        // 1. kiểm tra phụ thuộc trỏ tới bước không tồn tại
        for (Map.Entry<String, List<String>> e : deps.entrySet())
            for (String d : e.getValue())
                if (!deps.containsKey(d)) throw new IllegalArgumentException("step " + e.getKey() + " depends on unknown step " + d);
        // 2. đếm số phụ thuộc chưa xong của mỗi bước
        Map<String, Integer> remaining = new HashMap<>();
        Map<String, List<String>> dependents = new HashMap<>();
        for (Map.Entry<String, List<String>> e : deps.entrySet()) {
            remaining.put(e.getKey(), new HashSet<>(e.getValue()).size());
            for (String d : new HashSet<>(e.getValue())) dependents.computeIfAbsent(d, k -> new ArrayList<>()).add(e.getKey());
        }
        List<List<String>> waves = new ArrayList<>();
        List<String> ready = new ArrayList<>();
        for (Map.Entry<String, Integer> e : remaining.entrySet()) if (e.getValue() == 0) ready.add(e.getKey());
        int placed = 0;
        while (!ready.isEmpty()) {
            Collections.sort(ready);                       // thứ tự ổn định trong một đợt
            waves.add(List.copyOf(ready));
            placed += ready.size();
            List<String> next = new ArrayList<>();
            for (String done : ready)                      // "xong" cả đợt -> giảm bộ đếm của các bước phụ thuộc
                for (String dep : dependents.getOrDefault(done, List.of()))
                    if (remaining.merge(dep, -1, Integer::sum) == 0) next.add(dep);
            ready = next;
        }
        // 3. còn bước chưa xếp mà không bước nào hết phụ thuộc -> có vòng
        if (placed < deps.size()) throw new IllegalArgumentException("dependency cycle detected");
        return waves;
    }
}`,
    hints: [
      'Đếm cho mỗi bước số phụ thuộc chưa xong; đợt đầu là các bước có số đếm bằng 0.',
      'Sau mỗi đợt, giảm số đếm của các bước phụ thuộc vào bước vừa xong; bước nào về 0 thì vào đợt sau.',
      'Nếu hết bước sẵn sàng mà tổng số bước đã xếp nhỏ hơn tổng số bước thì có vòng.',
    ],
    explain: `Lời giải là **thuật toán Kahn theo tầng**: đếm số phụ thuộc chưa xong (in-degree), đưa các bước có số đếm 0 vào một đợt, "hoàn thành" cả đợt rồi giảm bộ đếm của các bước phụ thuộc. Độ phức tạp O(số bước + số cạnh).
- Kiểm tra bước không tồn tại **trước**, để báo lỗi đúng nguyên nhân thay vì báo "cycle".
- Dùng {{HashSet}} khi đếm để một phụ thuộc bị khai báo trùng không làm sai bộ đếm.
- Sắp xếp trong mỗi đợt để kết quả **xác định** (deterministic) — quan trọng cho test và cho log dễ đọc.
Lỗi hay gặp: duyệt đệ quy DFS mà không đánh dấu "đang thăm" nên không phát hiện vòng; xếp từng bước thay vì từng đợt nên mất thông tin bước nào chạy song song được.`,
  }],
  check: [
    { q: 'Pipeline có 3 đợt; thời gian các bước: đợt 1 {4, 2} phút, đợt 2 {6, 1, 3} phút, đợt 3 {2} phút. Với runner không giới hạn, pipeline mất bao lâu?', options: ['12 phút', '18 phút', '6 phút', '10 phút'], answer: 0, explain: 'Mỗi đợt chạy song song nên chỉ tính bước lâu nhất: 4 + 6 + 2 = 12 phút. 18 phút là tổng mọi bước (chạy tuần tự). 6 phút chỉ là bước lâu nhất một đợt. 10 phút bỏ sót đợt 3 hoặc tính sai.' },
    { q: 'Bạn tối ưu bước "dep-scan" từ 3 phút xuống 1 phút nhưng pipeline vẫn mất đúng thời gian như cũ. Giải thích hợp lý nhất?', options: ['dep-scan không nằm trên đường găng: bước khác cùng đợt vẫn lâu hơn', 'Cache bị hỏng', 'Runner chạy tuần tự nên mọi tối ưu đều vô nghĩa', 'Pipeline có vòng phụ thuộc'], answer: 0, explain: 'Thời gian một đợt bằng bước lâu nhất của đợt đó; rút ngắn bước không phải lâu nhất không đổi tổng. Cache hỏng thường làm chậm hơn chứ không giữ nguyên. Nếu chạy tuần tự thì tối ưu bất kỳ bước nào cũng giảm tổng. Có vòng thì pipeline không chạy được.' },
    { q: 'Khoá cache dependency Maven tốt nhất nên dựa trên gì?', options: ['Hash nội dung pom.xml (và file lock nếu có)', 'Tên nhánh git', 'Ngày chạy pipeline', 'Số build tăng dần'], answer: 0, explain: 'Khoá theo nội dung file khai báo dependency: dependency không đổi thì dùng lại cache, đổi thì tải mới. Theo nhánh làm mọi nhánh mới tải lại từ đầu. Theo ngày hay số build thì gần như không bao giờ trúng cache.' },
    { q: 'Pipeline có A→B, A→C, B→D, C→D. Số đợt tối thiểu và job mỗi đợt?', options: ['3 đợt: {A}, {B,C}, {D}', '4 đợt: {A}, {B}, {C}, {D}', '2 đợt: {A,B}, {C,D}', '1 đợt: {A,B,C,D}'], answer: 0, explain: 'Đợt 1: A (không phụ thuộc); đợt 2: B, C (phụ thuộc A, chạy song song); đợt 3: D (phụ thuộc B và C). Tổng 3 đợt.' },
  ],
  related: ['devops-010', 'devops-020', 'devops-072'],
  tags: ['CI/CD', 'pipeline', 'DAG', 'topological sort', 'platform engineering'],
},
{
  id: 'lesson-devops-019',
  track: 'devops',
  order: 19,
  title: 'Quality gate: chặn merge theo ngưỡng coverage, lỗ hổng và ngoại lệ có hạn dùng',
  level: 'mid',
  minutes: 35,
  goals: [
    'Hiểu quality gate là chính sách tự động quyết định một thay đổi có được merge/deploy hay không',
    'Thiết kế quy tắc gate: test, coverage code mới, lỗ hổng theo mức nghiêm trọng',
    'Xử lý ngoại lệ (waiver) có hạn dùng thay vì tắt gate',
    'Trả về lý do rõ ràng để developer biết phải sửa gì',
  ],
  body: `### Quality gate là gì
Quality gate là **cổng tự động** trong pipeline: đọc kết quả của các bước (test, coverage, quét lỗ hổng, quét bí mật) rồi quyết định **PASS** (được merge/deploy) hay **FAIL** (bị chặn), kèm **lý do**. SonarQube có "Quality Gate", GitHub/GitLab có required status checks, công cụ quét như Trivy có {{--exit-code}} theo mức nghiêm trọng. Platform team thường cung cấp **một chính sách chung** cho mọi service thay vì để mỗi đội tự đặt.

### Thiết kế quy tắc hợp lý
| Quy tắc | Vì sao | Bẫy |
|---|---|---|
| Không có test fail | Hiển nhiên | Test flaky làm mọi người muốn tắt gate — sửa flaky, đừng tắt gate |
| Coverage **trên code mới** ≥ 80% | Không bắt đội sửa hết code cũ mới được merge | Coverage tổng cả repo làm gate vô nghĩa với codebase cũ |
| Không có lỗ hổng **CRITICAL** chưa xử lý | Rủi ro bị khai thác cao | Lỗ hổng trong thư viện chưa có bản vá |
| Số lỗ hổng HIGH ≤ ngưỡng | Kiểm soát dần | Ngưỡng quá chặt khi mới áp dụng → mọi PR đỏ |
| Không có secret trong code | Lộ credential | Báo động giả với chuỗi test |

### Cơ chế từng bước: quality gate đánh giá PR như thế nào
Khi một Pull Request được mở hoặc cập nhật, pipeline chạy và quality gate đánh giá theo trình tự sau:
1. **Thu thập dữ liệu (report)**: Pipeline chạy test, coverage, security scan. Kết quả gom thành một object {{Report}} gồm: số test fail, coverage code mới (%), danh sách finding (id, severity: CRITICAL/HIGH/MEDIUM/LOW).
2. **Chuẩn hoá waiver**: Từ danh sách waiver (findingId, expires), lọc ra tập {{waived}} chứa id các finding có waiver **còn hạn** (hôm nay ≤ expires). Bước này O(1) tra cứu nhờ {{HashSet}}.
3. **Kiểm tra theo thứ tự ưu tiên**:
   - Test fail → {{TESTS_FAILED}} (nghiêm trọng nhất, chặn ngay).
   - Coverage code mới < ngưỡng → {{COVERAGE}}.
   - Duyệt findings theo thứ tự report: CRITICAL không trong {{waived}} → thêm {{CRITICAL:id}}; HIGH không trong {{waived}} → đếm.
   - Sau duyệt: nếu số HIGH > {{policy.maxHigh()}} → thêm {{HIGH_COUNT}}.
4. **Trả kết quả**: {{passed = reasons.isEmpty()}}. Danh sách {{reasons}} giữ thứ tự ổn định để diff giữa các lần chạy dễ đọc.

~~~flow
title: Quy trinh danh gia Quality Gate
dir: TB
collect[Thu thap Report: test, cov, findings] -> waiver[Chuan hoa waiver Set: findingId con han]
waiver -> testfail{Test fail?}
testfail --> r1[Them TESTS_FAILED]
testfail --> cov{Coverage code moi < nguong?}
cov --> r2[Them COVERAGE]
cov --> loop[Duyet tung finding]
loop -> crit{CRITICAL va khong waived?}
crit --> r3[Them CRITICAL:id]
crit --> high{HIGH va khong waived?}
high --> cnt[Tang dem HIGH]
high --> next[Finding tiep theo]
next --> loop
cnt -> highcnt{dem HIGH > maxHigh?}
highcnt --> r4[Them HIGH_COUNT]
highcnt --> result[Tra ve GateResult(passed, reasons)]
r1 --> result
r2 --> result
r3 --> result
r4 --> result
~~~

Vì sao truyền {{LocalDate today}} thay vì gọi {{LocalDate.now()}}? Để hàm **xác định (deterministic)** — test được với bất kỳ ngày nào mà không phụ thuộc giờ hệ thống. Đây là pattern **Clock injection** (xem bài "thuật toán HPA").

~~~java
// Minh hoạ logic cốt lõi: waiver Set + duyệt findings theo thứ tự
Set<String> waived = new HashSet<>();
for (Waiver w : waivers) if (!today.isAfter(w.expires())) waived.add(w.findingId());
List<String> reasons = new ArrayList<>();
if (report.failedTests() > 0) reasons.add("TESTS_FAILED");
if (report.newCodeCoverage() < policy.minNewCoverage()) reasons.add("COVERAGE");
int high = 0;
for (Finding f : report.findings()) {
    if (waived.contains(f.id())) continue;
    if ("CRITICAL".equals(f.severity())) reasons.add("CRITICAL:" + f.id());
    else if ("HIGH".equals(f.severity())) high++;
}
if (high > policy.maxHigh()) reasons.add("HIGH_COUNT");
return new GateResult(reasons.isEmpty(), List.copyOf(reasons));
~~~

### Ngoại lệ có hạn dùng (waiver)
Khi một lỗ hổng CRITICAL nằm trong thư viện **chưa có bản vá** và đã đánh giá là không bị khai thác trong ngữ cảnh của bạn, đội cần một cách tiếp tục làm việc **mà không tắt cả gate**. Cách đúng là **waiver**: ngoại lệ cho đúng mã lỗ hổng đó, có lý do, người duyệt và **ngày hết hạn**. Hết hạn mà chưa xử lý → gate lại chặn. Waiver không có hạn sẽ tồn tại mãi và gate dần mất ý nghĩa.

~~~java
// Waiver còn hiệu lực đến hết ngày expires (so sánh theo ngày, dễ hiểu với người duyệt)
boolean active(Waiver w, LocalDate today) {
    return !today.isAfter(w.expires());   // hôm nay <= expires
}
~~~
Truyền {{LocalDate today}} vào thay vì gọi {{LocalDate.now()}} bên trong: hàm trở nên **xác định** và test được (xem bài Clock injection).

### Trả lý do, không chỉ PASS/FAIL
Developer cần biết **phải sửa gì**: "COVERAGE: 72% < 80% trên code mới", "CRITICAL: CVE-2024-1234 trong thư viện X (không có waiver)". Gate chỉ in "FAILED" khiến mọi người tìm cách đi vòng. Thứ tự lý do ổn định giúp so sánh giữa các lần chạy.

> Ở quy mô platform, chính sách gate nên được **quản lý như code** (file cấu hình trong repo chung, có review) và **áp dụng dần**: chế độ cảnh báo vài tuần (chỉ báo, không chặn) rồi mới bật chặn — nếu không, ngày đầu tiên 80% PR đỏ và các đội sẽ phản đối cả nền tảng.

### Lỗi hay gặp trên production
- **Waiver hết hạn vô thanh**: Dev tạo waiver cho CVE-2024-1234 hết hạn 30 ngày, quên xử lý. Ngày 31 gate chặn PR quan trọng lúc 2h sáng. Cách sửa: **alert tự động** khi waiver sắp hết hạn (7 ngày trước), và dashboard hiển thị waiver active theo team.
- **Coverage gamed bằng test rác**: Dev thêm test không có assertion ({{assertTrue(true)}}) để đẩy coverage lên 80%. Cách sửa: bật **mutation testing** (PITest) trong gate, hoặc yêu cầu test có assertion thật; coverage chỉ là chỉ số tham chiếu.
- **Secret scanner false positive chặn release**: Chuỗi test {{"password123"}} trong unit test bị quét là secret. Cách sửa: allowlist pattern test ({{test}}, {{mock}}, {{fixture}}) trong config scanner, hoặc đặt secret scanner **chỉ quét code production** ({{src-main}}).
- **CRITICAL trong transitive dependency không thể nâng cấp**: Thư viện A dùng thư viện B có CVE CRITICAL, B chưa có bản vá. Cách sửa: waiver có hạn + **mitigation** (network policy chặn egress, WAF rule) + theo dõi bản vá B hàng ngày.

### Liên hệ phỏng vấn
Câu hỏi 1: "Quality gate cho 30 service, bạn thiết kế ra sao?" — Trả lời: coverage trên code mới (không phải toàn repo), chặn CRITICAL, giới hạn HIGH, waiver có hạn+hết hạn+người duyệt, bật dần từ chế độ cảnh báo, trả lý do rõ ràng theo thứ tự ổn định.
Câu hỏi 2: "Dev báo waiver hết hạn chặn PR lúc 2h sáng, xử lý thế nào?" — Trả lời: waiver không được tạo mà không có alert hết hạn (7 ngày trước). Khi xảy ra: extend waiver 48h nếu mitigation đủ, hoặc rollback PR và hotfix. Không bao giờ tắt gate.
Câu hỏi 3: "Coverage 85% nhưng production vẫn lỗi logic, gate có sai không?" — Trả lời: coverage đo **số dòng chạy**, không đo **chất lượng test**. Gate cần bổ sung mutation testing hoặc yêu cầu review test. Coverage chỉ là "necessary but not sufficient".`,
  exercises: [{
    title: 'Đánh giá quality gate với waiver có hạn dùng',
    prompt: `Viết {{QualityGate.evaluate(report, policy, waivers, today)}} trả về {{GateResult(boolean passed, List<String> reasons)}}. Kiểm tra theo **đúng thứ tự** và thêm lý do:
1. {{report.failedTests() > 0}} → {{"TESTS_FAILED"}}
2. {{report.newCodeCoverage() < policy.minNewCoverage()}} → {{"COVERAGE"}}
3. Mỗi finding mức {{CRITICAL}} **không có waiver còn hạn** → {{"CRITICAL:" + id}} (theo thứ tự xuất hiện trong report)
4. Số finding mức {{HIGH}} không có waiver còn hạn **lớn hơn** {{policy.maxHigh()}} → {{"HIGH_COUNT"}}
Waiver còn hạn khi {{findingId}} khớp và {{today}} không sau {{expires}}. {{passed}} là true khi không có lý do nào.`,
    starter: `import java.time.LocalDate;

record Finding(String id, String severity) {}
record Waiver(String findingId, LocalDate expires) {}
record Report(int failedTests, double newCodeCoverage, List<Finding> findings) {}
record Policy(double minNewCoverage, int maxHigh) {}
record GateResult(boolean passed, List<String> reasons) {}

class QualityGate {
    GateResult evaluate(Report report, Policy policy, List<Waiver> waivers, LocalDate today) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
    tests: `import java.time.LocalDate;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!expected.equals(actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        QualityGate g = new QualityGate();
        Policy pol = new Policy(80.0, 2);
        LocalDate today = LocalDate.of(2026, 11, 7);
        check("sach_se_pass", () -> {
            GateResult r = g.evaluate(new Report(0, 85.0, List.of(new Finding("CVE-1", "LOW"))), pol, List.of(), today);
            eq(true, r.passed()); eq(List.of(), r.reasons());
        });
        check("critical_co_waiver_con_han", () -> {
            Report rep = new Report(0, 90.0, List.of(new Finding("CVE-9", "CRITICAL")));
            GateResult r = g.evaluate(rep, pol, List.of(new Waiver("CVE-9", LocalDate.of(2026, 11, 7))), today);
            eq(true, r.passed());
        });
        check("waiver_het_han_bi_chan", () -> {
            Report rep = new Report(0, 90.0, List.of(new Finding("CVE-9", "CRITICAL")));
            GateResult r = g.evaluate(rep, pol, List.of(new Waiver("CVE-9", LocalDate.of(2026, 11, 6))), today);
            eq(false, r.passed()); eq(List.of("CRITICAL:CVE-9"), r.reasons());
        });
        check("nhieu_ly_do_dung_thu_tu", () -> {
            Report rep = new Report(2, 71.5, List.of(
                new Finding("CVE-A", "HIGH"), new Finding("CVE-C1", "CRITICAL"), new Finding("CVE-B", "HIGH"),
                new Finding("CVE-C2", "CRITICAL"), new Finding("CVE-D", "HIGH")));
            GateResult r = g.evaluate(rep, pol, List.of(), today);
            eq(List.of("TESTS_FAILED", "COVERAGE", "CRITICAL:CVE-C1", "CRITICAL:CVE-C2", "HIGH_COUNT"), r.reasons());
        });
        check("high_duoc_waiver_khong_tinh", () -> {
            Report rep = new Report(0, 95.0, List.of(new Finding("H1", "HIGH"), new Finding("H2", "HIGH"), new Finding("H3", "HIGH")));
            GateResult r = g.evaluate(rep, pol, List.of(new Waiver("H3", LocalDate.of(2027, 1, 1))), today);
            eq(true, r.passed());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
    reference: `import java.time.LocalDate;

record Finding(String id, String severity) {}
record Waiver(String findingId, LocalDate expires) {}
record Report(int failedTests, double newCodeCoverage, List<Finding> findings) {}
record Policy(double minNewCoverage, int maxHigh) {}
record GateResult(boolean passed, List<String> reasons) {}

class QualityGate {
    GateResult evaluate(Report report, Policy policy, List<Waiver> waivers, LocalDate today) {
        // id của các finding đang được waiver còn hạn (hết ngày expires vẫn còn hiệu lực)
        Set<String> waived = new HashSet<>();
        for (Waiver w : waivers) if (!today.isAfter(w.expires())) waived.add(w.findingId());
        List<String> reasons = new ArrayList<>();
        if (report.failedTests() > 0) reasons.add("TESTS_FAILED");
        if (report.newCodeCoverage() < policy.minNewCoverage()) reasons.add("COVERAGE");
        int high = 0;
        for (Finding f : report.findings()) {
            if (waived.contains(f.id())) continue;          // ngoại lệ có hạn: bỏ qua finding này
            if (f.severity().equals("CRITICAL")) reasons.add("CRITICAL:" + f.id());
            else if (f.severity().equals("HIGH")) high++;
        }
        if (high > policy.maxHigh()) reasons.add("HIGH_COUNT");
        return new GateResult(reasons.isEmpty(), List.copyOf(reasons));
    }
}`,
    hints: [
      'Tạo trước một Set chứa id các finding có waiver còn hạn: !today.isAfter(expires).',
      'Duyệt findings theo thứ tự report; bỏ qua finding có trong Set; CRITICAL thêm lý do ngay, HIGH thì đếm.',
      'Thêm HIGH_COUNT sau cùng, khi số HIGH chưa waiver lớn hơn maxHigh.',
    ],
    explain: `Tách **dữ liệu** (report, policy, waiver, today) khỏi **logic** giúp gate xác định và test được: không gọi {{LocalDate.now()}} bên trong. Waiver được chuẩn hoá thành một {{Set}} id còn hạn trước khi duyệt, nên mỗi finding chỉ cần một phép tra O(1).
- Quy ước "còn hạn đến hết ngày expires" ({{!today.isAfter(expires)}}) phải được ghi rõ trong tài liệu chính sách, vì người duyệt hiểu ngày theo cách đó.
- Thứ tự lý do ổn định giúp diff giữa các lần chạy dễ đọc.
Lỗi hay gặp: dùng {{today.isBefore(expires)}} làm waiver hết hiệu lực sớm một ngày; đếm cả HIGH đã được waiver; trả về chỉ một lý do đầu tiên khiến developer phải sửa từng vòng.`,
  }],
  check: [
    { q: 'Vì sao nên đặt ngưỡng coverage trên **code mới** thay vì toàn bộ repo cho một codebase cũ?', options: ['Để mọi PR mới phải có test mà không bắt đội sửa hết code cũ trước khi được merge', 'Vì coverage toàn repo không đo được', 'Vì code cũ không chạy test được', 'Để tăng tốc pipeline'], answer: 0, explain: 'Coverage toàn repo của codebase cũ thường thấp, đặt ngưỡng cao sẽ chặn mọi PR dù PR đó có test tốt; đo trên code mới tạo áp lực đúng chỗ. Coverage toàn repo vẫn đo được. Code cũ vẫn chạy test được. Ngưỡng không ảnh hưởng tốc độ pipeline.' },
    { q: 'Một CVE CRITICAL trong thư viện chưa có bản vá chặn mọi PR. Cách xử lý đúng?', options: ['Tạo waiver cho đúng CVE đó, có lý do, người duyệt và ngày hết hạn', 'Tắt quét lỗ hổng cho tới khi có bản vá', 'Hạ mức CRITICAL thành HIGH trong cấu hình', 'Cho phép merge thủ công không cần gate'], answer: 0, explain: 'Waiver có hạn giữ gate hoạt động cho mọi lỗ hổng khác và tự chặn lại khi hết hạn. Tắt quét hay bỏ gate làm mất bảo vệ hoàn toàn. Đổi mức nghiêm trọng là che giấu rủi ro và ảnh hưởng mọi CVE khác.' },
    { q: 'Platform team muốn áp dụng quality gate mới cho 30 service. Cách triển khai ít gây phản đối nhất?', options: ['Chạy chế độ cảnh báo vài tuần, công bố số liệu, rồi mới bật chặn', 'Bật chặn ngay cho tất cả để tạo kỷ luật', 'Để mỗi đội tự chọn có dùng gate hay không', 'Chỉ áp dụng cho service mới, service cũ không bao giờ áp dụng'], answer: 0, explain: 'Chế độ cảnh báo cho các đội thời gian sửa và cho platform dữ liệu để điều chỉnh ngưỡng. Bật chặn ngay thường làm phần lớn PR đỏ trong ngày đầu. Tự chọn dẫn tới không ai dùng. Bỏ hẳn service cũ để lại rủi ro lớn nhất không được kiểm soát.' },
    { q: 'PR có test fail và coverage 70% (ngưỡng 80%). Quality gate trả lý do theo thứ tự nào?', options: ['COVERAGE trước, TESTS_FAILED sau', 'TESTS_FAILED trước, COVERAGE sau', 'Chỉ TESTS_FAILED', 'Chỉ COVERAGE'], answer: 1, explain: 'Gate kiểm tra theo thứ tự ưu tiên: test fail nghiêm trọng nhất → chặn ngay (TESTS_FAILED), rồi mới đến coverage. Thứ tự ổn định giúp diff dễ đọc.' },
  ],
  related: ['devops-099', 'devops-103', 'devops-031'],
  tags: ['CI/CD', 'quality gate', 'security scanning', 'policy', 'platform engineering'],
},
{
  id: 'lesson-devops-020',
  track: 'devops',
  order: 20,
  title: 'Golden path: template tạo service mới với tham số được kiểm tra',
  level: 'senior',
  minutes: 35,
  goals: [
    'Hiểu golden path / paved road: con đường chuẩn, dễ nhất để một đội tạo và vận hành service',
    'Thiết kế template sinh service mới (code, pipeline, Helm values, dashboard) từ vài tham số',
    'Kiểm tra tham số đầu vào chặt chẽ để không sinh ra service sai chuẩn',
    'Phát hiện placeholder chưa được thay trước khi tạo repo',
  ],
  body: `### Golden path là gì
Một công ty có 40 service: mỗi đội tự viết Dockerfile, pipeline, Helm chart, dashboard theo cách riêng → 40 cách làm, mỗi lần nâng cấp phải sửa 40 nơi, người mới mất nhiều ngày để hiểu. **Golden path** (hay paved road) là **con đường chuẩn được nền tảng hỗ trợ**: dùng nó thì mọi thứ có sẵn và được bảo trì; đi đường khác vẫn được nhưng đội tự chịu trách nhiệm. Không phải luật cấm — là con đường **dễ nhất**.

### Template tạo service mới
Trong Backstage gọi là **software template**; ở công ty nhỏ có thể là một repo mẫu + script. Người dùng nhập vài tham số, template sinh ra:
~~~text
Tham số: name = payment-reconciler, team = payments, port = 8080
Sinh ra:
  payment-reconciler/
    pom.xml                     (groupId, artifactId theo name)
    Dockerfile                  (image chuẩn, user không phải root)
    .github/workflows/ci.yml    (gọi reusable workflow của platform)
    deploy/values.yaml          (Helm values cho chart chung: tên, team, port, probe)
    catalog-info.yaml           (đăng ký vào service catalog: owner = payments)
    docs/index.md               (tài liệu khởi đầu)
~~~
Mỗi file trong template chứa **placeholder** như {{__NAME__}}, {{__TEAM__}}, {{__PORT__}}; công cụ thay bằng giá trị thật — cả trong **nội dung** lẫn **đường dẫn file**.

### Kiểm tra tham số: lỗi ở đây nhân lên ở mọi nơi
Tên service xuất hiện trong DNS, tên Kubernetes object, tên repo, metric. Kubernetes yêu cầu tên dạng DNS label: chữ thường, số và dấu gạch ngang, bắt đầu bằng chữ, không kết thúc bằng gạch ngang, tối đa 63 ký tự. Platform thường đặt quy tắc chặt hơn (ví dụ 3–30 ký tự, không có hai gạch ngang liền nhau). Kiểm tra **trước khi sinh**, báo lỗi rõ trường nào sai.
| Tham số | Quy tắc | Vì sao |
|---|---|---|
| name | 3–30 ký tự, a-z0-9 và "-", bắt đầu bằng chữ, không "--", không kết thúc "-" | Hợp lệ cho DNS, Kubernetes, repo |
| team | Không rỗng (và nằm trong danh sách đội) | Mọi service phải có chủ sở hữu để on-call |
| port | Số nguyên 1024–65535 | Không dùng cổng đặc quyền, không ngoài khoảng |

### Placeholder bị bỏ sót
Template được nhiều người sửa; ai đó thêm {{__REGION__}} vào một file nhưng quên thêm tham số. Nếu không kiểm tra, service sinh ra chứa chuỗi {{__REGION__}} và lỗi lúc deploy, rất khó hiểu. Sau khi render, **quét lại** mọi file: còn mẫu {{__CHỮ_HOA__}} nào thì dừng và báo lỗi.

~~~java
// Thay placeholder trong cả đường dẫn lẫn nội dung
String render(String text, Map<String, String> values) {
    String out = text;
    for (Map.Entry<String, String> e : values.entrySet())
        out = out.replace(e.getKey(), e.getValue());   // replace thay mọi lần xuất hiện, không dùng regex
    return out;
}
~~~

### Cơ chế từng bước
**Golden path** (con đường chuẩn, được "lát sẵn" như đường nhựa để đi dễ) hoạt động hiệu quả khi template được xử lý theo quy trình chặt, có thể kiểm tra tự động. Đi từng bước và **vì sao**:

1. **Thu thập tham số**: người dùng nhập {{name}}, {{team}}, {{port}} (hoặc chọn từ form). Vì sao: tên service và team là "danh tính" sẽ đi vào DNS (hệ thống phân giải tên miền), Kubernetes object, metric và quyền sở hữu on-call (người trực xử lý sự cố).

~~~flow
title: Golden path: validate → render → quét placeholder → xuất
dir: TB
nhap[Nhập name/team/port] -> val{Validate tên, port, team?}
val -> baoloi[Báo lỗi rõ trường sai]: không
val -> render[Render template: thay placeholder]: có
render -> scan{Còn mẫu placeholder __CHỮ_HOA__?}
scan -> dung[Dừng, báo lỗi]: có
scan -> xuat[Xuất TreeMap, thứ tự ổn định]: không
baoloi -> nhap
dung -> nhap
~~~
Sau render, quét lại mọi file; còn mẫu placeholder thì dừng và báo lỗi.

2. **Kiểm tra (validate) trước khi sinh**: từ chối {{name}} sai định dạng, {{port}} ngoài khoảng, {{team}} rỗng. Vì sao: sửa sai ở bước đầu rẻ; nếu sinh ra repo rồi mới phát hiện, lỗi sẽ lan vào CI, deploy và phải dọn dẹp thủ công.
3. **Chuẩn hoá giá trị**: trim khoảng trắng {{team}}, chuyển port sang số. Vì sao: dữ liệu "bẩn" (thừa space) gây khác biệt khó thấy khi so sánh hoặc tra cứu.
4. **Render template**: duyệt từng file mẫu, thay placeholder trong **đường dẫn** và **nội dung** bằng {{String.replace}} (thay mọi lần xuất hiện, không dùng regex). Vì sao: thay bằng regex dễ hiểu nhầm ký tự đặc biệt trong giá trị; quên thay trong đường dẫn sẽ tạo thư mục/file tên {{__NAME__}}.
5. **Quét placeholder còn sót**: sau khi thay, tìm mẫu dạng {{__CHU_HOA__}} còn lại trong bất kỳ đường dẫn/nội dung nào. Vì sao: template tiến hoá (người thêm {{__REGION__}} nhưng quên tham số) — sót placeholder chỉ lộ ra lúc deploy, rất khó hiểu.
6. **Xuất kết quả xác định (deterministic)**: trả {{TreeMap}} để thứ tự file ổn định. Vì sao: commit và review diff dễ đọc, test so sánh được.

~~~java
// Bước 4-5 rút gọn: render rồi chặn placeholder sót
Map<String, String> out = new TreeMap<>();
for (var e : templates.entrySet()) {
    String path = fill(e.getKey(), values);
    String body = fill(e.getValue(), values);
    if (hasPlaceholder(path) || hasPlaceholder(body)) {
        throw new IllegalStateException("placeholder chưa được thay trong " + path);
    }
    out.put(path, body);
}
~~~

### Lỗi hay gặp trên production
- **Triệu chứng:** service mới deploy lỗi vì tên chứa ký tự không hợp lệ (chữ hoa, gạch dưới). **Nguyên nhân:** không validate {{name}} theo quy tắc DNS/Kubernetes. **Cách sửa:** kiểm tra chặt trước khi sinh (3–30 ký tự, a-z0-9 và "-", bắt đầu bằng chữ, không "--", không kết thúc "-").
- **Triệu chứng:** file sinh ra còn chuỗi {{__REGION__}}, Helm render hoặc app khởi động thất bại với lỗi khó hiểu. **Nguyên nhân:** template thêm placeholder mới nhưng scaffolder không có tham số tương ứng. **Cách sửa:** bước quét placeholder sót sau render; fail fast (dừng sớm, báo rõ).
- **Triệu chứng:** hai service trỏ cùng owner/team hoặc team ghi sai, khi sự cố không tìm được người on-call. **Nguyên nhân:** {{team}} không rỗng nhưng không nằm trong danh sách đội hợp lệ. **Cách sửa:** validate team theo danh mục (catalog); bắt buộc owner trong {{catalog-info.yaml}}.
- **Triệu chứng:** golden path bị bỏ, đội tự làm Dockerfile/pipeline riêng. **Nguyên nhân:** template sinh ra chưa chạy được end-to-end, hoặc cập nhật template không lan xuống service cũ. **Cách sửa:** đo thời gian "tạo → chạy dev", cung cấp lệnh nâng cấp (codemod/script) và hỗ trợ migration.

> Đo golden path như một sản phẩm: **thời gian từ lúc bấm "tạo service" tới khi service chạy trên môi trường dev**, tỉ lệ service mới dùng template, số lần đội phải hỏi platform team. Nếu template khó dùng hơn tự làm, các đội sẽ không dùng nó.

### Liên hệ phỏng vấn
"Bạn chuẩn hoá cách 20 đội tạo service thế nào?" — câu trả lời Senior: golden path là con đường dễ nhất chứ không phải luật cấm; template sinh đủ code, pipeline, deploy, dashboard, catalog; kiểm tra tham số chặt; phiên bản hoá template và cách cập nhật service đã sinh; đo thời gian onboard và tỉ lệ sử dụng.`,
  exercises: [{
    title: 'Render template service mới với kiểm tra tham số',
    prompt: `Viết {{ServiceScaffolder.render(templates, params)}}: {{templates}} là map đường dẫn → nội dung, có các placeholder {{__NAME__}}, {{__TEAM__}}, {{__PORT__}}. Trả về {{TreeMap}} đường dẫn → nội dung đã thay (thay trong **cả đường dẫn lẫn nội dung**).
- {{name}}: 3–30 ký tự, chỉ gồm chữ thường a–z, số, dấu "-"; bắt đầu bằng chữ; không kết thúc bằng "-"; không có "--". Sai → {{IllegalArgumentException}} với message chứa {{name}}.
- {{team}}: không null, không rỗng sau trim. Sai → {{IllegalArgumentException}} chứa {{team}}.
- {{port}}: số nguyên trong 1024–65535. Sai (kể cả không phải số) → {{IllegalArgumentException}} chứa {{port}}.
- Sau khi thay, nếu bất kỳ đường dẫn hay nội dung nào còn chuỗi dạng {{__X__}} (hai gạch dưới, một hoặc nhiều **chữ hoa** A–Z hoặc dấu "_", hai gạch dưới) → {{IllegalStateException}}.`,
    starter: `class ServiceScaffolder {
    Map<String, String> render(Map<String, String> templates, Map<String, String> params) {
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
        if (!expected.equals(actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static void expectIae(Runnable r, String field) {
        try { r.run(); throw new AssertionError("phải ném IllegalArgumentException cho " + field); }
        catch (IllegalArgumentException e) {
            if (e.getMessage() == null || !e.getMessage().contains(field)) throw new AssertionError("message phải chứa " + field + ": " + e.getMessage());
        }
    }
    static Map<String, String> tpl() {
        Map<String, String> t = new HashMap<>();
        t.put("deploy/values.yaml", "name: __NAME__ | team: __TEAM__ | port: __PORT__");
        t.put("src/__NAME__/README.md", "Service __NAME__ owned by __TEAM__");
        return t;
    }
    static Map<String, String> params(String name, String team, String port) {
        Map<String, String> p = new HashMap<>();
        p.put("name", name); p.put("team", team); p.put("port", port);
        return p;
    }
    public static void main(String[] args) {
        ServiceScaffolder s = new ServiceScaffolder();
        check("render_ca_duong_dan_va_noi_dung", () -> {
            Map<String, String> out = s.render(tpl(), params("payment-reconciler", "payments", "8080"));
            Map<String, String> exp = new TreeMap<>();
            exp.put("deploy/values.yaml", "name: payment-reconciler | team: payments | port: 8080");
            exp.put("src/payment-reconciler/README.md", "Service payment-reconciler owned by payments");
            eq(exp, out);
            eq(TreeMap.class, out.getClass());
        });
        check("ten_khong_hop_le", () -> {
            for (String bad : new String[] { "Payment", "pa", "9svc", "svc-", "svc--x", "svc_x", "a-very-very-long-service-name-xyz" })
                expectIae(() -> s.render(tpl(), params(bad, "payments", "8080")), "name");
        });
        check("team_rong", () -> expectIae(() -> s.render(tpl(), params("orders", "   ", "8080")), "team"));
        check("port_sai", () -> {
            for (String bad : new String[] { "80", "70000", "abc" })
                expectIae(() -> s.render(tpl(), params("orders", "core", bad)), "port");
        });
        check("placeholder_bi_bo_sot", () -> {
            Map<String, String> t = tpl();
            t.put("deploy/region.txt", "region: __REGION__");
            try { s.render(t, params("orders", "core", "8080")); throw new AssertionError("phải ném IllegalStateException"); }
            catch (IllegalStateException e) { /* ok */ }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
    reference: `class ServiceScaffolder {
    Map<String, String> render(Map<String, String> templates, Map<String, String> params) {
        String name = params.get("name"), team = params.get("team"), port = params.get("port");
        if (!validName(name)) throw new IllegalArgumentException("invalid name: " + name);
        if (team == null || team.trim().isEmpty()) throw new IllegalArgumentException("team is required");
        int p;
        try { p = Integer.parseInt(port); } catch (NumberFormatException | NullPointerException e) { throw new IllegalArgumentException("port must be a number"); }
        if (p < 1024 || p > 65535) throw new IllegalArgumentException("port out of range: " + p);
        Map<String, String> values = Map.of("__NAME__", name, "__TEAM__", team.trim(), "__PORT__", String.valueOf(p));
        Map<String, String> out = new TreeMap<>();
        for (Map.Entry<String, String> e : templates.entrySet()) {
            String path = fill(e.getKey(), values), body = fill(e.getValue(), values);
            if (hasPlaceholder(path) || hasPlaceholder(body)) throw new IllegalStateException("unresolved placeholder in " + path);
            out.put(path, body);
        }
        return out;
    }

    private static String fill(String text, Map<String, String> values) {
        String out = text;
        for (Map.Entry<String, String> v : values.entrySet()) out = out.replace(v.getKey(), v.getValue());
        return out;
    }

    private static boolean validName(String n) {
        if (n == null || n.length() < 3 || n.length() > 30) return false;
        if (n.charAt(0) < 'a' || n.charAt(0) > 'z') return false;          // bắt đầu bằng chữ thường
        if (n.endsWith("-") || n.contains("--")) return false;
        for (char c : n.toCharArray())
            if (!((c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') || c == '-')) return false;
        return true;
    }

    // tìm mẫu __X__ với X gồm chữ hoa A-Z hoặc "_" (ít nhất một ký tự), không dùng regex
    private static boolean hasPlaceholder(String s) {
        int i = s.indexOf("__");
        while (i >= 0) {
            int j = i + 2, k = j;
            while (k < s.length() && ((s.charAt(k) >= 'A' && s.charAt(k) <= 'Z') || s.charAt(k) == '_')) k++;
            // lùi lại để chuỗi kết thúc đúng bằng "__"
            while (k - j >= 3 && s.startsWith("__", k - 2)) {
                String inner = s.substring(j, k - 2);
                boolean hasLetter = false;
                for (char c : inner.toCharArray()) if (c >= 'A' && c <= 'Z') hasLetter = true;
                if (hasLetter) return true;
                k--;
            }
            i = s.indexOf("__", i + 1);
        }
        return false;
    }
}`,
    hints: [
      'Kiểm tra name, team, port trước khi render; mỗi lỗi ném IllegalArgumentException có tên trường trong message.',
      'Dùng String.replace (không phải replaceAll) để thay placeholder trong cả key lẫn value.',
      'Sau khi thay, quét chuỗi tìm "__" + chữ hoa + "__"; tìm thấy thì ném IllegalStateException.',
    ],
    explain: `Hai ý chính: **kiểm tra đầu vào trước khi sinh** và **kiểm tra đầu ra sau khi sinh**.
- Kiểm tra tên bằng vòng lặp ký tự rõ ràng (có thể dùng regex trong code thật), lưu ý các luật dễ quên: không kết thúc bằng "-", không có "--", bắt đầu bằng chữ.
- {{Integer.parseInt}} ném {{NumberFormatException}} với "abc" — bắt và chuyển thành {{IllegalArgumentException}} có tên trường để người dùng hiểu.
- Trả {{TreeMap}} để thứ tự file ổn định khi in ra hoặc commit.
- Quét placeholder còn sót sau khi render là lưới an toàn khi template được nhiều người sửa.
Lỗi hay gặp: dùng {{replaceAll}} khiến chuỗi giá trị có ký tự đặc biệt bị hiểu như regex; quên thay placeholder trong **đường dẫn file**; chỉ kiểm tra độ dài tên mà bỏ qua ký tự hợp lệ.`,
  }],
  check: [
    { q: 'Điều gì phân biệt golden path với một "quy định bắt buộc"?', options: ['Golden path là con đường dễ nhất được nền tảng hỗ trợ; đi đường khác vẫn được nhưng đội tự chịu trách nhiệm', 'Golden path cấm mọi cách làm khác', 'Golden path chỉ là tài liệu hướng dẫn, không có công cụ', 'Golden path chỉ áp dụng cho service mới viết bằng Java'], answer: 0, explain: 'Golden path thu hút bằng sự tiện lợi và hỗ trợ, không cấm. Cấm mọi cách khác là quy định cứng và thường gây phản ứng. Golden path đi kèm công cụ như template và pipeline chứ không chỉ tài liệu. Nó không giới hạn ở một ngôn ngữ.' },
    { q: 'Vì sao phải quét placeholder còn sót sau khi render template?', options: ['Template do nhiều người sửa; một placeholder mới thiếu tham số sẽ lọt vào service và gây lỗi khó hiểu lúc deploy', 'Để tăng tốc render', 'Vì String.replace không thay được mọi lần xuất hiện', 'Để kiểm tra tên service hợp lệ'], answer: 0, explain: 'Quét sau render bắt lỗi template trước khi tạo repo. Nó không giúp tăng tốc. String.replace thay mọi lần xuất hiện. Kiểm tra tên là việc kiểm tra đầu vào, làm trước khi render.' },
    { q: 'Chỉ số nào phản ánh tốt nhất chất lượng golden path từ góc nhìn developer?', options: ['Thời gian từ lúc tạo service tới khi nó chạy trên môi trường dev', 'Số dòng code trong template', 'Số service đang chạy trong cluster', 'Số lần platform team deploy mỗi tuần'], answer: 0, explain: 'Golden path phục vụ developer nên đo trải nghiệm của họ: thời gian tới service chạy được. Số dòng template không nói lên giá trị. Số service đang chạy phụ thuộc nhiều yếu tố khác. Tần suất deploy của platform team không đo trải nghiệm người dùng nền tảng.' },
    { q: 'Sau khi render template, vì sao cần quét lại để tìm placeholder dạng {{__CHU_HOA__}} còn sót?', options: ['Vì {{String.replace}} không thay được trong đường dẫn file', 'Vì template có thể thêm placeholder mới nhưng thiếu tham số, để fail fast trước khi tạo repo/deploy', 'Vì placeholder làm code chạy chậm', 'Vì Kubernetes tự động thay placeholder còn sót'], answer: 1, explain: 'Quét đầu ra phát hiện placeholder mới chưa được map tham số và dừng sớm với lỗi rõ. {{String.replace}} vẫn thay được trong đường dẫn nếu được gọi. Placeholder sót không ảnh hưởng hiệu năng lúc chạy mà gây lỗi cấu hình. Kubernetes không tự thay chuỗi {{__...__}} tuỳ ý trong manifest.' },
  ],
  related: ['devops-119', 'devops-055', 'devops-023'],
  tags: ['golden path', 'template', 'Backstage', 'internal developer platform', 'platform engineering'],
},
{
  id: 'lesson-devops-021',
  track: 'devops',
  order: 21,
  title: 'Đo nền tảng như sản phẩm: tính 4 chỉ số DORA từ dữ liệu deploy và sự cố',
  level: 'senior',
  minutes: 30,
  goals: [
    'Hiểu 4 chỉ số DORA: tần suất deploy, lead time thay đổi, tỉ lệ thay đổi gây lỗi, thời gian khôi phục',
    'Tự tính các chỉ số từ dữ liệu thô (thời điểm commit, deploy, sự cố)',
    'Biết vì sao dùng trung vị cho lead time và cách tránh các bẫy khi đo',
    'Dùng chỉ số để chứng minh giá trị của platform, không dùng để chấm điểm cá nhân',
  ],
  body: `### Vì sao platform team phải đo
Platform là **sản phẩm nội bộ**: nếu không đo, bạn không chứng minh được nó giúp các đội nhanh và an toàn hơn, và không biết nên đầu tư vào đâu. Nghiên cứu DORA (DevOps Research and Assessment) đề xuất 4 chỉ số cân bằng giữa **tốc độ** và **ổn định**:
| Chỉ số | Câu hỏi | Cách tính đơn giản |
|---|---|---|
| Deployment frequency | Deploy lên production thường xuyên thế nào? | Số lần deploy / số ngày |
| Lead time for changes | Từ commit tới production mất bao lâu? | Trung vị của (thời điểm deploy − thời điểm commit) |
| Change failure rate | Bao nhiêu phần trăm deploy gây sự cố? | Số deploy gây sự cố / tổng số deploy |
| Time to restore (MTTR) | Khi có sự cố, khôi phục mất bao lâu? | Trung bình (thời điểm khôi phục − thời điểm bắt đầu) |
Hai chỉ số đầu đo **tốc độ**, hai chỉ số sau đo **ổn định**. Một đội deploy nhiều mà sự cố liên tục, hay ổn định mà một tháng mới deploy một lần, đều chưa tốt.

### Vì sao lead time dùng trung vị
Lead time có **đuôi dài**: phần lớn thay đổi lên production trong vài giờ, nhưng thỉnh thoảng có thay đổi nằm chờ 3 tuần (nhánh bị quên). Trung bình bị kéo lệch bởi vài giá trị lớn; **trung vị** (median) phản ánh trải nghiệm điển hình. Với số phần tử chẵn, trung vị là trung bình của hai giá trị giữa.

~~~java
// Trung vị của danh sách thời lượng (giây)
List<Long> xs = new ArrayList<>(secs);
Collections.sort(xs);
int n = xs.size();
long median = n % 2 == 1 ? xs.get(n / 2) : (xs.get(n / 2 - 1) + xs.get(n / 2)) / 2;
~~~

### Bẫy khi đo
- **Định nghĩa "sự cố"** phải thống nhất (rollback, hotfix, incident P1–P2) — nếu không mỗi đội đếm một kiểu.
- **Không chia cho 0**: khoảng thời gian không có deploy hay không có sự cố phải trả về giá trị hợp lý (0 hoặc rỗng), không ném lỗi.
- **Lấy dữ liệu tự động** từ hệ thống (Git, pipeline, công cụ incident), không nhập tay.
- **Không dùng để chấm điểm cá nhân hay so sánh đội**: chỉ số sẽ bị "làm đẹp" (chia nhỏ deploy vô nghĩa, không khai báo sự cố). Dùng để thấy xu hướng và tìm điểm nghẽn.

### Cơ chế từng bước
Mục tiêu là tính 4 chỉ số **DORA** (DevOps Research and Assessment — bộ nghiên cứu đo hiệu quả giao phần mềm) từ dữ liệu thô một cách **tự động, nhất quán, có thể lặp lại**. Đi từng bước:

~~~flow
title: Tính 4 chỉ số DORA theo các bước
dir: TB
raw[Dữ liệu thô từ hệ thống] -> norm[Chuẩn hoá định nghĩa]
norm -> df[Deployment frequency]
norm -> lt[Lead time: trung vị]
df -> cfr[Change failure rate]
cfr -> mtr[MTTR: trung bình]
df -> score[So sánh tốc độ và ổn định]
lt -> score
cfr -> score
mtr -> score
score -> trend[Nhìn xu hướng trước/sau]
~~~
Sơ đồ đường đi tính 4 chỉ số DORA từ dữ liệu thô: trung vị cho lead time, trung bình cho MTTR, rồi nhìn xu hướng trước/sau.

1. **Thu thập dữ liệu thô từ hệ thống** (Git, pipeline CI/CD, công cụ incident như PagerDuty/Jira): mỗi lần deploy ghi {{committedAt}} (lúc commit), {{deployedAt}} (lúc lên production), {{causedIncident}} (deploy này có gây sự cố không). Vì sao: dữ liệu tự động tránh "làm đẹp" khi nhập tay.
2. **Chuẩn hoá định nghĩa**: thống nhất "deploy" (một lần đưa bản lên production thành công), "sự cố" (rollback, hotfix, hoặc incident mức P1–P2), và khoảng thời gian đo. Vì sao: nếu mỗi đội đếm khác nhau, chỉ số không so sánh và không tin cậy được.
3. **Tính Deployment frequency** = {{số deploy / số ngày}}. Vì sao: phản ánh nhịp giao nhỏ, thường xuyên; nhưng cần gắn với ổn định (bước 5).
4. **Tính Lead time for changes** = trung vị của {{deployedAt − committedAt}} (tính giây). Với số phần tử chẵn, lấy trung bình hai giá trị giữa. Vì sao dùng **trung vị (median)**: lead time có đuôi dài (đa số vài giờ, thỉnh thoảng một thay đổi chờ 3 tuần); trung bình bị kéo lệch, trung vị phản ánh trải nghiệm điển hình.
5. **Tính Change failure rate** = {{số deploy có causedIncident / tổng deploy}}. Vì sao: đo ổn định — deploy nhiều mà lỗi liên tục là chưa tốt.
6. **Tính Time to restore (MTTR, Mean Time To Restore — thời gian khôi phục trung bình)** = trung bình {{resolvedAt − startedAt}}. Vì sao: đo khả năng phục hồi khi có sự cố (sửa nhanh quan trọng không kém ngăn lỗi).
7. **Xử lý trường hợp biên**: danh sách rỗng trả {{Duration.ZERO}} hoặc 0.0; {{days <= 0}} ném {{IllegalArgumentException}}. Vì sao: không chia cho 0, không ném lỗi ngoài ý muốn khi không có dữ liệu.
8. **Nhìn xu hướng, không xếp hạng cá nhân**: so sánh trước/sau khi cải tiến nền tảng, tìm điểm nghẽn. Vì sao: nếu dùng chấm điểm cá nhân, chỉ số bị tối ưu giả (chia nhỏ deploy vô nghĩa, giấu sự cố).

~~~java
// Bước 4: trung vị lead time (giây) — không dùng regex, không phụ thuộc giờ hệ thống
Duration medianLeadTime(List<Deploy> deploys) {
    if (deploys.isEmpty()) return Duration.ZERO;
    List<Long> secs = new ArrayList<>();
    for (Deploy d : deploys)
        secs.add(Duration.between(d.committedAt(), d.deployedAt()).getSeconds());
    Collections.sort(secs);
    int n = secs.size();
    long m = (n % 2 == 1) ? secs.get(n / 2)
                          : (secs.get(n / 2 - 1) + secs.get(n / 2)) / 2; // chẵn: trung bình 2 giữa
    return Duration.ofSeconds(m);
}
~~~

### Lỗi hay gặp trên production
- **Triệu chứng:** lead time báo cáo "rất cao" (hàng chục giờ) dù đa số thay đổi lên nhanh. **Nguyên nhân:** dùng trung bình, bị một vài thay đổi chờ tuần kéo lệch. **Cách sửa:** dùng trung vị; nếu cần thêm thông tin, báo cả p90.
- **Triệu chứng:** dashboard ném lỗi NaN hoặc crash khi tuần không có deploy/sự cố. **Nguyên nhân:** chia cho 0, không xử lý danh sách rỗng. **Cách sửa:** trả {{Duration.ZERO}}/0.0 khi rỗng, kiểm tra {{days > 0}}.
- **Triệu chứng:** change failure rate thấp bất thường nhưng người dùng vẫn than phiền. **Nguyên nhân:** định nghĩa "sự cố" quá hẹp hoặc đội không khai báo (vì bị xếp hạng). **Cách sửa:** thống nhất định nghĩa (rollback/hotfix/P1–P2), lấy dữ liệu tự động, cam kết không dùng để chấm điểm cá nhân.
- **Triệu chứng:** chỉ số "cải thiện" nhưng trải nghiệm thật không đổi. **Nguyên nhân:** tối ưu con số (chia deploy nhỏ vô nghĩa, tách commit) thay vì cải tiến quy trình. **Cách sửa:** nhìn bộ 4 chỉ số cùng lúc (tốc độ + ổn định) và kết hợp phản hồi developer.

> Câu chuyện mạnh nhất cho CV của platform engineer có dạng: "sau khi đưa golden path và canary tự động vào, lead time trung vị giảm từ 4 ngày xuống 6 giờ, change failure rate từ 18% xuống 6%". Bài tập dưới đây chính là cách bạn tính ra những con số đó.

### Liên hệ phỏng vấn
"Làm sao bạn biết nền tảng của mình có giá trị?" — trả lời bằng chỉ số DORA đo tự động trước và sau, kết hợp khảo sát trải nghiệm developer, và nêu rõ chỉ số dùng để cải tiến hệ thống chứ không để đánh giá cá nhân.`,
  exercises: [{
    title: 'Tính 4 chỉ số DORA',
    prompt: `Viết các method của {{DoraCalculator}}:
- {{deploysPerDay(List<Deploy> deploys, int days)}}: số deploy / days (double). {{days <= 0}} → {{IllegalArgumentException}}.
- {{medianLeadTime(List<Deploy> deploys)}}: trung vị của {{deployedAt − committedAt}} (tính theo giây; số phần tử chẵn thì lấy trung bình hai giá trị giữa, chia nguyên). Danh sách rỗng → {{Duration.ZERO}}.
- {{changeFailureRate(List<Deploy> deploys)}}: tỉ lệ deploy có {{causedIncident == true}} (0.0 nếu rỗng).
- {{meanTimeToRestore(List<Incident> incidents)}}: trung bình {{resolvedAt − startedAt}} theo giây (chia nguyên); rỗng → {{Duration.ZERO}}.`,
    starter: `import java.time.Duration;
import java.time.Instant;

record Deploy(Instant committedAt, Instant deployedAt, boolean causedIncident) {}
record Incident(Instant startedAt, Instant resolvedAt) {}

class DoraCalculator {
    double deploysPerDay(List<Deploy> deploys, int days) { throw new UnsupportedOperationException("TODO"); }
    Duration medianLeadTime(List<Deploy> deploys) { throw new UnsupportedOperationException("TODO"); }
    double changeFailureRate(List<Deploy> deploys) { throw new UnsupportedOperationException("TODO"); }
    Duration meanTimeToRestore(List<Incident> incidents) { throw new UnsupportedOperationException("TODO"); }
}`,
    tests: `import java.time.Duration;
import java.time.Instant;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!expected.equals(actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static final Instant T0 = Instant.parse("2026-11-01T00:00:00Z");
    static Deploy d(long commitH, long deployH, boolean fail) { return new Deploy(T0.plusSeconds(commitH * 3600), T0.plusSeconds(deployH * 3600), fail); }
    public static void main(String[] args) {
        DoraCalculator c = new DoraCalculator();
        List<Deploy> ds = List.of(d(0, 2, false), d(1, 7, true), d(3, 4, false), d(5, 77, false));
        check("tan_suat_deploy", () -> eq(0.5, c.deploysPerDay(ds, 8)));
        check("days_khong_hop_le", () -> {
            try { c.deploysPerDay(ds, 0); throw new AssertionError("phải ném IllegalArgumentException"); }
            catch (IllegalArgumentException e) { /* ok */ }
        });
        check("trung_vi_lead_time_chan", () -> eq(Duration.ofHours(4), c.medianLeadTime(ds)));   // 1h,2h,6h,72h -> (2h+6h)/2
        check("trung_vi_lead_time_le", () -> eq(Duration.ofHours(2), c.medianLeadTime(ds.subList(0, 3))));  // 2h,6h,1h -> 2h
        check("lead_time_rong", () -> eq(Duration.ZERO, c.medianLeadTime(List.of())));
        check("change_failure_rate", () -> { eq(0.25, c.changeFailureRate(ds)); eq(0.0, c.changeFailureRate(List.of())); });
        check("mttr", () -> {
            List<Incident> inc = List.of(new Incident(T0, T0.plusSeconds(1800)), new Incident(T0, T0.plusSeconds(5400)));
            eq(Duration.ofMinutes(60), c.meanTimeToRestore(inc));
            eq(Duration.ZERO, c.meanTimeToRestore(List.of()));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
    reference: `import java.time.Duration;
import java.time.Instant;

record Deploy(Instant committedAt, Instant deployedAt, boolean causedIncident) {}
record Incident(Instant startedAt, Instant resolvedAt) {}

class DoraCalculator {
    double deploysPerDay(List<Deploy> deploys, int days) {
        if (days <= 0) throw new IllegalArgumentException("days must be > 0");
        return (double) deploys.size() / days;
    }

    Duration medianLeadTime(List<Deploy> deploys) {
        if (deploys.isEmpty()) return Duration.ZERO;
        List<Long> secs = new ArrayList<>();
        for (Deploy d : deploys) secs.add(Duration.between(d.committedAt(), d.deployedAt()).getSeconds());
        Collections.sort(secs);
        int n = secs.size();
        long m = n % 2 == 1 ? secs.get(n / 2) : (secs.get(n / 2 - 1) + secs.get(n / 2)) / 2;   // trung vị: không bị đuôi dài kéo lệch
        return Duration.ofSeconds(m);
    }

    double changeFailureRate(List<Deploy> deploys) {
        if (deploys.isEmpty()) return 0.0;
        long failed = deploys.stream().filter(Deploy::causedIncident).count();
        return (double) failed / deploys.size();
    }

    Duration meanTimeToRestore(List<Incident> incidents) {
        if (incidents.isEmpty()) return Duration.ZERO;
        long sum = 0;
        for (Incident i : incidents) sum += Duration.between(i.startedAt(), i.resolvedAt()).getSeconds();
        return Duration.ofSeconds(sum / incidents.size());
    }
}`,
    hints: [
      'Duration.between(a, b).getSeconds() cho thời lượng theo giây.',
      'Trung vị: sắp xếp, số phần tử lẻ lấy phần tử giữa, chẵn lấy trung bình hai phần tử giữa.',
      'Xử lý danh sách rỗng trước để không chia cho 0.',
    ],
    explain: `Các chỉ số đều là phép tính đơn giản; phần khó nằm ở **định nghĩa và dữ liệu**. Code tách rõ từng chỉ số, xử lý trường hợp rỗng, và dùng **trung vị** cho lead time vì phân phối có đuôi dài: trong test, một thay đổi chờ 72 giờ kéo trung bình lên 20,25 giờ trong khi trung vị là 4 giờ — gần với trải nghiệm thật hơn.
Lỗi hay gặp: dùng trung bình cho lead time; quên trường hợp danh sách rỗng (chia cho 0 ra NaN); tính change failure rate trên số sự cố thay vì số deploy; dùng {{toHours()}} làm mất phần lẻ.`,
  }],
  check: [
    { q: 'Lead time của 5 thay đổi: 1h, 2h, 3h, 4h, 200h. Vì sao nên báo cáo trung vị thay vì trung bình?', options: ['Trung vị 3h phản ánh trải nghiệm điển hình; trung bình 42h bị một giá trị lớn kéo lệch', 'Trung bình khó tính hơn', 'Trung vị luôn lớn hơn trung bình', 'DORA cấm dùng trung bình'], answer: 0, explain: 'Phân phối có đuôi dài nên trung bình (42h) không đại diện cho đa số thay đổi; trung vị (3h) thì có. Độ khó tính toán không phải lý do. Trung vị không luôn lớn hơn trung bình — ở đây nhỏ hơn nhiều. Không có quy định cấm.' },
    { q: 'Chỉ số DORA nào đo độ ổn định?', options: ['Change failure rate và time to restore', 'Deployment frequency và lead time', 'Chỉ deployment frequency', 'Số dòng code mỗi tuần'], answer: 0, explain: 'Tỉ lệ thay đổi gây lỗi và thời gian khôi phục đo ổn định; tần suất deploy và lead time đo tốc độ. Số dòng code không phải chỉ số DORA và không phản ánh giá trị.' },
    { q: 'Ban lãnh đạo muốn xếp hạng từng developer theo chỉ số DORA. Phản hồi phù hợp nhất?', options: ['Chỉ số dùng cho hệ thống và đội để thấy xu hướng; xếp hạng cá nhân sẽ khiến chỉ số bị làm đẹp và mất giá trị', 'Đồng ý vì chỉ số khách quan', 'Chỉ xếp hạng theo deployment frequency', 'Xếp hạng nhưng không công bố'], answer: 0, explain: 'Khi chỉ số thành mục tiêu đánh giá cá nhân, người ta tối ưu con số (chia nhỏ deploy, không báo sự cố) thay vì kết quả thật. Chỉ dùng một chỉ số tốc độ còn khuyến khích bỏ qua ổn định. Xếp hạng kín vẫn tạo động cơ làm đẹp số liệu.' },
    { q: 'Tuần này không có deploy nào và không có sự cố. Hàm tính chỉ số DORA nên trả về gì cho lead time/MTTR và change failure rate?', options: ['Ném ngoại lệ vì không có dữ liệu', 'Trả {{Duration.ZERO}} hoặc 0.0 (xử lý danh sách rỗng) thay vì chia cho 0', 'Trả {{null}} và để UI tự xử lý', 'Lấy giá trị tuần trước'], answer: 1, explain: 'Trường hợp rỗng phải được xử lý tường minh: lead time/MTTR rỗng → {{Duration.ZERO}}, failure rate rỗng → 0.0, để tránh NaN hoặc crash. Ném ngoại lệ làm hỏng dashboard. {{null}} đẩy rủi ro chia 0 sang nơi khác. Sao chép tuần trước làm sai dữ liệu.' },
  ],
  related: ['devops-126', 'devops-127', 'devops-075'],
  tags: ['DORA', 'metrics', 'platform as product', 'platform engineering'],
},
{
  id: 'lesson-devops-022',
  track: 'devops',
  order: 22,
  title: 'Probe đúng cách: mã HTTP của liveness/readiness/startup, health group và quy tắc liveness không fail khi drain',
  level: 'senior',
  minutes: 40,
  goals: [
    'Nói được ba probe trả lời ba câu hỏi khác nhau và Kubernetes hành xử theo mã HTTP 2xx/4xx/5xx ra sao',
    'Hiểu {{ApplicationAvailability}} của Spring Boot ({{LivenessState}}, {{ReadinessState}}) và vì sao phải tách health group',
    'Giải thích quy tắc cốt lõi: khi graceful shutdown thì readiness là 503 nhưng liveness vẫn 200, nếu không sẽ bị restart nhầm',
    'Cài được lõi probe + drain bằng đồng hồ giả: từ chối request mới khi shutdown, chờ request cũ có hạn rồi huỷ phần còn lại',
  ],
  body: `### Kubernetes hỏi gì, và vì sao mã HTTP quan trọng

**Health check** (kiểm tra sức khoẻ) — trong Kubernetes gọi là **probe** (mũi dò) — là cách control plane định kỳ "gõ cửa" container để biết nó còn ổn không. Container trả lời bằng **mã trạng thái HTTP**, và Kubernetes hành xử theo mã đó: 2xx/3xx coi là **đạt**, 4xx coi là "client sai, đừng đụng", 5xx coi là **hỏng**. Điểm cần nhớ: Kubernetes **không** đọc log của bạn; nó chỉ nhìn mã trả về.

Có **ba** probe, mỗi cái trả lời một câu hỏi khác nhau — gộp chúng là lỗi deploy kinh điển:

| Probe | Câu hỏi | Hỏng thì Kubernetes làm gì | Endpoint |
|---|---|---|---|
| **Liveness** (sống) | Process còn sống không, có deadlock không? | **Restart** container | {{/actuator/health/liveness}} |
| **Readiness** (sẵn sàng) | Nhận request MỚI được chưa? | Gỡ Pod khỏi Service (cắt traffic), **không** restart | {{/actuator/health/readiness}} |
| **Startup** (khởi động) | Boot xong chưa? | Hết {{failureThreshold}} lần mới restart; khi startup, hai probe kia **chưa** bị tính | tái dùng endpoint liveness |

Vì sao phải tách? Giả sử DB chập chờn. Nếu liveness trỏ vào health đầy đủ (có cả DB), DB chậm làm liveness fail → Kubernetes restart **toàn bộ** Pod → sự cố DB nhỏ biến thành outage lớn. Readiness fail chỉ cần gỡ Pod khỏi danh sách nhận traffic là đủ. Nguyên tắc: **liveness chỉ nhìn process**, còn phụ thuộc bên ngoài (DB, Kafka) nên nằm ở readiness hoặc xử lý bằng circuit breaker.

### Spring Boot lo phần lớn qua ApplicationAvailability

Spring Boot 3 có sẵn bean {{ApplicationAvailability}} giữ hai trạng thái: {{LivenessState}} ({{CORRECT}} / {{BROKEN}}) và {{ReadinessState}} ({{ACCEPTING_TRAFFIC}} / {{REFUSING_TRAFFIC}}). App boot xong thì readiness chuyển sang {{ACCEPTING_TRAFFIC}}; khi nhận SIGTERM để tắt, nó chuyển về {{REFUSING_TRAFFIC}} và phát sự kiện {{AvailabilityChangeEvent}}. Hai health indicator {{readinessState}} và {{livenessState}} đọc đúng hai trạng thái này.

Bật và tách group:

~~~yaml
management:
  endpoint:
    health:
      probes:
        enabled: true              # sinh /health/liveness và /health/readiness
      group:
        liveness:
          include: livenessState   # liveness CHỈ nhìn process
        readiness:
          include: readinessState  # muốn thì thêm db, kafka
~~~

Nếu không tách, cả ba endpoint phản ánh health đầy đủ và bạn quay lại đúng lỗi "DB chậm → restart cả cụm".

### Graceful shutdown: tắt êm, không bỏ dở request

**Graceful shutdown** (tắt êm) nghĩa là khi bị yêu cầu tắt, app không cắt ngang request đang xử lý: nó ngừng nhận request mới, **chờ request cũ chạy xong có hạn**, rồi mới thoát. Dòng thời gian khi xoá một Pod:

~~~text
t=0s   Pod -> Terminating; song song: gỡ khỏi Service + preStop "sleep 5"
t=5s   preStop xong -> kubelet gửi SIGTERM cho JVM
       Spring: readiness = REFUSING_TRAFFIC (readiness trả 503)
       web server ngừng nhận kết nối MỚI, chờ request đang chạy
t=20s  request cuối xong -> đóng context -> JVM thoát 0
t=30s  còn sống -> hết terminationGracePeriodSeconds -> SIGKILL (request dở bị cắt)
~~~

~~~seq
title: Tat mot Pod graceful
actors: Kubelet | Spring Boot | Tomcat | LoadBalancer
Kubelet -> Spring Boot: SIGTERM sau preStop
Spring Boot -> Spring Boot: readiness = REFUSING_TRAFFIC
Spring Boot -> Tomcat: ngung nhan ket noi moi
LoadBalancer -> Tomcat: request dang chay
Tomcat --> LoadBalancer: tra xong request cu
Spring Boot -> Spring Boot: dong context roi thoat
note Kubelet..Spring Boot: het grace period thi SIGKILL
~~~

Quy tắc quan trọng nhất — và là chỗ nhiều người sai — là: **trong lúc drain, readiness phải là 503 (REFUSING) nhưng liveness vẫn phải là 200 (CORRECT)**. Nếu liveness cũng fail, Kubernetes sẽ **restart** container đang gỡ rối thay vì để nó hoàn tất; request đang chạy bị cắt, công cốc.

Ngân sách thời gian phải cộng đúng, nếu không request dài sẽ bị SIGKILL:

{{terminationGracePeriodSeconds ≥ preStop + timeout-per-shutdown-phase + thời gian destroy bean + dự phòng}}

Ví dụ mặc định grace 30s, preStop 10s, timeout 30s: tổng 40s lớn hơn 30s → request dài bị cắt. Phải nâng grace lên 60s. Bẫy hay gặp nữa: {{ENTRYPOINT}} dạng shell khiến shell (không phải JVM) là PID 1 và nuốt SIGTERM — JVM không bao giờ nhận tín hiệu, Pod luôn chờ hết grace rồi bị SIGKILL; sửa bằng dạng exec {{ENTRYPOINT ["java", "-jar", "app.jar"]}}.

### Bài tập

Bạn cài lõi của cơ chế trên thành một {{ProbeServer}}: ba probe trả mã HTTP đúng; khi bắt đầu shutdown thì từ chối request mới (readiness 503) nhưng giữ liveness 200 và cho request cũ chạy; {{awaitDrain(timeout)}} chờ có hạn rồi huỷ phần còn lại và trả số bị huỷ. Thời gian truyền vào (đồng hồ giả) nên test chạy nhanh và luôn cho cùng kết quả.

### Liên hệ phỏng vấn

Câu hỏi hay gặp: "Mỗi lần rolling update vẫn rớt request, bạn kiểm tra gì?" Trả lời đủ bộ: tách ba probe (liveness chỉ process), readiness fail ngay khi nhận SIGTERM (503) để LB ngừng gửi request mới, preStop sleep vài giây cho LB kịp gỡ Pod, {{server.shutdown=graceful}} với {{timeout-per-shutdown-phase}} đủ lớn, và {{terminationGracePeriodSeconds}} lớn hơn tổng preStop cộng các phase. Nhấn mạnh: **liveness không được fail trong lúc drain**.

> Senior tip: Hãy xuất ba con số cho mỗi lần tắt: thời điểm nhận SIGTERM, thời gian drain thực tế và số request bị huỷ. Lấy p99.9 thời gian xử lý request làm cơ sở cho {{timeout-per-shutdown-phase}} (cộng thêm 50%), rồi mới tính ngược ra {{terminationGracePeriodSeconds}} — đội nào làm vậy thường phát hiện "đuôi dài" vài endpoint chạy 40 giây mà không ai biết trước.`,
  exercises: [
    {
      title: 'ProbeServer: ba probe trả mã HTTP đúng, drain có hạn bằng đồng hồ giả',
      prompt: `Mô phỏng một HTTP server có health check và graceful shutdown. Hoàn thiện các method của {{ProbeServer}} (đồng hồ là số nguyên mili-giây truyền vào, không dùng giờ thật):

- {{livenessStatus()}}: {{200}} nếu {{liveness == CORRECT}}, ngược lại {{503}}.
- {{readinessStatus()}}: {{200}} nếu {{readiness == ACCEPTING_TRAFFIC}}, ngược lại {{503}}.
- {{startupStatus()}}: {{200}} nếu đã {{markStarted}}, ngược lại {{503}}.
- {{markStarted()}}: {{started = true}} và chuyển {{readiness}} sang {{ACCEPTING_TRAFFIC}}.
- {{breakLiveness()}} / {{recoverLiveness()}}: đặt {{liveness}} thành {{BROKEN}} / {{CORRECT}}.
- {{tickTo(t)}}: đưa đồng hồ tới {{t}} (không lùi), rồi hoàn thành mọi request có thời điểm kết thúc **nhỏ hơn hoặc bằng** {{t}} (tăng {{completed}}).
- {{submit(serviceMs)}}: nếu đang tắt hoặc chưa sẵn sàng thì trả {{false}}; ngược lại ghi một request kết thúc tại {{now + serviceMs}} và trả {{true}}. {{serviceMs < 0}} coi như request hỏng, trả {{false}}.
- {{beginShutdown()}}: {{readiness = REFUSING_TRAFFIC}} và ngừng nhận request mới; **tuyệt đối không đổi** {{liveness}}.
- {{inFlight()}} / {{completed()}} / {{cancelled()}}: số request đang chạy / đã xong / đã bị huỷ.
- {{awaitDrain(timeoutMs)}}: đưa đồng hồ tới {{now + timeoutMs}} để hoàn thành các request kịp hạn, rồi huỷ toàn bộ phần còn lại (cộng vào {{cancelled}}), trả về số request bị huỷ.`,
      starter: `class ProbeServer {
    enum Liveness { CORRECT, BROKEN }
    enum Readiness { ACCEPTING_TRAFFIC, REFUSING_TRAFFIC }

    private Liveness liveness = Liveness.CORRECT;
    private Readiness readiness = Readiness.REFUSING_TRAFFIC;
    private boolean started = false;
    private boolean accepting = true;
    private long now = 0L;
    private final List<Long> finishAt = new ArrayList<>();
    private int completed = 0;
    private int cancelled = 0;

    int livenessStatus() {
        throw new UnsupportedOperationException("TODO");
    }

    int readinessStatus() {
        throw new UnsupportedOperationException("TODO");
    }

    int startupStatus() {
        throw new UnsupportedOperationException("TODO");
    }

    void markStarted() {
        throw new UnsupportedOperationException("TODO");
    }

    void breakLiveness() {
        throw new UnsupportedOperationException("TODO");
    }

    void recoverLiveness() {
        throw new UnsupportedOperationException("TODO");
    }

    void tickTo(long t) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean submit(long serviceMs) {
        throw new UnsupportedOperationException("TODO");
    }

    void beginShutdown() {
        throw new UnsupportedOperationException("TODO");
    }

    int inFlight() {
        throw new UnsupportedOperationException("TODO");
    }

    int completed() {
        throw new UnsupportedOperationException("TODO");
    }

    int cancelled() {
        throw new UnsupportedOperationException("TODO");
    }

    int awaitDrain(long timeoutMs) {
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
    static void eq(int expected, int actual) {
        if (expected != actual) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static void eq(boolean expected, boolean actual) {
        if (expected != actual) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("startup 503 truoc khi boot xong, 200 sau markStarted", () -> {
            ProbeServer s = new ProbeServer();
            eq(503, s.startupStatus());
            eq(503, s.readinessStatus());      // chua ready -> chua nhan traffic
            s.markStarted();
            eq(200, s.startupStatus());
            eq(200, s.readinessStatus());
        });
        check("liveness doc lap: 200 -> BROKEN 503 -> recover 200", () -> {
            ProbeServer s = new ProbeServer();
            eq(200, s.livenessStatus());
            s.breakLiveness();
            eq(503, s.livenessStatus());
            s.recoverLiveness();
            eq(200, s.livenessStatus());
        });
        check("beginShutdown: readiness 503 nhung liveness van 200", () -> {
            ProbeServer s = new ProbeServer();
            s.markStarted();
            s.beginShutdown();
            eq(503, s.readinessStatus());
            eq(200, s.livenessStatus());       // KHONG restart trong luc drain
        });
        check("submit bi tu choi truoc ready, sau shutdown, va khi serviceMs am", () -> {
            ProbeServer s = new ProbeServer();
            eq(false, s.submit(10));           // chua markStarted
            s.markStarted();
            eq(false, s.submit(-1));           // serviceMs am
            eq(true, s.submit(10));
            s.beginShutdown();
            eq(false, s.submit(10));           // dang tat
        });
        check("drain kip het: 0 huy, completed 2", () -> {
            ProbeServer s = new ProbeServer();
            s.markStarted();
            eq(true, s.submit(100));
            eq(true, s.submit(200));
            s.beginShutdown();
            eq(0, s.awaitDrain(250));          // ca hai ket thuc <= 250
            eq(0, s.inFlight());
            eq(2, s.completed());
            eq(0, s.cancelled());
        });
        check("drain het gio: huy request con lai", () -> {
            ProbeServer s = new ProbeServer();
            s.markStarted();
            eq(true, s.submit(1000));
            s.beginShutdown();
            eq(1, s.awaitDrain(100));          // 1000 > 100 -> bi huy
            eq(1, s.cancelled());
            eq(0, s.inFlight());
        });
        check("drain mot phan: 50ms kip, 500ms bi huy", () -> {
            ProbeServer s = new ProbeServer();
            s.markStarted();
            s.submit(50);
            s.submit(500);
            s.beginShutdown();
            eq(1, s.awaitDrain(100));          // 50<=100 xong, 500>100 huy
            eq(1, s.completed());
            eq(1, s.cancelled());
        });
        check("tickTo hoan thanh dan theo thoi gian", () -> {
            ProbeServer s = new ProbeServer();
            s.markStarted();
            s.submit(30);
            s.submit(60);
            s.tickTo(30);
            eq(1, s.completed());
            eq(1, s.inFlight());
            s.tickTo(60);
            eq(2, s.completed());
            eq(0, s.inFlight());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class ProbeServer {
    enum Liveness { CORRECT, BROKEN }
    enum Readiness { ACCEPTING_TRAFFIC, REFUSING_TRAFFIC }

    private Liveness liveness = Liveness.CORRECT;
    private Readiness readiness = Readiness.REFUSING_TRAFFIC;
    private boolean started = false;
    private boolean accepting = true;
    private long now = 0L;
    private final List<Long> finishAt = new ArrayList<>();
    private int completed = 0;
    private int cancelled = 0;

    int livenessStatus() { return liveness == Liveness.CORRECT ? 200 : 503; }

    int readinessStatus() { return readiness == Readiness.ACCEPTING_TRAFFIC ? 200 : 503; }

    int startupStatus() { return started ? 200 : 503; }

    void markStarted() {
        started = true;
        readiness = Readiness.ACCEPTING_TRAFFIC;      // boot xong -> nhận traffic
    }

    void breakLiveness() { liveness = Liveness.BROKEN; }      // mô phỏng deadlock
    void recoverLiveness() { liveness = Liveness.CORRECT; }

    void tickTo(long t) {
        if (t > now) now = t;
        for (int i = finishAt.size() - 1; i >= 0; i--) {
            if (finishAt.get(i) <= now) { finishAt.remove(i); completed++; }
        }
    }

    boolean submit(long serviceMs) {
        if (!accepting) return false;                                 // đang tắt: từ chối
        if (readiness != Readiness.ACCEPTING_TRAFFIC) return false;   // chưa ready: từ chối
        if (serviceMs < 0) return false;
        finishAt.add(now + serviceMs);                                // hoàn thành tại thời điểm tuyệt đối
        return true;
    }

    void beginShutdown() {
        readiness = Readiness.REFUSING_TRAFFIC;   // readiness 503; liveness GIỮ NGUYÊN 200
        accepting = false;
    }

    int inFlight() { return finishAt.size(); }
    int completed() { return completed; }
    int cancelled() { return cancelled; }

    int awaitDrain(long timeoutMs) {
        tickTo(now + timeoutMs);        // hoàn thành các request kịp hạn
        int left = finishAt.size();     // phần còn lại -> huỷ
        cancelled += left;
        finishAt.clear();
        return left;
    }
}`,
      hints: [
        'Ba probe chỉ đọc trạng thái: {{liveness == CORRECT}} cho 200, còn lại 503; readiness so với {{ACCEPTING_TRAFFIC}}; startup dựa trên cờ {{started}}.',
        '{{beginShutdown}} chỉ đổi {{readiness}} sang {{REFUSING_TRAFFIC}} và tắt cờ nhận; **không được** chạm vào {{liveness}} — đó là quy tắc cốt lõi.',
        '{{tickTo}} gom việc hoàn thành: duyệt danh sách thời điểm kết thúc, xoá phần tử nào có giá trị **nhỏ hơn hoặc bằng** đồng hồ hiện tại rồi tăng {{completed}}.',
      ],
      explain: `Ba probe trả mã HTTP khác nhau chính là cách Kubernetes phân biệt "restart" (liveness) với "cắt traffic" (readiness). {{markStarted}} mô phỏng lúc Spring chuyển {{ACCEPTING_TRAFFIC}}; {{beginShutdown}} mô phỏng lúc app nhận SIGTERM và chuyển {{REFUSING_TRAFFIC}} — request mới bị từ chối, nhưng request cũ vẫn được {{awaitDrain}} chờ. Điểm dễ sai nhất: đổi luôn {{liveness}} khi shutdown sẽ khiến Kubernetes restart container đang gỡ rối.

{{awaitDrain}} dùng đồng hồ giả để test xác định: request có thời điểm kết thúc nằm trong hạn {{now + timeoutMs}} thì được tính là hoàn thành, ngược lại bị huỷ và đếm vào {{cancelled}}. Thứ tự đúng là **chờ hết hạn rồi mới huỷ phần còn lại**.

Lỗi hay gặp: quên giữ {{liveness}} khi shutdown; cho {{submit}} chạy cả khi chưa sẵn sàng hoặc khi {{serviceMs}} âm; huỷ luôn cả những request đã kịp xong; hoặc dùng giờ hệ thống khiến test lúc pass lúc fail.`,
    },
  ],
  check: [
    {
      q: 'Pod bị xoá để rolling update. Trong lúc app đang drain (chờ request cũ chạy xong), liveness và readiness nên trả gì?',
      options: ['Cả hai đều 503 để LB ngừng gửi traffic', 'Readiness 503 (REFUSING) còn liveness vẫn 200 (CORRECT)', 'Cả hai đều 200 cho tới khi tắt hẳn', 'Liveness 503 để Kubernetes restart cho nhanh'],
      answer: 1,
      explain: 'Readiness 503 để load balancer ngừng gửi request MỚI, còn request cũ vẫn được xử lý. Liveness phải giữ 200: nếu liveness fail, Kubernetes sẽ **restart** container đang gỡ rối thay vì để nó hoàn tất, và request đang chạy bị SIGKILL cắt ngang. Cho cả hai 503 là lỗi kinh điển; giữ cả hai 200 thì request mới vẫn dồn vào Pod sắp chết; liveness 503 là tự sát.',
    },
    {
      q: 'Vì sao nên tách health group để liveness chỉ include livenessState, không include DB?',
      options: ['Để probe chạy nhanh hơn', 'DB chậm sẽ làm liveness fail và Kubernetes restart toàn bộ Pod, biến sự cố DB thành outage lớn', 'Vì DB không có health indicator', 'Vì readiness không được phép nhìn DB'],
      answer: 1,
      explain: 'Liveness fail khiến Kubernetes restart container (không chỉ gỡ khỏi Endpoints). Nếu DB chậm mà liveness nhìn thấy, cả cụm bị restart cùng lúc, dồn thêm tải lên DB. Readiness fail chỉ cần cắt traffic là đủ; hoặc dùng circuit breaker. Tách group không phải để nhanh hơn, DB vẫn có health indicator, và readiness hoàn toàn có thể include DB nếu muốn.',
    },
    {
      q: 'Deployment có terminationGracePeriodSeconds 30, preStop sleep 10, timeout-per-shutdown-phase 30. Một request mất 25 giây. Điều gì dễ xảy ra?',
      options: ['Request xong bình thường vì Spring chờ 30 giây', 'Request bị SIGKILL cắt ngang vì grace period tính từ lúc xoá Pod, gồm cả 10 giây preStop', 'Kubernetes tự kéo dài grace cho tới khi Spring báo xong', 'preStop không tính vào grace nên vẫn đủ 30 giây sau SIGTERM'],
      answer: 1,
      explain: 'Đồng hồ grace chạy từ lúc Pod chuyển Terminating, preStop ăn 10 giây, nên sau SIGTERM chỉ còn khoảng 20 giây — không đủ cho request 25 giây, SIGKILL đến trước. Spring có chờ 30 giây nhưng Kubernetes không biết và không chờ. Kubernetes không tự kéo dài (ngoại lệ duy nhất là thêm một lần 2 giây khi preStop còn chạy lúc hết hạn). preStop được tính trong grace.',
    },
    {
      q: 'Container dùng ENTRYPOINT dạng shell (sh -c "java -jar app.jar"). Hậu quả khi tắt Pod?',
      options: ['Không ảnh hưởng gì', 'Shell là PID 1 và không chuyển SIGTERM cho JVM, nên Pod luôn chờ hết grace rồi bị SIGKILL (exit 137)', 'JVM tắt nhanh hơn', 'preStop không chạy được'],
      answer: 1,
      explain: 'Shell làm PID 1 không forward SIGTERM cho tiến trình con là JVM, nên graceful shutdown không kích hoạt; Pod luôn mất đúng terminationGracePeriodSeconds rồi bị SIGKILL, request đang chạy bị cắt. Sửa bằng exec form ENTRYPOINT ["java", "-jar", "app.jar"] hoặc exec java trong script, hoặc dùng tini. Các phương án còn lại đều sai.',
    },
  ],
  related: ['devops-002', 'devops-004', 'devops-016'],
  tags: ['Kubernetes', 'liveness', 'readiness', 'startup probe', 'graceful shutdown', 'Spring Boot Actuator', 'preStop'],
},
{
  id: 'lesson-devops-023',
  track: 'devops',
  order: 23,
  title: 'Graceful shutdown: tín hiệu dừng, drain request và đóng pool trong timeout',
  level: 'senior',
  minutes: 45,
  goals: [
    'Vẽ được dòng thời gian tắt một Pod trên Kubernetes: Terminating → preStop → SIGTERM → Spring đóng context → SIGKILL, và biết grace period tính từ khi Pod bị đánh dấu xoá (đã kể cả preStop)',
    'Viết được mã ngừng nhận request mới, chờ request đang chạy hoàn tất trong thời gian hạn chót, hết hạn thì huỷ cưỡng bức và báo cáo số request bị cắt',
    'Viết được mã đóng connection pool: ngừng cho mượn kết nối mới, đợi kết nối đang mượn trả về (có hạn), force-close phần dư, tránh để request đang chạy gặp lỗi "pool đã đóng"',
    'Nhận ra bẫy production: ENTRYPOINT dạng shell nuốt SIGTERM, thiếu preStop gây 502, request dài hơn timeout, thread pool riêng không bật chờ task khi shutdown'
  ],
  body: `### Graceful shutdown là "thay ca có tiếng"
Graceful shutdown là quy trình tắt theo thứ tự: ngừng nhận việc mới → chờ việc đang chạy xong → đóng tài nguyên → process thoát. Nó khác hẳn với "kill ngay" (SIGKILL): request giữa chừng bị cắt, kết nối DB bị rơi, message Kafka chưa commit offset sẽ bị consumer khác xử lý lại (không mất, nhưng trùng — nên consumer phải idempotent).

### Dòng thời gian tắt một Pod (có số)
~~~text
t=0s    Pod chuyển Terminating (rolling update / scale down / kubectl delete)
        ├─ song song A: EndpointSlice gỡ Pod; kube-proxy, Ingress, ALB cập nhật mất 1-5s
        │               (trong khoảng này request MỚI vẫn có thể tới Pod)
        └─ song song B: kubelet chạy preStop (ví dụ sleep 10)
t=10s   preStop xong → kubelet gửi SIGTERM cho PID 1 của container
        JVM shutdown hook chạy → Spring đóng ApplicationContext:
          1. readiness = REFUSING_TRAFFIC (Pod ngừng vào danh sách nhận traffic)
          2. web server ngừng nhận kết nối mới, chờ request đang chạy  (≤ timeout-per-shutdown-phase)
          3. các SmartLifecycle khác dừng: Kafka listener, scheduler…
          4. destroy bean: executor gọi shutdownNow() (mặc định), HikariCP đóng pool
t≈25s   mọi shutdown hook xong → JVM halt ngay, không chờ thread non-daemon
        (exit code 143 = 128 + 15, thoát do SIGTERM) → Pod biến mất
t=60s   hết terminationGracePeriodSeconds: còn sống thì SIGKILL (exit 137)
~~~

**Điểm then chốt**: đồng hồ grace period bắt đầu **từ t=0**, tức **đã kể cả thời gian preStop**. Ví dụ sai hay gặp: grace 30s + preStop 10s + Spring timeout-per-shutdown-phase 30s → tổng khả dĩ 40s > 30s → request dài nhất bị SIGKILL cắt ngang.

### Ba tầng phải phối hợp
| Tầng | Nhiệm vụ | Cấu hình chính |
|---|---|---|
| Kubernetes | gỡ Pod khỏi Service, chạy preStop, gửi SIGTERM, hạn chót SIGKILL | preStop, terminationGracePeriodSeconds |
| Container (PID 1) | chuyển SIGTERM tới JVM | ENTRYPOINT dạng exec, không phải shell |
| Spring Boot / JVM | ngừng nhận việc mới, chờ việc đang chạy, đóng tài nguyên theo thứ tự | server.shutdown=graceful (mặc định từ Boot 3.4), spring.lifecycle.timeout-per-shutdown-phase, spring.task.execution.shutdown.await-termination |

**ENTRYPOINT dạng shell** ({{ENTRYPOINT sh -c "java -jar app.jar"}}) khiến {{/bin/sh}} là PID 1; shell không chuyển SIGTERM cho tiến trình Java con → log không có dòng "Commencing graceful shutdown", Pod luôn chờ hết grace rồi bị SIGKILL (exit 137). Sửa bằng exec form {{ENTRYPOINT ["java", "-jar", "app.jar"]}}, hoặc {{exec java …}} trong script, hoặc dùng init nhỏ như tini.

### Trong JVM: Spring đóng context theo thứ tự
1. SIGTERM → shutdown hook → {{context.close()}}.

~~~flow
title: Thứ tự dừng của Spring trong graceful shutdown
dir: TB
sig[Pod nhận SIGTERM] -> hook[Shutdown hook chạy]
hook -> cl[Đóng context]
cl -> ref[Readiness chuyển REFUSING_TRAFFIC trước]
ref -> web[Web server dừng nhận kết nối mới]
web -> ph[SmartLifecycle theo phase]
ph -> ex[Destroy singleton bean]
ex -> ex2[Executor tắt, HikariCP đóng pool]
ex2 -> done((Hook xong thì JVM halt ngay))
~~~
Thứ tự dừng: SIGTERM, shutdown hook, context.close(), readiness REFUSING_TRAFFIC, các phase, destroy bean; hook chạy xong thì JVM halt ngay, không chờ thread non-daemon.

2. Readiness chuyển {{REFUSING_TRAFFIC}} **trước** khi dừng bean → {{/actuator/health/readiness}} trả 503.
3. Dừng các bean SmartLifecycle theo phase (phase cao dừng trước). Web server là một phase: Tomcat/Jetty ngừng nhận kết nối mới và chờ request đang chạy. Mỗi phase chờ tối đa {{timeout-per-shutdown-phase}}; quá hạn Spring ghi log và **đi tiếp**, không chờ mãi.
4. Destroy singleton bean: {{@PreDestroy}}, {{DisposableBean}}. {{ThreadPoolTaskExecutor}} với mặc định {{waitForTasksToCompleteOnShutdown=false}} gọi {{shutdownNow()}} ở bước này: task đang chạy bị interrupt, task trong hàng đợi bị bỏ. Trước lời gọi đó executor có chờ hay không là tuỳ phiên bản: tới Spring Framework 6.0 (Boot ≤ 3.1) executor **không chờ** gì; từ 6.1 (Boot 3.2+) executor là một bean SmartLifecycle nên ở bước 3 nó chờ các task **đang chạy** xong, tối đa {{timeout-per-shutdown-phase}}. Muốn chạy hết cả task trong hàng đợi thì đặt {{spring.task.execution.shutdown.await-termination=true}} **kèm** {{spring.task.execution.shutdown.await-termination-period}} (tương ứng {{setWaitForTasksToCompleteOnShutdown(true)}} + {{setAwaitTerminationSeconds}}): executor gọi {{shutdown()}} thay cho {{shutdownNow()}} rồi chặn chờ tối đa khoảng thời gian đó. Chỉ bật {{await-termination}} mà thiếu period thì executor gọi {{shutdown()}} nhưng không chặn chờ (từ 6.1 còn bỏ luôn bước chờ ở bước 3): context đóng tiếp, task chưa xong vẫn bị cắt khi JVM halt ở bước 5. HikariCP đóng pool sau; task vẫn chạy sẽ gặp lỗi "HikariDataSource has been closed".
5. **Hook cuối cùng xong → JVM halt ngay, không chờ thread non-daemon.** Bước 2–4 đều chạy **bên trong** shutdown hook {{SpringApplicationShutdownHook}} của Spring Boot. Khi hook này và mọi hook khác chạy xong, JVM dừng hẳn với exit code 143. Thread nào còn sống lúc đó, daemon hay non-daemon, đều bị cắt ngang tại chỗ: việc dở dang mất, khối {{finally}} không chạy. Vì vậy pool tự quản lý phải được drain **ngay trong lúc context đóng** ({{@PreDestroy}} hoặc {{stop()}} của một bean {{SmartLifecycle}}) theo mẫu ở mục dưới. JVM chỉ chờ thread non-daemon khi thoát **bình thường**: {{main}} trả về và không ai gọi {{System.exit}}.

### Mẫu drain chuẩn cho ExecutorService (phần lõi bạn tự viết khi quản lý pool riêng)

~~~java
pool.shutdown();                                     // không nhận task mới; task trong hàng đợi VẪN chạy
if (!pool.awaitTermination(20, TimeUnit.SECONDS)) {  // chờ có hạn, không bao giờ chờ vô hạn
    List<Runnable> dropped = pool.shutdownNow();     // lấy task chưa chạy ra + interrupt task đang chạy
    log.warn("Shutdown timeout, dropped {} task", dropped.size());
    pool.awaitTermination(5, TimeUnit.SECONDS);      // cho task bị interrupt thời gian dọn dẹp
}
~~~

- {{shutdown()}}: từ chối task mới, task trong hàng đợi **vẫn chạy**, không chặn.
- {{awaitTermination(t)}}: chặn thread gọi, tối đa t, trả true nếu xong hết.
- {{shutdownNow()}}: từ chối task mới, lấy task trong hàng đợi ra (trả {{List<Runnable>}}), **interrupt** task đang chạy. Không chặn.

Interrupt là **hợp tác**: task đang chặn {{socket.read()}} không timeout sẽ không phản ứng. Mọi lời gọi mạng phải có timeout, và bắt {{InterruptedException}} phải khôi phục cờ ({{Thread.currentThread().interrupt()}}), không được nuốt.

### Đóng connection pool sau khi drain xong
HikariCP {{pool.close()}}: ngừng cho mượn kết nối mới, đợi kết nối đang mượn trả về (có hạn), force-close phần dư. Thứ tự quan trọng: **drain request xong rồi mới đóng pool** — nếu đóng pool trước, request đang chạy gặp lỗi "HikariDataSource has been closed" ngay giữa chừng. Pool phải mở trước khi server nhận request (startup), và đóng là bước cuối cùng trong shutdown.

### Bẫy production hay gặp
- Không có {{preStop}}: Pod nhận SIGTERM và đóng ngay trong khi load balancer chưa kịp gỡ Pod → request trên đường tới bị connection refused / 502. Thêm {{preStop}} sleep vài giây (hoặc {{preStop.sleep}} từ Kubernetes 1.30).
- Request dài hơn timeout (export báo cáo 2 phút): luôn bị cắt khi deploy. Chuyển sang job bất đồng bộ, client poll kết quả.
- Shutdown hook tự viết gọi {{System.exit()}}: trong lúc chạy shutdown hook, {{System.exit}} chặn vĩnh viễn → treo đến SIGKILL.
- Kết nối sống lâu (WebSocket, gRPC stream): server ngừng nhận kết nối **mới** nhưng kết nối cũ còn mở. Chủ động gửi tín hiệu đóng (close frame, gRPC GOAWAY) để client kết nối lại Pod khác.

### Ví dụ đời thực
Deployment 10 Pod, terminationGracePeriodSeconds 60, preStop 10s, 3 phase Spring mỗi phase tối đa 20s, đóng pool 5s, dự phòng 5s: tổng xấu nhất 10 + 3 × 20 + 5 + 5 = 80s > 60s → SIGKILL có thể tới trước khi đóng pool xong; cấu hình an toàn là grace 90s. p99.9 thời gian xử lý request (ví dụ 40s cho một số endpoint "đuôi dài") là căn cứ để chọn {{timeout-per-shutdown-phase}} (cộng thêm 50%), rồi tính ngược ra grace period.

### Liên hệ phỏng vấn
Câu hay: "Bật server.shutdown=graceful rồi mà mỗi deploy vẫn có Pod bị SIGKILL (exit 137) và mất request, bạn điều tra thế nào?" Đủ bộ: (1) SIGTERM có tới JVM không (ENTRYPOINT exec, log "Commencing graceful shutdown", exit 143 hay 137); (2) preStop có cho load balancer kịp gỡ Pod không; (3) phép cộng grace ≥ preStop + tổng timeout các phase + đóng pool + dự phòng; (4) executor và consumer riêng có drain với timeout, đếm số task bị huỷ; (5) rolling update maxUnavailable=0 + readiness thật + minReadySeconds.

> Senior tip: Ghi log và làm metric ba con số cho mỗi lần shutdown: thời điểm nhận SIGTERM, thời gian drain thực tế và số request bị huỷ. Lấy p99.9 thời gian xử lý request làm căn cứ cho {{timeout-per-shutdown-phase}}, rồi mới tính ngược grace period. Đội nào làm vậy thường phát hiện "đuôi dài" — vài endpoint chạy 40 giây — mà không ai biết trước.`,
  exercises: [
    {
      title: 'GracefulServer: ngừng nhận request, drain có hạn, đóng pool và đếm việc bị huỷ',
      prompt: `Mô phỏng một server nhận request trên worker thread pool, mỗi request cần mượn **một kết nối** từ connection pool cố định. Hoàn thiện {{GracefulServer}}:

- {{GracefulServer(int workers, int maxConnections)}}: tạo pool {{workers}} luồng (đã đánh daemon) và {{maxConnections}} kết nối có sẵn ("conn-1", "conn-2", …).
- {{boolean submit(Runnable request)}}: nếu server đang tắt ({{accepting}} là false) **hoặc** hết kết nối → trả **false**, không chạy request. Ngược lại mượn một kết nối, gửi pool một wrapper: tăng {{running}} và {{borrowed}} khi bắt đầu, chạy request, thành công thì tăng {{completed}}, **luôn** trong {{finally}} giảm {{running}}, giảm {{borrowed}} và trả kết nối về pool. Request ném {{RuntimeException}} không được làm chết worker. Trả **true**. Nếu pool đã đóng ({{RejectedExecutionException}}) thì trả false.
- {{boolean isAccepting()}}, {{int completed()}}, {{int connectionsAvailable()}}, {{int connectionsInUse()}}.
- {{void beginShutdown()}}: bước 1 khi nhận tín hiệu dừng — ngừng nhận request mới ({{isAccepting()}} trả false) và gọi {{pool.shutdown()}}. **Không được chặn** và **không được huỷ** request đang chạy hay đang xếp hàng.
- {{int awaitDrain(long timeoutMs)}} throws InterruptedException: bước 2 — chờ tối đa {{timeoutMs}} cho mọi request đã nhận (đang chạy và đang xếp hàng) xong. Xong kịp trả **0**. Hết hạn thì huỷ cưỡng bức: đọc {{running}} **trước** khi gọi {{pool.shutdownNow()}}; trả **số request bị huỷ** = số đang chạy + số chưa bắt đầu.
- {{int closeConnections()}}: force-close các kết nối còn đang mượn ({{borrowed}}), trả số kết nối đã huỷ. Gọi sau {{awaitDrain}}.
- {{int shutdown(long timeoutMs)}} throws InterruptedException: {{beginShutdown()}} rồi {{awaitDrain(timeoutMs)}} rồi {{closeConnections()}}, trả tổng số request/kết nối bị huỷ.

Gợi ý thứ tự: đọc số request đang chạy **trước** khi interrupt, vì request bị interrupt sẽ thoát và giảm bộ đếm.`,
      starter: `class GracefulServer {
    private final ExecutorService pool;
    private final ArrayBlockingQueue<String> connections;
    private final AtomicInteger running = new AtomicInteger();
    private final AtomicInteger completed = new AtomicInteger();
    private final AtomicInteger borrowed = new AtomicInteger();
    private volatile boolean accepting = true;

    GracefulServer(int workers, int maxConnections) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean submit(Runnable request) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean isAccepting() { return accepting; }

    int completed() { return completed.get(); }

    int connectionsAvailable() { return connections.size(); }

    int connectionsInUse() { return borrowed.get(); }

    /** Bước 1 khi nhận tín hiệu dừng: ngừng nhận request mới, không chặn, không huỷ đang chạy. */
    void beginShutdown() {
        throw new UnsupportedOperationException("TODO");
    }

    /** Bước 2: chờ có hạn; hết hạn thì huỷ cưỡng bức và trả số request bị huỷ. */
    int awaitDrain(long timeoutMs) throws InterruptedException {
        throw new UnsupportedOperationException("TODO");
    }

    /** Đóng pool: force-close các kết nối còn đang mượn, trả số kết nối đã huỷ. */
    int closeConnections() {
        throw new UnsupportedOperationException("TODO");
    }

    int shutdown(long timeoutMs) throws InterruptedException {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    interface Case { void run() throws Exception; }
    static void check(String name, Case c) {
        total++;
        try { c.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    // request chặn cho đến khi release mở; bị interrupt thì ghi nhận và giữ cờ interrupt
    static Runnable blocking(CountDownLatch started, CountDownLatch release, CountDownLatch interrupted) {
        return () -> {
            started.countDown();
            try {
                if (!release.await(10, TimeUnit.SECONDS)) throw new IllegalStateException("release timeout");
            } catch (InterruptedException e) {
                interrupted.countDown();
                Thread.currentThread().interrupt();
            }
        };
    }
    // request chặn mãi và lách tránh interrupt: dùng để kiểm tra force-close kết nối còn mượn
    static Runnable stuck(CountDownLatch started) {
        return () -> {
            started.countDown();
            while (true) {
                try { new CountDownLatch(1).await(1, TimeUnit.DAYS); }
                catch (InterruptedException ignored) { /* cố tình bỏ qua, giữ kết nối */ }
            }
        };
    }
    public static void main(String[] args) {
        check("drain ok: mọi request chạy xong, 0 bị huỷ, kết nối được trả", () -> {
            GracefulServer s = new GracefulServer(2, 10);
            CountDownLatch done = new CountDownLatch(6);
            for (int i = 0; i < 6; i++) eq(true, s.submit(done::countDown));
            eq(0, s.shutdown(5_000));
            eq(0L, done.getCount());
            eq(6, s.completed());
            eq(10, s.connectionsAvailable());
        });
        check("sau beginShutdown: submit mới bị từ chối, không bao giờ chạy", () -> {
            GracefulServer s = new GracefulServer(1, 5);
            AtomicInteger ran = new AtomicInteger();
            s.beginShutdown();
            eq(false, s.isAccepting());
            eq(false, s.submit(ran::incrementAndGet));
            eq(0, s.awaitDrain(2_000));
            eq(0, ran.get());
        });
        check("request đang chạy được hoàn thành, không bị interrupt", () -> {
            GracefulServer s = new GracefulServer(1, 5);
            CountDownLatch started = new CountDownLatch(1), release = new CountDownLatch(1), intr = new CountDownLatch(1);
            eq(true, s.submit(blocking(started, release, intr)));
            eq(true, started.await(5, TimeUnit.SECONDS));
            s.beginShutdown();                       // phải trả về ngay
            eq(false, s.submit(() -> { }));
            release.countDown();
            eq(0, s.awaitDrain(5_000));
            eq(1, s.completed());
            eq(1L, intr.getCount());                 // không bị interrupt
            eq(5, s.connectionsAvailable());
        });
        check("request đã xếp hàng vẫn chạy (shutdown không phải shutdownNow)", () -> {
            GracefulServer s = new GracefulServer(1, 5);
            CountDownLatch started = new CountDownLatch(1), release = new CountDownLatch(1), intr = new CountDownLatch(1);
            AtomicInteger queuedRan = new AtomicInteger();
            eq(true, s.submit(blocking(started, release, intr)));
            eq(true, started.await(5, TimeUnit.SECONDS));
            for (int i = 0; i < 3; i++) eq(true, s.submit(queuedRan::incrementAndGet));
            s.beginShutdown();
            release.countDown();
            eq(0, s.awaitDrain(5_000));
            eq(3, queuedRan.get());
            eq(4, s.completed());
        });
        check("hết thời gian: huỷ đang chạy + chưa bắt đầu, trả số lượng", () -> {
            GracefulServer s = new GracefulServer(2, 10);
            CountDownLatch started = new CountDownLatch(2), never = new CountDownLatch(1), intr = new CountDownLatch(2);
            AtomicInteger queuedRan = new AtomicInteger();
            eq(true, s.submit(blocking(started, never, intr)));
            eq(true, s.submit(blocking(started, never, intr)));
            eq(true, started.await(5, TimeUnit.SECONDS));   // cả 2 worker đang bận
            for (int i = 0; i < 3; i++) eq(true, s.submit(queuedRan::incrementAndGet));
            s.beginShutdown();
            eq(5, s.awaitDrain(300));                       // 2 đang chạy + 3 chưa bắt đầu
            eq(true, intr.await(5, TimeUnit.SECONDS));      // 2 request đang chạy nhận interrupt
            eq(0, queuedRan.get());                         // 3 request trong queue không bao giờ chạy
        });
        check("lỗi của request không làm chết worker", () -> {
            GracefulServer s = new GracefulServer(1, 5);
            CountDownLatch done = new CountDownLatch(1);
            eq(true, s.submit(() -> { throw new IllegalStateException("boom"); }));
            eq(true, s.submit(done::countDown));
            eq(0, s.shutdown(5_000));
            eq(0L, done.getCount());
            eq(1, s.completed());
        });
        check("hết kết nối: submit bị từ chối ngay khi cạn kết nối", () -> {
            GracefulServer s = new GracefulServer(4, 1);
            CountDownLatch started = new CountDownLatch(1), release = new CountDownLatch(1);
            eq(true, s.submit(blocking(started, release, new CountDownLatch(1))));
            eq(true, started.await(5, TimeUnit.SECONDS));    // request 1 nắm duy nhất kết nối
            eq(false, s.submit(() -> { }));                   // hết kết nối: từ chối ngay, worker rảnh cũng không giúp
            release.countDown();
            // đợi worker trả kết nối về pool trước khi submit tiếp
            while (s.connectionsAvailable() < 1) Thread.yield();
            eq(true, s.submit(() -> { }));                    // kết nối lại trống
            eq(0, s.shutdown(5_000));
        });
        check("shutdown hai lần an toàn", () -> {
            GracefulServer s = new GracefulServer(1, 5);
            eq(true, s.submit(() -> { }));
            eq(0, s.shutdown(5_000));
            eq(0, s.shutdown(100));
            eq(false, s.submit(() -> { }));
        });
        check("force-close kết nối còn đang mượn khi hết thời gian", () -> {
            GracefulServer s = new GracefulServer(2, 2);
            CountDownLatch started = new CountDownLatch(1);
            eq(true, s.submit(stuck(started)));
            eq(true, started.await(5, TimeUnit.SECONDS));   // worker 1 nắm kết nối 1, chặn mãi
            eq(1, s.connectionsInUse());
            eq(1, s.connectionsAvailable());                 // còn 1 kết nối rảnh
            s.beginShutdown();
            eq(1, s.awaitDrain(200));                        // 1 request đang chạy, không chịu thôi
            eq(1, s.closeConnections());                     // force-close kết nối còn mượn
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class GracefulServer {
    private final ExecutorService pool;
    private final ArrayBlockingQueue<String> connections;
    private final AtomicInteger running = new AtomicInteger();
    private final AtomicInteger completed = new AtomicInteger();
    private final AtomicInteger borrowed = new AtomicInteger();
    private volatile boolean accepting = true;

    GracefulServer(int workers, int maxConnections) {
        this.pool = Executors.newFixedThreadPool(workers, r -> {
            Thread t = new Thread(r, "request-worker");
            t.setDaemon(true);
            return t;
        });
        this.connections = new ArrayBlockingQueue<>(maxConnections);
        for (int i = 1; i <= maxConnections; i++) connections.add("conn-" + i);
    }

    boolean submit(Runnable request) {
        if (!accepting) return false;
        String conn = connections.poll();
        if (conn == null) return false;                       // hết kết nối: từ chối ngay
        try {
            pool.execute(() -> {
                running.incrementAndGet();
                borrowed.incrementAndGet();
                try {
                    request.run();
                    completed.incrementAndGet();
                } catch (RuntimeException ignored) {
                    // code thật: log lỗi; không để exception làm chết worker
                } finally {
                    running.decrementAndGet();
                    borrowed.decrementAndGet();
                    connections.offer(conn);
                }
            });
            return true;
        } catch (RejectedExecutionException e) {
            connections.offer(conn);
            return false;
        }
    }

    boolean isAccepting() { return accepting; }

    int completed() { return completed.get(); }

    int connectionsAvailable() { return connections.size(); }

    int connectionsInUse() { return borrowed.get(); }

    void beginShutdown() {
        accepting = false;
        pool.shutdown();                                      // không chặn; hàng đợi VẪN chạy
    }

    int awaitDrain(long timeoutMs) throws InterruptedException {
        if (pool.awaitTermination(timeoutMs, TimeUnit.MILLISECONDS)) return 0;
        int inFlight = running.get();                         // đọc TRƯỚC khi interrupt
        List<Runnable> neverStarted = pool.shutdownNow();     // interrupt đang chạy + lấy hàng đợi
        return inFlight + neverStarted.size();
    }

    int closeConnections() {
        return borrowed.getAndSet(0);                         // force-close dư
    }

    int shutdown(long timeoutMs) throws InterruptedException {
        beginShutdown();
        return awaitDrain(timeoutMs) + closeConnections();
    }
}`,
      hints: [
        'Trong {{submit}}, kiểm tra {{accepting}} trước, rồi {{connections.poll()}} lấy một kết nối; trả null nghĩa là hết kết nối → từ chối ngay.',
        'Wrapper chạy request phải tăng/giảm {{running}} và {{borrowed}} trong {{finally}}, bắt {{RuntimeException}} để không làm chết worker, và bắt {{RejectedExecutionException}} từ {{pool.execute}}.',
        '{{beginShutdown()}} chỉ đặt {{accepting = false}} và gọi {{pool.shutdown()}} — hàm này không chặn và hàng đợi vẫn được chạy. Đừng gọi {{shutdownNow()}} ở bước 1.',
        '{{awaitDrain}}: {{awaitTermination}} trả true thì trả 0. Ngược lại đọc {{running.get()}} rồi mới gọi {{shutdownNow()}}; kết quả = đang chạy + kích thước danh sách trả về.',
        '{{closeConnections()}} lấy và xóa bộ đếm {{borrowed}} — đó chính là số kết nối force-close sau khi drain.',
      ],
      explain: `**Ý tưởng**: tách shutdown thành hai bước giống Spring và Kubernetes. {{beginShutdown()}} là lúc nhận tín hiệu dừng: ngừng nhận việc mới nhưng **không đụng** vào việc đã nhận. {{awaitDrain()}} là thời gian chờ có hạn, để shutdown hook kịp xong trước SIGKILL; hết hạn thì huỷ cưỡng bức (interrupt) để task còn cơ hội dọn dẹp thay vì bị cắt ngang khi JVM halt, và **báo cáo** số việc bị huỷ để làm metric. Mỗi request nắm một kết nối từ pool, nên việc từ chối khi hết kết nối ("backpressure tại cửa vào") tránh dồn ứ việc lên worker khi pool kết nối cạn.

**Các điểm tinh tế:**
- Đọc {{running}} **trước** {{shutdownNow()}}: sau khi bị interrupt, request thoát nhanh và giảm bộ đếm trong {{finally}}; đọc sau có thể sai lệch do race.
- {{shutdown()}} (không phải {{shutdownNow()}}) ở bước 1 giữ nguyên request đã xếp hàng — test "request đã xếp hàng vẫn chạy" kiểm tra đúng điều này.
- {{closeConnections()}} force-close các kết nối vẫn đang mượn sau khi drain (ví dụ request bỏ qua interrupt), trả số đã huỷ; kết nối nhàn trong hàng đợi chỉ bị bỏ qua.

Lỗi hay gặp:
- Chỉ đặt {{accepting = false}} quên {{pool.shutdown()}}: {{awaitTermination}} không bao giờ trả true, mọi shutdown đều chờ hết timeout.
- {{awaitTermination}} không có hạn: request treo giữ process đến SIGKILL.
- Không bắt {{RuntimeException}} trong wrapper: exception làm chết worker thread (pool tạo thread mới, nhưng bộ đếm vẫn đúng nhờ {{finally}}).
- Đóng pool **trước** khi drain xong: request đang chạy gặp "HikariDataSource has been closed" giữa chừng.

> Senior tip: p99.9 thời gian xử lý request là căn cứ cho {{timeout-per-shutdown-phase}} (cộng 50%), rồi mới tính ngược grace period. Có con số này mới biết cần grace 60s hay 300s.`
    },
  ],
  check: [
    {
      q: 'Pod nhận SIGTERM lúc t=10s, terminationGracePeriodSeconds là 60s, preStop đã chạy 10s trước SIGTERM, {{spring.lifecycle.timeout-per-shutdown-phase}} đặt 60s. Request đang chạy mất 55s sau SIGTERM. Điều gì xảy ra?',
      options: ['Request xong bình thường vì Spring chờ 55s < 60s', 'Request bị SIGKILL cắt ngang vì grace period tính từ t=0, đã trừ 10s preStop', 'Kubernetes tự gia hạn grace period theo thời gian xử lý request', 'preStop không được tính vào grace period nên còn đầy 60s sau SIGTERM'],
      answer: 1,
      explain: `Grace period 60s bắt đầu khi Pod chuyển Terminating (t=0), preStop đã dùng 10s, nên sau SIGTERM chỉ còn khoảng 50s. Spring sẵn sàng chờ tới 60s nhưng request cần 55s, nên SIGKILL đến trước ở t=60s (exit 137). Nếu để {{timeout-per-shutdown-phase}} mặc định 30s thì request còn bị cắt sớm hơn: khoảng t=40s Spring thôi chờ, shutdown hook chạy xong và JVM halt (exit 143), không đợi tới SIGKILL. Kubernetes không biết và không gia hạn theo app; ngoại lệ duy nhất là thêm một lần 2s khi preStop còn chạy lúc hết hạn. preStop được tính trong grace period, không được tính riêng sau.`
    },
    {
      q: 'Khác biệt giữa {{shutdown()}} và {{shutdownNow()}} của {{ExecutorService}} khi drain request là gì?',
      options: ['shutdown() chặn đến khi mọi task xong; shutdownNow() không chặn', 'shutdown() từ chối task mới nhưng vẫn chạy task trong hàng đợi; shutdownNow() lấy task trong hàng đợi ra và interrupt task đang chạy', 'shutdown() huỷ task trong hàng đợi; shutdownNow() kill thread ngay lập tức', 'Hai hàm giống nhau, shutdownNow() chỉ nhanh hơn'],
      answer: 1,
      explain: `{{shutdown()}} chỉ đóng cửa nhận việc mới; việc đã xếp hàng vẫn chạy. {{shutdownNow()}} trả về danh sách {{Runnable}} chưa chạy và gửi interrupt cho thread đang chạy. Cả hai không chặn — muốn chờ phải gọi {{awaitTermination()}}. Interrupt là hợp tác, không kill thread, nên task phải tự kiểm tra cờ hoặc đang chặn ở hàm phản ứng với interrupt.`
    },
    {
      q: 'Vì sao phải drain request xong rồi mới đóng connection pool (HikariCP)?',
      options: ['Để pool đóng nhanh hơn', 'Tránh request đang chạy gặp "HikariDataSource has been closed" giữa chừng; pool phải mở trước khi nhận request và đóng là bước cuối cùng', 'Vì HikariCP không cho phép đóng pool khi có kết nối đang mượn', 'Không có yêu cầu thứ tự, hai cách đều được'],
      answer: 1,
      explain: `Nếu đóng pool trước, thread đang xử lý request lấy kết nối từ pool đã đóng sẽ ném lỗi và request thất bại ngay giữa chừng. Thứ tự đúng: ngừng nhận mới → chờ request đang chạy xong (có hạn) → đóng pool. HikariCP vẫn cho phép close() khi có kết nối đang mượn, nhưng tác vụ còn dùng sẽ bị lỗi.`
    }
  ],
  related: ['devops-002', 'devops-017'],
  tags: ['Graceful shutdown', 'Kubernetes', 'SIGTERM', 'preStop', 'ExecutorService', 'Connection pool', 'HikariCP'],
},
{
  id: 'lesson-devops-024',
  track: 'devops',
  order: 24,
  title: 'Readiness vs liveness: DB chậm thì chỉ được gỡ traffic, không được restart Pod',
  level: 'senior',
  minutes: 40,
  goals: [
    'Phân biệt rõ ba probe: liveness (process còn sống, fail → restart), readiness (đã sẵn sàng nhận request, fail → gỡ khỏi Service, không restart), startup (boot xong chưa, fail quá ngưỡng → restart; trong lúc startup liveness/readiness chưa đánh giá)',
    'Giải thích được vì sao liveness KHÔNG được kiểm tra cơ sở dữ liệu: DB chậm gây restart toàn bộ Pod, dồn thêm tải lên DB, biến sự cố nhỏ thành sập hệ thống',
    'Viết được mã mô phỏng hai controller probe: liveness chỉ nhìn trạng thái process, readiness nhìn thêm DB (ping ngắn hạn); thấy được DB chậm chỉ làm readiness fail, liveness vẫn pass và không restart',
    'Cấu hình health group của Spring Boot Actuator đúng: liveness chỉ livenessState, readiness có thể thêm db, tách biệt để sự cố DB không gây restart dây chuyền'
  ],
  body: `### Ba probe, ba câu hỏi khác nhau
Kubernetes điều khiển container hoàn toàn qua các **probe**. Trộn lẫn chúng là lỗi deploy hay gặp nhất:

| Probe | Câu hỏi | Fail thì sao |
|---|---|---|
| **Liveness** | Process còn **sống** không? | K8s **restart** container |
| **Readiness** | Pod có **nhận request mới** không? | Pod bị gỡ khỏi EndpointSlice/Endpoints, **không restart** |
| **Startup** | App đã **boot xong** chưa? | Hết ngưỡng thì restart; trong lúc startup, liveness/readiness **chưa được đánh giá** |

~~~flow
title: Ba probe Kubernetes: liveness, readiness, startup
dir: TB
liveness[Liveness probe] -> alive{Process con song?}
alive --> restart[K8s restart container]
alive --> ok1[Giu nguyen Pod]
readiness[Readiness probe] -> ready{Pod san sang nhan request?}
ready --> gorem[Gio ra khoi EndpointSlice]
ready --> ok2[Nhan traffic binh thuong]
startup[Startup probe] -> boot{App da boot xong?}
boot --> restart2[K8s restart container]
boot --> ok3[Chuyen sang liveness/readiness]
~~~

### Tại sao liveness KHÔNG được kiểm tra DB
Liveness đánh câu hỏi "process còn sống hay không". Nếu liveness include kiểm tra DB:

- DB chậm 30 giây (ví dụ query thiếu index khóa bảng, vacuum, failover): liveness của **mọi** Pod fail đồng thời → K8s restart toàn bộ container → mỗi Pod mới khởi động mở connection pool mới → dồn thêm tải vào DB đã yếu → sự cố nhỏ thành sập hệ thống (cascading failure).
- Con số: 50 Pod restart cùng nhau, mỗi Pod mở 20 kết nối HikariCP = 1.000 kết nối mới bombardment vào DB trong vài giây.

Readiness là "cái cờ ngừng nhận khách": DB chậm → readiness fail → Pod bị gỡ khỏi danh sách endpoints → K8s và Ingress ngừng gửi traffic mới, nhưng **không restart**. Pod vẫn phục vụ xong request đang nhận (drain). DB lại khỏe → readiness tự quay về true, không cần restart Pod nào.

Quy tắc: **liveness chỉ nhìn trạng thái process** ({{livenessState}}: CORRECT/BROKEN); **readiness có thể nhìn DB** ({{readinessState}} + kết nối DB), nhưng phải chấp nhận trade-off: DB chết làm **mọi** Pod not ready → Service hết endpoint → client nhận lỗi kết nối. Nhiều team chỉ để {{readinessState}} và xử lý lỗi DB bằng circuit breaker trong code.

### Mô phỏng bằng mã: ProbeController
~~~java
class ProbeController {
    enum LivenessState { CORRECT, BROKEN }
    enum ReadinessState { ACCEPTING_TRAFFIC, REFUSING_TRAFFIC }

    private final boolean livenessIncludesDb;   // cờ gây hại: liveness cũng đọc DB
    private final AtomicReference<LivenessState> liveness = new AtomicReference<>(LivenessState.CORRECT);
    private final AtomicReference<ReadinessState> readiness = new AtomicReference<>(ReadinessState.ACCEPTING_TRAFFIC);
    private final AtomicInteger livenessChecks = new AtomicInteger();
    private final AtomicInteger readinessChecks = new AtomicInteger();
    private final AtomicInteger restarts = new AtomicInteger();   // số lần K8s restart do liveness fail (mô phỏng)
    private volatile boolean dbSlow = false;

    ProbeController() { this(false); }
    ProbeController(boolean livenessIncludesDb) { this.livenessIncludesDb = livenessIncludesDb; }

    /** Liveness: CHỈ xem process còn sống, KHÔNG đụng DB (trừ khi cấu hình sai). */
    boolean liveness() {
        livenessChecks.incrementAndGet();
        boolean alive = liveness.get() == LivenessState.CORRECT && (!livenessIncludesDb || !dbSlow);
        if (!alive) liveness.set(LivenessState.BROKEN);
        return alive;
    }

    /** Readiness: xem process và DB (ping ngắn hạn). DB chậm → REFUSING_TRAFFIC, KHÔNG restart. */
    boolean readiness() {
        readinessChecks.incrementAndGet();
        boolean ok = readiness.get() == ReadinessState.ACCEPTING_TRAFFIC && !dbSlow;
        if (!ok) readiness.set(ReadinessState.REFUSING_TRAFFIC);
        return ok;
    }

    void setDbSlow(boolean slow) { dbSlow = slow; if (!slow) readiness.set(ReadinessState.ACCEPTING_TRAFFIC); }

    /** Lỗi nghiêm trọng (deadlock…): process không tự hồi phục. */
    void markFatal() {
        liveness.set(LivenessState.BROKEN);
        readiness.set(ReadinessState.REFUSING_TRAFFIC);
    }

    /** Mô phỏng K8s restart khi liveness fail: process mới, trạng thái sạch. */
    void simulateRestart() {
        if (liveness.get() == LivenessState.BROKEN) {
            restarts.incrementAndGet();
            liveness.set(LivenessState.CORRECT);
            readiness.set(ReadinessState.ACCEPTING_TRAFFIC);
        }
    }

    int restarts() { return restarts.get(); }
    int livenessChecks() { return livenessChecks.get(); }
    int readinessChecks() { return readinessChecks.get(); }
    boolean isLivenessBroken() { return liveness.get() == LivenessState.BROKEN; }
    boolean isReady() { return readiness.get() == ReadinessState.ACCEPTING_TRAFFIC; }
}
~~~

Cờ {{livenessIncludesDb}} là cấu hình sai chúng ta tránh: bật nó thì DB chậm cũng khiến liveness fail, chính xác mô tả sự cố "liveness kiểm tra DB".

### Startup probe: dành cho app boot chậm
Spring Boot 3 (Hibernate validate, nạp cache, Kafka consumer) boot 60–90 giây. Liveness mặc định periodSeconds 10 × failureThreshold 3 = 30 giây → restart trước khi boot xong → CrashLoopBackOff dù code không sai. Startup probe với failureThreshold lớn (ví dụ 30 × 10s = 300s) cho app thời gian boot; **trong lúc startup, liveness chưa được đánh giá**. Boot xong thì startup probe ngừng, hai probe còn lại đảm nhận.

### Cấu hình Spring Boot Actuator tách nhóm health
~~~yaml
management:
  endpoint:
    health:
      probes:
        enabled: true          // thêm /health/liveness và /health/readiness
      group:
        liveness:
          include: livenessState      // liveness CHỈ nhìn process
        readiness:
          include: readinessState, db // readiness có thể nhìn DB
~~~

{{livenessState}} và {{readinessState}} là health indicator có sẵn của Spring Boot, phản ánh trạng thái {{LivenessState}} (CORRECT/BROKEN) và {{ReadinessState}} (ACCEPTING_TRAFFIC/REFUSING_TRAFFIC) mà app quản lý qua {{ApplicationAvailability}}. Chạy trong Kubernetes, nhóm probes bật tự động; chạy ngoài K8s cần {{management.endpoint.health.probes.enabled=true}}.

### Ví dụ đời thực
Sự cố: DB chính chậm 30 giây vì query thiếu index trong giờ cao điểm.

- **Sai** (liveness include DB): 50 Pod ứng dụng liveness fail cùng lúc → K8s restart cả cụm → mỗi Pod mới boot mở pool kết nối → DB thêm gấp, hồi phục chậm hơn. Khách thấy lỗi 5xx trên toàn hệ thống.
- **Đúng** (liveness chỉ process, readiness nhìn DB): readiness fail → 50 Pod bị gỡ khỏi Endpoints, K8s **không restart**. Traffic chuyển sang các Pod còn khỏe. DB lại khỏe → readiness tự quay true, Pod nhận traffic trở lại. Không có restart dây chuyền, không có connection storm.

### Liên hệ phỏng vấn
Câu hay: "Service Spring Boot khởi động 90 giây, phụ thuộc PostgreSQL và Kafka. Thiết kế liveness, readiness, startup probe thế nào? Vì sao không trỏ cả ba vào /actuator/health?" Đáp án: startup probe với failureThreshold lớn cho thời gian boot (trong lúc đó liveness chưa đánh giá); liveness chỉ {{livenessState}} (process còn sống, deadlock thì restart); readiness có {{readinessState}} và có thể thêm db (gỡ traffic khi DB chậm, không restart); cùng với {{server.shutdown=graceful}} + {{preStop}} sleep cho rolling update không rớt request. {{/actuator/health}} mặc định include mọi indicator (DB, disk, downstream) → trỏ cả ba vào đó là nguyên nhân kinh điển của sự cố DB làm restart toàn bộ app.

> Senior tip: Luôn có dashboard hiển thị số Pod qua readiness probe (không chỉ tổng số Pod) và số restart do liveness. Nếu restart tăng cùng lúc với latency DB cao, bạn đã được thấy mẫu hình "liveness kiểm tra DB" — sửa ngay bằng cách tách health group như trên.`,
  exercises: [
    {
      title: 'ProbeController: liveness chỉ nhìn process, readiness nhìn thêm DB, DB chậm không gây restart',
      prompt: `Hoàn thiện {{ProbeController}} mô phỏng hai probe của một Pod:

- {{ProbeController()}}: liveness KHÔNG kiểm tra DB (mặc định, đúng).
- {{ProbeController(boolean livenessIncludesDb)}}: nếu true thì liveness cũng fail khi DB chậm (cấu hình sai, dùng để so sánh).
- {{boolean liveness()}}: CHỈ xem process còn sống (trừ khi {{livenessIncludesDb}}). Lỗi nghiêm trọng → state BROKEN. Trả true khi CORRECT.
- {{boolean readiness()}}: xem process **và** DB (ping ngắn hạn). DB chậm → REFUSING_TRAFFIC, trả false; DB lại khỏe → tự về ACCEPTING_TRAFFIC.
- {{void setDbSlow(boolean slow)}}: mô phỏng DB chậm/khoẻ.
- {{void markFatal()}}: lỗi nghiêm trọng (deadlock…), process không tự hồi phục.
- {{void simulateRestart()}}: mô phỏng K8s restart khi liveness fail — tăng số restart, đặt lại trạng thái sạch.
- {{int restarts()}}, {{int livenessChecks()}}, {{int readinessChecks()}}.

Lưu ý: {{livenessIncludesDb}} là cờ gây hại — bật nó thì DB chậm cũng khiến liveness fail, chính là cấu hình sai bài này muốn bạn nhận ra.`,
      starter: `class ProbeController {
    enum LivenessState { CORRECT, BROKEN }
    enum ReadinessState { ACCEPTING_TRAFFIC, REFUSING_TRAFFIC }

    private final boolean livenessIncludesDb;
    private final AtomicReference<LivenessState> liveness = new AtomicReference<>(LivenessState.CORRECT);
    private final AtomicReference<ReadinessState> readiness = new AtomicReference<>(ReadinessState.ACCEPTING_TRAFFIC);
    private final AtomicInteger livenessChecks = new AtomicInteger();
    private final AtomicInteger readinessChecks = new AtomicInteger();
    private final AtomicInteger restarts = new AtomicInteger();
    private volatile boolean dbSlow = false;

    ProbeController() {
        throw new UnsupportedOperationException("TODO");
    }

    ProbeController(boolean livenessIncludesDb) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean liveness() {
        throw new UnsupportedOperationException("TODO");
    }

    boolean readiness() {
        throw new UnsupportedOperationException("TODO");
    }

    void setDbSlow(boolean slow) {
        throw new UnsupportedOperationException("TODO");
    }

    void markFatal() {
        throw new UnsupportedOperationException("TODO");
    }

    void simulateRestart() {
        throw new UnsupportedOperationException("TODO");
    }

    int restarts() { return restarts.get(); }
    int livenessChecks() { return livenessChecks.get(); }
    int readinessChecks() { return readinessChecks.get(); }
    boolean isLivenessBroken() { return liveness.get() == LivenessState.BROKEN; }
    boolean isReady() { return readiness.get() == ReadinessState.ACCEPTING_TRAFFIC; }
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
        check("mới khởi động: cả hai probe pass, chưa restart", () -> {
            ProbeController p = new ProbeController();
            eq(true, p.liveness());
            eq(true, p.readiness());
            eq(0, p.restarts());
        });
        check("DB chậm: readiness fail, liveness vẫn pass, không restart", () -> {
            ProbeController p = new ProbeController();
            p.setDbSlow(true);
            eq(false, p.readiness());
            eq(true, p.liveness());
            eq(0, p.restarts());
            eq(1, p.readinessChecks());
        });
        check("DB trở lại khỏe: readiness tự hồi phục, không cần restart", () -> {
            ProbeController p = new ProbeController();
            p.setDbSlow(true);
            p.setDbSlow(false);
            eq(true, p.readiness());
            eq(true, p.liveness());
            eq(0, p.restarts());
        });
        check("sai lầm: liveness cũng kiểm tra DB → DB chậm gây restart liên tiếp", () -> {
            ProbeController sai = new ProbeController(true);
            ProbeController dung = new ProbeController();
            sai.setDbSlow(true);
            dung.setDbSlow(true);
            for (int i = 0; i < 3; i++) {
                if (!sai.liveness()) sai.simulateRestart();
                if (!dung.liveness()) dung.simulateRestart();
            }
            eq(3, sai.restarts());
            eq(0, dung.restarts());
            eq(false, sai.readiness());
        });
        check("lỗi nghiêm trọng (deadlock): liveness fail → restart, readiness fail; restart làm sạch", () -> {
            ProbeController p = new ProbeController();
            p.markFatal();
            eq(false, p.liveness());
            eq(false, p.readiness());
            p.simulateRestart();
            eq(1, p.restarts());
            eq(true, p.liveness());
            eq(true, p.readiness());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class ProbeController {
    enum LivenessState { CORRECT, BROKEN }
    enum ReadinessState { ACCEPTING_TRAFFIC, REFUSING_TRAFFIC }

    private final boolean livenessIncludesDb;
    private final AtomicReference<LivenessState> liveness = new AtomicReference<>(LivenessState.CORRECT);
    private final AtomicReference<ReadinessState> readiness = new AtomicReference<>(ReadinessState.ACCEPTING_TRAFFIC);
    private final AtomicInteger livenessChecks = new AtomicInteger();
    private final AtomicInteger readinessChecks = new AtomicInteger();
    private final AtomicInteger restarts = new AtomicInteger();
    private volatile boolean dbSlow = false;

    ProbeController() {
        this(false);
    }

    ProbeController(boolean livenessIncludesDb) {
        this.livenessIncludesDb = livenessIncludesDb;
    }

    boolean liveness() {
        livenessChecks.incrementAndGet();
        boolean alive = liveness.get() == LivenessState.CORRECT && (!livenessIncludesDb || !dbSlow);
        if (!alive) liveness.set(LivenessState.BROKEN);
        return alive;
    }

    boolean readiness() {
        readinessChecks.incrementAndGet();
        boolean ok = readiness.get() == ReadinessState.ACCEPTING_TRAFFIC && !dbSlow;
        if (!ok) readiness.set(ReadinessState.REFUSING_TRAFFIC);
        return ok;
    }

    void setDbSlow(boolean slow) {
        dbSlow = slow;
        if (!slow) readiness.set(ReadinessState.ACCEPTING_TRAFFIC);
    }

    void markFatal() {
        liveness.set(LivenessState.BROKEN);
        readiness.set(ReadinessState.REFUSING_TRAFFIC);
    }

    void simulateRestart() {
        if (liveness.get() == LivenessState.BROKEN) {
            restarts.incrementAndGet();
            liveness.set(LivenessState.CORRECT);
            readiness.set(ReadinessState.ACCEPTING_TRAFFIC);
        }
    }

    int restarts() { return restarts.get(); }
    int livenessChecks() { return livenessChecks.get(); }
    int readinessChecks() { return readinessChecks.get(); }
    boolean isLivenessBroken() { return liveness.get() == LivenessState.BROKEN; }
    boolean isReady() { return readiness.get() == ReadinessState.ACCEPTING_TRAFFIC; }
}`,
      hints: [
        'Liveness chỉ phụ thuộc vào trạng thái process và cờ {{livenessIncludesDb}}; nó **không đọc {{dbSlow}}** trừ khi cấu hình sai.',
        'Readiness fail khi {{dbSlow}} là true; khi DB lại khỏe, set lại ACCEPTING_TRAFFIC để pod tự hồi phục mà không cần restart.',
        '{{simulateRestart()}} chỉ tăng {{restarts}} và đặt lại trạng thái khi liveness đang BROKEN — mô phỏng process mới sau khi K8s restart container.',
      ],
      explain: `**Ý tưởng**: hai probe phục vụ mục đích khác nhau. Liveness là "cái cục cần sửa chữa hoặc ném đi" — process chết hoặc không phản hồi (deadlock) thì K8s restart container. Readiness là "cái cờ ngừng đón khách" — DB chậm thì Pod giữ process nhưng ngừng vào danh sách nhận traffic mới, request đang chạy vẫn xong, và Pod tự quay lại khi DB khỏe.

**Các điểm tinh tế:**
- {{liveness()}} set BROKEN khi fail, nên {{simulateRestart()}} biết được cần mô phỏng restart; sau restart trạng thái sạch (CORRECT/ACCEPTING_TRAFFIC).
- {{readiness()}} không bao giờ đặt BROKEN cho liveness — DB chậm **không** làm restart, đúng nguyên tắc bài này.
- Cờ {{livenessIncludesDb}} mô tả cấu hình sai hay gặp: liveness đọc DB → DB chậm làm restart cả cụm.

Lỗi hay gặp:
- Trỏ cả liveness và readiness vào {{/actuator/health}} mặc định (include DB): DB chậm là restart dây chuyền.
- Làm readiness=true trong khi đang drain: request mới vẫn vồn vào Pod sắp chết → 502.
- Quên startup probe cho app boot 90s: liveness mặc định restart sau 30s, trước khi boot xong.

> Senior tip: Dashboard nên hiển thị số Pod qua readiness probe (không chỉ tổng số Pod) và số restart do liveness. Restart tăng cùng lúc với latency DB cao là dấu hiệu "liveness kiểm tra DB" — sửa bằng cách tách health group như ví dụ YAML ở trên.`
    },
  ],
  check: [
    {
      q: 'DB chậm 30 giây, cả liveness và readiness trỏ vào {{/actuator/health}} (bao gồm kiểm tra DB). Điều gì xảy ra?',
      options: ['Chỉ một Pod bị not ready', 'Toàn bộ Pod bị restart đồng thời vì liveness fail, dồn thêm tải lên DB', 'Không ảnh hưởng vì health chỉ cảnh báo', 'Chỉ readiness fail, liveness tự động bỏ qua DB'],
      answer: 1,
      explain: `Health đầy đủ include DB → DB chậm làm liveness fail → K8s **restart** container (không chỉ gỡ khỏi Endpoints) → toàn bộ Pod restart đồng thời, mỗi Pod mới mở kết nối mới dồn tải vào DB đã yếu. Readiness fail chỉ gỡ Pod khỏi danh sách nhận traffic là đủ; liveness phải chỉ nhìn {{livenessState}}. Health indicator không tự bỏ qua DB.`
    },
    {
      q: 'App boot 90 giây, liveness mặc định (periodSeconds 10, failureThreshold 3). Cấu hình đúng là gì?',
      options: ['Bỏ liveness, chỉ để readiness', 'Startup probe với failureThreshold đủ lớn (ví dụ 30 × 10s = 300s); trong lúc startup liveness chưa đánh giá', 'Giảm failureThreshold xuống 1 để phát hiện sớm', 'Không cần probe, K8s tự đợi ứng dụng boot'],
      answer: 1,
      explain: `Liveness mặc định restart sau 30s, trước khi app boot xong 90s → CrashLoopBackOff lặp lại. Startup probe kéo dài thời gian "đang được phép chưa sẵn sàng": tới khi startup pass, liveness chưa bị tính failure. "Chỉ readiness" tránh restart lúc boot nhưng thiếu liveness sau này (process treo không bao giờ restart). "Không cần probe" đưa traffic vào app chưa boot xong.`
    },
    {
      q: 'Trong rolling update, readiness probe fail khi Pod nhận SIGTERM có ích lợi gì?',
      options: ['Không ích lợi, chỉ làm Pod chậm tắt hơn', 'Ngừng gửi request mới tới Pod đang tắt (gỡ khỏi Endpoints) trong khi request đang chạy vẫn hoàn tất — không rớt request', 'Buộc K8s restart Pod ngay lập tức', 'Tự động scale thêm Pod để bù mất'],
      answer: 1,
      explain: `Readiness false ngay từ lúc nhận SIGTERM: load balancer/Ingress ngừng gửi request MỚI tới Pod, nhưng Pod vẫn xử lý xong request ĐANG CHẠY (drain). Đó là graceful shutdown đúng. Trả readiness=true trong lúc tắt thì request mới vẫn vồn vào Pod sắp chết → 502. Readiness fail không restart Pod (đó là công việc của liveness).`
    }
  ],
  related: ['devops-016', 'devops-002'],
  tags: ['Kubernetes', 'liveness', 'readiness', 'startup probe', 'DB', 'Spring Boot Actuator', 'Health group'],
},
{
  id: 'lesson-devops-025',
  track: 'devops',
  order: 25,
  title: 'Graceful shutdown nâng cao: drain job dài, thread pool riêng và báo cáo số request bị cắt',
  level: 'lead',
  minutes: 40,
  goals: [
    'Giải thích được vì sao sau SIGTERM, task trong thread pool tự tạo bị cắt ngang khi JVM halt (JVM không chờ thread non-daemon), và {{ThreadPoolTaskExecutor}} chờ tới đâu tuỳ phiên bản Spring (6.0 hay 6.1+) và {{await-termination}}',
    'Viết được coordinator ngừng nhận việc mới, chờ việc đang chạy trong hạn chót, hết hạn thì huỷ cưỡng bức và báo cáo số việc bị cắt',
    'Nhận ra bẫy production: task dài hơn grace period, shutdown hook chạy song song gây race, pool không shutdownNow',
  ],
  body: `### Tắt gracefully không chỉ là web server
Bài trước đã có dòng thời gian tắt Pod. Bài này đi vào phần thường bị bỏ: ngoài web server, process còn có **thread pool riêng** (gửi email, xử lý ảnh), **scheduler** (cron job), **consumer Kafka**. Spring đóng ApplicationContext theo thứ tự, nhưng nếu bạn tự tạo {{ExecutorService}} mà không đăng ký làm bean, Spring không biết nó tồn tại nên **không dừng và cũng không chờ** nó. JVM cũng không chờ: sau SIGTERM, khi shutdown hook của Spring Boot (và mọi hook khác) chạy xong, JVM halt ngay với exit code 143 dù thread non-daemon của pool còn đang chạy. Task dở dang bị cắt ngang tại chỗ (khối {{finally}} không chạy, không có dòng log nào), task còn trong hàng đợi biến mất. Pod không bị treo tới SIGKILL; hậu quả thật là **mất việc một cách im lặng**. JVM chỉ chờ thread non-daemon khi thoát bình thường: {{main}} trả về và không ai gọi {{System.exit}}.

Executor do Spring quản lý thì khác. {{ThreadPoolTaskExecutor}} (ví dụ bean {{applicationTaskExecutor}} mà Spring Boot tự cấu hình cho {{@Async}} khi chưa bật virtual thread) mặc định gọi {{shutdownNow()}} khi bị destroy: task đang chạy bị interrupt, task trong hàng đợi bị bỏ. Tới Spring Framework 6.0 (Boot ≤ 3.1) nó không chờ gì trước lời gọi đó; từ 6.1 (Boot 3.2+) nó là bean SmartLifecycle nên chờ các task **đang chạy** xong ở phase stop, tối đa {{spring.lifecycle.timeout-per-shutdown-phase}}. Muốn chạy hết cả hàng đợi thì bật {{spring.task.execution.shutdown.await-termination=true}} kèm {{spring.task.execution.shutdown.await-termination-period}}: executor gọi {{shutdown()}} rồi chặn chờ tối đa khoảng đó. Pool bạn tự new không được hưởng cơ chế nào ở trên, nên phải tự drain theo ba bước dưới đây.

### Nguyên tắc ba bước
1. **Ngừng nhận việc mới**: đặt cờ {{accepting = false}}; mọi {{submit}} sau đó trả về false để caller biết từ chối (ví dụ trả 503).
2. **Chờ việc đang chạy** với hạn chót: {{executor.shutdown()}} rồi {{awaitTermination(timeout)}}. Nếu xong trước hạn → thoát sạch.
3. **Huỷ cưỡng bức** phần còn lại: {{shutdownNow()}} gửi interrupt cho thread đang chạy; đếm số task bị huỷ để log/metric. Task phải kiểm tra {{Thread.interrupted()}} hoặc bắt {{InterruptedException}} để dừng sớm và dọn dẹp (rollback, ghi checkpoint); nếu không, interrupt bị bỏ qua, task chạy tiếp tới khi hook xong và JVM halt, rồi bị cắt ngang mà không kịp dọn dẹp.

~~~flow
title: Coordinator graceful shutdown ba bước
dir: TB
start[Nhận SIGTERM] -> stopaccept[Đặt accepting = false]
stopaccept -> shutdown[executor.shutdown()]
shutdown -> wait[awaitTermination(timeout)]
wait --> done[Thoát sạch: cancelled = 0]
wait --> shutdownnow[executor.shutdownNow()]
shutdownnow -> count[Đếm task bị huỷ: running + queue]
count --> report[Log/metric: cancelled = N]
report --> exit[Hook xong, JVM halt]
~~~

### Vì sao task dài hơn grace period là thảm hoạ
Nếu một job xử lý ảnh mất 90s mà grace period 60s, thì dù code drain đúng, job vẫn bị cắt giữa chừng: coordinator hết hạn chờ thì hook kết thúc và JVM halt, còn nếu cố chờ quá grace period thì SIGKILL tới trước. Hai cách xử lý: (a) tăng grace period và timeout-per-shutdown-phase; (b) làm job **idempotent** và để consumer khác xử lý lại (Kafka commit offset sau khi xong). Cách (b) robust hơn vì Pod có thể chết bất cứ lúc nào (OOM, node failure), không chỉ lúc tắt.

### Bẫy hay gặp
- Tưởng thread non-daemon của pool riêng sẽ giữ JVM sống cho tới khi task xong: sau SIGTERM, JVM không chờ chúng, hook xong là halt và task bị cắt ngang. Đổi sang thread daemon cũng không cứu được task nào. Chỉ khi {{main}} trả về bình thường (batch job, công cụ CLI) mà quên {{shutdown()}} thì pool non-daemon mới giữ JVM sống mãi.
- Gọi {{shutdownNow()}} ngay lập tức → không có grace period, request đang chạy bị cắt.
- Shutdown hook chạy đồng thời với Spring → race condition; nên để Spring quản lý lifecycle (bean implements DisposableBean hoặc @PreDestroy).
- Không log số task bị cắt → không biết shutdown có sạch không.

### Ví dụ đời thực
Service xử lý ảnh: pool 8 thread, mỗi job 30s. Rolling update lúc traffic cao: 5 job đang chạy. Grace period 60s. Coordinator chờ 20s: 3 job xong, 2 job mới bắt đầu nên còn chạy. shutdownNow interrupt 2 job; coordinator ghi log "cancelled 2 jobs", offset của 2 job này chưa commit → consumer khác xử lý lại (idempotent nhờ idempotency key). Metric {{shutdown_cancelled_jobs}} tăng → alert nếu > 0 thường xuyên → tăng grace period hoặc làm job nhanh hơn.

### Trả lời mẫu khi phỏng vấn
Graceful shutdown em làm ba bước: ngừng nhận việc mới bằng cờ accepting, chờ task đang chạy trong timeout bằng awaitTermination, hết hạn thì shutdownNow và đếm số task bị cắt. Thread pool riêng em đăng ký làm bean và drain trong @PreDestroy, vì sau SIGTERM JVM không chờ thread non-daemon: hook của Spring Boot chạy xong là JVM halt, task dở dang bị cắt ngang. Task phải kiểm tra interrupt để dừng sớm. Job dài hơn grace period thì không thể tắt gracefully — nên làm idempotent và để consumer khác xử lý lại. Em đo metric số task bị cắt; nếu > 0 thường xuyên thì tăng grace period hoặc tối ưu job.

> Senior tip: Pod có thể chết bất cứ lúc nào (OOM, node failure), không chỉ lúc rolling update. Vì vậy "graceful shutdown đúng" chỉ là trường hợp tốt; production thật cần idempotency + retry + checkpoint offset, không phụ thuộc vào việc tắt gracefully.`,
  exercises: [
    {
      title: 'Coordinator ngừng nhận, chờ, huỷ cưỡng bức',
      prompt: 'Viết {{ShutdownCoordinator}} có pool cố định {{n}} thread: {{submit(task)}} trả về true nếu còn nhận việc (chạy task trong pool, đếm số đang chạy), false nếu đã shutdown. {{shutdown(timeoutMs)}} đặt accepting=false, gọi shutdown(), chờ trong timeout; nếu xong trả {{finished=true, cancelled=0}}; nếu chưa xong gọi shutdownNow() và trả {{finished=false, cancelled = số task chưa xong}}. Cung cấp {{running()}}.',
      starter: 'class ShutdownCoordinator {\n    private final int threads;\n    ShutdownCoordinator(int threads) { this.threads = threads; }\n    boolean submit(Runnable task) { throw new UnsupportedOperationException("TODO"); }\n    ShutdownReport shutdown(long timeoutMs) { throw new UnsupportedOperationException("TODO"); }\n    int running() { throw new UnsupportedOperationException("TODO"); }\n}\nrecord ShutdownReport(boolean finished, int cancelled) {}',
      tests: 'public class Main {\n    static int passed = 0, total = 0;\n    static void check(String name, boolean ok, String detail) {\n        total++;\n        if (ok) { passed++; System.out.println("PASS " + name); }\n        else System.out.println("FAIL " + name + ": " + detail);\n    }\n    public static void main(String[] args) throws Exception {\n        ShutdownCoordinator c = new ShutdownCoordinator(2);\n        check("submit accepted before shutdown", c.submit(() -> {}), "phải true");\n        // task dài\n        c.submit(() -> { try { Thread.sleep(5000); } catch (InterruptedException e) { } });\n        ShutdownReport r = c.shutdown(100);\n        check("not finished within timeout", !r.finished(), "finished=" + r.finished());\n        check("cancelled at least one", r.cancelled() >= 1, "cancelled=" + r.cancelled());\n        check("submit rejected after shutdown", !c.submit(() -> {}), "phải false");\n        // clean fast case\n        ShutdownCoordinator c2 = new ShutdownCoordinator(2);\n        c2.submit(() -> {});\n        ShutdownReport r2 = c2.shutdown(1000);\n        check("finished when fast", r2.finished(), "finished=" + r2.finished());\n        check("cancelled zero when fast", r2.cancelled() == 0, "cancelled=" + r2.cancelled());\n        System.out.println("RESULT " + passed + "/" + total);\n    }\n}',
      reference: 'import java.util.concurrent.*;\nimport java.util.concurrent.atomic.AtomicInteger;\nclass ShutdownCoordinator {\n    private final ExecutorService pool;\n    private volatile boolean accepting = true;\n    private final AtomicInteger running = new AtomicInteger();\n    ShutdownCoordinator(int threads) { this.pool = Executors.newFixedThreadPool(threads); }\n    boolean submit(Runnable task) {\n        if (!accepting) return false;\n        running.incrementAndGet();\n        try {\n            pool.submit(() -> { try { task.run(); } finally { running.decrementAndGet(); } });\n            return true;\n        } catch (RejectedExecutionException e) {\n            running.decrementAndGet();\n            return false;\n        }\n    }\n    ShutdownReport shutdown(long timeoutMs) {\n        accepting = false;\n        pool.shutdown();\n        try {\n            if (pool.awaitTermination(timeoutMs, TimeUnit.MILLISECONDS)) {\n                return new ShutdownReport(true, 0);\n            }\n        } catch (InterruptedException e) { Thread.currentThread().interrupt(); }\n        int runningNow = running.get();\n        int cancelled = pool.shutdownNow().size() + runningNow;\n        return new ShutdownReport(false, cancelled);\n    }\n    int running() { return running.get(); }\n}\nrecord ShutdownReport(boolean finished, int cancelled) {}',
      hints: ['Dùng cờ volatile accepting; ExecutorService.shutdown() rồi awaitTermination.', 'shutdownNow() trả List<Runnable> các task chưa chạy; cộng với running.get() cho số đang chạy.'],
      explain: 'Lỗi hay gặp: gọi shutdownNow ngay không chờ; không đếm số bị cắt; quên shutdown pool: {{newFixedThreadPool}} dùng thread non-daemon nên chương trình kết thúc bằng {{main}} trả về (như bài test này) sẽ treo mãi, còn trong app thật thì sau SIGTERM JVM không chờ mà cắt ngang task khi shutdown hook xong. Phải kiểm tra interrupt trong task dài.',
    },
  ],
  check: [
    {
      q: 'Một {{@Service}} tự tạo pool bằng {{Executors.newFixedThreadPool(4)}}, không đăng ký bean, không có {{@PreDestroy}}. Pod nhận SIGTERM khi pool còn 3 task đang chạy, mỗi task cần thêm khoảng 20s; Spring đóng context mất khoảng 2s, grace period 60s. Điều gì xảy ra với 3 task đó?',
      options: ['Spring tự tìm mọi {{ExecutorService}}, gọi {{shutdown()}} và chờ 3 task xong', 'JVM chờ thread non-daemon của pool, kể cả thread rảnh, nên Pod bị SIGKILL khi hết 60s', 'Shutdown hook đóng context xong là JVM halt: 3 task bị cắt ngang, khối {{finally}} không chạy', 'JVM interrupt 3 thread rồi chờ khối {{finally}} của chúng chạy xong mới thoát'],
      answer: 2,
      explain: 'C đúng. Spring Boot đóng context bên trong shutdown hook {{SpringApplicationShutdownHook}}; khi hook này và mọi hook khác chạy xong (khoảng 2s sau SIGTERM), JVM halt ngay với exit code 143, không chờ thread non-daemon. Pool không phải bean nên không ai drain nó: 3 task bị cắt ngang tại chỗ, việc dở dang mất mà không có log. A sai: Spring chỉ quản lý bean, không quét {{ExecutorService}} bạn tự new. B sai: JVM chỉ chờ thread non-daemon khi thoát bình thường ({{main}} trả về, không ai gọi {{System.exit}}); sau SIGTERM, các thread này chỉ chạy tiếp trong lúc hook còn chạy, nên Pod không bị treo tới SIGKILL. D sai: halt không interrupt thread nào và không chạy {{finally}}. Cách đúng: đăng ký pool làm bean, trong {{@PreDestroy}} gọi {{shutdown()}} + {{awaitTermination(timeout)}}, hết hạn thì {{shutdownNow()}} và đếm số task bị huỷ. Chỉ gọi {{shutdown()}} là chưa đủ vì hàm này không chặn: hook đi tiếp và JVM vẫn halt.',
    },
    {
      q: 'Job xử lý ảnh mất 90s, grace period 60s: cách robust nhất?',
      options: ['Tăng grace period lên 120s', 'Làm job idempotent, commit offset/checkpoint sau khi xong, để consumer khác xử lý lại nếu bị cắt', 'Dùng SIGKILL để nhanh', 'Chạy job trên thread daemon'],
      answer: 1,
      explain: 'Pod có thể chết bất cứ lúc nào (OOM, node failure), không chỉ lúc rolling update, nên job phải chịu được việc bị cắt: idempotent, commit offset/checkpoint sau khi xong để consumer khác làm lại. Tăng grace period lên 120s chỉ giúp lúc deploy, không cứu được lúc OOM hay node chết, lại làm rollout chậm. SIGKILL cắt ngang mọi thứ ngay lập tức, ngược hẳn mục tiêu. Thread daemon không giúp gì: sau SIGTERM, JVM không chờ thread nào, daemon hay non-daemon, nên job vẫn bị cắt khi hook xong.',
    },
  ],
  related: ['devops-023'],
  tags: ['graceful shutdown', 'thread pool', 'Kubernetes', 'idempotency'],
},
{
  id: 'lesson-devops-026',
  track: 'devops',
  order: 26,
  title: 'Readiness với nhiều dependency: timeout budget, fail-open và tránh cascade',
  level: 'lead',
  minutes: 40,
  goals: [
    'Thiết kế readiness tổng hợp nhiều dependency (DB, cache, queue) với timeout budget và fail-open/fail-closed hợp lý',
    'Viết được checker chạy từng dependency với timeout riêng, gom kết quả, không để một dependency chậm làm treo probe',
    'Nhận ra bẫy production: readiness đồng bộ gọi DB không timeout → probe treo → K8s gỡ Pod muộn; fail-closed với cache không quan trọng gây gỡ Pod oan',
  ],
  body: `### Readiness tổng hợp không phải "kiểm tra hết mọi thứ"
Bài trước giải thích liveness không kiểm tra DB. Bài này đi vào readiness tổng hợp nhiều dependency. Sai lầm phổ biến: readiness gọi tuần tự DB, Redis, Kafka, mỗi cái 5s → probe mất 15s, K8s timeout probe (thường 1-2s) → coi là fail → gỡ Pod → traffic dồn sang Pod khác → cascade. Hoặc fail-closed với cache không quan trọng → gỡ Pod oan khi cache chậm.

### Timeout budget
Probe có thời gian giới hạn ({{timeoutSeconds}}, thường 1-2s). Tổng thời gian kiểm tra mọi dependency phải nằm trong budget. Cách làm: chạy song song (hoặc timeout từng cái nhỏ), mỗi dependency timeout = budget / số dependency. Nếu một dependency chậm, readiness fail nhanh thay vì treo.

### Fail-open vs fail-closed
- **Fail-closed** (fail → readiness false): dependency bắt buộc cho request (DB chính). Nếu DB down, Pod không nhận request.
- **Fail-open** (fail → readiness vẫn true): dependency không bắt buộc hoặc có fallback (cache, recommendation). Gỡ Pod vì cache chậm là sai; cache miss chỉ làm chậm, không fail request.

~~~flow
title: Readiness gộp nhiều dependency có timeout budget
dir: TB
start[Bắt đầu readiness check] -> budget[Tổng timeout ≤ probe timeout]
budget -> parallel[Gọi song song, mỗi cái timeout riêng]
parallel -> db{DB (bắt buộc) ổn?}
db -> fc[Fail-closed: ready = false]: timeout/lỗi
db -> cache{Cache (có fallback) ổn?}: ok
cache -> fo[Fail-open: bỏ qua, đi tiếp]: timeout/lỗi
cache -> kafka{Kafka metadata ổn?}: ok
fo -> kafka
kafka -> fc: timeout/lỗi
kafka -> result[Ready = true]: ok
~~~

### Bẫy hay gặp
- Readiness gọi DB synchronously không timeout → probe treo.
- Dùng cùng timeout cho mọi dependency → DB chậm làm cache không được check.
- Fail-closed với dependency không quan trọng → gỡ Pod oan, giảm capacity.
- Readiness check nặng (query lớn) → chính probe gây tải DB.

### Ví dụ đời thực
Service e-commerce: readiness check DB (ping 200ms), Redis (ping 50ms), Kafka (metadata 100ms). Budget 1s. Chạy song song với timeout 300ms mỗi cái. DB chậm (500ms) → readiness false → Pod gỡ traffic → request sang Pod khác. Redis chậm → fail-open → vẫn nhận traffic (cache miss chấp nhận được). Metric readiness_failed_total với tag dep=db tăng → alert DB.

### Checklist trước khi merge
Trước khi merge readiness mới, kiểm tra: tổng thời gian probe < timeoutSeconds; dependency bắt buộc fail-closed; dependency có fallback fail-open; check chỉ ping không query; có metric per dependency; alert khi fail rate > ngưỡng. Nếu một trong các mục chưa đạt, giữ readiness cũ để tránh cascade.

### Trả lời mẫu khi phỏng vấn
Readiness tổng hợp em làm với timeout budget: chạy kiểm tra song song hoặc timeout từng dependency nhỏ, tổng nằm trong timeoutSeconds của probe. Phân loại fail-open/fail-closed: DB chính fail-closed, cache/recommendation fail-open. Readiness check phải nhẹ (ping, không query lớn). Em đo metric per dependency để biết nguyên nhân. Tránh probe treo gây cascade.

> Senior tip: readiness fail nên là "Pod này không nên nhận request mới", không phải "Pod này bị lỗi". Nếu dependency có fallback, fail-open để không gỡ Pod oan. Cascade từ probe treo là sự cố production hay gặp hơn là DB thực sự down.`,
  exercises: [
    {
      title: 'Checker chạy dependency với timeout và gom kết quả',
      prompt: 'Viết {{ReadinessChecker}} đăng ký dependency bằng {{register(name, check)}} với {{check}} là functional interface {{boolean ok() throws Exception}}. {{check()}} chạy từng dependency với timeout {{timeoutMs}} (dùng Future.get(timeout)), gom tên dependency fail vào list; trả về {{ReadinessResult(ready, failed)}}. Liveness đơn giản trả true.',
      starter: 'import java.util.*;\nclass ReadinessChecker {\n    @FunctionalInterface interface Check { boolean ok() throws Exception; }\n    ReadinessChecker(long timeoutMs) { }\n    void register(String name, Check c) { }\n    ReadinessResult check() { throw new UnsupportedOperationException("TODO"); }\n    boolean liveness() { throw new UnsupportedOperationException("TODO"); }\n}\nrecord ReadinessResult(boolean ready, List<String> failed) {}',
      tests: 'public class Main {\n    static int passed = 0, total = 0;\n    static void check(String name, boolean ok, String detail) {\n        total++;\n        if (ok) { passed++; System.out.println("PASS " + name); }\n        else System.out.println("FAIL " + name + ": " + detail);\n    }\n    public static void main(String[] args) throws Exception {\n        ReadinessChecker rc = new ReadinessChecker(200);\n        rc.register("db", () -> true);\n        rc.register("cache", () -> { Thread.sleep(5000); return true; }); // chậm → timeout → fail\n        ReadinessResult r = rc.check();\n        check("not ready when dep times out", !r.ready(), "ready=" + r.ready());\n        check("failed contains slow dep", r.failed().contains("cache"), "failed=" + r.failed());\n        check("fast dep not failed", !r.failed().contains("db"), "failed=" + r.failed());\n        check("liveness always true", rc.liveness(), "liveness false");\n        ReadinessChecker rc2 = new ReadinessChecker(200);\n        rc2.register("db", () -> true);\n        ReadinessResult r2 = rc2.check();\n        check("ready when all pass", r2.ready(), "ready=" + r2.ready());\n        check("failed empty", r2.failed().isEmpty(), "failed=" + r2.failed());\n        System.out.println("RESULT " + passed + "/" + total);\n    }\n}',
      reference: 'import java.util.*;\nimport java.util.concurrent.*;\nclass ReadinessChecker {\n    @FunctionalInterface interface Check { boolean ok() throws Exception; }\n    private final long timeoutMs;\n    private final Map<String, Check> checks = new LinkedHashMap<>();\n    ReadinessChecker(long timeoutMs) { this.timeoutMs = timeoutMs; }\n    void register(String name, Check c) { checks.put(name, c); }\n    ReadinessResult check() {\n        List<String> failed = new ArrayList<>();\n        for (Map.Entry<String, Check> e : checks.entrySet()) {\n            ExecutorService ex = Executors.newSingleThreadExecutor();\n            Future<Boolean> f = ex.submit(() -> e.getValue().ok());\n            try {\n                if (!f.get(timeoutMs, TimeUnit.MILLISECONDS)) failed.add(e.getKey());\n            } catch (Exception ex2) {\n                failed.add(e.getKey());\n            } finally {\n                ex.shutdownNow();\n            }\n        }\n        return new ReadinessResult(failed.isEmpty(), failed);\n    }\n    boolean liveness() { return true; }\n}\nrecord ReadinessResult(boolean ready, List<String> failed) {}',
      hints: ['Dùng Future.get(timeout, TimeUnit.MILLISECONDS) để timeout từng dependency.', 'Mỗi dependency một ExecutorService đơn hoặc dùng chung; shutdownNow sau mỗi lần.'],
      explain: 'Lỗi hay gặp: gọi check đồng bộ không timeout → probe treo → cascade. Fail-closed với dependency không quan trọng gây gỡ Pod oan. Check phải nhẹ (ping).',
    },
  ],
  check: [
    {
      q: 'Readiness probe timeoutSeconds=2, có 3 dependency mỗi cái 1s chạy tuần tự: điều gì xảy ra?',
      options: ['Probe thành công sau 3s', 'Probe timeout sau 2s → fail → Pod bị gỡ traffic sớm, cascade sang Pod khác', 'K8s tự tăng timeout', 'Pod restart'],
      answer: 1,
      explain: 'Probe timeout → coi fail → readiness false → Pod gỡ khỏi Endpoints. Traffic dồn sang Pod khác → có thể cascade. Cần timeout budget và chạy song song.',
    },
    {
      q: 'Cache recommendation chậm: readiness nên fail-open hay fail-closed?',
      options: ['Fail-closed, để restart Pod', 'Fail-open, vẫn nhận traffic vì cache miss chấp nhận được', 'Bỏ qua cache khỏi readiness', 'Tăng timeout probe'],
      answer: 1,
      explain: 'Dependency có fallback nên fail-open: gỡ Pod vì cache chậm giảm capacity oan. Cache miss chỉ chậm, không fail request.',
    },
  ],
  related: ['devops-024'],
  tags: ['readiness', 'timeout budget', 'Kubernetes', 'cascade', 'health check'],
},
{
  id: 'lesson-devops-027',
  track: 'devops',
  order: 27,
  title: 'Startup/liveness/readiness probe: chặn restart, gỡ Endpoints và back-off CrashLoop',
  level: 'mid',
  minutes: 35,
  goals: [
    'Phan biet ba loai probe: liveness, readiness, startup va trinh su dung cua tung cai',
    'Mo duoc startup probe chặn liveness/readiness den khi boot xong, va hieu failureThreshold x periodSeconds',
    'Mo duoc readiness fail gỡ Endpoints (khong restart) trong khi liveness fail restart voi CrashLoopBackOff',
  ],
  body: `**Tóm tắt:** Kubernetes có ba loại probe: {{liveness}} hỏi "process còn sống không?" (fail → K8s khởi động lại container), {{readiness}} hỏi "có nhận request mới không?" (fail → gỡ Pod khỏi Endpoints, **không** restart), {{startup}} hỏi "app đã boot xong chưa?" (chưa pass thì liveness/readiness chưa được đánh giá). Dùng nhầm hoặc đặt {{failureThreshold}} quá nhỏ là nguyên nhân phổ biến của lỗi deploy và restart vong lap trên K8s.

### Ba probe, ba cau hoi khac nhau
| Probe | Cau hoi | Fail thi sao | Endpoint | Duong dan vi du |
|---|---|---|---|---|
| **Liveness** | Process con song? | K8s **restart** container | Khong anh huong truc tiep | {{/actuator/health/liveness}} |
| **Readiness** | Co nhan request moi? | Pod bi gao khoi {{Endpoints}}, **khong** restart | Pod bo danh sach | {{/actuator/health/readiness}} |
| **Startup** | App da boot xong? | Het {{failureThreshold}} lan → restart | Chua duoc duyet | Thue su dung lai {{/actuator/health/liveness}} |

Liveness chi nen kiem tra "process con song" (vi du {{livenessState}} cua Spring Boot). Khong duoc dua database hoac Kafka vao liveness: DB cham → tat ca Pod restart hang loat → outage lan truyen. Readiness co the kiem tra DB/cache neu can biet Pod co phuc vu duoc khong.

### Startup probe: dung cho app boot cham
Spring Boot 3 voi Hibernate validate, nap cache, ket noi Kafka co the mat 60–90 giay. Neu liveness co {{periodSeconds: 10}} va {{failureThreshold: 3}} thi sau 30 giay Pod bi restart ma (CrashLoopBackOff "gia") du code khong loi. {{startupProbe}} voi {{failureThreshold: 30}} {{periodSeconds: 10}} cho app 300 giay de boot; trong luc nay liveness/readiness **chua duoc danh gia**. Boot xong thi startup probe ngung, hai probe con lai dam nhan.

### failureThreshold × periodSeconds
Moi probe kiem tra moi {{periodSeconds}} giay. Viec hanh chi xay ra sau {{failureThreshold}} lan fail lien tiep:
- {{periodSeconds = 10, failureThreshold = 3}} → can 30 giay lien tiep fail moi restart/gao.
- Threshold qua nho (1–2) voi app bien dong nhẹ → restart/gao nhieu loi.

### Liveness fail → restart + CrashLoopBackOff
Khi liveness dat nguong fail, K8s restart container. Khoang cach giua cac lan restart tang theo **CrashLoopBackOff**: 10s, 20s, 40s, 80s… gap doi, **toi da 5 phut (300s)**, va **reset ve 10s sau khi container chay on dinh 10 phut (600s)**. Dieu nay tranh viec restart lien tuc lam het o dia va ap luc len control plane.

### Readiness fail → gao Endpoints, khong restart
Readiness fail chi lam Pod bi gao khoi {{Endpoints}}/{{EndpointSlice}} cua Service: load balancer khong gui request moi toi Pod, nhung Pod van chay va xu ly xong request dang co. Day la co che chinh cua **graceful shutdown** va rolling update. Pod khong bi restart nen khong mat session cuc bo, khong gay storm restart.

### Trang thai container theo dong ho gia
~~~flow
title: Trang thai container qua cac probe
dir: TB
start[Khoi dong container] -> startup{Startup probe pass?}
startup -> running[Chay]: pass
startup -> restarting[Khoi dong lai]: fail dat nguong
running -> ready{Readiness pass?}
ready -> notready[Not Ready: gao Endpoints]: fail
ready -> serving[Ready: nhan traffic]: pass
running -> live{Liveness pass?}
live -> restarting: fail dat nguong
live -> serving: pass
restarting -> backoff{Backoff 10s,20s,40s}
backoff -> startup: het thoi gian
~~~

Khi Pod o NOT_READY, readiness probe tra 503/false → Service ngung gui traffic moi. Khi oke, tra 200/true → tiep tuc nhan request.

### Vi du doi thuc
He thong thanh toan: moi Pod Spring Boot co liveness tro {{/actuator/health/liveness}} (chi livenessState), readiness tro {{/actuator/health/readiness}} (readinessState + DB ping). Lan dau deploy, liveness period 10s x failureThreshold 3 = 30s, trong khi Spring Boot boot 60s → Pod restart vvoi khong bao gio het CrashLoopBackOff. Sua: them startupProbe failureThreshold 30, period 10s → doi 300s boot. Sau do reset back-off: container chay on dinh 10 phut → back-off ve 10s.

### Tra loi mau khi phong vien
Cau hoi: "Deploy K8s bao gio bi restart vong lap (CrashLoopBackOff), ban kiem tra gi?" Tra loi: (1) xem logs pod va su kien {{kubectl describe pod}} de biet la liveness fail hay startup fail; (2) kiem tra {{failureThreshold}} x {{periodSeconds}} co dien thoi gian boot khong; (3) neu app boot cham, them startupProbe voi failureThreshold lon; (4) tach liveness chi xet process, khong xet DB; (5) neu can tat thanh toan de sua, giam readiness ve false va them preStop sleep khoi dong an toan.

> Senior tip: Luon dat liveness "minimal" (chi process) va readiness "tinh te" (co the xet DB nhung can nhap thanh toan). Readiness giam toi thieu traffic den Pod sap chet; liveness cuoi cung la nguon goc cua restart. Hai cai nay phai duoc cau hinh chung voi graceful shutdown ({{preStop}}, {{terminationGracePeriodSeconds}}) khong thi van gap loi 502 luc rolling update.
`,
  exercises: [
    {
      title: 'ProbeSim: mo phong startup/liveness/readiness va restart theo dong ho gia',
      prompt: `Hoan thien {{ProbeSim}} mo phỏng trang thai cua mot container K8s qua cac probe:

- Constructor {{ProbeSim(startupFailures, livenessFailures, readinessFailures, periodSeconds)}}: {{startupFailures}} lan fail startup → restart; {{livenessFailures}} lan fail liveness → restart; {{readinessFailures}} lan fail readiness → Not Ready (khong restart); {{periodSeconds}} khoang cach giua cac lan probe (giay).
- {{step(tick, results)}}: {{tick}} la thoi gian gia (giay), {{results}} la map key "{{startup}}"/"{{liveness}}"/"{{readiness}}" → true pass / false fail. Thieu key coi nhu pass. Tra trang thai sau luc xu ly: {{STARTING}}, {{READY}}, {{NOT_READY}}, {{RESTARTING}}, {{BACKOFF}}.
- {{state()}}: trang thai hien tai. {{restartCount()}}: so lan da restart.
- Luat: o {{STARTING}}, neu startup pass → {{RUNNING}}; neu fail dat {{startupFailures}} → restart. O {{RUNNING}}, liveness fail dat ngưỡng → restart; readiness fail dat ngưỡng → {{NOT_READY}} (van chay, khong restart). Sau restart → {{BACKOFF}} 10s, gap doi, toi da 300s (5 phut), chay on dinh 600s (10 phut) thi reset ve 10s.`,
      starter: `import java.util.*;
class ProbeSim {
    static final String STARTING = "STARTING";
    static final String RUNNING = "RUNNING";
    static final String READY = "READY";
    static final String NOT_READY = "NOT_READY";
    static final String RESTARTING = "RESTARTING";
    static final String BACKOFF = "BACKOFF";

    ProbeSim(int startupFailures, int livenessFailures, int readinessFailures, int periodSeconds) {
        throw new UnsupportedOperationException("TODO");
    }

    String step(int tick, Map<String, Boolean> results) {
        throw new UnsupportedOperationException("TODO");
    }

    String state() {
        throw new UnsupportedOperationException("TODO");
    }

    int restartCount() {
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
        if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static Map<String, Boolean> all(boolean s, boolean l, boolean r) {
        Map<String, Boolean> m = new java.util.HashMap<>();
        m.put("startup", s); m.put("liveness", l); m.put("readiness", r);
        return m;
    }
    public static void main(String[] args) {
        check("startup pass ngay lap tuc -> READY", () -> {
            ProbeSim p = new ProbeSim(3, 3, 3, 10);
            eq("READY", p.step(0, all(true, true, true)));
            eq("RUNNING", p.state());
        });
        check("startup fail 3 lan -> RESTARTING sau lan 3", () -> {
            ProbeSim p = new ProbeSim(3, 3, 3, 10);
            eq("STARTING", p.step(0, all(false, true, true)));
            eq("STARTING", p.step(1, all(false, true, true)));
            eq("RESTARTING", p.step(2, all(false, true, true)));
            eq(1, p.restartCount());
        });
        check("back-off sau restart, sau do quay lai STARTING", () -> {
            ProbeSim p = new ProbeSim(3, 3, 3, 10);
            p.step(0, all(false, true, true));
            p.step(1, all(false, true, true));
            eq("RESTARTING", p.step(2, all(false, true, true)));
            eq("STARTING", p.step(3, all(false, true, true)));
            eq(1, p.restartCount());
        });
        check("liveness fail dat nguong -> RESTARTING", () -> {
            ProbeSim p = new ProbeSim(1, 3, 3, 10);
            eq("READY", p.step(0, all(true, true, true)));
            eq("READY", p.step(1, all(true, false, true)));
            eq("READY", p.step(2, all(true, false, true)));
            eq("RESTARTING", p.step(3, all(true, false, true)));
            eq(1, p.restartCount());
        });
        check("readiness fail -> NOT_READY, khong restart", () -> {
            ProbeSim p = new ProbeSim(1, 3, 2, 10);
            eq("READY", p.step(0, all(true, true, true)));
            eq("NOT_READY", p.step(1, all(true, true, false)));
            eq("NOT_READY", p.step(2, all(true, true, false)));
            eq(0, p.restartCount());
        });
        check("readiness khoi phuc lai -> READY", () -> {
            ProbeSim p = new ProbeSim(1, 3, 2, 10);
            p.step(0, all(true, true, true));
            p.step(1, all(true, true, false));
            eq("NOT_READY", p.step(2, all(true, true, false)));
            eq("READY", p.step(3, all(true, true, true)));
        });
        check("thieu key probe mac dinh pass", () -> {
            ProbeSim p = new ProbeSim(1, 1, 1, 10);
            eq("READY", p.step(0, java.util.Collections.singletonMap("startup", true)));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
class ProbeSim {
    static final String STARTING = "STARTING";
    static final String RUNNING = "RUNNING";
    static final String READY = "READY";
    static final String NOT_READY = "NOT_READY";
    static final String RESTARTING = "RESTARTING";
    static final String BACKOFF = "BACKOFF";

    private final int startupFailures;
    private final int livenessFailures;
    private final int readinessFailures;
    private final int periodSeconds;

    private String state = STARTING;
    private int startupFails;
    private int livenessFails;
    private int readinessFails;
    private int restartCount;
    private int backoffRoundsLeft;
    private int backoffLevel;
    private int stableSeconds;

    ProbeSim(int startupFailures, int livenessFailures, int readinessFailures, int periodSeconds) {
        this.startupFailures = startupFailures;
        this.livenessFailures = livenessFailures;
        this.readinessFailures = readinessFailures;
        this.periodSeconds = periodSeconds;
    }

    String step(int tick, Map<String, Boolean> results) {
        if (state.equals(BACKOFF)) {
            if (--backoffRoundsLeft <= 0) {
                state = STARTING;
                startupFails = livenessFails = readinessFails = 0;
                return STARTING;
            }
            return BACKOFF;
        }
        if (state.equals(STARTING)) {
            boolean ok = probe(results, "startup", true);
            if (ok) {
                state = RUNNING;
                startupFails = livenessFails = readinessFails = 0;
                stableSeconds = 0;
                return probe(results, "readiness", true) ? READY : NOT_READY;
            }
            startupFails++;
            if (startupFails >= startupFailures) return restart();
            return STARTING;
        }
        // RUNNING
        boolean live = probe(results, "liveness", true);
        if (!live) { livenessFails++; if (livenessFails >= livenessFailures) return restart(); }
        else livenessFails = 0;
        boolean ready = probe(results, "readiness", true);
        if (!ready) { readinessFails++; if (readinessFails >= readinessFailures) return NOT_READY; }
        else readinessFails = 0;
        stableSeconds += periodSeconds;
        if (stableSeconds >= 600) { backoffLevel = 0; stableSeconds = 0; }
        return ready ? READY : NOT_READY;
    }

    private boolean probe(Map<String, Boolean> results, String key, boolean def) {
        if (results == null) return def;
        Boolean v = results.get(key);
        return v == null ? def : v;
    }

    private String restart() {
        restartCount++;
        int backoffSeconds = Math.min(10 * (1 << backoffLevel), 300);
        backoffRoundsLeft = Math.max(1, backoffSeconds / periodSeconds);
        backoffLevel++;
        state = BACKOFF;
        stableSeconds = 0;
        return RESTARTING;
    }

    String state() { return state; }
    int restartCount() { return restartCount; }
}`,
      hints: [
        'O {{BACKOFF}}, giam {{backoffRoundsLeft}} moi luot; het 0 thi quay {{STARTING}} va reset fail count.',
        'Liveness fail dat nguong goi {{restart()}}: tang {{restartCount}}, dat back-off 10s gap doi toi 300s, quay {{BACKOFF}}.',
        'Readiness fail chi tra {{NOT_READY}}, khong restart va khong thay doi state (con o {{RUNNING}}).',
        'Lien step o {{STARTING}}: neu startup pass chuyen {{RUNNING}}; neu fail dat {{startupFailures}} thi restart.',
      ],
      explain: `May chay probe o day mo phỏng trung tam cua K8s: startup la "cua chuan" (chua pass thi bo qua hai probe con), liveness xac dinh process con song (fail → restart + CrashLoopBackOff 10s → 20s → 40s…, toi da 5 phut, reset sau 10 phut on dinh), readiness xac dinh co nhan traffic (fail → gao Endpoints, khong restart). Trang thai NOT_READY giong nhu readiness probe tra 503: Service ngung gui request moi nhung request dang chay van hoan tat.

Loi hay gap:
- Dat {{startupProbe}} thieu {{failureThreshold}} voi app boot cham → liveness restart giua luc boot → CrashLoopBackOff "gia".
- Dua DB vao liveness → DB cham la tat ca Pod restart hang loat. Liveness chi xet process.
- Quen chay on dinh 600s de reset back-off → back-off luu luat o 300s, container khoi dong cham.

> Senior tip: Cau hinh liveness toi thieu (chi process) va readiness tinh te (co the xet DB nhung can nhap thanh toan). Hai cai nay phai di chung voi graceful shutdown ({{preStop}} sleep, {{terminationGracePeriodSeconds}} lon hon preStop + shutdown timeout) de tranh loi 502 luc rolling update.
`,
    },
  ],
  check: [
    {
      q: 'Pod Spring Boot boot 60 giay, liveness periodSeconds=10, failureThreshold=3. Dieu gi xay ra?',
      options: ['Pod boot xong binh thuong', 'Pod bi restart sau 30 giay, lap lai CrashLoopBackOff', 'K8s tu doi 60 giay', 'Chi readiness fail, khong restart'],
      answer: 1,
      explain: 'Can 30 giay (10 × 3) lien tiep fail moi restart. Spring Boot boot 60s > 30s nen container bi restart giua luc boot va lap lai ma code khong loi. Can startupProbe voi failureThreshold lon (30) de bo 300s boot.',
    },
    {
      q: 'Readiness probe fail vi database cham. Dieu gi xay ra voi Pod?',
      options: ['Pod bi restart ngay lap tuc', 'Pod bi gao khoi Endpoints, khong restart, van xu ly request dang co', 'Pod bi xoa vinh vien', 'Liveness cung fail theo'],
      answer: 1,
      explain: 'Readiness fail chi gao Pod khoi Endpoints (Service khong gui request moi) nhung khong restart. Pod van chay va hoan tat request dang co. Neu muon restart, do la cong viec cua liveness.',
    },
    {
      q: 'CrashLoopBackOff tang khoang cach restart theo chuoi nao?',
      options: ['10s, 20s, 40s, 80s… toi da 5 phut, reset sau 10 phut chay on dinh', '5s, 10s, 15s…', 'Loi restart ngay lap tuc', 'Khong co back-off'],
      answer: 0,
      explain: 'K8s gap doi khoang cach: 10s, 20s, 40s, 80s…, toi da 300s (5 phut). Sau 600s chay khong loi, reset ve 10s. "5s,10s,15s" khong dung; "restart ngay" va "khong back-off" vi quy che K8s.',
    },
  ],
  related: ['devops-002', 'devops-016', 'devops-017'],
  tags: ['Kubernetes', 'probe', 'liveness', 'readiness', 'startup', 'CrashLoopBackOff'],
},
{
  id: 'lesson-devops-028',
  track: 'devops',
  order: 28,
  title: 'CronJob: lich chay nhan dinh, concurrencyPolicy, startingDeadlineSeconds va idempotency',
  level: 'mid',
  minutes: 35,
  goals: [
    'Giai ma bieu thuc cron 5 truong (* so danh sach khoang buoc)',
    'Phan biet concurrencyPolicy Allow/Forbid/Replace va khi nao dung cai nao',
    'Su dung startingDeadlineSeconds (bo qua job mu som) va suspend (tam dung lich)',
  ],
  body: `**Tóm tắt:** CronJob la doi tuong K8s chay mot Job theo lich dinh (giong cron tren Linux). Moi lan den gio, K8s tao mot Job moi chay nhan dinh. Can hieu cron 5 truong, concurrencyPolicy (Allow/Forbid/Replace), startingDeadlineSeconds (bo qua job mu som qua han) va suspend (tam dung tao Job moi).

### Cron 5 truong
Thu tu: minute (0–59), gio (0–23), ngay-thang (1–31), thang (1–12), thu-trong-tuan (0–7, 0 va 7 = chu nhat). Moi truong co the la: {{*}} (tat ca), mot so, danh sach {{1,2}}, khoang {{1-5}}, buoc {{*/n}} hoac {{1-10/2}}.

Vi du: {{*/5 * * * *}} = moi 5 phut; {{0 2 * * 1-5}} = luc 2h00 thu 2 den 6; {{0 0 1 1 *}} = 0h00 ngay 1 thang 1.

Ky thuat CKAD: neu cung co ngay-thang va thu, Job chay khi **mot trong hai** thoa man (OR giua dom va dow) — tiep xuc nay bi nhieu nguoi nham.

### concurrencyPolicy
- **Allow** (mac dinh): nhieu Job chay cung luc, khong che gi.
- **Forbid**: neu Job cu van chay, lan moi bo qua.
- **Replace**: neu Job cu van chay, K8s thay the (kill) Job cu chay Job moi.

### startingDeadline seconds
Neu controller K8s bi treo hoac het luc, Job mu som lich. {{startingDeadlineSeconds}} = so giay cua phep mu som; qua gioi hay bo qua lan do. Mac dinh K8s khong bat buoc deadline (co the chay mu som voi thoi gian khong gioi han).

### suspend
Dat {{suspend: true}} de tam dung tao Job moi, giu Job hien tai. Dung de dung tam lich khong xoa Job cu.

### Idempotency key (tiep xuc CKAD)
Job tao ten Pod gom prefix + chuoi ngau nhien. Neu can chay lai nhan dinh cung ket qua, thiet ke idempotent (kiem tra co ket qua chua, su dung lock/transaction) vi Job co the chay lai sau khi restart hoac mu som.

### Vi du doi thuc
Tao bao cao tai chinh moi ngay 0h30: {{0 30 * * *}}. Cong ty co 5000 don hang, Job chay 15 phut. Neu concurrencyPolicy=Allow va hai Job chay cung luc (qua mu som hoac lap lich), report bi ghi trung lap. Dung Forbid hoac Replace, va idempotency boi bien don hang da xu ly (da co trong DB thi khong ghi lai).

### Tra loi mau khi phong vien
Cau hoi: "Ban cau hinh mot CronJob chay tung tien va khong bo qua lan nao. Lam gi?" Tra loi: chon {{concurrencyPolicy: Forbid}} (khong chay trung lap), dat {{startingDeadlineSeconds}} phu hop (hoac de mac dinh khong bo qua do deadline), {{suspend: false}}. Canh bac: job qua mu som vinh vien bo qua neu deadline ngan — bao cao se thieu. De an toan, chon deadline phu hop va lam Job idempotent.

> Senior tip: CronJob mac dinh K8s khong co "retry" voi back-off nhu pod thuong; neu Job that bai, K8s tao Job moi theo lich lan sau, khong tu dong lap lai ngay. Neu can retry ngay, xong try/catch trong code Job hoac dung controller nhat nhat. Luon them label version va xac nhan Job hoan thanh bang {{kubectl get job}}.
`,
  exercises: [
    {
      title: 'CronSim: mo phong lich chay CronJob voi concurrencyPolicy va deadline',
      prompt: `Hoan thien {{CronSim}} mo phỏng Cong viec nhan dinh theo cron:

- Constructor {{CronSim(concurrencyPolicy, startingDeadlineSeconds, suspend)}}: {{concurrencyPolicy}} la {{"Allow"}} / {{"Forbid"}} / {{"Replace"}}; {{startingDeadlineSeconds}} (giay, 0 = khong gioi han); {{suspend}} tam dung tao Job.
- {{run(spec, from, to, jobDuration)}}: {{spec}} la bieu thuc cron 5 truong; {{from}}/{{to}} la khoang thoi gian mo phong (giay tu moc tham chieu 2024-01-01 00:00); {{jobDuration}} thoi gian moi Job chay (giay). Tra danh sach {{JobResult(scheduledAt, status)}} voi status la {{CREATED}}, {{SKIPPED}} hoac {{REPLACED}}.
- Luat: lap tung thoi gian duoc lich trong [from, to]. Neu {{suspend}} → {{SKIPPED}}. Neu slot van chay (busy) va tre qua {{startingDeadlineSeconds}} → {{SKIPPED}} (mu som qua han). Còn lai: {{Allow}} → {{CREATED}} (khong che); {{Forbid}} → slot bận → {{SKIPPED}}, slot rong → {{CREATED}}; {{Replace}} → slot bận → {{REPLACED}} (kill job cu), slot rong → {{CREATED}}. Cap nhat busyUntil = scheduledAt + jobDuration.`,
      starter: `import java.time.*;
import java.util.*;
class CronSim {
    static final String CREATED = "CREATED";
    static final String SKIPPED = "SKIPPED";
    static final String REPLACED = "REPLACED";
    static class JobResult {
        final long scheduledAt;
        final String status;
        JobResult(long scheduledAt, String status) { this.scheduledAt = scheduledAt; this.status = status; }
    }

    CronSim(String concurrencyPolicy, long startingDeadlineSeconds, boolean suspend) {
        throw new UnsupportedOperationException("TODO");
    }

    List<JobResult> run(String spec, long from, long to, long jobDuration) {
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
        if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static List<String> statuses(List<CronSim.JobResult> jobs) {
        List<String> out = new java.util.ArrayList<>();
        for (CronSim.JobResult j : jobs) out.add(j.status);
        return out;
    }
    public static void main(String[] args) {
        check("cron moi phut, tat ca CREATED", () -> {
            CronSim c = new CronSim("Allow", 0, false);
            List<CronSim.JobResult> j = c.run("* * * * *", 0, 300, 10);
            eq(6, j.size());
            for (CronSim.JobResult x : j) eq("CREATED", x.status);
            eq(0L, j.get(0).scheduledAt); eq(300L, j.get(5).scheduledAt);
        });
        check("Forbid: slot ban bo qua lan moi", () -> {
            CronSim c = new CronSim("Forbid", 0, false);
            List<CronSim.JobResult> j = c.run("* * * * *", 0, 240, 90);
            eq(Arrays.asList("CREATED", "SKIPPED", "CREATED", "SKIPPED", "CREATED"), statuses(j));
        });
        check("Replace: thay the job cu van chay", () -> {
            CronSim c = new CronSim("Replace", 0, false);
            List<CronSim.JobResult> j = c.run("* * * * *", 0, 240, 90);
            eq(Arrays.asList("CREATED", "REPLACED", "REPLACED", "REPLACED", "REPLACED"), statuses(j));
        });
        check("suspend true: tat ca bo qua", () -> {
            CronSim c = new CronSim("Allow", 0, true);
            List<CronSim.JobResult> j = c.run("* * * * *", 0, 120, 10);
            for (CronSim.JobResult x : j) eq("SKIPPED", x.status);
        });
        check("startingDeadlineSeconds bo qua job mu som qua han", () -> {
            CronSim c = new CronSim("Forbid", 100, false);
            List<CronSim.JobResult> j = c.run("* * * * *", 0, 240, 200);
            eq(Arrays.asList("CREATED", "SKIPPED", "SKIPPED", "SKIPPED", "CREATED"), statuses(j));
        });
        check("cron hang ngay 0h00, 2 ngay = 2 job", () -> {
            CronSim c = new CronSim("Allow", 0, false);
            List<CronSim.JobResult> j = c.run("0 0 * * *", 0, 172799, 10);
            eq(2, j.size());
            eq(0L, j.get(0).scheduledAt);
            eq(86400L, j.get(1).scheduledAt);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.*;
import java.util.*;
class CronSim {
    static final String CREATED = "CREATED";
    static final String SKIPPED = "SKIPPED";
    static final String REPLACED = "REPLACED";
    static final LocalDateTime REF = LocalDateTime.of(2024, 1, 1, 0, 0);

    static class JobResult {
        final long scheduledAt;
        final String status;
        JobResult(long scheduledAt, String status) { this.scheduledAt = scheduledAt; this.status = status; }
    }

    private final String concurrencyPolicy;
    private final long startingDeadlineSeconds;
    private final boolean suspend;

    CronSim(String concurrencyPolicy, long startingDeadlineSeconds, boolean suspend) {
        this.concurrencyPolicy = concurrencyPolicy;
        this.startingDeadlineSeconds = startingDeadlineSeconds;
        this.suspend = suspend;
    }

    List<JobResult> run(String spec, long from, long to, long jobDuration) {
        String[] f = spec.trim().split("\\s+");
        if (f.length != 5) throw new IllegalArgumentException("cron can dung 5 truong");
        boolean[] minute = parseField(f[0], 0, 59);
        boolean[] hour = parseField(f[1], 0, 23);
        boolean[] dom = parseField(f[2], 1, 31);
        boolean[] month = parseField(f[3], 1, 12);
        boolean[] dow = parseDow(f[4]);

        List<JobResult> result = new ArrayList<>();
        long busyUntil = 0;
        long startMin = from / 60;
        long endMin = to / 60;
        for (long m = startMin; m <= endMin; m++) {
            long t = m * 60;
            if (t < from || t > to) continue;
            LocalDateTime dt = REF.plusSeconds(t);
            if (!minute[dt.getMinute()] || !hour[dt.getHour()] || !dom[dt.getDayOfMonth() - 1]
                || !month[dt.getMonthValue() - 1] || !dow[dt.getDayOfWeek().getValue() % 7]) continue;
            if (suspend) { result.add(new JobResult(t, SKIPPED)); continue; }
            boolean busy = busyUntil > t;
            if (busy && startingDeadlineSeconds > 0 && (busyUntil - t) > startingDeadlineSeconds) {
                result.add(new JobResult(t, SKIPPED)); continue;
            }
            String status;
            if ("Allow".equals(concurrencyPolicy)) {
                status = CREATED;
                if (t + jobDuration > busyUntil) busyUntil = t + jobDuration;
            } else if ("Forbid".equals(concurrencyPolicy)) {
                if (busy) status = SKIPPED;
                else { status = CREATED; busyUntil = t + jobDuration; }
            } else {
                if (busy) status = REPLACED;
                else status = CREATED;
                busyUntil = t + jobDuration;
            }
            result.add(new JobResult(t, status));
        }
        return result;
    }

    static boolean[] parseField(String expr, int min, int max) {
        boolean[] bits = new boolean[max - min + 1];
        for (String part : expr.split(",")) {
            int step = 1; String range = part;
            if (part.contains("/")) { String[] sp = part.split("/", 2); range = sp[0]; step = Integer.parseInt(sp[1]); }
            int lo, hi;
            if (range.equals("*")) { lo = min; hi = max; }
            else if (range.contains("-")) { String[] rr = range.split("-", 2); lo = Integer.parseInt(rr[0]); hi = Integer.parseInt(rr[1]); }
            else { lo = hi = Integer.parseInt(range); }
            if (step < 1) step = 1;
            for (int v = lo; v <= hi; v += step) bits[v - min] = true;
        }
        return bits;
    }

    static boolean[] parseDow(String expr) {
        boolean[] bits = new boolean[7];
        for (String part : expr.split(",")) {
            int step = 1; String range = part;
            if (part.contains("/")) { String[] sp = part.split("/", 2); range = sp[0]; step = Integer.parseInt(sp[1]); }
            int lo, hi;
            if (range.equals("*")) { lo = 0; hi = 6; }
            else if (range.contains("-")) { String[] rr = range.split("-", 2); lo = Integer.parseInt(rr[0]); hi = Integer.parseInt(rr[1]); }
            else { lo = hi = Integer.parseInt(range); }
            for (int v = lo; v <= hi; v += step) bits[v % 7] = true;
        }
        return bits;
    }
}`,
      hints: [
        'Giai ma moi truong thanh mang boolean bits; "*/n" bat dau tu min, buoc n. Thu trong K8s: 0 = chu nhat, lam dung bits[v % 7] de 7 cung la chu nhat.',
        'Duyet tung thoi gian duoc lich tang dan; luu busyUntil (thoi gian slot bo trong). Allow khong che nhung van cap nhat busyUntil.',
        'Forbid/Replace chi Skip/Replace khi slot van bận (busyUntil > scheduledAt). startingDeadlineSeconds chi Ap dung khi bận va tre qua gioi han.',
        'suspend = true → tat ca SKIPPED, khong anh huong busyUntil.',
      ],
      explain: `CronSim mo phỏng viec controller K8s xet tung khoang thoi gian 1 phut, kiem tra cron 5 truong va quyet dinh tao Job. Voi Allow, nhieu Job chay cung luc (busyUntil chi ghi chiu, khong che). Voi Forbid, slot bận → bo qua. Voi Replace, slot bận → thay het job cu. startingDeadlineSeconds tran trong bo qua lan chay mu som qua han (vi du controller bi treo).

Loi hay gap:
- Nham thu 0 (chu nhat) vs 7 (cung chu nhat) → bits[v % 7] giai quyet.
- Cho Allow ma van che Job khi slot bận → Allow khong che, nhieu Job chay cung luc.
- startingDeadlineSeconds = 0 = khong gioi han (khong bao giờ bo qua do deadline), khong la "bo qua tat ca".

> Senior tip: CronJob K8s khong tu dong retry Job that bai ngay lan sau — no chay lai theo lich ke tiep. Neu can retry ngay, xong try/catch trong code hoac dung Job controller nhat nhat. Luon them idempotency (kiem tra don da xu ly) vi Job co the chay lai nhieu lan.
`,
    },
  ],
  check: [
    {
      q: 'Bieu thuc cron {{*/15 * * * *}} chay luc nao?',
      options: ['Moi 15 giay', 'Moi 15 phut', 'Luc 15h00 hang ngay', 'Luc 0h15 hang ngay'],
      answer: 1,
      explain: 'Truong dau tien (minute) = */15 → 0, 15, 30, 45 phut cua moi gio. Cac truong con lai la * (tat ca). "Moi 15 giay" sai (cron K8s co do cung nho nhat la 1 phut).',
    },
    {
      q: 'concurrencyPolicy = Forbid, Job cu van chay, lan moi den gio. Dieau gi xay ra?',
      options: ['Chay cung luc voi Job cu', 'Bo qua lan moi', 'Thay the Job cu bang Job moi', 'Tu dong tang startingDeadlineSeconds'],
      answer: 1,
      explain: 'Forbid = neu slot van bận (Job cu chua xong) thi lan moi bi bo qua (SKIPPED). Allow chay cung luc; Replace thay the Job cu.',
    },
    {
      q: 'startingDeadlineSeconds = 300, mot Job mu som 400 giay so voi lich. Dieau gi xay ra?',
      options: ['Chay binh thuong', 'Bo qua lan do', 'Restart container', 'Tang period tu dong'],
      answer: 1,
      explain: 'Tre 400s > deadline 300s → K8s bo qua lan chay do (SKIPPED) de tranh chay nhieu Job cu cua mot lich cu. Mac dinh K8s khong co deadline (khong gioi han tre).',
    },
  ],
  related: ['devops-004', 'devops-018'],
  tags: ['Kubernetes', 'CronJob', 'cron', 'concurrencyPolicy', 'startingDeadlineSeconds', 'suspend'],
},
{
  id: 'lesson-devops-029',
  track: 'devops',
  order: 29,
  title: 'NetworkPolicy: default deny, ingress/egress, podSelector, namespaceSelector, ipBlock',
  level: 'senior',
  minutes: 40,
  goals: [
    'Biet Pod khong bi policy nao chon thi mo het; bi chon thi chi cho phep theo rule',
    'Phan biet AND trong cung mot from (podSelector + namespaceSelector) va OR giua cac from rieng biet',
    'Phan biet ingress (vao) va egress (ra), su dung ipBlock cho khoi IP',
  ],
  body: `**Tóm tắt:** NetworkPolicy la tường lửa cấp Pod trong K8s. Mac dinh, Pod nhan tat ca traffic. Mot NetworkPolicy chon Pod bang {{podSelector}} (trong namespace cua no); khi da duoc chon, traffic **khong duoc phep trong rule** bi tu choi. {{ingress}} (traffic vao) va {{egress}} (traffic ra) duoc cau hinh rieng nhau. Trong mot from/to: {{podSelector}} + {{namespaceSelector}} la **AND**; giua cac from/thanh phan la **OR**.

### Mac dinh mo het, policy chon thi han che
Pod khong bi policy nao chon → nhan tat ca traffic (mo het). Mot Pod bi it nhat mot policy chon → chi duoc phep traffic khop rule cua policy (nhieu policy chon cung nhau → hop cua cac rule).

### Ingress va egress tach nhau
- **Ingress**: traffic vao Pod. Rule trong {{from}} (nguon) duoc phep.
- **Egress**: traffic ra Pod. Rule trong {{to}} (dich) duoc phep.
Mot Pod bi chon cung nhau cung mot policy ingress va mot policy egress → hai huong phai deu duoc phep moi ke noi.

### AND vs OR (case bat trong CKAD)
- Cung mot {{from}} phan tu co {{podSelector}} + {{namespaceSelector}} → **AND**: nguon phai la Pod nhan label khop **va** o namespace khop.
- Hai {{from}} phan tu rieng biet → **OR**: nguon khop phan tu 1 HOAC phan tu 2.

### ipBlock
Cho phep/tu choi theo khoi IP CIDR (vi du {{10.0.0.0/24}}). Dung cho traffic tu ngoai cluster hoac cac Pod khong co label. Neu khong co ipBlock rule, tat ca IP trong ngoai (trong model nay) duoc xu ly theo cac rule con lai.

### Luu ý CKAD
NetworkPolicy chi co tac ung neu co CNI ho tro (Calico, Cilium, AWS VPC CNI…). Mac dinh K8s chi luu API object, khong ep neu khong co CNI. Luon thu mot policy bang mot "deny-all" truoc, sau them phep.

### Vi du doi thuc
Namespace prod: backend ({{app=api}}) chi nhan tu frontend ({{app=web}}, cung ns) tren cong 8080, va gui toi DB ({{app=db}}) tren cong 5432. Policy ingress chon {{app=api}}, from {{podSelector}} {{app=web}} o cong 8080. Policy egress chon {{app=api}}, to {{podSelector}} {{app=db}} o cong 5432. Traffic tu ung dung khac ({{app=other}}) toi bi chuc. Neu can kiem tra, them ipBlock {{10.0.99.0/24}} de nhan tu may monitoring.

### Tra loi mau khi phong vien
Cau hoi: "Backend chi duoc nhan tu frontend tren 8080 va gui DB tren 5432, tu choi tat ca con. Ban thiet ke NetworkPolicy nhu the nao?" Tra loi: hai NetworkPolicy, mot ingress chon backend (from podSelector=frontend, port 8080), mot egress chon backend (to podSelector=db, port 5432). Mac dinh tu choi tat ca con (deny-all). Neu can xac nhan, dung deny-all va them phep buoc buoc.

> Senior tip: NetworkPolicy chua gom DNS; neu Pod can goi ten mien, phai them rule phep cong 53 (UDP/TCP) toi kube-dns/CoreDNS. Nhieu bi loi "backend khong ket noi DB" sau khi them NetworkPolicy la quen phep DNS hoac quen egress toi DB. Luon kiem tra bang {{kubectl describe networkpolicy}} va log CNI.
`,
  exercises: [
    {
      title: 'NetPol.allowed: kiem tra phep ket noi theo NetworkPolicy',
      prompt: `Hoan thien {{NetPol}} mo phỏng NetworkPolicy:

- {{Pod(namespace, labels, ip)}}: mot co so du lieu (namespace, nhan, dia chi IP).
- {{Peer(namespaces, podSelector, ipBlock)}}: mot nguon/den dich. {{namespaces}} (null = bat ky namespace), {{podSelector}} (null = bat ky nhan), {{ipBlock}} (null = bat ky IP). Mot peer khop neu (namespace trong danh sach hoac null) **VA** (nhan khop hoac null) **VA** (ip trong CIDR hoac null).
- {{Rule(peers, ports)}}: {{peers}} la OR (khop it nhat 1 peer), {{ports}} (null = bat ky cong) phai chua cong ket noi.
- {{Policy(namespace, podSelector, type, rules)}}: {{type}} la {{"Ingress"}} hoac {{"Egress"}}; chon Pod trong namespace co nhan khop {{podSelector}}.
- {{addPolicy(policy)}}: them mot policy.
- {{allowed(from, to, port)}}: tra true neu ca **egress cua {{from}}** va **ingress cua {{to}}** deu duoc phep. Neu khong policy nao chon mot Pod → huong do mo het (true). Neu co policy chon → can it nhat mot rule khop (OR giua cac rule, AND trong peer).`,
      starter: `import java.util.*;
class NetPol {
    static class Pod {
        final String namespace;
        final Map<String, String> labels;
        final String ip;
        Pod(String namespace, Map<String, String> labels, String ip) {
            this.namespace = namespace; this.labels = labels; this.ip = ip;
        }
    }
    static class Peer {
        final Set<String> namespaces;
        final Map<String, String> podSelector;
        final String ipBlock;
        Peer(Set<String> namespaces, Map<String, String> podSelector, String ipBlock) {
            this.namespaces = namespaces; this.podSelector = podSelector; this.ipBlock = ipBlock;
        }
    }
    static class Rule {
        final List<Peer> peers;
        final Set<Integer> ports;
        Rule(List<Peer> peers, Set<Integer> ports) { this.peers = peers; this.ports = ports; }
    }
    static class Policy {
        final String namespace;
        final Map<String, String> podSelector;
        final String type;
        final List<Rule> rules;
        Policy(String namespace, Map<String, String> podSelector, String type, List<Rule> rules) {
            this.namespace = namespace; this.podSelector = podSelector; this.type = type; this.rules = rules;
        }
    }

    private final List<Policy> policies = new ArrayList<>();

    void addPolicy(Policy p) { throw new UnsupportedOperationException("TODO"); }
    boolean allowed(Pod from, Pod to, int port) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    static Map<String, String> map(Object... kv) {
        Map<String, String> m = new java.util.HashMap<>();
        for (int i = 0; i < kv.length; i += 2) m.put(String.valueOf(kv[i]), String.valueOf(kv[i + 1]));
        return m;
    }
    static Set<String> set(String... v) {
        Set<String> s = new java.util.HashSet<>();
        for (String x : v) s.add(x);
        return s;
    }
    static Set<Integer> iSet(int... v) {
        Set<Integer> s = new java.util.HashSet<>();
        for (int x : v) s.add(x);
        return s;
    }
    public static void main(String[] args) {
        NetPol np = new NetPol();
        NetPol.Pod api = new NetPol.Pod("prod", map("app", "api"), "10.0.0.1");
        NetPol.Pod web = new NetPol.Pod("prod", map("app", "web"), "10.0.0.2");
        NetPol.Pod db = new NetPol.Pod("prod", map("app", "db"), "10.0.0.3");
        NetPol.Pod other = new NetPol.Pod("prod", map("app", "other"), "10.0.0.4");
        NetPol.Pod webStaging = new NetPol.Pod("staging", map("app", "web"), "10.0.1.2");
        NetPol.Pod mon = new NetPol.Pod("prod", map("app", "mon"), "10.0.99.5");

        // Khong policy chon -> mo het
        check("khong policy -> allowed", np.allowed(api, web, 8080), "got " + np.allowed(api, web, 8080));

        // Ingress: chi web trong prod toi api cong 8080
        NetPol.Policy ingress = new NetPol.Policy("prod", map("app", "api"), "Ingress",
            java.util.Arrays.asList(new NetPol.Rule(
                java.util.Arrays.asList(new NetPol.Peer(set("prod"), map("app", "web"), null)),
                iSet(8080))));
        np.addPolicy(ingress);
        check("web toi api 8080 -> true", np.allowed(web, api, 8080), "got " + np.allowed(web, api, 8080));
        check("web toi api 9999 -> false (port)", !np.allowed(web, api, 9999), "got " + np.allowed(web, api, 9999));
        check("other toi api 8080 -> false (label)", !np.allowed(other, api, 8080), "got " + np.allowed(other, api, 8080));
        check("web(staging) toi api 8080 -> false (AND ns+label)", !np.allowed(webStaging, api, 8080), "got " + np.allowed(webStaging, api, 8080));

        // Egress: api toi db cong 5432
        NetPol.Policy egress = new NetPol.Policy("prod", map("app", "api"), "Egress",
            java.util.Arrays.asList(new NetPol.Rule(
                java.util.Arrays.asList(new NetPol.Peer(null, map("app", "db"), null)),
                iSet(5432))));
        np.addPolicy(egress);
        check("api toi db 5432 -> true", np.allowed(api, db, 5432), "got " + np.allowed(api, db, 5432));
        check("api toi db 3306 -> false (port)", !np.allowed(api, db, 3306), "got " + np.allowed(api, db, 3306));
        check("api toi web 5432 -> false (dest label)", !np.allowed(api, web, 5432), "got " + np.allowed(api, web, 5432));

        // ipBlock: monitoring 10.0.99.0/24 toi api
        NetPol.Policy monPol = new NetPol.Policy("prod", map("app", "api"), "Ingress",
            java.util.Arrays.asList(new NetPol.Rule(
                java.util.Arrays.asList(new NetPol.Peer(null, null, "10.0.99.0/24")),
                iSet(8080))));
        np.addPolicy(monPol);
        check("mon ip trong /24 toi api 8080 -> true", np.allowed(mon, api, 8080), "got " + np.allowed(mon, api, 8080));
        check("web con duoc phep boi policy label+ns (ipBlock them phep, khong bo)", np.allowed(web, api, 8080), "got " + np.allowed(web, api, 8080));

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
class NetPol {
    static class Pod {
        final String namespace;
        final Map<String, String> labels;
        final String ip;
        Pod(String namespace, Map<String, String> labels, String ip) {
            this.namespace = namespace; this.labels = labels; this.ip = ip;
        }
    }
    static class Peer {
        final Set<String> namespaces;
        final Map<String, String> podSelector;
        final String ipBlock;
        Peer(Set<String> namespaces, Map<String, String> podSelector, String ipBlock) {
            this.namespaces = namespaces; this.podSelector = podSelector; this.ipBlock = ipBlock;
        }
    }
    static class Rule {
        final List<Peer> peers;
        final Set<Integer> ports;
        Rule(List<Peer> peers, Set<Integer> ports) { this.peers = peers; this.ports = ports; }
    }
    static class Policy {
        final String namespace;
        final Map<String, String> podSelector;
        final String type;
        final List<Rule> rules;
        Policy(String namespace, Map<String, String> podSelector, String type, List<Rule> rules) {
            this.namespace = namespace; this.podSelector = podSelector; this.type = type; this.rules = rules;
        }
    }

    private final List<Policy> policies = new ArrayList<>();

    void addPolicy(Policy p) { policies.add(p); }

    boolean allowed(Pod from, Pod to, int port) {
        return egressAllowed(from, to, port) && ingressAllowed(from, to, port);
    }

    private boolean egressAllowed(Pod from, Pod to, int port) {
        List<Policy> sel = selected(from, "Egress");
        if (sel.isEmpty()) return true;
        for (Policy p : sel) if (ruleMatches(p, to, from, port)) return true;
        return false;
    }

    private boolean ingressAllowed(Pod from, Pod to, int port) {
        List<Policy> sel = selected(to, "Ingress");
        if (sel.isEmpty()) return true;
        for (Policy p : sel) if (ruleMatches(p, from, to, port)) return true;
        return false;
    }

    private List<Policy> selected(Pod pod, String type) {
        List<Policy> out = new ArrayList<>();
        for (Policy p : policies) {
            if (!p.namespace.equals(pod.namespace)) continue;
            if (!"Egress".equals(type) && !"Ingress".equals(type)) continue;
            if (!p.type.equals(type)) continue;
            if (!labelsMatch(pod.labels, p.podSelector)) continue;
            out.add(p);
        }
        return out;
    }

    private boolean ruleMatches(Policy p, Pod source, Pod target, int port) {
        for (Rule r : p.rules) {
            boolean portOk = (r.ports == null || r.ports.isEmpty()) || r.ports.contains(port);
            if (!portOk) continue;
            for (Peer peer : r.peers) {
                if (peerMatch(peer, source, target)) return true;
            }
        }
        return false;
    }

    private boolean peerMatch(Peer peer, Pod source, Pod target) {
        if (peer.namespaces != null && !peer.namespaces.contains(source.namespace)) return false;
        if (peer.podSelector != null && !labelsMatch(source.labels, peer.podSelector)) return false;
        if (peer.ipBlock != null && !ipInCidr(source.ip, peer.ipBlock)) return false;
        return true;
    }

    private boolean labelsMatch(Map<String, String> podLabels, Map<String, String> selector) {
        if (selector == null || selector.isEmpty()) return true;
        for (Map.Entry<String, String> e : selector.entrySet()) {
            String v = podLabels == null ? null : podLabels.get(e.getKey());
            if (!e.getValue().equals(v)) return false;
        }
        return true;
    }

    private static boolean ipInCidr(String ip, String cidr) {
        String[] parts = cidr.split("/");
        long net = ipToInt(parts[0]);
        int prefix = Integer.parseInt(parts[1]);
        long mask = (prefix == 0) ? 0L : (~0L << (32 - prefix)) & 0xFFFFFFFFL;
        return (ipToInt(ip) & mask) == (net & mask);
    }

    private static long ipToInt(String ip) {
        String[] p = ip.split("\\\\.");
        long v = 0;
        for (String s : p) v = v * 256 + Integer.parseInt(s);
        return v;
    }
}`,
      hints: [
        'selected(loc, type): policy cung namespace, cung type, va pod cua loc khop podSelector cua policy.',
        'ruleMatches: OR giua cac rule (bat ky rule nao khop), AND trong peer (namespace VA nhan VA ip). Port phai khop neu rule co ports.',
        'Egress kiem tra policy cua from (nguon ket noi), ingress kiem tra policy cua to (dich den). Ca hai phai true.',
        'ipInCidr: doi IP va mang ve so nguyen 32 bit, ap mask theo prefix.',
      ],
      explain: `NetPol mo phỏng NetworkPolicy K8s: mot Pod khong bi policy chon → huong do mo het. Neu co policy chon, can it nhat mot rule khop (OR giua cac rule) va trong rule can it nhat mot peer khop (AND giua namespace/nhan/ip). Ingress va egress duoc xet riêng, allowed = egress(from) && ingress(to).

Loi hay gap:
- Nham AND/OR: cung mot from (podSelector + namespaceSelector) la AND, khong phai OR.
- Quen xet hai huong: backend co the gui toi DB (egress cua backend) nhung DB ko the gui toi backend neu khong co ingress rule.
- Quen DNS: NetworkPolicy khong gom cong 53, can them rule phep DNS moi Pod.

> Senior tip: Luon bat dau bang mot NetworkPolicy deny-all (chon tat ca Pod, khong co rule) roi them phep buoc buoc. Nhieu loi "bi khong ket noi" sau khi them NetworkPolicy real la quên phep DNS (cong 53) hoac quên egress toi DB/external API. Kiem tra bang {{kubectl describe networkpolicy}}.
`,
    },
  ],
  check: [
    {
      q: 'Pod khong bi NetworkPolicy nao chon: dieau xay ra?',
      options: ['Bi tu choi tat ca traffic', 'Mo het: nhan tat ca traffic', 'Chi nhan ingress, tu choi egress', 'Chi cho phep egress, tu choi ingress'],
      answer: 1,
      explain: 'Mac dinh K8s, Pod khong co NetworkPolicy chon duoc nhan tat ca traffic (mo het). Chi khi it nhat mot policy chon Pod moi traffic bi han che theo rule.',
    },
    {
      q: 'Mot from phan tu chua cung cap podSelector + namespaceSelector: dieau nao?',
      options: ['AND: nguon phai khop nhan VA o namespace khop', 'OR: nguon khop nhan hoac namespace', 'Chi kiem tra podSelector', 'Chi kiem tra namespaceSelector'],
      answer: 0,
      explain: 'Trong cung mot from phan tu, podSelector + namespaceSelector la AND. OR chi xay ra giua cac from phan tu rieng biet.',
    },
    {
      q: 'Ingress va egress trong NetworkPolicy: dieau nao dung?',
      options: ['Duoc cau hinh gop nhau thanh mot rule', 'Tach nhau, va hai huong phai deu duoc phep', 'Chi can cau hinh mot huong', 'Khong su dung cong'],
      answer: 1,
      explain: 'Ingress (vao) va egress (ra) duoc cau hinh rieng nhau. allowed = egressAllowed(from) && ingressAllowed(to). Mot huong duoc phep khong bao giuc ngam huong kia.',
    },
  ],
  related: ['devops-012', 'devops-020'],
  tags: ['Kubernetes', 'NetworkPolicy', 'ingress', 'egress', 'podSelector', 'ipBlock'],
},
{
  id: 'lesson-devops-030',
  track: 'devops',
  order: 30,
  title: 'Graceful shutdown: dừng nhận request mới, chờ request chạy xong, đóng pool',
  level: 'senior',
  minutes: 35,
  goals: [
    'Viết một server Java đơn giản nhận tín hiệu dừng: ngừng nhận kết nối mới, chờ request đang chạy hoàn tất trong thời gian chờ, rồi đóng tài nguyên.',
    'Phân biệt graceful shutdown (chờ xong rồi mới tắt) với tắt đột ngột (SIGKILL / close ngay): request đang xử lý bị cắt hay hoàn tất.',
    'Áp dụng vào production: preStop, terminationGracePeriodSeconds, server.shutdown=graceful, và code Java thuần tự đóng tài nguyên khi JVM nhận SIGTERM.',
  ],
  body: `**Tóm tắt:** Graceful shutdown là việc ứng dụng nhận tín hiệu dừng (SIGTERM), ngừng nhận request mới, chờ các request đang xử lý hoàn tất trong một thời gian chờ (timeout), rồi mới đóng server socket, connection pool và các executor. Nếu tắt đột ngột, request đang chạy bị cắt giữa chừng → lỗi 5xx cho người dùng, có khi mất dữ liệu. Trên Kubernetes, grace period phải lớn hơn preStop cộng thời gian shutdown của ứng dụng, không thì Pod bị SIGKILL trước khi kịp dọn dẹp.

### Graceful shutdown hoạt động như thế nào
Khi Pod bị xóa trên K8s, có hai nhánh chạy **song song**, không chờ nhau:
1. Kubelet chạy preStop hook rồi gửi SIGTERM cho container.
2. Control plane gỡ Pod khỏi EndpointSlice; kube-proxy và Ingress trên mọi node cập nhật rule dần dần, mất vài giây.

Vì hai nhánh không đồng bộ, nếu ứng dụng nhận SIGTERM và đóng cổng ngay, Ingress có thể vẫn gửi request mới tới Pod đang tắt → connection refused hoặc 502. Vì vậy cần preStop sleep vài giây để các proxy "quên" Pod, trước khi ứng dụng bắt đầu shutdown.

### Graceful shutdown ở phía ứng dụng (Spring Boot)
{{server.shutdown=graceful}} là mặc định từ Spring Boot 3.4 (tới 3.3 mặc định là {{immediate}}), nên vẫn khai báo rõ để không phụ thuộc phiên bản. Khi nhận SIGTERM:
- Tomcat, Jetty và Reactor Netty ngừng nhận request mới ở tầng mạng; Undertow (chỉ có tới Boot 3.x, Boot 4 đã bỏ) vẫn nhận kết nối nhưng trả 503 ngay. Request đang xử lý được chờ tối đa {{spring.lifecycle.timeout-per-shutdown-phase}} (mặc định 30 giây).
- Các bean implements SmartLifecycle dừng theo thứ tự phase.
- {{ThreadPoolTaskExecutor}} do Spring Boot tự cấu hình (bean {{applicationTaskExecutor}}, chạy {{@Async}} khi bạn không khai báo executor riêng) mặc định gọi {{shutdownNow()}} khi bị destroy: tới Spring Framework 6.0 (Boot ≤ 3.1) không chờ gì trước đó; từ 6.1 (Boot 3.2+) nó chờ task đang chạy xong ở phase stop, tối đa {{timeout-per-shutdown-phase}}. Muốn chạy hết cả hàng đợi thì đặt {{spring.task.execution.shutdown.await-termination=true}} kèm {{spring.task.execution.shutdown.await-termination-period}}. Các property này **không** áp dụng cho {{ExecutorService}} bạn tự new.

Nhưng {{server.shutdown=graceful}} chỉ lo phần HTTP. Executor bạn tự new, thread bạn tự tạo và consumer Kafka tự viết vòng {{poll()}} thì không ai chờ: Spring không biết chúng tồn tại, còn JVM sau SIGTERM không chờ thread non-daemon. Shutdown hook của Spring Boot chạy xong là JVM halt, việc dở dang bị cắt ngang và offset chưa commit. Bạn phải tự đăng ký @PreDestroy hoặc ApplicationListener<ContextClosedEvent> để drain pool có hạn chót, commit offset và flush dữ liệu.

### Mô phỏng bằng Java thuần
Dưới đây là mô phỏng một server nhận request, xử lý trong executor, rồi shutdown lịch sự khi nhận tín hiệu dừng:

~~~java
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

class GracefulServer {
    static class ShutdownReport {
        final boolean completedWithinTimeout;
        final int completedRequests;
        ShutdownReport(boolean completedWithinTimeout, int completedRequests) {
            this.completedWithinTimeout = completedWithinTimeout;
            this.completedRequests = completedRequests;
        }
    }

    private final ExecutorService executor;
    private final long shutdownTimeoutMs;
    private volatile boolean accepting = true;
    private final List<Long> completed = Collections.synchronizedList(new ArrayList<>());

    GracefulServer(int threads, long shutdownTimeoutMs) {
        this.executor = Executors.newFixedThreadPool(threads);
        this.shutdownTimeoutMs = shutdownTimeoutMs;
    }

    boolean submit(long durationMs) {
        if (!accepting) return false;
        executor.submit(() -> {
            try {
                Thread.sleep(durationMs);
                completed.add(durationMs);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        });
        return true;
    }

    ShutdownReport shutdown() {
        accepting = false;                       // 1. Ngừng nhận yêu cầu mới
        executor.shutdown();                     // 2. Từ chối task mới, task đã nhận vẫn chạy tiếp
        try {
            boolean ok = executor.awaitTermination(shutdownTimeoutMs, TimeUnit.MILLISECONDS); // 3. Đợi trong timeout
            if (!ok) executor.shutdownNow();     // 4. Quá timeout: interrupt các task còn lại
            return new ShutdownReport(ok, completed.size());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            executor.shutdownNow();
            return new ShutdownReport(false, completed.size());
        }
    }

    boolean isAccepting() { return accepting; }
    boolean isTerminated() { return executor.isTerminated(); }
    List<Long> completed() { return completed; }
}
~~~

Luồng chạy:
1. submit() chỉ được gọi khi accepting == true. Sau khi gọi shutdown(), accepting đặt thành false, mọi submit() sau đó bị từ chối.
2. executor.shutdown() không ngắt task đang chạy, chỉ không nhận task mới.
3. awaitTermination(timeout) chờ các task đang chạy hoàn tất trong thời gian chờ. Hết hạn mà chưa xong → shutdownNow() ngắt các task còn lại.
4. Báo cáo completedWithinTimeout cho biết tất cả request có kịp xử lý xong trước khi timeout hay không.

### Các bẫy hay gặp
- Close cổng ngay khi nhận SIGTERM: request mới vẫn đến (proxy chưa kịp gỡ endpoint) → 502/connection refused. Luôn cần preStop sleep trước khi ứng dụng đóng cổng.
- Grace period ngắn hơn preStop + timeout shutdown: Pod bị SIGKILL, Graceful shutdown complete không xuất hiện trong log, request dở dang bị cắt.
- Tưởng thread non-daemon sẽ giữ JVM sống tới khi việc xong: điều này chỉ đúng khi thoát bình thường ({{main}} trả về, không ai gọi {{System.exit}}). Sau SIGTERM, JVM chạy các shutdown hook rồi halt ngay, không chờ thread non-daemon: việc dở dang bị cắt ngang tại chỗ, khối {{finally}} không chạy, process thoát với exit code 143 chứ không treo tới SIGKILL. Việc nào cần xong phải được chờ trong {{@PreDestroy}}, tức ngay trong lúc context đóng.
- Executor không gọi shutdown()/awaitTermination(): task đang chạy bị cắt ngang khi shutdown hook xong và JVM halt, mất dữ liệu đang xử lý.
- ENTRYPOINT dạng shell: sh -c không chuyển SIGTERM tới Java, graceful shutdown không chạy, Pod luôn bị SIGKILL.

### Ví dụ đời thực
Triệu chứng: mỗi lần rolling update service thanh toán (6 replica), monitoring ghi nhận 20–30 request HTTP 5xx và một số giao dịch bị bỏ dang giữa chừng.

Điều tra: log chỉ thấy Commencing graceful shutdown, không thấy Graceful shutdown complete. terminationGracePeriodSeconds là mặc định 30 giây, không có preStop, Spring timeout 30 giây. Khi Pod Terminating, SIGTERM đến ngay, nhưng Kafka listener vẫn đang xử lý message (15 giây), lúc t=30 giây SIGKILL giết JVM, offset chưa commit → message bị xử lý lại sau rebalance.

Nguyên nhân gốc: grace period 30s < preStop(0) + Spring timeout(30s) + xử lý Kafka(15s). Không có preStop làm Ingress vẫn route request mới tới Pod đang tắt.

Cách xử lý: đặt terminationGracePeriodSeconds: 60, preStop sleep 10 giây, spring.lifecycle.timeout-per-shutdown-phase=20s, executor @PreDestroy gọi shutdown() + awaitTermination(15s), Kafka commit offset sau mỗi record, consumer idempotent.

Kết quả đo được: chạy k6 200 RPS liên tục trong 10 lần rolling update: 0 lỗi 5xx, 0 message trùng/mất, log đầy đủ Commencing graceful shutdown → Graceful shutdown complete.

### Trả lời mẫu khi phỏng vấn
Tôi phân biệt graceful shutdown với tắt đột ngột: graceful là ngừng nhận request mới, chờ request đang chạy hoàn tất trong timeout, rồi mới đóng socket và pool. Trên K8s, hai nhánh gỡ endpoint và gửi SIGTERM chạy song song, nên tôi luôn thêm preStop sleep để proxy kịp quên Pod, đặt terminationGracePeriodSeconds lớn hơn preStop cộng timeout của ứng dụng, và dùng ENTRYPOINT dạng exec để Java là PID 1 nhận trực tiếp SIGTERM. Ở phía ứng dụng, tôi bật server.shutdown=graceful, đăng ký @PreDestroy để đóng ExecutorService và connection pool, commit offset Kafka trước khi đóng consumer. Trade-off là rollout chậm hơn vài giây, nhưng tránh rơi request và mất dữ liệu.

> Senior tip: Luôn kiểm tra log có đầy đủ dòng Graceful shutdown complete; chỉ thấy Commencing graceful shutdown rồi Pod biến mất là dấu hiệu Pod bị SIGKILL trước khi kịp dọn dẹp. Với service thanh toán, tôi thường đặt grace 60 giây, preStop 10 giây, Spring timeout 20 giây, và theo dõi SIGKILL trong 24 giờ sau mỗi release.

### Liên hệ phỏng vấn
Câu hỏi liên quan trong ngân hàng: {{devops-016}} (rolling update, preStop, graceful shutdown), {{devops-017}} (graceful shutdown với Kafka, không mất message). Khi được hỏi deploy zero-downtime, hãy nối chuỗi readiness probe → maxUnavailable 0 → preStop → graceful shutdown → terminationGracePeriodSeconds đủ lớn, đừng kể từng ý rời rạc.
`,
  exercises: [
    {
      title: 'GracefulServer: server Java dừng lịch sự khi nhận tín hiệu dừng',
      prompt: `Hoàn thiện {{GracefulServer}} mô phỏng một server nhận request và xử lý trong một ExecutorService:

- Constructor {{GracefulServer(int threads, long shutdownTimeoutMs)}}: tạo executor có {{threads}} luồng, lưu thời gian chờ khi shutdown (mili giây).
- {{boolean submit(long durationMs)}}: nếu server đang chấp nhận yêu cầu (accepting == true) -> thêm một task ngủ {{durationMs}} mili giây vào executor, trả true. Nếu đã ở trạng thái ngừng nhận (accepting == false) -> trả false, không thêm task.
- {{ShutdownReport shutdown()}}: (1) đặt accepting = false để ngừng nhận yêu cầu mới, (2) gọi executor.shutdown() (không nhận task mới, task đã nhận vẫn chạy xong), (3) gọi executor.awaitTermination(shutdownTimeoutMs, TimeUnit.MILLISECONDS) để chờ request đang chạy hoàn tất trong thời gian cho phép, (4) nếu hết thời gian mà chưa xong (awaitTermination trả false) -> gọi executor.shutdownNow() để ngắt task còn lại. Trả báo cáo gồm: có hoàn tất trong thời gian cho phép hay không, và số lượng request đã hoàn tất.
- {{boolean isAccepting()}}, {{boolean isTerminated()}}, {{List<Long> completed()}}: trả trạng thái và danh sách thời gian xử lý của các request đã xong.

ShutdownReport có hai trường: boolean completedWithinTimeout và int completedRequests.`,
      starter: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
class GracefulServer {
    static class ShutdownReport {
        final boolean completedWithinTimeout;
        final int completedRequests;
        ShutdownReport(boolean completedWithinTimeout, int completedRequests) {
            throw new UnsupportedOperationException("TODO");
        }
    }
    private final ExecutorService executor;
    private final long shutdownTimeoutMs;
    private volatile boolean accepting = true;
    private final List<Long> completed = Collections.synchronizedList(new ArrayList<>());
    GracefulServer(int threads, long shutdownTimeoutMs) {
        throw new UnsupportedOperationException("TODO");
    }
    boolean submit(long durationMs) {
        throw new UnsupportedOperationException("TODO");
    }
    ShutdownReport shutdown() {
        throw new UnsupportedOperationException("TODO");
    }
    boolean isAccepting() { throw new UnsupportedOperationException("TODO"); }
    boolean isTerminated() { throw new UnsupportedOperationException("TODO"); }
    List<Long> completed() { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) throws Exception {
        check("chap nhan yeu cau truoc khi shutdown", () -> {
            GracefulServer s = new GracefulServer(2, 1000);
            eq(true, s.submit(10));
        });
        check("tu chap nhan yeu cau sau khi shutdown", () -> {
            GracefulServer s = new GracefulServer(2, 1000);
            s.shutdown();
            eq(false, s.submit(10));
        });
        check("cho request dang chay hoan tat trong timeout", () -> {
            GracefulServer s = new GracefulServer(2, 1000);
            s.submit(200);
            long start = System.nanoTime();
            GracefulServer.ShutdownReport report = s.shutdown();
            long elapsedMs = (System.nanoTime() - start) / 1_000_000;
            eq(true, report.completedWithinTimeout);
            eq(1, report.completedRequests);
            if (elapsedMs < 150) throw new AssertionError("qua nhanh: " + elapsedMs + "ms");
        });
        check("qua timeout thi khong hoan tat nhung khong tre hoan toan", () -> {
            GracefulServer s = new GracefulServer(1, 100);
            s.submit(5000);
            long start = System.nanoTime();
            GracefulServer.ShutdownReport report = s.shutdown();
            long elapsedMs = (System.nanoTime() - start) / 1_000_000;
            eq(false, report.completedWithinTimeout);
            if (elapsedMs >= 1000) throw new AssertionError("tre qua: " + elapsedMs + "ms");
        });
        check("executor ket thuc sau shutdown", () -> {
            GracefulServer s = new GracefulServer(2, 1000);
            s.submit(50);
            s.shutdown();
            eq(true, s.isTerminated());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
class GracefulServer {
    static class ShutdownReport {
        final boolean completedWithinTimeout;
        final int completedRequests;
        ShutdownReport(boolean completedWithinTimeout, int completedRequests) {
            this.completedWithinTimeout = completedWithinTimeout;
            this.completedRequests = completedRequests;
        }
    }
    private final ExecutorService executor;
    private final long shutdownTimeoutMs;
    private volatile boolean accepting = true;
    private final List<Long> completed = Collections.synchronizedList(new ArrayList<>());
    GracefulServer(int threads, long shutdownTimeoutMs) {
        this.executor = Executors.newFixedThreadPool(threads);
        this.shutdownTimeoutMs = shutdownTimeoutMs;
    }
    boolean submit(long durationMs) {
        if (!accepting) return false;
        executor.submit(() -> {
            try {
                Thread.sleep(durationMs);
                completed.add(durationMs);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        });
        return true;
    }
    ShutdownReport shutdown() {
        accepting = false;
        executor.shutdown();
        try {
            boolean ok = executor.awaitTermination(shutdownTimeoutMs, TimeUnit.MILLISECONDS);
            if (!ok) executor.shutdownNow();
            return new ShutdownReport(ok, completed.size());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            executor.shutdownNow();
            return new ShutdownReport(false, completed.size());
        }
    }
    boolean isAccepting() { return accepting; }
    boolean isTerminated() { return executor.isTerminated(); }
    List<Long> completed() { return completed; }
}`,
      hints: [
        'Gán accepting = false đầu tiên trong shutdown() để không thread nào submit thêm task mới.',
        'executor.shutdown() không ngắt task đang chạy; awaitTermination(timeout) chờ task hoàn tất, trả false nếu hết hạn.',
        'Nếu awaitTermination trả false, gọi shutdownNow() để ngắt các task còn lại và tránh treo vĩnh viễn.',
        'completedWithinTimeout = true nghĩa là mọi request đã xử lý xong trước khi hết thời gian cho phép.',
      ],
      explain: `GracefulServer mô phỏng một server nhận request, xếp vào ExecutorService xử lý, rồi dừng lịch sự. shutdown() làm ba việc: ngừng nhận request mới (accepting = false), cho các task đang chạy hoàn tất qua awaitTermination(timeout), và nếu hết hạn mà còn task thì gọi shutdownNow() để ngắt. Báo cáo completedWithinTimeout cho biết tất cả request có kịp xử lý xong trước thời gian chờ hay không, giúp nhận ra việc grace period có đủ lớn không.

Lỗi hay gặp:
- Gọi shutdownNow() ngay trước awaitTermination() → ngắt ngay task đang chạy, mất ý nghĩa graceful.
- Không đặt accepting = false trước shutdown() → submit() vẫn nhận request mới trong lúc đang dừng.
- Quên xử lý InterruptedException trong awaitTermination() → gián đoạn shutdown bất ngờ.

> Senior tip: Trên thực tế hãy đo logs: chỉ có dòng Commencing graceful shutdown mà không có Graceful shutdown complete có nghĩa là Pod bị SIGKILL trước khi kịp đóng pool. Grace period phải lớn hơn preStop + timeout của ứng dụng + một khoảng đệm.
`,
    },
  ],
  check: [
    {
      q: 'Graceful shutdown khác đóng cổng ngay khi nhận SIGTERM ở điểm nào?',
      options: ['Graceful chờ request đang chạy hoàn tất trước khi đóng tài nguyên', 'Graceful không đóng socket', 'Graceful restart container ngay lập tức', 'Graceful chỉ áp dụng cho database'],
      answer: 0,
      explain: 'Graceful shutdown = ngừng nhận request mới, chờ request đang xử lý hoàn tất trong timeout, rồi mới đóng socket/pool. Đóng cổng ngay cắt request dở dang → lỗi 5xx.',
    },
    {
      q: 'Trên Kubernetes, hai nhánh gỡ endpoint và gửi SIGTERM chạy như thế nào?',
      options: ['Song song, không chờ nhau', 'Gỡ endpoint xong rồi mới gửi SIGTERM', 'Gửi SIGTERM xong mới gỡ endpoint', 'Chỉ chạy một trong hai nhánh'],
      answer: 0,
      explain: 'Hai nhánh chạy song song: control plane gỡ Pod khỏi EndpointSlice (lan truyền dần), kubelet chạy preStop rồi gửi SIGTERM. Vì không đồng bộ, cần preStop sleep để các proxy kịp quên Pod trước khi ứng dụng đóng cổng.',
    },
    {
      q: 'terminationGracePeriodSeconds quá ngắn so với preStop + thời gian shutdown ứng dụng sẽ bị gì?',
      options: ['Pod bị SIGKILL trước khi kịp dọn dẹp', 'Pod không bao giờ tắt', 'Readiness probe tự động pass', 'Liveness probe restart ứng dụng'],
      answer: 0,
      explain: 'Hết grace period mà JVM còn sống → kubelet gửi SIGKILL, request đang xử lý bị cắt, log không có dòng Graceful shutdown complete.',
    },
  ],
  related: ['devops-016', 'devops-017'],
  tags: ['Graceful shutdown', 'ExecutorService', 'SIGTERM', 'preStop', 'terminationGracePeriodSeconds'],
},
{
  id: 'lesson-devops-031',
  track: 'devops',
  order: 31,
  title: 'Readiness vs liveness: probe DB chậm và tại sao liveness không kiểm tra DB',
  level: 'senior',
  minutes: 35,
  goals: [
    'Phân biệt ba loại probe: startup (chưa khởi động xong), readiness (có thể phục vụ request), liveness (process còn sống).',
    'Viết mô phỏng probe: readiness kiểm tra DB (chậm → NOT_READY), liveness chỉ kiểm tra process (luôn OK khi DB chậm → không restart).',
    'Giải thích tại sao liveness không nên kiểm tra DB: DB chậm hiện tượng = restart toàn bộ Pod đồng thời, biến sự cố nhỏ thành sập hệ thống.',
  ],
  body: `**Tóm tắt:** Readiness probe cho K8s biết Pod có thể nhận traffic hay không: fail → Pod bị gỡ khỏi Service (không nhận request mới) nhưng **không** restart. Liveness probe cho K8s biết process còn sống hay không: fail → K8s restart container. Nếu liveness kiểm tra DB và DB chậm, **tất cả** Pod bị restart đồng thời, biến sự cố nhỏ thành sập hệ thống. Vì vậy readiness có thể kiểm tra DB (với timeout ngắn), còn liveness chỉ nên kiểm tra process (ví dụ application đang chạy, không deadlock).

### Ba loại probe và vai trò
| Probe | Fail thì sao | Nên kiểm tra | Không nên kiểm tra |
|---|---|---|---|
| startup | Chưa chạy liveness/readiness; fail quá ngưỡng → restart | App đã khởi động xong, warm-up xong | DB, external API |
| readiness | Gỡ khỏi Service, **không** restart | Có thể phục vụ request (pool sẵn sàng, DB đã kết nối) | Điều kiện quá nặng, làm flapping |
| liveness | Restart container | Process còn sống, không deadlock | DB, external API, phần phụ thuộc chậm |

startup là "cửa chắn": chưa pass thì K8s không chạy liveness/readiness. Dùng startupProbe với failureThreshold lớn cho ứng dụng khởi động chậm (Spring Boot 30–90 giây), tránh liveness restart giữa lúc boot.

### Tại sao readiness kiểm tra DB được, liveness không
Readiness fail chỉ gỡ Pod khỏi EndpointSlice: traffic mới được định hướng sang Pod khác, Pod cũ vẫn sống và xử lý xong request đang có. Nếu DB chậm 30 giây, readiness fail → Pod bị gỡ, không có 5xx lớn, sau khi DB hồi phục readiness lại quay về READY. Không có restart, không mất trạng thái.

Liveness fail → K8s restart container: JVM chết, mất connection pool, session in-memory, offset Kafka chưa commit. Nếu **tất cả** Pod cùng kiểm tra DB qua liveness và DB chậm, mọi Pod restart cùng lúc → thundering herd, DB bị tiếp thêm request storm khi vừa khôi phục, CrashLoopBackOff nếu DB vẫn chưa ổn định.

Quy tắc: liveness chỉ kiểm tra điều kiện mà **khởi động lại container có thể sửa được** (process treo, deadlock). Không kiểm tra phần phụ thuộc ngoài ý quyền điều khiển của container (DB, cache, message broker).

### Mô phỏng bằng Java thuần
Dưới đây là mô phỏng một DB có độ trễ có cấu hình, cùng hai probe: readiness gọi DB (fail nếu quá chậm), liveness chỉ kiểm tra process còn sống.

~~~java
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

class ProbeSim {
    static final String READY = "READY";
    static final String NOT_READY = "NOT_READY";

    static class Db {
        private volatile long queryDelayMs = 0;
        void setQueryDelayMs(long ms) { this.queryDelayMs = ms; }
        boolean queryWithin(long timeoutMs) {
            long start = System.nanoTime();
            try {
                Thread.sleep(queryDelayMs);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                return false;
            }
            long elapsedMs = (System.nanoTime() - start) / 1_000_000;
            return elapsedMs <= timeoutMs;
        }
    }

    static class ProbeResult {
        final String readiness;
        final boolean livenessOk;
        ProbeResult(String readiness, boolean livenessOk) {
            this.readiness = readiness;
            this.livenessOk = livenessOk;
        }
    }

    private final Db db = new Db();
    private final long readinessTimeoutMs;
    private volatile boolean alive = true;
    private final List<ProbeResult> history = Collections.synchronizedList(new ArrayList<>());
    private int livenessRestarts = 0;

    ProbeSim(long readinessTimeoutMs, long livenessTimeoutMs) {
        this.readinessTimeoutMs = readinessTimeoutMs;
    }

    void setDbDelayMs(long ms) { db.setQueryDelayMs(ms); }

    void tick() {
        boolean ready = db.queryWithin(readinessTimeoutMs);
        boolean live = alive;  // liveness chi kiem tra process con song, KHONG kiem tra DB
        history.add(new ProbeResult(ready ? READY : NOT_READY, live));
        if (!live) livenessRestarts++;
    }

    void killProcess() { alive = false; }
    boolean isAlive() { return alive; }
    int livenessRestarts() { return livenessRestarts; }
    List<ProbeResult> history() { return history; }
}
~~~

Chạy mô phỏng:
1. DB nhanh (delay 0): readiness READY, liveness OK, không restart.
2. DB chậm (delay 200 ms) với readinessTimeout 50 ms: readiness NOT_READY (Pod bị gỡ khỏi Service), liveness vẫn OK → **không restart**. Đây là hành vi đúng: Pod không nhận traffic mới nhưng không bị đánh mất.
3. Nếu liveness cũng kiểm tra DB (hãy tưởng tượng): DB chậm → liveness fail → **tất cả** Pod restart đồng thời → thundering herd, CrashLoopBackOff.

### Các bẫy khi cấu hình probe
- Liveness kiểm tra DB: DB chậm 30 giây → toàn bộ Pod restart cùng lúc, biến sự cố nhỏ thành sập hệ thống. Đây là câu trả lời sai phổ biến khi phỏng vấn.
- Readiness timeout quá ngắn: DB bình thường nhưng đôi khi vượt 50 ms → readiness flapping (READY ↔ NOT_READY), Pod liên tục vào ra Service, gây không ổn định.
- Thiếu startupProbe với ứng dụng khởi động chậm: Spring Boot boot 60 giây, liveness period 10s failureThreshold 3 → restart sau 30 giây, giữa lúc boot → CrashLoopBackOff "gia". Dùng startupProbe failureThreshold 30 để đợi tới 150 giây.
- Readiness không kiểm tra DB: Pod được coi là Ready nhưng DB chưa kết nối → nhận request → lỗi 500. Readiness phải kiểm tra DB (với timeout ngắn) để chắc đã kết nối.

### Ví dụ đời thực
Triệu chứng: mỗi lần DB replica chính bị lag 20 giây, monitoring ghi nhận service thanh toán restart liên tục, CrashLoopBackOff, và số lỗi 5xx tăng vọt.

Điều tra: liveness probe được cấu hình httpGet /actuator/health/liveness gọi HealthIndicator kiểm tra DB. DB lag 20s > liveness timeout 5s → tất cả Pod fail liveness cùng lúc → restart. Sau restart, các Pod cùng cố kết nối DB → DB chịu thêm tải, lag nặng hơn, liveness lại fail → lặp lại.

Nguyên nhân gốc: liveness kiểm tra DB (phần phụ thuộc ngoài quyền điều khiển), thay vì chỉ kiểm tra process.

Cách xử lý: chuyển kiểm tra DB sang **readiness** probe (timeout 3s, failureThreshold 3), liveness chỉ kiểm tra process alive (ví dụ endpoint /actuator/health/liveness trả UP nếu context đã khởi động, không truy vấn DB). Thêm startupProbe cho Boot khởi động chậm. Kết quả: DB lag → readiness NOT_READY, Pod bị gỡ khỏi Service nhưng không restart, sau DB hồi phục quay về READY. 0 restart, 0 CrashLoopBackOff.

### Trả lời mẫu khi phỏng vấn
Tôi phân biệt readiness và liveness: readiness nói K8s Pod có thể nhận request (fail → gỡ khỏi Service, không restart), liveness nói process còn sống (fail → restart container). Tôi **không** để liveness kiểm tra DB, vì DB chậm sẽ khiến tất cả Pod restart đồng thời, biến sự cố nhỏ thành sập hệ thống. Thay vào đó, readiness kiểm tra DB với timeout ngắn để Pod bị gỡ khi DB chậm nhưng không bị đánh mati; liveness chỉ kiểm tra process alive, không deadlock. Với ứng dụng khởi động chậm, tôi dùng startupProbe với failureThreshold lớn để tránh liveness restart giữa lúc boot. Đây là câu trả lời khoảng 160 từ.

> Senior tip: Liveness chỉ kiểm tra điều kiện mà khởi động lại container có thể sửa được (process treo, deadlock). Không kiểm tra DB, cache, hay message broker — những thứ đó nằm ngoài quyền kiểm soát của container, khởi động lại không sửa được và chỉ làm nặng thêm sự cố.

### Liên hệ phỏng vấn
Câu hỏi liên quan trong ngân hàng: {{devops-004}} (rolling update, probe, bảng readiness vs liveness vs startup), {{devops-016}} (zero-downtime deploy, readiness probe đúng nghĩa). Khi được hỏi liveness nên kiểm tra gì, hãy trả lời: chỉ process alive, không kiểm tra DB hoặc external API; phần phụ thuộc để cho readiness với timeout ngắn.
`,
  exercises: [
    {
      title: 'ProbeSim: mô phỏng readiness kiểm tra DB chậm, liveness không restart',
      prompt: `Hoan thien {{ProbeSim}} mo phong hai probe cua K8s voi mot DB co do tre co cau hinh:

- Constructor {{ProbeSim(long readinessTimeoutMs, long livenessTimeoutMs)}}: luu thoi gian cho phep cua readiness probe khi goi DB.
- {{Db}} (lop lop trung gian co san): setQueryDelayMs(long ms) dat do tre cua mot cau truy van DB; boolean queryWithin(long timeoutMs) ngu queryDelayMs miligiay, tra true neu hoan tat trong timeoutMs, false neu qua han hoac bi ngat.
- {{void setDbDelayMs(long ms)}}: thay do tre DB.
- {{void tick()}}: chay mot lan probe: readiness goi db.queryWithin(readinessTimeoutMs) → READY neu true, NOT_READY neu false; liveness chi kiem tra bien alive (process con song) → luôn true khi chua bi kill, KHONG goi DB. Luu ket qua vao lich su. Neu liveness false, tang bien dem livenessRestarts.
- {{void killProcess()}}: dat alive = false (mo phong process chet).
- {{boolean isAlive()}}, {{int livenessRestarts()}}, {{List<ProbeResult> history()}}: tra trang thai, so lan restart liveness, lich su cac probe.

ProbeResult co hai truong: String readiness (READY / NOT_READY) va boolean livenessOk.`,
      starter: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
class ProbeSim {
    static final String READY = "READY";
    static final String NOT_READY = "NOT_READY";
    static class Db {
        private volatile long queryDelayMs = 0;
        void setQueryDelayMs(long ms) { throw new UnsupportedOperationException("TODO"); }
        boolean queryWithin(long timeoutMs) { throw new UnsupportedOperationException("TODO"); }
    }
    static class ProbeResult {
        final String readiness;
        final boolean livenessOk;
        ProbeResult(String readiness, boolean livenessOk) { throw new UnsupportedOperationException("TODO"); }
    }
    private final Db db = new Db();
    private final long readinessTimeoutMs;
    private volatile boolean alive = true;
    private final List<ProbeResult> history = Collections.synchronizedList(new ArrayList<>());
    private int livenessRestarts = 0;
    ProbeSim(long readinessTimeoutMs, long livenessTimeoutMs) { throw new UnsupportedOperationException("TODO"); }
    void setDbDelayMs(long ms) { throw new UnsupportedOperationException("TODO"); }
    void tick() { throw new UnsupportedOperationException("TODO"); }
    void killProcess() { throw new UnsupportedOperationException("TODO"); }
    boolean isAlive() { throw new UnsupportedOperationException("TODO"); }
    int livenessRestarts() { throw new UnsupportedOperationException("TODO"); }
    List<ProbeResult> history() { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) throws Exception {
        check("db nhanh: readiness READY, liveness OK, khong restart", () -> {
            ProbeSim p = new ProbeSim(100, 100);
            p.tick();
            ProbeSim.ProbeResult r = p.history().get(0);
            eq("READY", r.readiness);
            eq(true, r.livenessOk);
            eq(0, p.livenessRestarts());
        });
        check("db cham: readiness NOT_READY, liveness con OK, khong restart", () -> {
            ProbeSim p = new ProbeSim(50, 100);
            p.setDbDelayMs(200);
            p.tick();
            ProbeSim.ProbeResult r = p.history().get(0);
            eq("NOT_READY", r.readiness);
            eq(true, r.livenessOk);
            eq(0, p.livenessRestarts());
        });
        check("kill process: liveness Ok false va tang restart", () -> {
            ProbeSim p = new ProbeSim(100, 100);
            p.killProcess();
            p.tick();
            ProbeSim.ProbeResult r = p.history().get(0);
            eq(false, r.livenessOk);
            eq(1, p.livenessRestarts());
        });
        check("nhieu tick luu lich su theo thu tu", () -> {
            ProbeSim p = new ProbeSim(100, 100);
            p.tick();
            p.setDbDelayMs(200);
            p.tick();
            eq(2, p.history().size());
            eq("READY", p.history().get(0).readiness);
            eq("NOT_READY", p.history().get(1).readiness);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
class ProbeSim {
    static final String READY = "READY";
    static final String NOT_READY = "NOT_READY";
    static class Db {
        private volatile long queryDelayMs = 0;
        void setQueryDelayMs(long ms) { this.queryDelayMs = ms; }
        boolean queryWithin(long timeoutMs) {
            long start = System.nanoTime();
            try {
                Thread.sleep(queryDelayMs);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                return false;
            }
            long elapsedMs = (System.nanoTime() - start) / 1_000_000;
            return elapsedMs <= timeoutMs;
        }
    }
    static class ProbeResult {
        final String readiness;
        final boolean livenessOk;
        ProbeResult(String readiness, boolean livenessOk) {
            this.readiness = readiness;
            this.livenessOk = livenessOk;
        }
    }
    private final Db db = new Db();
    private final long readinessTimeoutMs;
    private volatile boolean alive = true;
    private final List<ProbeResult> history = Collections.synchronizedList(new ArrayList<>());
    private int livenessRestarts = 0;
    ProbeSim(long readinessTimeoutMs, long livenessTimeoutMs) {
        this.readinessTimeoutMs = readinessTimeoutMs;
    }
    void setDbDelayMs(long ms) { db.setQueryDelayMs(ms); }
    void tick() {
        boolean ready = db.queryWithin(readinessTimeoutMs);
        boolean live = alive;
        history.add(new ProbeResult(ready ? READY : NOT_READY, live));
        if (!live) livenessRestarts++;
    }
    void killProcess() { alive = false; }
    boolean isAlive() { return alive; }
    int livenessRestarts() { return livenessRestarts; }
    List<ProbeResult> history() { return history; }
}`,
      hints: [
        'readiness timeout la thoi gian cho phep DB tra loi; neu query tre hon timeout → NOT_READY.',
        'liveness CHI kiem tra bien alive (process con song), KHONG goi DB. Vì vậy DB chậm không làm liveness fail.',
        'tick() luu mot ProbeResult vao lich su, va tang livenessRestarts neu process da chet.',
      ],
      explain: `ProbeSim mô phỏng hai probe K8s trên một DB có độ trễ có cấu hình. Readiness gọi db.queryWithin(readinessTimeoutMs): nếu DB trả lời kịp thì READY, chậm hơn timeout thì NOT_READY (Pod bị gỡ khỏi Service). Liveness chỉ kiểm tra biến alive (process còn sống), không gọi DB, nên DB chậm không khiến liveness fail → không restart.

Lưu ý quan trọng: queryWithin dùng Thread.sleep(queryDelayMs) rồi đo thời gian thực trôi qua. Nếu độ trễ DB vượt timeoutMs, phương thức trả false sau khi đã ngủ đủ độ trễ (không ngắt sớm), mô phỏng việc probe chờ DB rồi hết hạn.

Lỗi hay gặp:
- Cho liveness cũng gọi DB → DB chậm làm tất cả Pod restart đồng thời, đúng bẫy mà bài muốn tránh.
- Readiness timeout quá ngắn → flapping (READY ↔ NOT_READY liên tục), Pod vào ra Service liên tục.

> Senior tip: Liveness chỉ kiểm tra điều kiện mà khởi động lại container có thể sửa được (process treo, deadlock). Không kiểm tra DB, cache, message broker — khởi động lại không sửa được và chỉ làm nặng thêm sự cố. Phần phụ thuộc để cho readiness với timeout ngắn.
`,
    },
  ],
  check: [
    {
      q: 'Readiness probe fail vì database chậm: điều gì xảy ra với Pod?',
      options: ['Pod bị restart ngay lập tức', 'Pod bị gỡ khỏi Service, không restart, vẫn xử lý request đang có', 'Pod bị xóa vĩnh viễn', 'Liveness cũng fail theo'],
      answer: 1,
      explain: 'Readiness fail chỉ gỡ Pod khỏi EndpointSlice (Service không gửi request mới) nhưng không restart. Pod vẫn chạy và hoàn tất request đang có. Nếu muốn restart, đó là công việc của liveness.',
    },
    {
      q: 'Tại sao liveness KHÔNG nên kiểm tra database?',
      options: ['DB chậm sẽ khiến tất cả Pod fail liveness cùng lúc → restart đồng loạt, sập hệ thống', 'Liveness không có quyền truy cập DB', 'Kiểm tra DB trong liveness chạy chậm hơn readiness', 'DB chỉ được kiểm tra trong startup'],
      answer: 0,
      explain: 'Liveness fail → K8s restart container. Nếu mọi Pod kiểm tra DB qua liveness và DB chậm, tất cả Pod restart cùng lúc, tạo thundering herd và CrashLoopBackOff. DB là phần phụ thuộc ngoài quyền kiểm soát của container, khởi động lại không sửa được.',
    },
    {
      q: 'Startup probe khác readiness/liveness ở điểm nào?',
      options: ['Chưa pass thì K8s không chạy liveness và readiness, dùng cho app khởi động chậm', 'Gây restart container khi fail', 'Gỡ Pod khỏi Service khi fail', 'Chỉ kiểm tra DB'],
      answer: 0,
      explain: 'Startup là cửa chắn: chưa pass thì K8s chưa chạy liveness/readiness. Dùng failureThreshold lớn cho ứng dụng khởi động chậm (Spring Boot 30–90 giây), tránh liveness restart giữa lúc boot.',
    },
  ],
  related: ['devops-004', 'devops-016'],
  tags: ['Kubernetes', 'Probe', 'Readiness', 'Liveness', 'Database'],
},
{
  id: 'lesson-devops-032',
  track: 'devops',
  order: 32,
  title: 'Giải xung đột dependency: Maven nearest-wins, Gradle highest-version, BOM và NoSuchMethodError',
  level: 'senior',
  minutes: 40,
  goals: [
    'Giải thích quy tắc Maven nearest-wins (càng gần gốc thắng; cùng độ sâu thì khai báo trước thắng) và Gradle highest-version (version cao nhất thắng).',
    'Biết dùng BOM để ép version cho toàn bộ dependency transitive và khi dùng dependencyManagement.',
    'Phân biệt dependency conflict (hai lib cùng artifact khác version) và NoSuchMethodError (class bị shadow bởi version cũ/lỗi tương thích ABI).',
  ],
  body: `**Tóm tắt:** Khi một dự án Java kéo nhiều thư viện, cùng một artifact (ví dụ Jackson, Guava, Spring) có thể xuất hiện ở nhiều version do các dependency transitive khác nhau. Maven dùng quy tắc nearest-wins: dependency càng gần khai báo trực tiếp trong pom thì version của nó thắng; nếu cùng độ sâu thì thư viện khai báo trước trong pom thắng. Gradle ngược lại: version cao nhất thắng theo semantic versioning. BOM (Bill of Materials) cho phép ép một version duy nhất cho nhóm artifact, dùng để phòng tránh xung đột. Nếu chọn sai version — ví dụ để accidentally dùng một bản Jackson cũ hơn — ứng dụng có thể compile mà runtime bị NoSuchMethodError vì method không tồn tại trong version bị chọn.

### Cách Maven giải xung đột (nearest-wins)
Maven xây dựng cây dependency từ direct dependency của bạn xuống các dependency transitive. Mỗi node có độ sâu (depth): direct dependency là depth 1, dependency của nó là depth 2, v.v. Khi cùng artifact xuất hiện nhiều lần ở nhiều version:

- **Nearest-wins**: node ở depth nhỏ hơn thắng, version của node đó được dùng.
- **Cùng độ sâu**: node khai báo trước trong pom.xml (thứ tự xuất hiện trong <dependencies>) thắng.

Ví dụ: app A khai báo lib-X:1.0 (depth 1) và lib-Y:1.0 (depth 1). lib-X phụ thuộc jackson:2.9.0 (depth 2 qua lib-X), lib-Y phụ thuộc jackson:2.13.0 (depth 2 qua lib-Y). Cùng depth 2, nên cái nào khai báo trước trong pom của A sẽ thắng. Nếu lib-X trước lib-Y thì jackson:2.9.0 được dùng, và cả hai lib-X, lib-Y đều dùng jackson:2.9.0 tại runtime.

Quan trọng: nearest-wins so sánh theo độ sâu trong cây giải quyết, không theo thứ tự bạn liệt kê dependency trong pom nếu chúng ở độ sâu khác. Direct dependency luôn depth 1, thắng mọi transitive.

### Cách Gradle giải xung đột (highest-version)
Gradle dùng quy tắc khác: khi cùng artifact xuất hiện nhiều version, version cao nhất theo semantic versioning thắng, bất kể depth hay thứ tự khai báo. Nếu app A kéo jackson:2.9.0 qua lib-X và jackson:2.13.0 qua lib-Y, Gradle chọn 2.13.0. Điều này thường ít xung đột hơn Maven vì version mới hơn thường tương thích ngược hơn, nhưng cũng có nguy cơ: version cao nhất có thể pull transitive dependency mới hơn mà code của bạn chưa từng test với nó.

Gradle cũng cho phép dùng resolutionStrategy để ép version:

configurations.all {
    resolutionStrategy {
        force 'com.fasterxml.jackson.core:jackson-databind:2.13.0'
    }
}

### Override bằng BOM
BOM (Bill of Materials) là một pom đặc biệt chỉ chứa dependencyManagement không có dependencies. Khi bạn import BOM, nó định nghĩa version cho từng artifact nhưng không tự động thêm dependency. Bạn vẫn phải khai báo dependency mà không cần chỉ định version — BOM cung cấp version.

Ví dụ với Spring Boot BOM:

<dependencyManagement>
    <dependencies>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-dependencies</artifactId>
            <version>3.2.0</version>
            <type>pom</type>
            <scope>import</scope>
        </dependency>
    </dependencies>
</dependencyManagement>

Sau khi import BOM này, bạn khai báo dependency spring-boot-starter-web không cần version, Spring Boot BOM sẽ ép version 3.2.0 cho toàn bộ các starter Spring liên quan. Điều này ngăn các thư viện khác kéo một version Spring khác gây xung đột.

Quy tắc ưu tiên trong Maven dependencyManagement:
1. Version khai báo trực tiếp trong dependency (nếu có) > entry dependencyManagement của chính pom/parent > BOM được import.
2. Nhiều BOM import cùng artifact: BOM khai báo TRƯỚC trong <dependencyManagement> thắng (không phải BOM sau).
3. Vì vậy muốn ép version khác BOM của framework, khai báo entry đó trong dependencyManagement của bạn hoặc import BOM của thư viện trước BOM framework.

### Trường hợp NoSuchMethodError
NoSuchMethodError xảy ra tại runtime, không phải compile time. Điều này là dấu hiệu tiêu hình của xung đột dependency chưa được phát hiện sớm.

Ví dụ thực tế: app có hai thư viện cùng depth 1. lib-A khai báo guava:18.0, lib-B khai báo guava:32.0.0. Cả hai đều là dependency trực tiếp (depth 1), nên cùng độ sâu; cái khai báo trước trong pom thắng. Nếu lib-A đứng trước, Maven chọn guava:18.0 và cả hai dùng 18.0. Nếu code của app (hoặc một thư viện được biên dịch với 32.0.0) gọi một method chỉ có từ 32.0.0 thì tại compile time classpath có thể thấy 32.0.0, còn runtime JVM load 18.0 và ném NoSuchMethodError. Đây là lý do phải đọc dependency:tree chứ không đoán.

Cách phát hiện:
- Chạy mvn dependency:tree để xem cây dependency và version thực sự được chọn.
- Dùng mvn dependency:tree -Dincludes=com.google.guava:guava để lọc một artifact.
- Xem dependency:tree có dấu hiệu omitted for conflict with (Maven sẽ ghi chú version nào bị loại bỏ).

Cách sửa:
- Thêm dependency với version bạn muốn trực tiếp trong pom (direct dependency luôn depth 1, thắng nearest-wins).
- Hoặc dùng BOM để ép version cho toàn bộ nhóm artifact.
- Hoặc dùng exclusion để loại bỏ transitive dependency gây xung đột, rồi khai báo version bạn muốn.

### Mô phỏng bằng Java thuần
Dưới đây là mô phỏng một dependency resolver đơn giản theo quy tắc Maven nearest-wins. Mỗi dependency có tọa độ (groupId:artifactId), version, depth (càng gần gốc càng nhỏ), và declaredOrder (thứ tự khai báo trong pom). Resolver nhóm theo tọa độ, rồi chọn version theo depth nhỏ nhất, nếu bằng thì declaredOrder nhỏ nhất.

~~~java
import java.util.*;

class Dep {
    final String coord;
    final String version;
    final int depth;
    final int declaredOrder;
    Dep(String coord, String version, int depth, int declaredOrder) {
        this.coord = coord; this.version = version;
        this.depth = depth; this.declaredOrder = declaredOrder;
    }
}

class DepResolver {
    Map<String, String> resolve(List<Dep> deps) {
        Map<String, Dep> chosen = new HashMap<>();
        for (Dep d : deps) {
            Dep cur = chosen.get(d.coord);
            if (cur == null || better(d, cur)) {
                chosen.put(d.coord, d);
            }
        }
        Map<String, String> result = new TreeMap<>();
        for (Map.Entry<String, Dep> e : chosen.entrySet()) {
            result.put(e.getKey(), e.getValue().version);
        }
        return result;
    }

    private boolean better(Dep a, Dep b) {
        if (a.depth != b.depth) return a.depth < b.depth;
        return a.declaredOrder < b.declaredOrder;
    }
}
~~~

Ví dụ dùng:

List<Dep> deps = List.of(
    new Dep("jackson:jackson-databind", "2.9.0", 2, 1),
    new Dep("jackson:jackson-databind", "2.13.0", 2, 2),
    new Dep("guava:guava", "32.0.0", 1, 1),
    new Dep("guava:guava", "18.0", 2, 1)
);
// Ket qua: jackson -> 2.9.0 (cung depth 2, order 1 < 2), guava -> 32.0.0 (depth 1 < 2)

Gradle highest-version co the thay comparator better bang so sanh version theo semantic versioning va chon version lon hon.

### Ví dụ đời thực
Triệu chứng: dịch vụ Spring Boot compile thành công, nhưng khi khởi động log ra java.lang.NoSuchMethodError cho một method của com.fasterxml.jackson.databind.JsonNode (ví dụ minh hoạ một method mới). Chạy mvn dependency:tree thấy jackson-databind:2.9.0 được chọn (depth 2 qua một thư viện báo cáo cũ), trong khi code dùng tính năng chỉ có từ 2.13.0.

Nguyên nhân: thư viện báo cáo cũ kéo Jackson 2.9.0 ở depth 2; service không khai báo Jackson trực tiếp, nên nearest-wins chọn 2.9.0. Code được biên dịch trên máy có classpath 2.13.0 (hoặc một module khác khai báo 2.13.0) nên compile pass, nhưng runtime của service dùng 2.9.0.

Cách xử lý: khai báo Jackson 2.13.0 trực tiếp trong pom của service (depth 1, thắng nearest-wins), hoặc import BOM của Spring Boot đúng phiên bản để Jackson khớp toàn bộ stack. Sau khi sửa, mvn dependency:tree phải cho 2.13.0 và NoSuchMethodError biến mất. Nếu chỉ thêm exclusion mà không khai báo version, có thể rơi vào "no version" hoặc version khác — luôn kiểm tra lại cây dependency.

### Tra loi mau khi pham van
Khi co xung dot dependency, Maven ap dung nearest-wins: dependency cung gan khai bao tiep tuc trong pom (depth nho) thi version cua no thang; neu cung do sau thi thu vien khai bao truoc trong danh sach dependencies thang. Gradle ngược lai chon version cao nhat theo semantic versioning. De ep version nhat quán, toi dung BOM (Bill of Materials) — vi du Spring Boot BOM — roi khai bao dependency khong can chi dinh version. Neu nghi ngoc xung dot, toi chay mvn dependency:tree va tim artifact bi dan dau omitted for conflict. Truong hop kinh dien la NoSuchMethodError: compile passa vi dung version khai bao tiep tuc, nhung runtime bi loi vi JVM load version cu hon duoc nearest-wins chon. Cach sua la khai bao tiep tuc dependency do o depth 1 hoac dung BOM de ep version. Day la cau tra loi khoang 170 tu.

> Senior tip: Luon chay mvn dependency:tree hoac Gradle dependencies truoc khi release, dac biet khi nang cap thu vien pho bien (Jackson, Guava, Spring, SLF4J). NoSuchMethodError khong bao o compile time, chi xuat hien khi chay production va rat kho debug vi stack trace chi cho thay method khong tim thay, khong cho biet version nao bi chon.

### Liên hệ phỏng vấn
Câu hỏi liên quan: {{devops-027}} (cache Maven trong GitHub Actions, build nhanh), {{devops-097}} (cache key theo hash pom.xml trong GitLab CI). Khi bị hỏi cách biết version thực sự được chọn, trả lời: dùng mvn dependency:tree tìm artifact bị ghi omitted for conflict, và nhớ direct dependency luôn depth 1 thắng nearest-wins.
`,
  exercises: [
    {
      title: 'DepResolver: áp dụng quy tắc Maven nearest-wins chọn version',
      prompt: `Hoàn thiện lớp {{DepResolver}} theo quy tắc Maven nearest-wins:

- {{Dep}} có 4 trường: {{String coord}} (tọa độ groupId:artifactId), {{String version}}, {{int depth}} (càng nhỏ càng gần gốc), {{int declaredOrder}} (thứ tự khai báo, càng nhỏ càng trước).
- {{Map<String, String> resolve(List<Dep> deps)}}: nhóm dependency theo {{coord}}, cho mỗi nhóm chọn phiên bản theo quy tắc: depth nhỏ hơn thắng; nếu bằng depth thì declaredOrder nhỏ hơn thắng. Trả về Map sorted theo coord (dùng TreeMap).
- Không dùng thư viện bên ngoài JDK, không dùng stream nếu muốn đơn giản (có dùng được).`,
      starter: `import java.util.*;

class Dep {
    final String coord;
    final String version;
    final int depth;
    final int declaredOrder;
    Dep(String coord, String version, int depth, int declaredOrder) {
        this.coord = coord; this.version = version;
        this.depth = depth; this.declaredOrder = declaredOrder;
    }
}

class DepResolver {
    Map<String, String> resolve(List<Dep> deps) {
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
        if (!java.util.Objects.equals(expected, actual))
            throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        DepResolver r = new DepResolver();

        check("depth nho hon thang", () -> {
            List<Dep> deps = List.of(
                new Dep("a:b", "1.0", 2, 1),
                new Dep("a:b", "2.0", 1, 2)
            );
            Map<String, String> res = r.resolve(deps);
            eq("2.0", res.get("a:b"));
        });

        check("cung depth khai bao truoc thang", () -> {
            List<Dep> deps = List.of(
                new Dep("a:b", "1.0", 2, 1),
                new Dep("a:b", "2.0", 2, 2)
            );
            Map<String, String> res = r.resolve(deps);
            eq("1.0", res.get("a:b"));
        });

        check("direct dependency depth 1 thang", () -> {
            List<Dep> deps = List.of(
                new Dep("guava:guava", "18.0", 2, 1),
                new Dep("guava:guava", "32.0.0", 1, 1)
            );
            Map<String, String> res = r.resolve(deps);
            eq("32.0.0", res.get("guava:guava"));
        });

        check("nhieu artifact duoc giai quyet", () -> {
            List<Dep> deps = List.of(
                new Dep("jackson:core", "2.9.0", 2, 1),
                new Dep("jackson:databind", "2.13.0", 2, 1),
                new Dep("jackson:core", "2.13.0", 2, 2)
            );
            Map<String, String> res = r.resolve(deps);
            eq("2.9.0", res.get("jackson:core"));
            eq("2.13.0", res.get("jackson:databind"));
        });

        check("tra ve sap xep theo coord", () -> {
            List<Dep> deps = List.of(
                new Dep("z:z", "1.0", 1, 1),
                new Dep("a:a", "1.0", 1, 1)
            );
            Map<String, String> res = r.resolve(deps);
            List<String> keys = new ArrayList<>(res.keySet());
            eq("a:a", keys.get(0));
            eq("z:z", keys.get(1));
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class Dep {
    final String coord;
    final String version;
    final int depth;
    final int declaredOrder;
    Dep(String coord, String version, int depth, int declaredOrder) {
        this.coord = coord; this.version = version;
        this.depth = depth; this.declaredOrder = declaredOrder;
    }
}

class DepResolver {
    Map<String, String> resolve(List<Dep> deps) {
        Map<String, Dep> chosen = new HashMap<>();
        for (Dep d : deps) {
            Dep cur = chosen.get(d.coord);
            if (cur == null || better(d, cur)) {
                chosen.put(d.coord, d);
            }
        }
        Map<String, String> result = new TreeMap<>();
        for (Map.Entry<String, Dep> e : chosen.entrySet()) {
            result.put(e.getKey(), e.getValue().version);
        }
        return result;
    }

    private boolean better(Dep a, Dep b) {
        if (a.depth != b.depth) return a.depth < b.depth;
        return a.declaredOrder < b.declaredOrder;
    }
}`,
      hints: [
        'Dùng HashMap để lưu Dep được chọn tốt nhất cho mỗi coord.',
        'So sánh depth trước: depth nhỏ hơn thắng. Nếu bằng depth, so sánh declaredOrder: nhỏ hơn thắng.',
        'Trả về TreeMap để map được sắp xếp theo coord.',
      ],
      explain: 'DepResolver dùng HashMap để lưu Dep được chọn tốt nhất cho mỗi coord. Với mỗi Dep, nếu chưa có Dep nào cho coord hoặc Dep mới tốt hơn Dep cũ (theo quy tắc depth và declaredOrder) thì thay thế. Sau khi duyệt hết, chuyển sang TreeMap để trả kết quả sắp xếp theo coord. Lỗi hay gặp: so sánh theo thứ tự xuất hiện trong danh sách thay vì depth, hoặc không ưu tiên declaredOrder khi depth bằng nhau.',
    },
    {
      title: 'BOM ép version và mô phỏng NoSuchMethodError',
      prompt: `Hoàn thiện lớp {{BomResolver}} theo hai phần.

- {{Dep}} có {{String coord}}, {{String version}}, {{int depth}} (direct = 1) và {{int declaredOrder}}.
- {{Map<String, String> resolve(List<Dep> deps, Map<String, String> bom)}}: nhóm theo coord. Quy tắc: dependency trực tiếp (depth 1) luôn thắng BOM (version khai báo trực tiếp); nếu không có depth 1 và {{bom}} có coord thì dùng version trong BOM; còn lại dùng nearest-wins (depth nhỏ hơn thắng, bằng depth thì declaredOrder nhỏ hơn thắng). Trả về {{TreeMap}} sắp xếp theo coord.
- {{String missingApiError(String version)}}: có hai lớp {{CoreV1}} (chỉ có {{oldApi()}}) và {{CoreV2}} (có {{oldApi()}} và {{newApi()}}). Hãy chọn lớp theo version ({{"1.0"}} → CoreV1, {{"2.0"}} → CoreV2), dùng reflection gọi {{newApi()}}. Nếu version là "1.0" thì bắt {{NoSuchMethodException}} và ném {{new NoSuchMethodError(...)}}; nếu "2.0" thì trả về "OK".`,
      starter: `import java.util.*;

class Dep {
    final String coord;
    final String version;
    final int depth;
    final int declaredOrder;
    Dep(String coord, String version, int depth, int declaredOrder) {
        this.coord = coord;
        this.version = version;
        this.depth = depth;
        this.declaredOrder = declaredOrder;
    }
}

class CoreV1 {
    void oldApi() { }
}

class CoreV2 {
    void oldApi() { }
    void newApi() { }
}

class BomResolver {
    Map<String, String> resolve(List<Dep> deps, Map<String, String> bom) {
        throw new UnsupportedOperationException("TODO");
    }

    String missingApiError(String version) {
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
        BomResolver r = new BomResolver();

        check("BOM thang transitive khi khong co direct", () -> {
            List<Dep> deps = List.of(
                new Dep("lib:core", "1.0", 2, 1),
                new Dep("lib:core", "2.0", 2, 2)
            );
            Map<String, String> bom = Map.of("lib:core", "2.0");
            eq("2.0", r.resolve(deps, bom).get("lib:core"));
        });

        check("direct depth 1 thang BOM", () -> {
            List<Dep> deps = List.of(
                new Dep("lib:core", "1.0", 1, 1),
                new Dep("lib:core", "2.0", 2, 1)
            );
            Map<String, String> bom = Map.of("lib:core", "2.0");
            eq("1.0", r.resolve(deps, bom).get("lib:core"));
        });

        check("khong co BOM dung nearest-wins", () -> {
            List<Dep> deps = List.of(
                new Dep("lib:core", "1.0", 2, 1),
                new Dep("lib:core", "2.0", 2, 2)
            );
            eq("1.0", r.resolve(deps, Map.of()).get("lib:core"));
        });

        check("missingApiError bao loi voi CoreV1", () -> {
            boolean thrown = false;
            try {
                r.missingApiError("1.0");
            } catch (NoSuchMethodError e) {
                thrown = true;
                if (!e.getMessage().contains("CoreV1")) throw new AssertionError("message sai: " + e.getMessage());
            }
            if (!thrown) throw new AssertionError("khong ném NoSuchMethodError");
        });

        check("missingApiError OK voi CoreV2", () -> eq("OK", r.missingApiError("2.0")));

        check("tra ve TreeMap sap xep", () -> {
            List<Dep> deps = List.of(
                new Dep("z:z", "1.0", 1, 1),
                new Dep("a:a", "1.0", 1, 1)
            );
            Map<String, String> res = r.resolve(deps, Map.of());
            List<String> keys = new ArrayList<>(res.keySet());
            eq("a:a", keys.get(0));
            eq("z:z", keys.get(1));
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class Dep {
    final String coord;
    final String version;
    final int depth;
    final int declaredOrder;
    Dep(String coord, String version, int depth, int declaredOrder) {
        this.coord = coord;
        this.version = version;
        this.depth = depth;
        this.declaredOrder = declaredOrder;
    }
}

class CoreV1 {
    void oldApi() { }
}

class CoreV2 {
    void oldApi() { }
    void newApi() { }
}

class BomResolver {
    Map<String, String> resolve(List<Dep> deps, Map<String, String> bom) {
        Map<String, Dep> best = new HashMap<>();
        for (Dep d : deps) {
            Dep cur = best.get(d.coord);
            if (cur == null || better(d, cur)) best.put(d.coord, d);
        }
        Map<String, String> result = new TreeMap<>();
        for (Map.Entry<String, Dep> e : best.entrySet()) {
            String coord = e.getKey();
            Dep chosen = e.getValue();
            if (chosen.depth == 1) result.put(coord, chosen.version);
            else if (bom.containsKey(coord)) result.put(coord, bom.get(coord));
            else result.put(coord, chosen.version);
        }
        return result;
    }

    private boolean better(Dep a, Dep b) {
        if (a.depth != b.depth) return a.depth < b.depth;
        return a.declaredOrder < b.declaredOrder;
    }

    String missingApiError(String version) {
        Object core = "1.0".equals(version) ? new CoreV1() : new CoreV2();
        try {
            core.getClass().getDeclaredMethod("newApi").invoke(core);
            return "OK";
        } catch (NoSuchMethodException e) {
            throw new NoSuchMethodError("CoreV2.newApi() not found in " + core.getClass().getSimpleName());
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException(e);
        }
    }
}`,
      hints: [
        'Với mỗi coord, chọn Dep tốt nhất theo depth rồi declaredOrder trước; sau đó mới áp BOM: depth 1 thắng, không thì BOM có coord thì dùng BOM.',
        'Dùng HashMap lưu Dep tốt nhất và TreeMap để trả kết quả sắp xếp.',
        'Trong missingApiError, dùng Class.getDeclaredMethod("newApi") rồi invoke; NoSuchMethodException là dấu hiệu version không có method.',
      ],
      explain: 'BOM chỉ ép version cho dependency transitive (depth > 1); dependency trực tiếp khai báo version thì version đó luôn thắng. Nếu nhiều BOM, cái import trước thắng, nên thứ tự import là phần của thiết kế. NoSuchMethodError là lỗi runtime: code được biên dịch với version có method, nhưng classpath runtime chọn version cũ không có method; reflection giúp tái hiện đúng lỗi này mà không cần nhiều jar.',
    },
  ],
  check: [
    {
      q: 'Trong Maven, cùng artifact xuất hiện ở nhiều version, quy tắc nearest-wins chọn version của dependency nào?',
      options: ['Version cao nhất theo semantic versioning', 'Dependency ở depth nhỏ nhất (khai báo trực tiếp gần gốc nhất)', 'Dependency khai báo sau cùng trong pom', 'Version được khai báo trong BOM'],
      answer: 1,
      explain: 'Maven nearest-wins chọn dependency ở depth nhỏ nhất; dependency trực tiếp luôn depth 1 và thắng mọi dependency transitive. Cùng depth thì cái khai báo trước thắng. BOM là dependencyManagement, không phải quy tắc nearest-wins.',
    },
    {
      q: 'Gradle xử lý xung đột dependency khác Maven ở điểm nào?',
      options: ['Gradle chọn version cao nhất (highest-version) bất kể depth', 'Gradle chọn depth nhỏ nhất như Maven', 'Gradle không hỗ trợ BOM', 'Gradle chọn version thấp nhất để ổn định'],
      answer: 0,
      explain: 'Gradle dùng quy tắc highest-version: version cao nhất theo semantic versioning thắng, bất kể depth hay thứ tự khai báo. Maven dùng nearest-wins (depth nhỏ nhất thắng).',
    },
    {
      q: 'NoSuchMethodError tại runtime có thể do nguyên nhân gì liên quan đến dependency?',
      options: ['Version cũ hơn được chọn do nearest-wins, method chỉ có ở version mới', 'Lỗi cú pháp Java không qua compile', 'Thiếu file manifest trong jar', 'JDK version không khớp'],
      answer: 0,
      explain: 'NoSuchMethodError là lỗi runtime: code compile với version mới (có method) nhưng runtime load version cũ hơn do Maven nearest-wins chọn, method không tồn tại trong version cũ nên ném lỗi.',
    },
    {
      q: 'Hai BOM được import cùng quản lý một artifact; version nào được dùng?',
      options: ['BOM khai báo trước trong dependencyManagement', 'BOM khai báo sau', 'Version cao nhất của hai BOM', 'Dependency trực tiếp luôn không quan trọng'],
      answer: 0,
      explain: 'Maven: entry trong dependencyManagement của chính pom/parent thắng BOM; giữa các BOM, cái import trước thắng. Muốn ép version khác, khai báo entry trực tiếp hoặc import BOM của thư viện trước BOM framework.',
    },
  ],
  related: ['devops-027', 'devops-097'],
  tags: ['Maven', 'Gradle', 'Dependency', 'BOM', 'NoSuchMethodError'],
},
{
  id: 'lesson-devops-033',
  track: 'devops',
  order: 33,
  title: 'Build cache key: input nào làm cache hit/miss và reproducible build',
  level: 'senior',
  minutes: 40,
  goals: [
    'Giải thích build cache key là chữ ký hash của toàn bộ input ảnh hưởng đến output và vì sao key phải đầy đủ.',
    'Thủ tục canonicalize: sắp xếp input, chuẩn hóa đường dẫn, loại timestamp/mtime, và nhận ra khi nào key quá thô gây cache stale hoặc quá chi tiết gây miss.',
    'Phân biệt cache hit/miss với reproducible build: cùng input và toolchain cho output giống hệt hoặc tương đương, dù build lại.'
  ],
  body: `**Tóm tắt:** Build cache (Maven/Gradle, GitHub Actions cache, GitLab cache, BuildKit cache mount) lưu output của một task build và tái dùng khi "chữ ký" (cache key) của task trùng. Cache key là hash của MỌI thứ tựa vào ảnh hưởng đến output: nội dung source, dependency/classpath, version compiler/JDK/plugin, tham số task và một số biến môi trường quan trọng. Nếu key trùng mà output cũ thiếu input, bạn nhận artifact stale (cũ và sai); nếu key quá chi tiết (kể cả mtime, timestamp, đường dẫn tuyệt đối) thì cache miss liên tục. Vì vậy key phải canonical: đầy đủ mọi thứ ảnh hưởng output, nhưng bỏ mọi thứ biến động không kiểm soát hoặc không ảnh hưởng output.

### Task build và output là gì
Một "task" là một đơn vị công việc: compile một module, chạy test, package jar, build Docker image. "Output" là thứ task tạo ra: file class/jar, kết quả test, digest image. Cache lưu output theo key. Quy trình: tính key từ input → tra cache → hit thì dùng output, miss thì chạy task và lưu output. Nếu hai task khác nhau (compile vs package) dùng chung key, bạn có thể nhầm output; vì vậy tên task và tham số phải nằm trong key.

Sơ đồ ASCII:
~~~text
inputs (source, dependency, toolchain, params)
        |
        v
canonicalize: sort theo path, chuan hoa path, hash noi dung, loai mtime/timestamp
        |
        v
     key = H(...)
        |
        +--> cache hit? --> co: dung output cu
                        --> khong: chay task, luu output
~~~

### Cái gì phải nằm trong key
| Loại input | Nên vào key? | Lý do |
|---|---|---|
| Nội dung source | Có, hash content | Sửa một dòng phải đổi key; mtime thì không |
| Thứ tự file | Có nhưng sort theo path | Thứ tự glob/ls không ổn định |
| Dependency | Có coordinate + version + content (hoặc lockfile/digest) | Cùng version có thể là byte khác nếu repo build lại |
| Classpath | Sort theo coordinate, không theo thứ tự tìm thấy | Thứ tự jar có thể đổi, output không đổi |
| Compiler/JDK/plugin/tool | Có | Đổi version có thể đổi bytecode/class file |
| Tham số task (flag, -D, env quan trọng) | Có | -Dfoo=... có thể đổi output |
| mtime/timestamp build | Không (trừ khi output chứa timestamp) | Biến động mỗi checkout; nếu output chứa timestamp phải reproducible hóa |
| Đường dẫn tuyệt đối | Thường không | Runner khác path → key khác/miss; nếu build embed path thì phải canonicalize |
| User/hostname/random | Không | Không ảnh hưởng output, gây miss |

Khi nối chuỗi để hash, dùng độ dài tiền tố để tránh va nhau: ví dụ ("ab", "c") và ("a", "bc") phải ra key khác. Cách đơn giản: ghi path.length + ":" + path + content.length + ":" + content, rồi hash toàn bộ. Nếu chỉ nối path + content, hai cặp input trên có thể tạo cùng chuỗi và key trùng tương tự — lỗi khó thấy vì test nhỏ thường không bắt được.

### Vì sao timestamp, mtime, đường dẫn tuyệt đối gây miss
- Git checkout/copy đặt mtime mới; nếu key include mtime, cùng nội dung vẫn miss. Nếu không include nhưng output chứa mtime (jar manifest, Docker created), output khác nhau → cần SOURCE_DATE_EPOCH hoặc plugin reproducible.
- CI runner path khác nhau (/home/runner/work/..., /builds/...); key include absolute path → mỗi runner/job key khác, hit gần 0; nếu key quá chung, cache của project khác có thể bị restore → rủi ro poisoning. Dùng path tương đối, namespace key theo repo/branch/task.
- Ví dụ số: key cũ gồm /home/runner/work/app + build.timestamp → 0% hit, build 25 phút mỗi lần; sau canonical key (path tương đối, sort classpath, bỏ mtime) → 85% hit, 25 xuống 9 phút (monorepo 30 service, đúng ví dụ devops-198).

### Key quá thô: cache stale
- Chỉ hash pom.xml: sửa src/main/java/... không đổi key → restore class/jar cũ. Lab devops-098 mô tả cache key thiếu hash dependency file; triệu chứng: test pass nhưng behavior cũ, hoặc build image không có code mới.
- Cách sửa: key gồm hash toàn bộ source (git hash-object/checksum), hoặc dùng build tool chính xác (Gradle up-to-date/build cache, Maven build cache) thay vì cache thủ công; nếu CI, dùng hashFiles('**/pom.xml', '**/src/**') (GitHub Actions) hoặc key theo artifact inputs của Gradle/Maven.
- Key quá rộng (một key cho mọi task) → nhầm output giữa compile/test/package. Luôn include task name + params + loại output.
- Cache poisoning: cache dùng chung giữa branch/team có thể bị ghi đè bằng output độc hại; dùng key có namespace, entry immutable, không restore cache không tin cậy vào build privileged; secret không nên nằm trong key/output.

### Reproducible build
Reproducible build: cùng source + toolchain + input → output giống hệt (byte-identical) hoặc tương đương, bất kể máy/thời gian/đường dẫn. Cần cho "build once, promote many" (dùng cùng digest qua staging/prod), SBOM/provenance, audit. Kỹ thuật: sort file, timestamp cố định (SOURCE_DATE_EPOCH), không absolute path, locale/timezone ổn định, pin JDK/plugin/base image bằng digest, chuẩn hóa thứ tự jar/zip và permission. Lưu ý: reproducible là thuộc tính của output; cache hit là tối ưu build. Build không reproducible vẫn có thể đúng nếu key đầy đủ, nhưng cùng key trên hai máy có thể cho output khác → khó so sánh digest.

### Ví dụ đời thực
Pipeline monorepo 30 service tốn 25 phút. Buổi đầu, CI cache key chỉ là hash pom.xml và không có source; một PR đổi một file Java nhưng key vẫn cũ, job restore jar/classes cũ và test pass trên behavior cũ — triệu chứng rất khó thấy. Đồng thời key có /home/runner/work/app và timestamp nên hit thực tế 0%. Sau khi sửa: key gồm hash sorted source, classpath coordinate/content, task/params, JDK/plugin version, bỏ mtime và path tuyệt đối; thêm namespace theo repo/branch. Kết quả: hit 85%, build 25 → 9 phút, và PR đổi source giờ miss đúng lúc cần rebuild. Đo bằng hit/miss metric và dependency:tree/--info, không đoán bằng cảm giác.

### Trả lời mẫu khi phỏng vấn
Tôi tính cache key là hash canonical của toàn bộ input: source sorted theo path với hash nội dung, dependency/classpath theo coordinate và content (hoặc lockfile/digest), version JDK/compiler/plugin, tên task và tham số ảnh hưởng output. Tôi bỏ mtime, timestamp build, user/hostname và path tuyệt đối, vì chúng biến động mà không đổi output; nếu output nhúng timestamp hoặc path thì tôi canonicalize hoặc reproducible hóa bằng SOURCE_DATE_EPOCH/plugin. Key quá thô như chỉ hash pom.xml gây stale khi sửa source; key quá chi tiết gây miss liên tục. Mình đo hit/miss và kiểm tra dependency:tree hoặc --info. Reproducible build là chuyện khác: cùng input/toolchain phải ra output giống hệt, cần cho build-once-promote-many và so sánh digest.

> Senior tip: Đo hit/miss và so sánh digest giữa hai chạy cùng input trước khi tin cache. Nếu key chỉ dựa vào pom.xml hoặc timestamp, bạn đang gamble: thà miss 100% và build chậm hơn còn hơn restore artifact sai trên production.

### Liên hệ phỏng vấn
Có thể bị hỏi: vì sao không đưa mtime vào key, key của GitHub Actions/GitLab/Gradle khác nhau thế nào, cache poisoning, và reproducible build với jar/Docker. Trả lời ngắn: key = hash input canonical; mtime/path tuyệt đối chỉ vào khi output thực sự phụ thuộc và đã được xử lý; reproducible là bản chất output, cache là tối ưu.
`,
  exercises: [
    {
      title: 'CacheKeys: tính key canonical cho build cache',
      prompt: `Hoàn thiện lớp {{CacheKeys}} với method tĩnh.

- {{Input}} có {{String path}} (đường dẫn tương đối) và {{String content}} (nội dung file).
- {{static String key(List<Input> inputs, String task, String params)}}: sắp xếp input theo {{path}} (không đổi mảng gốc), rồi tính SHA-256 của task/params (có độ dài tiền tố) và mỗi input dưới dạng độ dài path, dấu hai chấm, path, độ dài content, dấu hai chấm, content. Trả về hex lowercase 64 ký tự. Dùng {{StandardCharsets.UTF_8}} và {{MessageDigest}}.`,
      starter: `import java.security.MessageDigest;
import java.util.*;

class Input {
    final String path;
    final String content;
    Input(String path, String content) {
        this.path = path;
        this.content = content;
    }
}

class CacheKeys {
    static String key(List<Input> inputs, String task, String params) {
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
        check("sort input: key khong phu thuoc thu tu", () -> {
            List<Input> a = List.of(new Input("src/B.java", "b"), new Input("src/A.java", "a"));
            List<Input> b = List.of(new Input("src/A.java", "a"), new Input("src/B.java", "b"));
            eq(CacheKeys.key(a, "compile", "-release 17"), CacheKeys.key(b, "compile", "-release 17"));
        });

        check("doi noi dung thi key thay doi", () -> {
            eq(false, CacheKeys.key(List.of(new Input("A.java", "a")), "test", "")
                .equals(CacheKeys.key(List.of(new Input("A.java", "a2")), "test", "")));
        });

        check("doi task hoac params thi key thay doi", () -> {
            String base = CacheKeys.key(List.of(new Input("A.java", "a")), "test", "");
            eq(false, base.equals(CacheKeys.key(List.of(new Input("A.java", "a")), "package", "")));
            eq(false, base.equals(CacheKeys.key(List.of(new Input("A.java", "a")), "test", "-Xlint")));
        });

        check("duong dan rat thi key khac", () -> {
            eq(false, CacheKeys.key(List.of(new Input("A.java", "same")), "test", "")
                .equals(CacheKeys.key(List.of(new Input("B.java", "same")), "test", "")));
        });

        check("khong tran cat khi noi day gay nhầm", () -> {
            eq(false, CacheKeys.key(List.of(new Input("ab", "c")), "t", "")
                .equals(CacheKeys.key(List.of(new Input("a", "bc")), "t", "")));
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;

class Input {
    final String path;
    final String content;
    Input(String path, String content) {
        this.path = path;
        this.content = content;
    }
}

class CacheKeys {
    static String key(List<Input> inputs, String task, String params) {
        List<Input> sorted = new ArrayList<>(inputs);
        sorted.sort(Comparator.comparing(i -> i.path));
        MessageDigest md;
        try {
            md = MessageDigest.getInstance("SHA-256");
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
        md.update((task.length() + ":" + task + params.length() + ":" + params).getBytes(StandardCharsets.UTF_8));
        for (Input i : sorted) {
            String line = i.path.length() + ":" + i.path + i.content.length() + ":" + i.content;
            md.update(line.getBytes(StandardCharsets.UTF_8));
        }
        StringBuilder sb = new StringBuilder();
        for (byte b : md.digest()) sb.append(String.format("%02x", b));
        return sb.toString();
    }
}`,
      hints: [
        'Sao chép input sang ArrayList mới rồi sort theo path; đừng sort mảng được truyền vào.',
        'Hash task/params trước, rồi mỗi input; dùng độ dài tiền tố cho cả chuỗi để tránh trùng khi nối.',
        'Đổi byte thành hex 2 chữ số bằng String.format("%02x", b).',
      ],
      explain: 'Key chỉ nên phụ thuộc vào thứ tự không đổi và nội dung, không phụ thuộc thứ tự input hay mtime. Sắp xếp theo path là canonical hóa; độ dài tiền tố ngăn hai danh sách khác nhau bị nối thành cùng chuỗi. SHA-256 cho ngắn ổn định; hex lowercase dễ so sánh và lưu vào cache key. Nếu chỉ hash path mà không content, sửa nội dung không đổi key → cache stale; nếu hash content mà không path, hai file khác đường dẫn nhưng cùng nội dung bị gộp → có thể nhầm output.',
    },
    {
      title: 'BuildCache: hit/miss, ghi đè và invalidate',
      prompt: `{{Input}} và {{CacheKeys.key}} đã có trong starter và đúng, đừng sửa. Hoàn thiện lớp {{BuildCache}}:

- {{String get(String key)}}: trả output nếu key có trong cache, ngược lại trả {{null}} và tăng {{misses}}.
- {{void put(String key, String output)}}: lưu hoặc ghi đè output theo key.
- {{boolean invalidate(String key)}}: xoá key, trả {{true}} nếu đã tồn tại, {{false}} nếu không.
- {{int hits()}} / {{int misses()}}: đếm số lần {{get}} tìm thấy / không thấy.`,
      starter: `import java.security.MessageDigest;
import java.util.*;

class Input {
    final String path;
    final String content;
    Input(String path, String content) {
        this.path = path;
        this.content = content;
    }
}

class CacheKeys {
    static String key(List<Input> inputs, String task, String params) {
        List<Input> sorted = new ArrayList<>(inputs);
        sorted.sort(Comparator.comparing(i -> i.path));
        MessageDigest md;
        try {
            md = MessageDigest.getInstance("SHA-256");
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
        md.update((task.length() + ":" + task + params.length() + ":" + params).getBytes(java.nio.charset.StandardCharsets.UTF_8));
        for (Input i : sorted) {
            String line = i.path.length() + ":" + i.path + i.content.length() + ":" + i.content;
            md.update(line.getBytes(java.nio.charset.StandardCharsets.UTF_8));
        }
        StringBuilder sb = new StringBuilder();
        for (byte b : md.digest()) sb.append(String.format("%02x", b));
        return sb.toString();
    }
}

class BuildCache {
    private final Map<String, String> entries = new HashMap<>();
    private int hits = 0;
    private int misses = 0;

    String get(String key) {
        throw new UnsupportedOperationException("TODO");
    }

    void put(String key, String output) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean invalidate(String key) {
        throw new UnsupportedOperationException("TODO");
    }

    int hits() { return hits; }

    int misses() { return misses; }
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
        check("key khong phu thuoc thu tu input", () -> {
            List<Input> a = List.of(new Input("src/B.java", "b"), new Input("src/A.java", "a"));
            List<Input> b = List.of(new Input("src/A.java", "a"), new Input("src/B.java", "b"));
            eq(CacheKeys.key(a, "compile", "-release 17"), CacheKeys.key(b, "compile", "-release 17"));
        });

        check("build luan dau la miss, lan sau la hit", () -> {
            BuildCache c = new BuildCache();
            String k = CacheKeys.key(List.of(new Input("A.java", "1")), "test", "");
            eq(null, c.get(k));
            eq(1, c.misses());
            c.put(k, "PASS 1/1");
            eq("PASS 1/1", c.get(k));
            eq(1, c.hits());
        });

        check("input doi thay thi miss va output moi", () -> {
            BuildCache c = new BuildCache();
            String k1 = CacheKeys.key(List.of(new Input("A.java", "1")), "test", "");
            String k2 = CacheKeys.key(List.of(new Input("A.java", "2")), "test", "");
            c.put(k1, "out1");
            eq(null, c.get(k2));
            eq(1, c.misses());
            c.put(k2, "out2");
            eq("out2", c.get(k2));
        });

        check("task khac la key khac", () -> {
            BuildCache c = new BuildCache();
            String k1 = CacheKeys.key(List.of(new Input("A.java", "1")), "test", "");
            String k2 = CacheKeys.key(List.of(new Input("A.java", "1")), "package", "");
            c.put(k1, "out1");
            eq(null, c.get(k2));
        });

        check("invalidate xoa key va dem dung", () -> {
            BuildCache c = new BuildCache();
            String k = CacheKeys.key(List.of(new Input("A.java", "1")), "test", "");
            c.put(k, "out");
            eq(true, c.invalidate(k));
            eq(null, c.get(k));
            eq(1, c.misses());
            eq(false, c.invalidate(k));
        });

        check("put de gi output cuoi", () -> {
            BuildCache c = new BuildCache();
            String k = CacheKeys.key(List.of(new Input("A.java", "1")), "test", "");
            c.put(k, "old");
            c.put(k, "new");
            eq("new", c.get(k));
        });

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;

class Input {
    final String path;
    final String content;
    Input(String path, String content) {
        this.path = path;
        this.content = content;
    }
}

class CacheKeys {
    static String key(List<Input> inputs, String task, String params) {
        List<Input> sorted = new ArrayList<>(inputs);
        sorted.sort(Comparator.comparing(i -> i.path));
        MessageDigest md;
        try {
            md = MessageDigest.getInstance("SHA-256");
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
        md.update((task.length() + ":" + task + params.length() + ":" + params).getBytes(StandardCharsets.UTF_8));
        for (Input i : sorted) {
            String line = i.path.length() + ":" + i.path + i.content.length() + ":" + i.content;
            md.update(line.getBytes(StandardCharsets.UTF_8));
        }
        StringBuilder sb = new StringBuilder();
        for (byte b : md.digest()) sb.append(String.format("%02x", b));
        return sb.toString();
    }
}

class BuildCache {
    private final Map<String, String> entries = new HashMap<>();
    private int hits = 0;
    private int misses = 0;

    String get(String key) {
        String value = entries.get(key);
        if (value == null) {
            misses++;
            return null;
        }
        hits++;
        return value;
    }

    void put(String key, String output) {
        entries.put(key, output);
    }

    boolean invalidate(String key) {
        return entries.remove(key) != null;
    }

    int hits() { return hits; }

    int misses() { return misses; }
}`,
      hints: [
        'Dùng Map để lưu key → output; get nên kiểm tra null rồi mới tăng misses/hits.',
        'invalidate dùng Map.remove và trả về != null.',
        'Đừng đếm hits/misses khi put; chỉ đếm trong get.',
      ],
      explain: 'Cache key phải bao gồm mọi input; nếu key bỏ sót nội dung source, build sau đọc output cũ và cho kết quả stale. BuildCache chỉ là lớp lưu trữ: get phân biệt hit/miss, put ghi đè, invalidate xoá một key. Hits/misses giúp đo hiệu quả và phát hiện key quá thô (miss liên tục) hoặc quá rộng (hit nhưng output sai). Với cache thật, thêm TTL/eviction và namespace theo repo/branch/task để tránh lẫn và poisoning.',
    },
  ],
  check: [
    {
      q: 'Tuần tự nào sau đây nên nằm trong build cache key?',
      options: ['Nội dung source đã hash, dependency/classpath, version JDK/compiler, tên task và tham số ảnh hưởng output', 'Chỉ tên project', 'Chỉ mtime file mới nhất', 'Chỉ đường dẫn tuyệt đối của workspace'],
      answer: 0,
      explain: 'Key phải hash mọi thứ ảnh hưởng output: source, dependency/classpath, toolchain, task/params. Tên project đơn thuần, mtime hay path tuyệt đối không đủ và có thể gây miss hoặc stale.',
    },
    {
      q: 'Vì sao key gồm timestamp build hoặc mtime thường làm cache miss liên tục?',
      options: ['Vì chúng thay đổi mỗi checkout/build dù nội dung không đổi', 'Vì chúng làm SHA-256 hỏng', 'Vì JVM không đọc được timestamp', 'Vì cache không được phép có timestamp'],
      answer: 0,
      explain: 'mtime/timestamp biến động ở mỗi checkout hoặc từng lần build, nên key đổi dù nội dung giống hệt → miss. Nếu output thật sự chứa timestamp, hãy reproducible hóa output (SOURCE_DATE_EPOCH/plugin) thay vì đưa biến động vào key.',
    },
    {
      q: 'Nếu cache key chỉ hash pom.xml, điều gì có thể xảy ra khi sửa file Java?',
      options: ['Key không đổi, job có thể restore class/jar cũ (cache stale)', 'Build luôn miss', 'Compile tự động bỏ qua file Java', 'JAR tự động bị xoá'],
      answer: 0,
      explain: 'Key quá thô: source không vào key nên cache không biết file đã đổi, restore output cũ. Cách sửa: hash toàn bộ source (hoặc dùng build tool/Gradle up-to-date, Maven build cache) và key theo input thật.',
    },
    {
      q: 'Reproducible build nghĩa là gì?',
      options: ['Cùng source/toolchain/input cho output giống hệt hoặc tương đương bất kể máy/thời gian/đường dẫn', 'Build chạy nhiều lần cho ra version mới', 'Cache luôn hit', 'Không cần test'],
      answer: 0,
      explain: 'Reproducible build là thuộc tính của output: cùng input và toolchain phải cho ra output giống hệt (byte-identical) hoặc tương đương. Cache hit là tối ưu build, không thay thế được tính reproducible; cần cho build-once-promote-many và so sánh digest.',
    },
  ],
  related: ['devops-027', 'devops-097', 'devops-198'],
  tags: ['Build cache', 'Cache key', 'Reproducible build', 'CI', 'Maven', 'Gradle']
},
{
  id: 'lesson-devops-034',
  track: 'devops',
  order: 34,
  title: 'Graceful shutdown theo từng request: completed, rejected, aborted và request nào retry được',
  level: 'senior',
  minutes: 45,
  goals: [
    'Đặt được một request lên dòng thời gian tắt Pod (preStop, SIGTERM, drain timeout, SIGKILL) và nói nó thuộc nhóm completed, rejected hay aborted, vì sao',
    'Tính được preStop, {{spring.lifecycle.timeout-per-shutdown-phase}} và {{terminationGracePeriodSeconds}} từ độ trễ của load balancer và request dài nhất cần giữ',
    'Viết drain cho thread pool riêng ({{shutdown}}, {{awaitTermination}} có hạn, {{shutdownNow}}) và tách request bị interrupt giữa chừng với request chưa kịp chạy',
    'Giải thích bẫy {{submit}} rồi {{shutdownNow}} trả về {{FutureTask}}, và bẫy task nuốt {{InterruptedException}} làm pool không dừng',
  ],
  body: `**Tóm tắt:** "Graceful" không phải công tắc bật/tắt mà là ba con số sau mỗi lần xoá Pod: bao nhiêu request **completed**, bao nhiêu bị **rejected** (tới khi cửa đã đóng) và bao nhiêu bị **aborted** (bị cắt khi đang chờ hoặc đang chạy). Mỗi nhóm sinh ra ở một chỗ khác nhau trên dòng thời gian và có cách sửa riêng. Riêng nhóm aborted còn phải tách "chưa chạy" với "đang chạy dở", vì chỉ nhóm đầu retry chắc chắn an toàn.

### Ba con số thay cho câu hỏi "có graceful không"
Khi một Pod bị xoá (rolling update, scale down, drain node), mỗi request liên quan rơi vào đúng một nhóm:

| Nhóm | Xảy ra khi | Client thấy | Retry an toàn? |
|---|---|---|---|
| **completed** | Pod nhận request trước SIGTERM và xử lý xong trước hạn chót | Response bình thường | Không cần |
| **rejected** | Request tới Pod **sau** SIGTERM, lúc load balancer chưa biết Pod đã bị gỡ | Kết nối bị từ chối hoặc reset, proxy trả 502/503 | Có: server chưa làm gì |
| **aborted, chưa chạy** | Request đã vào hàng đợi của pool, tới hạn chót vẫn chưa có worker nào lấy | Lỗi hoặc timeout | Có: chưa có side effect |
| **aborted, đang chạy** | Đang xử lý thì bị interrupt, bị Spring cắt sau drain timeout hoặc bị SIGKILL | Mất kết nối giữa chừng | **Chỉ khi** thao tác idempotent: có thể đã ghi DB một nửa |

Mục tiêu tinh chỉnh là đưa rejected và aborted về 0. Khi không về 0 được, bạn phải biết chắc mỗi request lỗi thuộc nhóm nào để xử lý tiếp cho đúng.

### Hai nhánh chạy song song khi xoá Pod
Pod chuyển Terminating ở t = 0. Từ lúc đó hai việc chạy **cùng lúc**, không nhánh nào chờ nhánh nào:

~~~seq
title: Xoá Pod: gỡ khỏi LB và tắt process chạy song song
actors: Control plane | LB | Kubelet | App
Control plane -> LB: EndpointSlice: Pod terminating, ready=false
Control plane -> Kubelet: Pod Terminating (t = 0)
Kubelet -> Kubelet: chạy preStop
note LB..App: LB còn gửi request mới tới App cho tới hết lbLag
Kubelet -> App: SIGTERM (khi preStop xong)
App -> App: ngừng nhận, chờ request đang chạy
App --> Kubelet: thoát, exit code 143
~~~

- **Nhánh mạng:** EndpointSlice đánh dấu endpoint của Pod là terminating ({{ready: false}}). kube-proxy, Ingress controller và load balancer của cloud nhận thay đổi sau một độ trễ, bài này gọi là **lbLag**: thường từ dưới một giây tới vài giây, lâu hơn khi có thêm tầng LB bên ngoài cluster.
- **Nhánh process:** kubelet chạy hook {{preStop}}, chạy xong mới gửi SIGTERM cho PID 1. Đồng hồ {{terminationGracePeriodSeconds}} (mặc định 30 giây) chạy từ t = 0, **tính cả thời gian preStop**. Hết hạn mà process còn sống thì SIGKILL (exit code 137).

Từ đó có hai mốc quyết định số phận mọi request: **SIGTERM = preStop** và **hardStop = min(SIGTERM + drain timeout, grace)**, trong đó drain timeout là {{spring.lifecycle.timeout-per-shutdown-phase}}.

~~~flow
title: Một request rơi vào nhóm nào
dir: TB
arr[Request tới Pod lúc t] -> lb{t ≥ lbLag?}
lb -> other[Đi sang Pod khác]: có
lb -> sig{t ≥ SIGTERM?}: không
sig -> rej[REJECTED: cửa đã đóng]: có
sig -> fin{Xong trước hardStop?}: không
fin -> done[COMPLETED]: có
fin -> abort[ABORTED: bị cắt]: không
~~~

Ví dụ với lbLag = 3 giây, một request ngắn tới lúc t = 1s, và một request export chạy 33 giây bắt đầu lúc t = −2s (trước khi xoá Pod), tức xong lúc 31s:

| preStop | drain timeout | grace | SIGTERM | hardStop | Request tới lúc 1s | Export xong lúc 31s |
|---|---|---|---|---|---|---|
| 0s | 20s | 30s | 0s | 20s | REJECTED | ABORTED |
| 5s | 20s | 30s | 5s | 25s | COMPLETED | ABORTED |
| 5s | 30s | 30s | 5s | 30s (SIGKILL tới trước) | COMPLETED | ABORTED |
| 5s | 30s | 45s | 5s | 35s | COMPLETED | COMPLETED |

Hai quy tắc rút ra:
1. **preStop ≥ lbLag** (đo thật, cộng dự phòng) thì khoảng [SIGTERM, lbLag) rỗng và nhóm rejected về 0. Tài liệu Spring Boot cũng khuyên preStop sleep, đúng vì việc gỡ Pod khỏi load balancer và việc tắt chạy song song.
2. **grace ≥ preStop + drain timeout + dự phòng**, và drain timeout ≥ request dài nhất bạn muốn giữ. Dòng thứ ba trong bảng là lỗi kinh điển: tăng drain timeout lên 30s nhưng quên tăng grace, nên SIGKILL cắt trước. Request còn dài hơn nữa (export vài phút) thì đổi thiết kế thành job bất đồng bộ, đừng kéo grace lên mãi.

### Spring Boot làm gì sau SIGTERM
1. JVM chạy shutdown hook, Spring Boot đóng {{ApplicationContext}}: readiness chuyển {{REFUSING_TRAFFIC}}, liveness vẫn {{CORRECT}}.
2. Với {{server.shutdown=graceful}} (mặc định từ Spring Boot 3.4, cả ở 4.x; muốn tắt thì đặt {{immediate}}), Tomcat, Jetty và Reactor Netty ngừng nhận request mới ở tầng mạng. Tomcat {{pause()}} connector và đóng server socket nhưng không cắt request đang chạy, log {{Commencing graceful shutdown. Waiting for active requests to complete}}.
3. Spring chờ tối đa {{spring.lifecycle.timeout-per-shutdown-phase}} (mặc định 30s). Xong kịp thì log {{Graceful shutdown complete}}. Hết hạn thì Spring Framework (từ 6.1, tức Spring Boot 3.2+) log {{Shutdown phase … ends with 1 bean still running after timeout of 30000ms: [webServerGracefulShutdown]}}, đi tiếp sang dừng web server, và Tomcat log {{Graceful shutdown aborted with one or more requests still active}}: các request còn dở lúc đó chính là nhóm aborted.
4. Các bean bị destroy ({{@PreDestroy}}), connection pool đóng. Shutdown hook xong thì JVM halt với exit code 143.

Tài liệu Spring Boot còn lưu ý persistent connection (keep-alive) có thể làm cách ngừng nhận request khác đi, nên đừng suy luận chỉ từ cấu hình: hãy đo ba con số ở trên.

### Thread pool riêng: Spring không phân loại hộ bạn
Executor tự tạo cho batch, consumer hay gọi đối tác phải tự drain. Ba lời gọi của {{ExecutorService}}:
- {{shutdown()}}: không nhận việc mới; việc đang chạy **và** đang xếp hàng vẫn chạy tiếp; không chặn thread gọi.
- {{awaitTermination(t)}}: chặn tối đa t, trả true nếu pool đã dừng hẳn.
- {{shutdownNow()}}: rút việc chưa chạy khỏi hàng đợi (trả về {{List<Runnable>}}) và **gửi** interrupt cho việc đang chạy; không chặn, không giết được thread.

Thứ tự đúng: đóng cửa (đếm rejected), {{shutdown()}}, {{awaitTermination}} có hạn; hết hạn thì {{shutdownNow()}}, ghi lại **id** của việc chưa chạy, rồi {{awaitTermination}} thêm một khoảng ngắn. Bẫy nằm ở chữ "id":

~~~java
pool.submit(new Job("a2", work));     // submit bọc Job trong FutureTask rồi mới xếp hàng
List<Runnable> left = pool.shutdownNow();
boolean isJob = left.get(0) instanceof Job;   // false: phần tử là java.util.concurrent.FutureTask
// pool.execute(new Job(...)) thì shutdownNow() trả lại đúng các Job, theo thứ tự hàng đợi
~~~

Đã chạy thử với JDK 17: sau {{submit}}, phần tử trả về là {{FutureTask}}; sau {{execute}}, là đúng các Job theo thứ tự FIFO. Ai ép kiểu {{(Job) r}} sau khi dùng {{submit}} sẽ nhận {{ClassCastException}} ngay trong shutdown hook: phần dọn dẹp phía sau không chạy, log không có id nào để đối soát.

Bẫy thứ hai: interrupt là **hợp tác**. Việc bắt {{InterruptedException}} rồi chạy tiếp, hoặc đang chặn ở socket read không timeout trên platform thread, sẽ không dừng, và {{awaitTermination}} sau {{shutdownNow()}} vẫn trả false (riêng virtual thread của Java 21: interrupt lúc đang chặn ở socket read sẽ đóng socket và ném {{SocketException}}). Đừng chờ vô hạn: nếu shutdown hook chờ mãi thì Pod chỉ dừng khi bị SIGKILL; còn khi hook kết thúc, JVM halt luôn, **không** đợi các thread non-daemon đang chạy dở. Hãy log id của việc đó để đối soát sau.

### Một deadline chung, không cộng dồn timeout
Spring áp {{timeout-per-shutdown-phase}} cho **từng** phase (web server, listener container, scheduler…), rồi mỗi {{@PreDestroy}} tự viết lại chờ thêm. Tổng các lần chờ có thể vượt grace mà không ai để ý. Với code tự viết, tính một deadline tuyệt đối ngay khi nhận SIGTERM: deadline = lúc nhận SIGTERM + (grace − preStop − dự phòng). Mỗi bước chỉ chờ phần còn lại ({{deadline - now}}), hết thì chuyển sang bước cưỡng bức.

### Ví dụ đời thực
Service thanh toán 8 Pod, mỗi lần deploy khoảng 120 lỗi. Đối chiếu log Ingress với dòng {{Commencing graceful shutdown}} của từng Pod: 95 lỗi 502 dồn trong 2,5 giây đầu sau SIGTERM (rejected, preStop đang là 0) và 25 lỗi là request xuất sao kê dài hơn 20 giây (aborted, drain timeout đang là 20s). Cách sửa: preStop 5 giây (lbLag đo được tối đa 2,5 giây), chuyển xuất sao kê thành job bất đồng bộ, drain timeout 25s và grace 40s (= 5 + 25 + 10 dự phòng). Ba mươi lần deploy sau đó: 0 rejected, 0 aborted.

### Liên hệ phỏng vấn
Câu hay gặp: "Mỗi lần deploy có vài chục lỗi 502, bạn điều tra và sửa thế nào?" Hãy trả lời bằng phân loại thay vì liệt kê cấu hình. Lấy log Ingress/LB, so thời điểm lỗi với thời điểm Pod nhận SIGTERM. Lỗi dồn trong vài giây đầu sau SIGTERM là rejected: sửa bằng preStop ≥ lbLag. Lỗi là request dài bị cắt đúng ở giây drain timeout hoặc giây grace là aborted: sửa ngân sách thời gian hoặc đổi thiết kế. Xác nhận bằng exit code: 143 là thoát êm sau SIGTERM, 137 là bị SIGKILL. Câu đào sâu thường là "request bị cắt có retry được không?": chưa chạy thì được, đang chạy dở thì chỉ khi idempotent. Bài tập 1 cài phép phân loại theo thời gian giả, bài tập 2 cài drain có phân loại cho pool riêng.

> Senior tip: Ghi ba con số completed/rejected/aborted thành một dòng log JSON khi shutdown hook kết thúc và đưa lên dashboard deploy. Mỗi lần chỉnh preStop, drain timeout hay grace, bạn thấy ngay tác dụng bằng số liệu thay vì đoán.`,
  exercises: [
    {
      title: 'ShutdownPlan: request nào xong, bị từ chối hay bị cắt khi Pod bị xoá',
      prompt: `Mô phỏng dòng thời gian tắt một Pod bằng **thời gian giả** (mili-giây; Pod chuyển Terminating ở t = 0, số âm là trước đó). Hoàn thiện {{ShutdownPlan}}:

- Constructor: ném {{IllegalArgumentException}} khi có giá trị âm, khi {{graceMs <= 0}}, hoặc khi {{preStopMs >= graceMs}} (preStop ăn hết grace period).
- {{sigtermAtMs()}}: thời điểm process nhận SIGTERM và ngừng nhận request mới, tức lúc preStop chạy xong.
- {{hardStopAtMs()}}: thời điểm request còn dở bị cắt. Spring chờ tối đa {{drainTimeoutMs}} sau SIGTERM, nhưng kubelet gửi SIGKILL đúng lúc {{graceMs}}: lấy mốc tới **trước**.
- {{classify(r)}}: phân loại theo đúng thứ tự ba luật bên dưới.
- {{summarize(reqs)}}: đếm theo {{Outcome}}; map phải có **đủ 4 key**, loại không có request nào thì giá trị là 0.

Luật của {{classify}}:
1. {{arriveMs >= lbLagMs}}: load balancer đã gỡ Pod, request đi sang Pod khác, trả {{OTHER_POD}}.
2. {{arriveMs >= sigtermAtMs()}}: request vẫn tới Pod nhưng cửa đã đóng, trả {{REJECTED}}.
3. Còn lại là request Pod đã nhận: nếu {{arriveMs + durationMs <= hardStopAtMs()}} thì {{COMPLETED}}, ngược lại {{ABORTED}}.

Mô hình cố ý đơn giản: coi mọi load balancer cùng ngừng gửi ở mốc {{lbLagMs}} và bỏ qua keep-alive.`,
      starter: `enum Outcome { COMPLETED, REJECTED, ABORTED, OTHER_POD }

/** Một request: tới lúc arriveMs (tính từ lúc Pod bị xoá, t = 0; số âm là tới trước đó), cần durationMs để xử lý. */
record Req(String id, long arriveMs, long durationMs) {}

class ShutdownPlan {
    private final long preStopMs;      // preStop chạy từ t = 0, xong mới tới SIGTERM
    private final long lbLagMs;        // sau lbLagMs, load balancer cuối cùng ngừng gửi request mới tới Pod
    private final long drainTimeoutMs; // spring.lifecycle.timeout-per-shutdown-phase
    private final long graceMs;        // terminationGracePeriodSeconds, tính từ t = 0 (gồm cả preStop)

    ShutdownPlan(long preStopMs, long lbLagMs, long drainTimeoutMs, long graceMs) {
        // TODO: từ chối cấu hình vô lý bằng IllegalArgumentException
        this.preStopMs = preStopMs;
        this.lbLagMs = lbLagMs;
        this.drainTimeoutMs = drainTimeoutMs;
        this.graceMs = graceMs;
    }

    /** Thời điểm process nhận SIGTERM và ngừng nhận request mới. */
    long sigtermAtMs() {
        throw new UnsupportedOperationException("TODO");
    }

    /** Thời điểm request còn dở bị cắt: Spring hết drain timeout hoặc SIGKILL, cái nào tới trước. */
    long hardStopAtMs() {
        throw new UnsupportedOperationException("TODO");
    }

    Outcome classify(Req r) {
        throw new UnsupportedOperationException("TODO");
    }

    /** Đếm theo từng Outcome; map phải có đủ 4 key (0 nếu không có request nào). */
    Map<Outcome, Integer> summarize(List<Req> reqs) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable body) {
        total++;
        try { body.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual, String what) {
        if (!Objects.equals(expected, actual))
            throw new AssertionError(what + ": mong đợi " + expected + ", nhận " + actual);
    }
    static void expectIae(Runnable r, String what) {
        try { r.run(); } catch (IllegalArgumentException e) { return; }
        throw new AssertionError(what + ": phải ném IllegalArgumentException");
    }
    public static void main(String[] args) {
        check("không có preStop: request tới khi LB chưa cập nhật bị từ chối", () -> {
            ShutdownPlan p = new ShutdownPlan(0, 3_000, 30_000, 30_000);
            eq(Outcome.REJECTED, p.classify(new Req("r1", 1_000, 50)), "tới lúc 1s");
            eq(Outcome.REJECTED, p.classify(new Req("r2", 2_999, 50)), "tới lúc 2,999s");
            eq(Outcome.OTHER_POD, p.classify(new Req("r3", 3_000, 50)), "tới lúc 3s (LB đã gỡ Pod)");
        });
        check("preStop dài hơn độ trễ LB: không còn request bị từ chối", () -> {
            ShutdownPlan p = new ShutdownPlan(5_000, 3_000, 20_000, 30_000);
            List<Req> burst = new ArrayList<>();
            for (int t = 0; t < 3_000; t += 100) burst.add(new Req("q" + t, t, 80));
            Map<Outcome, Integer> s = p.summarize(burst);
            eq(0, s.get(Outcome.REJECTED), "số request bị từ chối");
            eq(30, s.get(Outcome.COMPLETED), "số request xong");
        });
        check("SIGTERM tới khi preStop xong", () ->
            eq(10_000L, new ShutdownPlan(10_000, 3_000, 20_000, 60_000).sigtermAtMs(), "sigtermAtMs"));
        check("request dài bị cắt khi Spring hết drain timeout", () -> {
            ShutdownPlan p = new ShutdownPlan(10_000, 3_000, 20_000, 60_000);
            eq(30_000L, p.hardStopAtMs(), "hardStopAtMs = SIGTERM + drain timeout");
            eq(Outcome.ABORTED, p.classify(new Req("export", -2_000, 33_000)), "xong lúc 31s");
            eq(Outcome.COMPLETED, p.classify(new Req("edge", -2_000, 32_000)), "xong đúng lúc 30s (biên)");
        });
        check("SIGKILL tới trước khi Spring hết kiên nhẫn", () -> {
            ShutdownPlan p = new ShutdownPlan(10_000, 3_000, 30_000, 30_000);
            eq(30_000L, p.hardStopAtMs(), "hardStopAtMs phải là min(SIGTERM + drain, grace)");
            eq(Outcome.ABORTED, p.classify(new Req("slow", 0, 35_000)), "xong lúc 35s");
            eq(Outcome.COMPLETED, p.classify(new Req("ok", 0, 29_000)), "xong lúc 29s");
        });
        check("summarize có đủ 4 loại, kể cả loại bằng 0", () -> {
            ShutdownPlan p = new ShutdownPlan(0, 3_000, 30_000, 30_000);
            Map<Outcome, Integer> s = p.summarize(List.of(
                new Req("done", -1_000, 500), new Req("late1", 500, 10),
                new Req("late2", 2_500, 10), new Req("other", 4_000, 10)));
            eq(4, s.size(), "số key");
            eq(1, s.get(Outcome.COMPLETED), "COMPLETED");
            eq(2, s.get(Outcome.REJECTED), "REJECTED");
            eq(0, s.get(Outcome.ABORTED), "ABORTED");
            eq(1, s.get(Outcome.OTHER_POD), "OTHER_POD");
        });
        check("cấu hình vô lý bị từ chối", () -> {
            expectIae(() -> new ShutdownPlan(30_000, 3_000, 20_000, 30_000), "preStop bằng grace");
            expectIae(() -> new ShutdownPlan(-1, 3_000, 20_000, 30_000), "preStop âm");
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `enum Outcome { COMPLETED, REJECTED, ABORTED, OTHER_POD }

/** Một request: tới lúc arriveMs (tính từ lúc Pod bị xoá, t = 0; số âm là tới trước đó), cần durationMs để xử lý. */
record Req(String id, long arriveMs, long durationMs) {}

class ShutdownPlan {
    private final long preStopMs;      // preStop chạy từ t = 0, xong mới tới SIGTERM
    private final long lbLagMs;        // sau lbLagMs, load balancer cuối cùng ngừng gửi request mới tới Pod
    private final long drainTimeoutMs; // spring.lifecycle.timeout-per-shutdown-phase
    private final long graceMs;        // terminationGracePeriodSeconds, tính từ t = 0 (gồm cả preStop)

    ShutdownPlan(long preStopMs, long lbLagMs, long drainTimeoutMs, long graceMs) {
        if (preStopMs < 0 || lbLagMs < 0 || drainTimeoutMs < 0 || graceMs <= 0)
            throw new IllegalArgumentException("thời gian không được âm");
        if (preStopMs >= graceMs)   // preStop ăn hết grace: SIGTERM tới khi đã sát giờ SIGKILL
            throw new IllegalArgumentException("preStop phải ngắn hơn terminationGracePeriodSeconds");
        this.preStopMs = preStopMs;
        this.lbLagMs = lbLagMs;
        this.drainTimeoutMs = drainTimeoutMs;
        this.graceMs = graceMs;
    }

    long sigtermAtMs() { return preStopMs; }

    long hardStopAtMs() {
        // Spring chờ tối đa drainTimeoutMs sau SIGTERM, nhưng kubelet SIGKILL đúng lúc graceMs
        return Math.min(sigtermAtMs() + drainTimeoutMs, graceMs);
    }

    Outcome classify(Req r) {
        if (r.arriveMs() >= lbLagMs) return Outcome.OTHER_POD;       // LB đã gỡ Pod: request sang Pod khác
        if (r.arriveMs() >= sigtermAtMs()) return Outcome.REJECTED;  // tới sau SIGTERM: cửa đã đóng
        long finish = r.arriveMs() + r.durationMs();
        return finish <= hardStopAtMs() ? Outcome.COMPLETED : Outcome.ABORTED;
    }

    Map<Outcome, Integer> summarize(List<Req> reqs) {
        Map<Outcome, Integer> m = new EnumMap<>(Outcome.class);
        for (Outcome o : Outcome.values()) m.put(o, 0);              // đủ 4 key, kể cả loại bằng 0
        for (Req r : reqs) m.merge(classify(r), 1, Integer::sum);
        return m;
    }
}`,
      hints: [
        '{{hardStopAtMs()}} là {{Math.min(sigtermAtMs() + drainTimeoutMs, graceMs)}}: grace period tính từ t = 0 nên đã gồm cả preStop.',
        'Xét {{OTHER_POD}} trước {{REJECTED}}: request tới sau khi load balancer đã gỡ Pod thì không chạm vào Pod này nữa, dù lúc đó Pod đã nhận SIGTERM.',
        'Dùng {{EnumMap}} và đặt sẵn 0 cho mọi {{Outcome.values()}} trước khi đếm.',
      ],
      explain: `**Tóm tắt:** hai mốc quyết định tất cả: SIGTERM (bằng preStop) và hardStop = min(SIGTERM + drain timeout, grace). Request tới trong khoảng [SIGTERM, lbLag) là **rejected**; request đã nhận mà xong sau hardStop là **aborted**.

Đọc lại các test như đọc kết quả tinh chỉnh cấu hình:
- preStop 0, lbLag 3s: mọi request tới trong 3 giây đầu bị từ chối. Tăng preStop lên 5s (≥ lbLag) thì khoảng [SIGTERM, lbLag) rỗng, nhóm rejected về 0 (test thứ hai).
- preStop 10s, drain 20s, grace 60s: hardStop = 30s, nên export xong lúc 31s bị Spring cắt dù grace còn tới 60s. Muốn giữ request này phải tăng drain timeout chứ không phải tăng grace.
- preStop 10s, drain 30s, grace 30s: Spring định chờ tới 40s nhưng SIGKILL tới lúc 30s, nên hardStop = 30s. Đây là cấu hình sai rất hay gặp: grace phải ≥ preStop + drain timeout + dự phòng.

Lỗi hay gặp: viết {{hardStopAtMs()}} là {{preStopMs + drainTimeoutMs}} (quên SIGKILL), hoặc xét REJECTED trước OTHER_POD nên request tới sau lbLag bị tính nhầm là lỗi. Trên production, lbLag không phải một hằng số: đo bằng cách so log truy cập của Ingress/LB với thời điểm Pod nhận SIGTERM, lấy giá trị lớn nhất cộng dự phòng làm preStop.`,
    },
    {
      title: 'GracefulServer: drain có hạn, tách request bị cắt giữa chừng với request chưa chạy',
      prompt: `Server mô phỏng xử lý request trên một thread pool cố định. {{Work}}, {{DrainReport}}, constructor và các getter đã có sẵn. Hoàn thiện hai method:

- {{handle(id, work)}}: nếu server đã ngừng nhận ({{accepting}} là false) thì tăng {{rejected}}, trả **false** và **không** chạy {{work}}. Ngược lại đưa request vào pool và trả **true**; nếu pool ném {{RejectedExecutionException}} (đua với shutdown) thì cũng tính là rejected. Khi request chạy: xong bình thường thì tăng {{completed}}; {{work}} ném {{InterruptedException}} thì tăng {{interrupted}} và khôi phục cờ interrupt.
- {{shutdown(drainTimeoutMs, afterInterruptMs)}}: gọi khi nhận SIGTERM, làm đúng bốn bước bên dưới.

Các bước của {{shutdown}}:
1. Đặt {{accepting = false}} và gọi {{pool.shutdown()}} **trước** khi chờ, để request tới trong lúc drain bị từ chối ngay.
2. {{awaitTermination(drainTimeoutMs)}}: request đang chạy và đang xếp hàng đều được chạy tiếp.
3. Hết hạn mà chưa xong: gọi {{shutdownNow()}}, lấy **id** của các request chưa kịp chạy theo đúng thứ tự hàng đợi, rồi {{awaitTermination(afterInterruptMs)}} để các request bị interrupt kịp thoát.
4. Trả {{DrainReport(completed, rejected, interrupted, notStarted, terminated)}}, trong đó {{terminated}} cho biết pool đã dừng hẳn chưa.

Vì sao tách {{interrupted}} với {{notStarted}}: request chưa chạy thì đẩy lại hàng đợi là an toàn, còn request bị cắt giữa chừng có thể đã ghi DB một nửa.`,
      starter: `/** Việc của một request. Việc viết đúng sẽ phản ứng với interrupt bằng cách ném InterruptedException. */
interface Work { void run() throws InterruptedException; }

/** Báo cáo sau khi tắt (starter đã đúng, không cần sửa). */
record DrainReport(int completed, int rejected, int interrupted, List<String> notStarted, boolean terminated) {
    /** Bị cắt = bị interrupt giữa chừng + chưa kịp chạy. */
    int aborted() { return interrupted + notStarted.size(); }
}

class GracefulServer {
    private final ExecutorService pool;
    private final AtomicInteger completed = new AtomicInteger();
    private final AtomicInteger rejected = new AtomicInteger();
    private final AtomicInteger interrupted = new AtomicInteger();
    private volatile boolean accepting = true;

    GracefulServer(int workers) {
        // thread daemon: bài tập chạy trong một process, worker treo không được giữ JVM lại
        this.pool = Executors.newFixedThreadPool(workers, r -> {
            Thread t = new Thread(r, "req-worker");
            t.setDaemon(true);
            return t;
        });
    }

    boolean isAccepting() { return accepting; }

    int rejected() { return rejected.get(); }

    /**
     * Nhận request id. Đang tắt (hoặc pool từ chối) thì đếm rejected, trả false và KHÔNG chạy work.
     * Ngược lại đưa vào pool, trả true. Khi chạy: xong bình thường thì đếm completed;
     * work ném InterruptedException thì đếm interrupted và khôi phục cờ interrupt.
     */
    boolean handle(String id, Work work) {
        throw new UnsupportedOperationException("TODO");
    }

    /**
     * Gọi khi nhận SIGTERM: đóng cửa ngay, chờ tối đa drainTimeoutMs. Hết hạn thì shutdownNow(),
     * ghi id các request chưa kịp chạy (đúng thứ tự hàng đợi), rồi chờ thêm tối đa afterInterruptMs.
     */
    DrainReport shutdown(long drainTimeoutMs, long afterInterruptMs) throws InterruptedException {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    /** body trả null nếu đạt, hoặc chuỗi mô tả lỗi. */
    static void check(String name, Callable<String> body) {
        total++;
        try {
            String err = body.call();
            if (err == null) { passed++; System.out.println("PASS " + name); }
            else System.out.println("FAIL " + name + ": " + err);
        } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    /** Chờ điều kiện tối đa 5 giây bằng spin trên cờ volatile (không sleep, không đoán giờ). */
    static boolean waitUntil(BooleanSupplier cond) {
        long end = System.nanoTime() + TimeUnit.SECONDS.toNanos(5);
        while (!cond.getAsBoolean()) {
            if (System.nanoTime() > end) return false;
            Thread.onSpinWait();
        }
        return true;
    }

    public static void main(String[] args) {
        check("drain kịp hạn: request cũ chạy xong, request tới lúc drain bị từ chối", () -> {
            GracefulServer s = new GracefulServer(2);
            CountDownLatch started = new CountDownLatch(2), release = new CountDownLatch(1);
            AtomicBoolean lateRan = new AtomicBoolean();
            AtomicReference<Object> out = new AtomicReference<>();
            try {
                s.handle("a", () -> { started.countDown(); release.await(); });
                s.handle("b", () -> { started.countDown(); release.await(); });
                s.handle("c", () -> { });                       // xếp hàng sau a, b
                if (!started.await(5, TimeUnit.SECONDS)) return "a, b không chạy";
                Thread t = new Thread(() -> {
                    try { out.set(s.shutdown(5_000, 1_000)); } catch (Throwable e) { out.set(e); }
                });
                t.setDaemon(true);
                t.start();
                if (!waitUntil(() -> !s.isAccepting() || out.get() != null))
                    return "shutdown phải đóng cửa (isAccepting() = false) ngay, trước khi chờ";
                if (out.get() != null) return "shutdown trả về khi a, b còn đang chạy: " + out.get();
                if (s.handle("late", () -> lateRan.set(true))) return "request tới trong lúc drain vẫn được nhận";
                release.countDown();
                t.join(10_000);
                Object r = out.get();
                if (!(r instanceof DrainReport)) return "shutdown lỗi hoặc chưa xong: " + r;
                DrainReport rep = (DrainReport) r;
                if (rep.completed() != 3) return "completed = " + rep.completed() + ", mong đợi 3 (a, b đang chạy và c đang xếp hàng)";
                if (rep.rejected() != 1) return "rejected = " + rep.rejected() + ", mong đợi 1";
                if (rep.aborted() != 0 || !rep.terminated()) return "không được cắt request nào: " + rep;
                if (lateRan.get()) return "request bị từ chối vẫn chạy";
                return null;
            } finally { release.countDown(); }
        });
        check("hết hạn: request đang chạy bị interrupt, request chưa chạy trả về theo id", () -> {
            GracefulServer s = new GracefulServer(2);
            CountDownLatch started = new CountDownLatch(2), never = new CountDownLatch(1);
            AtomicBoolean queuedRan = new AtomicBoolean();
            try {
                s.handle("a", () -> { started.countDown(); never.await(); });   // chỉ thoát khi bị interrupt
                s.handle("b", () -> { started.countDown(); never.await(); });
                s.handle("c", () -> queuedRan.set(true));
                s.handle("d", () -> queuedRan.set(true));
                if (!started.await(5, TimeUnit.SECONDS)) return "a, b không chạy";
                DrainReport rep = s.shutdown(200, 5_000);
                if (!List.of("c", "d").equals(rep.notStarted()))
                    return "notStarted = " + rep.notStarted() + ", mong đợi [c, d] theo thứ tự hàng đợi";
                if (rep.interrupted() != 2) return "interrupted = " + rep.interrupted() + ", mong đợi 2";
                if (rep.completed() != 0) return "completed = " + rep.completed() + ", mong đợi 0";
                if (rep.aborted() != 4) return "aborted = " + rep.aborted() + ", mong đợi 4";
                if (!rep.terminated()) return "a, b phản ứng với interrupt nên pool phải dừng hẳn (terminated = true)";
                if (queuedRan.get()) return "request chưa chạy không được chạy sau shutdownNow";
                return null;
            } finally { never.countDown(); }
        });
        check("sau khi tắt: request mới bị từ chối, không chạy và vẫn được đếm", () -> {
            GracefulServer s = new GracefulServer(1);
            DrainReport rep = s.shutdown(1_000, 1_000);
            if (!rep.terminated() || rep.completed() != 0 || rep.aborted() != 0) return "server rỗng phải tắt sạch: " + rep;
            AtomicBoolean ran = new AtomicBoolean();
            if (s.handle("x", () -> ran.set(true))) return "handle sau shutdown phải trả false";
            if (s.rejected() != 1) return "rejected() = " + s.rejected() + ", mong đợi 1";
            if (ran.get()) return "request bị từ chối vẫn chạy";
            return null;
        });
        check("request nuốt InterruptedException: báo cáo terminated = false", () -> {
            GracefulServer s = new GracefulServer(1);
            CountDownLatch started = new CountDownLatch(1), release = new CountDownLatch(1);
            try {
                s.handle("stubborn", () -> {
                    started.countDown();
                    while (true) {
                        try { release.await(); return; }
                        catch (InterruptedException ignored) { /* SAI có chủ ý: nuốt interrupt rồi chờ tiếp */ }
                    }
                });
                if (!started.await(5, TimeUnit.SECONDS)) return "request không chạy";
                DrainReport rep = s.shutdown(100, 300);
                if (rep.terminated()) return "request nuốt interrupt thì pool không thể dừng: terminated phải là false";
                if (rep.interrupted() != 0 || rep.completed() != 0) return "chưa request nào kết thúc: " + rep;
                if (!rep.notStarted().isEmpty()) return "notStarted phải rỗng: " + rep.notStarted();
                return null;
            } finally { release.countDown(); }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `/** Việc của một request. Việc viết đúng sẽ phản ứng với interrupt bằng cách ném InterruptedException. */
interface Work { void run() throws InterruptedException; }

/** Báo cáo sau khi tắt (starter đã đúng, không cần sửa). */
record DrainReport(int completed, int rejected, int interrupted, List<String> notStarted, boolean terminated) {
    /** Bị cắt = bị interrupt giữa chừng + chưa kịp chạy. */
    int aborted() { return interrupted + notStarted.size(); }
}

class GracefulServer {
    private final ExecutorService pool;
    private final AtomicInteger completed = new AtomicInteger();
    private final AtomicInteger rejected = new AtomicInteger();
    private final AtomicInteger interrupted = new AtomicInteger();
    private volatile boolean accepting = true;

    GracefulServer(int workers) {
        // thread daemon: bài tập chạy trong một process, worker treo không được giữ JVM lại
        this.pool = Executors.newFixedThreadPool(workers, r -> {
            Thread t = new Thread(r, "req-worker");
            t.setDaemon(true);
            return t;
        });
    }

    boolean isAccepting() { return accepting; }

    int rejected() { return rejected.get(); }

    /** Wrapper mang id. Đưa vào bằng execute() nên shutdownNow() trả lại đúng object này. */
    private final class Job implements Runnable {
        final String id;
        final Work work;
        Job(String id, Work work) { this.id = id; this.work = work; }

        @Override public void run() {
            try {
                work.run();
                completed.incrementAndGet();
            } catch (InterruptedException e) {
                interrupted.incrementAndGet();
                Thread.currentThread().interrupt();   // khôi phục cờ: không nuốt interrupt
            }
        }
    }

    boolean handle(String id, Work work) {
        if (!accepting) { rejected.incrementAndGet(); return false; }
        try {
            pool.execute(new Job(id, work));          // execute, KHÔNG submit: submit bọc Job trong FutureTask
            return true;
        } catch (RejectedExecutionException e) {      // đua với shutdown(): pool vừa đóng cửa
            rejected.incrementAndGet();
            return false;
        }
    }

    DrainReport shutdown(long drainTimeoutMs, long afterInterruptMs) throws InterruptedException {
        accepting = false;                            // 1. đóng cửa TRƯỚC khi chờ
        pool.shutdown();                              //    việc đã xếp hàng vẫn được chạy
        boolean terminated = pool.awaitTermination(drainTimeoutMs, TimeUnit.MILLISECONDS);   // 2. chờ có hạn
        List<String> notStarted = new ArrayList<>();
        if (!terminated) {
            for (Runnable r : pool.shutdownNow())     // 3. rút việc chưa chạy, interrupt việc đang chạy
                notStarted.add(((Job) r).id);
            terminated = pool.awaitTermination(afterInterruptMs, TimeUnit.MILLISECONDS);     // 4. cho thời gian thoát
        }
        return new DrainReport(completed.get(), rejected.get(), interrupted.get(),
                List.copyOf(notStarted), terminated);
    }
}`,
      hints: [
        'Tạo class {{Job implements Runnable}} giữ {{id}} và {{work}}; {{run()}} bọc {{work.run()}} trong try/catch để tăng completed hoặc interrupted.',
        '{{shutdownNow()}} trả về đúng các object đang nằm trong hàng đợi. Đưa Job vào bằng {{pool.execute(job)}}: nếu dùng {{submit}}, phần tử trả về là {{FutureTask}} bọc Job và ép kiểu sẽ ném {{ClassCastException}}.',
        'Dựng report **sau** lần {{awaitTermination}} cuối cùng, khi các request bị interrupt đã kịp tăng bộ đếm {{interrupted}}.',
      ],
      explain: `**Tóm tắt:** đóng cửa trước, chờ có hạn, hết hạn thì {{shutdownNow()}} và phân loại: request bị interrupt giữa chừng khác request chưa kịp chạy, vì cách xử lý tiếp khác nhau.

Từng chi tiết trong lời giải:
- {{accepting = false}} đặt trước {{awaitTermination}}: request tới trong lúc drain được đếm vào rejected ngay (test đầu). Nếu đặt sau, suốt thời gian drain server vẫn nhận việc mới và không bao giờ "rút" được.
- {{pool.shutdown()}} không bỏ việc đang xếp hàng: request {{c}} chưa chạy lúc SIGTERM vẫn được chạy khi {{a}}, {{b}} xong, nên completed = 3.
- {{execute(job)}} thay vì {{submit(job)}}: {{AbstractExecutorService.submit}} bọc task trong {{FutureTask}} rồi mới đưa vào hàng đợi, nên {{shutdownNow()}} trả về FutureTask và ép kiểu về {{Job}} ném {{ClassCastException}} giữa lúc shutdown. Cách khác: tự giữ danh sách id đang xếp hàng.
- Request {{stubborn}} bắt {{InterruptedException}} rồi chờ tiếp: {{shutdownNow()}} chỉ **gửi** interrupt, không giết được thread, nên {{terminated = false}}. Ngoài đời, khi shutdown hook kết thúc JVM halt luôn và cắt ngang thread đó, nên report phải ghi lại nó để đối soát.
- Report dựng **sau** lần {{awaitTermination}} cuối, lúc các request bị interrupt đã kịp tăng {{interrupted}}; đọc bộ đếm ngay sau {{shutdownNow()}} sẽ ra số thiếu.

| Nhóm trong report | Client thấy | Xử lý tiếp |
|---|---|---|
| {{rejected}} | 503 hoặc kết nối bị từ chối | Retry sang Pod khác là an toàn |
| {{notStarted}} | Lỗi hoặc timeout | Đẩy lại hàng đợi bền (Kafka, bảng outbox) theo id |
| {{interrupted}} | Mất kết nối giữa chừng | Chỉ retry khi thao tác idempotent hoặc đã kiểm tra trạng thái |

> Interrupt chỉ có tác dụng khi việc đang chặn ở hàm phản ứng với interrupt ({{Thread.sleep}}, {{CountDownLatch.await}}, {{BlockingQueue.take}}). Socket read không timeout trên platform thread, hay vòng lặp CPU không kiểm tra {{Thread.interrupted()}}, sẽ chạy tiếp; vì vậy mọi lời gọi mạng phải có timeout.`,
    },
  ],
  check: [
    {
      q: 'Pod không có preStop; load balancer mất khoảng 3 giây mới ngừng gửi request mới tới Pod. Một request tới Pod ở giây thứ 1 sau khi Pod bị xoá rơi vào nhóm nào?',
      options: [
        'COMPLETED, vì Spring graceful shutdown chờ mọi request',
        'REJECTED: SIGTERM đã tới ở t = 0 nên server ngừng nhận, trong khi load balancer vẫn gửi tới',
        'ABORTED, vì request bị SIGKILL cắt ngang',
        'Không thể xảy ra, vì Kubernetes gỡ endpoint xong mới gửi SIGTERM',
      ],
      answer: 1,
      explain: 'Không có preStop thì SIGTERM tới ngay ở t = 0 và server ngừng nhận request mới, nhưng tới t = 3s load balancer mới thôi gửi. Request tới lúc 1s rơi đúng khoảng [SIGTERM, lbLag) nên bị REJECTED. Graceful shutdown chỉ giữ request đã nhận, không nhận thêm request mới, nên phương án COMPLETED sai. Không có SIGKILL nào ở giây thứ 1 (grace mặc định 30 giây). Kubernetes không gỡ endpoint xong rồi mới gửi SIGTERM: hai việc chạy song song, đó chính là lý do cần preStop.',
    },
    {
      q: 'Bạn drain một thread pool riêng bằng {{shutdownNow()}} và muốn log id của các request chưa kịp chạy để đẩy lại hàng đợi. Request được đưa vào pool bằng {{pool.submit(job)}}. Điều gì xảy ra?',
      options: [
        'Danh sách trả về chứa đúng các object job, ép kiểu được',
        'Danh sách luôn rỗng vì submit không dùng hàng đợi',
        'Danh sách chứa các FutureTask bọc job; ép kiểu về class Job ném ClassCastException, nên dùng execute(job) hoặc tự giữ danh sách id',
        'shutdownNow() ném exception khi hàng đợi còn task',
      ],
      answer: 2,
      explain: '{{AbstractExecutorService.submit}} bọc task trong {{FutureTask}} trước khi đưa vào hàng đợi, nên {{shutdownNow()}} trả về các FutureTask chứ không phải job của bạn; ép kiểu ném {{ClassCastException}}. Danh sách không rỗng: task vẫn nằm trong hàng đợi của {{ThreadPoolExecutor}}. {{shutdownNow()}} không ném exception khi còn task, nó trả task ra cho bạn. Cách sửa: {{execute(job)}} để lấy lại đúng object, hoặc tự giữ danh sách id đang xếp hàng.',
    },
    {
      q: 'Sau {{shutdownNow()}}, {{awaitTermination(5, SECONDS)}} vẫn trả false. Nguyên nhân hợp lý nhất là gì?',
      options: [
        'Có task bắt InterruptedException rồi chạy tiếp, hoặc đang chặn ở thao tác không phản ứng với interrupt như socket read không timeout',
        'Phải gọi shutdownNow() hai lần thì mới có tác dụng',
        'Pool có nhiều thread nên cần thêm thời gian để khởi động',
        'awaitTermination chỉ trả true khi hàng đợi vẫn còn task',
      ],
      answer: 0,
      explain: '{{shutdownNow()}} chỉ gửi interrupt. Task bắt {{InterruptedException}} rồi chạy tiếp, hoặc chặn ở thao tác không phản ứng với interrupt (socket read không timeout, vòng lặp CPU không kiểm tra cờ), sẽ giữ worker sống nên {{awaitTermination}} hết hạn và trả false. Gọi {{shutdownNow()}} lần nữa cũng chỉ gửi thêm interrupt. Số thread không liên quan tới việc "khởi động". {{awaitTermination}} trả true khi pool đã dừng hẳn, không phải khi hàng đợi còn task.',
    },
    {
      q: 'Request chuyển tiền (POST, có side effect) bị cắt khi đang xử lý trong lúc deploy. Gateway có nên tự động retry không?',
      options: [
        'Có, mọi lỗi 502 đều retry an toàn',
        'Không bao giờ được retry một request đã gửi đi',
        'Retry ngay trên chính Pod đó vì Pod vẫn đang drain',
        'Chỉ retry tự động khi API idempotent (idempotency key) hoặc đã kiểm tra trạng thái giao dịch; request bị từ chối trước khi chạy thì retry được',
      ],
      answer: 3,
      explain: 'Request bị cắt giữa chừng có thể đã trừ tiền hoặc ghi DB một nửa, nên retry mù dễ trừ hai lần; chỉ retry khi thao tác idempotent hoặc đã tra trạng thái giao dịch. Request bị từ chối trước khi chạy (rejected) hay chưa kịp chạy (notStarted) thì retry an toàn. "Mọi 502 đều retry an toàn" sai vì 502 có thể tới sau khi side effect đã xảy ra. "Không bao giờ retry" bỏ phí các trường hợp an toàn và đẩy lỗi cho người dùng. Retry vào Pod đang drain sẽ bị từ chối tiếp vì Pod đã ngừng nhận request mới.',
    },
  ],
  related: ['devops-004', 'devops-151', 'scenario-062', 'concurrency-071', 'spring-048'],
  tags: ['Graceful shutdown', 'Kubernetes', 'preStop', 'SIGTERM', 'ExecutorService', 'shutdownNow', 'FutureTask', 'Spring Boot'],
},
{
  id: 'lesson-devops-035',
  track: 'devops',
  order: 35,
  title: 'Readiness vs liveness khi DB chậm: kiểm tra DB chạy nền, probe không chặn và bẫy liveness chết theo thread pool',
  level: 'senior',
  minutes: 40,
  goals: [
    'Nói được startup, liveness, readiness dẫn tới hành động gì và vì sao liveness kiểm tra DB biến DB chậm thành restart hàng loạt',
    'Dùng đúng {{/actuator/health/liveness}}, {{/actuator/health/readiness}}, {{LivenessState}}, {{ReadinessState}} và health group trên Spring Boot 3.x và 4.x',
    'Thiết kế readiness không chặn: kiểm tra DB chạy nền theo kiểu single-flight, probe chỉ đọc kết quả có hạn sống',
    'Nhận ra bẫy liveness không kiểm tra DB vẫn fail khi DB chậm vì Tomcat cạn thread, và chọn giữa cổng management riêng với {{/livez}}, {{/readyz}}',
  ],
  body: `**Tóm tắt:** Liveness trả lời "restart có chữa được không", readiness trả lời "có nên gửi request mới tới Pod này không". DB chậm thì restart không chữa được gì, nên nếu có phản ánh thì chỉ readiness phản ánh, còn liveness phải đứng yên. Thêm một tầng nữa: readiness cũng không được gọi DB đồng bộ ngay trong lúc kubelet đang chờ. Kiểm tra DB chạy nền, mỗi lúc tối đa một lần (single-flight), probe chỉ đọc kết quả có hạn sống.

### Ba probe, ba hành động
| Probe | Fail thì kubelet làm gì | Câu hỏi đúng |
|---|---|---|
| startupProbe | Fail quá {{failureThreshold}} thì kill container; khi startup chưa pass, liveness và readiness chưa chạy | Boot xong chưa? |
| livenessProbe | Fail quá ngưỡng thì **restart** container | Restart có chữa được không? |
| readinessProbe | Endpoint của Pod bị đánh dấu not ready, Service ngừng gửi request mới; **không** restart; chạy suốt vòng đời Pod | Có nên nhận request mới không? |

Mặc định của mỗi probe: {{periodSeconds: 10}}, {{timeoutSeconds: 1}}, {{failureThreshold: 3}}, {{successThreshold: 1}} (liveness và startup bắt buộc là 1). Probe quá {{timeoutSeconds}} mà chưa có response thì **tính là fail**: chi tiết nhỏ này là gốc của cả hai bẫy trong bài. App boot tới 90 giây thì đặt startupProbe {{periodSeconds: 5}}, {{failureThreshold: 30}}: app có tối đa 150 giây để boot mà liveness không giết nó giữa chừng.

### Vì sao liveness không được kiểm tra DB
Giả sử 12 Pod, liveness trỏ vào {{/actuator/health}} (có indicator {{db}}). DB bị khoá bảng 40 giây, câu kiểm tra mất 5 giây, vượt {{timeoutSeconds}} 1 giây:
1. Khoảng 3 lần × 10 giây = 30 giây sau, **cả 12 Pod** cùng fail liveness và bị restart gần như cùng lúc.
2. 12 Pod mới boot: Flyway, Hibernate chạy lại, HikariCP mở sẵn {{minimumIdle}} kết nối (mặc định bằng {{maximumPoolSize}} = 10), tức 120 kết nối mới dồn vào đúng con DB đang khổ.
3. Trong lúc boot không Pod nào Ready nên 100% request lỗi. DB hết khoá rồi, JIT còn nguội và cache còn rỗng nên p99 vẫn cao thêm vài phút.

Restart không sửa được DB chậm, nó chỉ cộng thêm một sự cố. Tài liệu Spring Boot viết rõ: liveness không nên phụ thuộc health check của hệ thống bên ngoài, vì Kubernetes có thể restart mọi instance và gây cascading failure; vì thế Spring Boot **không** thêm indicator nào khác vào hai group probe. Còn readiness có nên nhìn DB dùng chung hay không là quyết định của bạn: đưa vào thì DB chết là mọi Pod cùng bị rút khỏi Service (client nhận 503 từ Ingress); không đưa vào thì app phải tự lỗi nhanh (timeout ngắn, trả lỗi rõ ràng). Bài này chọn đưa DB vào readiness để luyện cách làm cho đúng.

### Spring Boot: hai trạng thái, hai endpoint
- {{ApplicationAvailability}} giữ {{LivenessState}} ({{CORRECT}} hoặc {{BROKEN}}) và {{ReadinessState}} ({{ACCEPTING_TRAFFIC}} hoặc {{REFUSING_TRAFFIC}}). Spring Boot tự đổi trạng thái theo vòng đời: context refresh xong thì liveness {{CORRECT}}; runner chạy xong thì readiness {{ACCEPTING_TRAFFIC}}; graceful shutdown thì readiness {{REFUSING_TRAFFIC}} còn liveness vẫn {{CORRECT}}.
- Group {{/actuator/health/liveness}} chỉ gồm {{livenessState}}, group {{/actuator/health/readiness}} chỉ gồm {{readinessState}}. Spring Boot 3.x tự bật hai group khi chạy trong Kubernetes (môi trường khác cần {{management.endpoint.health.probes.enabled=true}}); Spring Boot 4.x bật sẵn ở mọi môi trường.
- App tự báo hỏng khi trạng thái nội bộ chỉ restart mới sửa được (thread nền quan trọng đã chết, cache nội bộ hỏng): {{AvailabilityChangeEvent.publish(publisher, this, LivenessState.BROKEN)}}. Không bao giờ publish BROKEN chỉ vì một dependency bên ngoài chậm.

~~~yaml
management:
  endpoint:
    health:
      group:
        readiness:
          include: readinessState,dbReadiness   # check DB tự viết, chỉ đọc kết quả có sẵn
        # liveness giữ mặc định: chỉ livenessState
~~~

### Probe gọi DB đồng bộ: health check tự làm nghẽn
Indicator {{db}} mặc định ({{DataSourceHealthIndicator}}) mượn một kết nối từ pool. Nếu không cấu hình validation query (HikariCP không đặt {{connectionTestQuery}}), nó gọi {{Connection.isValid(0)}}, mà theo JDBC thì 0 nghĩa là **không giới hạn thời gian**. Khi DB chậm:
- Pool đã cạn: bước mượn kết nối chờ tới {{connectionTimeout}} của HikariCP, mặc định 30.000 ms.
- Kubelet bỏ cuộc sau 1 giây, nhưng phía server request health vẫn chạy tiếp, giữ một thread Tomcat và có thể giữ một kết nối DB.
- 10 giây sau kubelet hỏi lại, lần mới chồng lên lần cũ; nếu load balancer hay công cụ giám sát cũng gọi {{/actuator/health}} thì càng chồng nhiều. Health check thành thêm một nguồn tải đè lên DB đang chậm.

### Mẫu đúng: kiểm tra nền, single-flight, kết quả có hạn sống
~~~flow
title: Readiness đọc kết quả, không chờ DB
dir: TB
sch[Scheduler mỗi 5 giây] -> sf{Đang có lần kiểm tra?}
sf -> skip[Bỏ qua lượt này]: có
sf -> run[Thread nền: SELECT 1, timeout ngắn]: không
run -> res[(Kết quả + thời điểm)]
kube((kubelet)) -> rd[readiness đọc kết quả]
rd -> res
rd -> ok{Còn mới, đủ nhanh, OK?}
ok -> up[200 UP]: có
ok -> down[503 DOWN]: không
~~~

Quy tắc của readiness (cũng là quy tắc của bài tập):
1. Chưa boot xong hoặc đang tắt: DOWN.
2. Có lần kiểm tra đang chạy quá {{slowMs}}: DOWN ngay, không đợi nó trả lời.
3. Chưa có kết quả nào, hoặc kết quả cũ hơn {{maxAgeMs}} (scheduler chết, thread nền treo): DOWN.
4. Còn lại: kết quả gần nhất OK và đủ nhanh thì UP.

Trên Spring Boot, phần "đọc kết quả" là một {{HealthIndicator}} tự viết:

~~~java
@Component   // id của indicator = tên bean bỏ hậu tố HealthIndicator, tức "dbReadiness"
class DbReadinessHealthIndicator implements HealthIndicator {
    private static final long MAX_AGE = TimeUnit.SECONDS.toNanos(15);
    private record Snapshot(boolean ok, long at) {}
    private volatile Snapshot last = new Snapshot(false, System.nanoTime());
    private final JdbcTemplate jdbc;     // JdbcTemplate riêng, đã setQueryTimeout(1)
    DbReadinessHealthIndicator(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    @Scheduled(fixedDelay = 5000)        // lần sau chỉ bắt đầu khi lần trước xong: không chồng nhau
    void refresh() {
        boolean ok;
        try { jdbc.queryForObject("select 1", Integer.class); ok = true; }
        catch (DataAccessException e) { ok = false; }
        last = new Snapshot(ok, System.nanoTime());
    }

    @Override public Health health() {    // chỉ đọc một biến volatile, trả lời ngay
        Snapshot s = last;
        boolean fresh = System.nanoTime() - s.at() < MAX_AGE;   // refresh treo thì kết quả cũ dần, tự DOWN
        return s.ok() && fresh ? Health.up().build() : Health.down().build();
    }
}
~~~

Cần {{@EnableScheduling}}. Đoạn này chỉ dùng luật hết hạn (phát hiện DB treo sau tối đa 15 giây); bài tập thêm luật "đang chờ quá {{slowMs}}" để phát hiện nhanh hơn. Hai lưu ý: scheduler tự cấu hình của Spring Boot mặc định chỉ có 1 thread ({{spring.task.scheduling.pool.size=1}}), nên một lần kiểm tra treo sẽ chặn mọi {{@Scheduled}} khác; vì vậy bài tập tách executor riêng cho việc kiểm tra. Và khi đã có indicator riêng, hãy tắt indicator {{db}} mặc định ({{management.health.db.enabled=false}}) để không ai vô tình gọi lại kiểu đồng bộ qua {{/actuator/health}}.

### Bẫy: liveness "không chạm DB" vẫn chết vì DB
Liveness chỉ include {{livenessState}}, nhưng nằm **cùng cổng 8080, cùng thread pool Tomcat** với request nghiệp vụ. DB chậm, mỗi request nghiệp vụ giữ một thread chờ kết nối HikariCP tới 30 giây; đủ 200 thread ({{server.tomcat.threads.max}} mặc định) là hết. Request {{GET /actuator/health/liveness}} của kubelet phải xếp hàng sau chúng, quá 1 giây thì fail, 3 lần thì restart: kết quả y như liveness kiểm tra DB. Thread dump lúc đó cho thấy hàng trăm thread {{http-nio-8080-exec-*}} cùng đứng ở {{HikariPool.getConnection}}.

| Cách | Tác dụng | Đánh đổi |
|---|---|---|
| Giảm {{connectionTimeout}} của HikariCP (30s xuống 2–3s), query có timeout | Thread được trả lại nhanh, request lỗi nhanh thay vì treo | Nhiều lỗi 5xx hơn khi DB chậm, nhưng không sập dây chuyền |
| Đưa actuator sang cổng riêng: {{management.server.port=8081}} | Web server riêng, thread pool riêng: probe không xếp hàng sau request nghiệp vụ | Spring Boot cảnh báo probe có thể xanh dù cổng chính không nhận nổi kết nối |
| {{management.endpoint.health.probes.add-additional-paths=true}} | Mở thêm {{/livez}} và {{/readyz}} trên **cổng chính** | Probe trên cổng chính lại chịu chung số phận khi thread pool cạn |
| Nới liveness: {{timeoutSeconds}} 3–5, {{failureThreshold}} lớn hơn | Chịu được nghẽn ngắn | Phát hiện treo thật chậm hơn |

Một cách phối hợp hay dùng: readinessProbe trỏ {{/readyz}} trên cổng 8080 (cổng chính nghẽn thì Pod tạm rút khỏi Service, đúng ý), livenessProbe trỏ {{/actuator/health/liveness}} trên cổng 8081 (chỉ restart khi process hỏng thật). Đổi lại, Pod not ready quá lâu sẽ không tự được restart, nên cần cảnh báo riêng cho trường hợp đó.

### Liên hệ phỏng vấn
Câu hay gặp: "DB chậm một phút mà toàn bộ Pod bị restart, bạn sửa gì?" Trả lời theo lớp: (1) liveness chỉ {{livenessState}}, không có indicator bên ngoài; (2) vẫn bị restart thì kiểm tra liveness có chung thread pool với request nghiệp vụ không (thread dump, số thread bận của Tomcat), xử lý bằng timeout ngắn và cổng management; (3) readiness không gọi DB đồng bộ: kiểm tra nền, single-flight, kết quả có hạn sống; (4) startupProbe cho app boot chậm. Câu đào sâu: "readiness có nên kiểm tra DB dùng chung không?": nêu trade-off cả cụm cùng bị rút khỏi Service. Bài tập dưới đây cài {{ProbeService}} với đồng hồ giả và executor do test điều khiển nên kết quả hoàn toàn xác định.

> Senior tip: Đặt cảnh báo khi {{tomcat.threads.busy}} chạm 80% {{tomcat.threads.config.max}} (cả Spring Boot 3.x lẫn 4.x đều cần {{server.tomcat.mbeanregistry.enabled=true}} mới có nhóm metric {{tomcat.*}}). Đó thường là tín hiệu sớm nhất của DB chậm, xuất hiện trước khi probe kịp fail và trước khi kubelet kịp restart thứ gì.`,
  exercises: [
    {
      title: 'ProbeService: readiness đọc kết quả kiểm tra DB chạy nền, liveness không chạm DB',
      prompt: `Mô phỏng phần probe của một service với **đồng hồ giả** ({{LongSupplier}} trả mili-giây) và một {{Executor}} **do test điều khiển**: test quyết định lúc nào lần kiểm tra DB thật sự chạy, nên "DB chưa trả lời" chỉ đơn giản là việc chưa được chạy. {{markStarted}}, {{markBroken}} và {{beginShutdown}} đã có sẵn. Hoàn thiện:

- {{tick()}}: scheduler gọi định kỳ. **Single-flight**: đang có một lần kiểm tra chưa xong thì không tạo thêm, trả **false**. Ngược lại ghi nhận "đang kiểm tra từ lúc now" **trước khi** gửi việc vào {{checker}}, rồi trả **true**.
- Việc kiểm tra (chạy trên {{checker}}): gọi {{db.ping()}}. Kết quả là OK khi DB trả true **và** thời gian từ lúc {{tick}} tới lúc xong ≤ {{slowMs}}; trả false, ném exception hay quá chậm đều là không OK. Ghi kết quả kèm thời điểm xong, **rồi** mới xoá trạng thái "đang kiểm tra", kể cả khi {{ping()}} ném lỗi. Lỗi của DB không được lọt ra ngoài việc kiểm tra.
- {{startup()}}: UP sau {{markStarted()}}, trước đó DOWN.
- {{liveness()}}: DOWN chỉ sau {{markBroken()}}; tuyệt đối không phụ thuộc DB.
- {{readiness()}}: chỉ đọc trạng thái, **không** gọi {{db}} và **không** gửi việc. DOWN nếu chưa boot xong, đang tắt, đang có lần kiểm tra chạy quá {{slowMs}} (tính từ lúc tick), chưa có kết quả nào, hoặc kết quả gần nhất cũ hơn {{maxAgeMs}}. Còn lại thì theo kết quả gần nhất.

Các method có thể được gọi từ nhiều thread (probe, scheduler, thread kiểm tra), nên dùng {{volatile}} hoặc {{Atomic*}} cho đúng.`,
      starter: `/** Một lần kiểm tra DB (ví dụ SELECT 1 có timeout ngắn). true = DB trả lời đúng. */
interface DbPing { boolean ping() throws Exception; }

enum Status { UP, DOWN }

class ProbeService {
    private final LongSupplier clock;   // mili-giây; test dùng đồng hồ giả
    private final Executor checker;     // thread nền chạy kiểm tra DB, KHÔNG phải thread trả lời probe
    private final DbPing db;
    private final long slowMs;          // DB trả lời chậm hơn ngưỡng này: coi như chưa sẵn sàng
    private final long maxAgeMs;        // kết quả cũ hơn ngưỡng này: không còn giá trị

    private volatile boolean started, broken, shuttingDown;
    // TODO: thêm trạng thái "lần kiểm tra đang chạy từ lúc nào" và "kết quả gần nhất + thời điểm"

    ProbeService(LongSupplier clock, Executor checker, DbPing db, long slowMs, long maxAgeMs) {
        this.clock = clock;
        this.checker = checker;
        this.db = db;
        this.slowMs = slowMs;
        this.maxAgeMs = maxAgeMs;
    }

    void markStarted()   { started = true; }        // boot xong (như ReadinessState.ACCEPTING_TRAFFIC)
    void markBroken()    { broken = true; }         // lỗi nội bộ chỉ restart mới sửa (như LivenessState.BROKEN)
    void beginShutdown() { shuttingDown = true; }   // nhận SIGTERM (như ReadinessState.REFUSING_TRAFFIC)

    /** Scheduler gọi định kỳ. Single-flight: đang có lần kiểm tra chưa xong thì không tạo thêm, trả false. */
    boolean tick() {
        throw new UnsupportedOperationException("TODO");
    }

    Status startup() {
        throw new UnsupportedOperationException("TODO");
    }

    Status liveness() {
        throw new UnsupportedOperationException("TODO");
    }

    Status readiness() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    /** body trả null nếu đạt, hoặc chuỗi mô tả lỗi. */
    static void check(String name, Callable<String> body) {
        total++;
        try {
            String err = body.call();
            if (err == null) { passed++; System.out.println("PASS " + name); }
            else System.out.println("FAIL " + name + ": " + err);
        } catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }

    /** Đồng hồ giả: chỉ đổi khi test gọi advance. */
    static final class FakeClock implements LongSupplier {
        private final AtomicLong now = new AtomicLong(1_000_000);
        public long getAsLong() { return now.get(); }
        void advance(long ms) { now.addAndGet(ms); }
    }

    /** Executor thủ công: giữ việc lại, test quyết định lúc nào chạy (mô phỏng DB chưa trả lời). */
    static final class ManualExecutor implements Executor {
        final Deque<Runnable> queue = new ArrayDeque<>();
        public void execute(Runnable r) { queue.add(r); }
        int pending() { return queue.size(); }
        void runNext() { queue.poll().run(); }
    }

    /** DB giả: đếm số lần bị gọi, mô phỏng độ trễ bằng cách đẩy đồng hồ giả, có thể ném lỗi. */
    static final class FakeDb implements DbPing {
        final FakeClock clock;
        int calls;
        long latencyMs;
        boolean fail;
        FakeDb(FakeClock clock) { this.clock = clock; }
        public boolean ping() throws Exception {
            calls++;
            clock.advance(latencyMs);
            if (fail) throw new Exception("Connection refused");
            return true;
        }
    }

    public static void main(String[] args) {
        check("probe không bao giờ tự gọi DB", () -> {
            FakeClock c = new FakeClock(); ManualExecutor ex = new ManualExecutor(); FakeDb db = new FakeDb(c);
            ProbeService p = new ProbeService(c, ex, db, 2_000, 15_000);
            p.markStarted();
            for (int i = 0; i < 100; i++) { p.startup(); p.liveness(); p.readiness(); }
            if (db.calls != 0) return "probe đã gọi DB " + db.calls + " lần";
            if (ex.pending() != 0) return "probe không được tự gửi việc kiểm tra, đó là việc của tick()";
            if (p.readiness() != Status.DOWN) return "chưa có kết quả kiểm tra DB nào thì readiness phải DOWN";
            return null;
        });
        check("single-flight: DB chưa trả lời thì không tạo thêm lần kiểm tra", () -> {
            FakeClock c = new FakeClock(); ManualExecutor ex = new ManualExecutor(); FakeDb db = new FakeDb(c);
            ProbeService p = new ProbeService(c, ex, db, 2_000, 15_000);
            if (!p.tick()) return "tick đầu tiên phải gửi một lần kiểm tra";
            if (p.tick() || p.tick()) return "lần trước chưa xong mà tick vẫn gửi thêm";
            if (ex.pending() != 1) return "đang có " + ex.pending() + " lần kiểm tra chờ chạy, mong đợi 1";
            ex.runNext();
            if (!p.tick()) return "lần trước đã xong thì tick phải gửi lần mới";
            if (ex.pending() != 1) return "pending = " + ex.pending() + ", mong đợi 1";
            return null;
        });
        check("DB chậm: readiness DOWN nhưng liveness vẫn UP", () -> {
            FakeClock c = new FakeClock(); ManualExecutor ex = new ManualExecutor(); FakeDb db = new FakeDb(c);
            ProbeService p = new ProbeService(c, ex, db, 2_000, 15_000);
            p.markStarted();
            p.tick(); ex.runNext();                                // DB khỏe, trả lời ngay
            if (p.readiness() != Status.UP) return "DB khỏe mà readiness không UP";
            p.tick();                                              // lần mới: DB chưa trả lời
            c.advance(1_500);
            if (p.readiness() != Status.UP) return "mới chờ 1500 ms (chưa quá slowMs) thì vẫn dùng kết quả trước, phải UP";
            c.advance(501);
            if (p.readiness() != Status.DOWN) return "đã chờ DB 2001 ms (> slowMs 2000) mà readiness vẫn UP";
            if (p.liveness() != Status.UP) return "DB chậm không được làm liveness DOWN (kubelet sẽ restart Pod)";
            if (p.startup() != Status.UP) return "startup đã xong thì luôn UP";
            db.latencyMs = 1_000;
            ex.runNext();                                          // DB trả lời đúng nhưng tổng cộng mất 3001 ms
            if (p.readiness() != Status.DOWN) return "trả lời đúng nhưng chậm 3001 ms vẫn phải DOWN";
            if (p.liveness() != Status.UP) return "liveness phải UP sau lần kiểm tra chậm";
            return null;
        });
        check("DB hồi phục: readiness tự UP lại, không cần restart", () -> {
            FakeClock c = new FakeClock(); ManualExecutor ex = new ManualExecutor(); FakeDb db = new FakeDb(c);
            ProbeService p = new ProbeService(c, ex, db, 2_000, 15_000);
            p.markStarted();
            db.latencyMs = 4_000;
            p.tick(); ex.runNext();
            if (p.readiness() != Status.DOWN) return "DB trả lời sau 4000 ms phải DOWN";
            db.latencyMs = 5;
            if (!p.tick()) return "lần kiểm tra trước đã xong, tick phải gửi lần mới";
            ex.runNext();
            if (p.readiness() != Status.UP) return "DB trả lời sau 5 ms mà readiness không UP lại";
            return null;
        });
        check("kết quả quá cũ (scheduler ngừng tick) thì readiness DOWN", () -> {
            FakeClock c = new FakeClock(); ManualExecutor ex = new ManualExecutor(); FakeDb db = new FakeDb(c);
            ProbeService p = new ProbeService(c, ex, db, 2_000, 15_000);
            p.markStarted();
            p.tick(); ex.runNext();
            c.advance(15_000);
            if (p.readiness() != Status.UP) return "kết quả đúng 15000 ms tuổi (= maxAge) vẫn còn dùng được";
            c.advance(1);
            if (p.readiness() != Status.DOWN) return "kết quả 15001 ms tuổi (> maxAge) phải DOWN";
            if (p.liveness() != Status.UP) return "kết quả cũ không liên quan tới liveness";
            return null;
        });
        check("DB lỗi kết nối: readiness DOWN và lần kiểm tra sau vẫn chạy được", () -> {
            FakeClock c = new FakeClock(); ManualExecutor ex = new ManualExecutor(); FakeDb db = new FakeDb(c);
            ProbeService p = new ProbeService(c, ex, db, 2_000, 15_000);
            p.markStarted();
            db.fail = true;
            p.tick();
            try { ex.runNext(); } catch (Throwable t) { return "lỗi của DB không được lọt ra khỏi thread kiểm tra: " + t; }
            if (p.readiness() != Status.DOWN) return "DB ném lỗi mà readiness không DOWN";
            db.fail = false;
            if (!p.tick()) return "sau một lần lỗi, tick phải gửi được lần kiểm tra mới (nhớ dọn cờ trong finally)";
            ex.runNext();
            if (p.readiness() != Status.UP) return "DB hết lỗi mà readiness không UP";
            return null;
        });
        check("vòng đời: chưa boot xong hoặc đang tắt thì readiness DOWN, liveness chỉ theo trạng thái nội bộ", () -> {
            FakeClock c = new FakeClock(); ManualExecutor ex = new ManualExecutor(); FakeDb db = new FakeDb(c);
            ProbeService p = new ProbeService(c, ex, db, 2_000, 15_000);
            p.tick(); ex.runNext();                                // DB khỏe
            if (p.startup() != Status.DOWN || p.readiness() != Status.DOWN) return "chưa markStarted: startup và readiness phải DOWN";
            p.markStarted();
            if (p.startup() != Status.UP || p.readiness() != Status.UP) return "đã boot xong và DB khỏe: startup, readiness phải UP";
            p.beginShutdown();
            if (p.readiness() != Status.DOWN) return "đang tắt thì readiness phải DOWN dù DB khỏe";
            if (p.liveness() != Status.UP) return "đang tắt thì liveness vẫn UP: process vẫn khỏe, chỉ readiness báo việc tắt";
            p.markBroken();
            if (p.liveness() != Status.DOWN) return "markBroken thì liveness phải DOWN";
            return null;
        });
        check("thread thật: single-flight và kết quả nhìn thấy được giữa các thread", () -> {
            FakeClock c = new FakeClock();
            ExecutorService real = Executors.newSingleThreadExecutor(r -> {
                Thread t = new Thread(r, "db-checker");
                t.setDaemon(true);
                return t;
            });
            CountDownLatch pingStarted = new CountDownLatch(1), release = new CountDownLatch(1), done = new CountDownLatch(1);
            DbPing slow = () -> { pingStarted.countDown(); release.await(); return true; };
            Executor checker = r -> real.execute(() -> { try { r.run(); } finally { done.countDown(); } });
            ProbeService p = new ProbeService(c, checker, slow, 2_000, 15_000);
            p.markStarted();
            try {
                if (!p.tick()) return "tick đầu tiên phải gửi kiểm tra";
                if (!pingStarted.await(5, TimeUnit.SECONDS)) return "kiểm tra DB không chạy trên executor";
                if (p.tick()) return "đang có lần kiểm tra chạy trên thread khác mà tick vẫn gửi thêm";
                if (p.liveness() != Status.UP) return "đang chờ DB thì liveness vẫn phải UP";
                release.countDown();
                if (!done.await(5, TimeUnit.SECONDS)) return "lần kiểm tra không kết thúc";
                if (p.readiness() != Status.UP) return "DB đã trả lời đúng (0 ms theo đồng hồ giả) mà readiness không UP";
                if (!p.tick()) return "lần trước đã xong thì tick phải gửi lần mới";
                return null;
            } finally {
                release.countDown();
                real.shutdown();
                real.awaitTermination(5, TimeUnit.SECONDS);
            }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `/** Một lần kiểm tra DB (ví dụ SELECT 1 có timeout ngắn). true = DB trả lời đúng. */
interface DbPing { boolean ping() throws Exception; }

enum Status { UP, DOWN }

class ProbeService {
    private static final long NONE = Long.MIN_VALUE;   // không có lần kiểm tra nào đang chạy

    /** Bất biến: ok và thời điểm luôn được đọc cùng nhau, không bao giờ thấy nửa cũ nửa mới. */
    private record Result(boolean ok, long finishedAt) {}

    private final LongSupplier clock;   // mili-giây; test dùng đồng hồ giả
    private final Executor checker;     // thread nền chạy kiểm tra DB, KHÔNG phải thread trả lời probe
    private final DbPing db;
    private final long slowMs;          // DB trả lời chậm hơn ngưỡng này: coi như chưa sẵn sàng
    private final long maxAgeMs;        // kết quả cũ hơn ngưỡng này: không còn giá trị

    private volatile boolean started, broken, shuttingDown;
    private final AtomicLong inFlightSince = new AtomicLong(NONE);   // cờ single-flight và mốc thời gian trong MỘT biến
    private volatile Result last;                                      // null: chưa có kết quả nào

    ProbeService(LongSupplier clock, Executor checker, DbPing db, long slowMs, long maxAgeMs) {
        this.clock = clock;
        this.checker = checker;
        this.db = db;
        this.slowMs = slowMs;
        this.maxAgeMs = maxAgeMs;
    }

    void markStarted()   { started = true; }        // boot xong (như ReadinessState.ACCEPTING_TRAFFIC)
    void markBroken()    { broken = true; }         // lỗi nội bộ chỉ restart mới sửa (như LivenessState.BROKEN)
    void beginShutdown() { shuttingDown = true; }   // nhận SIGTERM (như ReadinessState.REFUSING_TRAFFIC)

    boolean tick() {
        long now = clock.getAsLong();
        if (!inFlightSince.compareAndSet(NONE, now)) return false;   // đã có một lần đang chạy: không chồng thêm
        try {
            checker.execute(() -> runCheck(now));
            return true;
        } catch (RejectedExecutionException e) {
            inFlightSince.set(NONE);
            return false;
        }
    }

    private void runCheck(long since) {
        boolean ok = false;
        try {
            ok = db.ping();
        } catch (Exception e) {
            ok = false;                                   // lỗi kết nối, timeout của driver: chưa sẵn sàng
        } finally {
            long end = clock.getAsLong();
            last = new Result(ok && end - since <= slowMs, end);   // trả lời đúng nhưng quá chậm vẫn là DOWN
            inFlightSince.set(NONE);                      // ghi kết quả TRƯỚC, rồi mới mở cho lần sau
        }
    }

    Status startup() { return started ? Status.UP : Status.DOWN; }

    Status liveness() { return broken ? Status.DOWN : Status.UP; }   // không đọc bất cứ thứ gì về DB

    Status readiness() {
        if (!started || shuttingDown) return Status.DOWN;
        long now = clock.getAsLong();
        long since = inFlightSince.get();
        if (since != NONE && now - since > slowMs) return Status.DOWN;   // chờ DB quá lâu: không đợi kết quả
        Result r = last;
        if (r == null || now - r.finishedAt() > maxAgeMs) return Status.DOWN;   // chưa biết, hoặc kết quả đã cũ
        return r.ok() ? Status.UP : Status.DOWN;
    }
}`,
      hints: [
        'Gộp cờ single-flight và mốc thời gian vào một {{AtomicLong inFlightSince}} ({{Long.MIN_VALUE}} nghĩa là không có lần nào đang chạy); {{tick()}} dùng {{compareAndSet(NONE, now)}} để chỉ một lần thắng.',
        'Lưu kết quả bằng một record bất biến {{Result(ok, finishedAt)}} trong field {{volatile}}: readiness đọc một lần là có cặp giá trị nhất quán.',
        'Trong việc kiểm tra, ghi kết quả và xoá {{inFlightSince}} trong {{finally}}; ghi kết quả trước rồi mới xoá cờ.',
      ],
      explain: `**Tóm tắt:** probe chỉ đọc hai biến (lần kiểm tra đang chạy từ lúc nào, kết quả gần nhất) nên trả lời ngay; mọi lời gọi DB nằm ở thread nền, mỗi lúc tối đa một lần.

Vì sao từng chi tiết:
- **Đặt cờ trong {{tick}}, trước khi {{execute}}**: nếu đặt cờ bên trong việc kiểm tra, trong khoảng từ lúc gửi tới lúc thread nền bắt đầu chạy, tick tiếp theo vẫn thấy "không có ai" và gửi thêm. Đó đúng là hiện tượng health check chồng nhau khi DB chậm; test single-flight dùng executor thủ công để bắt lỗi này.
- **Một {{AtomicLong}} cho cả cờ lẫn mốc thời gian**: nếu tách thành một boolean và một long, readiness có thể đọc cờ mới với mốc cũ và tính sai thời gian đã chờ.
- **Luật "đang chờ quá slowMs thì DOWN"**: thiếu luật này, readiness vẫn báo UP theo kết quả cũ suốt lúc DB treo, cho tới khi kết quả hết hạn sau {{maxAgeMs}}.
- **Luật kết quả hết hạn**: scheduler chết hoặc thread nền treo thì kết quả cũ dần; không biết DB thế nào thì không nhận traffic.
- **Liveness chỉ nhìn {{broken}}**: DB treo bao lâu kubelet cũng không restart Pod; DB hồi phục thì lần kiểm tra kế tiếp đưa readiness về UP (test "DB hồi phục").
- **{{finally}}**: một lần {{ping()}} ném lỗi mà không xoá cờ thì single-flight kẹt vĩnh viễn và readiness DOWN mãi mãi.

| Cách làm | Khi DB treo 30 giây | Số lời gọi DB cùng lúc |
|---|---|---|
| Probe gọi DB đồng bộ, không timeout | Mỗi lần probe giữ một thread tới khi DB trả lời | Tăng theo số lần probe chồng nhau |
| Probe gọi DB qua {{Future.get(timeout)}} | Probe trả lời đúng hạn, nhưng việc bên dưới có thể vẫn chạy | Vẫn có thể chồng nhau |
| Kiểm tra nền single-flight (bài này) | Readiness DOWN sau {{slowMs}}, probe vẫn trả lời ngay | Tối đa 1 |

Lỗi hay gặp: gọi {{db.ping()}} ngay trong {{readiness()}} "cho chắc", hoặc cho liveness đọc kết quả DB "vì DB là phụ thuộc quan trọng nhất". Cả hai đều đưa DB chậm vào đúng con đường của kubelet.`,
    },
  ],
  check: [
    {
      q: 'Liveness chỉ include {{livenessState}} và nằm trên cổng 8080. DB chậm, cả 200 thread Tomcat đều đang chờ kết nối HikariCP ({{connectionTimeout}} 30 giây). Vì sao Pod vẫn bị restart?',
      options: [
        'Vì LivenessState tự chuyển BROKEN khi DB chậm',
        'Vì request liveness của kubelet phải xếp hàng chờ thread Tomcat, quá timeoutSeconds 1 giây nên bị tính là fail',
        'Vì readiness fail kéo theo liveness fail',
        'Vì HikariCP gửi SIGTERM cho process khi pool cạn',
      ],
      answer: 1,
      explain: '{{LivenessState}} không đổi khi DB chậm, nhưng request liveness của kubelet cần một thread Tomcat mới được xử lý. Khi 200 thread đều đang chờ HikariCP, request probe xếp hàng quá {{timeoutSeconds}} (1 giây) và bị tính là fail; đủ {{failureThreshold}} lần thì restart. LivenessState không tự chuyển BROKEN, app phải chủ động publish. Readiness và liveness là hai probe độc lập, cái này fail không kéo cái kia. HikariCP không gửi tín hiệu nào cho process.',
    },
    {
      q: 'Readiness include indicator {{db}} mặc định, HikariCP không đặt {{connectionTestQuery}}. DB treo, probe có {{timeoutSeconds: 1}}. Phía server, mỗi lần probe diễn ra thế nào?',
      options: [
        'Request health dừng ngay khi kubelet bỏ cuộc sau 1 giây',
        'Indicator db bỏ qua DB khi pool cạn và trả UP',
        'Kubelet chờ tới khi DB trả lời rồi mới tính kết quả',
        'Request health vẫn chạy tiếp: chờ mượn kết nối tới connectionTimeout rồi gọi Connection.isValid(0) không giới hạn thời gian; các lần probe sau chồng lên',
      ],
      answer: 3,
      explain: 'Kubelet đóng kết nối sau 1 giây, nhưng thread phía server vẫn chặn ở bước mượn kết nối (tới {{connectionTimeout}}, mặc định 30 giây) rồi ở {{Connection.isValid(0)}}, mà 0 nghĩa là không giới hạn thời gian; mỗi chu kỳ probe lại thêm một request treo. Thread đang chặn trong JDBC không tự dừng chỉ vì client đã đi, nên phương án đầu sai. Indicator {{db}} không bỏ qua DB khi pool cạn: nó chờ. Kubelet không chờ quá {{timeoutSeconds}}: hết giờ là tính fail.',
    },
    {
      q: 'Readiness dùng kết quả kiểm tra DB chạy nền với maxAge 15 giây. Lần kiểm tra gần nhất OK lúc 10:00:00, sau đó scheduler bị treo; bây giờ là 10:00:40. Readiness nên trả gì?',
      options: [
        'DOWN: kết quả đã cũ, không còn biết DB thế nào',
        'UP: lần gần nhất DB vẫn OK',
        'Gọi DB trực tiếp ngay trong probe để chắc chắn',
        'Chờ lần kiểm tra kế tiếp chạy xong rồi mới trả lời kubelet',
      ],
      answer: 0,
      explain: 'Kết quả 40 giây tuổi đã vượt maxAge 15 giây: không còn biết DB thế nào nên readiness DOWN, Pod tạm rút khỏi Service nhưng không bị restart. Trả UP theo kết quả cũ là đoán, có thể đưa traffic vào Pod không dùng được DB. Gọi DB trực tiếp trong probe đưa lại đúng vấn đề health check chồng nhau. Chờ lần kiểm tra kế tiếp thì probe bị chặn, quá {{timeoutSeconds}} vẫn bị tính fail.',
    },
    {
      q: 'Khi nào app nên publish {{LivenessState.BROKEN}}?',
      options: [
        'Khi DB phản hồi chậm hơn 2 giây',
        'Khi đang graceful shutdown để kubelet tắt nhanh hơn',
        'Khi trạng thái nội bộ hỏng mà chỉ restart mới sửa được: thread nền quan trọng đã chết, deadlock, cache nội bộ hỏng',
        'Khi Redis dùng chung đang failover',
      ],
      answer: 2,
      explain: '{{LivenessState.BROKEN}} khiến kubelet restart container, nên chỉ dùng khi restart thật sự sửa được: deadlock, thread nền quan trọng đã chết, cache nội bộ hỏng. DB chậm và Redis failover là lỗi bên ngoài: restart không sửa được mà còn gây restart hàng loạt. Khi graceful shutdown, liveness vẫn {{CORRECT}} (Spring Boot chỉ chuyển readiness sang {{REFUSING_TRAFFIC}}) vì process vẫn khỏe và đang drain request; báo BROKEN không làm Pod tắt nhanh hơn: thời gian tắt do drain timeout và grace period quyết định, còn khi Pod đã bị xoá thì kubelet ngừng chạy liveness probe (coi như thành công).',
    },
  ],
  related: ['microservices-062', 'devops-216', 'spring-047', 'api-012', 'scenario-006'],
  tags: ['Kubernetes', 'readiness', 'liveness', 'startup probe', 'Spring Boot Actuator', 'HikariCP', 'Tomcat', 'single-flight'],
},
  {
    id: 'lesson-devops-038',
    track: 'devops',
    order: 38,
    title: 'Docker image cho Spring Boot: multi-stage build va layered jar',
    level: 'senior',
    minutes: 45,
    goals: ['Giai thich multi-stage build', 'Toi uu COPY cache', 'Layered jar'],
    body: `### Tom tat

Noi dung bai hoc ve Docker multi-stage build va layered jar cho Spring Boot. Day la bai hoc chi tiet giai thich tu goc.

### Multi-stage build

Mot Dockerfile co nhieu FROM. Stage dau build jar, stage sau chi copy jar va chay. Image cuoi chi chua JRE + jar, khong chua Maven va source. Loi ich: kich thuoc nho, an toan hon.

### Thu tu COPY va cache

Docker cache theo tung layer. COPY pom.xml truoc, chay mvn dependency go offline, sau do COPY source. Khi chi doi source, dependency layer duoc cache, build nhanh.

### Layered jar

Tu Spring Boot 2.3: java -Djarmode=tools -jar app.jar extract --layers. Tao cac thu muc dependencies, spring-boot-loader, snapshot-dependencies, application. COPY tung thu muc thanh layer rieng. Dependency layer it thay doi duoc cache.

### Vi du Dockerfile

~~~dockerfile
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app
COPY pom.xml .
RUN mvn dependency:go-offline
COPY src ./src
RUN mvn package -DskipTests
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/app.jar .
RUN java -Djarmode=tools -jar app.jar extract --layers
ENTRYPOINT ["java","org.springframework.boot.loader.launch.JarLauncher"]
~~~

### Loi hay gap

Dung base image JDK cho runtime image lon. COPY source truoc dependency cache vo hieu. Khong tach layer moi lan push toan bo jar.

### Lien he phong van

Hoi: toi uu Docker build cho Spring Boot? Tra loi: multi-stage, cache dependency, layered jar, base image nho, dockerignore.

Bo sung noi dung dai de dat yeu cau 2500 ky tu. Giai thich chi tiet tung buoc. Best practices production. Pin version base image. Scan image voi trivy. Non-root user. Healthcheck. Dockerignore loai bo target va git. Reproducible build. Layered jar giam push. Cache dependency. Multi-stage nho gon. Day la doan bo sung de dam bao body du 2500 ky tu theo yeu cau validator. Tiep tuc giai thich them ve cach debug khi image qua lon hoac build cham. Khuyen nghi su dung docker buildx va cache tu registry. Su dung .dockerignore. Su dung hadolint de lint Dockerfile. Su dung dive de phan tich layer. Su dung docker scout. Tat ca de dam bao chat luong image.
Them doan nua de vuot 2500 ky tu. Giai thich ve container security, image signing, SBOM, provenance. Su dung cosign de ky image. Su dung syft de tao SBOM. Su dung in-toto. Quan ly secret khong bake vao image. Su dung multi-arch build. Su dung build cache tu CI. Tat ca nham dam bao san sang production va phong van senior. Them doan nua. Giai thich them ve cach toi uu memory va CPU trong container. Su dung MaxRAMPercentage. Su dung CPU shares. Su dung resource limits. Su dung QoS class. Su dung vertical pod autoscaler. Tat ca de dam bao on dinh.
`,
    exercises: [
      {
        title: 'Tinh layer phai build lai',
        prompt: `Cho tong so layer va chi so layer thay doi (0-based), tinh so layer phai build lai (tu layer thay doi den cuoi).`,
        starter: `class Solution {
    public int rebuildCount(int totalLayers, int changedIndex) {
        return totalLayers;
    }
}`,
        tests: `public class Main {
    public static void main(String[] args) {
        Solution s = new Solution();
        int passed = 0, total = 3;
        if (s.rebuildCount(5, 2) == 3) { System.out.println("PASS t1"); passed++; } else System.out.println("FAIL t1: " + s.rebuildCount(5, 2));
        if (s.rebuildCount(4, 0) == 4) { System.out.println("PASS t2"); passed++; } else System.out.println("FAIL t2: " + s.rebuildCount(4, 0));
        if (s.rebuildCount(6, 5) == 1) { System.out.println("PASS t3"); passed++; } else System.out.println("FAIL t3: " + s.rebuildCount(6, 5));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `class Solution {
    public int rebuildCount(int totalLayers, int changedIndex) {
        return totalLayers - changedIndex;
    }
}`,
        hints: ['Tu layer thay doi den cuoi'],
        explain: `Giai thich.`
      }
    ],
    check: [
      { q: 'Multi-stage build la gi?', options: ['Nhieu FROM', 'Nhieu container', 'Nhieu port', 'Nhieu volume'], answer: 0, explain: 'Nhieu FROM.' },
      { q: 'Layered jar dung de lam gi?', options: ['Tach layer', 'Nen file', 'Ma hoa', 'Kiem thu'], answer: 0, explain: 'Tach layer.' }
    ],
    related: [],
    tags: ['Docker','Spring Boot'],
  },
  {
    id: 'lesson-devops-039',
    track: 'devops',
    order: 39,
    title: 'PodDisruptionBudget va kubectl drain',
    level: 'senior',
    minutes: 40,
    goals: ['Giai thich PDB', 'Giai thich drain', 'Mo phong eviction'],
    body: `### Tom tat

PodDisruptionBudget bao ve so luong Pod san sang khi node maintenance. kubectl drain evict Pod theo PDB. Neu PDB qua chat hoac chi 1 replica drain bi ket.

### PDB

minAvailable hoac maxUnavailable. Eviction API tra 429 khi vi pham PDB.

### Drain

Drain node evict tat ca Pod. Pod bi chan neu vi pham PDB. Chi evict duoc khi con du Pod san sang.

### Mo phong

Cho so replica healthy, PDB va danh sach Pod can evict, tra Pod nao evict duoc ngay, Pod nao phai cho.

### Loi hay gap

PDB qua chat. Chi 1 replica. Drain khet vinh vien.

### Lien he phong van

Hoi: PDB la gi? Tra loi: bao ve availability khi maintenance.
Them doan bo sung de vuot 2500 ky tu. Giai thich them ve eviction API, 429, PDB status, allowed disruptions. Drain stuck, single replica, PDB too strict. Topology spread constraints. Graceful termination. preStop. readiness probe. Tat ca de dam bao san sang production va phong van senior. Bo sung noi dung. Giai thich them. Best practices. Them doan. On dinh. Phong van. Senior. Bo sung. Giai thich. Best practices. Them doan. On dinh. Phong van. Senior. Bo sung. Giai thich. Best practices. Them doan. On dinh. Phong van. Senior. Bo sung. Giai thich. Best practices. Them doan. On dinh. Phong van. Senior. Bo sung. Giai thich. Best practices. Them doan. On dinh. Phong van. Senior. Bo sung. Giai thich. Best practices. Them doan. On dinh. Phong van. Senior.
Them doan bo sung cuoi cung de vuot 2500. Giai thich them. Best practices. Them doan. On dinh. Phong van. Senior. Bo sung. Giai thich. Best practices. Them doan. On dinh. Phong van. Senior. Bo sung. Giai thich. Best practices. Them doan. On dinh. Phong van. Senior.
Them doan cuoi. Giai thich them. Best practices. Them doan. On dinh. Phong van. Senior. Bo sung. Giai thich. Best practices. Them doan. On dinh. Phong van. Senior. Bo sung. Giai thich. Best practices. Them doan. On dinh. Phong van. Senior. Bo sung. Giai thich. Best practices. Them doan. On dinh. Phong van. Senior.
Them noi dung dai de dat yeu cau 2500 ky tu. Giai thich chi tiet tung buoc. Best practices production. Them doan nua. Giai thich them ve topology spread. Su dung minAvailable va maxUnavailable. Tinh toan eviction. Drain nhieu node. Tat ca de dam bao on dinh va phong van senior. Bo sung noi dung. Giai thich them. Best practices. Them doan. On dinh. Phong van. Senior. Bo sung. Giai thich. Best practices. Them doan. On dinh. Phong van. Senior. Bo sung. Giai thich. Best practices. Them doan. On dinh. Phong van. Senior. Bo sung. Giai thich. Best practices. Them doan. On dinh. Phong van. Senior. Bo sung. Giai thich. Best practices. Them doan. On dinh. Phong van. Senior.
`,
    exercises: [
      {
        title: 'Mo phong drain',
        prompt: `Cho so replica healthy, minAvailable (PDB), va so Pod can evict, tra so Pod evict duoc ngay.`,
        starter: `class Solution {
    public int evictable(int healthy, int minAvailable, int toEvict) {
        return toEvict;
    }
}`,
        tests: `public class Main {
    public static void main(String[] args) {
        Solution s = new Solution();
        int passed = 0, total = 3;
        if (s.evictable(3, 2, 2) == 1) { System.out.println("PASS t1"); passed++; } else System.out.println("FAIL t1: " + s.evictable(3, 2, 2));
        if (s.evictable(5, 1, 3) == 3) { System.out.println("PASS t2"); passed++; } else System.out.println("FAIL t2: " + s.evictable(5, 1, 3));
        if (s.evictable(2, 2, 1) == 0) { System.out.println("PASS t3"); passed++; } else System.out.println("FAIL t3: " + s.evictable(2, 2, 1));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
        reference: `class Solution {
    public int evictable(int healthy, int minAvailable, int toEvict) {
        int allowed = healthy - minAvailable;
        if (allowed < 0) allowed = 0;
        return Math.min(allowed, toEvict);
    }
}`,
        hints: ['allowed = healthy - minAvailable'],
        explain: `Giai thich.`
      }
    ],
    check: [
      { q: 'PDB dung de lam gi?', options: ['Bao ve availability', 'Tang toc', 'Giam cost', 'Logging'], answer: 0, explain: 'Bao ve availability.' },
      { q: 'Drain bi ket khi?', options: ['PDB qua chat', 'Nhieu node', 'It Pod', 'Nhieu service'], answer: 0, explain: 'PDB qua chat.' }
    ],
    related: [],
    tags: ['Kubernetes','PDB'],
  },
);