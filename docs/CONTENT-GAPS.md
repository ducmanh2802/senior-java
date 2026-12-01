# Content gaps: so với các chương trình học Java phổ biến

Ngày đối chiếu: 2026-12-01. Người làm: agent nghiên cứu (chưa commit).

## Cách đo

- Đếm bằng cách nạp toàn bộ `js/data/*.js` trong Node vm. Lúc đo, `sd-problems.js` lỗi cú pháp vì đang được sửa dở; tiêu đề đề bài được lấy bằng grep.
- Tổng hiện có: câu hỏi theo topic gồm core 94, collections 60, modern 84, concurrency 106, jvm 94, spring 113, jpa 107, db 75, sql 127, api 93, security 108, microservices 143, design 88, architecture 89, devops 235, testing 89. Bài học theo track gồm core 14, modern 17, concurrency 40, jvm 34, spring 20, jpa 28, db 29, security 22, microservices 38, design 19, devops 26, testing 22. Ngoài ra có labs 223, bugs 56, SDLC 12, algo 165.
- Cột "Q / A / L" đếm theo từ khoá. **Q** là số câu hỏi có từ khoá trong đề. **A** là số câu có nhắc từ khoá ở bất kỳ đâu, kể cả đáp án. **L** là số bài học có từ khoá trong tiêu đề.

## Nguồn đối chiếu

- Oracle 1Z0-830 (Java SE 21 Developer Professional). Trang Oracle bị timeout. Mảng "Modules, Packaging, and Localization" và virtual threads được xác nhận qua sách ôn thi Oracle Press của Pearson: https://www.pearson.com/en-us/subject-catalog/p/ocp-oracle-certified-professional-java-se-21-developer-exam-1z0-830-java-se-17-developer-exam-1z0-829-programmers-guide/P200000013826/9780135446034 và https://www.udemy.com/course/java-se-21-developer-professional-1z0-830-practice-test-2026
- roadmap.sh: https://roadmap.sh/java và https://roadmap.sh/spring-boot. Nội dung sơ đồ không đọc được qua fetch; trang chỉ nêu JVM, concurrency, memory management, Hibernate và testing.
- Spring Professional (Broadcom 2V0-72.22): https://docs.broadcom.com/doc/vmw-spring-professional-develop-exam-guide (Spring Core, Java config, properties/profiles, bean lifecycle…).
- JetBrains Academy / Hyperskill, track "Java Backend Developer (Spring Boot)": https://hyperskill.org/tracks/12. Các module gồm Core container, Caching, Spring Testing, Asynchronous processing, Web, Monitoring & deploying, Spring Data/JPA, Spring Security.
- Baeldung: https://www.baeldung.com/java-concurrency (Basics và Advanced: ExecutorService, Fork/Join, CompletableFuture, locks), https://www.baeldung.com/security-spring (Registration, Authentication, Authorization, OAuth2), https://www.baeldung.com/reactor-core (Flux/Mono, backpressure, hot stream, concurrency).
- ByteByteGo System Design Interview (29 chương): https://bytebytego.com/courses/system-design-interview/foreword
- Techmaster (VN): https://github.com/TechMaster/SBMicroservice. Đề cương gồm JPA mapping, repository, transaction và CQRS. Không tìm được giáo trình chính thức của CodeGym, F8 hay Viblo qua tìm kiếm.

## Bảng đối chiếu

