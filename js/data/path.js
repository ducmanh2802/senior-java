/*
 * Learning path Java junior → Senior: ordered stages, each unlocks after the previous one (see tasks/T137).
 * Stage = { id: 'path-NN', order, phase: 'Nền tảng'|'Vững vàng'|'Senior', title, weeks: '1–2', goal: `markup`,
 *           lessons: [lesson ids], questions: [bank question ids, 4–8 "câu chốt chặng"], quizTopics: [topic ids],
 *           requires: [stage ids],
 *           videos: [{ url: 'https://www.youtube.com/watch?v=<11-char id>' (optional '&t=Ns'), title, channel, note }],
 *           reads: [{ title, url, source }] }
 * videos: 2–4 per stage; the id MUST be in scripts/videos-verified.js (checked via YouTube oEmbed), title/channel
 *   copied from oEmbed, note = Vietnamese, ≤ 160 chars, what to watch for / which minutes. Shown as inline
 *   youtube-nocookie embeds (iframe created only on click).
 * reads: 2–4 per stage; https links to reputable articles/docs (link only, never copy content or images).
 * Check both with: node scripts/check-path-media.js
 * A stage is done when every lesson is 'known' and >= 70% of its questions are 'known'.
 */
window.PATH = [
  {
    id: 'path-01', order: 1, phase: 'Nền tảng', title: 'Java core chắc tay', weeks: '1–2',
    goal: 'Hiểu exception, generics, String và immutability đủ để giải thích bằng lời, không chỉ dùng được.',
    lessons: ['lesson-core-001', 'lesson-core-002', 'lesson-core-003', 'lesson-core-004', 'lesson-core-005', 'lesson-core-006', 'lesson-core-007', 'lesson-core-008', 'lesson-core-009'],
    questions: ['core-001', 'core-002', 'core-003', 'core-004', 'core-005', 'core-006', 'core-007', 'core-008'],
    quizTopics: ['core'], requires: [],
    videos: [
      { url: 'https://www.youtube.com/watch?v=Bj9Mx_Lx3q4', title: 'Java Strings are Immutable - Here\'s What That Actually Means', channel: 'Coding with John', note: 'Vì sao String bất biến, String pool hoạt động ra sao và tại sao điều đó an toàn cho HashMap key và đa luồng.' },
      { url: 'https://www.youtube.com/watch?v=K1iu1kXkVoA', title: 'Generics In Java - Full Simple Tutorial', channel: 'Coding with John', note: 'Generics từ con số 0: type parameter, bounded type, wildcard. Xem kỹ phần wildcard để trả lời câu PECS.' },
      { url: 'https://www.youtube.com/watch?v=bCPClyGsVhc', title: 'Checked vs. Unchecked Exceptions in Java Tutorial - What\'s The Difference?', channel: 'Coding with John', note: 'Checked và unchecked exception khác nhau thế nào, khi nào nên ném loại nào — câu hỏi phỏng vấn kinh điển.' },
    ],
    reads: [
      { title: 'Lesson: Exceptions (The Java Tutorials)', url: 'https://docs.oracle.com/javase/tutorial/essential/exceptions/', source: 'Oracle' },
      { title: 'Lesson: Generics (The Java Tutorials)', url: 'https://docs.oracle.com/javase/tutorial/java/generics/index.html', source: 'Oracle' },
      { title: 'Java Generics Interview Questions', url: 'https://www.baeldung.com/java-generics-interview-questions', source: 'Baeldung' },
    ],
  },
  {
    id: 'path-02', order: 2, phase: 'Nền tảng', title: 'Collections từ bên trong', weeks: '3–4',
    goal: 'Biết HashMap, ArrayList, TreeMap, PriorityQueue chạy thế nào bên trong và chọn đúng cấu trúc.',
    lessons: ['lesson-collections-001', 'lesson-collections-002', 'lesson-collections-003', 'lesson-collections-004', 'lesson-collections-005', 'lesson-collections-006', 'lesson-collections-007'],
    questions: ['collections-001', 'collections-002', 'collections-003', 'collections-004', 'collections-005', 'collections-006', 'collections-007', 'collections-008'],
    quizTopics: ['collections'], requires: ['path-01'],
    videos: [
      { url: 'https://www.youtube.com/watch?v=H62Jfv1DJlU', title: 'Map and HashMap in Java - Full Tutorial', channel: 'Coding with John', note: 'Map và HashMap qua ví dụ code: put, get, duyệt entry. Phù hợp để ôn nhanh API trước khi đi vào bên trong.' },
      { url: 'https://www.youtube.com/watch?v=c3RVW3KGIIE', title: 'How HashMap works in Java? With Animation!! whats new in java8 tutorial', channel: 'Ranjith ramachandran', note: 'Hoạt hình HashMap bên trong: hash, bucket, va chạm, treeify từ Java 8. Dừng lại ở phần resize để tự vẽ lại.' },
      { url: 'https://www.youtube.com/watch?v=5dscMs2hnDI', title: 'LinkedList vs ArrayList in Java Tutorial - Which Should You Use?', channel: 'Coding with John', note: 'LinkedList vs ArrayList: chi phí truy cập, chèn, xoá và vì sao thực tế ArrayList gần như luôn thắng.' },
    ],
    reads: [
      { title: 'A Guide to Java HashMap', url: 'https://www.baeldung.com/java-hashmap', source: 'Baeldung' },
      { title: 'Trail: Collections (The Java Tutorials)', url: 'https://docs.oracle.com/javase/tutorial/collections/index.html', source: 'Oracle' },
      { title: 'Java Collections Interview Questions', url: 'https://www.baeldung.com/java-collections-interview-questions', source: 'Baeldung' },
    ],
  },
  {
    id: 'path-03', order: 3, phase: 'Nền tảng', title: 'SQL từ nền tảng đến nâng cao', weeks: '5–6',
    goal: 'Viết query đúng, đọc execution plan, hiểu index và tránh N+1 ngay từ tầng SQL.',
    lessons: ['lesson-sql-001', 'lesson-sql-002', 'lesson-sql-003', 'lesson-sql-004', 'lesson-sql-005', 'lesson-sql-006', 'lesson-sql-007'],
    questions: ['sql-001', 'sql-002', 'sql-003', 'sql-004', 'sql-005', 'sql-006', 'sql-007', 'sql-008'],
    quizTopics: ['sql'], requires: ['path-02'],
    videos: [
      { url: 'https://www.youtube.com/watch?v=BHwzDmr6d7s', title: 'Secret To Optimizing SQL Queries - Understand The SQL Execution Order', channel: 'ByteByteGo', note: 'Thứ tự thực thi thật của một câu SQL (FROM → WHERE → GROUP BY → SELECT → ORDER BY) và hệ quả khi tối ưu.' },
      { url: 'https://www.youtube.com/watch?v=Jemuod4wKWo', title: 'what is a database index?', channel: 'Hussein Nasser', note: 'Index là gì, vì sao nhanh và cái giá phải trả khi ghi. Video ngắn, dễ hiểu để bắt đầu.' },
      { url: 'https://www.youtube.com/watch?v=P7EUFtjeAmI', title: 'Postgres Explain Explained - How Databases Prepare Optimal Query Plans to Execute SQL', channel: 'Hussein Nasser', note: 'Đọc EXPLAIN của PostgreSQL: cost, rows, Seq Scan vs Index Scan. Tự chạy EXPLAIN song song khi xem.' },
      { url: 'https://www.youtube.com/watch?v=BIlFTFrEFOI', title: 'SQL indexing best practices | How to make your database FASTER!', channel: 'CockroachDB', note: 'Các nguyên tắc tạo index tốt: composite index, thứ tự cột, covering index.' },
    ],
    reads: [
      { title: 'Use The Index, Luke: SQL Indexing and Tuning', url: 'https://use-the-index-luke.com/', source: 'Markus Winand' },
      { title: 'PostgreSQL: Using EXPLAIN', url: 'https://www.postgresql.org/docs/current/using-explain.html', source: 'PostgreSQL Docs' },
      { title: 'PostgreSQL: Indexes', url: 'https://www.postgresql.org/docs/current/indexes.html', source: 'PostgreSQL Docs' },
    ],
  },
  {
    id: 'path-04', order: 4, phase: 'Nền tảng', title: 'JVM & GC hiểu từ bên trong', weeks: '7–8',
    goal: 'Giải thích GC, heap, stack, classloader và tuning như một Senior khi production chậm.',
    lessons: ['lesson-jvm-001', 'lesson-jvm-002', 'lesson-jvm-003', 'lesson-jvm-004', 'lesson-jvm-005', 'lesson-jvm-006', 'lesson-jvm-007', 'lesson-jvm-008'],
    questions: ['jvm-001', 'jvm-002', 'jvm-003', 'jvm-004', 'jvm-005', 'jvm-006'],
    quizTopics: ['jvm'], requires: ['path-03'],
    videos: [
      { url: 'https://www.youtube.com/watch?v=bF28LFPjFsI', title: 'How the JVM Actually Works', channel: 'ByteByteGo', note: 'Tổng quan JVM: classloader, bytecode, interpreter và JIT, vùng nhớ. Nền tảng để hiểu các video GC sau.' },
      { url: 'https://www.youtube.com/watch?v=Mlbyft_MFYM', title: 'Java\'s Garbage Collection Explained - How It Saves your Lazy Programmer Butt', channel: 'Coding with John', note: 'GC giải thích đơn giản: reachability, generations, stop-the-world. Phù hợp để trả lời miệng trong 1 phút.' },
      { url: 'https://www.youtube.com/watch?v=OnodHoNYE1Y', title: 'Z Garbage Collector: The Next Generation', channel: 'Java', note: 'Generational ZGC (JDK 21) từ nhóm phát triển Java: vì sao pause dưới 1ms và khi nào nên bật.' },
      { url: 'https://www.youtube.com/watch?v=Gee7QfoY8ys', title: 'G1 Garbage Collector Details and Tuning by Simone Bordet', channel: 'Voxxed Days', note: 'G1 chi tiết và cách tuning bằng log thật. Talk dài: tập trung phần region, mixed GC và các flag hay dùng.' },
    ],
    reads: [
      { title: 'HotSpot Virtual Machine Garbage Collection Tuning Guide (Java 21)', url: 'https://docs.oracle.com/en/java/javase/21/gctuning/introduction-garbage-collection-tuning.html', source: 'Oracle' },
      { title: 'JEP 439: Generational ZGC', url: 'https://openjdk.org/jeps/439', source: 'OpenJDK' },
      { title: 'Java Garbage Collection Basics', url: 'https://www.oracle.com/webfolder/technetwork/tutorials/obe/java/gc01/index.html', source: 'Oracle' },
    ],
  },
  {
    id: 'path-05', order: 5, phase: 'Nền tảng', title: 'REST API & HTTP thực chiến', weeks: '9–10',
    goal: 'Thiết kế endpoint đúng quy ước HTTP, xử lý lỗi và bảo mật cơ bản từ tầng API.',
    lessons: ['lesson-api-001', 'lesson-api-002', 'lesson-api-003', 'lesson-api-004', 'lesson-api-005', 'lesson-api-006', 'lesson-api-007', 'lesson-api-008', 'lesson-api-009'],
    questions: ['api-001', 'api-002', 'api-003', 'api-004', 'api-005', 'api-006', 'api-007', 'api-008'],
    quizTopics: ['api'], requires: ['path-04'],
    videos: [
      { url: 'https://www.youtube.com/watch?v=-mN3VyJuCjM', title: 'What Is REST API? Examples And How To Use It: Crash Course System Design #3', channel: 'ByteByteGo', note: 'REST API trong 5 phút: resource, HTTP method, statelessness. Ôn lại khái niệm trước khi thiết kế endpoint.' },
      { url: 'https://www.youtube.com/watch?v=_gQaygjm_hg', title: 'Good APIs Vs Bad APIs: 7 Tips for API Design', channel: 'ByteByteGo', note: '7 mẹo thiết kế API tốt: đặt tên resource, phân trang, versioning, idempotency.' },
      { url: 'https://www.youtube.com/watch?v=qmpUfWN7hh4', title: 'HTTP Status Codes Explained In 5 Minutes', channel: 'ByteByteGo', note: 'Các nhóm HTTP status code và khi nào dùng 400, 401, 403, 404, 409, 422, 503.' },
      { url: 'https://www.youtube.com/watch?v=XAccGbtl3Z8', title: 'Idempotency - What it is and How to Implement it', channel: 'Alex Hyett', note: 'Idempotency key là gì và cách cài đặt để client retry an toàn mà không tạo đơn/thanh toán trùng.' },
    ],
    reads: [
      { title: 'Richardson Maturity Model', url: 'https://martinfowler.com/articles/richardsonMaturityModel.html', source: 'Martin Fowler' },
      { title: 'RFC 9110: HTTP Semantics', url: 'https://www.rfc-editor.org/rfc/rfc9110.html', source: 'IETF' },
      { title: 'Designing robust and predictable APIs with idempotency', url: 'https://stripe.com/blog/idempotency', source: 'Stripe Engineering' },
    ],
  },
  {
    id: 'path-06', order: 6, phase: 'Vững vàng', title: 'Concurrency & Modern Java', weeks: '11–13',
    goal: 'Dùng ExecutorService, CompletableFuture, Virtual Threads và Stream đúng ngữ cảnh, tránh deadlock.',
    lessons: ['lesson-concurrency-001', 'lesson-concurrency-002', 'lesson-concurrency-003', 'lesson-concurrency-004', 'lesson-concurrency-005', 'lesson-concurrency-006', 'lesson-concurrency-007', 'lesson-concurrency-008', 'lesson-concurrency-009', 'lesson-concurrency-010', 'lesson-concurrency-011',
              'lesson-modern-001', 'lesson-modern-002', 'lesson-modern-003', 'lesson-modern-004', 'lesson-modern-005', 'lesson-modern-006', 'lesson-modern-007'],
    questions: ['concurrency-001', 'concurrency-002', 'concurrency-003', 'concurrency-004', 'concurrency-005', 'modern-001', 'modern-002', 'modern-003'],
    quizTopics: ['concurrency', 'modern'], requires: ['path-05'],
    videos: [
      { url: 'https://www.youtube.com/watch?v=r_MbozD32eo', title: 'Multithreading in Java Explained in 10 Minutes', channel: 'Coding with John', note: 'Đa luồng Java trong 10 phút: Thread, Runnable, join. Xem lại nếu chưa vững trước khi vào ExecutorService.' },
      { url: 'https://www.youtube.com/watch?v=ImtZgX1nmr8', title: 'Introduction to CompletableFuture in Java 8', channel: 'Defog Tech', note: 'CompletableFuture: thenApply, thenCompose, thenCombine, xử lý lỗi và thread pool nào đang chạy callback.' },
      { url: 'https://www.youtube.com/watch?v=5E0LU85EnTI', title: 'Java 21 new feature: Virtual Threads #RoadTo21', channel: 'Java', note: 'Virtual Threads (JDK 21) từ kênh Java chính thức: vì sao rẻ, cách chạy trên carrier thread, pinning.' },
      { url: 'https://www.youtube.com/watch?v=B4IVu-2hCos', title: 'How detect and resolve DeadLocks in Java', channel: 'Defog Tech', note: 'Phát hiện và xử lý deadlock: đọc thread dump, thứ tự lấy lock, tryLock có timeout.' },
    ],
    reads: [
      { title: 'JEP 444: Virtual Threads', url: 'https://openjdk.org/jeps/444', source: 'OpenJDK' },
      { title: 'Guide To CompletableFuture', url: 'https://www.baeldung.com/java-completablefuture', source: 'Baeldung' },
      { title: 'Lesson: Concurrency (The Java Tutorials)', url: 'https://docs.oracle.com/javase/tutorial/essential/concurrency/index.html', source: 'Oracle' },
    ],
  },
  {
    id: 'path-07', order: 7, phase: 'Vững vàng', title: 'Spring Boot & JPA thực chiến', weeks: '14–16',
    goal: 'Viết service đúng tầng, dùng JPA hiệu quả, tránh lazy load và hiểu cơ chế proxy.',
    lessons: ['lesson-spring-001', 'lesson-spring-002', 'lesson-spring-003', 'lesson-spring-004', 'lesson-spring-005',
              'lesson-spring-006', 'lesson-spring-007', 'lesson-spring-008', 'lesson-spring-009', 'lesson-spring-010', 'lesson-spring-011', 'lesson-spring-012', 'lesson-spring-013',
              'lesson-jpa-001', 'lesson-jpa-002', 'lesson-jpa-003', 'lesson-jpa-004', 'lesson-jpa-005', 'lesson-jpa-006', 'lesson-jpa-007', 'lesson-jpa-008', 'lesson-jpa-009'],
    questions: ['spring-001', 'spring-002', 'spring-003', 'spring-004', 'spring-005', 'jpa-001', 'jpa-002', 'jpa-003'],
    quizTopics: ['spring', 'jpa'], requires: ['path-06'],
    videos: [
      { url: 'https://www.youtube.com/watch?v=Cw0J6jYJtzw', title: 'Spring Boot Tutorial for Beginners | Full Course 2025', channel: 'Amigoscode', note: 'Khoá Spring Boot cho người mới: dựng REST API với Spring Data JPA. Dùng để ôn luồng end-to-end, có thể xem 1.5x.' },
      { url: 'https://www.youtube.com/watch?v=GB8k2-Egfv0', title: 'Spring Tutorial 01 - Understanding Dependency Injection', channel: 'Java Brains', note: 'Dependency Injection là gì và vì sao Spring dựa vào nó. Video cũ nhưng giải thích khái niệm rất rõ.' },
      { url: 'https://www.youtube.com/watch?v=SUQxXg229Xg', title: 'Spring & Spring Data JPA: Managing Transactions', channel: 'Thorben Janssen', note: 'Quản lý transaction với Spring và Spring Data JPA: @Transactional, propagation, readOnly.' },
      { url: 'https://www.youtube.com/watch?v=0co-8cJgF8c', title: 'The best way to fetch associations with JPA and Hibernate', channel: 'Vlad Mihalcea', note: 'Vlad Mihalcea: cách fetch association đúng trong JPA/Hibernate, tránh N+1 và LazyInitializationException.' },
    ],
    reads: [
      { title: 'Spring Framework: Transaction Management', url: 'https://docs.spring.io/spring-framework/reference/data-access/transaction.html', source: 'Spring Docs' },
      { title: 'N+1 Problem in Hibernate and Spring Data JPA', url: 'https://www.baeldung.com/spring-hibernate-n1-problem', source: 'Baeldung' },
      { title: 'Hibernate could not initialize proxy – no Session', url: 'https://www.baeldung.com/hibernate-initialize-proxy-exception', source: 'Baeldung' },
      { title: 'Transaction Propagation and Isolation in Spring @Transactional', url: 'https://www.baeldung.com/spring-transactional-propagation-isolation', source: 'Baeldung' },
    ],
  },
  {
    id: 'path-08', order: 8, phase: 'Vững vàng', title: 'DB nâng cao, Testing & Security', weeks: '17–19',
    goal: 'Tối ưu query, viết unit/integration test đáng tin và hiểu bảo mật ứng dụng từ cơ bản đến OWASP.',
    lessons: ['lesson-db-001', 'lesson-db-002', 'lesson-db-003', 'lesson-db-004', 'lesson-db-005', 'lesson-db-006', 'lesson-db-007', 'lesson-db-008', 'lesson-db-009', 'lesson-db-010', 'lesson-db-011',
              'lesson-testing-001', 'lesson-testing-002', 'lesson-testing-003', 'lesson-testing-004', 'lesson-testing-006', 'lesson-testing-007',
              'lesson-security-001', 'lesson-security-002', 'lesson-security-003', 'lesson-security-004', 'lesson-security-005', 'lesson-security-006', 'lesson-security-007', 'lesson-security-008', 'lesson-security-009', 'lesson-security-010', 'lesson-security-011'],
    questions: ['db-001', 'db-002', 'db-003', 'db-004', 'testing-001', 'testing-002', 'security-001', 'security-002'],
    quizTopics: ['db', 'testing', 'security'], requires: ['path-07'],
    videos: [
      { url: 'https://www.youtube.com/watch?v=pomxJOFVcQs', title: 'Relational Database ACID Transactions (Explained by Example)', channel: 'Hussein Nasser', note: 'ACID qua ví dụ cụ thể, đặc biệt phần Isolation: dirty read, non-repeatable read, phantom read.' },
      { url: 'https://www.youtube.com/watch?v=v3eQCIWLYOw', title: 'Testcontainers – From Zero to Hero. By @MarcoCodes', channel: 'IntelliJ IDEA, a JetBrains IDE', note: 'Testcontainers từ zero đến hero (Marco Codes): integration test với DB thật trong Docker.' },
      { url: 'https://www.youtube.com/watch?v=ZV5yTm4pT8g', title: 'OAuth 2 Explained In Simple Terms', channel: 'ByteByteGo', note: 'OAuth 2 giải thích đơn giản: authorization code flow, access token, vai trò của từng bên.' },
      { url: 'https://www.youtube.com/watch?v=Jzr0Jdnq_EI', title: 'OWASP Top 10 2025: Your complete guide to securing your applications', channel: 'Aikido Security', note: 'OWASP Top 10 bản 2025: từng nhóm lỗ hổng và cách phòng tránh trong ứng dụng web.' },
    ],
    reads: [
      { title: 'PostgreSQL: Transaction Isolation', url: 'https://www.postgresql.org/docs/current/transaction-iso.html', source: 'PostgreSQL Docs' },
      { title: 'The Practical Test Pyramid', url: 'https://martinfowler.com/articles/practical-test-pyramid.html', source: 'Martin Fowler' },
      { title: 'OWASP Top Ten', url: 'https://owasp.org/www-project-top-ten/', source: 'OWASP' },
      { title: 'Optimistic Locking in JPA', url: 'https://www.baeldung.com/jpa-optimistic-locking', source: 'Baeldung' },
    ],
  },
  {
    id: 'path-09', order: 9, phase: 'Vững vàng', title: 'DevOps, Docker & CI/CD', weeks: '20–21',
    goal: 'Triển khai container, cấu hình pipeline và hiểu môi trường production từ góc nhìn Senior.',
    lessons: ['lesson-devops-001', 'lesson-devops-002', 'lesson-devops-003', 'lesson-devops-004', 'lesson-devops-005', 'lesson-devops-006', 'lesson-devops-007', 'lesson-devops-008', 'lesson-devops-009', 'lesson-devops-010', 'lesson-devops-011', 'lesson-devops-012', 'lesson-devops-013',
      'lesson-aws-001', 'lesson-aws-002', 'lesson-aws-003', 'lesson-aws-004', 'lesson-aws-005', 'lesson-aws-006'],
    questions: ['devops-001', 'devops-002', 'devops-003', 'devops-004', 'devops-005', 'devops-006'],
    quizTopics: ['devops'], requires: ['path-08'],
    videos: [
      { url: 'https://www.youtube.com/watch?v=QEzbZKtLi-g', title: 'System Design: Why Is Docker Important?', channel: 'ByteByteGo', note: 'Vì sao Docker quan trọng trong thiết kế hệ thống: image, container, môi trường nhất quán.' },
      { url: 'https://www.youtube.com/watch?v=Gjnup-PuquQ', title: 'Docker in 100 Seconds', channel: 'Fireship', note: 'Docker trong 100 giây: Dockerfile, image, container. Ôn nhanh thuật ngữ.' },
      { url: 'https://www.youtube.com/watch?v=42UP1fxi2SY', title: 'CI/CD In 5 Minutes | Is It Worth The Hassle: Crash Course System Design #2', channel: 'ByteByteGo', note: 'CI/CD trong 5 phút: build, test, deploy tự động và lợi ích thật của pipeline.' },
      { url: 'https://www.youtube.com/watch?v=AWVTKBUnoIg', title: 'Top 5 Most-Used Deployment Strategies', channel: 'ByteByteGo', note: '5 chiến lược deploy phổ biến: rolling, blue-green, canary, A/B, shadow — và trade-off của từng loại.' },
    ],
    reads: [
      { title: 'Continuous Integration', url: 'https://martinfowler.com/articles/continuousIntegration.html', source: 'Martin Fowler' },
      { title: 'Spring Boot: Container Images', url: 'https://docs.spring.io/spring-boot/reference/packaging/container-images/index.html', source: 'Spring Docs' },
      { title: 'Docker: Multi-stage builds', url: 'https://docs.docker.com/build/building/multi-stage/', source: 'Docker Docs' },
    ],
  },
  {
    id: 'path-10', order: 10, phase: 'Senior', title: 'System Design & Architecture', weeks: '22–24',
    goal: 'Phân tích yêu cầu, chọn kiến trúc phù hợp và trình bày trade-off rõ ràng như một Architect.',
    lessons: ['lesson-design-001', 'lesson-design-002', 'lesson-design-003', 'lesson-design-004', 'lesson-design-005'],
    questions: ['design-001', 'design-002', 'design-003', 'design-004', 'design-005', 'architecture-001', 'architecture-002', 'architecture-003'],
    quizTopics: ['design', 'architecture'], requires: ['path-09'],
    videos: [
      { url: 'https://www.youtube.com/watch?v=i7twT3x5yv8', title: 'System Design Interview: A Step-By-Step Guide', channel: 'ByteByteGo', note: 'Khung 4 bước trả lời phỏng vấn system design: làm rõ yêu cầu, thiết kế tổng quan, đi sâu, tổng kết.' },
      { url: 'https://www.youtube.com/watch?v=BTjxUS_PylA', title: '8 Most Important System Design Concepts You Should Know', channel: 'ByteByteGo', note: '8 khái niệm system design cốt lõi: cache, load balancer, sharding, replication, queue…' },
      { url: 'https://www.youtube.com/watch?v=1nENigGr-a0', title: 'System Design Was HARD - Until You Knew the Trade-Offs', channel: 'ByteByteGo', note: 'Các trade-off phải nói được khi thiết kế: consistency vs availability, latency vs throughput…' },
      { url: 'https://www.youtube.com/watch?v=F2FmTdLtb_4', title: 'System Design Concepts Course and Interview Prep', channel: 'freeCodeCamp.org', note: 'Khoá system design gần 1 giờ của freeCodeCamp: xem theo chương, ưu tiên phần networking, caching, DB.' },
    ],
    reads: [
      { title: 'A Crash Course in Caching', url: 'https://blog.bytebytego.com/p/a-crash-course-in-caching-part-1', source: 'ByteByteGo' },
      { title: 'The System Design Primer', url: 'https://github.com/donnemartin/system-design-primer', source: 'GitHub' },
      { title: 'Patterns of Distributed Systems', url: 'https://martinfowler.com/articles/patterns-of-distributed-systems/', source: 'Martin Fowler' },
    ],
  },
  {
    id: 'path-11', order: 11, phase: 'Senior', title: 'Microservices & Chuẩn bị phỏng vấn Senior', weeks: '25–26',
    goal: 'Hiểu microservices thực tế, chuẩn bị cho phỏng vấn Senior và tự đánh giá tiến độ tổng thể.',
    lessons: ['lesson-microservices-001', 'lesson-microservices-002', 'lesson-microservices-003', 'lesson-microservices-004', 'lesson-microservices-005',
              'lesson-microservices-006', 'lesson-microservices-007', 'lesson-microservices-008', 'lesson-microservices-009', 'lesson-microservices-010', 'lesson-microservices-011'],
    questions: ['microservices-001', 'microservices-002', 'microservices-003', 'microservices-004', 'microservices-005', 'design-006', 'design-007', 'microservices-006'],
    quizTopics: ['microservices', 'design'], requires: ['path-10'],
    videos: [
      { url: 'https://www.youtube.com/watch?v=lTAcCNbJ7KE', title: 'What Are Microservices Really All About? (And When Not To Use It)', channel: 'ByteByteGo', note: 'Microservices thật sự là gì và khi nào KHÔNG nên dùng — điểm Senior hay bị hỏi.' },
      { url: 'https://www.youtube.com/watch?v=nH4qjmP2KEE', title: 'Top 7 Most-Used Distributed System Patterns', channel: 'ByteByteGo', note: '7 pattern hệ phân tán hay dùng: circuit breaker, CQRS, event sourcing, saga, sidecar…' },
      { url: 'https://www.youtube.com/watch?v=DOFflggE_0Q', title: 'Distributed Transactions Explained: 2 Phase Commit vs Saga Pattern', channel: 'Hello Interview', note: 'Giao dịch phân tán: 2PC vs Saga, khi nào chọn cái nào, compensation hoạt động ra sao.' },
      { url: 'https://www.youtube.com/watch?v=mJ8JSach2P4', title: '11 Understanding the circuit breaker pattern - Spring Boot Microservices Level 2', channel: 'Java Brains', note: 'Circuit breaker trong Spring Boot microservices (Java Brains): trạng thái closed, open, half-open.' },
    ],
    reads: [
      { title: 'Microservices', url: 'https://martinfowler.com/articles/microservices.html', source: 'Martin Fowler' },
      { title: 'Pattern: Saga', url: 'https://microservices.io/patterns/data/saga.html', source: 'microservices.io' },
      { title: 'Pattern: Transactional outbox', url: 'https://microservices.io/patterns/data/transactional-outbox.html', source: 'microservices.io' },
    ],
  },
  {
    id: 'path-12', order: 12, phase: 'Senior', title: 'Low-Level Design: OOP & design pattern', weeks: '27–28',
    goal: 'Tự thiết kế class cho bài LLD (Parking Lot, Elevator, Undo/Redo…) và giải thích vì sao chọn Strategy, State, Observer hay Command.',
    lessons: ['lesson-architecture-001', 'lesson-architecture-002', 'lesson-architecture-003', 'lesson-architecture-004',
              'lesson-architecture-005', 'lesson-architecture-006', 'lesson-architecture-007', 'lesson-architecture-008', 'lesson-architecture-009', 'lesson-architecture-010'],
    questions: ['architecture-009', 'architecture-010', 'architecture-013', 'architecture-015', 'architecture-016', 'architecture-020'],
    quizTopics: ['architecture'], requires: ['path-11'],
    videos: [
      { url: 'https://www.youtube.com/watch?v=HoA6aZPR5K0', title: 'SOLID Design Principles with Java Examples | Clean Code and Best Practices | Geekific', channel: 'Geekific', note: 'SOLID với ví dụ Java: từng nguyên tắc kèm code vi phạm và code đã sửa.' },
      { url: 'https://www.youtube.com/watch?v=Nrwj3gZiuJU', title: 'The Strategy Pattern Explained and Implemented in Java | Behavioral Design Patterns | Geekific', channel: 'Geekific', note: 'Strategy pattern cài bằng Java: thay if-else theo loại bằng interface. Hay gặp trong bài LLD.' },
      { url: 'https://www.youtube.com/watch?v=-oLDJ2dbadA', title: 'The Observer Pattern Explained and Implemented in Java | Behavioral Design Patterns | Geekific', channel: 'Geekific', note: 'Observer pattern cài bằng Java: publisher/subscriber, liên hệ với event trong Spring.' },
      { url: 'https://www.youtube.com/watch?v=tVRyb4HaHgw', title: 'Parking Lot Design | Grokking The Object Oriented Design Interview Question', channel: 'Think Software', note: 'Thiết kế Parking Lot kiểu phỏng vấn OOD: use case, class diagram, quan hệ giữa các đối tượng.' },
    ],
    reads: [
      { title: 'Refactoring.Guru: Design Patterns', url: 'https://refactoring.guru/design-patterns', source: 'Refactoring.Guru' },
      { title: 'Strategy pattern', url: 'https://refactoring.guru/design-patterns/strategy', source: 'Refactoring.Guru' },
      { title: 'Tell Don\'t Ask', url: 'https://martinfowler.com/bliki/TellDontAsk.html', source: 'Martin Fowler' },
    ],
  },
  {
    id: 'path-13', order: 13, phase: 'Senior', title: 'AI Engineering với Claude', weeks: '29–30',
    goal: 'Gọi LLM API an toàn trong Java: vòng lặp agent với tool use, retry đúng cách, ngân sách context và prompt caching.',
    lessons: ['lesson-ai-001', 'lesson-ai-005', 'lesson-ai-006', 'lesson-claude-001', 'lesson-claude-002', 'lesson-claude-003'],
    questions: ['ai-001', 'ai-005', 'ai-008', 'claude-001', 'claude-002', 'claude-004', 'claude-006'],
    quizTopics: ['ai', 'claude'], requires: ['path-12'],
    videos: [
      { url: 'https://www.youtube.com/watch?v=D7_ipDqhtwk', title: 'How We Build Effective Agents: Barry Zhang, Anthropic', channel: 'AI Engineer', note: 'Barry Zhang (Anthropic) chia sẻ cách xây agent hiệu quả: khi nào cần agent, giữ thiết kế đơn giản.' },
      { url: 'https://www.youtube.com/watch?v=LP5OCa20Zpg', title: 'Tips for building AI agents', channel: 'Anthropic', note: 'Đội Anthropic bàn về mẹo xây AI agent: tool design, đánh giá, lỗi thường gặp khi đưa lên production.' },
      { url: 'https://www.youtube.com/watch?v=u57EnkQaUTY', title: 'What is Prompt Caching? Optimize LLM Latency with AI Transformers', channel: 'IBM Technology', note: 'Prompt caching là gì và vì sao giảm latency, chi phí khi prompt có phần prefix lặp lại.' },
    ],
    reads: [
      { title: 'Building effective agents', url: 'https://www.anthropic.com/engineering/building-effective-agents', source: 'Anthropic' },
      { title: 'Tool use with Claude', url: 'https://docs.anthropic.com/en/docs/agents-and-tools/tool-use/overview', source: 'Anthropic Docs' },
      { title: 'Prompt caching', url: 'https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching', source: 'Anthropic Docs' },
    ],
  },
  {
    id: 'path-14', order: 14, phase: 'Senior', title: 'Nghiệp vụ ngân hàng, AI doanh nghiệp & maintain hệ thống lớn', weeks: '31–32',
    goal: 'Nắm nghiệp vụ ngân hàng cốt lõi (core banking, NAPAS, sổ cái kép, idempotency, đối soát), vận hành hệ thống lớn (ITIL, hotfix, release/CAB, CVE, tech debt), áp dụng AI an toàn và bảo mật trong doanh nghiệp.',
    lessons: ['lesson-banking-001', 'lesson-banking-002', 'lesson-banking-003', 'lesson-banking-004', 'lesson-banking-005', 'lesson-banking-006', 'lesson-banking-007', 'lesson-banking-008', 'lesson-banking-009', 'lesson-ai-002', 'lesson-ai-003', 'lesson-ai-004', 'lesson-testing-005'],
    questions: ['banking-003', 'banking-004', 'banking-005', 'ai-026', 'ai-030', 'scenario-093', 'scenario-095', 'scenario-103'],
    quizTopics: ['banking', 'ai'], requires: ['path-13'],
    videos: [
      { url: 'https://www.youtube.com/watch?v=J2IcD9FZvZU', title: 'Designing Idempotent API Endpoints for Payments at Stripe', channel: 'Arpit Bhayani', note: 'Thiết kế API thanh toán idempotent theo cách Stripe làm: idempotency key, lưu kết quả, retry an toàn.' },
      { url: 'https://www.youtube.com/watch?v=AfkWaDALUsM', title: 'Banking Ledger: System Design Interview with a senior FAANG Engineer', channel: 'interviewing.io', note: 'Mock phỏng vấn thiết kế sổ cái ngân hàng: double-entry, tính nhất quán số dư, audit.' },
      { url: 'https://www.youtube.com/watch?v=olfaBgJrUBI', title: 'Design a Payment System - System Design Interview', channel: 'Code with Lucian', note: 'Thiết kế hệ thống thanh toán: luồng tiền, PSP, đối soát, xử lý lỗi và retry.' },
    ],
    reads: [
      { title: 'Designing robust and predictable APIs with idempotency', url: 'https://stripe.com/blog/idempotency', source: 'Stripe Engineering' },
      { title: 'Patterns for Accounting', url: 'https://martinfowler.com/eaaDev/AccountingNarrative.html', source: 'Martin Fowler' },
      { title: 'Technical Debt', url: 'https://martinfowler.com/bliki/TechnicalDebt.html', source: 'Martin Fowler' },
    ],
  },
  {
    id: 'path-15', order: 15, phase: 'Senior', title: 'Automation Test với Playwright (tuỳ chọn)', weeks: '33–34',
    goal: 'Nắm nền tảng automation test: kim tự tháp test, locator/wait ổn định, Page Object Model, API automation, mock mạng, chạy song song/sharding, xử lý flaky và visual/contract test với Playwright và JUnit 5.',
    lessons: ['lesson-autotest-001', 'lesson-autotest-002', 'lesson-autotest-003', 'lesson-autotest-004', 'lesson-autotest-005', 'lesson-autotest-006', 'lesson-autotest-007', 'lesson-autotest-008', 'lesson-autotest-009', 'lesson-autotest-010', 'lesson-autotest-011', 'lesson-autotest-012', 'lesson-autotest-013', 'lesson-autotest-014', 'lesson-autotest-015'],
    questions: ['autotest-001', 'autotest-002', 'autotest-004', 'autotest-016', 'autotest-026', 'autotest-032', 'autotest-040', 'autotest-045'],
    quizTopics: ['autotest'], requires: ['path-14'],
    videos: [
      { url: 'https://www.youtube.com/watch?v=YaXJeUkBe4Y', title: '5 Types of Testing Software Every Developer Needs to Know!', channel: 'Alex Hyett', note: '5 loại test mọi dev cần biết: unit, integration, end-to-end… nền tảng cho kim tự tháp test.' },
      { url: 'https://www.youtube.com/watch?v=MOuzZJJ6cLI', title: 'Playwright Java Tutorial: Learn To Use Playwright With Java (In 5 Hours)!', channel: 'TestMu AI (Formerly LambdaTest)', note: 'Khoá Playwright với Java: setup, locator, assertion, POM. Video dài, xem theo chương cần thiết.' },
      { url: 'https://www.youtube.com/watch?v=CwfohDaRpig', title: '3 Reasons for Playwright Flaky Tests (and How To Fix It)', channel: 'Artem Bondar', note: '3 nguyên nhân test Playwright bị flaky và cách sửa: chờ đúng điều kiện, cô lập dữ liệu.' },
    ],
    reads: [
      { title: 'Playwright for Java: Getting started', url: 'https://playwright.dev/java/docs/intro', source: 'Playwright Docs' },
      { title: 'Playwright for Java: Page object models', url: 'https://playwright.dev/java/docs/pom', source: 'Playwright Docs' },
      { title: 'Eradicating Non-Determinism in Tests', url: 'https://martinfowler.com/articles/nonDeterminism.html', source: 'Martin Fowler' },
    ],
  },
];