| Mảng trong chương trình (nguồn) | Đang có (Q / A / L) | Kết luận |
|---|---|---|
| Records, sealed, pattern matching (1Z0-830) | records 33/377/4; sealed 21/52/6; pattern 20/39/4 | đủ |
| Virtual threads, structured concurrency, ScopedValue (1Z0-830) | 33/121/5; 11/27/9; 5/23/0 | đủ |
| **Java 25 LTS** (Gatherers, JEP 491 bỏ pinning do synchronized, compact headers) | gần 0 | **thiếu** → T3062 |
| Java Memory Model, happens-before (roadmap.sh, Baeldung) | 5/18/3 | đủ ở mức cơ bản |
| VarHandle, safe publication, word tearing | VarHandle 1/5/0 | **mỏng** → T3063 |
| CompletableFuture, ForkJoin, locks (Baeldung concurrency) | CF 27/103/5; FJ 5/52/1 | đủ |
| **Modules/JPMS, jlink, jdeps** (1Z0-830) | JPMS 0/5/0; jlink 3/6/0 | **thiếu** → T3060 |
| **Localization**: Locale, ResourceBundle, NumberFormat (1Z0-830) | i18n 1/39/0, chỉ ở góc Vue/API | **thiếu** → T3061, T3078 |
| Generics, reflection, annotation, I/O, NIO, java.time | 10/38/2; 6/61/1; NIO 4/105/0; time 5/91/1 | đủ |
| JVM GC (G1/ZGC), JFR, jcmd, async-profiler, JMH | ZGC 18; G1 21; JFR 26; JMH 7/46 | đủ |
| **Startup**: CDS/AOT cache (Leyden), Spring AOT, GraalVM native | Graal 6/17/0; CDS 6/18/0; AOT 3/16/0 | **mỏng**, không có cơ chế cụ thể → T3064 |
| Spring Core: IoC, bean lifecycle, AOP, auto-config, profiles (Spring Pro) | spring 113 câu, 20 bài học | đủ |
| **Reactive**: WebFlux, Reactor, R2DBC (Baeldung, roadmap.sh) | WebFlux 7/44/0; Reactor 3/38/0; R2DBC 0/13/0 | **mỏng**, 0 bài học → T3065, T3074 |
| **Spring Testing**: context cache, @MockitoBean, @ServiceConnection (Hyperskill) | Testcontainers 17/91/4; slice 10/26/0 | **mỏng** ở cơ chế Boot 3.1–3.4 → T3066 |
| Caching (Hyperskill Caching): @Cacheable, Caffeine, Redis | @Cacheable 4/24/1; Redis 54/329 | đủ |
| Observability: Actuator, Micrometer, OpenTelemetry (Hyperskill Monitoring) | 12/121; 22/113; 16/48 | đủ ở câu hỏi; bài học về Prometheus và trace có sẵn |
| **Spring Batch** | 2/14/0 | **mỏng** → T3067 |
| **Spring Modulith** (modular monolith) | 1/7/0 | **mỏng** → T3067, T3074 |
| Spring Security 6: SecurityFilterChain, resource server | 5/26; 6/24 | đủ |
| **Method security, Authorization Server, BFF** (Baeldung Authorization/OAuth2) | 3/17; 2/12 | **mỏng** → T3068 |
| JPA/Hibernate, transaction, N+1, Hikari, Flyway | jpa 107, Hikari 23/152, Flyway 17 | đủ |
| Kafka core: partition, consumer group, EOS, outbox, CDC | Kafka ~100, outbox 15/150, Debezium 13/74 | đủ |
| **Kafka Streams / stream processing** | 2/16/0 | **thiếu** → T3069, T3075 |
| **Spring Cloud**: Gateway, Config, discovery, OpenFeign (roadmap.sh) | Gateway 1/11; Config Server 0/11 | **mỏng** → T3070 |
| gRPC, GraphQL, REST, ProblemDetail | 12/42; 7/12; 11/33 | đủ |
| Resilience (circuit breaker, bulkhead, retry, idempotency) | rất nhiều, có lặp ở bài học | thừa; **không** thêm |
| SD ByteByteGo: rate limiter, URL shortener, feed, chat, notification, autocomplete, Drive, ad click, hotel, payment, wallet, leaderboard, stock exchange, ID generator, consistent hashing | đã có trong sd-problems.js, design-015, architecture-034 | đủ |
| **SD**: web crawler, KV store kiểu Dynamo, S3-like storage, metrics/TSDB, distributed MQ | crawler 0, KV 0, object storage 0, TSDB 0 | **thiếu** → T3071, T3076 |
| **DDD strategic** (context map, ACL), aggregate với JPA | DDD 3/26/0; hexagonal 2/3 | **mỏng** → T3072 |
| **Build tools Maven/Gradle** (roadmap.sh Java, Hyperskill) | Maven 6/69/0; Gradle 5/58/0; BOM 1/21 | **mỏng**, chỉ có nhập môn → T3073, T3077 |
| Docker, K8s, CI/CD, AWS | devops 235, aws 116 + bộ AWS SAP/DOP | đủ |
| Testing: test double, PBT, mutation, contract | testing 89 câu, 22 bài học | đủ |

## Ghi chú cho integrator

- **Spring Boot 4 / Spring Framework 7** (GA tháng 11/2025) chưa có nội dung. AGENTS.md đang chốt chuẩn "Spring Boot 3.x", nên tài liệu này chưa tạo task cho mảng này. Nếu muốn phủ, cần đổi chuẩn trong AGENTS.md trước, rồi mới thêm câu hỏi về điểm khác biệt (null-safety JSpecify, API versioning, Jackson 3…).
- Bài học bị **lặp nhiều**: microservices có khoảng 10 bài circuit breaker và khoảng 12 bài idempotency key; concurrency có khoảng 10 bài Semaphore và khoảng 8 bài structured concurrency. mk-backlog nên ngừng sinh thêm cho các chủ đề này.
- Một số bài học còn tiêu đề không dấu (`lesson-jvm-015/016/030`, `lesson-concurrency-014/015`).

## Task đã tạo (tasks/backlog)

T3060–T3073 là task câu hỏi; T3074–T3078 là task bài học. Task nào sửa chung một file đều được nối bằng `After:`.