/*
 * Track 2: Java backend → Platform Engineer (48 tuần, khoảng 8–10 giờ/tuần). Same stage shape as PATH plus
 * `project` (markup: dự án thực hành để đưa vào CV). id 'pf-NN'; lessons may be empty (CI, golden path chưa có bài).
 */
window.PATH_PLATFORM = [
  {
    id: 'pf-01', order: 1, phase: 'Nền tảng', title: 'Linux, mạng và shell cho người làm platform', weeks: '1–4',
    goal: `Platform engineer làm việc hằng ngày với Linux và mạng. Mục tiêu: chẩn đoán được một server "chậm" bằng lệnh, hiểu đường đi của một request (DNS → TCP → TLS → reverse proxy → app), viết script không phá hỏng hệ thống.
- **Học:** process, signal, systemd, quyền và sudo, {{top}}/{{vmstat}}/{{iostat}}/{{ss}}/{{lsof}}, file descriptor, DNS, TCP handshake, TLS, Nginx reverse proxy, bash với {{set -euo pipefail}}.
- **Đạt được:** trả lời được "load average 12 trên máy 4 core nghĩa là gì", "vì sao Too many open files".`,
    lessons: ['lesson-devops-013'],
    questions: ['devops-007', 'devops-057', 'devops-058', 'devops-059', 'devops-060', 'devops-062', 'devops-066', 'devops-082'],
    quizTopics: ['devops'], requires: [],
    videos: [
      { url: 'https://www.youtube.com/watch?v=AlkDbnbv7dk', title: 'What happens when you type a URL into your browser?', channel: 'ByteByteGo', note: 'Đường đi của một request: DNS → TCP → TLS → HTTP. Đúng nội dung chặng này cần giải thích được.' },
      { url: 'https://www.youtube.com/watch?v=CLh2ACdXNbc', title: '20% of Linux Commands You\'ll Use 80% of the Time (Real-World Example)', channel: 'TechWorld with Nana', note: '20% lệnh Linux dùng 80% thời gian qua ví dụ thật (TechWorld with Nana).' },
      { url: 'https://www.youtube.com/watch?v=iJ_eIsA5E1U', title: 'Linux Performance Tools!', channel: 'ByteByteGo', note: 'Bản đồ công cụ hiệu năng Linux: top, vmstat, iostat, ss… mỗi công cụ nhìn vào tầng nào.' },
      { url: 'https://www.youtube.com/watch?v=ZdVpKx6Wmc8', title: 'Linux Performance Analysis in 60 seconds', channel: 'Brendan Gregg', note: 'Brendan Gregg: phân tích hiệu năng Linux trong 60 giây với 10 lệnh đầu tiên cần chạy.' },
    ],
    reads: [
      { title: 'The USE Method', url: 'https://www.brendangregg.com/usemethod.html', source: 'Brendan Gregg' },
      { title: 'Linux Performance', url: 'https://www.brendangregg.com/linuxperf.html', source: 'Brendan Gregg' },
      { title: 'NGINX Reverse Proxy', url: 'https://docs.nginx.com/nginx/admin-guide/web-server/reverse-proxy/', source: 'NGINX Docs' },
    ],
    project: `**Server tự dựng:** một VM (hoặc WSL/VPS rẻ) chạy service Spring Boot của bạn bằng **systemd** (restart khi lỗi, giới hạn bộ nhớ), **Nginx** đứng trước với TLS (Let's Encrypt), log xoay vòng bằng logrotate, script deploy bash có kiểm tra lỗi và rollback về bản trước. Viết **runbook** cho 3 sự cố: đầy đĩa, CPU 100%, hết file descriptor — mỗi sự cố có lệnh chẩn đoán và cách xử lý. Đưa lên GitHub kèm README.`,
  },
  {
    id: 'pf-02', order: 2, phase: 'Nền tảng', title: 'Docker và JVM trong container', weeks: '5–8',
    goal: `Container là đơn vị cơ bản của mọi nền tảng. Mục tiêu: build image Java nhỏ, an toàn, khởi động nhanh, và hiểu vì sao JVM trong container hay bị OOMKilled.
- **Học:** layer và cache, multi-stage build, image nền (distroless, JRE slim), user không phải root, {{MaxRAMPercentage}}, CPU limit, network và volume, Docker Compose cho môi trường dev.
- **Đạt được:** giải thích được OOMKilled khác OutOfMemoryError, giảm image từ 600MB xuống dưới 200MB.`,
    lessons: ['lesson-devops-001', 'lesson-devops-012'],
    questions: ['devops-001', 'devops-002', 'devops-024', 'devops-026', 'devops-032', 'devops-100', 'devops-113', 'devops-114'],
    quizTopics: ['devops'], requires: ['pf-01'],
    videos: [
      { url: 'https://www.youtube.com/watch?v=vPxTCp6tVp8', title: 'OOPs, OOMs, Oh My! Containerizing JVM Applications', channel: 'Docker', note: 'Container hoá ứng dụng JVM (kênh Docker): vì sao bị OOMKilled, cấu hình bộ nhớ đúng.' },
      { url: 'https://www.youtube.com/watch?v=6ePUiQuaUos', title: 'The JVM and Docker. A good idea? by Christopher Batey', channel: 'Devoxx', note: 'Devoxx: JVM trong Docker có ổn không — giới hạn CPU/bộ nhớ, ergonomics của JVM.' },
      { url: 'https://www.youtube.com/watch?v=9MAU-O5jWJg', title: 'Multi Stage Docker Builds | Java/SpringBoot Example | Tech Primers', channel: 'Tech Primers', note: 'Multi-stage Dockerfile cho Spring Boot: tách bước build và runtime để image nhỏ hơn.' },
    ],
    reads: [
      { title: 'Spring Boot: Efficient Container Images', url: 'https://docs.spring.io/spring-boot/reference/packaging/container-images/efficient-images.html', source: 'Spring Docs' },
      { title: 'Docker: Building best practices', url: 'https://docs.docker.com/build/building/best-practices/', source: 'Docker Docs' },
      { title: 'Docker: Multi-stage builds', url: 'https://docs.docker.com/build/building/multi-stage/', source: 'Docker Docs' },
    ],
    project: `**Container hoá chuẩn:** Dockerfile multi-stage cho service Spring Boot (layered jar, chạy user không phải root, healthcheck), image dưới 200MB, có tag theo git SHA (không dùng latest). **Docker Compose** dựng môi trường dev một lệnh: app + PostgreSQL + Redis + Kafka, có dữ liệu mẫu. Đo và ghi lại: kích thước image trước/sau, thời gian khởi động, bộ nhớ khi chạy với giới hạn 512MB.`,
  },
  {
    id: 'pf-03', order: 3, phase: 'Nền tảng', title: 'CI/CD và cổng chất lượng', weeks: '9–12',
    goal: `Pipeline là "dây chuyền sản xuất" mà platform team cung cấp cho các đội. Mục tiêu: thiết kế pipeline nhanh, an toàn, không cần secret dài hạn.
- **Học:** GitHub Actions/GitLab CI, cache, artifact, test song song, quality gate (Sonar), quét lỗ hổng (Trivy, dependency check), SBOM, OIDC để lấy quyền cloud, trunk-based và versioning.
- **Đạt được:** pipeline PR dưới 10 phút, không có access key trong biến CI.`,
    lessons: ['lesson-devops-018', 'lesson-devops-019'],
    questions: ['devops-010', 'devops-020', 'devops-027', 'devops-031', 'devops-072', 'devops-096', 'devops-099', 'devops-103'],
    quizTopics: ['devops'], requires: ['pf-02'],
    videos: [
      { url: 'https://www.youtube.com/watch?v=R8_veQiYBjI', title: 'GitHub Actions Tutorial - Basic Concepts and CI/CD Pipeline with Docker', channel: 'TechWorld with Nana', note: 'GitHub Actions cơ bản: workflow, job, step và pipeline build/push Docker image.' },
      { url: 'https://www.youtube.com/watch?v=OPwU3UWCxhw', title: 'The IDEAL & Practical CI / CD Pipeline - Concepts Overview', channel: 'Be A Better Dev', note: 'Một pipeline CI/CD lý tưởng gồm những giai đoạn nào và vì sao (Be A Better Dev).' },
      { url: 'https://www.youtube.com/watch?v=scEDHsr3APg', title: 'DevOps CI/CD Explained in 100 Seconds', channel: 'Fireship', note: 'CI/CD trong 100 giây: ôn nhanh khái niệm trước khi tự dựng pipeline.' },
    ],
    reads: [
      { title: 'GitHub Actions: OpenID Connect', url: 'https://docs.github.com/en/actions/concepts/security/openid-connect', source: 'GitHub Docs' },
      { title: 'Continuous Delivery', url: 'https://martinfowler.com/bliki/ContinuousDelivery.html', source: 'Martin Fowler' },
      { title: 'Trunk Based Development', url: 'https://trunkbaseddevelopment.com/', source: 'trunkbaseddevelopment.com' },
    ],
    project: `**Pipeline mẫu:** GitHub Actions cho service của bạn: build + unit test + integration test (Testcontainers) + quality gate + quét image (Trivy) + sinh SBOM + push image lên registry, xác thực bằng **OIDC** (không lưu access key). Pipeline tái sử dụng được (reusable workflow) để service khác gọi lại chỉ bằng vài dòng. Ghi lại thời gian pipeline trước/sau khi bật cache và chạy song song.`,
  },
  {
    id: 'pf-04', order: 4, phase: 'Vững vàng', title: 'Kubernetes cốt lõi cho ứng dụng Java', weeks: '13–18',
    goal: `Kubernetes là nền của đa số internal platform. Mục tiêu: deploy service Java không downtime và tự scale, đọc được vì sao Pod Pending, CrashLoopBackOff, OOMKilled.
- **Học:** Pod, Deployment, Service, Ingress, ConfigMap/Secret, probe, requests/limits và QoS, rolling update, HPA, PodDisruptionBudget, graceful shutdown.
- **Đạt được:** rolling update dưới tải mà không có request lỗi; tự chẩn đoán được 5 trạng thái lỗi Pod phổ biến.`,
    lessons: ['lesson-devops-002', 'lesson-devops-006', 'lesson-devops-008', 'lesson-devops-010'],
    questions: ['devops-004', 'devops-005', 'devops-015', 'devops-016', 'devops-067', 'devops-088', 'devops-089', 'devops-091'],
    quizTopics: ['devops'], requires: ['pf-03'],
    videos: [
      { url: 'https://www.youtube.com/watch?v=TlHvYWVUZyc', title: 'Kubernetes Explained in 6 Minutes | k8s Architecture', channel: 'ByteByteGo', note: 'Kiến trúc Kubernetes trong 6 phút: control plane, node, pod. Nền tảng trước khi viết manifest.' },
      { url: 'https://www.youtube.com/watch?v=Krpb44XR0bk', title: 'Kubernetes Components explained! Pods, Services, Secrets, ConfigMap | Kubernetes Tutorial 14', channel: 'TechWorld with Nana', note: 'Các thành phần chính: Pod, Service, ConfigMap, Secret, Deployment — giải thích bằng hình.' },
      { url: 'https://www.youtube.com/watch?v=x2e6pIBLKzw', title: 'Day 18/40 - Kubernetes Health Probes Explained | Liveness vs Readiness Probes', channel: 'Tech Tutorials with Piyush', note: 'Liveness vs readiness probe: cấu hình sai sẽ gây restart vòng lặp hoặc rớt request khi deploy.' },
    ],
    reads: [
      { title: 'Kubernetes: Configure Liveness, Readiness and Startup Probes', url: 'https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/', source: 'Kubernetes Docs' },
      { title: 'Kubernetes: Resource Management for Pods and Containers', url: 'https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/', source: 'Kubernetes Docs' },
      { title: 'Kubernetes: Horizontal Pod Autoscaling', url: 'https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/', source: 'Kubernetes Docs' },
    ],
    project: `**Deploy không downtime:** chạy cluster local (kind hoặc k3d) hoặc EKS nhỏ. Viết manifest cho service: Deployment có probe đúng, requests/limits, preStop, HPA, PDB, Ingress. Chạy **k6** liên tục trong lúc rolling update và chứng minh 0 request lỗi; cố ý gây CrashLoopBackOff và OOMKilled rồi ghi lại cách chẩn đoán bằng {{kubectl describe}}, {{kubectl logs --previous}}, events.`,
  },
  {
    id: 'pf-05', order: 5, phase: 'Vững vàng', title: 'Infrastructure as Code và cloud (AWS)', weeks: '19–24',
    goal: `Platform engineer quản lý hạ tầng bằng code, không bằng click. Mục tiêu: dựng lại toàn bộ môi trường bằng Terraform, hiểu mạng và quyền trên AWS đủ để không mở nhầm cửa.
- **Học:** Terraform (module, state từ xa và khoá, workspace/môi trường, {{prevent_destroy}}), VPC đa AZ, IAM role cho ứng dụng (IRSA/Pod Identity), EKS, RDS, VPC endpoint, chi phí cơ bản.
- **Đạt được:** {{terraform plan}} đọc được và phát hiện "replace" nguy hiểm; không có access key trong ứng dụng.`,
    lessons: ['lesson-aws-001', 'lesson-aws-004', 'lesson-aws-005'],
    questions: ['devops-033', 'devops-049', 'devops-073', 'devops-040', 'aws-003', 'aws-037', 'aws-042', 'aws-047'],
    quizTopics: ['aws', 'devops'], requires: ['pf-04'],
    videos: [
      { url: 'https://www.youtube.com/watch?v=l5k1ai_GBDE', title: 'Terraform explained in 15 mins | Terraform Tutorial for Beginners', channel: 'TechWorld with Nana', note: 'Terraform trong 15 phút: provider, resource, state, plan/apply.' },
      { url: 'https://www.youtube.com/watch?v=gxPykhPxRW0', title: '8 Terraform Best Practices that will improve your TF workflow immediately', channel: 'TechWorld with Nana', note: '8 best practice Terraform: remote state có khoá, tách môi trường, không sửa state bằng tay.' },
      { url: 'https://www.youtube.com/watch?v=_ZCTvmaPgao', title: 'AWS IAM Core Concepts You NEED to Know', channel: 'Be A Better Dev', note: 'Khái niệm IAM cốt lõi: user, role, policy, cách AWS đánh giá quyền.' },
      { url: 'https://www.youtube.com/watch?v=7_NNlnH7sAg', title: 'Amazon/AWS VPC (Virtual Private Cloud) Basics | VPC Tutorial | AWS for Beginners', channel: 'Tiny Technical Tutorials', note: 'VPC cơ bản: subnet public/private, route table, internet gateway, NAT.' },
    ],
    reads: [
      { title: 'Terraform: S3 backend', url: 'https://developer.hashicorp.com/terraform/language/backend/s3', source: 'HashiCorp Docs' },
      { title: 'Amazon VPC: How it works', url: 'https://docs.aws.amazon.com/vpc/latest/userguide/how-it-works.html', source: 'AWS Docs' },
      { title: 'IAM roles for service accounts (EKS)', url: 'https://docs.aws.amazon.com/eks/latest/userguide/iam-roles-for-service-accounts.html', source: 'AWS Docs' },
    ],
    project: `**Hạ tầng bằng code:** Terraform module cho VPC 3 AZ + EKS + RDS PostgreSQL + ECR; state trên S3 có khoá; tách state theo lớp (mạng, dữ liệu, ứng dụng). Pod đọc S3 bằng IRSA/Pod Identity. Pipeline chạy {{terraform plan}} trên PR và **chặn tự động** nếu có destroy/replace trên tài nguyên quan trọng (Conftest/OPA). Ghi chi phí ước tính mỗi tháng và cách tắt môi trường khi không dùng.`,
  },
  {
    id: 'pf-06', order: 6, phase: 'Vững vàng', title: 'GitOps, Helm và release an toàn', weeks: '25–28',
    goal: `Platform tốt cho các đội deploy nhiều lần mỗi ngày mà vẫn an toàn. Mục tiêu: Git là nguồn sự thật, rollback bằng revert, canary tự động dừng khi lỗi.
- **Học:** Argo CD (app-of-apps, ApplicationSet, sync, drift), Helm chart chung và Kustomize overlay, quản lý secret trong GitOps (External Secrets), Argo Rollouts canary và phân tích tự động.
- **Đạt được:** một bản lỗi tự rollback trong canary mà không ai phải bấm gì.`,
    lessons: ['lesson-devops-003', 'lesson-devops-011'],
    questions: ['devops-041', 'devops-042', 'devops-045', 'devops-052', 'devops-054', 'devops-121', 'devops-133', 'devops-134'],
    quizTopics: ['devops'], requires: ['pf-05'],
    videos: [
      { url: 'https://www.youtube.com/watch?v=f5EpcWp0THw', title: 'What is GitOps, How GitOps works and Why it\'s so useful', channel: 'TechWorld with Nana', note: 'GitOps là gì, hoạt động thế nào và vì sao Git làm nguồn sự thật giúp rollback dễ.' },
      { url: 'https://www.youtube.com/watch?v=MeU5_k9ssrs', title: 'ArgoCD Tutorial for Beginners | GitOps CD for Kubernetes', channel: 'TechWorld with Nana', note: 'Argo CD cho người mới: cài đặt, Application, sync và phát hiện drift.' },
      { url: 'https://www.youtube.com/watch?v=JHj2pCO7Wbk', title: 'Helm Tutorial - Crash Course In 15 Minutes', channel: 'Genka', note: 'Helm trong 15 phút: chart, values, template, release.' },
      { url: 'https://www.youtube.com/watch?v=Kmi4VfxRsvw', title: 'Blue-Green vs Canary vs Rolling Deploy Explained', channel: 'Thetips4you', note: 'So sánh blue-green, canary, rolling deploy — nền cho phần Argo Rollouts.' },
    ],
    reads: [
      { title: 'Argo CD: Declarative GitOps CD for Kubernetes', url: 'https://argo-cd.readthedocs.io/en/stable/', source: 'Argo CD Docs' },
      { title: 'Argo Rollouts: Canary', url: 'https://argo-rollouts.readthedocs.io/en/stable/features/canary/', source: 'Argo Rollouts Docs' },
      { title: 'Canary Release', url: 'https://martinfowler.com/bliki/CanaryRelease.html', source: 'Martin Fowler' },
    ],
    project: `**Đường release GitOps:** repo cấu hình riêng, Argo CD quản lý môi trường dev/prod; **một Helm chart chung** cho mọi service Spring Boot (probe Actuator, JVM options, PDB, ServiceMonitor); secret lấy từ AWS Secrets Manager qua External Secrets. Argo Rollouts canary 10% → 50% → 100% với phân tích tỉ lệ lỗi từ Prometheus: deploy một bản cố ý lỗi và quay video nó tự rollback.`,
  },
  {
    id: 'pf-07', order: 7, phase: 'Vững vàng', title: 'Observability và SLO', weeks: '29–32',
    goal: `Không đo được thì không vận hành được. Mục tiêu: mọi service mới tự có metric, log, trace và cảnh báo theo SLO mà đội không phải tự dựng.
- **Học:** Prometheus + Micrometer, histogram và p99, Grafana, log JSON và Loki, OpenTelemetry và trace context, SLI/SLO, error budget, cảnh báo burn rate đa cửa sổ, chống alert fatigue.
- **Đạt được:** từ biểu đồ p99 bấm sang trace của request chậm; cảnh báo chỉ gọi người khi người dùng bị ảnh hưởng.`,
    lessons: ['lesson-devops-009', 'lesson-devops-014', 'lesson-microservices-005'],
    questions: ['devops-022', 'devops-038', 'devops-104', 'devops-105', 'devops-106', 'devops-110', 'devops-111', 'devops-135'],
    quizTopics: ['devops'], requires: ['pf-06'],
    videos: [
      { url: 'https://www.youtube.com/watch?v=h4Sl21AKiDg', title: 'How Prometheus Monitoring works | Prometheus Architecture explained', channel: 'TechWorld with Nana', note: 'Kiến trúc Prometheus: pull model, exporter, PromQL, Alertmanager.' },
      { url: 'https://www.youtube.com/watch?v=jC1icupHlMs', title: 'What Is This OpenTelemetry Thing? • Martin Thwaites • GOTO 2024', channel: 'GOTO Conferences', note: 'GOTO 2024: OpenTelemetry là gì — trace, metric, log và context propagation.' },
      { url: 'https://www.youtube.com/watch?v=Akri1BlGp10', title: 'SLO vs SLI vs SLA vs Error Budget | Google SRE in Plain English', channel: 'Tech Tutorials with Piyush', note: 'SLI, SLO, SLA và error budget theo cách Google SRE, kèm ví dụ tính toán.' },
    ],
    reads: [
      { title: 'Google SRE Book: Service Level Objectives', url: 'https://sre.google/sre-book/service-level-objectives/', source: 'Google SRE' },
      { title: 'Google SRE Workbook: Alerting on SLOs', url: 'https://sre.google/workbook/alerting-on-slos/', source: 'Google SRE' },
      { title: 'OpenTelemetry: Observability primer', url: 'https://opentelemetry.io/docs/concepts/observability-primer/', source: 'OpenTelemetry Docs' },
    ],
    project: `**Gói observability mặc định:** Prometheus + Grafana + Loki + Tempo (kube-prometheus-stack hoặc Grafana Cloud free tier); service Spring Boot xuất metric, log JSON có traceId, trace qua OTLP. **Dashboard mẫu** dùng chung cho mọi service, **SLO** 99,9% cho một API với cảnh báo burn rate 1h/5m và 6h/30m. Gây lỗi giả lập và chứng minh cảnh báo bắn đúng, tắt đúng.`,
  },
  {
    id: 'pf-08', order: 8, phase: 'Senior', title: 'Bảo mật nền tảng', weeks: '33–36',
    goal: `Platform là nơi đặt các rào chắn bảo mật mặc định cho mọi đội. Mục tiêu: một service bị chiếm không lan sang service khác, và chỉ image đã ký mới chạy được.
- **Học:** RBAC theo namespace/đội, Pod Security Admission, NetworkPolicy mặc định chặn, mTLS và service mesh, quản lý secret và rotation, chuỗi cung ứng (SBOM, ký image, admission policy), phản ứng khi lộ credential.
- **Đạt được:** chứng minh được bằng test rằng pod của team A không gọi được DB của team B.`,
    lessons: ['lesson-devops-016'],
    questions: ['devops-030', 'devops-115', 'devops-118', 'devops-130', 'security-025', 'security-026', 'security-028', 'aws-061'],
    quizTopics: ['devops', 'security'], requires: ['pf-07'],
    videos: [
      { url: 'https://www.youtube.com/watch?v=oBf5lrmquYI', title: 'Kubernetes Security Best Practices you need to know | THE Guide for securing your K8s cluster!', channel: 'TechWorld with Nana', note: 'Best practice bảo mật Kubernetes: RBAC, NetworkPolicy, image scanning, secret.' },
      { url: 'https://www.youtube.com/watch?v=HLb1Q086u6M', title: 'Signing and Verifying Container Images With Sigstore Cosign and Kyverno', channel: 'DevOps & AI Toolkit', note: 'Ký image bằng cosign và chặn image chưa ký bằng Kyverno — đúng dự án chặng này.' },
      { url: 'https://www.youtube.com/watch?v=wqsUfvRyYpw', title: 'Kubernetes Security Best Practices - Ian Lewis, Google', channel: 'CNCF [Cloud Native Computing Foundation]', note: 'CNCF talk (Google): các lớp phòng thủ cho cluster, từ API server đến workload.' },
    ],
    reads: [
      { title: 'Kubernetes: Pod Security Standards', url: 'https://kubernetes.io/docs/concepts/security/pod-security-standards/', source: 'Kubernetes Docs' },
      { title: 'Kubernetes: Network Policies', url: 'https://kubernetes.io/docs/concepts/services-networking/network-policies/', source: 'Kubernetes Docs' },
      { title: 'Sigstore: Cosign overview', url: 'https://docs.sigstore.dev/cosign/signing/overview/', source: 'Sigstore Docs' },
    ],
    project: `**Rào chắn mặc định:** mỗi đội một namespace với RBAC tối thiểu, Pod Security Admission mức restricted, NetworkPolicy default-deny + cho phép tường minh; image ký bằng **cosign** trong pipeline và **Kyverno** chặn image không có chữ ký; secret qua External Secrets với rotation. Viết một bài test tự động chứng minh các rào chắn hoạt động (pod không có quyền bị chặn, image chưa ký bị từ chối).`,
  },
  {
    id: 'pf-09', order: 9, phase: 'Senior', title: 'Độ tin cậy, sự cố và vận hành cluster', weeks: '37–42',
    goal: `Nền tảng phải sống sót qua lỗi node, nâng cấp cluster và sai lầm của con người. Mục tiêu: có runbook đã diễn tập, backup đã khôi phục thử, nâng cấp Kubernetes không làm gián đoạn.
- **Học:** drain node và PDB, nâng cấp phiên bản cluster, Velero backup/restore, HA cho thành phần dữ liệu, chaos engineering, chỉ huy sự cố, postmortem không đổ lỗi.
- **Đạt được:** một buổi game day có bấm giờ và báo cáo kết quả.`,
    lessons: ['lesson-devops-007', 'lesson-devops-015', 'lesson-devops-017'],
    questions: ['devops-029', 'devops-036', 'devops-047', 'devops-064', 'devops-095', 'devops-131', 'devops-142', 'scenario-127'],
    quizTopics: ['devops'], requires: ['pf-08'],
    videos: [
      { url: 'https://www.youtube.com/watch?v=01qcYSck1c4', title: 'Kubernetes Backup and Restore made easy!', channel: 'TechWorld with Nana', note: 'Backup và restore Kubernetes (TechWorld with Nana): những gì cần sao lưu và cách khôi phục.' },
      { url: 'https://www.youtube.com/watch?v=mfEMXKSFtaQ', title: 'Understanding Chaos Engineering', channel: 'Microsoft Developer', note: 'Chaos engineering là gì, cách thiết kế thí nghiệm an toàn và đo kết quả.' },
      { url: 'https://www.youtube.com/watch?v=OPg0MRnltOU', title: 'Kubernetes Pod Draining for Node Maintenance', channel: 'Seth Jennings', note: 'Drain node để bảo trì: pod bị evict thế nào, vai trò của PodDisruptionBudget.' },
    ],
    reads: [
      { title: 'Google SRE Book: Postmortem Culture', url: 'https://sre.google/sre-book/postmortem-culture/', source: 'Google SRE' },
      { title: 'Principles of Chaos Engineering', url: 'https://principlesofchaos.org/', source: 'principlesofchaos.org' },
      { title: 'Kubernetes: Safely Drain a Node', url: 'https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/', source: 'Kubernetes Docs' },
    ],
    project: `**Game day:** viết 5 runbook (node chết, pod OOM, DB failover, cert hết hạn, deploy lỗi) và diễn tập từng cái: drain node đang chạy service, xoá pod ngẫu nhiên (chaos), khôi phục namespace từ **Velero** sang cluster khác, nâng cấp cluster lên phiên bản minor tiếp theo trong lúc k6 chạy. Ghi lại thời gian phục hồi thực tế và viết một postmortem mẫu.`,
  },
  {
    id: 'pf-10', order: 10, phase: 'Senior', title: 'Platform như một sản phẩm: golden path và IDP', weeks: '43–48',
    goal: `Platform Engineering khác DevOps ở chỗ coi nền tảng là **sản phẩm cho developer**: đo trải nghiệm, giảm thời gian từ ý tưởng đến production. Mục tiêu: một developer tạo service mới chạy được trên production trong một buổi sáng.
- **Học:** golden path / paved road, Internal Developer Portal (Backstage: software template, catalog, TechDocs), chỉ số DORA, đo trải nghiệm dev (khảo sát, thời gian onboard), multi-tenant cluster, chi phí theo đội, viết tài liệu và thuyết phục các đội dùng nền tảng.
- **Đạt được:** hồ sơ đủ để ứng tuyển Platform Engineer / DevOps mid–senior, và một câu chuyện STAR có số liệu về nền tảng bạn dựng.`,
    lessons: ['lesson-devops-020', 'lesson-devops-021'],
    questions: ['devops-011', 'devops-023', 'devops-048', 'devops-055', 'devops-075', 'devops-119', 'devops-126', 'devops-127'],
    quizTopics: ['devops'], requires: ['pf-09'],
    videos: [
      { url: 'https://www.youtube.com/watch?v=ghzsBm8vOms', title: 'What is Platform Engineering and how it fits into DevOps and Cloud world', channel: 'TechWorld with Nana', note: 'Platform Engineering là gì và khác DevOps/Cloud thế nào (TechWorld with Nana).' },
      { url: 'https://www.youtube.com/watch?v=an8SrFtJBdM', title: 'DevOps vs SRE vs Platform Engineering | Clear Big Misconceptions', channel: 'ByteByteGo', note: 'DevOps vs SRE vs Platform Engineering: những hiểu lầm phổ biến.' },
      { url: 'https://www.youtube.com/watch?v=1XtJ5FAOjPk', title: 'Introduction to Backstage (at Spotify) (Demo)', channel: 'Spotify R&D', note: 'Spotify giới thiệu Backstage: software catalog, template, TechDocs — mô hình IDP gốc.' },
    ],
    reads: [
      { title: 'What I Talk About When I Talk About Platforms', url: 'https://martinfowler.com/articles/talk-about-platforms.html', source: 'Martin Fowler' },
      { title: 'Backstage: What is Backstage?', url: 'https://backstage.io/docs/overview/what-is-backstage', source: 'Backstage Docs' },
      { title: 'DORA: software delivery performance metrics', url: 'https://dora.dev/guides/dora-metrics-four-keys/', source: 'DORA' },
    ],
    project: `**Mini IDP:** Backstage (hoặc một CLI/template repo nếu muốn gọn) với template "Spring Boot service mới": tạo repo có sẵn Dockerfile, pipeline từ chặng 3, Helm values dùng chart chung, Argo CD application, dashboard và SLO từ chặng 7, rào chắn từ chặng 8, tài liệu TechDocs. Đo **thời gian từ lúc bấm tạo tới lúc service chạy trên môi trường dev** (mục tiêu dưới 30 phút) và viết case study một trang cho CV: vấn đề, thiết kế, con số trước/sau.`,
  },
];
