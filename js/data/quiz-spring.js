/* Multiple-choice bank (exam pool spring) - owner: Claude quiz task. Format: see AGENTS.md section 4 */
(window.QUIZ = window.QUIZ || []).push(
{
  id: 'qz-spring-007',
  topic: 'spring', level: 'senior',
  q: `Method sau được gọi từ một bean khác (đi qua proxy). File không tồn tại nên {{Files.readAllBytes}} ném {{IOException}} sau khi {{orderRepo.save}} đã chạy. Kết quả với dữ liệu đã save là gì?
~~~java
@Transactional
public void importOrder(Path file) throws IOException {
    orderRepo.save(new Order("PENDING"));
    byte[] data = Files.readAllBytes(file); // ném IOException
}
~~~`,
  options: [
    'Transaction vẫn commit, order PENDING được lưu, vì mặc định Spring chỉ rollback khi gặp RuntimeException hoặc Error',
    'Transaction rollback, vì mọi exception thoát khỏi method @Transactional đều gây rollback',
    'Spring bọc IOException thành UnexpectedRollbackException rồi rollback',
    'Không compile được, vì method @Transactional không được khai báo throws checked exception'
  ],
  answer: 0,
  explain: `**Đáp án đúng: transaction vẫn commit, vì mặc định Spring chỉ rollback với RuntimeException và Error.**

### Vì sao đúng
{{TransactionInterceptor}} khi bắt exception sẽ hỏi {{TransactionAttribute.rollbackOn(ex)}}. Cấu hình mặc định ({{DefaultTransactionAttribute}}) trả về {{true}} chỉ khi exception là **unchecked** ({{RuntimeException}} hoặc {{Error}}). {{IOException}} là checked exception nên interceptor **commit** transaction rồi mới ném exception tiếp lên caller. Kết quả: caller thấy lỗi, nhưng order PENDING đã nằm trong DB, một trạng thái "nửa vời" rất khó phát hiện.

Quy ước này kế thừa từ EJB: checked exception được coi là "kết quả nghiệp vụ dự kiến", không phải lỗi hệ thống.

### Vì sao các phương án còn lại sai
- **Mọi exception đều rollback**: sai, đây là hiểu lầm phổ biến nhất. Chỉ unchecked mới rollback mặc định.
- **Bọc thành UnexpectedRollbackException**: exception này chỉ xuất hiện khi transaction đã bị đánh dấu rollback-only nhưng code vẫn cố commit, không liên quan ở đây.
- **Không compile được**: sai, khai báo {{throws}} trên method có {{@Transactional}} hoàn toàn hợp lệ.

### Cách sửa
~~~java
@Transactional(rollbackFor = Exception.class) // rollback cả checked exception
public void importOrder(Path file) throws IOException { ... }
~~~

> Senior tip: nhiều team đặt quy ước "luôn khai báo {{rollbackFor = Exception.class}}" hoặc bọc checked exception thành unchecked ngay tại biên I/O. Ngoài ra, nên đọc file **trước** khi mở transaction: giữ transaction (và connection DB) trong lúc làm I/O chậm là cách nhanh nhất để cạn connection pool.`
},
{
  id: 'qz-spring-008',
  topic: 'spring', level: 'mid',
  q: `{{OrderService.place()}} có {{@Transactional}} và gọi {{auditService.log()}} (bean khác, cũng {{@Transactional}} với propagation mặc định REQUIRED). {{log()}} ném {{RuntimeException}}, {{place()}} bắt exception đó bằng try/catch rồi return bình thường. Điều gì xảy ra?`,
  options: [
    'Chỉ phần audit bị rollback, phần order vẫn được commit bình thường',
    'Khi place() kết thúc và Spring cố commit, nó phát hiện transaction đã bị đánh dấu rollback-only, rollback toàn bộ và ném UnexpectedRollbackException',
    'Cả hai commit bình thường vì exception đã được bắt trong place()',
    'Spring tự động tạo savepoint cho log() nên chỉ rollback về savepoint'
  ],
  answer: 1,
  explain: `**Đáp án đúng: transaction bị đánh dấu rollback-only, khi commit Spring rollback toàn bộ và ném UnexpectedRollbackException.**

### Vì sao đúng
Với REQUIRED, {{log()}} **tham gia** vào transaction vật lý của {{place()}}, không có transaction riêng. Khi exception đi qua proxy của {{auditService}}, interceptor không thể rollback ngay (nó không sở hữu transaction) nên chỉ **đánh dấu rollback-only** trên transaction chung. {{place()}} nuốt exception và return, proxy của {{place()}} gọi commit, {{AbstractPlatformTransactionManager}} thấy cờ rollback-only, rollback thật và ném {{UnexpectedRollbackException}} để báo cho caller biết "bạn tưởng đã commit nhưng thực ra không".

~~~text
place() [mở TX] -> log() [tham gia TX] -> RuntimeException
                   proxy log(): setRollbackOnly()
place() catch -> return -> commit() -> thấy rollback-only -> rollback + UnexpectedRollbackException
~~~

### Vì sao các phương án còn lại sai
- **Chỉ audit rollback**: muốn vậy phải dùng {{REQUIRES_NEW}} (transaction vật lý riêng) hoặc {{NESTED}}.
- **Cả hai commit**: bắt exception ở caller không xoá được cờ rollback-only đã đặt trên transaction chung.
- **Tự tạo savepoint**: chỉ propagation {{NESTED}} mới dùng savepoint, REQUIRED thì không.

> Senior tip: audit log thường được tách bằng {{REQUIRES_NEW}} để lỗi audit không giết nghiệp vụ chính, nhưng nhớ REQUIRES_NEW giữ **2 connection** cùng lúc. Dưới tải cao, pool nhỏ có thể deadlock chính pool (mọi thread đều giữ 1 connection và chờ connection thứ 2).`
},
{
  id: 'qz-spring-009',
  topic: 'spring', level: 'senior',
  multi: true,
  q: 'Phát biểu nào về method {{@PostConstruct}} của một singleton bean là đúng? (Chọn 2)',
  options: [
    'Nó chạy trước constructor để chuẩn bị dữ liệu cho constructor',
    'Nó chạy sau khi constructor xong và mọi dependency (field, setter) đã được inject',
    'Nó được gọi lại mỗi lần getBean() trả về bean đó',
    'Nếu trong đó gọi this.method() có @Transactional thì không có transaction nào được mở',
    'Nó luôn chạy sau khi proxy AOP của chính bean đó đã được tạo, nên các advice đã có hiệu lực'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: chạy sau khi inject xong dependency; gọi this.method() có @Transactional trong đó không mở transaction.**

### Vì sao đúng
Thứ tự khởi tạo một bean:
~~~text
1. constructor (inject qua constructor)
2. inject field / setter (@Autowired)
3. BeanPostProcessor.postProcessBeforeInitialization  -> @PostConstruct chạy ở đây
4. InitializingBean.afterPropertiesSet(), init-method
5. BeanPostProcessor.postProcessAfterInitialization   -> proxy AOP (transaction, async...) tạo ở đây
~~~
- Ở bước 3 mọi dependency đã sẵn sàng nên {{@PostConstruct}} dùng được chúng.
- Gọi {{this.method()}} là gọi trực tiếp object gốc (self-invocation), không qua proxy. Hơn nữa lúc đó proxy còn chưa tồn tại (bước 5). Vì vậy {{@Transactional}} không có tác dụng.

### Vì sao các phương án còn lại sai
- **Chạy trước constructor**: không thể, object phải được tạo ra trước thì mới có method để gọi.
- **Gọi lại mỗi lần getBean()**: singleton chỉ khởi tạo một lần, {{@PostConstruct}} chạy đúng một lần.
- **Proxy đã được tạo**: ngược lại, proxy được tạo sau (bước 5).

> Senior tip: logic khởi động cần transaction (warm cache từ DB, seed dữ liệu) nên đặt trong listener {{ApplicationReadyEvent}} hoặc {{ApplicationRunner}} của một bean khác, lúc đó mọi proxy đã sẵn sàng. Tránh việc nặng trong {{@PostConstruct}}: nó chặn startup và làm readiness probe trên Kubernetes fail.`
},
{
  id: 'qz-spring-010',
  topic: 'spring', level: 'senior',
  q: 'Trong Spring Boot 3, {{AService}} nhận {{BService}} qua constructor, còn {{BService}} cũng nhận {{AService}} qua constructor. Không có cấu hình gì thêm. Khi khởi động ứng dụng thì sao?',
  options: [
    'Spring tự giải quyết bằng cách tạo proxy trung gian cho một trong hai bean',
    'Ứng dụng chạy bình thường nhưng một trong hai field sẽ là null',
    'Ứng dụng không khởi động được, Spring báo lỗi vòng phụ thuộc (BeanCurrentlyInCreationException, kèm sơ đồ cycle)',
    'Spring tạo hai instance của mỗi bean để phá vòng'
  ],
  answer: 2,
  explain: `**Đáp án đúng: ứng dụng không khởi động được và báo lỗi circular dependency.**

### Vì sao đúng
Để tạo A, Spring phải gọi constructor của A, mà constructor cần B đã hoàn chỉnh; để tạo B lại cần A. Với constructor injection, không có thời điểm nào object "tồn tại nhưng chưa xong" để đưa ra trước, nên Spring không thể phá vòng. Spring ném {{BeanCurrentlyInCreationException}} và Spring Boot in báo cáo "The dependencies of some of the beans in the application context form a cycle" kèm sơ đồ.

Từ Spring Boot 2.6, ngay cả vòng phụ thuộc dùng field/setter injection (vốn Spring giải được bằng early reference) cũng **bị cấm mặc định** ({{spring.main.allow-circular-references=false}}).

### Vì sao các phương án còn lại sai
- **Tự tạo proxy trung gian**: Spring chỉ làm vậy khi bạn đánh dấu {{@Lazy}} lên tham số constructor; mặc định thì không.
- **Một field là null**: Spring không bao giờ âm thầm inject null cho dependency bắt buộc; nó fail fast.
- **Tạo hai instance**: singleton không bao giờ bị nhân đôi để phá vòng.

### Cách sửa
- Tốt nhất: tách phần dùng chung ra service thứ ba, hoặc dùng event ({{ApplicationEventPublisher}}) để đảo chiều phụ thuộc.
- Tạm thời: {{@Lazy}} trên một tham số constructor.

> Senior tip: vòng phụ thuộc là triệu chứng thiết kế (hai service cùng ôm một trách nhiệm). Khi review, đừng bật lại {{allow-circular-references=true}} cho "chạy được", đó là nợ kỹ thuật làm khó cả việc test lẫn tách module sau này.`
},
{
  id: 'qz-spring-011',
  topic: 'spring', level: 'senior',
  q: 'Thuộc tính {{spring.datasource.url}} được khai báo ở 4 nơi: {{application.yml}}, {{application-prod.yml}} (profile prod đang active), biến môi trường {{SPRING_DATASOURCE_URL}} và tham số dòng lệnh {{--spring.datasource.url=...}}. Giá trị nào được dùng?',
  options: [
    'Giá trị trong application-prod.yml vì profile-specific luôn ưu tiên cao nhất',
    'Giá trị trong application.yml vì nó được nạp đầu tiên',
    'Biến môi trường SPRING_DATASOURCE_URL vì môi trường OS luôn thắng',
    'Tham số dòng lệnh --spring.datasource.url'
  ],
  answer: 3,
  explain: `**Đáp án đúng: tham số dòng lệnh.**

### Vì sao đúng
Spring Boot xếp các {{PropertySource}} theo thứ tự ưu tiên, nguồn sau ghi đè nguồn trước. Rút gọn từ thấp đến cao:
~~~text
application.yml (trong jar)
application-{profile}.yml (trong jar)
application.yml / application-{profile}.yml bên ngoài jar
biến môi trường OS
Java system properties (-D...)
SPRING_APPLICATION_JSON
tham số dòng lệnh (--key=value)        <- cao nhất trong 4 nguồn của câu hỏi
(test: @TestPropertySource, @DynamicPropertySource còn cao hơn)
~~~
Biến {{SPRING_DATASOURCE_URL}} được map sang {{spring.datasource.url}} nhờ relaxed binding, nhưng vẫn thua tham số dòng lệnh.

### Vì sao các phương án còn lại sai
- **application-prod.yml cao nhất**: file profile chỉ thắng file không profile; mọi file config đều thua biến môi trường và dòng lệnh.
- **application.yml vì nạp đầu tiên**: nạp đầu tiên nghĩa là ưu tiên **thấp nhất**.
- **Biến môi trường luôn thắng**: thắng file config nhưng thua system properties và tham số dòng lệnh.

> Senior tip: khi debug "sao config không ăn", gọi {{/actuator/env/spring.datasource.url}} (cần expose endpoint env và chỉ bật ở môi trường an toàn) để xem giá trị cuối cùng và nó đến từ property source nào. Trên Kubernetes, quy ước tốt là để mặc định trong file, còn khác biệt theo môi trường đưa vào env/ConfigMap/Secret.`
},
{
  id: 'qz-spring-012',
  topic: 'spring', level: 'senior',
  q: 'Bạn khai báo một {{@Bean}} trả về {{new ObjectMapper()}} trong một class {{@Configuration}}. Sau đó các thuộc tính {{spring.jackson.*}} trong application.yml "không còn tác dụng". Vì sao?',
  options: [
    'Vì ObjectMapper tự tạo này thay thế bean của auto-configuration (điều kiện @ConditionalOnMissingBean), nên các cấu hình spring.jackson.* không còn được áp dụng lên nó',
    'Vì Spring Boot 3 đã bỏ hỗ trợ spring.jackson.* và bắt buộc cấu hình bằng code',
    'Vì có hai bean ObjectMapper và Spring chọn ngẫu nhiên một bean',
    'Vì spring.jackson.* chỉ áp dụng cho WebFlux, không áp dụng cho Spring MVC'
  ],
  answer: 0,
  explain: `**Đáp án đúng: auto-configuration "lùi lại" vì đã có bean ObjectMapper do bạn định nghĩa.**

### Vì sao đúng
{{JacksonAutoConfiguration}} khai báo bean ObjectMapper với {{@ConditionalOnMissingBean}}: chỉ tạo khi context **chưa có** ObjectMapper nào. Bean của Boot được build từ {{Jackson2ObjectMapperBuilder}}, và builder này mới là chỗ đọc {{spring.jackson.*}} (date format, naming strategy, module JavaTimeModule...). Khi bạn tự {{new ObjectMapper()}}, bean của Boot không được tạo và object của bạn không đi qua builder, nên mất toàn bộ cấu hình đó, kể cả module mặc định. Triệu chứng điển hình: {{LocalDateTime}} serialize thành mảng hoặc lỗi.

### Vì sao các phương án còn lại sai
- **Boot 3 bỏ spring.jackson.***: sai, các thuộc tính này vẫn được hỗ trợ đầy đủ trong Boot 3.x.
- **Chọn ngẫu nhiên giữa hai bean**: không có hai bean; bean của Boot không được tạo. Và Spring không bao giờ chọn ngẫu nhiên, có hai ứng viên thì báo lỗi {{NoUniqueBeanDefinitionException}} trừ khi có {{@Primary}}.
- **Chỉ cho WebFlux**: sai, nó áp dụng cho ObjectMapper dùng chung ở cả MVC và WebFlux.

### Cách đúng
~~~java
@Bean
Jackson2ObjectMapperBuilderCustomizer customizer() {
    // chỉ chỉnh thêm, giữ nguyên mọi cấu hình của Boot
    return b -> b.featuresToDisable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
}
~~~

> Senior tip: quy tắc chung với auto-configuration là **customize, đừng replace**. Hầu hết starter đều có Customizer hoặc thuộc tính. Muốn biết vì sao một auto-config bật/tắt, chạy app với {{--debug}} để in Condition Evaluation Report.`
},
{
  id: 'qz-spring-013',
  topic: 'spring', level: 'mid',
  q: 'Service dùng {{@Async}} để gửi email, dựa vào executor mặc định do Spring Boot 3 auto-config (không bật virtual threads). Giờ cao điểm có 5.000 lời gọi/giây, mỗi lần gửi mất 300 ms. Điều gì xảy ra?',
  options: [
    'Spring tự tăng số thread lên không giới hạn nên mọi email được gửi ngay',
    'Pool mặc định có 8 core thread và hàng đợi không giới hạn: task dồn ứ trong queue, độ trễ tăng dần và heap có thể bị đầy',
    'Khi pool đầy, @Async tự chuyển sang chạy đồng bộ trên thread của caller',
    'Mỗi lời gọi @Async tạo một platform thread mới rồi huỷ đi'
  ],
  answer: 1,
  explain: `**Đáp án đúng: 8 core thread + queue không giới hạn, task dồn ứ, latency và heap tăng.**

### Vì sao đúng
Boot auto-config một {{ThreadPoolTaskExecutor}} tên {{applicationTaskExecutor}} với mặc định: core size 8, queue capacity {{Integer.MAX_VALUE}}, max size {{Integer.MAX_VALUE}}. Với {{ThreadPoolExecutor}}, thread vượt core **chỉ được tạo khi queue đầy**, mà queue gần như không bao giờ đầy, nên thực tế luôn chỉ có 8 thread.

Tính nhanh: 8 thread / 0,3 s = khoảng 27 email/giây, trong khi đến 5.000/giây. Queue tăng gần 5.000 task mỗi giây, email gửi trễ hàng giờ, và mỗi task giữ tham chiếu tới dữ liệu nên heap phình dần tới OOM.

### Vì sao các phương án còn lại sai
- **Tự tăng thread không giới hạn**: max size lớn nhưng vô nghĩa khi queue không bao giờ đầy.
- **Tự chuyển sang chạy đồng bộ**: đó là hành vi của {{CallerRunsPolicy}}, chỉ xảy ra khi bạn tự cấu hình queue có giới hạn và policy đó.
- **Mỗi lời gọi một thread mới**: đó là {{SimpleAsyncTaskExecutor}}, executor Boot dùng khi bật {{spring.threads.virtual.enabled=true}} (với virtual thread), không phải mặc định.

### Cấu hình hợp lý
~~~yaml
spring.task.execution.pool:
  core-size: 16
  max-size: 64
  queue-capacity: 1000   # có giới hạn để còn backpressure
~~~

> Senior tip: việc gửi email/notification khối lượng lớn nên đi qua message queue (SQS, Kafka) thay vì {{@Async}} trong bộ nhớ: restart pod là mất toàn bộ task trong queue. Nếu vẫn dùng {{@Async}}, hãy expose metric {{executor.queued}} qua Micrometer và đặt alert.`
},
{
  id: 'qz-spring-014',
  topic: 'spring', level: 'lead',
  multi: true,
  q: 'Với Spring Boot 3 + Hibernate ({{JpaTransactionManager}}), đặt {{@Transactional(readOnly = true)}} trên method đọc dữ liệu mang lại tác dụng nào? (Chọn 2)',
  options: [
    'Isolation level tự động nâng lên SERIALIZABLE để đọc nhất quán',
    'Hibernate không dirty-check và không flush khi kết thúc (session ở chế độ read-only, flush mode MANUAL), giảm CPU và bộ nhớ snapshot',
    'Mọi query trong method tự động được lưu vào second-level cache',
    'Method có thể chạy song song mà không cần connection từ pool',
    'Connection JDBC được đánh dấu read-only, cho phép driver/DB tối ưu hoặc cho routing datasource chuyển sang read replica'
  ],
  answer: [1, 4],
  explain: `**Đáp án đúng: Hibernate bỏ dirty checking/flush; connection được đánh dấu read-only (có thể route sang replica).**

### Vì sao đúng
- Khi transaction là read-only, {{HibernateJpaDialect}} đặt session sang default read-only và flush mode MANUAL. Entity load ra không cần giữ bản snapshot để so sánh, khi commit không có bước dirty checking duyệt qua từng entity. Với method đọc hàng nghìn entity, tiết kiệm đáng kể CPU và heap.
- Spring gọi {{Connection.setReadOnly(true)}}. Driver có thể tối ưu (PostgreSQL JDBC chuyển transaction sang {{READ ONLY}}), và một {{AbstractRoutingDataSource}} có thể dựa vào {{TransactionSynchronizationManager.isCurrentTransactionReadOnly()}} để chọn replica.

### Vì sao các phương án còn lại sai
- **Nâng lên SERIALIZABLE**: readOnly không đổi isolation; muốn thì phải đặt {{isolation}} riêng.
- **Tự dùng second-level cache**: cache L2 và query cache phải bật và cấu hình riêng cho từng entity/query.
- **Không cần connection**: transaction read-only vẫn lấy một connection từ pool và giữ nó tới hết method.

> Senior tip: pattern phổ biến là đặt {{@Transactional(readOnly = true)}} ở mức class service, rồi ghi đè {{@Transactional}} trên các method ghi. Khi dùng routing sang replica, nhớ replication lag: luồng "ghi xong đọc lại ngay" phải đọc từ primary, nếu không người dùng thấy dữ liệu cũ.`
},
{
  id: 'qz-spring-015',
  topic: 'spring', level: 'mid',
  q: `Trong method {{@Transactional}} tạo đơn hàng, code gọi {{publisher.publishEvent(new OrderCreated(id))}}. Listener như sau. Phát biểu nào đúng?
~~~java
@TransactionalEventListener
public void sendEmail(OrderCreated e) { mailClient.send(e.id()); }
~~~`,
  options: [
    'Listener chạy ngay khi publishEvent được gọi, trước khi transaction commit',
    'Listener chạy cả khi transaction rollback, để báo lỗi cho khách',
    'Listener chỉ chạy sau khi transaction commit thành công (phase mặc định AFTER_COMMIT); nếu rollback thì email không được gửi',
    'Listener chạy trong cùng transaction nên nếu gửi mail lỗi, đơn hàng sẽ bị rollback'
  ],
  answer: 2,
  explain: `**Đáp án đúng: listener chỉ chạy sau khi commit thành công (AFTER_COMMIT).**

### Vì sao đúng
{{@TransactionalEventListener}} không gọi listener ngay. Spring đăng ký một {{TransactionSynchronization}} gắn với transaction hiện tại; phase mặc định là {{AFTER_COMMIT}}, nên listener chỉ chạy khi commit thành công. Đây chính là cách tránh lỗi kinh điển "gửi email xác nhận cho đơn hàng rồi transaction lại rollback".

### Vì sao các phương án còn lại sai
- **Chạy ngay khi publish**: đó là hành vi của {{@EventListener}} thường (đồng bộ, trong transaction).
- **Chạy cả khi rollback**: chỉ khi khai báo {{phase = AFTER_ROLLBACK}} hoặc {{AFTER_COMPLETION}}.
- **Lỗi mail rollback đơn hàng**: lúc listener chạy, transaction đã commit xong; exception của listener không thể rollback dữ liệu nữa.

### Bẫy cần nhớ
- Nếu publish khi **không có transaction**, listener mặc định bị bỏ qua (trừ khi {{fallbackExecution = true}}).
- Trong AFTER_COMMIT, ghi DB thêm sẽ không được commit nếu không mở transaction mới ({{REQUIRES_NEW}}).

> Senior tip: AFTER_COMMIT vẫn có khe hở: commit xong mà pod chết trước khi gửi mail thì event mất. Khi event bắt buộc phải tới nơi (thanh toán, tồn kho), dùng **transactional outbox**: ghi event vào bảng outbox trong cùng transaction, một relay (polling hoặc Debezium CDC) đẩy sang broker.`
},
{
  id: 'qz-spring-016',
  topic: 'spring', level: 'senior',
  q: 'Bạn thêm {{spring-boot-starter-actuator}} vào ứng dụng Spring Boot 3 và không cấu hình gì thêm. Những endpoint nào truy cập được qua HTTP?',
  options: [
    'Tất cả endpoint: env, beans, heapdump, metrics... vì actuator dành cho vận hành',
    'health và info',
    'Không endpoint nào, phải bật thủ công từng cái',
    'Chỉ /actuator/health (và trang index /actuator liệt kê nó)'
  ],
  answer: 3,
  explain: `**Đáp án đúng: chỉ health được expose qua HTTP.**

### Vì sao đúng
Actuator tách hai khái niệm: endpoint **enabled** (tồn tại) và endpoint **exposed** (truy cập được qua web hay JMX). Mặc định, hầu hết endpoint đều enabled, nhưng qua HTTP chỉ expose {{health}} ({{management.endpoints.web.exposure.include=health}}). Muốn thêm phải khai báo, ví dụ:
~~~yaml
management.endpoints.web.exposure.include: health,info,prometheus
~~~

### Vì sao các phương án còn lại sai
- **Tất cả endpoint**: nếu vậy {{/actuator/env}} và {{/actuator/heapdump}} sẽ lộ secret và dữ liệu trong bộ nhớ, rủi ro bảo mật nghiêm trọng; Boot cố ý không làm thế.
- **health và info**: đây là mặc định ở Boot 2.0 đến 2.4; từ 2.5 {{info}} đã bị bỏ khỏi danh sách expose mặc định.
- **Không có endpoint nào**: health có sẵn để phục vụ load balancer và Kubernetes probe.

> Senior tip: tách actuator sang cổng riêng ({{management.server.port=8081}}) và không mở cổng đó ra internet. Trên Kubernetes dùng {{/actuator/health/liveness}} và {{/actuator/health/readiness}} (tự bật khi chạy trên k8s); đừng nhét kiểm tra DB vào liveness, nếu không DB chậm sẽ khiến k8s restart hàng loạt pod.`
},
{
  id: 'qz-spring-017',
  topic: 'spring', level: 'lead',
  q: 'Ứng dụng Spring Boot 3 chạy trên Kubernetes, đã đặt {{server.shutdown=graceful}}. Khi pod nhận SIGTERM trong lúc đang xử lý request, điều gì xảy ra?',
  options: [
    'Web server ngừng nhận request mới, chờ các request đang chạy xử lý xong trong tối đa spring.lifecycle.timeout-per-shutdown-phase (mặc định 30 giây), rồi mới đóng context',
    'JVM dừng ngay lập tức, các request đang chạy bị cắt',
    'Spring chờ vô thời hạn tới khi mọi request xong, bất kể Kubernetes',
    'Spring chuyển các request đang chạy sang pod khác'
  ],
  answer: 0,
  explain: `**Đáp án đúng: ngừng nhận request mới, chờ request đang chạy tối đa timeout-per-shutdown-phase (30 giây mặc định), rồi đóng context.**

### Vì sao đúng
SIGTERM kích hoạt shutdown hook của JVM, Spring đóng {{ApplicationContext}}. Với graceful shutdown, web server (Tomcat, Jetty, Undertow, Netty) ngừng nhận kết nối mới, sau đó chờ request đang xử lý. Phase này bị giới hạn bởi {{spring.lifecycle.timeout-per-shutdown-phase}}, quá hạn thì tiếp tục đóng các bean (connection pool, Kafka consumer...).

### Vì sao các phương án còn lại sai
- **Dừng ngay lập tức**: chỉ xảy ra với SIGKILL (kill -9), hoặc khi Kubernetes hết {{terminationGracePeriodSeconds}} (mặc định 30 giây) và gửi SIGKILL.
- **Chờ vô thời hạn**: có timeout của Spring, và trên hết là grace period của Kubernetes.
- **Chuyển request sang pod khác**: request đang xử lý không thể "di chuyển"; việc định tuyến request **mới** sang pod khác là việc của Service/Ingress.

### Bẫy thực tế
Kubernetes gỡ pod khỏi Endpoints **song song** với việc gửi SIGTERM, nên vài giây đầu vẫn có request mới bay tới pod đang tắt và nhận lỗi. Cách xử lý: thêm {{preStop}} sleep 5–10 giây, và đặt {{terminationGracePeriodSeconds}} lớn hơn tổng preStop + timeout của Spring.

> Senior tip: với Kafka consumer hay job nền, graceful shutdown của web server không đủ; hãy kiểm tra listener container cũng dừng đúng cách (commit offset xong) trong cùng khung thời gian, nếu không mỗi lần deploy sẽ có message bị xử lý lại.`
},
{
  id: 'qz-spring-018',
  topic: 'spring', level: 'senior',
  multi: true,
  q: 'Khi review code, bạn đề xuất chuyển từ field injection ({{@Autowired private X x;}}) sang constructor injection. Lợi ích nào là đúng? (Chọn 2)',
  options: [
    'Bean được khởi tạo lazy nên ứng dụng khởi động nhanh hơn',
    'Dependency có thể khai báo final, object luôn ở trạng thái đầy đủ ngay sau khi tạo',
    'Constructor bắt buộc phải gắn @Autowired, giúp code rõ ràng hơn',
    'Giúp Spring giải quyết được vòng phụ thuộc giữa các bean',
    'Unit test có thể tạo object bằng new và truyền mock vào mà không cần Spring hay reflection'
  ],
  answer: [1, 4],
  explain: `**Đáp án đúng: dependency final, object luôn đầy đủ; unit test dễ dàng bằng new + mock.**

### Vì sao đúng
- Constructor injection cho phép field {{final}}: không thể quên inject, không thể bị gán lại, và object không bao giờ tồn tại ở trạng thái "thiếu dependency".
- Test thuần không cần Spring context:
~~~java
var service = new OrderService(mock(OrderRepository.class), fixedClock);
~~~
Với field injection, bạn phải dùng {{@InjectMocks}} hoặc reflection để nhét mock vào field private.

### Vì sao các phương án còn lại sai
- **Khởi tạo lazy**: kiểu injection không ảnh hưởng thời điểm tạo bean; lazy là {{@Lazy}} hoặc {{spring.main.lazy-initialization}}.
- **Bắt buộc @Autowired**: từ Spring 4.3, class có **một** constructor thì không cần {{@Autowired}}.
- **Giải quyết vòng phụ thuộc**: ngược lại, constructor injection làm vòng phụ thuộc lộ ra ngay lúc khởi động (không thể giải), đó là ưu điểm "fail fast" chứ không phải giải quyết.

> Senior tip: constructor có quá 5–6 tham số là tín hiệu class đang làm quá nhiều việc. Field injection che giấu tín hiệu đó, constructor injection làm nó "đau mắt" ngay, đây là lý do thực sự để ưu tiên constructor injection.`
},
{
  id: 'qz-spring-019',
  topic: 'spring', level: 'lead',
  q: 'Test {{@WebMvcTest(OrderController.class)}} fail ngay khi load context với lỗi "No qualifying bean of type OrderService". {{OrderController}} nhận {{OrderService}} qua constructor. Nguyên nhân và cách sửa đúng?',
  options: [
    'Phải dùng @SpringBootTest vì @WebMvcTest không hỗ trợ controller có constructor injection',
    '@WebMvcTest chỉ nạp các thành phần web (controller, advice, filter, converter...), không nạp @Service; cần cung cấp mock bằng @MockitoBean (Spring 6.2+) hoặc @MockBean',
    'OrderService thiếu @Component nên Spring không quét được, kể cả khi chạy thật',
    'Cần thêm @ComponentScan vào class test để quét toàn bộ package'
  ],
  answer: 1,
  explain: `**Đáp án đúng: @WebMvcTest là test slice chỉ nạp tầng web, nên phải mock OrderService.**

### Vì sao đúng
Test slice tạo một context **thu nhỏ**: với {{@WebMvcTest}} chỉ có {{@Controller}}, {{@ControllerAdvice}}, {{Filter}}, {{WebMvcConfigurer}}, converter, Jackson... và {{MockMvc}}. Bean {{@Service}}, {{@Repository}} bị loại có chủ đích, để test chạy nhanh và chỉ kiểm tra mapping, validation, serialization, status code.
~~~java
@WebMvcTest(OrderController.class)
class OrderControllerTest {
    @Autowired MockMvc mvc;
    @MockitoBean OrderService orderService; // Spring Framework 6.2+ (Boot 3.4+)
}
~~~
{{@MockBean}} của Boot vẫn chạy nhưng đã deprecated từ Boot 3.4.

### Vì sao các phương án còn lại sai
- **Không hỗ trợ constructor injection**: sai, constructor injection hoạt động bình thường, chỉ thiếu bean.
- **Thiếu @Component**: lỗi chỉ xảy ra trong test slice, app thật vẫn chạy được, nên không phải do thiếu annotation.
- **Thêm @ComponentScan**: phá đi mục đích của slice (nạp cả service, repository, rồi lại đòi DataSource), test chậm và giòn.

> Senior tip: kim tự tháp test cho Spring: nhiều unit test thuần (không context), một lớp slice test ({{@WebMvcTest}}, {{@DataJpaTest}} + Testcontainers), và ít {{@SpringBootTest}}. Mỗi tổ hợp {{@MockitoBean}} khác nhau tạo ra một context cache riêng, nên thống nhất bộ mock để context được tái sử dụng giữa các test.`
},
{
  id: 'qz-spring-020',
  topic: 'spring', level: 'lead',
  multi: true,
  q: 'Service có hai method {{@Scheduled}}: {{syncInventory()}} (fixedRate 1 phút, đôi khi chạy 5 phút) và {{sendReminders()}} (cron mỗi phút). Ứng dụng chạy 3 pod, Spring Boot 3, không cấu hình scheduler. Phát biểu nào đúng? (Chọn 2)',
  options: [
    'Spring tự bầu một pod làm leader nên mỗi job chỉ chạy trên một pod',
    'Mỗi job chạy trên cả 3 pod, nên reminder có thể bị gửi 3 lần nếu không có distributed lock (ví dụ ShedLock)',
    'Khi syncInventory() chạy 5 phút, Spring chạy chồng thêm 4 lần syncInventory() song song để giữ đúng nhịp 1 phút',
    'Scheduler mặc định chỉ có 1 thread, nên trong lúc syncInventory() chạy lâu thì sendReminders() bị trễ theo',
    'Mỗi method @Scheduled tự có một thread riêng nên chúng không bao giờ ảnh hưởng nhau'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: job chạy trên mọi pod; scheduler mặc định 1 thread nên job chậm làm trễ job khác.**

### Vì sao đúng
- {{@Scheduled}} hoàn toàn cục bộ trong JVM. 3 pod nghĩa là 3 scheduler độc lập, mỗi job chạy 3 lần. Cần distributed lock (ShedLock dựa trên bảng DB hoặc Redis), hoặc chuyển job sang một nơi chạy duy nhất (Kubernetes CronJob, worker riêng).
- Boot auto-config {{ThreadPoolTaskScheduler}} với {{spring.task.scheduling.pool.size=1}}. Mọi job xếp hàng trên một thread duy nhất, nên {{syncInventory()}} chạy 5 phút sẽ chặn {{sendReminders()}} suốt 5 phút đó.

### Vì sao các phương án còn lại sai
- **Tự bầu leader**: Spring core không có leader election (Spring Integration có, nhưng phải tự cấu hình).
- **Chạy chồng song song**: với fixedRate, một task không chạy chồng lên chính nó; lần chạy kế tiếp chỉ bắt đầu (muộn) sau khi lần trước xong.
- **Mỗi method một thread riêng**: sai, mặc định chỉ có 1 thread dùng chung.

~~~yaml
spring.task.scheduling.pool.size: 4   # cho các job không chặn nhau
~~~

> Senior tip: với job quan trọng, ngoài lock còn cần **idempotency** (đánh dấu reminder đã gửi trong DB) vì lock có TTL: job chạy lâu hơn {{lockAtMostFor}} thì pod khác vẫn có thể chạy chồng. Thêm metric thời gian chạy và lần chạy thành công cuối cùng để biết job "chết im lặng".`
},
{
  id: 'qz-jpa-007',
  topic: 'jpa', level: 'senior',
  q: `Entity {{Order}} dùng id SEQUENCE, đã tồn tại trong DB. Method sau sinh ra bao nhiêu câu SQL (bỏ qua câu lấy sequence)?
~~~java
@Transactional
public void addNote(Long id) {
    Order o = orderRepo.findById(id).orElseThrow();
    o.setNote("Giao giờ hành chính");
    orderRepo.save(o);
}
~~~`,
  options: [
    '3 câu: SELECT, SELECT (do save gọi merge), UPDATE',
    '1 câu: chỉ UPDATE, vì findById lấy từ cache',
    '2 câu: một SELECT khi findById và một UPDATE khi flush lúc commit',
    '2 câu: SELECT và UPDATE ngay tại dòng save()'
  ],
  answer: 2,
  explain: `**Đáp án đúng: 2 câu, SELECT khi findById và UPDATE khi flush lúc commit.**

### Vì sao đúng
1. {{findById}} gọi {{em.find}}: persistence context chưa có entity nên chạy SELECT, entity trở thành **managed** và Hibernate giữ một snapshot.
2. {{setNote}} chỉ đổi field trong bộ nhớ.
3. {{save(o)}}: {{SimpleJpaRepository}} thấy entity không mới nên gọi {{em.merge(o)}}. Vì {{o}} đang managed, merge chỉ trả về chính nó, **không** query gì thêm.
4. Khi commit, Hibernate flush: dirty checking so sánh với snapshot, thấy {{note}} đổi nên sinh một UPDATE.

### Vì sao các phương án còn lại sai
- **3 câu (merge thêm SELECT)**: merge chỉ SELECT khi entity **detached** và chưa có trong persistence context.
- **1 câu (lấy từ cache)**: persistence context trống lúc đầu; cache L2 không bật mặc định.
- **UPDATE ngay tại save()**: save không flush; UPDATE chỉ chạy khi flush (lúc commit hoặc trước một query cần dữ liệu mới).

> Senior tip: {{save()}} trên entity managed là thừa, xoá đi code vẫn chạy y hệt nhờ dirty checking. Bật {{spring.jpa.properties.hibernate.generate_statistics=true}} ở môi trường dev hoặc dùng datasource-proxy để assert số query trong integration test: đây là cách bắt N+1 và query thừa trước khi lên production.`
},
{
  id: 'qz-jpa-008',
  topic: 'jpa', level: 'senior',
  q: 'Khi thêm một {{OrderItem}} cho đơn hàng có id đã biết, bạn chỉ cần gán khoá ngoại, không cần dữ liệu của {{Order}}. Cách nào tránh được câu SELECT order không cần thiết?',
  options: [
    'orderRepo.findById(orderId).get(), vì Hibernate tự bỏ SELECT khi thấy chỉ dùng id',
    'Tạo new Order(), setId(orderId) rồi gán vào item và gọi save(order) trước',
    'Dùng native query INSERT cho mọi trường hợp',
    'item.setOrder(orderRepo.getReferenceById(orderId)), vì nó trả về proxy chỉ chứa id, không chạy SELECT'
  ],
  answer: 3,
  explain: `**Đáp án đúng: getReferenceById (em.getReference) trả về proxy chưa khởi tạo, không chạy SELECT.**

### Vì sao đúng
{{getReferenceById}} gọi {{EntityManager.getReference}}: Hibernate tạo một proxy chỉ biết id. Khi gán vào {{item.setOrder(...)}} rồi persist item, Hibernate chỉ cần id để ghi cột {{order_id}}, nên chỉ có một câu INSERT. Proxy chỉ chạy SELECT khi bạn gọi getter khác id.

### Vì sao các phương án còn lại sai
- **findById**: luôn chạy SELECT (nếu chưa có trong persistence context), Hibernate không suy luận "chỉ cần id".
- **new Order() + setId + save**: object mới với id có sẵn bị coi là detached, save sẽ merge, tức là SELECT rồi có thể UPDATE đè các cột khác thành null. Rất nguy hiểm.
- **Native INSERT cho mọi trường hợp**: được nhưng bỏ qua lifecycle, cascade, persistence context; dùng dao mổ trâu cho một việc mà JPA đã hỗ trợ sẵn.

### Pitfall
Nếu id không tồn tại, getReference không báo lỗi ngay; lỗi xuất hiện lúc flush (vi phạm FK) hoặc lúc truy cập proxy ({{EntityNotFoundException}}). Proxy dùng ngoài transaction thì gặp {{LazyInitializationException}}.

> Senior tip: trong batch import hàng triệu dòng con, đổi findById sang getReference có thể cắt một nửa số round-trip tới DB. Đây là tối ưu đơn giản nhưng hay bị bỏ qua khi review.`
},
{
  id: 'qz-jpa-009',
  topic: 'jpa', level: 'senior',
  multi: true,
  q: 'Theo đặc tả JPA, phát biểu nào về FetchType mặc định là đúng? (Chọn 2)',
  options: [
    '@ManyToOne mặc định EAGER',
    '@OneToOne mặc định LAZY',
    '@ElementCollection mặc định EAGER',
    '@OneToMany mặc định LAZY',
    'Mọi association đều mặc định LAZY'
  ],
  answer: [0, 3],
  explain: `**Đáp án đúng: @ManyToOne mặc định EAGER; @OneToMany mặc định LAZY.**

### Vì sao đúng
Quy tắc dễ nhớ của đặc tả JPA: **phía "to-one" mặc định EAGER, phía "to-many" mặc định LAZY**.

| Annotation | Mặc định |
|---|---|
| @ManyToOne, @OneToOne | EAGER |
| @OneToMany, @ManyToMany, @ElementCollection | LAZY |

### Vì sao các phương án còn lại sai
- **@OneToOne LAZY**: sai, nó là to-one nên EAGER.
- **@ElementCollection EAGER**: sai, nó là collection nên LAZY.
- **Mọi association LAZY**: sai, to-one là EAGER. Đây là hiểu lầm gây ra nhiều N+1 ẩn nhất.

### Vì sao quan trọng
EAGER trên {{@ManyToOne}} nghĩa là query JPQL {{select i from OrderItem i}} trả về 100 item sẽ kéo theo tới 100 câu SELECT order (nếu order khác nhau), vì JPQL không tự JOIN cho association EAGER mà Hibernate phải load bù sau đó.

~~~java
@ManyToOne(fetch = FetchType.LAZY) // nên khai báo tường minh
private Order order;
~~~

> Senior tip: quy ước an toàn ở hầu hết dự án lớn là **mọi association đều LAZY**, rồi fetch đúng thứ cần cho từng use case bằng {{JOIN FETCH}} hoặc {{@EntityGraph}}. Lưu ý {{@OneToOne}} phía không sở hữu (mappedBy) thường vẫn bị load ngay dù khai báo LAZY, vì Hibernate cần biết có null hay không.`
},
{
  id: 'qz-jpa-010',
  topic: 'jpa', level: 'senior',
  q: 'Repository có {{@Query("select o from Order o join fetch o.items")}} kèm tham số {{Pageable}} (page size 20). Bảng có 200.000 order. Hibernate 6 xử lý thế nào?',
  options: [
    'Hibernate log cảnh báo HHH90003004 (firstResult/maxResults specified with collection fetch; applying in memory): nó tải toàn bộ kết quả rồi cắt trang trong bộ nhớ',
    'Hibernate thêm LIMIT 20 vào SQL nên trả về đúng 20 order với đầy đủ items',
    'Hibernate ném exception ngay khi khởi động ứng dụng',
    'Hibernate tự chuyển thành hai query: lấy id phân trang trước rồi fetch items'
  ],
  answer: 0,
  explain: `**Đáp án đúng: Hibernate cảnh báo HHH90003004 và phân trang trong bộ nhớ.**

### Vì sao đúng
JOIN FETCH collection tạo ra **mỗi dòng cho một item**, không phải cho một order. Nếu Hibernate đặt LIMIT 20 vào SQL, nó sẽ cắt ngang giữa các item của một order, trả về order thiếu items. Vì vậy Hibernate bỏ LIMIT khỏi SQL, tải **toàn bộ** kết quả join (200.000 order nhân số item) vào bộ nhớ, rồi mới lấy 20 order. Dữ liệu đúng nhưng chậm và có thể gây OOM.

### Vì sao các phương án còn lại sai
- **Thêm LIMIT 20 vào SQL**: chính là điều Hibernate tránh làm vì sẽ cho kết quả sai.
- **Ném exception khi khởi động**: chỉ khi bật {{hibernate.query.fail_on_pagination_over_collection_fetch=true}}, và lúc đó lỗi xảy ra khi chạy query, không phải lúc khởi động. Nên bật cờ này để biến cảnh báo thành lỗi.
- **Tự tách hai query**: Hibernate không tự làm; bạn phải tự viết.

### Cách đúng: hai bước
~~~java
Page<Long> ids = repo.findIds(pageable);               // select o.id ... order by ... (có LIMIT)
List<Order> orders = repo.findWithItems(ids.getContent()); // join fetch ... where o.id in :ids
~~~
Hoặc dùng {{@BatchSize}}/{{hibernate.default_batch_fetch_size}} để load items theo lô.

> Senior tip: grep log production theo mã HHH90003004 (Hibernate 5 là HHH000104), đây là "quả bom hẹn giờ" thường chỉ nổ khi bảng đủ lớn.`
},
{
  id: 'qz-jpa-011',
  topic: 'jpa', level: 'mid',
  q: 'Entity {{Post}} có hai collection {{List<Comment> comments}} và {{List<Tag> tags}}. Query {{select p from Post p join fetch p.comments join fetch p.tags}} ném exception ngay khi chạy. Đó là gì và vì sao?',
  options: [
    'LazyInitializationException vì fetch hai collection cần hai transaction',
    'MultipleBagFetchException: Hibernate không cho fetch đồng thời nhiều "bag" (List không có index) vì tích Descartes làm nhân bản phần tử không phân biệt được',
    'NonUniqueResultException vì kết quả có nhiều dòng trùng Post',
    'QuerySyntaxException vì JPQL chỉ cho phép một JOIN FETCH mỗi query'
  ],
  answer: 1,
  explain: `**Đáp án đúng: MultipleBagFetchException.**

### Vì sao đúng
{{List}} không có {{@OrderColumn}} được Hibernate ánh xạ thành **bag** (cho phép trùng, không có vị trí). Fetch hai collection cùng lúc tạo tích Descartes: post có 10 comment và 5 tag sinh ra 50 dòng. Với bag, Hibernate không thể biết comment xuất hiện 5 lần là do join hay do dữ liệu thật trùng lặp, nên nó từ chối ngay.

### Vì sao các phương án còn lại sai
- **LazyInitializationException**: chỉ xảy ra khi truy cập lazy ngoài session, không liên quan.
- **NonUniqueResultException**: xảy ra khi gọi getSingleResult mà có nhiều kết quả; ở đây lỗi xảy ra trước đó.
- **Chỉ một JOIN FETCH**: sai, JPQL cho phép nhiều JOIN FETCH (ví dụ fetch nhiều to-one hoặc to-one + một collection).

### Cách sửa
1. **Fetch từng collection bằng query riêng** (khuyến nghị): query 1 fetch comments, query 2 fetch tags cho cùng danh sách post; persistence context tự ghép.
2. Đổi sang {{Set}}: hết exception nhưng **vẫn** tích Descartes 50 dòng, với dữ liệu lớn sẽ cực chậm.

> Senior tip: đổi List sang Set chỉ để "hết lỗi" là cách sửa sai phổ biến nhất. 1.000 post x 50 comment x 20 tag = 1 triệu dòng trả về từ DB. Hai query riêng chỉ trả về 70.000 dòng.`
},
{
  id: 'qz-jpa-012',
  topic: 'jpa', level: 'mid',
  q: `Entity dùng id tự sinh và tự viết {{equals/hashCode}} dựa trên {{id}}. Kết quả của dòng cuối là gì?
~~~java
Set<Item> set = new HashSet<>();
Item item = new Item("Bút");   // id = null
set.add(item);
em.persist(item);              // id được gán, ví dụ 101
em.flush();
System.out.println(set.contains(item));
~~~`,
  options: [
    'true, vì là cùng một object',
    'Ném NullPointerException tại set.add vì id null',
    'false, vì hashCode đổi sau khi id được gán nên HashSet tìm sai bucket',
    'true, vì Hibernate tự rehash các collection chứa entity khi persist'
  ],
  answer: 2,
  explain: `**Đáp án đúng: false.**

### Vì sao đúng
Lúc {{add}}, hashCode tính từ id null (ví dụ {{Objects.hashCode(null) = 0}}), object nằm ở bucket ứng với 0. Sau persist, id = 101 nên hashCode thay đổi. {{contains}} tính hashCode mới, nhìn vào bucket khác, không thấy gì, trả về false, dù object vẫn nằm trong set. Đây là vi phạm hợp đồng: hashCode của object trong HashSet không được đổi.

### Vì sao các phương án còn lại sai
- **true vì cùng object**: HashSet kiểm tra hashCode (bucket) trước khi so sánh equals/==, nên bucket sai là không tìm thấy.
- **NullPointerException**: {{Objects.hashCode(null)}} trả 0, {{Objects.equals}} xử lý null an toàn; không ném NPE (trừ khi bạn gọi id.hashCode() trực tiếp).
- **Hibernate rehash**: Hibernate không đụng tới HashSet tự tạo của bạn.

### Cách viết an toàn
~~~java
@Override public boolean equals(Object o) {
    if (this == o) return true;
    if (!(o instanceof Item other)) return false;
    return id != null && id.equals(other.getId());   // entity mới không bằng nhau
}
@Override public int hashCode() { return getClass().hashCode(); } // hằng số, không đổi
~~~
Hoặc dùng natural/business key bất biến (mã SKU, UUID tự sinh trong constructor).

> Senior tip: bug này hay xuất hiện với {{@OneToMany Set<Item>}} có cascade: thêm item mới vào set, save, rồi {{remove(item)}} không xoá được. Lưu ý dùng {{getClass()}} có thể sai khi so với Hibernate proxy, nên nhiều team so {{Hibernate.getClass(this)}}.`
},
{
  id: 'qz-jpa-013',
  topic: 'jpa', level: 'senior',
  q: '{{Order}} có {{@OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true) List<OrderItem> items}}. Trong transaction, code gọi {{order.getItems().remove(item)}} rồi commit. Điều gì xảy ra với dòng order_item tương ứng?',
  options: [
    'Không có gì xảy ra vì không gọi itemRepo.delete',
    'Cột order_id của dòng đó được set NULL',
    'Ném exception vì không được sửa collection của entity managed',
    'Hibernate sinh câu DELETE cho dòng order_item đó khi flush'
  ],
  answer: 3,
  explain: `**Đáp án đúng: Hibernate DELETE dòng order_item khi flush.**

### Vì sao đúng
{{orphanRemoval = true}} nghĩa là: con bị gỡ khỏi collection của cha là "mồ côi" và phải bị xoá. Khi flush, Hibernate so collection với snapshot, thấy item biến mất nên lên lịch DELETE item đó.

So sánh:
| Cấu hình | remove khỏi collection | xoá cha |
|---|---|---|
| cascade REMOVE (không orphanRemoval) | không làm gì | xoá cả con |
| orphanRemoval = true | DELETE con | xoá cả con |

### Vì sao các phương án còn lại sai
- **Không có gì xảy ra**: đúng nếu **không** có orphanRemoval, vì phía sở hữu (owning side) là {{OrderItem.order}}; chỉ sửa collection phía mappedBy thì Hibernate không cập nhật gì.
- **Set order_id = NULL**: hành vi của @OneToMany **một chiều** có join column (không mappedBy, không orphanRemoval), không phải ở đây.
- **Ném exception**: sửa collection của entity managed là hoàn toàn hợp lệ. (Chỉ có lỗi khi bạn **gán** collection mới bằng setItems(new ArrayList()) với orphanRemoval, Hibernate báo "A collection with cascade=all-delete-orphan was no longer referenced".)

> Senior tip: orphanRemoval chỉ dùng cho quan hệ **composition** thật sự (item không tồn tại ngoài order). Đừng dùng cho quan hệ có thể chuyển cha, ví dụ nhân viên chuyển phòng ban, vì "gỡ khỏi phòng cũ" sẽ xoá luôn nhân viên.`
},
{
  id: 'qz-jpa-014',
  topic: 'jpa', level: 'lead',
  q: `Quan hệ hai chiều: {{Order.items}} là {{@OneToMany(mappedBy = "order", cascade = CascadeType.ALL)}}, còn {{OrderItem.order}} là {{@ManyToOne}}. Code sau lưu gì vào cột order_item.order_id?
~~~java
Order order = new Order();
OrderItem item = new OrderItem("SKU-1");
order.getItems().add(item);   // không gọi item.setOrder(order)
orderRepo.save(order);
~~~`,
  options: [
    'NULL (hoặc lỗi nếu cột NOT NULL), vì phía sở hữu quan hệ là OrderItem.order mà field đó không được gán',
    'id của order, vì Hibernate tự đồng bộ hai phía của quan hệ',
    'Item không được lưu vì cascade chỉ áp dụng khi gọi itemRepo.save',
    'Hibernate ném exception vì quan hệ hai chiều bị lệch'
  ],
  answer: 0,
  explain: `**Đáp án đúng: order_id là NULL (hoặc lỗi constraint nếu NOT NULL).**

### Vì sao đúng
Trong quan hệ hai chiều, chỉ **owning side** (phía không có mappedBy, ở đây là {{OrderItem.order}}) quyết định giá trị khoá ngoại. Phía {{mappedBy}} chỉ là "gương" để đọc. Cascade ALL khiến item được persist cùng order, nhưng khi ghi cột order_id, Hibernate đọc {{item.getOrder()}}, thấy null, nên ghi NULL.

### Vì sao các phương án còn lại sai
- **Tự đồng bộ hai phía**: Hibernate không làm (trừ khi bật bytecode enhancement với association management, ít dùng). Đồng bộ là trách nhiệm của code.
- **Item không được lưu**: cascade ALL từ order sang items vẫn persist item.
- **Ném exception vì lệch**: Hibernate không kiểm tra tính nhất quán hai phía.

### Cách đúng: helper method
~~~java
public void addItem(OrderItem item) {
    items.add(item);
    item.setOrder(this);   // cập nhật owning side
}
~~~

> Senior tip: luôn khai báo order_id NOT NULL ở DB (migration Flyway/Liquibase) để bug kiểu này nổ ngay lúc test thay vì âm thầm sinh dữ liệu mồ côi trên production.`
},
{
  id: 'qz-jpa-015',
  topic: 'jpa', level: 'lead',
  multi: true,
  q: 'Job import 1 triệu dòng CSV vào bảng {{product}} bằng Spring Data JPA chạy rất chậm và cuối cùng OutOfMemoryError. Những thay đổi nào giải quyết đúng vấn đề? (Chọn 3)',
  options: [
    'Bật hibernate.jdbc.batch_size (ví dụ 50) và hibernate.order_inserts=true',
    'Gọi saveAndFlush() cho từng entity để giải phóng bộ nhớ ngay',
    'Cứ mỗi batch thì gọi em.flush() rồi em.clear() để persistence context không phình ra',
    'Dùng id GenerationType.SEQUENCE (với allocationSize phù hợp) thay vì IDENTITY',
    'Đổi mọi association sang FetchType.EAGER để giảm số query'
  ],
  answer: [0, 2, 3],
  explain: `**Đáp án đúng: bật JDBC batching; flush + clear theo lô; dùng SEQUENCE thay vì IDENTITY.**

### Vì sao đúng
- **OOM**: persistence context giữ mọi entity đã persist (kèm snapshot) tới hết transaction. 1 triệu entity nằm trong heap, dirty checking lúc flush duyệt cả 1 triệu. {{flush()}} + {{clear()}} mỗi 50–1000 dòng giữ bộ nhớ ổn định.
- **Chậm**: không batching thì mỗi INSERT là một round-trip. {{batch_size}} gom nhiều INSERT vào một lần gửi; {{order_inserts}} sắp xếp để INSERT cùng bảng đứng cạnh nhau, tăng hiệu quả batch.
- **IDENTITY phá batching**: Hibernate phải INSERT ngay để lấy id. SEQUENCE với pooled optimizer ({{allocationSize = 50}}) lấy 50 id bằng một lần gọi sequence.

~~~java
for (int i = 0; i < rows.size(); i++) {
    em.persist(toEntity(rows.get(i)));
    if (i % 50 == 49) { em.flush(); em.clear(); } // khớp với batch_size
}
~~~

### Vì sao các phương án còn lại sai
- **saveAndFlush từng entity**: flush mỗi dòng giết batching (mỗi lần chỉ 1 INSERT), và không clear nên vẫn giữ entity trong bộ nhớ.
- **EAGER**: chỉ làm tăng dữ liệu bị load, không liên quan tới insert, còn làm tình hình tệ hơn.

> Senior tip: với PostgreSQL thêm {{reWriteBatchedInserts=true}} vào JDBC URL để driver gộp thành INSERT nhiều VALUES, thường nhanh thêm 2–3 lần. Với hàng chục triệu dòng, bỏ JPA hẳn, dùng {{JdbcTemplate.batchUpdate}} hoặc {{COPY}}: nhanh hơn một bậc độ lớn.`
},
{
  id: 'qz-jpa-016',
  topic: 'jpa', level: 'senior',
  q: `Entity {{Product}} có id kiểu {{Long}} không tự sinh (gán tay), không có {{@Version}}. Đoạn code sau chạy trong một transaction. Dòng {{p.setName("B")}} có được lưu không?
~~~java
Product p = new Product();
p.setId(5L);          // dòng id 5 đã tồn tại trong DB
p.setName("A");
productRepo.save(p);
p.setName("B");
~~~`,
  options: [
    'Có, vì p đã trở thành managed sau khi save',
    'Không: save() thấy id khác null nên gọi merge(), merge trả về một instance managed KHÁC; p vẫn detached nên thay đổi sau đó bị bỏ qua (DB lưu "A")',
    'Không, vì save() ném EntityExistsException do id 5 đã tồn tại',
    'Có, vì Spring Data tự đồng bộ object truyền vào với object được trả về'
  ],
  answer: 1,
  explain: `**Đáp án đúng: không; merge trả về một instance khác, p vẫn detached.**

### Vì sao đúng
{{SimpleJpaRepository.save}} quyết định bằng {{isNew}}: với id kiểu wrapper và không có @Version, entity được coi là mới khi id == null. Ở đây id = 5 nên gọi {{em.merge(p)}}. Merge **load** dòng id 5 (SELECT), chép trạng thái của {{p}} vào instance managed đó, rồi **trả về instance managed**. {{p}} không bao giờ được gắn vào persistence context. Lúc flush, chỉ instance managed (name = "A") được UPDATE.

~~~java
Product saved = productRepo.save(p); // luôn dùng giá trị trả về
saved.setName("B");                  // được lưu
~~~

### Vì sao các phương án còn lại sai
- **p trở thành managed**: chỉ đúng nếu save gọi persist (entity mới). Với merge thì không.
- **EntityExistsException**: đó là hành vi của persist với id trùng; save chọn merge nên không ném.
- **Spring Data tự đồng bộ**: không có cơ chế như vậy.

> Senior tip: entity có id gán tay (UUID, mã nghiệp vụ) khiến mọi save đều tốn thêm một SELECT do merge. Cách xử lý: implement {{Persistable<ID>}} với {{isNew()}} dựa trên một cờ transient, hoặc thêm {{@Version}} (version null nghĩa là mới).`
},
{
  id: 'qz-jpa-017',
  topic: 'jpa', level: 'lead',
  q: 'Trên PostgreSQL, repository có {{@Lock(LockModeType.PESSIMISTIC_WRITE) Optional<Account> findById(Long id)}}. Hai transaction cùng gọi method này với id = 7 gần như đồng thời. Điều gì xảy ra?',
  options: [
    'Cả hai đọc được ngay; transaction commit sau sẽ nhận OptimisticLockException',
    'Transaction thứ hai nhận lỗi ngay lập tức vì dòng đang bị khoá',
    'Hibernate sinh SELECT ... FOR UPDATE; transaction thứ hai bị chặn ở câu SELECT cho tới khi transaction thứ nhất commit hoặc rollback (hoặc tới khi hết lock timeout nếu có cấu hình)',
    'Hibernate khoá toàn bộ bảng account bằng LOCK TABLE'
  ],
  answer: 2,
  explain: `**Đáp án đúng: SELECT ... FOR UPDATE, transaction thứ hai chờ tới khi lock được nhả.**

### Vì sao đúng
{{PESSIMISTIC_WRITE}} được Hibernate dịch sang {{SELECT ... FOR UPDATE}} trên PostgreSQL. Lock này giữ ở mức **dòng** tới hết transaction. Transaction thứ hai chạy cùng câu lệnh sẽ **chờ**. Khi T1 commit, T2 nhận được dòng với dữ liệu mới nhất. Đây là cách tuần tự hoá thao tác read-modify-write, ví dụ trừ số dư.

Có thể giới hạn thời gian chờ:
~~~java
@Lock(LockModeType.PESSIMISTIC_WRITE)
@QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "3000"))
Optional<Account> findById(Long id);
~~~

### Vì sao các phương án còn lại sai
- **OptimisticLockException**: thuộc về optimistic locking ({{@Version}}), không phải pessimistic.
- **Lỗi ngay lập tức**: chỉ khi dùng NOWAIT (lock timeout = 0); mặc định là chờ.
- **Khoá cả bảng**: FOR UPDATE chỉ khoá các dòng mà câu SELECT trả về.

> Senior tip: pessimistic lock phải đi kèm transaction ngắn. Đừng gọi API bên ngoài khi đang giữ lock. Luôn khoá theo **cùng một thứ tự** (ví dụ id tăng dần khi chuyển tiền giữa hai tài khoản) để tránh deadlock, và đặt lock timeout để lỗi nhanh thay vì treo cả thread pool.`
},
{
  id: 'qz-jpa-018',
  topic: 'jpa', level: 'senior',
  multi: true,
  q: 'Màn hình danh sách chỉ cần {{id}} và {{status}} của 10.000 order, trong khi entity {{Order}} có 40 cột. Cách nào chỉ SELECT đúng các cột cần và không đưa entity vào persistence context? (Chọn 2)',
  options: [
    'findAll() rồi stream().map(o -> new OrderRow(o.getId(), o.getStatus()))',
    'Interface projection đóng: interface OrderRow { Long getId(); String getStatus(); } làm kiểu trả về của query method',
    'JPQL constructor expression: select new com.shop.OrderRow(o.id, o.status) from Order o',
    'Thêm @Transactional(readOnly = true) cho findAll()',
    'Đánh dấu 38 cột còn lại là @Basic(fetch = FetchType.LAZY)'
  ],
  answer: [1, 2],
  explain: `**Đáp án đúng: interface projection đóng và JPQL constructor expression (DTO).**

### Vì sao đúng
- **Interface projection đóng** (closed projection: chỉ có getter ánh xạ thẳng tới thuộc tính): Spring Data sinh query chỉ chọn các cột tương ứng và trả về proxy hoặc tuple, không phải entity managed.
- **Constructor expression**: {{select new ...}} tạo DTO trực tiếp từ kết quả; Hibernate không quản lý DTO, không snapshot, không dirty checking. Với Java record thì càng gọn.

### Vì sao các phương án còn lại sai
- **findAll rồi map**: vẫn SELECT đủ 40 cột và nạp 10.000 entity vào persistence context; map chỉ xảy ra sau đó.
- **readOnly = true**: bớt dirty checking nhưng vẫn SELECT đủ 40 cột và vẫn tạo entity.
- **@Basic(fetch = LAZY)**: với Hibernate, lazy cho cột thường chỉ có hiệu lực khi bật bytecode enhancement; nếu không thì bị bỏ qua. Mà kể cả có hiệu lực, vẫn tạo entity managed.

> Senior tip: quy tắc thực dụng: **đọc để hiển thị thì dùng projection/DTO, ghi thì dùng entity**. Trên bảng rộng có cột TEXT/JSONB lớn, chuyển màn hình danh sách sang projection thường giảm vài lần cả thời gian query lẫn lượng heap.`
},
{
  id: 'qz-jpa-019',
  topic: 'jpa', level: 'senior',
  q: 'Entity có {{@Enumerated private OrderStatus status;}} (không chỉ định kiểu). Enum hiện là {{NEW, PAID, SHIPPED}}. Một dev thêm {{CANCELLED}} vào giữa, thành {{NEW, CANCELLED, PAID, SHIPPED}}. Chuyện gì xảy ra với dữ liệu cũ?',
  options: [
    'Không ảnh hưởng gì vì Hibernate lưu tên enum',
    'Hibernate tự migrate dữ liệu khi khởi động với ddl-auto=update',
    'Ứng dụng không khởi động được vì enum không khớp với DB',
    'Dữ liệu cũ bị hiểu sai: mặc định là EnumType.ORDINAL, các dòng lưu 1 (PAID) giờ được đọc thành CANCELLED, lưu 2 (SHIPPED) thành PAID'
  ],
  answer: 3,
  explain: `**Đáp án đúng: dữ liệu cũ bị hiểu sai vì mặc định ORDINAL.**

### Vì sao đúng
Theo đặc tả JPA, {{@Enumerated}} không tham số (hoặc enum không có annotation) dùng {{EnumType.ORDINAL}}: lưu vị trí 0, 1, 2. Chèn hằng mới vào giữa làm dịch vị trí của mọi hằng sau nó. Dữ liệu trong DB không đổi, nhưng ý nghĩa thì đổi: đơn đã thanh toán (1) giờ thành đã huỷ. Không có lỗi nào được báo, đây là kiểu bug âm thầm nguy hiểm nhất.

### Vì sao các phương án còn lại sai
- **Lưu tên enum**: chỉ khi khai báo {{@Enumerated(EnumType.STRING)}}.
- **ddl-auto tự migrate**: ddl-auto chỉ đổi schema, không bao giờ sửa dữ liệu; và không nên dùng {{update}} trên production.
- **Không khởi động được**: Hibernate không kiểm tra nội dung dữ liệu khi khởi động; ORDINAL 1 vẫn hợp lệ.

### Cách an toàn
~~~java
@Enumerated(EnumType.STRING)
@Column(length = 20)
private OrderStatus status;
~~~
Hoặc dùng {{AttributeConverter}} ánh xạ sang mã cố định, để đổi tên hằng enum trong code cũng không ảnh hưởng DB.

> Senior tip: thêm ArchUnit rule hoặc checklist review "cấm @Enumerated không có STRING". Với dữ liệu lớn, STRING tốn thêm vài byte mỗi dòng, cái giá rất nhỏ so với một sự cố sai trạng thái thanh toán.`
},
{
  id: 'qz-jpa-020',
  topic: 'jpa', level: 'lead',
  q: 'Flash sale: một sản phẩm "hot" nhận khoảng 3.000 request trừ tồn kho mỗi giây, tất cả cùng vào một dòng {{stock}}. Hiện code làm: load entity có {{@Version}}, giảm {{quantity}}, save, retry khi xung đột. Tỉ lệ lỗi và độ trễ rất cao. Cách xử lý ở tầng DB nào hợp lý nhất?',
  options: [
    'Câu UPDATE nguyên tử có điều kiện: update stock set quantity = quantity - 1 where product_id = ? and quantity >= 1, kiểm tra số dòng bị ảnh hưởng (1 là thành công, 0 là hết hàng)',
    'Tăng số lần retry optimistic lên 50 lần',
    'Dùng isolation SERIALIZABLE cho transaction trừ tồn kho',
    'Load entity bằng PESSIMISTIC_WRITE rồi gọi API thanh toán trong lúc giữ lock'
  ],
  answer: 0,
  explain: `**Đáp án đúng: một câu UPDATE nguyên tử có điều kiện và kiểm tra số dòng bị ảnh hưởng.**

### Vì sao đúng
Câu UPDATE gộp cả đọc, kiểm tra và ghi vào **một** câu lệnh thực hiện bên trong DB. DB khoá dòng chỉ trong thời gian chạy câu đó (cộng phần còn lại của transaction nếu bạn giữ nó ngắn), không có vòng đọc-sửa-ghi qua mạng và không có xung đột version phải retry. Điều kiện {{quantity >= 1}} chặn bán quá số lượng.
~~~java
@Modifying
@Query("update Stock s set s.quantity = s.quantity - 1 where s.productId = :id and s.quantity >= 1")
int decrement(@Param("id") Long id);   // trả 0 nghĩa là hết hàng
~~~

### Vì sao các phương án còn lại sai
- **Tăng retry**: với 3.000 request cùng tranh một version, hầu hết đều thua; retry nhiều hơn chỉ nhân tải lên DB (retry storm).
- **SERIALIZABLE**: trên PostgreSQL sẽ sinh hàng loạt serialization failure phải retry, cùng vấn đề như optimistic.
- **PESSIMISTIC_WRITE + gọi API thanh toán**: giữ lock trong lúc gọi mạng chậm, mọi request khác xếp hàng, thông lượng sụp.

> Senior tip: ở mức 3.000 rps trên một dòng, ngay cả UPDATE nguyên tử cũng chạm giới hạn của row lock. Các hệ thống thật đẩy việc "giữ chỗ" lên Redis ({{DECR}} hoặc Lua script), hoặc chia tồn kho thành nhiều bucket (10 dòng, mỗi dòng 1/10 số lượng), rồi ghi đơn qua hàng đợi. Nhớ chú ý: bulk update qua @Modifying bỏ qua persistence context, nên đừng đọc entity Stock cũ sau đó.`
},
{
  id: 'qz-db-007',
  topic: 'db', level: 'mid',
  q: 'Bảng {{users}} (PostgreSQL, 5 triệu dòng) có B-tree index trên cột {{email}}. Query {{SELECT * FROM users WHERE lower(email) = lower(?)}} vẫn chạy Seq Scan. Cách sửa đúng là gì?',
  options: [
    'Chạy ANALYZE để planner nhận ra index',
    'Tạo expression index: CREATE INDEX ON users (lower(email))',
    'Thêm hint USE INDEX vào câu query',
    'Đổi index sang kiểu HASH vì hash index hỗ trợ hàm'
  ],
  answer: 1,
  explain: `**Đáp án đúng: tạo expression index trên lower(email).**

### Vì sao đúng
Index trên {{email}} lưu giá trị gốc đã sắp xếp. Điều kiện {{lower(email) = ...}} so sánh **kết quả của hàm**, mà index không chứa các giá trị đó, nên planner không dùng được, buộc phải đọc từng dòng, tính lower() rồi so. Expression index lưu sẵn {{lower(email)}} nên điều kiện khớp chính xác với nội dung index:
~~~sql
CREATE INDEX CONCURRENTLY idx_users_email_lower ON users (lower(email));
~~~
Query phải viết **đúng biểu thức** đã index thì planner mới dùng.

### Vì sao các phương án còn lại sai
- **ANALYZE**: cập nhật thống kê, nhưng index trên email vốn không thể phục vụ điều kiện trên lower(email), thống kê tốt mấy cũng vậy.
- **Hint USE INDEX**: là cú pháp MySQL; PostgreSQL không có hint chuẩn (chỉ có qua extension pg_hint_plan), và kể cả ép cũng không dùng được index không khớp biểu thức.
- **HASH index**: hash index chỉ phục vụ phép bằng trên đúng giá trị đã index, không tự hiểu hàm; vấn đề vẫn y nguyên.

> Senior tip: cách khác là kiểu {{citext}} hoặc chuẩn hoá email về chữ thường ngay khi ghi (và đặt UNIQUE trên cột đã chuẩn hoá). MySQL 8.0.13+ cũng có functional index với cú pháp hai ngoặc: {{CREATE INDEX idx ON users ((lower(email)))}}. Quy tắc chung: **không bọc cột đã index trong hàm** ở mệnh đề WHERE.`
},
{
  id: 'qz-db-008',
  topic: 'db', level: 'senior',
  q: 'MySQL: cột {{phone VARCHAR(20)}} có index. Query {{SELECT * FROM customers WHERE phone = 912345678}} (so với số, không có nháy) chạy full scan và còn trả về cả dòng {{"0912345678"}}. Vì sao?',
  options: [
    'Vì index trên VARCHAR không dùng được cho phép so sánh bằng',
    'Vì MySQL tự thêm số 0 ở đầu khi so sánh',
    'So sánh chuỗi với số khiến MySQL chuyển giá trị cột sang số cho từng dòng (implicit conversion), nên index trên chuỗi không dùng được, và "0912345678" đổi thành 912345678 nên khớp',
    'Vì bảng chưa được ANALYZE nên planner chọn sai'
  ],
  answer: 2,
  explain: `**Đáp án đúng: implicit type conversion biến cột chuỗi thành số cho từng dòng.**

### Vì sao đúng
Khi so sánh chuỗi với số, MySQL quy cả hai về số (floating point). Nghĩa là nó phải tính {{CAST(phone AS number)}} cho **mỗi dòng**, giống như bọc cột trong hàm, nên index (sắp xếp theo thứ tự chuỗi) vô dụng. Nhiều chuỗi khác nhau ra cùng một số: "0912345678", "912345678", " 912345678" đều thành 912345678, nên kết quả còn **sai về nghiệp vụ**.

~~~sql
SELECT * FROM customers WHERE phone = '0912345678'; -- dùng được index
~~~

### Vì sao các phương án còn lại sai
- **VARCHAR không dùng index cho phép bằng**: sai, so sánh chuỗi với chuỗi dùng index bình thường.
- **Tự thêm số 0**: không có cơ chế đó; ngược lại, số 0 ở đầu chuỗi bị mất khi chuyển sang số.
- **Chưa ANALYZE**: thống kê không thể sửa việc index không áp dụng được cho biểu thức đã bị chuyển kiểu.

> Senior tip: bug này thường đến từ ORM/JDBC bind sai kiểu (setLong cho cột VARCHAR), hoặc join hai bảng có cột cùng nghĩa nhưng khác kiểu/collation. Dấu hiệu trong EXPLAIN của MySQL là {{type: ALL}} dù có index, kèm cảnh báo "Cannot use ref access on index due to type or collation conversion" khi chạy SHOW WARNINGS.`
},
{
  id: 'qz-db-009',
  topic: 'db', level: 'lead',
  q: 'PostgreSQL: bảng {{sessions}} bị UPDATE liên tục. Một tuần nay kích thước bảng tăng gấp 5 trong khi số dòng không đổi, query chậm dần. {{pg_stat_activity}} cho thấy một connection ở trạng thái {{idle in transaction}} từ 6 ngày trước. Nguyên nhân gốc là gì?',
  options: [
    'Autovacuum bị tắt mặc định trên PostgreSQL',
    'Index bị hỏng nên phải REINDEX',
    'Bảng thiếu primary key nên PostgreSQL không ghi đè được dòng cũ',
    'Transaction mở lâu giữ snapshot cũ, VACUUM không được dọn các dead tuple mà snapshot đó còn có thể thấy, nên bảng phình (bloat)'
  ],
  answer: 3,
  explain: `**Đáp án đúng: transaction mở lâu chặn VACUUM dọn dead tuple, gây bloat.**

### Vì sao đúng
PostgreSQL dùng MVCC: UPDATE không ghi đè mà tạo **phiên bản dòng mới**, bản cũ thành dead tuple. VACUUM chỉ được xoá dead tuple khi **không còn transaction nào** có snapshot cần thấy nó. Một transaction mở từ 6 ngày trước giữ "xmin horizon" ở thời điểm đó, nên mọi phiên bản cũ phát sinh sau đó đều không dọn được. Bảng và index phình ra, query phải đọc nhiều trang hơn.

~~~sql
SELECT pid, state, xact_start, query
FROM pg_stat_activity
WHERE state = 'idle in transaction' ORDER BY xact_start;
~~~

### Vì sao các phương án còn lại sai
- **Autovacuum tắt mặc định**: sai, autovacuum bật mặc định; nó vẫn chạy nhưng không dọn được.
- **Index hỏng**: REINDEX chỉ làm gọn index tạm thời, bảng vẫn phình tiếp chừng nào transaction kia còn mở.
- **Thiếu primary key**: MVCC tạo phiên bản mới với mọi bảng, có PK hay không cũng vậy.

### Cách xử lý
- Kết thúc session đó ({{pg_terminate_backend(pid)}}), sửa code quên commit/rollback.
- Đặt {{idle_in_transaction_session_timeout}} (ví dụ 5 phút) để chặn từ gốc.

> Senior tip: nguồn "transaction treo" hay gặp: code gọi API ngoài giữa transaction, debugger dừng breakpoint trên môi trường chung, replication slot không còn ai đọc, hoặc standby bật hot_standby_feedback. Đặt alert khi tuổi transaction cũ nhất vượt vài phút.`
},
{
  id: 'qz-db-010',
  topic: 'db', level: 'lead',
  multi: true,
  q: 'So sánh mức isolation REPEATABLE READ trên PostgreSQL và MySQL InnoDB. Phát biểu nào đúng? (Chọn 2)',
  options: [
    'PostgreSQL REPEATABLE READ: nếu transaction cố UPDATE một dòng mà transaction khác đã sửa và commit sau khi snapshot được lấy, nó nhận lỗi "could not serialize access due to concurrent update" và phải retry',
    'MySQL mặc định dùng READ COMMITTED, giống PostgreSQL',
    'PostgreSQL REPEATABLE READ vẫn để xảy ra phantom read như chuẩn SQL cho phép',
    'InnoDB REPEATABLE READ: SELECT thường đọc snapshot, nhưng UPDATE/DELETE và SELECT ... FOR UPDATE đọc bản commit mới nhất (current read)',
    'PostgreSQL SERIALIZABLE được hiện thực bằng cách khoá cả bảng'
  ],
  answer: [0, 3],
  explain: `**Đáp án đúng: PostgreSQL RR báo serialization failure khi cập nhật dòng đã bị sửa; InnoDB RR đọc snapshot cho SELECT nhưng current read cho UPDATE/locking read.**

### Vì sao đúng
- **PostgreSQL RR** là snapshot isolation thật sự: mọi câu lệnh thấy cùng một snapshot. Nếu dòng bạn sắp UPDATE đã bị transaction khác sửa và commit sau snapshot của bạn, PostgreSQL không cho ghi đè mà báo lỗi SQLSTATE 40001. Nhờ vậy lost update bị chặn, đổi lại ứng dụng phải retry.
- **InnoDB RR**: SELECT thường dùng consistent read (snapshot từ lần đọc đầu). Nhưng UPDATE/DELETE/SELECT ... FOR UPDATE là **current read**, đọc bản mới nhất và đặt lock. Vì vậy InnoDB không báo lỗi, và mẫu "SELECT rồi tính rồi UPDATE giá trị tuyệt đối" vẫn có thể mất cập nhật.

### Vì sao các phương án còn lại sai
- **MySQL mặc định READ COMMITTED**: sai, mặc định của InnoDB là REPEATABLE READ; PostgreSQL mặc định READ COMMITTED.
- **PostgreSQL RR có phantom**: chuẩn SQL cho phép, nhưng hiện thực của PostgreSQL ở mức RR không để phantom xảy ra (snapshot cố định).
- **SERIALIZABLE khoá cả bảng**: PostgreSQL dùng SSI (Serializable Snapshot Isolation), theo dõi phụ thuộc đọc-ghi bằng predicate lock nhẹ, không khoá bảng; xung đột được báo bằng lỗi 40001.

> Senior tip: cùng một đoạn code chạy trên hai DB có thể cho kết quả khác nhau về đồng thời. Khi dùng RR hoặc SERIALIZABLE trên PostgreSQL, bắt buộc có cơ chế retry cho SQLSTATE 40001 (Spring Retry quanh method {{@Transactional}}, không phải bên trong nó).`
},
{
  id: 'qz-db-011',
  topic: 'db', level: 'senior',
  q: 'Query chạy rất thường xuyên: {{SELECT status FROM orders WHERE customer_id = ?}}. Bảng có 40 cột. Index nào cho phép PostgreSQL trả kết quả bằng Index Only Scan (không cần đọc dòng trong bảng, khi visibility map đã cập nhật)?',
  options: [
    'CREATE INDEX ON orders (customer_id) INCLUDE (status)',
    'CREATE INDEX ON orders (status)',
    'Hai index riêng: (customer_id) và (status)',
    'CREATE INDEX ON orders (customer_id) WHERE status IS NOT NULL'
  ],
  answer: 0,
  explain: `**Đáp án đúng: index (customer_id) INCLUDE (status), một covering index.**

### Vì sao đúng
Index Only Scan chỉ khả thi khi **mọi cột** query cần (cả WHERE lẫn SELECT) đều nằm trong index. {{customer_id}} là key để tìm, {{status}} nằm trong phần INCLUDE (lưu ở lá, không tham gia sắp xếp). PostgreSQL đọc index là đủ, chỉ phải ghé bảng với các trang chưa được đánh dấu all-visible trong visibility map (vì thế cần VACUUM đều đặn). Index {{(customer_id, status)}} cũng làm được việc này.

### Vì sao các phương án còn lại sai
- **Index trên status**: không hỗ trợ tìm theo customer_id.
- **Hai index riêng**: planner có thể kết hợp bằng BitmapAnd, nhưng vẫn phải đọc bảng; và index status độ chọn lọc thấp, gần như vô dụng.
- **Partial index trên customer_id**: tìm nhanh nhưng index không chứa giá trị status, nên vẫn phải đọc bảng (Index Scan, không phải Index Only Scan).

> Senior tip: kiểm chứng bằng {{EXPLAIN (ANALYZE, BUFFERS)}}: dòng "Heap Fetches" cho biết số lần vẫn phải đọc bảng. Heap Fetches cao nghĩa là visibility map lạc hậu, cần chỉnh autovacuum cho bảng đó. Đừng INCLUDE quá nhiều cột: index to ra, mỗi INSERT/UPDATE tốn thêm I/O.`
},
{
  id: 'qz-db-012',
  topic: 'db', level: 'lead',
  q: 'Bảng {{jobs}} làm hàng đợi công việc trong PostgreSQL, 10 worker cùng lấy việc. Hiện mỗi worker chạy {{SELECT ... WHERE status = \'NEW\' ORDER BY id LIMIT 1 FOR UPDATE}} và các worker xếp hàng chờ nhau. Sửa thế nào để các worker lấy song song các job khác nhau?',
  options: [
    'Bỏ FOR UPDATE để không còn lock',
    'Thêm SKIP LOCKED: SELECT ... FOR UPDATE SKIP LOCKED, dòng đang bị worker khác khoá sẽ được bỏ qua',
    'Dùng FOR UPDATE NOWAIT để worker nhận lỗi và thử lại ngay',
    'Đổi isolation sang SERIALIZABLE'
  ],
  answer: 1,
  explain: `**Đáp án đúng: FOR UPDATE SKIP LOCKED.**

### Vì sao đúng
Không có SKIP LOCKED, cả 10 worker cùng nhắm vào job có id nhỏ nhất: worker đầu khoá được, 9 worker còn lại **chờ** chính dòng đó, nên hệ thống chỉ xử lý tuần tự. Với SKIP LOCKED, worker thứ hai bỏ qua dòng đang bị khoá và lấy dòng kế tiếp, nên 10 worker lấy 10 job khác nhau ngay lập tức.
~~~sql
UPDATE jobs SET status = 'RUNNING', worker = :w
WHERE id = (
  SELECT id FROM jobs WHERE status = 'NEW'
  ORDER BY id LIMIT 1
  FOR UPDATE SKIP LOCKED
)
RETURNING id, payload;
~~~

### Vì sao các phương án còn lại sai
- **Bỏ FOR UPDATE**: hai worker có thể đọc cùng một job và cùng xử lý, gây trùng lặp (ví dụ gửi email hai lần).
- **NOWAIT**: worker nhận lỗi thay vì chờ, nhưng vẫn tranh nhau đúng dòng đầu; vòng lỗi rồi thử lại tốn tài nguyên mà không tăng thông lượng.
- **SERIALIZABLE**: tạo thêm serialization failure, không giải quyết việc mọi worker cùng nhắm một dòng.

> Senior tip: SKIP LOCKED (có trên PostgreSQL 9.5+ và MySQL 8.0+) đủ cho hàng đợi vài trăm job/giây. Cần có index phù hợp (partial index {{WHERE status = 'NEW'}}), dọn job xong định kỳ để tránh bloat, và có cơ chế thu hồi job RUNNING quá lâu (worker chết giữa chừng).`
},
{
  id: 'qz-db-013',
  topic: 'db', level: 'senior',
  q: 'MySQL InnoDB, isolation mặc định. Transaction T1 chạy {{SELECT * FROM orders WHERE id BETWEEN 10 AND 20 FOR UPDATE}} (id là primary key, hiện chỉ có id 10, 12, 20) và chưa commit. T2 chạy {{INSERT INTO orders (id, ...) VALUES (15, ...)}}. Chuyện gì xảy ra với T2?',
  options: [
    'T2 insert thành công ngay vì dòng 15 chưa tồn tại nên không bị khoá',
    'T2 nhận lỗi duplicate key',
    'T2 bị chặn chờ, vì T1 giữ next-key lock (record lock + gap lock) trên khoảng 10..20, ngăn chèn vào khoảng đó cho tới khi T1 kết thúc',
    'T2 thành công nhưng T1 sẽ nhận lỗi khi commit'
  ],
  answer: 2,
  explain: `**Đáp án đúng: T2 bị chặn vì next-key lock / gap lock của T1.**

### Vì sao đúng
Ở REPEATABLE READ, locking read theo khoảng trên InnoDB không chỉ khoá các dòng đang có (10, 12, 20) mà còn khoá **khoảng trống** giữa chúng (gap lock). Tổ hợp record lock + gap lock trước nó gọi là next-key lock. Mục đích: chặn phantom, để nếu T1 chạy lại câu SELECT đó thì vẫn thấy đúng tập dòng cũ. INSERT id 15 rơi vào gap (12, 20) nên phải chờ insert intention lock tới khi T1 commit/rollback (hoặc tới {{innodb_lock_wait_timeout}}, mặc định 50 giây).

### Vì sao các phương án còn lại sai
- **Insert thành công vì dòng chưa tồn tại**: đúng là không có record lock trên 15, nhưng gap lock chính là để chặn trường hợp này.
- **Duplicate key**: id 15 chưa tồn tại nên không trùng.
- **T1 lỗi khi commit**: InnoDB dùng lock để chặn trước, không phát hiện xung đột lúc commit như optimistic.

> Senior tip: gap lock là nguồn deadlock "bí ẩn" phổ biến trên MySQL, nhất là với mẫu "SELECT ... FOR UPDATE kiểm tra không tồn tại rồi INSERT" chạy song song: hai transaction cùng giữ gap lock rồi cùng chờ nhau khi insert. Đọc mục LATEST DETECTED DEADLOCK trong {{SHOW ENGINE INNODB STATUS}}. Chuyển sang READ COMMITTED sẽ tắt phần lớn gap lock (trừ kiểm tra foreign key và duplicate key).`
},
{
  id: 'qz-db-014',
  topic: 'db', level: 'lead',
  multi: true,
  q: 'Bạn cần migration trên bảng {{orders}} 200 triệu dòng (PostgreSQL 15) mà không downtime, app phiên bản cũ và mới chạy song song khi rolling deploy. Thao tác nào an toàn? (Chọn 2)',
  options: [
    'CREATE INDEX CONCURRENTLY idx_orders_created ON orders (created_at), chạy ngoài transaction block',
    'ALTER TABLE orders ALTER COLUMN amount TYPE bigint, vì đổi kiểu int sang bigint là thao tác tức thời',
    'ALTER TABLE orders ADD COLUMN source text DEFAULT \'web\', vì từ PostgreSQL 11 default hằng số chỉ ghi vào metadata, không rewrite bảng',
    'ALTER TABLE orders RENAME COLUMN note TO remark, vì rename chỉ đổi metadata nên app cũ không bị ảnh hưởng',
    'Thêm FOREIGN KEY trực tiếp, vì kiểm tra khoá ngoại không khoá bảng'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: CREATE INDEX CONCURRENTLY; ADD COLUMN với default hằng số.**

### Vì sao đúng
- **CREATE INDEX CONCURRENTLY**: build index qua nhiều lượt quét mà không giữ lock chặn ghi, nên INSERT/UPDATE vẫn chạy. Đổi lại: chậm hơn, không chạy được trong transaction block (cần tắt transaction của tool migration cho bước này), và nếu fail sẽ để lại index INVALID phải drop rồi tạo lại.
- **ADD COLUMN ... DEFAULT hằng số**: từ PostgreSQL 11, default không đổi được lưu trong catalog, các dòng cũ "ảo" mang giá trị đó, nên không rewrite 200 triệu dòng. Vẫn cần lock ACCESS EXCLUSIVE trong chốc lát, nên đặt {{lock_timeout}} ngắn để tránh xếp hàng sau một query dài.

### Vì sao các phương án còn lại sai
- **Đổi int sang bigint**: phải rewrite toàn bảng dưới ACCESS EXCLUSIVE lock, có thể khoá hàng giờ. Cách an toàn: thêm cột mới, backfill theo lô, dùng trigger đồng bộ, rồi swap.
- **RENAME COLUMN**: nhanh về DB nhưng app phiên bản cũ vẫn đang query cột {{note}} sẽ lỗi ngay. Phải dùng expand/contract: thêm cột mới, ghi cả hai, chuyển đọc, rồi mới xoá cột cũ.
- **FOREIGN KEY trực tiếp**: phải quét toàn bảng để kiểm tra trong lúc giữ lock chặn ghi. Cách an toàn: {{ADD CONSTRAINT ... NOT VALID}} rồi {{VALIDATE CONSTRAINT}} ở bước sau (validate chỉ cần lock nhẹ hơn).

> Senior tip: luôn đặt {{SET lock_timeout = '3s'}} cho migration trên bảng nóng. ALTER chờ lock sẽ chặn mọi query đến sau nó, nên một migration "chỉ mất 1 ms" vẫn có thể làm sập hệ thống nếu đứng sau một query báo cáo chạy 10 phút.`
},
{
  id: 'qz-db-015',
  topic: 'db', level: 'mid',
  q: 'Bảng {{customers}} có 10 dòng: 3 dòng có {{email}} NULL, 7 dòng còn lại có email trong đó 2 dòng trùng nhau. Kết quả của {{SELECT COUNT(*), COUNT(email), COUNT(DISTINCT email) FROM customers}} là gì?',
  options: [
    '10, 10, 9',
    '7, 7, 6',
    '10, 7, 7',
    '10, 7, 6'
  ],
  answer: 3,
  explain: `**Đáp án đúng: 10, 7, 6.**

### Vì sao đúng
- {{COUNT(*)}} đếm **số dòng**, không quan tâm giá trị cột: 10.
- {{COUNT(email)}} đếm các giá trị **khác NULL**: 10 - 3 = 7.
- {{COUNT(DISTINCT email)}} đếm giá trị khác NULL và khác nhau: 7 giá trị, trong đó 2 cái trùng nhau gộp thành 1, còn 6.

### Vì sao các phương án còn lại sai
- **10, 10, 9**: coi NULL như một giá trị được đếm, sai với mọi hàm aggregate trừ COUNT(*).
- **7, 7, 6**: COUNT(*) không bỏ qua dòng chứa NULL.
- **10, 7, 7**: quên rằng DISTINCT gộp hai email trùng.

### Liên quan
Mọi aggregate ({{SUM}}, {{AVG}}, {{MIN}}, {{MAX}}) đều bỏ qua NULL. {{AVG(score)}} trên cột có NULL là trung bình của các giá trị có, không phải chia cho tổng số dòng. Muốn coi NULL là 0 thì {{AVG(COALESCE(score, 0))}}.

> Senior tip: trong PostgreSQL, {{COUNT(*)}} trên bảng lớn vẫn phải quét (do MVCC, không có bộ đếm sẵn). Với dashboard chỉ cần số ước lượng, dùng {{reltuples}} trong {{pg_class}}; với phân trang, cân nhắc bỏ hẳn "tổng số trang".`
},
{
  id: 'qz-db-016',
  topic: 'db', level: 'senior',
  q: 'Muốn tìm khách hàng chưa từng đặt hàng: {{SELECT * FROM customers WHERE id NOT IN (SELECT customer_id FROM orders)}}. Bảng orders có vài dòng {{customer_id}} NULL (đơn của khách vãng lai). Query trả về gì?',
  options: [
    'Không trả về dòng nào, vì NOT IN gặp NULL trong danh sách thì mọi phép so sánh cho ra UNKNOWN',
    'Đúng danh sách khách chưa đặt hàng, NULL bị bỏ qua',
    'Báo lỗi vì subquery trả về NULL',
    'Trả về toàn bộ customers'
  ],
  answer: 0,
  explain: `**Đáp án đúng: không trả về dòng nào.**

### Vì sao đúng
{{x NOT IN (a, b, NULL)}} tương đương {{x <> a AND x <> b AND x <> NULL}}. Theo logic ba giá trị của SQL, {{x <> NULL}} luôn là UNKNOWN. TRUE AND UNKNOWN cho ra UNKNOWN, mà WHERE chỉ giữ dòng có kết quả TRUE, nên **mọi dòng đều bị loại**. Không lỗi, không cảnh báo: query chỉ "âm thầm" trả về rỗng.

### Vì sao các phương án còn lại sai
- **NULL bị bỏ qua**: đó là hành vi mà người viết mong đợi, nhưng NOT IN không làm vậy (IN thì không bị ảnh hưởng theo cách này).
- **Báo lỗi**: subquery trả NULL là hợp lệ.
- **Trả về toàn bộ**: điều kiện không bao giờ là TRUE, nên ngược lại hoàn toàn.

### Cách viết đúng
~~~sql
SELECT c.* FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);
~~~
NOT EXISTS không bị NULL ảnh hưởng, và PostgreSQL/MySQL thường tối ưu nó thành anti-join hiệu quả.

> Senior tip: thêm vào checklist review SQL: "NOT IN với subquery là red flag". Bug này thường chỉ xuất hiện khi dữ liệu thật có NULL lần đầu tiên, tức là sau khi đã lên production lâu, nên test với dữ liệu sạch không bắt được.`
},
{
  id: 'qz-db-017',
  topic: 'db', level: 'lead',
  q: 'PostgreSQL chạy trên máy 8 vCPU. Service có 20 pod, mỗi pod HikariCP {{maximumPoolSize = 50}}. Khi tải cao, DB CPU 100%, latency tăng vọt, đôi khi lỗi "too many clients already". Hướng xử lý nào đúng nhất?',
  options: [
    'Tăng max_connections của PostgreSQL lên 2000 và pool mỗi pod lên 100',
    'Giảm pool mỗi pod (ví dụ 5–10) để tổng connection thực sự chạy song song gần với khả năng của DB, cân nhắc thêm PgBouncer ở chế độ transaction pooling',
    'Tắt connection pool để mỗi request tự mở connection riêng',
    'Bật autoscaling để tăng số pod khi tải cao'
  ],
  answer: 1,
  explain: `**Đáp án đúng: giảm kích thước pool mỗi pod, cân nhắc PgBouncer.**

### Vì sao đúng
20 x 50 = 1.000 connection tới một DB 8 vCPU. Mỗi connection PostgreSQL là một **process** riêng, tốn RAM và context switch. Chỉ khoảng vài chục query thật sự chạy song song hiệu quả được trên 8 core; phần còn lại tranh CPU, tranh lock, làm **mọi** query chậm đi. Công thức tham khảo của HikariCP: {{connections = core_count * 2 + effective_spindle_count}}, tức khoảng 20 cho toàn DB. Giảm pool khiến request chờ ở pool phía app (rẻ) thay vì chen nhau trong DB (đắt), throughput thường **tăng** và latency giảm.

### Vì sao các phương án còn lại sai
- **Tăng max_connections và pool**: đổ thêm dầu vào lửa, thêm process cạnh tranh CPU, có thể hết RAM.
- **Tắt pool**: mỗi connection PostgreSQL mất vài ms để thiết lập (fork process, TLS, auth), còn không có giới hạn nào nên DB bị quá tải nhanh hơn.
- **Autoscale thêm pod**: mỗi pod mới thêm 50 connection, càng làm DB tệ hơn. Nút cổ chai là DB chứ không phải app.

> Senior tip: khi dùng PgBouncer transaction mode, lưu ý server-side prepared statement (cần PgBouncer 1.21+ hoặc tắt prepared statement ở driver), session-level SET và advisory lock không còn đúng ngữ nghĩa. Theo dõi metric {{hikaricp_connections_pending}}: pending cao trong khi DB rảnh mới là lúc tăng pool.`
},
{
  id: 'qz-db-018',
  topic: 'db', level: 'mid',
  q: 'Bạn chuyển bảng {{events}} (PostgreSQL) sang declarative partitioning theo RANGE trên {{created_at}} (mỗi tháng một partition). Phát biểu nào đúng?',
  options: [
    'Mọi query đều nhanh hơn nhờ dữ liệu đã được chia nhỏ tự động',
    'Có thể giữ PRIMARY KEY (id) nguyên vẹn trên bảng cha mà không đổi',
    'Primary key hoặc unique constraint phải chứa cột partition key; query thiếu partition key sẽ quét tất cả partition',
    'Declarative partitioning tự động phân tán dữ liệu ra nhiều database server'
  ],
  answer: 2,
  explain: `**Đáp án đúng: Primary key/unique phải chứa partition key; query thiếu partition key quét hết partition.**

### Vì sao đúng
PostgreSQL không có global index cho bảng partitioned, mỗi partition có index riêng. Để đảm bảo uniqueness chỉ bằng index cục bộ, constraint phải chứa partition key (hai dòng trùng key chắc chắn rơi cùng partition). {{PRIMARY KEY (id)}} bị từ chối, phải là {{(id, created_at)}}.

Partition pruning chỉ chạy khi WHERE có điều kiện trên {{created_at}}. Query {{WHERE user_id = ?}} thiếu created_at phải quét index **từng** partition (36 partition = 36 index scan).

### Vì sao các phương án còn lại sai
- **Mọi query đều nhanh hơn**: chỉ query có pruning mới hưởng lợi; query không lọc partition key có thể chậm hơn bảng thường.
- **Giữ PK (id) nguyên vẹn**: bị PostgreSQL từ chối vì unique constraint phải chứa partition key.
- **Tự động phân tán ra nhiều server**: partitioning nằm trong một instance; phân tán đa server là sharding (Citus, application layer).

> Senior tip: lợi ích lớn nhất partition theo thời gian là **vòng đời dữ liệu**: xoá dữ liệu cũ bằng {{DETACH PARTITION}} rồi {{DROP TABLE}} trong vài ms, thay cho DELETE hàng trăm triệu dòng sinh bloat. Dùng pg_partman hoặc job tạo trước partition cho các tháng tới, nếu không INSERT sẽ lỗi khi không có partition phù hợp (hoặc rơi hết vào DEFAULT partition).`
},
{
  id: 'qz-db-019',
  topic: 'db', level: 'senior',
  q: 'Bảng {{documents}} 20 triệu dòng, cột {{is_deleted boolean}}, 99,5% dòng là false. Query hay chạy: {{SELECT ... WHERE is_deleted = true AND deleted_at < now() - interval \'30 days\'}} (job dọn rác). Index nào hợp lý nhất?',
  options: [
    'B-tree trên is_deleted vì cột nằm trong mệnh đề WHERE',
    'Không cần index vì cột boolean không hỗ trợ đánh index',
    'Hash index trên cột is_deleted cho tra cứu giá trị bằng',
    'Partial index chỉ chứa các dòng is_deleted = true kèm deleted_at'
  ],
  answer: 3,
  explain: `**Đáp án đúng: partial index chỉ chứa các dòng is_deleted = true.**

### Vì sao đúng
Partial index chỉ lưu các dòng thoả điều kiện WHERE của nó: khoảng 100.000 dòng thay vì 20 triệu. Index nhỏ, nằm gọn trong RAM, và việc ghi các dòng is_deleted = false (99,5% thao tác) không tốn công cập nhật index. Query có điều kiện {{is_deleted = true}} khớp với điều kiện của index nên planner dùng được, rồi lọc tiếp theo {{deleted_at}}.

### Vì sao các phương án còn lại sai
- **B-tree trên is_deleted**: index 20 triệu entry chỉ có 2 giá trị. Planner có thể dùng nó cho giá trị hiếm (true), nhưng index rất to so với lợi ích, mọi INSERT/UPDATE đều phải cập nhật nó, và không hỗ trợ điều kiện deleted_at.
- **Boolean không thể index**: sai, PostgreSQL cho phép index trên bất kỳ cột nào có operator class phù hợp, boolean có.
- **Hash index**: cũng chứa đủ 20 triệu entry và không hỗ trợ so sánh khoảng trên deleted_at.

> Senior tip: partial index rất hợp với mẫu "trạng thái hiếm": {{WHERE status = 'PENDING'}}, {{WHERE processed_at IS NULL}}. Lưu ý query phải viết điều kiện khớp được với predicate của index (planner phải chứng minh được), và tham số bind kiểu {{is_deleted = ?}} có thể khiến generic plan không dùng được partial index.`
},
{
  id: 'qz-db-020',
  topic: 'db', level: 'senior',
  q: 'Bảng {{posts}} có index B-tree tăng dần trên {{created_at}}. Query {{SELECT * FROM posts ORDER BY created_at DESC LIMIT 20}} có dùng index để tránh sort không?',
  options: [
    'Có: B-tree cho phép quét ngược (Index Scan Backward) lấy 20 dòng mới nhất',
    'Không, bắt buộc tạo thêm index created_at DESC mới dùng được',
    'Không, ORDER BY DESC luôn ép DB sort toàn bộ bảng trước khi limit',
    'Chỉ dùng được khi bảng có dưới 1 triệu dòng, lớn hơn thì sort'
  ],
  answer: 0,
  explain: `**Đáp án đúng: có, B-tree quét ngược được.**

### Vì sao đúng
Các trang lá của B-tree liên kết hai chiều, nên DB có thể đi từ cuối index về đầu. Với một cột, index ASC phục vụ cả ORDER BY ASC lẫn DESC. EXPLAIN của PostgreSQL hiện Index Scan Backward using idx_posts_created_at, đọc đúng 20 entry rồi dừng (nhờ LIMIT), không có node Sort. InnoDB (MySQL 8) cũng đọc ngược được index.

### Vì sao các phương án còn lại sai
- **Bắt buộc index DESC**: chỉ cần khi ORDER BY **nhiều cột với hướng trộn lẫn**, ví dụ {{ORDER BY category ASC, created_at DESC}}; index (category, created_at) quét ngược sẽ cho category DESC nên không khớp, lúc đó mới cần index {{(category, created_at DESC)}}.
- **DESC luôn sort**: sai như đã giải thích, B-tree đọc ngược được.
- **Giới hạn 1 triệu dòng**: không có ngưỡng như vậy; ngược lại, bảng càng lớn thì lợi ích tránh sort càng rõ.

> Senior tip: khi query có thêm điều kiện lọc, ví dụ {{WHERE author_id = ? ORDER BY created_at DESC LIMIT 20}}, index đúng là {{(author_id, created_at)}}: cột so sánh bằng đứng trước, cột sắp xếp đứng sau. Thiếu cột author_id, planner có thể quét ngược cả index created_at và lọc dần, rất chậm với tác giả ít bài.`
},
{
  id: 'qz-api-009',
  topic: 'api', level: 'mid',
  q: '{{POST /users}} nhận body JSON đúng cú pháp, đúng Content-Type, nhưng trường {{email}} không hợp lệ và {{age}} âm. Theo RFC 9110, mã trạng thái nào diễn tả chính xác nhất tình huống này?',
  options: [
    '415 Unsupported Media Type',
    '422 Unprocessable Content',
    '409 Conflict',
    '500 Internal Server Error'
  ],
  answer: 1,
  explain: `**Đáp án đúng: 422 Unprocessable Content.**

### Vì sao đúng
RFC 9110 (mục 15.5.21) định nghĩa 422: server hiểu kiểu nội dung, cú pháp đúng, nhưng **không xử lý được các chỉ thị chứa trong đó**, đúng với lỗi validation nội dung. (Mã này có từ WebDAV với tên "Unprocessable Entity", RFC 9110 đưa vào chuẩn chung và đổi tên.)

Trong thực tế, 400 Bad Request cũng được dùng rộng rãi cho lỗi validation; Spring mặc định trả 400 khi {{@Valid}} fail ({{MethodArgumentNotValidException}}). Điều quan trọng là thống nhất trong toàn API và kèm danh sách lỗi theo từng field.

### Vì sao các phương án còn lại sai
- **415**: dành cho Content-Type mà server không hỗ trợ; ở đây Content-Type đúng.
- **409**: dành cho xung đột với **trạng thái hiện tại** của resource (ví dụ email đã tồn tại, version cũ), không phải dữ liệu đầu vào sai định dạng.
- **500**: lỗi phía client không bao giờ nên trả 5xx; nó làm sai lệch alert và khiến client retry vô ích.

> Senior tip: trả lỗi theo RFC 9457 (Problem Details) với extension {{errors}} (mảng gồm field và message) để frontend gắn lỗi đúng ô nhập. Và phân biệt rõ 4xx/5xx vì SLO, alert, retry policy của client và gateway đều dựa vào đó.`
},
{
  id: 'qz-api-010',
  topic: 'api', level: 'lead',
  multi: true,
  q: 'Theo RFC 9110, những method nào là **idempotent**? (Chọn 2)',
  options: [
    'POST',
    'PUT',
    'PATCH',
    'DELETE'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: PUT và DELETE.**

### Vì sao đúng
Idempotent nghĩa là gửi một request **nhiều lần** có cùng **hiệu ứng dự định lên server** như gửi một lần (response có thể khác). RFC 9110 xác định các method idempotent: GET, HEAD, OPTIONS, TRACE (vì chúng safe) và **PUT, DELETE**.
- PUT thay toàn bộ trạng thái resource bằng nội dung gửi lên: gửi 3 lần, kết quả vẫn là trạng thái đó.
- DELETE: lần đầu xoá, các lần sau resource vẫn ở trạng thái "đã xoá" (status code có thể khác, ví dụ 404, nhưng hiệu ứng không đổi).

### Vì sao các phương án còn lại sai
- **POST**: không idempotent; mỗi lần có thể tạo một resource mới (đơn hàng trùng). Muốn retry an toàn phải thêm Idempotency-Key.
- **PATCH**: không được đảm bảo idempotent (RFC 5789). Patch kiểu "tăng counter thêm 1" hay JSON Patch thao tác "add" vào mảng sẽ cho kết quả khác mỗi lần. Một số patch cụ thể có thể idempotent, nhưng method không cam kết điều đó.

> Senior tip: tính idempotent quyết định **ai được phép retry tự động**. HTTP client, service mesh, load balancer thường chỉ tự retry method idempotent. Nếu PUT của bạn có side effect không idempotent (gửi email mỗi lần gọi), bạn đang phá hợp đồng mà hạ tầng dựa vào.`
},
{
  id: 'qz-api-011',
  topic: 'api', level: 'senior',
  q: 'API public có giới hạn 100 request/phút cho mỗi API key. Một client vượt giới hạn. Response nào đúng chuẩn và hữu ích nhất cho client?',
  options: [
    '403 Forbidden kèm thông báo "quota exceeded" cho client',
    '503 Service Unavailable báo server quá tải tạm thời',
    '429 Too Many Requests kèm header Retry-After chỉ thời điểm thử lại',
    '400 Bad Request vì client gửi vượt quá hạn mức cho phép'
  ],
  answer: 2,
  explain: `**Đáp án đúng: 429 Too Many Requests kèm Retry-After.**

### Vì sao đúng
429 (RFC 6585) được định nghĩa đúng cho trường hợp "client gửi quá nhiều request trong một khoảng thời gian". Header {{Retry-After}} (RFC 9110, dạng số giây hoặc HTTP-date) cho client biết khi nào thử lại, giúp client backoff hợp lý thay vì dội liên tục.
~~~text
HTTP/1.1 429 Too Many Requests
Retry-After: 30
RateLimit-Policy / RateLimit: (draft IETF, nhiều API dùng X-RateLimit-Remaining)
~~~

### Vì sao các phương án còn lại sai
- **403**: nghĩa là không có quyền, retry vô ích. Client không biết chỉ cần chờ là được.
- **503**: báo lỗi **phía server**, sẽ kích hoạt alert, và đổ lỗi sai chỗ: server vẫn khoẻ, chỉ client này vượt hạn mức. (503 + Retry-After hợp lý khi chính server quá tải hoặc bảo trì.)
- **400**: request hoàn toàn hợp lệ về cú pháp và nội dung.

> Senior tip: trả về số request còn lại ngay cả khi chưa bị chặn, để client tự điều tiết. Ở phía client, kết hợp Retry-After với exponential backoff + jitter; nếu không, hàng nghìn client cùng retry đúng giây thứ 30 sẽ tạo đợt spike mới.`
},
{
  id: 'qz-api-012',
  topic: 'api', level: 'senior',
  q: 'Feed {{GET /notifications?page=3&size=20}} sắp xếp mới nhất trước. Trong lúc người dùng cuộn, có thông báo mới liên tục chèn vào đầu danh sách. Người dùng thấy thông báo bị lặp lại giữa các trang. Thiết kế nào giải quyết tận gốc?',
  options: [
    'Tăng size lên 100 để giảm tần suất gọi API xuống thấp',
    'Cache toàn bộ danh sách tại client ngay từ lần đầu tiên',
    'Đổi page số bắt đầu từ 0 thay vì 1 để khớp index',
    'Cursor (keyset) pagination: nextCursor mã hoá vị trí phần tử cuối trang'
  ],
  answer: 3,
  explain: `**Đáp án đúng: cursor (keyset) pagination.**

### Vì sao đúng
Offset pagination định nghĩa trang theo **vị trí**: trang 3 là phần tử thứ 41–60. Khi có 5 thông báo mới chèn lên đầu, mọi phần tử bị đẩy xuống 5 vị trí, nên 5 phần tử cuối trang 2 xuất hiện lại ở đầu trang 3 (ngược lại, khi có phần tử bị xoá thì bị **bỏ sót**). Cursor định nghĩa trang theo **giá trị**: "các phần tử cũ hơn (created_at, id) của phần tử cuối đã thấy", không bị ảnh hưởng bởi dữ liệu chèn thêm phía trước.
~~~text
GET /notifications?limit=20
-> { items: [...], nextCursor: "eyJ0IjoiMjAyNi0xMC0yOVQwODo..." }
GET /notifications?limit=20&cursor=eyJ0IjoiMjAyNi0xMC0yOVQwODo...
~~~
Thêm id vào cursor để phân định thứ tự khi nhiều phần tử trùng created_at.

### Vì sao các phương án còn lại sai
- **Tăng size**: chỉ giảm tần suất, không bỏ được việc dịch vị trí.
- **Cache toàn bộ ở client**: không khả thi với feed dài và bỏ lỡ dữ liệu mới.
- **Page bắt đầu từ 0**: chỉ đổi cách đánh số, vấn đề vẫn nguyên.

> Senior tip: cursor nên **opaque** (base64 của JSON, có thể ký HMAC) để sau này đổi cách sắp xếp mà không phá client. Đánh đổi: không nhảy tới "trang 57" được, nhưng với feed/infinite scroll thì không ai cần điều đó. Ở DB, cursor tương ứng với điều kiện {{(created_at, id) < (?, ?)}} trên index composite.`
},
{
  id: 'qz-api-013',
  topic: 'api', level: 'lead',
  multi: true,
  q: 'API {{/v1/orders}} đang có nhiều mobile app phiên bản cũ sử dụng. Thay đổi nào là **breaking change** cần phiên bản mới hoặc giai đoạn chuyển tiếp? (Chọn 2)',
  options: [
    'Đổi tên trường response totalPrice thành total',
    'Thêm trường mới discount (có thể null) vào response',
    'Biến query param optional "currency" thành bắt buộc',
    'Thêm endpoint mới GET /v1/orders/{id}/invoice',
    'Thêm query param optional "status" để lọc'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: đổi tên trường response; biến param optional thành bắt buộc.**

### Vì sao đúng
Breaking change là thay đổi khiến **client cũ đang đúng** trở nên sai:
- **Đổi tên trường response**: app cũ vẫn đọc {{totalPrice}}, giờ không thấy nữa, hiển thị trống hoặc crash.
- **Optional thành bắt buộc**: app cũ không gửi {{currency}}, giờ nhận 400.

Quy tắc dễ nhớ (Postel): **request chỉ được nới lỏng, response chỉ được thêm**.

### Vì sao các phương án còn lại sai
- **Thêm trường response**: client tuân thủ "tolerant reader" bỏ qua trường lạ. (Cần chắc client không deserialize nghiêm ngặt, ví dụ Jackson {{FAIL_ON_UNKNOWN_PROPERTIES}}; Spring Boot đã tắt cờ này mặc định.)
- **Thêm endpoint mới**: không ảnh hưởng gì tới các endpoint cũ.
- **Thêm param optional**: client cũ không gửi thì hành vi giữ như trước.

### Cách đổi tên an toàn (expand/contract)
1. Trả **cả hai** trường totalPrice và total.
2. Đánh dấu totalPrice deprecated (tài liệu, header {{Deprecation}}/{{Sunset}}).
3. Theo dõi số lượng client còn dùng, rồi mới xoá ở v2.

> Senior tip: với mobile app, phiên bản cũ có thể sống thêm vài năm. Hãy chạy **contract test** (Spring Cloud Contract, Pact) trong CI để phát hiện breaking change trước khi merge, thay vì đợi crash report.`
},
{
  id: 'qz-api-014',
  topic: 'api', level: 'senior',
  q: '{{POST /orders}} tạo đơn hàng thành công, server sinh id {{981}}. Response nào đúng ngữ nghĩa HTTP nhất?',
  options: [
    '201 Created kèm header Location: /orders/981 và body đơn vừa tạo',
    '200 OK trả về body {"success": true} mà thiếu Location',
    '202 Accepted kèm Location dù đơn hàng đã tạo xong hoàn toàn',
    '204 No Content dùng header tự đặt X-Order-Id thay vì Location'
  ],
  answer: 0,
  explain: `**Đáp án đúng: 201 Created kèm Location.**

### Vì sao đúng
RFC 9110: 201 nghĩa là request đã hoàn tất và **một hoặc nhiều resource mới được tạo**; resource chính được chỉ ra bởi header {{Location}} (hoặc URI của request nếu không có Location). Client (và gateway, SDK sinh tự động) biết ngay địa chỉ của resource mới để GET sau này. Trả kèm body chứa đơn vừa tạo giúp client khỏi phải gọi thêm một lần.
~~~java
URI uri = ServletUriComponentsBuilder.fromCurrentRequest()
        .path("/{id}").buildAndExpand(order.getId()).toUri();
return ResponseEntity.created(uri).body(OrderDto.from(order));
~~~

### Vì sao các phương án còn lại sai
- **200 + success: true**: client vẫn chạy được nhưng mất thông tin "đã tạo mới" và vị trí resource; trường success lặp lại điều status code đã nói.
- **202 Accepted**: dành cho việc **chưa** xử lý xong (bất đồng bộ); ở đây đơn đã tạo xong.
- **204 + header tự đặt**: 204 nghĩa là không có nội dung, dùng header riêng để truyền id là phát minh lại thứ Location đã chuẩn hoá.

> Senior tip: nếu tạo đơn xong nhưng việc xử lý tiếp (thanh toán, kho) chạy bất đồng bộ, vẫn trả 201 cho resource "order" với {{status: PENDING}}, rồi client theo dõi trạng thái. Đừng lẫn "resource đã tạo" với "quy trình nghiệp vụ đã xong".`
},
{
  id: 'qz-api-015',
  topic: 'api', level: 'senior',
  q: 'Endpoint {{GET /me/profile}} trả dữ liệu cá nhân. Bạn muốn: browser được giữ bản sao nhưng **mỗi lần dùng phải hỏi lại server** (có thể nhận 304 nếu chưa đổi), và CDN/proxy dùng chung không được lưu. Header nào phù hợp nhất?',
  options: [
    'Cache-Control: no-store cấm lưu mọi nơi mỗi lần tải đầy đủ',
    'Cache-Control: private, no-cache kèm ETag để revalidate',
    'Cache-Control: public, max-age=0 cho phép CDN lưu bản sao',
    'Pragma: no-cache header cũ chỉ dùng trong request HTTP/1.0'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Cache-Control: private, no-cache kèm ETag.**

### Vì sao đúng
- {{no-cache}} **không** có nghĩa "không cache". Nó cho phép lưu nhưng bắt buộc **revalidate** với server trước mỗi lần dùng. Kết hợp ETag, client gửi {{If-None-Match}}, server trả 304 (không body) nếu chưa đổi, tiết kiệm băng thông mà vẫn luôn mới.
- {{private}}: chỉ cache riêng của người dùng (browser) được lưu; cache dùng chung (CDN, proxy) không được lưu, tránh lộ dữ liệu người này cho người khác.

### Vì sao các phương án còn lại sai
- **no-store**: cấm lưu ở bất kỳ đâu, mỗi lần đều tải đầy đủ, không tận dụng được 304. Hợp với dữ liệu cực nhạy cảm (số thẻ), nhưng không đúng yêu cầu ở đây.
- **public, max-age=0**: {{public}} cho phép CDN lưu dữ liệu cá nhân, vi phạm yêu cầu, rủi ro rò rỉ.
- **Pragma: no-cache**: header của HTTP/1.0, chỉ có ý nghĩa trong request, RFC 9111 đã đánh dấu deprecated; không thay được Cache-Control.

> Senior tip: sự cố kinh điển là CDN cache nhầm response cá nhân (do thiếu private hoặc cấu hình cache theo path) và trả trang của người A cho người B. Với endpoint có Authorization, hãy đặt Cache-Control tường minh thay vì tin vào mặc định của CDN. Spring Security mặc định thêm {{Cache-Control: no-cache, no-store, max-age=0, must-revalidate}} cho response, nên muốn bật 304 phải chủ động cấu hình lại.`
},
{
  id: 'qz-api-016',
  topic: 'api', level: 'lead',
  q: 'Endpoint {{POST /api/v1/payments}} chuyển vĩnh viễn sang {{/api/v2/payments}}. Bạn muốn client cũ được chuyển hướng tự động mà **giữ nguyên method POST và body**. Dùng mã nào?',
  options: [
    '301 Moved Permanently (thường đổi POST thành GET khi chuyển hướng)',
    '302 Found (tạm thời, cũng thường đổi POST thành GET khi chuyển)',
    '308 Permanent Redirect (vĩnh viễn, bắt buộc giữ method và body)',
    '303 See Other (luôn chuyển sang GET, dùng cho Post/Redirect/Get)'
  ],
  answer: 2,
  explain: `**Đáp án đúng: 308 Permanent Redirect.**

### Vì sao đúng
308 (RFC 9110) là chuyển hướng vĩnh viễn và **cấm** client đổi method: POST vẫn là POST, body được gửi lại. Cặp tương ứng cho chuyển hướng tạm thời là 307.

| Mã | Vĩnh viễn? | Giữ method? |
|---|---|---|
| 301 | có | không đảm bảo (POST thường thành GET) |
| 302 | không | không đảm bảo |
| 303 | không | luôn chuyển thành GET |
| 307 | không | có |
| 308 | có | có |

### Vì sao các phương án còn lại sai
- **301**: vì lý do lịch sử, browser và nhiều client đổi POST thành GET khi theo 301, nên body thanh toán bị mất. RFC 9110 cho phép hành vi đó.
- **302**: tạm thời, và cũng có vấn đề đổi POST thành GET như 301.
- **303**: được thiết kế để **cố ý** đổi sang GET (mẫu Post/Redirect/Get), ngược hẳn yêu cầu.

> Senior tip: với API thanh toán, đừng phụ thuộc vào redirect: nhiều HTTP client không tự follow redirect cho POST (vì lý do an toàn), có client còn bỏ header Authorization khi redirect. Redirect chỉ là lưới an toàn; hãy thông báo deprecation, dùng header {{Sunset}}, và theo dõi traffic tới endpoint cũ.`
},
{
  id: 'qz-api-017',
  topic: 'api', level: 'senior',
  q: 'Team thống nhất trả lỗi theo RFC 9457 (Problem Details for HTTP APIs). Phát biểu nào đúng?',
  options: [
    'Các trường type, title, status, detail, instance đều bắt buộc phải có',
    'Không được thêm trường nào ngoài 5 trường chuẩn của RFC',
    'Content-Type bắt buộc là application/json như response thường',
    'type là URI định danh loại lỗi (mặc định about:blank); cho phép extension; media type application/problem+json'
  ],
  answer: 3,
  explain: `**Đáp án đúng: type là định danh chính (mặc định about:blank), cho phép extension, media type application/problem+json.**

### Vì sao đúng
RFC 9457 (thay RFC 7807):
- {{type}}: URI xác định **loại** lỗi; client nên phân nhánh theo type, không parse {{title}}/{{detail}} (dành cho người đọc, có thể được dịch). Không có type thì coi như {{"about:blank"}}.
- Mọi trường đều **tuỳ chọn**; extension member được phép để mang thêm dữ liệu máy đọc được.
~~~json
{
  "type": "https://api.shop.vn/problems/insufficient-funds",
  "title": "Số dư không đủ",
  "status": 422,
  "detail": "Số dư 30.000 nhỏ hơn số tiền 50.000",
  "instance": "/payments/abc123",
  "balance": 30000
}
~~~

### Vì sao các phương án còn lại sai
- **5 trường bắt buộc**: sai, tất cả đều tuỳ chọn.
- **Không được thêm trường**: sai, extension member là tính năng chính thức; client phải bỏ qua extension mà nó không hiểu.
- **application/json**: RFC đăng ký media type riêng {{application/problem+json}} (và {{application/problem+xml}}).

> Senior tip: Spring 6 có {{ProblemDetail}} và {{ErrorResponse}}; bật {{spring.mvc.problemdetails.enabled=true}} để các lỗi mặc định của Spring MVC cũng theo format này. Đừng đưa stack trace hay câu SQL vào {{detail}}, hãy log chúng kèm trace id rồi trả trace id cho client.`
},
{
  id: 'qz-api-018',
  topic: 'api', level: 'lead',
  q: 'Bạn thiết kế giao tiếp giữa 2 service nội bộ (đều Java): khoảng 20.000 lời gọi/giây, cần latency thấp, hợp đồng kiểu chặt, và có một luồng server đẩy cập nhật giá liên tục. API public cho đối tác và web frontend vẫn giữ REST. Lựa chọn nào hợp lý nhất cho phần nội bộ?',
  options: [
    'gRPC trên HTTP/2 với Protobuf: binary nhỏ, sinh code từ .proto, hỗ trợ server streaming',
    'SOAP với WSDL định nghĩa hợp đồng chặt nhưng XML nặng và không có streaming',
    'REST/JSON qua HTTP/1.1 dùng polling giây cho luồng cập nhật giá liên tục',
    'GraphQL cho client tự chọn trường nhưng tốn chi phí parse/resolve cao'
  ],
  answer: 0,
  explain: `**Đáp án đúng: gRPC (HTTP/2 + Protobuf).**

### Vì sao đúng
- **Hiệu năng**: Protobuf là binary, nhỏ hơn và parse nhanh hơn JSON; HTTP/2 multiplex nhiều lời gọi trên một connection, giảm chi phí kết nối ở 20.000 rps.
- **Hợp đồng chặt**: file {{.proto}} là nguồn sự thật duy nhất, sinh stub cho cả client lẫn server; quy tắc tiến hoá rõ ràng (không tái sử dụng số field).
- **Streaming**: gRPC hỗ trợ server streaming, client streaming và bidirectional, nên luồng đẩy giá là tính năng có sẵn.

### Vì sao các phương án còn lại sai
- **SOAP**: hợp đồng chặt nhưng XML nặng, chậm, hệ sinh thái lỗi thời, không có streaming tự nhiên.
- **REST + polling**: polling mỗi giây vừa trễ vừa lãng phí, và JSON/HTTP 1.1 tốn hơn ở thông lượng cao. REST vẫn là lựa chọn tốt cho API public.
- **GraphQL**: mạnh khi nhiều client cần hình dạng dữ liệu khác nhau (BFF cho frontend), nhưng thêm chi phí parse/resolve và không nhắm tới RPC nội bộ thông lượng cao.

> Senior tip: gRPC có cái giá vận hành: load balancer L4 không cân bằng được vì connection HTTP/2 sống lâu (cần L7 như Envoy, hoặc client-side LB), khó debug bằng curl (dùng grpcurl), browser không gọi trực tiếp được (cần gRPC-Web). Hãy đặt deadline cho mọi lời gọi.`
},
{
  id: 'qz-api-019',
  topic: 'api', level: 'lead',
  q: 'Bạn cung cấp webhook gửi sự kiện thanh toán tới server của đối tác. Đối tác cần xác minh request đúng là do bạn gửi, chưa bị sửa, và không bị gửi lại (replay) bởi kẻ tấn công. Thiết kế nào đúng?',
  options: [
    'Chỉ dùng HTTPS là đủ để bảo vệ cả ba yêu cầu trên',
    'Ký HMAC-SHA256 trên timestamp + raw body, so sánh constant-time, kiểm tra timestamp lệch',
    'Whitelist IP nguồn của bạn tại phía đối tác để chặn request giả',
    'Đặt API key cố định trong query string URL webhook cho dễ xác thực'
  ],
  answer: 1,
  explain: `**Đáp án đúng: chữ ký HMAC trên timestamp + raw body, so sánh constant-time, kiểm tra timestamp.**

### Vì sao đúng
- **Xác thực nguồn và toàn vẹn**: chỉ bạn và đối tác biết secret; sửa một byte body là chữ ký sai.
- **Chống replay**: timestamp nằm trong phần được ký, phía nhận từ chối nếu lệch quá cửa sổ (ví dụ 5 phút), kết hợp lưu event id đã xử lý để chống trùng trong cửa sổ đó.
- **Tính trên raw body**: parse JSON rồi serialize lại có thể đổi thứ tự hay khoảng trắng, làm chữ ký không khớp.
~~~java
Mac mac = Mac.getInstance("HmacSHA256");
mac.init(new SecretKeySpec(secret, "HmacSHA256"));
byte[] expected = mac.doFinal((timestamp + "." + rawBody).getBytes(UTF_8));
boolean ok = MessageDigest.isEqual(expected, HexFormat.of().parseHex(sigHeader)); // constant-time
~~~

### Vì sao các phương án còn lại sai
- **Chỉ HTTPS**: mã hoá đường truyền, nhưng bất kỳ ai biết URL webhook cũng gửi được request giả, và không chống replay.
- **Whitelist IP**: hữu ích như lớp phụ, nhưng IP cloud thay đổi, có thể bị dùng chung, và không bảo vệ toàn vẹn hay chống replay.
- **API key trong query string**: lộ trong log của proxy/server, không bảo vệ body, không chống replay.

> Senior tip: hỗ trợ **nhiều secret cùng lúc** để xoay vòng (rotate) không downtime, ký và gửi kèm id của secret. Phía gửi cần retry với backoff và đánh id sự kiện để phía nhận xử lý idempotent, vì webhook về bản chất là at-least-once.`
},
{
  id: 'qz-api-020',
  topic: 'api', level: 'lead',
  q: 'Hệ thống dùng JWT access token tự chứa (stateless), TTL 24 giờ. Một nhân viên nghỉ việc, admin vô hiệu hoá tài khoản nhưng người đó vẫn gọi API được thêm nhiều giờ. Thiết kế lại thế nào là hợp lý nhất?',
  options: [
    'Đổi thuật toán ký từ HS256 sang RS256',
    'Xoá token khỏi localStorage của trình duyệt người đó từ phía server',
    'Access token ngắn hạn (5–15 phút) + refresh token lưu phía server có thể thu hồi (rotation); với thao tác nhạy cảm thì kiểm tra thêm danh sách thu hồi (denylist theo jti/user)',
    'Mã hoá payload JWT bằng JWE'
  ],
  answer: 2,
  explain: `**Đáp án đúng: access token ngắn hạn + refresh token có thể thu hồi, kèm denylist cho thao tác nhạy cảm.**

### Vì sao đúng
JWT tự chứa được server xác minh chỉ bằng chữ ký và {{exp}}, **không hỏi DB**; đó vừa là ưu điểm (scale) vừa là nhược điểm: không có cách "thu hồi" token đã phát. Cách cân bằng phổ biến:
- Access token sống ngắn, nên thời gian "lọt lưới" sau khi khoá tài khoản tối đa vài phút.
- Refresh token lưu phía server (hoặc có trạng thái), khi khoá tài khoản thì thu hồi ngay; rotation (mỗi lần refresh đổi token mới, phát hiện token cũ bị dùng lại) chống đánh cắp.
- Với hành động nhạy cảm (chuyển tiền, đổi quyền), kiểm tra thêm denylist trong Redis theo {{jti}} hoặc "token phát trước thời điểm X của user thì từ chối".

### Vì sao các phương án còn lại sai
- **HS256 sang RS256**: chỉ đổi cách ký/xác minh (khoá đối xứng hay bất đối xứng), không giải quyết việc thu hồi.
- **Xoá localStorage từ server**: server không thể điều khiển storage của client; kẻ giữ token có thể đã copy nó.
- **JWE**: mã hoá nội dung để giấu claim, token vẫn hợp lệ tới khi hết hạn.

> Senior tip: đây là câu hỏi "stateless có giá của nó". Trả lời tốt phải nêu đánh đổi: denylist khiến mỗi request lại phải tra cứu, nên chỉ áp dụng cho endpoint nhạy cảm, hoặc dùng opaque token + introspection (có cache ngắn) khi yêu cầu thu hồi tức thì là bắt buộc.`
},
{
  id: 'qz-api-021',
  topic: 'api', level: 'senior',
  q: 'Endpoint {{POST /orders}} chỉ chấp nhận JSON. Một client gửi body XML với header {{Content-Type: application/xml}}. Theo RFC 9110, server nên trả mã nào?',
  options: [
    '406 Not Acceptable',
    '400 Bad Request',
    '501 Not Implemented',
    '415 Unsupported Media Type'
  ],
  answer: 3,
  explain: `**Đáp án đúng: 415 Unsupported Media Type.**

### Vì sao đúng
415 nghĩa là server từ chối vì **định dạng nội dung client gửi lên** (Content-Type, hoặc Content-Encoding) không được hỗ trợ cho resource này. RFC 9110 khuyến nghị kèm header {{Accept}} (trong response) để cho biết server chấp nhận định dạng nào, hoặc {{Accept-Encoding}} nếu vấn đề là encoding. Spring MVC tự trả 415 ({{HttpMediaTypeNotSupportedException}}) khi không có message converter nào đọc được Content-Type đó cho {{@RequestBody}}.

### Vì sao các phương án còn lại sai
- **406 Not Acceptable**: liên quan tới **response**: client yêu cầu qua header {{Accept}} một định dạng mà server không trả được (ví dụ Accept: application/xml trong khi server chỉ có JSON). Dễ nhầm với 415.
- **400**: quá chung chung; có mã chính xác hơn thì nên dùng.
- **501**: dành cho trường hợp server không hỗ trợ **method** đó cho bất kỳ resource nào, lỗi phía server.

> Senior tip: mẹo nhớ: **415 là về thứ client gửi lên (Content-Type), 406 là về thứ client muốn nhận (Accept)**. Kiểm tra cả hai trong contract test, vì gateway hoặc WAF đôi khi viết đè mã lỗi khiến client nhận 400 chung chung khó debug.`
},
{
  id: 'qz-api-022',
  topic: 'api', level: 'senior',
  q: 'Bạn chọn thuật toán rate limit cho API gateway: giới hạn trung bình 10 request/giây cho mỗi client, nhưng vẫn cho phép **burst** ngắn tới 50 request (ví dụ app mở màn hình gọi nhiều API cùng lúc). Thuật toán nào đáp ứng tự nhiên nhất?',
  options: [
    'Token bucket: dung lượng 50 token, nạp 10 token/giây; mỗi request tiêu 1 token, hết token thì trả 429',
    'Fixed window counter: tối đa 10 request trong mỗi giây theo đồng hồ',
    'Leaky bucket dạng hàng đợi xả đều 10 request/giây',
    'Giới hạn số connection đồng thời tối đa 10'
  ],
  answer: 0,
  explain: `**Đáp án đúng: token bucket.**

### Vì sao đúng
Token bucket tách bạch hai tham số: **tốc độ nạp** (trung bình dài hạn = 10/giây) và **dung lượng** (burst tối đa = 50). Client im lặng 5 giây tích đủ 50 token và có thể dùng một lúc; sau đó bị giới hạn về đúng 10/giây. Cài đặt chỉ cần lưu (số token, thời điểm cập nhật cuối), dễ làm nguyên tử trên Redis bằng Lua script. Đây là thuật toán mà nhiều gateway (AWS API Gateway, Bucket4j, Envoy local rate limit) dùng.

### Vì sao các phương án còn lại sai
- **Fixed window 10/giây**: không cho phép burst 50; còn có lỗi biên cửa sổ: 10 request cuối giây trước + 10 request đầu giây sau tạo ra 20 request trong khoảng rất ngắn.
- **Leaky bucket dạng hàng đợi**: làm đầu ra **đều đặn**, burst bị xếp hàng và trễ thay vì được phục vụ ngay; hợp với bảo vệ downstream nhạy cảm, không hợp với yêu cầu ở đây.
- **Giới hạn connection đồng thời**: kiểm soát concurrency, không phải tốc độ; request nhanh có thể vượt xa 10/giây, request chậm thì bị chặn oan.

> Senior tip: trong hệ thống nhiều instance, rate limit cục bộ ở từng pod sẽ nhân giới hạn lên theo số pod; cần store chung (Redis) hoặc chia giới hạn theo số instance. Khi Redis lỗi, quyết định trước là fail-open (cho qua) hay fail-closed (chặn) tuỳ mức độ quan trọng của API.`
},
{
  id: 'qz-spring-021',
  topic: 'spring', level: 'lead',
  q: `Trong cùng một bean {{OrderService}}, {{handle()}} có {{@Transactional}} và được controller gọi qua proxy. Bên trong {{handle()}} gọi {{this.audit()}}; {{audit()}} cũng khai báo {{@Transactional}}. Transaction nào chạy cho {{audit()}}?
~~~java
@Transactional
public void handle() {
    audit();          // gọi this, không qua bean khác
}

@Transactional
public void audit() { auditRepo.save(...); }
~~~`,
  options: [
    'audit() tạo một transaction MỚI (REQUIRES_NEW) vì nó có {{@Transactional}} riêng',
    'audit() chạy trong transaction của {{handle()}} nếu có, còn {{@Transactional}} của chính audit() bị bỏ qua vì this() không đi qua proxy',
    'audit() chạy không transaction, và {{handle()}} cũng mất transaction vì đã gọi this()',
    'Spring ném BeanCurrentlyInCreationException vì bean tự gọi chính nó'
  ],
  answer: 1,
  explain: `**Đáp án đúng: audit() không tạo transaction riêng; nó chạy trong transaction của handle() (nếu có), còn @Transactional của chính audit() bị bỏ qua.**

### Vì sao đúng
Spring AOP hoạt động bằng **proxy** — một lớp bao quanh bean. Chỉ lời gọi **từ ngoài đi vào qua proxy** mới kích hoạt advice như @Transactional, @Async, @Cacheable. {{this.audit()}} là gọi trực tiếp object gốc, proxy bị bỏ qua hoàn toàn, nên @Transactional trên audit() không có tác dụng. Transaction của handle() là thật (vì handle() được controller gọi qua proxy); audit() chỉ là method thường chạy bên trong transaction đó.

### Vì sao quan trọng
Nếu audit() là **entry point** (được gọi trực tiếp từ controller qua proxy) thì nó vẫn có transaction riêng. Nhưng ở đây nó là method nội bộ: nếu handle() không có transaction, audit() chạy với autocommit (mỗi câu INSERT một transaction riêng, không rollback được). Đây là bẫy "im lặng": không lỗi compile, không log cảnh báo.

### Vì sao các phương án còn lại sai
- **audit() tạo transaction mới (REQUIRES_NEW)**: @Transactional mặc định là REQUIRED, không phải REQUIRES_NEW; và ở đây nó còn bị bỏ qua do self-invocation.
- **handle() cũng mất transaction**: handle() được gọi qua proxy nên vẫn có transaction; chỉ lời gọi this() bên trong mới bỏ qua proxy.
- **BeanCurrentlyInCreationException**: lỗi đó thuộc về vòng phụ thuộc lúc khởi động, không liên quan lời gọi method lúc chạy.

### Cách sửa
Tách audit() sang một bean khác rồi gọi qua bean đó (sạch nhất), hoặc dùng {{AopContext.currentProxy()}} với {{@EnableAspectJAutoProxy(exposeProxy = true)}}, hoặc tự quản lý bằng {{TransactionTemplate}}. Xem qz-spring-029 (cách khắc phục) và qz-spring-053 (thứ tự các bước transaction).

> Senior tip: khi review, tìm các lời gọi this.method() tới method có @Transactional/@Async/@Cacheable trong cùng class — đó là nơi transaction/async "biến mất" mà không ai để ý.`
},
{
  id: 'qz-spring-022',
  topic: 'spring', level: 'senior',
  multi: true,
  q: 'Về bean scope trong Spring Framework, phát biểu nào đúng? (Chọn 2)',
  options: [
    'singleton là scope mặc định: mỗi IoC container chỉ tạo một instance và chia sẻ cho mọi lời gọi',
    'request scope tạo một instance mới cho mỗi HTTP session',
    'prototype tạo instance mới mỗi lần có bean yêu cầu (getBean hoặc lúc inject); Spring không giữ tham chiếu để quản lý vòng đời sau khi tạo',
    'application scope tạo instance mới mỗi ServletContext',
    'singleton bean được tạo lại mỗi lần có request HTTP mới'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: singleton là scope mặc định; prototype tạo instance mới mỗi lần được yêu cầu.**

### Vì sao đúng
Scope quyết định bean được tạo bao nhiêu lần và sống ở đâu. Bảng tóm tắt các scope hay dùng:

| Scope | Khoảng sống | Ghi chú |
|---|---|---|
| singleton | một instance cho mỗi IoC container | mặc định, dùng chung |
| prototype | một instance mới mỗi lần getBean/inject | Spring không quản lý vòng đời sau khi tạo |
| request | một instance cho mỗi HTTP request | cần web context |
| session | một instance cho mỗi HTTP session | cần web context |
| application | một instance cho mỗi ServletContext | giống singleton ở mức servlet |

- {{singleton}} là mặc định: cả ứng dụng dùng chung một object.
- {{prototype}}: mỗi lần có bean khác yêu cầu (hoặc bạn gọi getBean), Spring tạo object mới và **không** giữ tham chiếu — nghĩa là {{@PreDestroy}}/destroy-method **không** được gọi cho prototype.

### Vì sao các phương án còn lại sai
- **request scope tạo mới mỗi HTTP session**: nhầm với session scope; request scope là mỗi **request**, session scope mới là mỗi session.
- **application scope tạo mới mỗi ServletContext**: application scope chỉ có **một** instance cho mỗi ServletContext, không "tạo mới mỗi".
- **singleton tạo lại mỗi request**: singleton sống suốt vòng đời context, không tạo lại theo request.

### Bẫy thường gặp
Inject một bean {{prototype}} vào một bean {{singleton}} thì singleton chỉ nhận **đúng một** instance lúc nó được tạo, mọi lời gọi sau dùng lại object đó (xem qz-spring-043). Muốn mỗi lần dùng một instance mới, hãy lấy qua {{ObjectProvider}}/{{ApplicationContext}}/{{@Lookup}}, hoặc dùng {{@Scope(proxyMode = ...)}}.

> Senior tip: prototype "không được quản lý" nghĩa là không có callback hủy — nếu prototype giữ resource (file, connection) thì chính bạn phải đóng, vì Spring không gọi destroy cho nó.`
},
{
  id: 'qz-spring-023',
  topic: 'spring', level: 'lead',
  q: 'Ứng dụng Spring Boot 3 dùng spring-boot-starter-data-redis. Bean {{RedisTemplate}} do auto-configuration của Boot tạo. Trường hợp nào auto-configuration này KHÔNG tạo bean đó?',
  options: [
    'Khi classpath có starter, auto-configuration luôn tạo bean kể cả người dùng đã tự khai báo bean {{RedisTemplate}}',
    'Chỉ khi active profile là {{prod}}',
    'Khi không có class {{RedisTemplate}} trên classpath, hoặc người dùng đã tự khai báo một bean {{RedisTemplate}}',
    'Khi thuộc tính {{spring.autoconfigure.enabled=false}} — thuộc tính này bắt buộc phải đặt'
  ],
  answer: 2,
  explain: `**Đáp án đúng: khi thiếu class trên classpath, hoặc người dùng đã tự khai báo bean cùng loại.**

### Vì sao đúng
Auto-configuration là cách Spring Boot đoán giúp bạn các bean thường dùng dựa trên **điều kiện**. Hai điều kiện quan trọng nhất:
- {{@ConditionalOnClass}}: chỉ áp dụng khi một class có trên classpath (ở đây là {{RedisTemplate}}). Thiếu dependency thì auto-config bị bỏ qua hoàn toàn.
- {{@ConditionalOnMissingBean}}: chỉ tạo bean khi context **chưa có** bean cùng loại. Nếu bạn tự khai báo {{@Bean RedisTemplate}}, Boot lùi lại, không tạo bean của nó.

Các điều kiện được **AND** lại: chỉ cần một điều kiện sai thì auto-config không áp dụng.

### Vì sao các phương án còn lại sai
- **Luôn tạo bean khi có starter**: sai, người dùng tự khai báo bean thì {{@ConditionalOnMissingBean}} khiến Boot nhường quyền.
- **Chỉ khi profile prod**: auto-config không phụ thuộc profile; nó dựa vào classpath và bean đã có.
- **spring.autoconfigure.enabled=false**: không có thuộc tính này. Muốn loại trừ một auto-config, dùng {{@SpringBootApplication(exclude = ...)}} hoặc {{spring.autoconfigure.exclude}} trỏ đúng tên class.

### Cách kiểm tra
Chạy ứng dụng với {{--debug}} để mở Condition Evaluation Report: phần "Positive matches" cho biết auto-config nào đã áp dụng, "Negative matches" giải thích vì sao từng auto-config bị loại (ví dụ "Did not find 'some.Class' on the classpath"). Xem qz-spring-042 và qz-spring-050.

> Senior tip: khi tự viết starter, luôn kết hợp @ConditionalOnClass, @ConditionalOnMissingBean và @ConditionalOnProperty để người dùng dễ tắt/tùy biến; đừng để starter "giành" bean với code của họ.`
},
{
  id: 'qz-spring-024',
  topic: 'spring', level: 'lead',
  multi: true,
  q: 'Với {{@TransactionalEventListener}}, phát biểu nào đúng về các phase? (Chọn 2)',
  options: [
    'AFTER_COMMIT chạy sau khi transaction commit thành công',
    'BEFORE_COMMIT chạy sau khi transaction đã commit',
    'AFTER_ROLLBACK chạy sau khi transaction rollback',
    'AFTER_COMPLETION chạy trước khi transaction kết thúc',
    'Nếu publish khi không có transaction, listener mặc định vẫn chạy'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: AFTER_COMMIT chạy sau commit thành công; AFTER_ROLLBACK chạy sau rollback.**

### Vì sao đúng
{{@TransactionalEventListener}} cho phép gắn listener vào một giai đoạn cụ thể của transaction:
- {{AFTER_COMMIT}}: chạy sau khi commit **thành công** — đây là phase mặc định, phù hợp gửi email/thông báo "đơn hàng đã đặt".
- {{AFTER_ROLLBACK}}: chạy sau khi rollback — phù hợp ghi log/audit "thao tác đã hủy".
- {{AFTER_COMPLETION}}: chạy sau khi transaction **kết thúc** (cả commit lẫn rollback), dùng khi cần dọn dẹp trong cả hai trường hợp.

### Vì sao các phương án còn lại sai
- **BEFORE_COMMIT chạy sau commit**: BEFORE_COMMIT chạy **trước** khi commit, vẫn còn trong transaction, còn có thể ảnh hưởng dữ liệu.
- **AFTER_COMPLETION chạy trước khi kết thúc**: ngược lại, nó chạy **sau** khi transaction đã kết thúc.
- **Không có transaction thì listener mặc định vẫn chạy**: sai. Mặc định {{fallbackExecution = false}}, không có transaction thì listener **bị bỏ qua im lặng** (xem qz-spring-048). Muốn chạy cả khi không có transaction thì đặt {{fallbackExecution = true}}.

### Lưu ý
Trong AFTER_COMMIT, transaction đã kết thúc: nếu listener cần ghi DB, nó phải tự mở transaction mới ({{REQUIRES_NEW}}) hoặc để method có {{@Transactional}} trên một bean khác. Xem qz-spring-015.

> Senior tip: AFTER_COMMIT vẫn có khe hở — commit xong mà pod chết trước khi gửi mail thì event mất. Với event bắt buộc phải tới nơi (thanh toán, tồn kho), dùng transactional outbox.`
},
{
  id: 'qz-jpa-021',
  topic: 'jpa', level: 'lead',
  q: 'Batch insert 5.000 dòng bằng saveAll đã bật hibernate.jdbc.batch_size=100, nhưng log vẫn in 5.000 câu INSERT riêng lẻ. Nguyên nhân gốc và cách sửa?',
  options: [
    'batch_size chỉ hỗ trợ MySQL, PostgreSQL bỏ qua tham số này',
    'Thiếu hibernate.order_inserts=true; chỉ cần thêm là batch chạy',
    'Entity dùng GenerationType.IDENTITY: Hibernate phải INSERT ngay để lấy khóa, nên không gom được batch; đổi sang SEQUENCE (pooled optimizer)',
    'saveAll luôn chạy tuần tự; đổi sang parallelStream là batch'
  ],
  answer: 2,
  explain: `**Đáp án đúng: IDENTITY buộc Hibernate INSERT ngay để lấy khóa, phá batching.**

### Vì sao đúng
Với {{GenerationType.IDENTITY}}, cơ sở dữ liệu sinh khóa **ngay khi câu INSERT chạy** (identity column / auto_increment). Hibernate cần khóa đó để đưa entity vào persistence context (khóa là "địa chỉ" của entity trong sổ tay), nên nó **phải** thực thi INSERT ngay tại {{persist()}} rồi đọc generated key. Không thể hoãn để gom nhiều INSERT thành một batch → mỗi dòng một round-trip.

Với {{GenerationType.SEQUENCE}}, Hibernate gọi sequence một lần lấy **một khối** khóa (allocationSize = 50, pooled optimizer) rồi cấp dần trong bộ nhớ. Vì đã biết khóa trước, entity có thể nằm chờ trong session và INSERT được gom thành batch lúc flush. Kèm theo {{hibernate.order_inserts=true}} để các INSERT cùng bảng nằm cạnh nhau, và {{flush()}} + {{clear()}} mỗi lô để session không phình.

### Vì sao các phương án còn lại sai
- **batch_size chỉ hỗ trợ MySQL**: sai, {{hibernate.jdbc.batch_size}} áp dụng cho INSERT/UPDATE/DELETE trên mọi DB; vấn đề nằm ở IDENTITY chứ không phải DB.
- **Thiếu order_inserts là nguyên nhân**: {{order_inserts}} chỉ sắp xếp thứ tự câu lệnh để batch hiệu quả hơn; nó **không** gỡ được ràng buộc "phải INSERT ngay" của IDENTITY.
- **parallelStream**: chạy song song không làm Hibernate gộp batch; còn thêm rủi ro về thread và transaction.

### Cách sửa
Đổi sang SEQUENCE + allocationSize (PostgreSQL), hoặc TABLE generator (MySQL không có sequence), kết hợp batch_size và flush/clear theo lô. Với hàng chục triệu dòng, cân nhắc bỏ JPA, dùng JdbcTemplate.batchUpdate hoặc COPY. Xem qz-jpa-015 và qz-jpa-036.

> Senior tip: trên PostgreSQL nhớ để INCREMENT BY của sequence khớp allocationSize; trên MySQL thêm reWriteBatchedInserts=true vào JDBC URL để driver gộp thành INSERT nhiều VALUES, thường nhanh thêm 2–3 lần.`
},
{
  id: 'qz-jpa-022',
  topic: 'jpa', level: 'lead',
  multi: true,
  q: 'Bạn cần chạy bulk update an toàn trong transaction để entity cũ trong persistence context không làm hỏng dữ liệu. Cấu hình nào đúng? (Chọn 2)',
  options: [
    '@Modifying(clearAutomatically = true, flushAutomatically = true): flush các thay đổi đang chờ TRƯỚC khi chạy bulk, clear session SAU đó',
    'Sau bulk update, gọi em.clear() để lần đọc sau lấy dữ liệu mới từ DB',
    '@Modifying mặc định đã tự flush và clear, không cần khai báo gì',
    'Bulk update tự cập nhật mọi entity đang managed nên không cần clear',
    'Bulk update không cần @Transactional vì nó tự mở transaction'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: bật flushAutomatically + clearAutomatically, hoặc tự clear sau bulk.**

### Vì sao đúng
Câu bulk ({{@Modifying @Query("update ...")}}) đi **thẳng** xuống DB, không cập nhật các object đang nằm trong persistence context. Nếu session còn giữ entity cũ, hai rủi ro xảy ra:
- Bạn đọc lại entity và thấy **giá trị cũ** (stale) vì Hibernate trả về bản trong bộ nhớ.
- Nếu entity đó đang dirty, lúc flush Hibernate có thể **ghi đè** giá trị cũ lên dữ liệu vừa bulk update.

Hai cờ của {{@Modifying}} giải quyết đúng vấn đề:
- {{flushAutomatically = true}}: flush các thay đổi đang chờ **trước** khi chạy bulk, để bulk không ghi đè mất thay đổi chưa flush.
- {{clearAutomatically = true}}: clear session **sau** khi chạy bulk, để lần đọc sau lấy dữ liệu mới từ DB.

### Vì sao các phương án còn lại sai
- **Mặc định đã tự flush/clear**: mặc định cả hai cờ là {{false}}; phải chủ động bật.
- **Bulk tự cập nhật entity managed**: bulk bỏ qua persistence context, không đụng tới entity trong session.
- **Không cần @Transactional**: {{@Modifying}} thiếu {{@Transactional}} sẽ ném {{TransactionRequiredException}}.

### Khi nào dùng bulk
Bulk update chỉ nên dùng cho hàng nghìn dòng trở lên (import, dọn dữ liệu). Với vài chục dòng, load entity rồi sửa bằng setter an toàn và dễ đọc hơn. Xem qz-jpa-032 để hiểu chi tiết cạm bẫy ghi đè.

> Senior tip: nếu chỉ cần clear mà không cần flush, đặt {{clearAutomatically = true}}; nếu cần cả hai, đặt cả hai. Đừng bật bừa vì flushAutomatically sẽ đẩy mọi thay đổi đang chờ xuống DB sớm hơn bạn dự kiến.`
},
{
  id: 'qz-jpa-023',
  topic: 'jpa', level: 'lead',
  q: 'Màn hình danh sách chỉ cần id, tên, trạng thái của 10.000 đơn hàng, còn entity {{Order}} có 40 cột. Vì sao nên dùng DTO/interface projection thay vì trả entity đầy đủ?',
  options: [
    'Vì projection làm số câu SQL giảm còn một câu duy nhất',
    'Vì entity không thể dùng cho màn hình danh sách',
    'Vì projection tự động bật second-level cache',
    'Vì projection chỉ SELECT các cột cần, không tạo entity managed, nên giảm I/O, heap và chi phí dirty checking'
  ],
  answer: 3,
  explain: `**Đáp án đúng: projection chỉ SELECT các cột cần và không tạo entity managed.**

### Vì sao đúng
Khi trả entity đầy đủ, Hibernate SELECT **toàn bộ 40 cột**, tạo 10.000 entity managed, mỗi entity giữ một snapshot để dirty checking. Với màn hình chỉ cần 3 cột, đó là lãng phí I/O, heap và CPU. Projection (interface hoặc class/record) chỉ định đúng tập cột cần:
~~~java
interface OrderRow { Long getId(); String getName(); String getStatus(); }
~~~
Spring Data sinh query chỉ chọn các cột tương ứng. Hoặc dùng constructor expression: {{select new com.shop.OrderRow(o.id, o.name, o.status) from Order o}} — tạo DTO trực tiếp, Hibernate không quản lý DTO.

Kết quả: query nhẹ hơn, không có entity trong persistence context, không dirty checking, ít heap hơn.

### Vì sao các phương án còn lại sai
- **Giảm số câu SQL còn một**: query entity cũng chỉ là một câu; projection giảm **số cột** và dữ liệu, không giảm số câu.
- **Entity không dùng được cho danh sách**: entity vẫn dùng được, chỉ là tốn tài nguyên hơn; projection là tối ưu, không phải điều kiện bắt buộc.
- **Tự bật second-level cache**: projection không liên quan cache L2; cache phải cấu hình riêng.

### Khi nào vẫn dùng entity
Khi cần ghi (sửa, xóa) hoặc cần quan hệ lazy, hãy dùng entity. Quy tắc thực dụng: **đọc để hiển thị thì dùng projection/DTO, ghi thì dùng entity**. Xem qz-jpa-018 để biết các cách tạo projection.

> Senior tip: trên bảng rộng có cột TEXT/JSONB lớn, chuyển màn hình danh sách sang projection thường giảm vài lần cả thời gian query lẫn heap. Với Java record, constructor expression càng gọn.`
},
{
  id: 'qz-jpa-024',
  topic: 'jpa', level: 'lead',
  multi: true,
  q: 'Về optimistic locking với {{@Version}} trong JPA, phát biểu nào đúng? (Chọn 2)',
  options: [
    'Mỗi lần UPDATE, Hibernate thêm điều kiện WHERE version = ? và tăng version lên 1; nếu 0 dòng khớp thì ném OptimisticLockException',
    'Lỗi xảy ra lúc flush (thường là commit), nên retry phải đặt ở tầng service NGOÀI transaction',
    'Optimistic locking khóa dòng trong DB cho tới khi transaction kết thúc',
    'Hibernate tự động retry khi gặp OptimisticLockException',
    '@Version chỉ hỗ trợ kiểu long'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: kiểm tra version trong câu UPDATE và ném OptimisticLockException khi 0 dòng khớp; retry đặt ngoài transaction.**

### Vì sao đúng
{{@Version}} thêm một cột version. Lúc load, entity giữ version hiện tại. Câu UPDATE của Hibernate có dạng:
~~~sql
update account set balance = ?, version = 8 where id = ? and version = 7
~~~
Nếu transaction khác đã commit trước (DB version = 8), câu UPDATE trên khớp **0 dòng** → Hibernate ném {{OptimisticLockException}} (Spring bọc thành {{ObjectOptimisticLockingFailureException}}, thường map sang HTTP 409). Lỗi xảy ra ở **flush lúc commit**, không phải lúc gọi save.

Vì lỗi chỉ lộ ra khi commit, retry phải bọc **ngoài** transaction (ví dụ {{@Retryable}} trên method {{REQUIRES_NEW}}) — nếu retry bên trong cùng transaction, entity cũ vẫn nằm trong session và lại thất bại.

### Vì sao các phương án còn lại sai
- **Khóa dòng trong DB**: đó là pessimistic lock ({{SELECT ... FOR UPDATE}}, xem qz-jpa-017); optimistic không giữ lock, chỉ phát hiện xung đột lúc ghi.
- **Hibernate tự retry**: không, ứng dụng phải tự retry.
- **Chỉ hỗ trợ long**: {{@Version}} hỗ trợ {{int}}, {{Integer}}, {{long}}, {{short}}, {{Short}} và {{java.sql.Timestamp}}.

### Khi nào dùng
Optimistic hợp với tranh chấp thấp (form sửa hồ sơ). Với tranh chấp cao như trừ tồn kho flash sale, retry liên tục sẽ thừa — dùng câu UPDATE nguyên tử có điều kiện (xem qz-jpa-020 và qz-jpa-039) hoặc pessimistic lock. Xem qz-jpa-035 để thấy kịch bản race cụ thể.

> Senior tip: đừng retry vô hạn; đặt số lần thử tối đa và log khi vẫn thất bại. Với API, trả 409 để client biết cần tải lại dữ liệu mới nhất.`
},
{
  id: 'qz-db-021',
  topic: 'db', level: 'lead',
  q: 'PostgreSQL dùng MVCC (Multi-Version Concurrency Control — kiểm soát đồng thời bằng nhiều phiên bản). Phát biểu nào đúng về cơ chế này?',
  options: [
    'UPDATE tạo phiên bản dòng mới thay vì ghi đè; transaction đọc thấy snapshot tại thời điểm bắt đầu, nên readers không bị block bởi writers',
    'UPDATE ghi đè trực tiếp lên dòng cũ và khóa dòng đó tới khi commit',
    'PostgreSQL không cho đọc đồng thời khi có transaction đang ghi',
    'MVCC chỉ áp dụng cho SELECT, không áp dụng cho UPDATE/DELETE'
  ],
  answer: 0,
  explain: `**Đáp án đúng: UPDATE tạo phiên bản dòng mới, readers thấy snapshot của mình, không chặn nhau.**

### Vì sao đúng
MVCC nghĩa là mỗi lần UPDATE, PostgreSQL **không ghi đè** lên dòng cũ mà tạo một **phiên bản mới** (tuple mới); bản cũ được đánh dấu là "chết" (dead tuple). Mỗi transaction đọc theo một **snapshot** — bức ảnh dữ liệu tại thời điểm nó bắt đầu. Nhờ vậy:
- Transaction đang đọc không bị writer chặn (đọc bản cũ trong snapshot).
- Transaction đang ghi không bị reader chặn (ghi bản mới, không đụng bản cũ).

Đây là lý do PostgreSQL đọc/ghi song song tốt mà không cần lock đọc.

### Cái giá phải trả
Các bản cũ (dead tuple) không biến mất ngay; chúng được **VACUUM** dọn sau khi không còn transaction nào cần thấy. Nếu một transaction mở quá lâu (idle in transaction), VACUUM không dọn được → bảng và index phình ra (bloat). Xem qz-db-009.

### Vì sao các phương án còn lại sai
- **Ghi đè và khóa dòng tới commit**: đó là mô hình lock-based; PostgreSQL tạo tuple mới chứ không ghi đè.
- **Không cho đọc đồng thời khi có ghi**: ngược lại, đọc và ghi song song là điểm mạnh của MVCC.
- **Chỉ áp dụng cho SELECT**: MVCC áp dụng cho mọi câu lệnh đọc/ghi; UPDATE/DELETE cũng tạo phiên bản mới và tuân theo snapshot.

> Senior tip: theo dõi transaction treo bằng {{pg_stat_activity}} (state = 'idle in transaction') và đặt {{idle_in_transaction_session_timeout}} để tránh bloat âm thầm. Xem qz-db-009.`
},
{
  id: 'qz-db-022',
  topic: 'db', level: 'lead',
  multi: true,
  q: 'Về lost update (mất cập nhật khi hai transaction cùng sửa một dòng), phát biểu nào đúng? (Chọn 2)',
  options: [
    'READ COMMITTED đơn thuần KHÔNG ngăn lost update: hai transaction cùng đọc version cũ rồi ghi đè nhau, người ghi sau thắng',
    'PostgreSQL REPEATABLE READ ngăn lost update bằng cách báo lỗi 40001 khi dòng đã bị transaction khác sửa sau snapshot, buộc ứng dụng retry',
    'SERIALIZABLE không cần retry vì PostgreSQL dùng pessimistic lock',
    'READ UNCOMMITTED ngăn lost update tốt hơn READ COMMITTED',
    'Lost update chỉ xảy ra trên MySQL, PostgreSQL không bao giờ gặp'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: READ COMMITTED đơn thuần không ngăn lost update; PostgreSQL REPEATABLE READ ngăn bằng lỗi 40001 và bắt retry.**

### Vì sao đúng
Lost update xảy ra khi hai transaction cùng đọc một dòng, cùng sửa, rồi cùng ghi — người ghi sau đè mất thay đổi của người ghi trước. Ví dụ số dư 100: T1 đọc 100, T2 đọc 100; T1 ghi 90, T2 ghi 80; kết quả 80, mất 10 của T1.

- **READ COMMITTED đơn thuần**: mỗi câu lệnh thấy dữ liệu đã commit mới nhất, nhưng không có cơ chế phát hiện "dòng đã bị sửa sau khi tôi đọc" → lost update vẫn xảy ra.
- **PostgreSQL REPEATABLE READ**: mọi câu lệnh thấy cùng một snapshot. Nếu dòng bạn sắp UPDATE đã bị transaction khác sửa và commit sau snapshot của bạn, PostgreSQL không cho ghi đè mà báo lỗi SQLSTATE 40001 ("could not serialize access due to concurrent update"). Ứng dụng phải bắt lỗi và retry. SERIALIZABLE (SSI) cũng dùng cơ chế lỗi 40001, không phải pessimistic lock.

Ngoài isolation, còn có các cách khác: {{SELECT ... FOR UPDATE}} (pessimistic), câu UPDATE nguyên tử có điều kiện ({{set quantity = quantity - 1 where ...}}), hoặc {{@Version}} (optimistic).

### Vì sao các phương án còn lại sai
- **SERIALIZABLE không cần retry vì dùng pessimistic lock**: SERIALIZABLE của PostgreSQL dùng SSI (predicate lock + lỗi 40001), **cần** retry; nó không dùng pessimistic lock.
- **READ UNCOMMITTED tốt hơn READ COMMITTED**: READ UNCOMMITTED còn lỏng hơn (đọc cả dữ liệu chưa commit), không ngăn được gì.
- **Chỉ MySQL mới gặp**: PostgreSQL cũng gặp lost update ở READ COMMITTED đơn thuần; đây là vấn đề của mọi DB, không riêng MySQL.

> Senior tip: retry phải đặt **ngoài** transaction (Spring Retry quanh method @Transactional), không phải bên trong; nếu không, transaction cũ vẫn giữ snapshot cũ và lại lỗi. Xem qz-db-010 và qz-db-013.`
},
{
  id: 'qz-db-023',
  topic: 'db', level: 'lead',
  q: `Bảng {{events}} (20 triệu dòng) có index B-tree trên cột {{created_at}}. Query sau vẫn chạy Seq Scan:
~~~sql
SELECT * FROM events WHERE date_trunc('day', created_at) = TIMESTAMP '2026-01-01 00:00:00';
~~~
Cách sửa đúng?`,
  options: [
    'Chạy ANALYZE để planner nhận ra và dùng index hiện có',
    "Đổi sang HASH index vì hash index hỗ trợ hàm",
    "Tạo expression index trên đúng biểu thức: CREATE INDEX ON events (date_trunc('day', created_at))",
    'Thêm hint USE INDEX vào câu query'
  ],
  answer: 2,
  explain: `**Đáp án đúng: tạo expression index trên đúng biểu thức {{date_trunc('day', created_at)}}.**

### Vì sao đúng
Index B-tree trên {{created_at}} lưu các giá trị gốc đã sắp xếp. Điều kiện {{date_trunc('day', created_at) = ...}} so sánh **kết quả của hàm**, mà index không chứa các giá trị đó, nên planner không dùng được, buộc phải đọc từng dòng, tính date_trunc rồi so. Expression index lưu sẵn kết quả hàm, khớp chính xác với điều kiện:
~~~sql
CREATE INDEX CONCURRENTLY idx_events_day ON events (date_trunc('day', created_at));
~~~
Query phải viết **đúng biểu thức** đã index thì planner mới dùng. Cách khác là chuẩn hóa dữ liệu khi ghi (thêm cột day được tính sẵn rồi index cột đó).

### Vì sao các phương án còn lại sai
- **ANALYZE**: cập nhật thống kê, nhưng index trên created_at vốn không thể phục vụ điều kiện bọc hàm, thống kê tốt mấy cũng vậy.
- **HASH index**: hash chỉ phục vụ phép bằng trên đúng giá trị đã index, không tự hiểu hàm; vấn đề vẫn y nguyên.
- **USE INDEX**: là cú pháp MySQL; PostgreSQL không có hint chuẩn (chỉ qua extension pg_hint_plan), và kể cả ép cũng không dùng được index không khớp biểu thức.

> Senior tip: quy tắc chung — **không bọc cột đã index trong hàm** ở mệnh đề WHERE. MySQL 8.0.13+ cũng có functional index (expression index) với cú pháp hai ngoặc quanh biểu thức, ví dụ {{CREATE INDEX idx ON events ((DAY(created_at)))}}. Xem qz-db-007.`
},
{
  id: 'qz-db-024',
  topic: 'db', level: 'lead',
  multi: true,
  q: 'Về deadlock trong cơ sở dữ liệu, phát biểu nào đúng? (Chọn 2)',
  options: [
    'Deadlock xảy ra khi hai transaction cùng chờ lock mà đối phương đang giữ, tạo thành vòng chờ (wait cycle)',
    'Thứ tự lấy lock khác nhau giữa các transaction là nguyên nhân phổ biến gây deadlock',
    'Isolation READ COMMITTED là nguyên nhân trực tiếp gây deadlock',
    'Đặt timeout giao dịch ngắn hơn sẽ gây deadlock',
    'Deadlock chỉ xảy ra với MySQL, PostgreSQL tự động tránh hoàn toàn'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: deadlock là vòng chờ lock; thứ tự lấy lock khác nhau là nguyên nhân phổ biến.**

### Vì sao đúng
Deadlock là tình huống hai (hoặc nhiều) transaction mỗi bên giữ một lock và cùng chờ lock bên kia, tạo thành **vòng chờ** không bao giờ gỡ được. Ví dụ: T1 khóa tài khoản A rồi chờ B; T2 khóa B rồi chờ A. Cả hai chờ nhau vô hạn.

Nguyên nhân phổ biến nhất là **thứ tự lấy lock khác nhau**: nếu mọi transaction luôn khóa theo cùng một thứ tự (ví dụ id tăng dần khi chuyển tiền), vòng chờ không thể hình thành.

### Cách DB xử lý
- PostgreSQL: sau {{deadlock_timeout}} (mặc định 1 giây) sẽ phát hiện và **abort một** transaction với lỗi deadlock, transaction còn lại chạy tiếp.
- MySQL InnoDB: tự phát hiện deadlock và rollback transaction "nhẹ" hơn, trả về lỗi 1213.

Ứng dụng phải **bắt lỗi và retry** (đủ số lần, có backoff), vì deadlock là lỗi tạm thời.

### Vì sao các phương án còn lại sai
- **READ COMMITTED là nguyên nhân trực tiếp**: isolation không trực tiếp gây deadlock; deadlock đến từ vòng chờ lock, dù ở mức isolation nào cũng có thể xảy ra.
- **Timeout ngắn gây deadlock**: timeout ngắn giúp **phát hiện và thoát** deadlock nhanh hơn, không phải nguyên nhân.
- **Chỉ MySQL mới gặp**: PostgreSQL cũng có deadlock (và tự phát hiện như trên).

> Senior tip: luôn khóa theo cùng một thứ tự (id tăng dần), giữ transaction ngắn, và đặt {{lock_timeout}}/{{innodb_lock_wait_timeout}} hợp lý để lỗi nhanh thay vì treo cả connection pool. Xem qz-db-013 về gap lock — nguồn deadlock "bí ẩn" trên MySQL.`
},
{
  id: 'qz-api-023',
  topic: 'api', level: 'mid',
  q: 'API {{POST /payments}} dùng Idempotency-Key. Mục đích chính của cơ chế này là gì?',
  options: [
    'Mã hóa payload để bảo mật khi truyền qua mạng',
    'Xác thực người dùng gọi API',
    'Giới hạn tần suất request (rate limit)',
    'Đảm bảo khi client retry cùng một request (cùng key) thì server không tạo duplicate, trả lại kết quả đã xử lý'
  ],
  answer: 3,
  explain: `**Đáp án đúng: chống duplicate khi client retry cùng một request.**

### Vì sao đúng
Mạng có thể timeout sau khi server đã xử lý xong nhưng trước khi response về tới client. Client không biết kết quả, bèn gửi lại request. Không có idempotency, mỗi lần gửi là một lần charge → thu tiền hai lần. Idempotency-Key là một định danh duy nhất cho **một** thao tác nghiệp vụ:
- Server lưu key kèm kết quả (response) và fingerprint của request (account, amount, currency...).
- Cùng key + cùng nội dung → trả lại kết quả đã lưu, không xử lý lại.
- Cùng key + khác nội dung → từ chối (thường 409), vì nghi ngờ client dùng nhầm key.

Việc lưu và kiểm tra key phải **nguyên tử** (unique constraint hoặc thao tác atomic) để hai request đồng thời không cùng vượt qua. Xem qz-api-039.

### Vì sao các phương án còn lại sai
- **Mã hóa payload**: idempotency không mã hóa gì; payload vẫn đi qua HTTPS như bình thường.
- **Xác thực user**: đó là việc của token/OAuth, không liên quan chống duplicate.
- **Rate limit**: giới hạn tần suất là cơ chế khác (429 + Retry-After, xem qz-api-011).

> Senior tip: lưu key với TTL phù hợp (ví dụ 24 giờ) và trạng thái IN_PROGRESS/SUCCEEDED/FAILED để client biết request đang chạy hay đã xong. Xem qz-api-039 để biết cách claim key nguyên tử.`
},
{
  id: 'qz-api-024',
  topic: 'api', level: 'senior',
  multi: true,
  q: 'Server trả {{429 Too Many Requests}}. Những header nào nên kèm theo để client xử lý đúng? (Chọn 2)',
  options: [
    'Retry-After: cho biết sau bao lâu (số giây hoặc HTTP-date) client nên thử lại',
    'RateLimit headers (RateLimit-Limit/Remaining/Reset, draft IETF): cho biết hạn mức và số request còn lại',
    'Set-Cookie: để lưu trạng thái rate limit ở client',
    'Location: trỏ tới tài nguyên mới',
    'ETag: để cache response 429'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: Retry-After và RateLimit headers.**

### Vì sao đúng
429 (RFC 6585) nghĩa là client đã gửi quá nhiều request trong một khoảng thời gian. Để client tự điều tiết, response cần cho biết:
- {{Retry-After}} (RFC 9110): sau bao lâu nên thử lại — dạng số giây hoặc HTTP-date. Đây là header quan trọng nhất, giúp client backoff hợp lý thay vì dội liên tục.
- {{RateLimit-Limit}}/{{RateLimit-Remaining}}/{{RateLimit-Reset}} (draft IETF): cho biết tổng hạn mức, số request còn lại và thời điểm reset. Nhiều API còn dùng {{X-RateLimit-*}} (không chuẩn nhưng phổ biến).

Ví dụ:
~~~text
HTTP/1.1 429 Too Many Requests
Retry-After: 30
RateLimit-Limit: 100
RateLimit-Remaining: 0
RateLimit-Reset: 60
~~~

### Vì sao các phương án còn lại sai
- **Set-Cookie**: rate limit là trạng thái phía server, không lưu ở cookie; cookie còn có thể lộ dữ liệu.
- **Location**: dùng cho chuyển hướng (3xx) hoặc 201 Created, không liên quan rate limit.
- **ETag**: dùng cho cache/validate (304, If-None-Match), không liên quan 429.

### Lưu ý
Vì sao 429 mà không phải 403/503? 403 nghĩa là không có quyền (retry vô ích), 503 là lỗi phía server (sẽ kích hoạt alert). 429 nói đúng: client này vượt hạn mức, chỉ cần chờ. Xem qz-api-011.

> Senior tip: client nên kết hợp Retry-After với exponential backoff + jitter; nếu không, hàng nghìn client cùng retry đúng giây thứ 30 sẽ tạo đợt spike mới.`
},
{
  id: 'qz-api-025',
  topic: 'api', level: 'senior',
  q: 'Trong các cách version API REST, cách nào được dùng phổ biến nhất và dễ cache/route nhất qua gateway/CDN?',
  options: [
    'URL path: /v1/orders, /v2/orders',
    'Query param: /orders?version=1',
    'Custom header: X-API-Version: 1',
    'Không version, dựa vào content negotiation'
  ],
  answer: 0,
  explain: `**Đáp án đúng: URL path (/v1/, /v2/).**

### Vì sao đúng
URL path versioning đưa phiên bản vào chính đường dẫn: {{/v1/orders}}, {{/v2/orders}}. Ưu điểm:
- **Rõ ràng**: nhìn URL là biết phiên bản, dễ test bằng curl/postman.
- **Dễ cache/route**: CDN, gateway, load balancer route theo path rất tự nhiên; mỗi phiên bản là một "tài nguyên" riêng.
- **Dễ theo dõi**: log/metrics gom theo path, biết client nào còn dùng v1.

Nhược điểm: phải khai báo route cho từng phiên bản (có thể dùng {{@RequestMapping("/v1/...")}} hoặc cấu hình gateway), và URL dài hơn một chút.

### Vì sao các phương án còn lại sai
- **Query param {{?version=1}}**: dùng được nhưng dễ bị **bỏ sót** khi client quên tham số, khó cache chuẩn (nhiều hệ thống coi query là "cùng tài nguyên"), và dễ bị lẫn với các tham số lọc khác.
- **Custom header {{X-API-Version}}**: "thuần REST" hơn nhưng khó route/cache (header không phải là một phần của key cache mặc định), client dễ quên gửi, và khó debug bằng trình duyệt.
- **Không version**: mọi thay đổi đều là breaking; client cũ vỡ ngay khi server đổi. Chỉ chấp nhận được với API nội bộ rất nhỏ và kiểm soát chặt.

### Đổi mới an toàn
Dù chọn cách nào, thay đổi nên theo **expand/contract**: thêm field mới (giữ field cũ song song), đánh dấu {{Deprecation}}/{{Sunset}}, theo dõi traffic, rồi mới xóa ở phiên bản sau. Xem qz-api-013 và qz-api-037.

> Senior tip: nhiều team lớn dùng URL path cho API công khai (dễ onboard đối tác) và header versioning cho API nội bộ (gọn hơn). Điều quan trọng là **nhất quán** trong toàn hệ thống.`
},
{
  id: 'qz-spring-025',
  topic: 'spring', level: 'mid',
  q: 'Hai class @Component đều implements {{BeanPostProcessor}} và {{Ordered}}: {{BPPA.getOrder()}} trả về 10, {{BPPB.getOrder()}} trả về 100. Cả hai ghi log trong {{postProcessBeforeInitialization}} và trả về đối tượng bean không thay đổi. Bean mục tiêu có {{@PostConstruct}}. Thứ tự Spring xử lý là gì?',
  options: [
    'Log của BPPA, rồi log của BPPB, sau đó mới chạy {{@PostConstruct}} của bean',
    'Log của BPPB, rồi log của BPPA, sau đó mới chạy {{@PostConstruct}} của bean',
    '{{@PostConstruct}} chạy trước cả hai log',
    'Thứ tự không đảm bảo, phụ thuộc vào tên class'
  ],
  answer: 0,
  explain: `**Đáp án đúng: BPPA (order 10) trước, BPPB (order 100) sau, rồi mới tới {{@PostConstruct}}.**

### Vì sao đúng
Khi refresh context, Spring đăng ký các {{BeanPostProcessor}} theo 3 nhóm, xét bằng **interface**: nhóm {{PriorityOrdered}}, rồi nhóm {{Ordered}}, rồi nhóm còn lại. Trong mỗi nhóm có thứ tự, số {{getOrder()}} nhỏ hơn chạy trước. Vòng đời khởi tạo một bean:
~~~text
1. postProcessBeforeInitialization của từng BPP, theo thứ tự đã đăng ký
   (@PostConstruct được gọi ở bước này, bởi CommonAnnotationBeanPostProcessor)
2. InitializingBean.afterPropertiesSet, rồi init-method
3. postProcessAfterInitialization (proxy AOP như @Transactional được tạo ở đây)
~~~
{{@PostConstruct}} không phải bước riêng: nó do {{CommonAnnotationBeanPostProcessor}} gọi. Đây là BPP nội bộ, Spring đăng ký lại ở **cuối chuỗi** sau các BPP của bạn, nên log của BPPA và BPPB in ra trước. {{@PostConstruct}} chạy trên bean gốc, **trước khi** proxy AOP tồn tại. Vì vậy gọi một method {{@Transactional}} của chính bean bên trong {{@PostConstruct}} sẽ không mở transaction.

### Vì sao các phương án còn lại sai
- **BPPB trước**: sai, order 100 lớn hơn nên chạy sau.
- **@PostConstruct trước**: sai, BPP nội bộ gọi {{@PostConstruct}} nằm cuối chuỗi.
- **Không đảm bảo**: sai khi BPP implements {{Ordered}}. Nhưng lưu ý: nếu chỉ gắn {{@Order}} hoặc {{@Priority}} lên class BPP mà **không** implements {{Ordered}}, Spring xếp nó vào nhóm "không thứ tự" và chạy theo thứ tự đăng ký bean definition. Khi đó phương án này mới gần đúng.

> Senior tip: với {{BeanPostProcessor}} và {{BeanFactoryPostProcessor}}, muốn chắc thứ tự thì implements {{Ordered}} hoặc {{PriorityOrdered}}, đừng dựa vào annotation. Đây là lỗi hay gặp khi hai thư viện cùng bọc proxy lên một bean.`
},
{
  id: 'qz-spring-026',
  topic: 'spring', level: 'lead',
  q: `Auto-configuration của một thư viện khai báo:
~~~java
@Configuration
@ConditionalOnClass(name = "org.springframework.data.redis.core.RedisTemplate")
@ConditionalOnProperty(prefix = "app.feature", name = "enabled", havingValue = "true", matchIfMissing = true)
public class FeatureAutoConfiguration {
    @Bean
    public FeatureService featureService() { return new FeatureService(); }
}
~~~
Environment **không** có property {{app.feature.enabled}} nào, nhưng class {{RedisTemplate}} có trên classpath. Bean {{FeatureService}} được tạo không?`,
  options: [
    'Không, vì thiếu property nên @ConditionalOnProperty không match',
    'Có, vì {{matchIfMissing = true}} coi việc thiếu property là match, và class RedisTemplate có trên classpath',
    'Có, dù class RedisTemplate có trên classpath hay không',
    'Không, vì @ConditionalOnClass và @ConditionalOnProperty không dùng cùng nhau được'
  ],
  answer: 1,
  explain: `**Đáp án đúng: được tạo, vì matchIfMissing = true khiến thiếu property được coi như match.**

### Vì sao đúng
Các điều kiện của auto-configuration được **AND** lại: @ConditionalOnClass kiểm tra classpath (class RedisTemplate phải có), @ConditionalOnProperty kiểm tra environment. Mặc định matchIfMissing = false, nghĩa là thiếu property thì điều kiện fail. Với matchIfMissing = true, thiếu property được coi là match, nên bean vẫn được tạo. Nếu thiếu class RedisTemplate thì auto-configuration này bị bỏ qua hoàn toàn.

### Vì sao các phương án còn lại sai
- **Thiếu property nên không match**: sai khi matchIfMissing = true; đây chính là điểm khác biệt so với mặc định.
- **Dù có class hay không**: sai, @ConditionalOnClass vẫn bắt buộc class phải có trên classpath.
- **Hai điều kiện mâu thuẫn**: sai, chúng phối hợp nhau, điều kiện nào fail thì auto-config không áp dụng.

> Senior tip: khi viết auto-configuration cho thư viện của riêng mình, hãy kết hợp @ConditionalOnClass (thư viện có trên classpath), @ConditionalOnMissingBean (người dùng chưa định nghĩa bean) và @ConditionalOnProperty (bật/tắt bằng thuộc tính), để Boot tự lùi lại khi người dùng muốn kiểm soát bằng tay.`
},
{
  id: 'qz-spring-027',
  topic: 'spring', level: 'lead',
  multi: true,
  q: 'Method {{A.placeOrder()}} có {{@Transactional}} (mặc định REQUIRED) và gọi {{B.logAudit()}} có {{@Transactional(propagation = Propagation.REQUIRES_NEW)}}. {{B}} ghi log vào cùng DB rồi commit. Phát biểu nào đúng? (Chọn 2)',
  options: [
    '{{B.logAudit}} chạy trong transaction vật lý riêng; commit hay rollback của {{B}} không làm thay đổi kết quả của transaction {{A}}',
    'Khi {{B}} bắt đầu, transaction của {{A}} bị tạm ngưng (suspend) nhưng vẫn giữ connection của nó; {{B}} lấy thêm một connection thứ hai từ pool',
    'Nếu {{B}} ném exception và rollback, transaction {{A}} cũng bị đánh dấu rollback-only',
    '{{REQUIRES_NEW}} không cần kết nối DB vì chỉ lưu nhật ký trong bộ nhớ',
    'Gọi this.logAudit() trong cùng class {{A}} vẫn áp dụng {{REQUIRES_NEW}}'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: B có transaction vật lý riêng; A bị tạm ngưng nhưng vẫn giữ connection, B dùng connection thứ hai.**

### Vì sao đúng
Propagation {{REQUIRES_NEW}} tạo một transaction vật lý mới, riêng biệt. Transaction của {{A}} bị **suspend**: Spring gỡ resource của A (connection đang mở transaction) khỏi thread hiện tại, nhưng **không** đóng hay trả connection đó về pool, vì A còn phải commit sau này. B lấy một connection khác từ pool, chạy, commit, rồi Spring gắn lại connection của A vào thread. Commit hay rollback của {{B}} không đổi kết quả của {{A}}, và ngược lại.

### Vì sao các phương án còn lại sai
- **B rollback thì A bị đánh dấu rollback-only**: sai, hai transaction độc lập nên rollback của B không đặt cờ rollback-only cho A. Lưu ý: nếu exception của B lan ra và A **không** bắt lại, A vẫn rollback, nhưng đó là do exception chứ không phải do cờ.
- **Không cần kết nối DB**: sai, REQUIRES_NEW vẫn cần một connection JDBC cho transaction riêng của nó.
- **this.logAudit() vẫn REQUIRES_NEW**: sai, gọi this() bỏ qua proxy, advice @Transactional không được kích hoạt (self-invocation).

> Senior tip: REQUIRES_NEW hợp cho audit log phải lưu dù nghiệp vụ chính rollback, nhưng nhớ nó giữ **2 connection cùng lúc** (1 của A đang suspend, 1 của B). Pool nhỏ dưới tải cao có thể tự chặn chính mình: mọi thread giữ 1 connection và chờ connection thứ 2.`
},
{
  id: 'qz-spring-028',
  topic: 'spring', level: 'mid',
  q: `Method sau trong service:
~~~java
@Transactional(noRollbackFor = {RuntimeException.class})
public void process() {
    orderRepo.save(new Order("PENDING"));
    throw new RuntimeException("lỗi nghiệp vụ");
}
~~~
Exception được caller bắt lại và không tiếp tục ném. Trạng thái đơn hàng trong DB sau khi method kết thúc là gì?`,
  options: [
    'Rollback, đơn hàng không được lưu, vì RuntimeException luôn gây rollback',
    'Commit, đơn hàng PENDING được lưu, vì noRollbackFor loại trừ RuntimeException khỏi quy tắc rollback',
    'Rollback, rồi Spring tự retry method một lần',
    'Không compile được, vì noRollbackFor không cho phép chứa RuntimeException'
  ],
  answer: 1,
  explain: `**Đáp án đúng: commit, đơn hàng PENDING được lưu.**

### Vì sao đúng
Mặc định Spring rollback khi gặp RuntimeException hoặc Error. Thuộc tính {{noRollbackFor}} ghi đè quy tắc đó: các exception liệt kê trong {{noRollbackFor}} **không** gây rollback. Ở đây RuntimeException nằm trong danh sách nên transaction vẫn commit; exception vẫn được ném ra để caller bắt, nhưng dữ liệu đã lưu vào DB. {{rollbackFor}} là thuộc tính ngược lại: liệt kê các exception **bắt buộc** gây rollback (ví dụ checked exception).

### Vì sao các phương án còn lại sai
- **RuntimeException luôn rollback**: đúng với quy tắc mặc định, nhưng bị noRollbackFor ghi đè ở đây.
- **Tự retry**: Spring không tự retry method khi transaction rollback hoặc commit.
- **Không compile**: noRollbackFor hoàn toàn hợp lệ và có thể chứa bất kỳ lớp exception nào.

> Senior tip: noRollbackFor hiếm khi dùng, nhưng hữu ích khi một lỗi nghiệp vụ (ví dụ hàng hết hàng) được ném dưới dạng RuntimeException mà bạn vẫn muốn lưu log đơn hàng vào DB. Nếu muốn rollback cả checked exception, dùng {{rollbackFor = Exception.class}} như câu qz-spring-007.`
},
{
  id: 'qz-spring-029',
  topic: 'spring', level: 'lead',
  multi: true,
  q: 'Gọi method {{@Transactional}} của chính bean đó qua {{this}} (self-invocation) không có transaction. Cách khắc phục nào đúng? (Chọn 2)',
  options: [
    'Tách method cần transaction ra một bean khác, inject bean đó vào bean gốc, gọi qua bean đó',
    'Bật {{@EnableAspectJAutoProxy(exposeProxy = true)}} rồi gọi {{AopContext.currentProxy()}}.method() thay vì this.method()',
    'Đặt {{@Transactional}} trên constructor của bean',
    'Gọi this.method() bên trong {{@PostConstruct}} thì proxy đã sẵn sàng'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: tách ra bean khác, hoặc dùng AopContext.currentProxy() sau khi bật exposeProxy.**

### Vì sao đúng
Spring AOP bọc bean bằng proxy; chỉ lời gọi từ **ngoài** qua proxy mới kích hoạt advice. Gọi {{this.method()}} là gọi trực tiếp đối tượng gốc, bỏ qua proxy, nên {{@Transactional}} không có tác dụng. Hai cách sửa:
- Tách logic sang bean khác, inject bean đó, gọi qua proxy của bean khác (cách sạch nhất).
- Bật {{@EnableAspectJAutoProxy(exposeProxy = true)}}, lấy proxy hiện tại bằng {{(AopContext.currentProxy())}} và gọi method trên nó. Cần ép kiểu class hiện tại implements {{AopContextAware}}.

### Vì sao các phương án còn lại sai
- **@Transactional trên constructor**: constructor chạy khi object mới tạo, chưa có proxy, annotation không có nghĩa.
- **this.method() trong @PostConstruct**: sai, lúc chạy {{@PostConstruct}} proxy chưa được tạo (proxy tạo ở postProcessAfterInitialization, xem câu qz-spring-025).

> Senior tip: ưu tiên tách bean khác thay vì AopContext.currentProxy(), vì code sẽ rõ ràng hơn, dễ unit test và không phụ thuộc vào cơ chế proxy của Spring.`
},
{
  id: 'qz-jpa-025',
  topic: 'jpa', level: 'lead',
  q: `Trong một transaction, code lưu cha mới rồi con mới có khoá ngoại tham chiếu cha:
~~~java
Order order = new Order();
orderRepo.save(order);
OrderItem item = new OrderItem();
item.setOrder(order);
itemRepo.save(item);
// commit
~~~
Hibernate flush câu SQL nào trước?`,
  options: [
    'INSERT order_item trước, sau đó mới INSERT order',
    'INSERT order trước, sau đó mới INSERT order_item (vì khoá ngoại phải trỏ đến hàng đã có)',
    'Cả hai INSERT cùng một câu lệnh (multi-row INSERT)',
    'Thứ tự không chắc chắn, phụ thuộc vào driver DB'
  ],
  answer: 1,
  explain: `**Đáp án đúng: INSERT order trước, sau đó mới INSERT order_item.**

### Vì sao đúng
Khi flush, Hibernate sắp xếp thứ tự câu SQL: insert entity trước, insert collection sau. Trong các insert entity, hàng được tham chiếu bởi khoá ngoại (cha) được insert trước hàng tham chiếu (con), để không vi phạm ràng buộc FK khi insert con. Nên câu SQL thực tế là INSERT order rồi mới INSERT order_item. Delete ngược lại: xóa entity sau cùng, xóa collection cuối cùng.

### Vì sao các phương án còn lại sai
- **Insert order_item trước**: sẽ vi phạm FK nếu order_item.order_id bắt buộc phải trỏ đến hàng order đã tồn tại.
- **Cả hai cùng một câu lệnh**: Hibernate không gộp các bảng khác nhau thành multi-row INSERT mặc định (cần JDBC batching với cùng bảng).
- **Không chắc chắn**: Hibernate có thứ tự cố định, tuân thủ ràng buộc FK.

> Senior tip: thứ tự flush này là lý do tại sao bạn có thể lưu cha rồi con mà không cần flush giữa hai bước; Hibernate tự xử lý đúng thứ tự khi commit. Nếu dùng IDENTITY, Hibernate bị ép phải insert ngay để lấy id, nên phá batching (xem câu qz-jpa-021).`
},
{
  id: 'qz-jpa-026',
  topic: 'jpa', level: 'senior',
  q: `Code sau chạy trong một transaction. Sau khi commit, bảng Order có dòng mới được thêm không?
~~~java
Order o = new Order();
o.setCode("X");
em.persist(o);
em.flush();      // o đã có id sau flush
em.detach(o);    // loại o khỏi persistence context
o.setCode("Y");  // sửa sau khi detach
~~~`,
  options: [
    'Có, mã Y, vì o vẫn là object đã persist',
    'Không có dòng nào, vì detach hủy đi việc persist',
    'Có, mã X, vì detach làm Hibernate ngừng theo dõi o; sửa sau đó không được flush',
    'Ném Exception vì không được sửa entity sau khi detach'
  ],
  answer: 2,
  explain: `**Đáp án đúng: có dòng mới, mã X; sửa sau detach không được lưu.**

### Vì sao đúng
{{em.persist(o)}} đánh dấu o là managed và lên lịch INSERT; INSERT thực sự chạy khi flush (lúc gọi flush() rõ ràng, hoặc khi commit) → hàng được lưu với mã X. {{em.detach(o)}} loại o khỏi persistence context, o trở thành **detached**. Hibernate không theo dõi detached entity, nên {{setCode("Y")}} không sinh UPDATE nào, và commit cũng không đẩy thay đổi này. Hàng trong DB vẫn giữ mã X.

### Vì sao các phương án còn lại sai
- **Mã Y**: detach đã ngắt liên kết o với persistence context, Hibernate không biết o đã đổi.
- **Không có dòng nào**: detach chỉ ngừng theo dõi, không xoá hàng đã insert.
- **Ném Exception**: sửa detached entity hoàn toàn hợp lệ, chỉ đơn giản không được lưu.

> Senior tip: cần cập nhật detached entity thì dùng {{em.merge(o)}} (merge load hàng hiện có, chép trạng thái vào, trả về managed instance) hoặc dùng managed entity trong suốt transaction. detach thích hợp khi muốn tách object khỏi session, ví dụ gửi entity qua cache hoặc về phía client.`
},
{
  id: 'qz-jpa-027',
  topic: 'jpa', level: 'senior',
  multi: true,
  q: 'Entity {{Order}} có {{@OneToMany(fetch = FetchType.LAZY) @BatchSize(20) List<OrderItem> items}}. Truy vấn lấy 35 order rồi duyệt items của từng order. Cách Hibernate xử lý là gì? (Chọn 2)',
  options: [
    'Khi truy cập items của order đầu tiên, Hibernate load items của đúng 20 order cùng lúc bằng câu SELECT ... WHERE order_id IN (...)',
    '@BatchSize chỉ có hiệu quả khi FetchType.EAGER, vì EAGER đã load kèm items trong truy vấn chính',
    '{{hibernate.default_batch_fetch_size}} áp dụng cho collection/entity nào chưa có @BatchSize',
    'Batch fetch luôn tạo ra ít câu SQL hơn {{JOIN FETCH}} items'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: Hibernate gom ids thành các lô tối đa 20 và load bằng câu SELECT ... IN; default_batch_fetch_size là cấu hình toàn cục.**

### Vì sao đúng
Batch fetching dùng khi khởi tạo lazy collection: thay vì mỗi order chạy 1 câu SELECT items (35 câu = N+1), Hibernate gom ids của các order đang cần load, chia thành lô tối đa 20 id, chạy 2 câu SELECT ... WHERE order_id IN (...) (20 + 15). {{hibernate.default_batch_fetch_size}} áp dụng cho mọi entity/collection không có @BatchSize riêng.

### Vì sao các phương án còn lại sai
- **Chỉ hiệu quả với EAGER**: sai, EAGER đã load items kèm query chính, không còn lazy để batch fetch nữa.
- **Luôn ít câu SQL hơn JOIN FETCH**: sai, JOIN FETCH chỉ 1 câu duy nhất (nhưng gặp vấn đề tích Descartes khi fetch nhiều collection và phải phân trang trong bộ nhớ, mã HHH90003004). Batch fetch chạy nhiều câu IN nhưng an toàn hơn với nhiều collection.

> Senior tip: đặt @BatchSize trên collection lớn được truy cập lẻ lẻ, hoặc đặt hibernate.default_batch_fetch_size = 20–50 cho toàn ứng dụng. Giá trị quá lớn làm câu IN quá dài và tải nhiều dữ liệu thừa vào bộ nhớ.`
},
{
  id: 'qz-jpa-028',
  topic: 'jpa', level: 'lead',
  multi: true,
  q: 'Thuộc tính {{spring.jpa.open-in-view}} điều khiển Open Session In View (OSIV). Phát biểu nào đúng? (Chọn 2)',
  options: [
    'Mặc định là true: persistence context mở tới khi view (Thymeleaf/HTML) render xong, nên truy cập lazy field trong template vẫn hoạt động',
    'Đặt false: truy cập lazy field sau khi transaction/controller kết thúc ném {{LazyInitializationException}}',
    'false làm giảm tổng số câu SQL vì Hibernate không thể lazy-load thêm',
    'Khi false, JPA tự động load tất cả lazy field trong transaction để tránh lỗi'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: OSIV giữ session mở trong lúc render view; tắt thì truy cập lazy sau transaction bị lỗi.**

### Vì sao đúng
Mặc định true, Spring gán EntityManager vào luồng request và chỉ đóng sau khi view render xong. Như vậy template Thymeleaf có thể truy cập lazy field (ví dụ {{order.getItems()}}) sau khi controller trả về. Với false, persistence context đóng khi transaction/controller kết thúc, truy cập lazy field sau đó ném {{LazyInitializationException}}.

### Vì sao các phương án còn lại sai
- **false giảm tổng số SQL**: sai, OSIV không có nghĩa là ít query hơn; ngược lại việc lazy-load trong template có thể sinh thêm query không ngờ, và connection DB bị giữ trông suốt quá trình render (nguy cơ cạn pool nếu template chậm).
- **JPA tự load tất cả lazy field**: sai, JPA không biết bạn cần field nào; khi OSIV tắt, bạn phải tự fetch đủ dữ liệu trong service bằng {{JOIN FETCH}}, {{@EntityGraph}} hoặc dùng DTO/projection.

> Senior tip: OSIV bật đơn giản hóa code nhưng làm mờ chi phí truy vấn và giữ connection lâu. Dự án lớn thường tắt (spring.jpa.open-in-view=false), bắt buộc fetching rõ ràng ở service layer, và dùng projection cho màn hình đọc.`
},
{
  id: 'qz-jpa-029',
  topic: 'jpa', level: 'lead',
  q: `Entity {{Product}} dùng {{@Cache(usage = CacheConcurrencyStrategy.READ_ONLY)}} và đã bật second-level cache ({{hibernate.cache.use_second_level_cache=true}} plus provider). Hai lần gọi {{em.find(Product.class, id)}} trong hai transaction khác nhau. Điều gì xảy ra lần thứ hai?`,
  options: [
    'Lại chạy SELECT từ DB vì second-level cache chỉ giữ trong một transaction',
    'Có thể đọc từ second-level cache, không query DB, vì cache nằm ở mức SessionFactory chia sẻ các transaction',
    'Ném NonUniqueRequestException vì cùng entity được truy cập hai lần',
    'Chỉ dùng cache nếu hai transaction có cùng isolation level'
  ],
  answer: 1,
  explain: `**Đáp án đúng: lần thứ hai có thể đọc từ second-level cache, không query DB.**

### Vì sao đúng
Hibernate có hai mức cache: level-1 là persistence context (mỗi EntityManager/transaction) và level-2 ở mức SessionFactory, **chia sẻ giữa các transaction**. Lần đầu findProduct sinh SELECT và đưa vào L2. Lần thứ hai (transaction khác) Hibernate kiểm tra L2 trước, nếu có bản READ_ONLY thì trả về luôn, không query DB. READ_ONLY phù hợp dữ liệu tham khảo gần như không đổi, không cần invalidation.

### Vì sao các phương án còn lại sai
- **Chỉ giữ trong một transaction**: đó là level-1, không phải level-2.
- **NonUniqueRequestException**: không phải lỗi hợp lệ trong trường hợp này.
- **Cùng isolation level**: isolation level liên quan đến transaction DB, không ảnh hưởng việc đọc L2.

> Senior tip: L2 không tự biết DB bị sửa bởi ứng dụng khác; dữ liệu thay đổi ngoài Hibernate sẽ làm L2 lỗi thời. Dùng READ_ONLY cho dữ liệu genuinely không đổi, hoặc cấu hình invalidation/TTL; tránh cache dữ liệu thay đổi thường xuyên nếu không có cơ chế đồng bộ.`
},
{
  id: 'qz-db-025',
  topic: 'db', level: 'senior',
  multi: true,
  q: `Bảng {{orders}} có index:
~~~sql
CREATE INDEX ON orders (customer_id, created_at);
~~~
Phát biểu nào đúng? (Chọn 2)`,
  options: [
    '{{WHERE customer_id = ? ORDER BY created_at}} có thể quét index và trả về đã theo thứ tự, không cần node Sort',
    '{{WHERE created_at = ?}} có thể dùng index như thể index chỉ có cột created_at',
    '{{WHERE customer_id = ? AND created_at > ?}} dùng được index: bằng trên cột đầu, khoảng trên cột thứ hai',
    'Thứ tự cột trong index không quan trọng, PostgreSQL tự tối ưu lại'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: cột bằng đứng đầu, cột khoảng/sắp xếp đứng sau.**

### Vì sao đúng
B-tree index được sắp xếp theo thứ tự (customer_id, created_at).
- {{WHERE customer_id = ? ORDER BY created_at}}: các hàng cùng customer_id đã nằm liền nhau và theo thứ tự created_at trong index, nên quét index là đủ, không cần Sort.
- {{WHERE customer_id = ? AND created_at > ?}}: bằng trên cột đầu lùi về đúng nhóm customer, rồi khoảng trên cột thứ hai được quét liên tục trong index.

### Vì sao các phương án còn lại sai
- **WHERE created_at = ? dùng index như cột duy nhất**: sai, PostgreSQL không có index skip scan hiệu quả; không có giá trị customer_id thì không thể định vị trong index, thường phải Seq Scan.
- **Thứ tự cột không quan trọng**: sai, nó quyết định index dùng cho điều kiện nào và tránh Sort khi nào. Quy tắc thực dụng: cột dùng phép bằng đứng trước, cột dùng khoảng hoặc ORDER BY đứng sau.

> Senior tip: nếu truy vấn thường xuyên lọc theo created_at duy nhất, hãy tạo index riêng (created_at) hoặc đổi thứ tự index. Xem EXPLAIN để xác nhận có node Sort hay không.`
},
{
  id: 'qz-db-026',
  topic: 'db', level: 'senior',
  q: `Bảng {{orders}} có index {{CREATE INDEX ON orders (status)}} (cột status có nhiều giá trị NULL). Query:
~~~sql
SELECT * FROM orders WHERE status IS NULL;
~~~
PostgreSQL xử lý thế nào?`,
  options: [
    'Không dùng index được vì B-tree không lưu giá trị NULL',
    'Có thể dùng Index Scan vì PostgreSQL B-tree lưu cả mục NULL, điều này khác với Oracle',
    'Phải dùng expression index {{CREATE INDEX ON orders (status IS NULL)}} mới truy vấn được',
    'Chỉ dùng index được khi cột có ràng buộc NOT NULL'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Có thể dùng Index Scan vì PostgreSQL B-tree lưu cả mục NULL, điều này khác với Oracle.**

### Vì sao đúng
PostgreSQL B-tree index chứa cả các mục NULL (khác với Oracle). Do đó mệnh đề {{IS NULL}} và {{IS NOT NULL}} đều có thể sử dụng index; mệnh đề {{ORDER BY}} trên cột đó cũng có thể tránh node Sort nhờ thứ tự đã có trong index. Mặc định NULL xếp sau cùng trong ASC (trước cùng trong DESC), nên {{ORDER BY status ASC NULLS FIRST}} sẽ không khớp thứ tự index và buộc planner thêm node Sort (có thể tạo index {{status ASC NULLS FIRST}} để khớp).

### Vì sao các phương án còn lại sai
- **Không dùng index được vì B-tree không lưu giá trị NULL**: Điều này đúng với Oracle, nhưng sai với PostgreSQL. PostgreSQL lưu NULL trong B-tree index như một giá trị bình thường.
- **Phải dùng expression index {{CREATE INDEX ON orders (status IS NULL)}} mới truy vấn được**: Không bắt buộc. Expression index chỉ cần thiết khi bạn bọc cột trong hàm (ví dụ {{lower(status)}}). Với {{IS NULL}}, index thông thường đã hoạt động.
- **Chỉ dùng index được khi cột có ràng buộc NOT NULL**: Không bắt buộc. Index lưu NULL bình thường, ràng buộc NOT NULL không ảnh hưởng đến khả năng dùng index cho {{IS NULL}}.

> Senior tip: nếu cột có rất ít NULL và query thường tìm NULL, partial index {{WHERE status IS NULL}} sẽ nhỏ gọn hơn index đầy đủ. Lưu ý vị trí NULL trong ORDER BY phải khớp với định nghĩa index để tránh node Sort.`
},
{
  id: 'qz-db-027',
  topic: 'db', level: 'senior',
  q: 'Query join bảng {{orders}} (10 triệu dòng) và {{order_items}} (50 triệu dòng) trên cột {{order_id}}, không có index phù hợp trên order_items. PostgreSQL có thể chọn cách nào và điều gì làm chậm nó?',
  options: [
    'Hash join: xây bảng băm từ bảng nhỏ hơn, quét bảng lớn hơn để tra băm; nếu bảng băm vượt quá {{work_mem}}, PostgreSQL ghi spill ra disk và truy vấn chậm rõ',
    'Nested loop join: duyệt từng hàng của bảng ngoài, tìm trong bảng trong bằng index; hiệu quả khi bảng ngoài nhỏ và bảng trong có index trên cột join',
    'Merge join: yêu cầu cả hai đầu vào đã được sắp xếp theo cột join (có thể thêm node Sort nếu chưa có index)',
    'PostgreSQL chỉ hỗ trợ nested loop, không có hash join hay merge join'
  ],
  answer: 0,
  explain: `**Đáp án đúng: Hash join, và work_mem quá nhỏ gây spill ra disk làm chậm.**

### Vì sao đúng
PostgreSQL có ba thuật toán join:
- **Nested loop**: lấy từng hàng của bảng ngoài, tìm trong bảng trong bằng index. Hiệu quả khi bảng ngoài nhỏ và bảng trong có index trên cột join.
- **Hash join**: không cần index. Xây bảng băm từ đầu vào nhỏ hơn (hash table trong bộ nhớ), quét đầu vào lớn hơn và tra băm. Giới hạn bộ nhớ là {{work_mem}}; vượt ngưỡng thì ghi spill ra disk, truy vấn chậm mạnh.
- **Merge join**: yêu cầu cả hai đầu vào đã được sắp xếp theo cột join (có thể thêm node Sort nếu chưa có index).

Planner chọn dựa trên thống kê (ANALYZE), chi phí ước tính và work_mem. Hash join spill ra disk là "ngã ngừ" hiệu năng phổ biến trên join bảng lớn.

### Vì sao các phương án còn lại sai
- **Nested loop join: duyệt từng hàng của bảng ngoài...**: Sai trong ngữ cảnh này. Nested loop dễ chậm trên hai bảng lớn nếu không có index phù hợp; planner sẽ không chọn nó khi cả hai bảng đều lớn và không có index.
- **Merge join: yêu cầu cả hai đầu vào đã được sắp xếp...**: Sai vì merge join yêu cầu dữ liệu đã sắp xếp, nhưng có thể sắp xếp tạm thời, không báo lỗi.
- **PostgreSQL chỉ hỗ trợ nested loop...**: Sai, PostgreSQL hỗ trợ cả ba thuật toán trên.

> Senior tip: khi join bảng lớn mà chậm, xem EXPLAIN (ANALYZE, BUFFERS) xem planner chọn join nào và có node Sort hay không; cần thiết thì tăng work_mem cho session hoặc thêm index phù hợp cho nested loop.`
},
{
  id: 'qz-db-028',
  topic: 'db', level: 'senior',
  q: `Index: {{CREATE INDEX ON orders (created_at ASC)}}. Query:
~~~sql
SELECT * FROM orders ORDER BY created_at ASC NULLS FIRST LIMIT 20;
~~~
PostgreSQL có thể dùng index để tránh Sort không?`,
  options: [
    'Có, B-tree quét ngược/lui đều được nên vị trí NULL không quan trọng',
    'Không: index ASC mặc định trả các giá trị NULL sau cùng (NULLS LAST), conflict với NULLS FIRST, nên PostgreSQL thêm node Sort',
    'Có, nhưng chỉ khi cột được khai báo NOT NULL',
    'Phải tạo index {{created_at DESC}} mới dùng được'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Không, index ASC mặc định trả các giá trị NULL sau cùng (NULLS LAST), conflict với NULLS FIRST, nên PostgreSQL thêm node Sort.**

### Vì sao đúng
Quy ước mặc định của PostgreSQL: index ASC quét về phía trước trả hàng NULL sau cùng (NULLS LAST); index ASC quét ngược (DESC) trả NULL trước cùng. Query yêu cầu {{NULLS FIRST}} nhưng index ASC mặc định là {{NULLS LAST}}, thứ tự không khớp, nên planner không dùng index để sắp xếp và thêm node Sort. Cách khắc phục: tạo index khớp đúng, ví dụ {{CREATE INDEX ON orders (created_at ASC NULLS FIRST)}}. Luôn kiểm tra bằng EXPLAIN xem có node Sort hay không.

### Vì sao các phương án còn lại sai
- **Có, B-tree quét ngược/lui đều được nên vị trí NULL không quan trọng**: Sai, vị trí NULL trong kết quả sắp xếp phải khớp với thứ tự lưu trong index. Planner không thể dùng index ASC mặc định cho {{NULLS FIRST}}.
- **Có, nhưng chỉ khi cột được khai báo NOT NULL**: NOT NULL giúp nhưng planner không tự giả sử cột không NULL trừ khi có ràng buộc CHECK hoặc NOT NULL rõ ràng.
- **Phải tạo index {{created_at DESC}} mới dùng được**: Không đủ; vấn đề là vị trí NULL, không phải hướng ASC/DESC đơn thuần. Index DESC mặc định trả NULL FIRST (khi quét ngược), nhưng query cần ASC NULLS FIRST.

> Senior tip: khi dùng ORDER BY ... NULLS FIRST/LAST, hãy xem EXPLAIN. Nếu thấy Sort chỉ do vị trí NULL, tạo index với định dạng NULLS tương ứng.`
},
{
  id: 'qz-db-029',
  topic: 'db', level: 'senior',
  q: `EXPLAIN ANALYZE query trên bảng {{orders}}:
~~~text
Index Scan using idx_orders_status on orders
  Index Cond: (status = 'NEW')
  Filter: (created_at > '2026-01-01')
~~~
Mệnh đề {{Filter}} có tác dụng gì?`,
  options: [
    'Lọc các hàng đã lấy từ heap; nó không làm giảm số trang index phải quét',
    'Gộp nhiều phạm vi index thành một quét liên tục',
    'Thay thế Index Cond khi index không đủ chọn lọc',
    'Chỉ được hiển thị khi dùng Index Only Scan'
  ],
  answer: 0,
  explain: `**Đáp án đúng: Lọc các hàng đã lấy từ heap; nó không làm giảm số trang index phải quét.**

### Vì sao đúng
- **Index Cond**: điều kiện được dùng bên trong quét index để thu hẹp các mục index cần thăm (ở đây chỉ quét mục status = 'NEW').
- **Filter**: điều kiện áp dụng lên từng hàng (tuple) sau khi lấy từ heap (bảng chính). Nó không làm giảm số trang index phải đọc; nếu rất nhiều mục khớp Index Cond nhưng lại bị Filter loại bỏ, truy vấn vẫn đọc nhiều heap page và chậm.

Cách cải thiện: chỉ số composite (status, created_at) hoặc INCLUDE (created_at) để điều kiện created_at cũng thu hẹp quét index, hoặc dùng Index Only Scan nếu mọi cột cần nằm trong index và visibility map đã cập nhật.

### Vì sao các phương án còn lại sai
- **Gộp nhiều phạm vi index thành một quét liên tục**: Không phải vai trò của Filter. Việc gộp phạm vi index do planner quyết định dựa trên điều kiện truy vấn.
- **Thay thế Index Cond khi index không đủ chọn lọc**: Hai mệnh đề cùng tồn tại, mỗi một vai trò khác nhau. Index Cond thu hẹp index, Filter lọc heap.
- **Chỉ được hiển thị khi dùng Index Only Scan**: Filter xuất hiện trên Index Scan thông thường lẫn Index Only Scan.

> Senior tip: đọc EXPLAIN (ANALYZE, BUFFERS): Shared Hit là đọc từ bộ nhớ đệm, Shared Read là đọc từ disk. Nếu Filter loại bỏ phần lớn hàng sau Index Cond, hãy xem xét chỉ số phù hợp hơn thay vì hy vọng index hiện tại cứu được truy vấn.`
},
{
  id: 'qz-jpa-901',
  topic: 'jpa', level: 'mid',
  q: `Fetch type mặc định cho mối quan hệ {{ @OneToMany }} là gì?`,
  options: [
    'EAGER',
    'LAZY',
    'DEFAULT',
    'NO_FETCH'
  ],
  answer: 1,
  explain: `**Đáp án đúng: LAZY.**

### Vì sao đúng
Mặc định của {{ @OneToMany }} là LAZY để tránh tải toàn bộ dữ liệu quan hệ một cách không cần thiết.

### Vì sao các phương án còn lại sai
- **EAGER**: là mặc định của {{ @ManyToOne }} và {{ @OneToOne }}.
- **DEFAULT / NO_FETCH**: không phải giá trị FetchType hợp lệ.

> Senior tip: luôn khai báo tường minh LAZY để tránh EAGER vô tình gây N+1. Với @ManyToOne cũng nên dùng LAZY.`
},
{
  id: 'qz-jpa-902',
  topic: 'jpa', level: 'mid',
  multi: true,
  q: `Các cách hiệu quả để giải quyết vấn đề N+1 là gì? (Chọn 2)`,
  options: [
    'Sử dụng Fetch Join trong JPQL',
    'Sử dụng @EntityGraph',
    'Tăng cấu hình fetch size',
    'Luôn dùng EAGER fetch',
    'Không bao giờ dùng transactional'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: Fetch Join và EntityGraph.**

### Vì sao đúng
- Fetch Join và EntityGraph giúp tải quan hệ ngay trong query chính, thay vì load lười (lazy load) từng cái một.

### Vì sao các phương án còn lại sai
- **Tăng fetch size**: chỉ làm batching, không giải quyết được N+1 (vẫn N+1 lần đi lại qua mạng).
- **Luôn dùng EAGER fetch**: vẫn gây N+1 (Hibernate vẫn phải load bù từng entity khi truy vấn danh sách).

> Senior tip: N+1 là nguyên nhân số 1 của "API chậm mà DB không tải". Luôn kiểm tra số câu lệnh SQL trong test integration.`
},
{
  id: 'qz-jpa-903',
  topic: 'jpa', level: 'mid',
  q: 'Nguyên nhân chính gây ra vấn đề N+1 trong JPA là gì?',
  options: [
    'Sử dụng @Id không đúng kiểu dữ liệu',
    'Tải một danh sách entity sau đó truy cập quan hệ LAZY trong vòng lặp',
    'Sử dụng quá nhiều @Transactional gây deadlock',
    'Flush mode không hợp lý dẫn đến stale data'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Tải một danh sách entity sau đó truy cập quan hệ LAZY trong vòng lặp.**

### Vì sao đúng
Khi tải một danh sách entity (ví dụ: {{findAll()}} trả về 100 Order), nếu sau đó lặp qua danh sách và truy cập quan hệ LAZY (ví dụ: {{order.getItems()}}), JPA sẽ phát sinh thêm 1 câu lệnh SQL cho mỗi entity trong danh sách (N câu cho N entity + 1 câu đầu để load danh sách). Tổng cộng N+1 câu SQL.

### Vì sao các phương án còn lại sai
- **Sử dụng @Id không đúng kiểu dữ liệu**: @Id sai kiểu gây lỗi mapping hoặc exception khi persist, không liên quan đến cơ chế N+1.
- **Sử dụng quá nhiều @Transactional gây deadlock**: Quá nhiều transaction có thể gây contention/deadlock, nhưng không phải nguyên nhân của N+1.
- **Flush mode không hợp lý dẫn đến stale data**: Flush mode ảnh hưởng đến thời điểm ghi DB và tính nhất quán đọc, không tạo ra câu SQL lặp lại như N+1.

> Senior tip: cẩn thận với code kiểu {{orders.stream().map(o -> o.getItems().size())}}. Đây là bẫy N+1 kinh điển. Luôn kiểm tra số câu lệnh SQL trong test integration.`
},
{
  id: 'qz-jpa-904',
  topic: 'jpa', level: 'mid',
  q: 'Ưu điểm chính của việc sử dụng {{ @EntityGraph }} so với Fetch Join trong JPQL là gì?',
  options: [
    'Thực thi nhanh hơn Fetch Join vì tối ưu hóa SQL sinh ra',
    'Có thể định nghĩa linh hoạt trên repository method mà không cần sửa query JPQL',
    'EntityGraph chỉ dùng được cho quan hệ @ManyToOne',
    'Giảm kích thước file jar ứng dụng'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Có thể định nghĩa linh hoạt trên repository method mà không cần sửa query JPQL.**

### Vì sao đúng
{{ @EntityGraph }} cho phép tùy chỉnh đồ thị tải (fetch plan) trực tiếp trên phương thức repository thông qua annotation, mà không cần thay đổi câu lệnh JPQL (như thêm 'join fetch'). Điều này giúp tách biệt logic truy vấn và chiến lược tải dữ liệu, cho phép cùng một query dùng fetch plan khác nhau cho các use-case khác nhau.

Ví dụ dùng {{ @EntityGraph }} trên repository method:
~~~java
@EntityGraph(attributePaths = {"items", "shipments"})
List<Order> findByCustomerId(Long customerId);

@EntityGraph(type = EntityGraphType.LOAD, attributePaths = {"items"})
List<Order> findRecentOrders();
~~~

### Vì sao các phương án còn lại sai
- **Thực thi nhanh hơn Fetch Join vì tối ưu hóa SQL sinh ra**: Sai. EntityGraph và Fetch Join sinh ra SQL tương tự (join). Hiệu năng ngang nhau, không có tối ưu ma thuật nào.
- **EntityGraph chỉ dùng được cho quan hệ @ManyToOne**: Sai. EntityGraph hỗ trợ mọi loại quan hệ: @OneToOne, @ManyToOne, @OneToMany, @ManyToMany.
- **Giảm kích thước file jar ứng dụng**: Sai. EntityGraph là tính năng runtime của JPA/Hibernate, không ảnh hưởng đến kích thước artifact build.

> Senior tip: {{ @EntityGraph }} rất mạnh khi cần fetch các quan hệ khác nhau cho cùng một truy vấn trong các use-case khác nhau. Kết hợp với {{ @NamedEntityGraph }} để định nghĩa tập trung.`
},
{
  id: 'qz-jpa-905',
  topic: 'jpa', level: 'senior',
  q: 'Việc đặt {{ @Transactional(readOnly = true) }} mang lại lợi ích gì?',
  options: [
    'Chỉ có tác dụng với Oracle Database, không hiệu lực với PostgreSQL/MySQL',
    'Không có tác dụng gì, chỉ là annotation trang trí',
    'Tối ưu hóa hiệu năng, ví dụ như bỏ qua dirty checking (kiểm tra trạng thái thay đổi)',
    'Tự động khóa bảng (table lock) cho toàn bộ transaction'
  ],
  answer: 2,
  explain: `**Đáp án đúng: Tối ưu hóa hiệu năng, ví dụ như bỏ qua dirty checking (kiểm tra trạng thái thay đổi).**

### Vì sao đúng
{{ readOnly = true }} báo cho Hibernate biết transaction này chỉ đọc dữ liệu, không ghi. Hibernate do đó:
1. Bỏ qua dirty checking: không tạo snapshot trạng thái ban đầu của entity, không duyệt qua tất cả managed entity khi flush để so sánh thay đổi.
2. Giảm bộ nhớ heap: không lưu trữ bản sao (snapshot) cho mỗi entity load.
3. Giảm CPU: quy trình flush/commit nhẹ hơn đáng kể khi đọc hàng nghìn entity.

### Vì sao các phương án còn lại sai
- **Chỉ có tác dụng với Oracle Database...**: Sai. {{readOnly = true}} là tính năng của JPA/Hibernate, hoạt động trên mọi DB hỗ trợ (PostgreSQL, MySQL, SQL Server, Oracle...).
- **Không có tác dụng gì, chỉ là annotation trang trí**: Sai. Nó thực sự thay đổi hành vi Hibernate (bỏ qua dirty checking, không flush).
- **Tự động khóa bảng (table lock)...**: Sai. readOnly không tạo lock DB. Nó chỉ ảnh hưởng đến hành vi persistence context, không phải lock cấp database.

> Senior tip: luôn đặt {{ readOnly = true }} cho các method chỉ đọc (service query, controller GET). Nó không làm query nhanh hơn, nhưng làm quá trình commit/flush nhẹ hơn đáng kể khi load nhiều entity.`
},
{
  id: 'qz-jpa-906',
  topic: 'jpa', level: 'lead',
  multi: true,
  q: `Điều nào sau đây đúng về {{ @Transactional(readOnly = true) }}? (Chọn 2)`,
  options: [
    'Có thể thay đổi entity nhưng DB không lưu',
    'Ngăn chặn mọi thay đổi DB',
    'Giúp Hibernate tối ưu hóa flush process',
    'Chỉ dùng được cho câu lệnh SELECT',
    'Tăng tốc độ truy vấn'
  ],
  answer: [2, 4],
  explain: `**Đáp án đúng: giúp Hibernate tối ưu hóa flush process và tăng tốc truy vấn (trên một số DB).**

### Vì sao đúng
- Phương án 2: Hibernate bỏ qua dirty checking.
- Phương án 4: Một số DB driver có thể tối ưu hơn cho các transaction read-only.

### Vì sao các phương án còn lại sai
- **Ngăn chặn mọi thay đổi DB**: Hibernate không chặn việc gọi setter; nó chỉ không ghi lại thay đổi.
- **Chỉ dùng cho câu lệnh SELECT**: về mặt ngữ nghĩa là vậy, nhưng code vẫn có thể chạy UPDATE (chỉ là không được lưu).

> Senior tip: readOnly là lưới an toàn, không phải tường lửa. Hãy tuân thủ quy ước đặt readOnly cho method chỉ đọc.`
},
{
  id: 'qz-jpa-907',
  topic: 'jpa', level: 'mid',
  q: `Annotation {{ @Version }} được dùng để làm gì?`,
  options: [
    'Định nghĩa version của ứng dụng',
    'Cấu hình optimistic locking',
    'Cấu hình pessimistic locking',
    'Quản lý cache level 2'
  ],
  answer: 1,
  explain: `**Đáp án đúng: cấu hình optimistic locking.**

### Vì sao đúng
{{ @Version }} là cơ chế chính để triển khai optimistic locking trong JPA, ngăn chặn mất dữ liệu do ghi đè (lost updates).

### Vì sao các phương án còn lại sai
- Các phương án khác không liên quan.

> Senior tip: luôn để một cột @Version cho các entity có tranh chấp cao. Nó cứu bạn khỏi lỗi ghi đè dữ liệu mà không cần khóa DB.`
},
{
  id: 'qz-jpa-908',
  topic: 'jpa', level: 'senior',
  q: 'Khi optimistic locking thất bại, JPA sẽ ném ra ngoại lệ nào?',
  options: [
    'OptimisticLockException',
    'SQLException',
    'NullPointerException',
    'DataAccessException'
  ],
  answer: 0,
  explain: `**Đáp án đúng: OptimisticLockException.**

### Vì sao đúng
Khi một entity đã được cập nhật bởi một transaction khác, JPA phát hiện version không khớp và ném ra {{ OptimisticLockException }}. Đây là ngoại lệ chuẩn của JPA (jakarta.persistence.OptimisticLockException) được throw khi version check thất bại tại flush/commit.

### Vì sao các phương án còn lại sai
- **SQLException**: Là ngoại lệ cấp JDBC, quá rộng chung. JPA bọc SQLException thành các exception cụ thể hơn.
- **NullPointerException**: Là lỗi lập trình (null reference), không liên quan đến cơ chế locking.
- **DataAccessException**: Là exception gốc của Spring DAO hierarchy, quá chung chung. Spring bọc OptimisticLockException thành {{ ObjectOptimisticLockingFailureException }} (con của DataAccessException), nhưng JPA gốc ném OptimisticLockException.

> Senior tip: trong Spring, ngoại lệ này thường được bọc lại thành ObjectOptimisticLockingFailureException. Hãy bắt lỗi này để xử lý retry hoặc thông báo cho người dùng.`
},
{
  id: 'qz-jpa-909',
  topic: 'jpa', level: 'mid',
  q: 'FlushModeType.AUTO trong JPA có nghĩa là gì?',
  options: [
    'Flush tự động sau mỗi câu lệnh SQL được thực thi',
    'Flush trước khi thực thi truy vấn nếu cần đảm bảo tính nhất quán dữ liệu',
    'Không bao giờ tự động flush, chỉ flush khi gọi em.flush() tường minh',
    'Chỉ flush khi transaction kết thúc (commit)'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Flush trước khi thực thi truy vấn nếu cần đảm bảo tính nhất quán dữ liệu.**

### Vì sao đúng
{{ FlushModeType.AUTO }} (mặc định) đảm bảo dữ liệu trong persistence context được đẩy xuống DB trước khi thực thi query, **nếu query đó có thể bị ảnh hưởng bởi dữ liệu chưa được flush**. Hibernate phân tích query: nếu query đọc entity/table mà có entity dirty trong context, nó sẽ flush trước để query nhìn thấy dữ liệu mới nhất.

### Vì sao các phương án còn lại sai
- **Flush tự động sau mỗi câu lệnh SQL được thực thi**: Sai. AUTO không flush sau mỗi SQL; nó flush **trước** query khi cần thiết, không phải sau mọi statement.
- **Không bao giờ tự động flush, chỉ flush khi gọi em.flush() tường minh**: Đó là hành vi của {{ FlushModeType.COMMIT }}, không phải AUTO.
- **Chỉ flush khi transaction kết thúc (commit)**: Cũng là hành vi của {{ FlushModeType.COMMIT }}.

> Senior tip: hiểu rõ FlushMode giúp tránh việc query ra dữ liệu cũ (stale data) ngay sau khi vừa update entity. Với AUTO, bạn an tâm sửa entity rồi query ngay lập tức.`
},
{
  id: 'qz-jpa-910',
  topic: 'jpa', level: 'senior',
  multi: true,
  q: `Các tình huống nào sau đây sẽ kích hoạt flush tự động? (Chọn 2)`,
  options: [
    'Kết thúc transaction',
    'Trước khi thực thi truy vấn JPQL/SQL',
    'Khi thay đổi giá trị field',
    'Khi tạo entity mới',
    'Khi chương trình kết thúc'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: kết thúc transaction và trước khi thực thi truy vấn.**

### Vì sao đúng
- Commit transaction: Hibernate flush để đảm bảo data được lưu.
- Trước khi chạy query: Hibernate flush để đảm bảo query nhìn thấy dữ liệu mới nhất.

### Vì sao các phương án còn lại sai
- Thay đổi field, tạo mới entity không kích hoạt flush ngay (chúng chỉ làm entity trở nên dirty/managed).

> Senior tip: nắm vững thời điểm flush giúp tối ưu số lượng câu lệnh SQL và tránh lỗi dữ liệu.`
},

{
  id: 'qz-jpa-911',
  topic: 'jpa', level: 'senior',
  q: `Transaction dùng {{ FlushModeType.COMMIT }}. Bạn load {{ Order }}, gọi {{ setTotalAmount(...) }} để thay đổi, sau đó ngay lập tức chạy {{ em.createQuery(...).getResultList() }} trong cùng transaction. Query có thấy giá trị mới vừa đổi chưa?`,
  options: [
    'Có, Hibernate tự động flush trước mỗi query trong mọi flush mode',
    'Không, vì COMMIT chỉ flush khi commit, không flush tự động trước query',
    'Hibernate ném exception vì dùng commit mode với query',
    'Chỉ thấy giá trị mới nếu query là native SQL'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Không, vì COMMIT chỉ flush khi commit, không flush tự động trước query.**

### Vì sao đúng
Flush mode quyết định thời điểm Hibernate đẩy các thay đổi trong persistence context xuống DB. Với {{ AUTO }} (mặc định), Hibernate flush trước query nếu query có thể bị ảnh hưởng bởi dữ liệu chưa flush. Với {{ COMMIT }}, Hibernate chờ đến khi commit mới flush, nên query chạy ngay sau khi setter chưa thấy thay đổi mới ở DB (thay đổi chỉ còn trong persistence context của transaction đó).

### Vì sao các phương án còn lại sai
- **Có, Hibernate tự động flush trước mỗi query trong mọi flush mode**: Sai. Chỉ đúng với {{ AUTO }}. Với {{ COMMIT }}, Hibernate không flush trước query.
- **Hibernate ném exception vì dùng commit mode với query**: Sai. {{ FlushModeType.COMMIT }} là chế độ hợp lệ, không gây exception khi chạy query.
- **Chỉ thấy giá trị mới nếu query là native SQL**: Sai. Native SQL cũng đọc trực tiếp từ DB, chưa flush thì vẫn thấy dữ liệu cũ trong DB.

> Senior tip: dùng {{ COMMIT }} khi muốn kiểm soát chặt lúc ghi, nhưng nhớ là query sau khi sửa chưa commit vẫn đọc dữ liệu cũ ở DB. Muốn query nhìn thấy dữ liệu vừa sửa, hãy gọi {{ em.flush() }} tường minh hoặc dùng {{ AUTO }}.`
},

{
  id: 'qz-jpa-912',
  topic: 'jpa', level: 'senior',
  q: `Gọi {{ orderRepo.getReference(1L) }} (hoặc {{ em.getReference }}), sau đó kết thúc transaction. Sau đó code truy cập {{ order.getItems() }}. Điều gì xảy ra?`,
  options: [
    'Ném lỗi ngay tại dòng gọi getReference',
    'Trả về proxy, ném {{ LazyInitializationException }} khi lần đầu truy cập getItems',
    'Trả về null vì transaction đã kết thúc',
    'Tự động load dữ liệu từ DB mà không cần transaction'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Trả về proxy, ném {{ LazyInitializationException }} khi lần đầu truy cập getItems.**

### Vì sao đúng
{{ getReference }} không truy vấn DB ngay; nó trả về proxy (lớp con runtime của {{ Order }}) và chỉ nạp dữ liệu khi bạn gọi getter lần đầu. Nếu session/persistence context đã đóng (transaction kết thúc), lần truy cập đầu tiên không thể chạy SQL nữa → ném {{ LazyInitializationException }}. Lỗi không xảy ra ở dòng {{ getReference }}.

### Vì sao các phương án còn lại sai
- **Ném lỗi ngay tại getReference**: Sai. {{ getReference }} không truy cập DB, chỉ tạo proxy.
- **Trả về null vì transaction đã kết thúc**: Sai. {{ getReference }} luôn trả về proxy không null (nếu id hợp lệ theo kiểu khai báo), không trả về null.
- **Tự động load dữ liệu từ DB mà không cần transaction**: Sai. Session đã đóng, không còn EntityManager để chạy SQL nạp dữ liệu lazy.

> Senior tip: cần dữ liệu quan hệ sau khi transaction kết thúc thì hãy nạp trong transaction ({{ JOIN FETCH }}, {{ @EntityGraph }}, hoặc {{ Hibernate.initialize() }}), đừng để controller/view truy cập proxy ngoài session.`
},

{
  id: 'qz-jpa-913',
  topic: 'jpa', level: 'senior',
  q: `Entity {{ Order }} có hai collection to-many {{ items }} và {{ shipments }} (cả hai {{ FetchType.LAZY }}). Bạn viết JPQL với {{ join fetch o.items join fetch o.shipments }}. Điều gì xảy ra?`,
  options: [
    'Chạy 1 câu SQL, hiệu quả nhất vì load hết trong một lần',
    'Hibernate tự động chia thành 2 câu SQL cho 2 collection',
    'Lỗi SQL ngay khi biên dịch JPQL',
    'Tích Cartesian: số dòng kết quả nhân lên, dữ liệu thừa, làm chậm phân trang'
  ],
  answer: 3,
  explain: `**Đáp án đúng: Tích Cartesian: số dòng kết quả nhân lên, dữ liệu thừa, làm chậm phân trang.**

### Vì sao đúng
Join fetch một collection to-many nhân số dòng theo kích thước collection đó. Join fetch hai collection cùng lúc nhân thêm lần nữa (mỗi item kết hợp với mỗi shipment). Kết quả: số dòng trả về bằng items nhân shipments, chứa nhiều dữ liệu trùng lặp, tiêu tốn mạng và bộ nhớ; nếu kèm phân trang, LIMIT áp trên dòng đã bị nhân nên lấy thiếu order.

### Vì sao các phương án còn lại sai
- **Chạy 1 câu SQL, hiệu quả nhất vì load hết trong một lần**: Sai. Câu SQL chỉ có 1, nhưng kết quả bị nhân dòng (Cartesian product), không phải "hiệu quả nhất".
- **Hibernate tự động chia thành 2 câu SQL cho 2 collection**: Sai. Hibernate không tự động chia join fetch collection thành nhiều câu SQL.
- **Lỗi SQL ngay khi biên dịch JPQL**: Sai. JPQL hoàn toàn hợp lệ, chỉ bị kém hiệu quả do Cartesian product.

> Senior tip: chỉ join fetch tối đa 1 collection to-many. Collection thứ hai hãy dùng {{ @BatchSize }} hoặc truy vấn riêng, tránh tích Cartesian.`
},

{
  id: 'qz-jpa-914',
  topic: 'jpa', level: 'senior',
  multi: true,
  q: `Phân biệt {{ orphanRemoval }} và {{ CascadeType.REMOVE }} trong quan hệ cha-con. Những phát biểu nào đúng? (Chọn 2)`,
  options: [
    'orphanRemoval xóa con khi con bị gỡ khỏi danh sách của cha, dù cha vẫn còn tồn tại',
    'CascadeType.REMOVE xóa con theo khi xóa cha',
    'orphanRemoval có thể dùng trên quan hệ @ManyToMany',
    'CascadeType.REMOVE xóa con ngay khi con bị gỡ khỏi danh sách cha'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: hai phát biểu đầu.**

### Vì sao đúng
- {{ orphanRemoval = true }}: con bị đánh dấu "mồ côi" và bị DELETE khi bị gỡ khỏi collection của cha (ví dụ {{ order.getItems().remove(item) }}), ngay cả khi order chưa bị xóa.
- {{ cascade = CascadeType.REMOVE }}: khi xóa cha (xóa {{ Order }}), Hibernate lan truyền xóa xuống các {{ OrderItem }} con.

### Vì sao các phương án còn lại sai
- **@ManyToMany**: orphanRemoval chỉ áp cho {{ @OneToOne }} và {{ @OneToMany }}.
- **Xóa con khi gỡ khỏi danh sách**: đó là hành vi của orphanRemoval, không phải CascadeType.REMOVE.

> Senior tip: dùng orphanRemoval chỉ khi con thực sự không tồn tại riêng lẻ (mối quan hệ composition). Ví dụ OrderItem không có ý nghĩa nếu không thuộc Order. Quan hệ có thể chuyển cha (nhân viên chuyển phòng ban) không nên dùng orphanRemoval, vì "gỡ khỏi phòng cũ" sẽ xóa luôn nhân viên.`
},

{
  id: 'qz-jpa-915',
  topic: 'jpa', level: 'senior',
  q: `Tải {{ Order }} có {{ @Version }} bằng 3, trong transaction không thay đổi gì cả, rồi commit. Giá trị version sau commit là bao nhiêu?`,
  options: [
    'Giữ nguyên 3',
    'Tăng thành 4 mỗi khi commit',
    'Tăng thành 4 vì Hibernate flush lúc commit',
    'Ném exception vì version không đổi'
  ],
  answer: 0,
  explain: `**Đáp án đúng: giữ nguyên 3.**

### Vì sao đúng
Cột {{ @Version }} chỉ tăng khi Hibernate thực hiện câu {{ UPDATE }} cho entity, và chỉ khi entity đó bị dirty (có trường thay đổi so với snapshot). Load rồi commit không sửa gì → không có UPDATE → version không tăng.

### Vì sao các phương án còn lại sai
- **Tăng mỗi commit**: version không phải tăng theo mỗi lần commit, chỉ tăng khi có ghi thực sự.
- **Flush lúc commit**: flush vẫn xảy ra, nhưng flush không sinh UPDATE nếu không có thay đổi.
- **Ném exception**: không có xung đột version, không ném lỗi.

> Senior tip: nếu bắt gặp version tăng khi "không đổi gì", hãy kiểm tra code có vô tình setter (ví dụ ngày cập nhật tự động) hay không.`
},

{
  id: 'qz-jpa-916',
  topic: 'jpa', level: 'mid',
  q: `Hai object {{ Order }} a và b được load từ DB, cùng id = 100 nhưng là hai instance khác nhau. Viết {{ equals }} so sánh theo id. Kết quả {{ a.equals(b) }} là gì?`,
  options: [
    'false vì chúng là hai instance khác nhau',
    'Ném NullPointerException',
    'true vì chúng đại diện cho cùng một hàng DB (cùng id)',
    'Chỉ true khi a và b là cùng một instance'
  ],
  answer: 2,
  explain: `**Đáp án đúng: true, vì equals theo id (định danh trong DB).**

### Vì sao đúng
Trong JPA, định danh của entity là khóa chính (id). Hai instance khác nhau của Java nhưng cùng id = 100 đại diện cho cùng một hàng trong bảng DB, nên theo hợp đồng equals của chúng ta (so sánh id) chúng bằng nhau. {{ a == b }} là false (so sánh tham chiếu Java), nhưng {{ a.equals(b) }} là true.

### Vì sao các phương án còn lại sai
- **false vì khác instance**: đó là hành vi của {{ == }}, không phải equals theo id.
- **NPE**: id = 100 không null, không ném NPE.
- **Chỉ true khi cùng instance**: gộp nhầm định danh Java và định danh DB.

> Senior tip: equals/hashCode của entity nên dựa trên khóa nghiệp vụ bất biến (ví dụ mã SKU), không nên dùng id tự sinh vì id mới null trước khi persist (xem câu qz-jpa-012), và không nên bao gồm collection/quan hệ (tránh lazy load và đệ quy vô hạn).`
},

{
  id: 'qz-jpa-917',
  topic: 'jpa', level: 'mid',
  q: `Trong transaction A, bạn sửa {{ Order }} rồi gọi {{ em.flush() }} nhưng CHƯA commit. Transaction B đọc cùng hàng đó ngay sau đó (môi trường PostgreSQL mặc định READ COMMITTED). B transaction thấy giá trị mới chưa?`,
  options: [
    'Thấy ngay vì flush đã đẩy SQL xuống DB',
    'Không thấy cho đến khi A commit (flush chỉ gửi SQL, chưa kết thúc transaction)',
    'B bị chặn/khóa cho đến khi A commit',
    'Chỉ thấy nếu B dùng isolation SERIALIZABLE'
  ],
  answer: 1,
  explain: `**Đáp án đúng: không thấy cho đến khi A commit.**

### Vì sao đúng
{{ em.flush() }} ép Hibernate đẩy các câu SQL (INSERT/UPDATE/DELETE) persistence context xuống DB ngay, nhưng dữ liệu vẫn nằm trong transaction A chưa commit. Ở mức isolation READ COMMITTED (mặc định PostgreSQL), transaction B chỉ đọc dữ liệu đã commit, nên B vẫn thấy giá trị cũ cho đến khi A commit.

### Vì sao các phương án còn lại sai
- **Thấy ngay**: flush không bằng commit; dữ liệu chưa commit không nhìn được từ transaction khác ở READ COMMITTED.
- **Bị chặn/khóa**: READ COMMITTED không khóa đọc vì ghi chưa commit của transaction khác (giám sát bằng MVCC).
- **SERIALIZABLE**: mức cao hơn không giúp đọc dữ liệu chưa commit của transaction khác.

> Senior tip: flush dùng để kịp sinh ID (IDENTITY) hoặc giữ thứ tự ghi, không dùng để "làm công khai" dữ liệu sớm. Muốn transaction khác thấy, phải commit.`
},

{
  id: 'qz-jpa-918',
  topic: 'jpa', level: 'mid',
  multi: true,
  q: `Dùng repository method kèm {{ Pageable }} cùng với JPQL {{ join fetch o.items }} (collection to-many). Những phát biểu nào đúng? (Chọn 2)`,
  options: [
    'Hibernate áp LIMIT/OFFSET lên các dòng sau khi join (đã bị nhân do Cartesian)',
    'Một trang có thể nhận ít Order hơn page size vì dòng trùng lặp bị tính vào',
    '@EntityGraph tự động khắc phục hoàn toàn vấn đề phân trang này',
    'Join fetch collection là cách tối ưu nhất cho phân trang'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: hai phát biểu đầu.**

### Vì sao đúng
Join fetch collection to-many nhân số dòng (mỗi order có nhiều items → nhiều dòng). JPA/Spring Data áp {{ firstResult }}/{{ maxResults }} lên tập dòng kết quả đã join, không phải trên số entity riêng lẻ. Vậy một trang 20 dòng có thể chỉ chứa 5-6 order duy nhất, kèm dữ liệu trùng lặp.

### Vì sao các phương án còn lại sai
- **EntityGraph khắc phục hoàn toàn**: sai, EntityGraph fetch collection cũng gây fan-out dòng; nó không magic Away vấn đề phân trang.
- **Tối ưu nhất cho phân trang**: sai, join fetch collection kèm phân trang là antipattern.

> Senior tip: phân trang + fetch collection to-many hãy tránh. Cách làm an toàn: truy vấn id có phân trang, rồi load chi tiết; hoặc dùng {{ @BatchSize }}; hoặc chỉ join fetch quan hệ to-one.`
},

{
  id: 'qz-jpa-919',
  topic: 'jpa', level: 'senior',
  q: `Entity {{ Product }} có mã SKU (không bao giờ đổi), id tự sinh và collection {{ reviews }}. Cách viết {{ equals }}/{{ hashCode }} an toàn nhất là theo nguyên tắc nào?`,
  options: [
    'Dùng Lombok {{ @Data }} trên toàn bộ field',
    'So sánh theo id tự sinh',
    'So sánh theo khóa nghiệp vụ bất biến (SKU), không bao gồm collection hay quan hệ',
    'Dùng {{ getClass().hashCode() }} hằng số cho mọi entity'
  ],
  answer: 2,
  explain: `**Đáp án đúng: so sánh theo khóa nghiệp vụ bất biến (SKU), không bao gồm collection/quan hệ.**

### Vì sao đúng
Mã SKU là khóa nghiệp vụ, không đổi trong vòng đời entity → hashCode ổn định, object trong HashSet/HashMap không "bị mất". Không bao gồm collection/quan hệ tránh việc gọi getter lazy gây {{ LazyInitializationException }} hoặc chạy SQL ẩn (xem câu qz-jpa-044), và tránh đệ quy vô hạn quan hệ hai chiều.

### Vì sao các phương án còn lại sai
- **Lombok @Data trên toàn bộ field**: sinh equals/hashCode từ mọi field, gồm quan hệ lazy → có thể ném {{ LazyInitializationException }}, đệ quy vô hạn, và hashCode đổi khi field thay đổi.
- **Id tự sinh**: id null trước khi persist, sau persist được gán → hashCode thay đổi giữa chừng nếu object đã nằm trong HashSet (xem câu qz-jpa-012).
- **getClass().hashCode() hằng số**: tránh được hashCode đổi nhưng tất cả entity cùng class rơi cùng bucket, mất hiệu năng O(1) của HashMap/HashSet, chỉ dùng khi thực sự cần.

> Senior tip: entity dùng làm khóa trong HashMap/HashSet là dấu hiệu thiết kế đáng questionable — ưu tiên dùng DTO hoặc khóa nghiệp vụ bất biến, và luôn viết unit test cho equals/hashCode của entity có quan hệ.`
},

{
  id: 'qz-jpa-920',
  topic: 'jpa', level: 'lead',
  q: `Trong 1 transaction, bạn load 1.000 {{ Order }} nhưng chỉ sửa 1 trường của 1 đơn hàng, rồi commit. Hibernate dirty checking duyệt bao nhiêu entity để so sánh với snapshot?`,
  options: [
    'Chỉ duyệt entity đã sửa',
    'Duyệt toàn bộ entity trong persistence context (1.000 entity)',
    'Không duyệt gì, chỉ ghi entity mới tạo',
    'Chỉ duyệt entity được tạo trong transaction này'
  ],
  answer: 1,
  explain: `**Đáp án đúng: duyệt toàn bộ 1.000 entity trong persistence context.**

### Vì sao đúng
Khi flush/commit, Hibernate duyệt mọi entity đang được quản lý (managed), so sánh trạng thái hiện tại với bản snapshot đã lưu khi load. Những entity khác snapshot sẽ được sinh câu {{ UPDATE }}. Việc chỉ sửa 1 trong 1.000 entity không giảm số lượng entity Hibernate phải duyệt.

### Vì sao các phương án còn lại sai
- **Chỉ duyệt entity đã sửa**: Hibernate không biết trước entity nào bị đổi mà không qua bước duyệt so sánh.
- **Không duyệt gì**: flush vẫn phải kiểm tra dirty để quyết định sinh SQL gì.
- **Chỉ duyệt entity mới tạo**: entity mới cũng được theo dõi, nhưng dirty checking áp cho tất cả managed entity.

> Senior tip: đây là lý do {{ @Transactional(readOnly = true) }} giúp giảm CPU/heap khi đọc hàng nghìn entity — Hibernate không tạo snapshot và không duyệt dirty checking (xem câu qz-jpa-905). Load ít entity hơn hoặc dùng DTO projection là cách căn bản hơn.`
},

{
  id: 'qz-spring-911',
  topic: 'spring', level: 'mid',
  q: `Cách tốt nhất để cấu hình chuỗi bộ lọc bảo mật trong Spring Security 6 là gì?`,
  options: [
    'Sử dụng @EnableWebSecurity và định nghĩa bean SecurityFilterChain',
    'Kế thừa lớp WebSecurityConfigurerAdapter',
    'Sử dụng @EnableGlobalMethodSecurity',
    'Định nghĩa bean FilterRegistrationBean'
  ],
  answer: 0,
  explain: `**Đáp án đúng: định nghĩa bean SecurityFilterChain.**

### Vì sao đúng
{{SecurityFilterChain}} là cách chuẩn trong Spring Security 6 vì lớp {{WebSecurityConfigurerAdapter}} đã bị loại bỏ. Các phương án khác không trực tiếp định nghĩa chuỗi bộ lọc bảo mật theo cách khuyến nghị.

### Vì sao các phương án còn lại sai
- **WebSecurityConfigurerAdapter**: đã deprecated từ 5.7 và bị xoá ở 6.0.
- **EnableGlobalMethodSecurity**: dùng cho cấu hình bảo mật ở cấp độ method, không phải chuỗi bộ lọc.
- **FilterRegistrationBean**: dùng để đăng ký Filter của Servlet API, không phải cho cấu hình chuỗi bộ lọc của Spring Security.

> Senior tip: luôn khai báo tường minh {{SecurityFilterChain}} để thấy rõ thứ tự các filter, tránh lỗi ẩn do mặc định của Boot.`
},
{
  id: 'qz-spring-912',
  topic: 'spring', level: 'mid',
  q: `Vai trò của {{DelegatingFilterProxy}} trong Spring Security là gì?`,
  options: [
    'Tự động mã hóa mật khẩu người dùng',
    'Làm cầu nối giữa Servlet container và Spring ApplicationContext',
    'Tự động kiểm tra lỗ hổng SQL Injection',
    'Lọc các yêu cầu trước khi đến DispatcherServlet'
  ],
  answer: 1,
  explain: `**Đáp án đúng: làm cầu nối giữa Servlet container và Spring ApplicationContext.**

### Vì sao đúng
{{DelegatingFilterProxy}} là một Filter chuẩn của Servlet API, được đăng ký vào Servlet container. Nó ủy quyền xử lý thực tế cho một bean được quản lý bởi Spring bên trong {{ApplicationContext}}. Nhờ đó, bảo mật có thể dùng các tính năng của Spring (DI, AOP).

### Vì sao các phương án còn lại sai
- **Mã hóa mật khẩu**: việc của PasswordEncoder.
- **Kiểm tra SQL Injection**: việc của PreparedStatement hoặc các thư viện chuyên dụng, không phải Filter này.
- **Lọc trước DispatcherServlet**: DelegatingFilterProxy *thường* đứng trước, nhưng đó không phải là mô tả vai trò "cầu nối".

> Senior tip: nếu thấy {{DelegatingFilterProxy}} không hoạt động, hãy kiểm tra {{web.xml}} hoặc cấu hình ServletContextListener xem SpringContext có được nạp trước không.`
},
{
  id: 'qz-spring-903',
  topic: 'spring', level: 'lead',
  multi: true,
  q: `Khi triển khai ứng dụng RESTful, các chiến lược nào giúp xử lý CSRF hiệu quả? (Chọn 2)`,
  options: [
    'Vô hiệu hóa CSRF hoàn toàn',
    'Sử dụng CookieCsrfTokenRepository kết hợp với SPA client (Angular/React)',
    'Gửi CSRF token qua header HTTP thay vì body',
    'Chỉ cần sử dụng Basic Authentication',
    'Không cần bảo vệ CSRF cho API'
  ],
  answer: [1, 2],
  explain: `**Đáp án đúng: dùng CookieCsrfTokenRepository với SPA, gửi token qua header.**

### Vì sao đúng
- CSRF token giúp đảm bảo request đến từ UI của chính ứng dụng. Với SPA, CSRF token thường được đặt vào cookie (dễ đọc ở client) và gửi lại trong header ở request tiếp theo.

### Vì sao các phương án còn lại sai
- **Vô hiệu hóa CSRF / Không cần bảo vệ**: sai lầm nghiêm trọng nếu có cookie-based auth (session).
- **Chỉ cần Basic Authentication**: Basic Auth không bảo vệ khỏi CSRF (trình duyệt tự gửi credential).

> Senior tip: nếu API hoàn toàn dùng JWT trong header Authorization và không cookie, có thể vô hiệu hoá CSRF an toàn. Hãy kiểm tra kỹ xem có cookie nào được dùng không (ví dụ cookie session từ gateway cũ).`
},
{
  id: 'qz-spring-904',
  topic: 'spring', level: 'mid',
  q: `Tại sao các ứng dụng RESTful sử dụng JWT thường vô hiệu hóa CSRF?`,
  options: [
    'Vì JWT không bao giờ bị tấn công CSRF',
    'Vì REST không sử dụng session dựa trên cookie',
    'Vì CSRF chỉ ảnh hưởng đến ứng dụng dùng JSP/Thymeleaf',
    'Vì Spring Security tự động bảo vệ REST không cần CSRF'
  ],
  answer: 1,
  explain: `**Đáp án đúng: vì REST thường dùng token (không cookie).**

### Vì sao đúng
CSRF tấn công bằng cách ép trình duyệt gửi cookie session tự động tới server. Nếu REST không sử dụng cookie session mà dùng JWT trong header, trình duyệt không tự động gửi, nên CSRF vô hiệu.

### Vì sao các phương án còn lại sai
- **JWT không bao giờ bị tấn công CSRF**: nếu JWT lưu trong cookie, nó vẫn bị CSRF như thường.
- **CSRF chỉ ảnh hưởng JSP/Thymeleaf**: sai, nó ảnh hưởng mọi app dùng cookie-based auth.
- **Spring Security tự động**: không tự động vô hiệu hóa.

> Senior tip: dù dùng JWT, nếu vẫn để JWT trong cookie (để tránh XSS), thì vẫn phải bật CSRF. JWT trong header Authorization là cách an toàn nhất nhưng khó xử lý với cross-origin hơn cookie.`
},
{
  id: 'qz-spring-905',
  topic: 'spring', level: 'mid',
  q: `Annotation {{ @PreAuthorize }} hoạt động dựa trên cơ chế nào?`,
  options: [
    'Spring AOP',
    'Filter chain',
    'Interceptors',
    'Spring MVC HandlerMethods'
  ],
  answer: 0,
  explain: `**Đáp án đúng: Spring AOP.**

### Vì sao đúng
{{ @PreAuthorize }} thuộc tính năng "Method Security", sử dụng Spring AOP để bao quanh (wrap) method, đánh giá biểu thức SpEL trước khi cho phép hàm thực thi.

### Vì sao các phương án còn lại sai
- **Filter chain**: chuỗi bộ lọc xử lý yêu cầu HTTP trước khi vào controller, không phải method.
- **Interceptors**: HandlerInterceptor dùng cho MVC, không kiểm soát bảo mật ở tầng Service.

> Senior tip: AOP dựa trên proxy, nên {{ @PreAuthorize }} trên {{this.method()}} (self-invocation) sẽ bị bỏ qua. Phải gọi qua bean khác hoặc Inject chính class đó (proxy) vào class đó (dù design này không tốt).`
},
{
  id: 'qz-spring-906',
  topic: 'spring', level: 'mid',
  q: `Điều gì xảy ra nếu biểu thức trong {{ @PreAuthorize }} trả về false?`,
  options: [
    'Lỗi biên dịch',
    'Ứng dụng tiếp tục thực thi nhưng trả về null',
    'Ném ngoại lệ AccessDeniedException',
    'Người dùng tự động bị đăng xuất'
  ],
  answer: 2,
  explain: `**Đáp án đúng: ném ngoại lệ AccessDeniedException.**

### Vì sao đúng
Khi kiểm tra bảo mật không thành công, Spring Security ném {{ AccessDeniedException }}, từ đó được các exception handler xử lý để trả về lỗi 403 Forbidden.

### Vì sao các phương án còn lại sai
- **Lỗi biên dịch / lỗi khác**: không phải hành vi chuẩn.
- **Ứng dụng tiếp tục**: Security không được phép tiếp tục khi fail.
- **Tự động đăng xuất**: không phải hành vi mặc định khi sai quyền.

> Senior tip: tùy chỉnh ExceptionTranslationFilter để trả về mã 403 hoặc 401 theo chuẩn của dự án. Với REST API, trả mã lỗi cùng Problem Details (xem câu qz-api-017) là thực tiễn tốt nhất.`
},
{
  id: 'qz-spring-907',
  topic: 'spring', level: 'mid',
  q: `Tại sao nên sử dụng {{ BCryptPasswordEncoder }} thay vì SHA-256?`,
  options: [
    'Nhanh hơn SHA-256',
    'BCrypt hỗ trợ salt tự động và chi phí tính toán cao',
    'SHA-256 đã bị hacker bẻ khóa hoàn toàn',
    'BCrypt là chuẩn bắt buộc của Spring'
  ],
  answer: 1,
  explain: `**Đáp án đúng: BCrypt hỗ trợ salt tự động và chi phí tính toán cao.**

### Vì sao đúng
BCrypt là một hàm băm mật khẩu có tính năng "salt" tự động và có tham số "cost factor" để chống lại các cuộc tấn công brute-force. SHA-256 (không có salt) là hàm băm tổng quát, không dành riêng cho mật khẩu.

### Vì sao các phương án còn lại sai
- **Nhanh hơn**: BCrypt cố tình làm chậm để bảo mật; nhanh hơn là bất lợi.
- **SHA-256 bị bẻ khóa**: sai, SHA-256 vẫn tốt, nhưng thiếu muối (salt) và quá nhanh để brute-force.
- **Chuẩn bắt buộc**: Spring Security hỗ trợ nhiều encoder (Argon2, SCrypt), BCrypt chỉ là mặc định khuyến nghị.

> Senior tip: lưu ý "cost factor" trong BCrypt. Khi hardware mạnh hơn, hãy tăng cost factor để giữ độ trễ băm mật khẩu ở mức an toàn (thường > 100ms).`
},
{
  id: 'qz-spring-908',
  topic: 'spring', level: 'mid',
  q: `Password Encoder trong Spring Security cần đảm bảo điều gì?`,
  options: [
    'Mật khẩu được mã hóa phải có thể giải mã ngược',
    'Mật khẩu được băm phải một chiều và khó đoán',
    'Mật khẩu phải được lưu dưới dạng Base64',
    'Sử dụng mã hóa đối xứng AES'
  ],
  answer: 1,
  explain: `**Đáp án đúng: mật khẩu được băm phải một chiều và khó đoán.**

### Vì sao đúng
Mật khẩu lưu trong DB phải được băm một chiều. Không được phép giải mã ngược mật khẩu gốc. Salt giúp mỗi lần băm một mật khẩu giống nhau ra kết quả khác nhau.

### Vì sao các phương án còn lại sai
- **Giải mã ngược**: vi phạm nguyên tắc băm mật khẩu.
- **Lưu dạng Base64 / Mã hóa đối xứng**: Base64 không phải mã hóa, mã hóa đối xứng (như AES) cho phép giải mã, không an toàn để lưu mật khẩu.

> Senior tip: luôn lưu password băm; nếu DB lộ, kẻ tấn công cũng không có mật khẩu của người dùng. Dùng DelegatingPasswordEncoder nếu muốn hỗ trợ nhiều thuật toán băm cũ/mới song song để migrate.`
},
{
  id: 'qz-spring-909',
  topic: 'spring', level: 'senior',
  multi: true,
  q: `Khi cấu hình JWT Resource Server, những thông tin nào cần xác thực từ token? (Chọn 2)`,
  options: [
    'Chữ ký của token (Signature)',
    'Thời gian hết hạn (Expiration)',
    'Màu sắc của token',
    'IP của người dùng',
    'Password người dùng'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: chữ ký của token và thời gian hết hạn.**

### Vì sao đúng
- Xác thực chữ ký đảm bảo token đến từ nguồn tin cậy.
- Kiểm tra thời gian hết hạn đảm bảo token còn hiệu lực.

### Vì sao các phương án còn lại sai
- **Màu sắc / IP / Password**: không nằm trong JWT.

> Senior tip: luôn kiểm tra {{iss}} (issuer) và {{aud}} (audience) của JWT để bảo đảm nó được phát hành cho đúng ứng dụng của bạn, tránh bị lừa bởi token hợp lệ nhưng phát hành cho ứng dụng khác của cùng nhà cung cấp.`
},
{
  id: 'qz-spring-910',
  topic: 'spring', level: 'mid',
  q: `Phương thức {{ jwt() }} trong SecurityFilterChain có tác dụng gì?`,
  options: [
    'Vô hiệu hóa hoàn toàn bảo mật',
    'Cấu hình ứng dụng thành JWT Resource Server',
    'Chỉ dùng để tạo mới JWT',
    'Chỉ dùng để xóa JWT'
  ],
  answer: 1,
  explain: `**Đáp án đúng: cấu hình ứng dụng thành JWT Resource Server.**

### Vì sao đúng
{{ jwt() }} trong cấu hình chuỗi bộ lọc bảo mật chỉ định rằng ứng dụng sẽ đóng vai trò là một JWT Resource Server để xác thực các JWT nhận được trong header Authorization.

### Vì sao các phương án còn lại sai
- **Vô hiệu hóa hoàn toàn**: không đúng.
- **Tạo mới / Xóa**: Resource Server chỉ xác thực, không phát hành token (việc của Authorization Server).

> Senior tip: JWT Resource Server chỉ kiểm tra token. Để quản lý danh sách token bị thu hồi, hãy tích hợp với denylist hoặc tra cứu tại Authorization Server.`
},
{
  id: 'qz-api-026',
  topic: 'api', level: 'lead',
  q: 'Ứng dụng bán vé cần cho khách hủy một đơn hàng. Việc hủy có thể bị từ chối nếu vé đã phát hành, đồng thời hệ thống cần lưu thời điểm và lý do hủy. Thiết kế endpoint nào phù hợp nhất?',
  options: [
    'Dùng {{GET /orders/{id}/cancel}} để hủy và trả về đơn hàng đã đổi trạng thái',
    'Dùng {{POST /orders/{id}/cancellations}} để gửi yêu cầu hủy, kiểm tra quy tắc nghiệp vụ rồi trả kết quả',
    'Dùng {{DELETE /orders/{id}}} trong mọi trường hợp, vì hủy đơn luôn đồng nghĩa xóa dữ liệu',
    'Dùng {{GET /orders/{id}}?cancel=true}} để giữ URL đọc đơn hàng hiện có'
  ],
  answer: 1,
  explain: `**Đáp án đúng: POST /orders/{id}/cancellations.** Đây là lệnh làm thay đổi trạng thái và tạo thông tin nghiệp vụ mới là yêu cầu hủy; nó không phải thao tác đọc đơn hàng hay xóa dấu vết đơn đã mua.

### Vì sao đúng
Endpoint con {{cancellations}} mô hình hóa một tài nguyên/yêu cầu hủy. Server có thể kiểm tra đơn thuộc ai, vé đã phát hành chưa, lưu lý do và thời điểm, rồi trả {{201 Created}} nếu đã tạo yêu cầu hủy hoặc mã lỗi nghiệp vụ phù hợp nếu không thể hủy. Tên route thể hiện tài nguyên; không có quy tắc REST bắt mọi thao tác phải là CRUD thuần.

### Vì sao các phương án còn lại sai
- **GET có tác dụng hủy**: GET được xem là safe, nghĩa là client có thể gọi để đọc mà không gây thay đổi nghiệp vụ. Trình duyệt, proxy hoặc crawler có thể tự gửi lại GET; không dùng nó cho lệnh ghi.
- **DELETE đơn hàng**: DELETE có thể phù hợp nếu hợp đồng thật sự xóa tài nguyên, nhưng đơn hàng thường cần lưu cho kế toán và kiểm toán. Hủy là đổi trạng thái, không nhất thiết xóa đơn.
- **Query cancel=true trên GET**: vẫn là GET có side effect; query parameter không biến thao tác đọc thành thao tác ghi.

> Senior tip: thiết kế endpoint theo kết quả nghiệp vụ cần lưu, không cố ép mọi hành động thành động từ trong URL. Kiểm tra quyền sở hữu và trạng thái đơn trong cùng luồng xử lý để tránh hai request hủy đồng thời cùng tạo hai bản ghi.`
},
{
  id: 'qz-api-027',
  topic: 'api', level: 'lead',
  q: 'API tạo báo cáo mất khoảng 40 giây vì phải đọc nhiều dữ liệu. Client gửi yêu cầu, server đã nhận việc nhưng chưa có kết quả. Phản hồi HTTP nào phù hợp nhất để client không phải giữ kết nối chờ?',
  options: [
    '200 OK kèm file báo cáo rỗng để giữ đúng kiểu response',
    '201 Created chỉ vì server đã nhận một HTTP request',
    '202 Accepted, kèm cách tra cứu trạng thái xử lý như URI của job',
    '204 No Content để báo rằng báo cáo đã tạo xong nhưng không cần nội dung'
  ],
  answer: 2,
  explain: `**Đáp án đúng: 202 Accepted kèm địa chỉ tra cứu job.** Mã này nói server đã chấp nhận xử lý nhưng công việc chưa hoàn tất; nó không hứa rằng công việc chắc chắn thành công.

### Vì sao đúng
Server có thể trả {{202}} cùng {{Location: /report-jobs/abc}} và trạng thái ban đầu {{PENDING}}. Client gọi GET địa chỉ đó để xem {{PENDING}}, {{SUCCEEDED}} hoặc {{FAILED}}, rồi tải kết quả khi sẵn sàng. Cách này giải phóng kết nối HTTP ban đầu, nhưng vẫn cho client một cơ chế theo dõi.

### Vì sao các phương án còn lại sai
- **200 với file rỗng**: 200 thường biểu thị request đã được xử lý thành công; file rỗng làm client không phân biệt báo cáo thật với placeholder.
- **201 chỉ vì nhận request**: 201 nói một tài nguyên mới đã được tạo. Nếu API tạo tài nguyên job ngay, 201 có thể hợp lệ với URI job; nhưng mô tả chỉ khẳng định công việc được nhận, nên 202 là ý nghĩa chính xác hơn.
- **204 báo đã xong**: 204 biểu thị xử lý thành công không có response body; nó không thể diễn tả trạng thái đang chạy.

> Senior tip: job bất đồng bộ nên có timeout, trạng thái lỗi có thể đọc được và chính sách giữ kết quả. Đừng để client retry POST tạo báo cáo khi timeout mà không có cơ chế chống tạo job trùng.`
},
{
  id: 'qz-api-028',
  topic: 'api', level: 'senior',
  q: 'Mobile app chỉ muốn đổi số điện thoại của khách hàng. Khi gửi request, các trường khác như tên và địa chỉ không có trong body và phải được giữ nguyên. Thiết kế nào đúng nhất?',
  options: [
    'Dùng PUT với body chỉ có số điện thoại; server tự hiểu các trường thiếu là giữ nguyên',
    'Dùng PATCH để cập nhật riêng số điện thoại, với quy tắc rõ ràng cho trường bị bỏ qua',
    'Dùng GET rồi ghi số điện thoại vào query string để tránh gửi body',
    'Dùng POST tạo khách hàng mới có cùng ID rồi hy vọng DB thay bản ghi cũ'
  ],
  answer: 1,
  explain: `**Đáp án đúng: PATCH với quy tắc cập nhật từng phần được mô tả rõ.** PATCH biểu diễn thay đổi trên một tài nguyên; trường không được gửi có thể được giữ nguyên theo định dạng patch mà API chọn.

### Vì sao đúng
Client gửi {{PATCH /customers/42}} với phần thay đổi số điện thoại. Server xác thực người dùng, kiểm tra dữ liệu, chỉ cập nhật trường được nêu và trả representation mới hoặc 204. Hợp đồng phải nói rõ cách biểu diễn giá trị null: trong JSON Merge Patch, null thường có nghĩa xóa trường, còn trường bị bỏ qua nghĩa là không đổi.

### Vì sao các phương án còn lại sai
- **PUT với body một trường**: PUT thường biểu diễn thay thế toàn bộ trạng thái của tài nguyên. Body thiếu tên và địa chỉ có thể khiến chúng bị xóa hoặc đặt mặc định; không nên dựa vào một quy ước ngầm trái với ý nghĩa thay thế.
- **GET ghi query**: GET là safe và query string thường xuất hiện trong log, lịch sử trình duyệt hoặc cache. Nó không thích hợp cho thay đổi dữ liệu cá nhân.
- **POST tạo cùng ID**: POST thường tạo hoặc xử lý tài nguyên theo contract riêng; ghi đè ngầm gây xung đột và có thể tạo bản ghi trùng.

> Senior tip: PUT có thể được retry an toàn về ngữ nghĩa khi cùng một representation được gửi lại; PATCH không mặc nhiên idempotent vì mọi thứ phụ thuộc patch document. Thiết kế retry dựa trên contract cụ thể, không chỉ dựa vào tên method.`
},
{
  id: 'qz-api-029',
  topic: 'api', level: 'senior',
  q: 'Một endpoint danh sách cho phép {{GET /events?size=5000000}}. Sau khi một client gửi giá trị này, heap và thời gian truy vấn tăng vọt. Cách sửa nào xử lý đúng ở phía API?',
  options: [
    'Áp giới hạn size tối đa ở server, ví dụ 100, và trả lỗi validation rõ ràng hoặc giới hạn theo contract',
    'Tin client sẽ tự gửi size nhỏ hơn sau khi nhận cảnh báo trong tài liệu',
    'Tăng heap cho mọi instance để request lớn luôn thành công',
    'Cho phép mọi kích thước nhưng chỉ trả 100 phần tử mà không nói cho client biết'
  ],
  answer: 0,
  explain: `**Đáp án đúng: áp mức tối đa ở server và công bố hành vi đó trong contract.** Client không đáng tin để bảo vệ tài nguyên của server; giới hạn phải được thực thi tại nơi xử lý request.

### Vì sao đúng
Server đặt mặc định hợp lý và giới hạn trên, chẳng hạn {{size <= 100}}. Giá trị vượt mức có thể bị từ chối bằng lỗi validation, hoặc bị clamp xuống 100 nếu API công bố rõ cách làm. Trong Spring, cấu hình bộ phân giải {{Pageable}} để có maximum page size; chỉ đặt {{@PageableDefault}} là đặt giá trị mặc định, không phải giới hạn tối đa.

### Vì sao các phương án còn lại sai
- **Chỉ cảnh báo client**: client cũ, lỗi lập trình hoặc người dùng độc hại vẫn gửi giá trị lớn; tài liệu không phải biện pháp bảo vệ tài nguyên.
- **Chỉ tăng heap**: mỗi request vẫn có thể cấp phát rất nhiều object và tạo áp lực lên GC, database, rồi làm ảnh hưởng mọi request khác.
- **Trả 100 nhưng không nói**: server che giấu việc đã áp giới hạn nên client có thể tưởng dữ liệu đầy đủ; hành vi mơ hồ khó phân trang và khó debug.

> Senior tip: giới hạn số dòng chưa đủ nếu mỗi dòng chứa payload lớn hoặc query không có index. Theo dõi độ trễ theo kích thước trang và đặt giới hạn dựa trên tải DB thực tế.`
},
{
  id: 'qz-api-030',
  topic: 'api', level: 'lead',
  q: 'Hai team cùng sửa API: team server đổi schema response còn team Android dùng OpenAPI để sinh client. Lỗi chỉ bị phát hiện sau khi deploy vì mô tả API đã cũ. Quy trình nào giúp chặn vấn đề sớm nhất?',
  options: [
    'Chỉ dựa vào Swagger UI; nếu trang mở được thì response thực tế chắc chắn khớp',
    'Tắt kiểm tra schema để các team triển khai độc lập',
    'Cập nhật OpenAPI như hợp đồng có version và chạy kiểm tra tương thích trong CI cùng contract test',
    'Sinh lại client Android sau mỗi lần deploy production, không cần review thay đổi'
  ],
  answer: 2,
  explain: `**Đáp án đúng: quản lý OpenAPI như hợp đồng có version, kiểm tra thay đổi trong CI và xác minh hành vi bằng contract test.** OpenAPI mô tả đường dẫn, method, schema, status code và bảo mật; nó giúp các team thống nhất trước khi tích hợp.

### Vì sao đúng
CI có thể so sánh spec mới với spec đã phát hành để phát hiện thay đổi có nguy cơ phá client, chẳng hạn xóa field bắt buộc. Contract test tiếp tục kiểm tra server thật có trả đúng schema và status đã hứa hay không. Client được sinh từ spec mới chỉ đáng tin khi spec và runtime đồng bộ.

### Vì sao các phương án còn lại sai
- **Swagger UI mở được**: trang có thể render spec hợp lệ nhưng spec vẫn sai hoặc đã cũ; UI không tự đối chiếu mọi response production.
- **Tắt kiểm tra**: giúp thay đổi lọt qua nhanh hơn chứ không giảm rủi ro; lỗi được chuyển sang người dùng.
- **Sinh client sau deploy**: client mới có thể phản ánh thay đổi, nhưng client đã phát hành vẫn có thể hỏng; kiểm tra quá muộn để bảo vệ họ.

> Senior tip: gắn spec với artifact build và phát hành cùng phiên bản service. Kiểm tra schema bổ sung rất hữu ích, nhưng vẫn cần test các quy tắc nghiệp vụ mà OpenAPI không thể biểu diễn đầy đủ.`
},
{
  id: 'qz-api-031',
  topic: 'api', level: 'senior',
  q: 'Hai nhân viên cùng mở hồ sơ phiên bản 7. Người thứ nhất lưu thành phiên bản 8; vài giây sau người thứ hai ghi dữ liệu cũ lên và vô tình xóa thay đổi mới. API nên dùng cơ chế HTTP nào để phát hiện lần ghi cũ?',
  options: [
    'Trả 429 Too Many Requests cho lần ghi thứ hai',
    'Dùng ETag phiên bản hiện tại và yêu cầu client gửi If-Match khi cập nhật; trả 412 nếu giá trị không còn khớp',
    'Luôn trả 200 rồi ghi đè, vì server không thể biết dữ liệu nào mới hơn',
    'Dùng Retry-After để client thử lại cùng payload cũ'
  ],
  answer: 1,
  explain: `**Đáp án đúng: ETag kết hợp If-Match; nếu điều kiện không còn đúng thì trả 412 Precondition Failed.** Đây là optimistic concurrency, tức phát hiện xung đột khi ghi mà không khóa hồ sơ trong suốt thời gian người dùng chỉnh sửa.

### Vì sao đúng
GET trả {{ETag: "v7"}}. Khi lưu, client gửi {{If-Match: "v7"}}. Server chỉ cập nhật nếu phiên bản hiện tại vẫn là v7; nếu đã thành v8, điều kiện sai nên trả 412 và client tải lại để hợp nhất thay đổi. Phần so sánh và ghi cần nguyên tử ở DB, thường bằng câu lệnh cập nhật có điều kiện trên version.

### Vì sao các phương án còn lại sai
- **429**: dùng cho vượt giới hạn request, không phải xung đột phiên bản.
- **Ghi đè và trả 200**: đây chính là hành vi gây mất cập nhật; mã thành công che giấu xung đột.
- **Retry-After**: chỉ gợi ý thời gian chờ trước khi retry, không làm payload cũ trở nên mới hoặc giải quyết xung đột dữ liệu.

> Senior tip: 412 phù hợp khi một HTTP precondition như If-Match thất bại; 409 thường dùng cho xung đột trạng thái nghiệp vụ không biểu diễn bằng precondition. Đừng tự động retry lần ghi bị xung đột mà chưa hợp nhất dữ liệu.`
},
{
  id: 'qz-api-032',
  topic: 'api', level: 'senior',
  q: 'Một client gửi {{Accept: application/xml}} tới endpoint chỉ tạo được response JSON. Body request là JSON hợp lệ và Content-Type cũng đúng. Mã trạng thái nào diễn tả đúng việc server không thể cung cấp định dạng client yêu cầu?',
  options: [
    '406 Not Acceptable',
    '415 Unsupported Media Type',
    '413 Content Too Large',
    '401 Unauthorized'
  ],
  answer: 0,
  explain: `**Đáp án đúng: 406 Not Acceptable.** Header Accept nói client muốn nhận định dạng nào; server không có representation phù hợp để trả theo yêu cầu này.

### Vì sao đúng
Trong tình huống này request body là JSON hợp lệ và {{Content-Type}} mô tả đúng body. Không khớp nằm ở định dạng response được chỉ định bằng {{Accept: application/xml}}. API JSON-only có thể trả 406 và giải thích các media type được hỗ trợ, hoặc bỏ qua Accept chỉ khi contract của API quy định như vậy.

### Vì sao các phương án còn lại sai
- **415**: liên quan định dạng nội dung client gửi lên, tức Content-Type, không phải định dạng client muốn nhận.
- **413**: dùng khi nội dung request vượt giới hạn kích thước; đề bài không có payload quá lớn.
- **401**: chỉ ra client chưa xác thực hợp lệ; không liên quan khả năng thương lượng định dạng.

> Senior tip: viết test riêng cho Accept và Content-Type. Các gateway đôi khi gom lỗi content negotiation thành 400, khiến client sửa nhầm body trong khi vấn đề thật là định dạng response.`
},
{
  id: 'qz-api-033',
  topic: 'api', level: 'senior',
  q: 'Web app gọi API từ origin khác. Sau khi thêm header Authorization, trình duyệt gửi OPTIONS trước request thật rồi báo lỗi CORS vì header này không được cho phép. Cách xử lý nào đúng?',
  options: [
    'Cho phép mọi origin, mọi header và credentials=true để tránh lỗi trên tất cả môi trường',
    'Tắt kiểm tra xác thực cho API vì request OPTIONS không có token',
    'Cấu hình CORS cho origin tin cậy, method và header cần thiết; xử lý preflight OPTIONS mà không coi đó là request nghiệp vụ',
    'Bắt frontend gửi token trong query string thay cho Authorization'
  ],
  answer: 2,
  explain: `**Đáp án đúng: cấu hình CORS có giới hạn và cho phép preflight OPTIONS.** CORS là cơ chế của trình duyệt kiểm soát trang web origin nào được đọc response; nó không thay thế xác thực hay phân quyền API.

### Vì sao đúng
Với một số request cross-origin, browser gửi preflight OPTIONS trước, nêu method và header dự định dùng. Server cần trả các Access-Control-Allow-* phù hợp, trong đó cho phép Authorization nếu cần. Trong Spring Boot, cấu hình CORS tại lớp MVC/Security theo origin, method và header cụ thể; OPTIONS không được xử lý như lệnh tạo hay sửa dữ liệu.

### Vì sao các phương án còn lại sai
- **Mở mọi thứ kèm credentials**: wildcard origin không hợp lệ khi cho phép credentials theo chuẩn browser, và mở rộng như vậy làm tăng bề mặt truy cập.
- **Tắt xác thực API**: preflight không mang token như request thật trong nhiều tình huống, nhưng điều đó không phải lý do bỏ bảo vệ endpoint nghiệp vụ.
- **Đưa token vào URL**: URL thường bị ghi vào log, lịch sử và hệ thống phân tích; đổi vị trí token không giải quyết cấu hình CORS đúng cách.

> Senior tip: CORS chủ yếu bảo vệ trình duyệt, không ngăn curl hay server khác gọi API. Luôn giữ authentication và authorization trên request thật, kể cả khi CORS đã cấu hình đúng.`
},
{
  id: 'qz-api-034',
  topic: 'api', level: 'senior',
  q: 'API {{GET /invoices/123}} nhận thêm {{ownerId}} từ query string. Người dùng đổi ownerId sang tài khoản khác và đọc được hóa đơn của người đó. Cách sửa cốt lõi nào ngăn lỗi này?',
  options: [
    'Chỉ dựa vào ownerId do client gửi vì client đã đăng nhập',
    'Ẩn invoice ID bằng UUID dài hơn để người dùng không đoán được',
    'Kiểm tra quyền ở giao diện rồi vẫn trả dữ liệu đầy đủ từ API',
    'Lấy danh tính từ principal đã xác thực và kiểm tra quyền sở hữu hoặc quyền truy cập trên từng hóa đơn ở server'
  ],
  answer: 3,
  explain: `**Đáp án đúng: quyết định quyền truy cập ở server dựa trên principal đã xác thực và tài nguyên cụ thể.** Đây là kiểm soát truy cập ở cấp đối tượng: không chỉ hỏi người gọi là ai mà còn hỏi họ có quyền với hóa đơn này không.

### Vì sao đúng
Token sau khi xác thực cung cấp principal đáng tin cậy. Server truy vấn hóa đơn theo cả ID lẫn phạm vi quyền, ví dụ {{findByIdAndOwnerId(invoiceId, principalId)}}, hoặc kiểm tra quan hệ quyền trước khi trả dữ liệu. Quy tắc này phải áp dụng cho từng thao tác đọc, sửa và xóa, không chỉ ở màn hình frontend.

### Vì sao các phương án còn lại sai
- **Tin ownerId từ query**: người dùng kiểm soát query string nên có thể thay nó; đã đăng nhập không chứng minh họ sở hữu mọi tài khoản.
- **UUID khó đoán**: giảm khả năng đoán ID nhưng không phải kiểm soát quyền. ID bị lộ qua log, link hoặc email vẫn có thể bị dùng.
- **Chỉ kiểm tra giao diện**: người dùng có thể gọi API trực tiếp và bỏ qua UI; server vẫn đang tiết lộ dữ liệu.

> Senior tip: thống nhất phản hồi 403 hoặc 404 theo chính sách che giấu sự tồn tại của tài nguyên, nhưng luôn giữ kiểm tra quyền ở backend. Viết test với hai principal và cùng một invoice ID để bắt lỗi truy cập chéo.`
},
{
  id: 'qz-api-035',
  topic: 'api', level: 'lead',
  multi: true,
  q: 'API có nhiều client cũ đang chạy. Nếu chỉ xét các thay đổi thông thường ít có nguy cơ phá client hơn, thay đổi nào phù hợp? (Chọn 2)',
  options: [
    'Thêm một field response không bắt buộc, không làm đổi ý nghĩa các field hiện có',
    'Đổi tên field {{customerName}} thành {{name}} và ngừng trả field cũ',
    'Thêm một endpoint mới mà client cũ không cần gọi',
    'Đổi kiểu {{amount}} từ số nguyên sang chuỗi có đơn vị tiền tệ'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: thêm field response tùy chọn và thêm endpoint mới độc lập.** Hai thay đổi này thường giữ nguyên hợp đồng mà client cũ đang dùng, miễn là client xử lý JSON theo cách tương thích.

### Vì sao đúng
- **Field response tùy chọn**: client cũ thường tiếp tục đọc các field quen thuộc và bỏ qua field lạ. Field mới không được biến thành bắt buộc trong request hoặc làm thay đổi ý nghĩa dữ liệu cũ.
- **Endpoint mới**: client cũ không gọi đường dẫn mới nên hành vi hiện tại không đổi; client mới có thể dùng chức năng bổ sung.

### Vì sao các phương án còn lại sai
- **Đổi tên và xóa field**: client cũ còn đọc {{customerName}} sẽ nhận thiếu dữ liệu hoặc lỗi nếu field là bắt buộc. Nên thêm field mới, chạy song song một thời gian rồi mới deprecate field cũ.
- **Đổi kiểu amount**: JSON number và string là hai kiểu khác nhau. Client sinh từ schema hoặc parser nghiêm ngặt có thể không deserialize được; thêm đơn vị vào chuỗi còn trộn dữ liệu với cách trình bày.

> Senior tip: additive không đồng nghĩa luôn an toàn: một số client từ chối field không biết hoặc có switch exhaustive trên enum. Kiểm tra tập client thật và contract test trước thay đổi có ảnh hưởng rộng.`
},
{
  id: 'qz-api-036',
  topic: 'api', level: 'lead',
  multi: true,
  q: 'Team muốn OpenAPI thực sự giúp frontend tích hợp endpoint thanh toán mới, thay vì chỉ tạo tài liệu nhìn đẹp. Hai việc nào nên làm? (Chọn 2)',
  options: [
    'Khai báo schema request/response, field required, status code lỗi và cơ chế bảo mật đúng với hành vi thật',
    'Ghi mật khẩu production vào ví dụ để frontend có thể thử gọi API ngay',
    'Coi việc sinh OpenAPI thành công là bằng chứng runtime đã validate mọi request',
    'Dùng spec trong CI để sinh tài liệu/client hoặc kiểm tra hợp đồng và đối chiếu với response thực tế'
  ],
  answer: [0, 3],
  explain: `**Đáp án đúng: mô tả hợp đồng chính xác và dùng spec trong quy trình tích hợp/kiểm tra.** OpenAPI hữu ích khi các trường, kiểu dữ liệu, status code và yêu cầu xác thực phản ánh đúng những gì service thật làm.

### Vì sao đúng
- **Khai báo schema và lỗi**: frontend biết field nào bắt buộc, response nào có thể nhận và cách xác thực. Mô tả security scheme giúp công cụ hiển thị đúng cách gửi credential mà không cần lộ bí mật.
- **Dùng spec trong CI**: có thể sinh tài liệu/client, kiểm tra diff tương thích và chạy contract test giữa client với server. Cần xác minh runtime vì spec chỉ là mô tả nếu không được nối với kiểm thử.

### Vì sao các phương án còn lại sai
- **Đưa mật khẩu production vào ví dụ**: bí mật có thể bị lộ qua repository, tài liệu, log hoặc client. Ví dụ nên dùng dữ liệu giả và hướng dẫn lấy token an toàn.
- **Sinh spec thành công đồng nghĩa runtime đúng**: công cụ có thể sinh tài liệu từ mô tả sai; việc compile spec không chứng minh controller trả đúng status hay schema.

> Senior tip: ví dụ request/response nên đủ thực tế để frontend dùng, nhưng không chứa thông tin cá nhân hay credential. Hãy xem spec như API công khai có version, không phải file phụ để sinh Swagger UI.`
},
{
  id: 'qz-api-037',
  topic: 'api', level: 'senior',
  multi: true,
  q: 'Công ty chuẩn bị ngừng API v1 nhưng chưa biết còn bao nhiêu client đang dùng. Những bước nào giúp chuyển client sang v2 an toàn hơn? (Chọn 2)',
  options: [
    'Tắt v1 ngay khi v2 deploy để buộc mọi client cập nhật cùng lúc',
    'Vận hành v1 và v2 song song trong giai đoạn chuyển đổi, đồng thời đo traffic theo client/endpoint',
    'Giữ nguyên v1 mãi mãi nhưng không thông báo lịch hỗ trợ hoặc chi phí vận hành',
    'Thông báo kế hoạch ngừng hỗ trợ và thời điểm dự kiến bằng tài liệu cùng header deprecation/sunset phù hợp'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: duy trì hai phiên bản trong giai đoạn chuyển đổi, đo mức sử dụng và thông báo kế hoạch ngừng v1 rõ ràng.** Việc chuyển đổi là quá trình phối hợp với chủ sở hữu client, không chỉ là đổi route trên server.

### Vì sao đúng
- **Chạy song song và đo traffic**: server có thể tiếp tục phục vụ client cũ trong khi dashboard/log cho biết ai còn gọi v1. Dữ liệu thực tế giúp liên hệ đúng team và đánh giá mức sẵn sàng.
- **Thông báo deprecation/sunset**: tài liệu và header như {{Deprecation}} hoặc {{Sunset}} có thể chỉ ra trạng thái và thời điểm dự kiến. Client cần đủ thời gian nâng cấp và kiểm thử.

### Vì sao các phương án còn lại sai
- **Tắt ngay**: client cũ có thể lỗi production trước khi chủ sở hữu biết hoặc có thời gian triển khai v2.
- **Giữ mãi không kế hoạch**: tránh sự cố trước mắt nhưng làm tăng chi phí bảo trì và khiến cam kết hỗ trợ không rõ ràng; nó không phải chiến lược chuyển đổi.

> Senior tip: ngừng phiên bản chỉ khi metrics cho thấy traffic đã về 0 hoặc có ngoại lệ được phê duyệt. Header thông báo không tự di chuyển client; cần liên hệ trực tiếp với đối tác quan trọng và có ngày rollback.`
},
{
  id: 'qz-api-038',
  topic: 'api', level: 'lead',
  multi: true,
  q: 'API chạy trên 8 pod sau load balancer, giới hạn mỗi API key là 100 request/phút. Khi bộ đếm đặt trong bộ nhớ từng pod, một client có thể vượt quota. Hai thay đổi nào khắc phục đúng vấn đề thiết kế? (Chọn 2)',
  options: [
    'Dùng bộ đếm cục bộ trên mỗi pod nhưng đặt quota 100 cho từng pod',
    'Dùng kho dùng chung như Redis với thao tác tăng/kiểm tra quota nguyên tử giữa các pod',
    'Dùng khóa rate limit có phạm vi đúng, chẳng hạn API key và cửa sổ thời gian, thay vì một bộ đếm chung cho mọi client',
    'Bật sticky session để client luôn về một pod và không cần giới hạn trong kho dùng chung'
  ],
  answer: [1, 2],
  explain: `**Đáp án đúng: chia sẻ bộ đếm có cập nhật nguyên tử và định danh quota theo client/cửa sổ phù hợp.** Bộ nhớ của một pod không được chia sẻ với các pod khác, nên mỗi instance tự cho phép quota riêng.

### Vì sao đúng
- **Kho dùng chung và nguyên tử**: Redis hoặc một kho tương đương cho mọi pod cùng nhìn thấy trạng thái. Tăng bộ đếm và quyết định cho phép phải là một thao tác nguyên tử, thường dùng script/primitive phù hợp, để hai request đồng thời không cùng vượt giới hạn.
- **Key theo API key và cửa sổ**: mỗi client có quota riêng. Cửa sổ có thể là fixed, sliding hoặc token bucket; chọn theo yêu cầu burst và độ chính xác, đồng thời đặt TTL để dọn dữ liệu cũ.

### Vì sao các phương án còn lại sai
- **Quota cục bộ 100 mỗi pod**: request phân tán qua 8 pod có thể đạt gần 800 mỗi phút, không phải 100.
- **Sticky session**: load balancer có thể đổi pod khi deploy hoặc lỗi; nếu client đổi đường đi, bộ đếm khác lại cho thêm quota. Nó cũng làm giảm khả năng cân bằng tải.

> Senior tip: xác định trước hành vi khi Redis lỗi: fail-open bảo vệ tính sẵn sàng nhưng có thể vượt quota, fail-closed bảo vệ quota nhưng chặn request hợp lệ. Ghi rõ lựa chọn theo mức độ nhạy cảm của API.`
},
{
  id: 'qz-api-039',
  topic: 'api', level: 'lead',
  multi: true,
  q: 'Client gọi {{POST /payments}} với Idempotency-Key khi mạng timeout rồi gửi lại request. Có thể hai request đến đồng thời. Những biện pháp nào cần có để tránh thu tiền hai lần một cách đáng tin cậy? (Chọn 2)',
  options: [
    'Chỉ lưu key sau khi charge hoàn tất; nếu hai request chạy cùng lúc thì cả hai vẫn có thể charge trước khi lưu',
    'Ràng buộc duy nhất key trong phạm vi phù hợp và claim key nguyên tử trước khi thực hiện nghiệp vụ',
    'Nếu key trùng thì luôn trả 200, kể cả request mới gửi payload khác với request ban đầu',
    'Gắn key với fingerprint của request; cùng key nhưng nội dung khác bị từ chối, còn request lặp cùng nội dung nhận lại kết quả đã lưu'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: claim key nguyên tử và gắn key với nội dung request để phát hiện dùng lại sai.** Chỉ kiểm tra key bằng thao tác đọc rồi mới ghi là không đủ nếu hai request chạy đồng thời.

### Vì sao đúng
- **Ràng buộc duy nhất và claim nguyên tử**: unique constraint trong DB hoặc thao tác atomic ở kho key chọn ra đúng một request thắng. Request còn lại chờ kết quả hoặc nhận trạng thái đang xử lý thay vì thực hiện charge lần nữa.
- **Fingerprint và lưu kết quả**: server so sánh nội dung quan trọng như account, amount, currency. Cùng key/cùng request có thể nhận lại response đã lưu; cùng key nhưng payload khác phải bị từ chối, thường bằng 409.

### Vì sao các phương án còn lại sai
- **Chỉ ghi key sau charge**: hai request đồng thời đều có thể thấy chưa có key và cùng gọi payment provider trước lúc một request lưu key.
- **Trả 200 cho payload khác**: client có thể tưởng khoản tiền mới đã được xử lý, trong khi server trả kết quả của request cũ; điều này che giấu lỗi nghiêm trọng.

> Senior tip: thiết kế trạng thái key như IN_PROGRESS, SUCCEEDED và FAILED, có thời hạn lưu phù hợp. Nếu payment provider cũng hỗ trợ idempotency, truyền cùng một định danh xuyên suốt để giảm rủi ro khi service timeout giữa các bước.`
},
{
  id: 'qz-api-040',
  topic: 'api', level: 'senior',
  q: 'Một client gọi {{GET /products?category=rare}}. Không có sản phẩm nào thuộc danh mục đó, nhưng bộ lọc hợp lệ và endpoint danh sách hoạt động bình thường. Response nào hợp lý nhất?',
  options: [
    '404 Not Found vì kết quả truy vấn có zero phần tử',
    '200 OK với danh sách rỗng và metadata phân trang nhất quán',
    '204 No Content trong mọi trường hợp danh sách không có phần tử',
    '500 Internal Server Error vì server không tìm thấy dữ liệu'
  ],
  answer: 1,
  explain: `**Đáp án đúng: 200 OK với collection rỗng.** Tài nguyên collection đã tồn tại và truy vấn hợp lệ; kết quả không có phần tử không có nghĩa endpoint hoặc collection bị mất.

### Vì sao đúng
Response có thể là {{200}} với {{items: []}}, {{page: 0}} và metadata nhất quán theo hợp đồng. Client vẫn nhận được cấu trúc mong đợi và có thể hiển thị trạng thái không có sản phẩm. Nếu API không trả metadata, body là mảng rỗng cũng phù hợp.

### Vì sao các phương án còn lại sai
- **404 vì zero kết quả**: 404 phù hợp hơn khi client yêu cầu một tài nguyên riêng không tồn tại, ví dụ {{GET /products/42}}. Nó không cần biểu thị collection filter rỗng.
- **204 cho mọi danh sách rỗng**: 204 không có body, nên client không thể nhận mảng rỗng hay metadata. Dùng nó chỉ khi contract chủ động chọn response không body.
- **500**: 500 là lỗi xử lý ngoài dự kiến phía server; không có kết quả phù hợp là trạng thái hợp lệ của truy vấn.

> Senior tip: thống nhất response cho danh sách rỗng và tài nguyên đơn không tồn tại. Sự nhất quán giúp frontend tránh phải đoán liệu 404 là dữ liệu rỗng hay lỗi route.`
},
{
  id: 'qz-jpa-030',
  topic: 'jpa', level: 'mid',
  q: `Endpoint danh sách trả về 200 order. Log cho thấy 1 câu lấy order rồi 200 câu SELECT vào bảng order_item. Code repository và entity như sau (mặc định của JPA):
~~~java
@Entity
class Order {
    @Id Long id;
    @OneToMany(mappedBy = "order")
    List<OrderItem> items;   // không khai báo fetch
}
~~~`,
  options: [
    'N+1 do @OneToMany mặc định EAGER, Hibernate nạp toàn bộ items ngay trong câu SELECT đầu tiên cho order',
    'Thiếu index trên cột order_id của bảng order_item là nguyên nhân; chỉ cần thêm index là N+1 biến mất hoàn toàn',
    'Tắt spring.jpa.open-in-view (OSIV) sẽ làm giảm số câu SELECT ngay lập tức mà không cần sửa code',
    'N+1 select: @OneToMany mặc định LAZY, mỗi order chạy thêm một SELECT nạp items; sửa bằng JOIN FETCH, @EntityGraph hoặc @BatchSize'
  ],
  answer: 3,
  explain: `**Đáp án đúng: N+1 select do @OneToMany mặc định LAZY, sửa bằng JOIN FETCH, @EntityGraph hoặc @BatchSize.**

### Vì sao đúng
- "1 + N" nghĩa là: 1 câu lấy danh sách order, rồi **N** câu nữa, mỗi câu nạp items của một order.
- Theo đặc tả JPA, phía "to-many" ({{@OneToMany}}, {{@ManyToMany}}, {{@ElementCollection}}) mặc định **LAZY**. LAZY nghĩa là lúc load order, Hibernate chỉ chạy câu SELECT cho bảng order; danh sách items là một "hàng chờ", chưa có dữ liệu.
- Khi code gọi {{o.getItems()}} cho từng order, Hibernate mới chạy một câu SELECT cho **từng** order: 1 + 200 = 201 câu. Đó là N+1: chậm vì mỗi câu là một lần đi lại qua mạng (round-trip), nhân với số dòng.
- Ba cách sửa: {{join fetch o.items}} (một câu SQL), {{@EntityGraph}} (khai báo đồ thị tải kèm), hoặc {{@BatchSize}} (gom nhiều id vào một câu SELECT ... WHERE order_id IN (...)).

### Vì sao các phương án còn lại sai
- **EAGER mặc định**: nếu EAGER thì đã load items ngay trong câu đầu, không có N+1 kiểu này (nhưng EAGER trên JPQL cũng gây N+1 khi Hibernate phải load bù từng order — xem câu qz-jpa-009).
- **Thiếu index**: index làm **một** câu SELECT nhanh hơn, không làm giảm **số** câu. Vẫn 201 lần đi lại mạng.
- **Tắt OSIV**: tắt OSIV làm session đóng sớm; khi template gọi getItems() sẽ ném LazyInitializationException, tức là vẫn N+1 nếu bạn load lười từng order trong service. OSIV không phải nguyên nhân gốc.

### Cách đo
~~~text
spring.jpa.properties.hibernate.generate_statistics=true
logging.level.org.hibernate.SQL=DEBUG   # chỉ bật ở dev/staging
~~~

> Senior tip: N+1 hầu như luôn là nguyên nhân số 1 của "API chậm mà DB không tải". Hãy assert số câu query trong integration test, đừng chờ đọc log production.`
},
{
  id: 'qz-jpa-031',
  topic: 'jpa', level: 'lead',
  q: `Service sau đọc hoá đơn để đưa ra màn hình (không gọi setData):
~~~java
@Transactional
public InvoiceView view(Long id) {
    Invoice inv = invoiceRepo.findById(id).orElseThrow();
    return new InvoiceView(inv.getNumber(), inv.getCustomer().getName());
}
~~~`,
  options: [
    '@Transactional(readOnly = true) là bắt buộc: thiếu nó Hibernate sẽ ghi đè bản ghi dù ta không sửa gì',
    'Method không có câu UPDATE nào, vì chỉ có SELECT và không có thay đổi state nào so với snapshot lúc load',
    'Một câu UPDATE luôn chạy ở commit, vì mọi entity managed đều được ghi lại toàn bộ cột khi commit',
    'Ném TransactionRequiredException vì không gọi save'
  ],
  answer: 1,
  explain: `**Đáp án đúng: không có câu UPDATE nào, vì persistence context chỉ thấy các entity không đổi so với snapshot.**

### Vì sao đúng
- {{findById}} chạy một câu SELECT và đưa Invoice vào **persistence context** (sổ tay của Hibernate trong session này), kèm một **snapshot** (bản chụp trạng thái lúc load).
- {{getNumber()}}, {{getCustomer().getName()}} chỉ **đọc**: không setter nào được gọi, nên không có field nào khác snapshot. Lúc commit, Hibernate flush: dirty checking so từng entity với snapshot, không thấy khác → **không sinh UPDATE**.
- {{@Transactional}} (không readOnly) chỉ đảm bảo có transaction và session mở suốt method; nó không tự tạo câu ghi.

### Vì sao các phương án còn lại sai
- **Thiếu readOnly là bị ghi đè**: readOnly là **lưới an toàn**, không phải điều kiện để "không ghi". Với readOnly = true, Spring đặt FlushMode **MANUAL**: chỉ {{em.flush()}} gọi tay mới đẩy thay đổi xuống DB. Không có gì dirty thì MANUAL hay AUTO đều không sinh UPDATE.
- **Mọi entity managed đều UPDATE toàn bộ cột khi commit**: sai hai lần — chỉ entity **dirty** mới được UPDATE, và Hibernate 6 chỉ đưa **cột đã đổi** vào câu UPDATE, không phải cả 40 cột.
- **TransactionRequiredException**: lỗi này xuất hiện khi chạy câu JPQL bulk {{@Modifying}} hoặc repository write method ngoài transaction, không phải khi đọc.

> Senior tip: readOnly không làm query nhanh hơn; nó chỉ bỏ dirty checking/snapshot và đánh dấu connection read-only (có thể route sang replica). Muốn giảm số câu SELECT thì dùng DTO projection (xem qz-jpa-018), không phải readOnly.`
},
{
  id: 'qz-jpa-032',
  topic: 'jpa', level: 'senior',
  multi: true,
  q: 'Trong một transaction, persistence context đã có entity Invoice (managed). Bạn chạy bulk update xoá hàng loạt dòng invoice_item của hoá đơn đó rồi gọi itemRepo.findAllByInvoiceId(id). Những phát biểu nào đúng? (Chọn 2)',
  options: [
    'Câu bulk update đi thẳng xuống DB, bỏ qua persistence context; entity đã load trước đó vẫn giữ giá trị cũ trong bộ nhớ',
    'Nếu entity đó bị dirty và commit sau bulk update, dirty checking có thể ghi đè lại giá trị cũ lên dữ liệu vừa bulk update',
    'Nếu câu bulk update nằm trước lệnh find trong cùng transaction, find sẽ thấy dữ liệu mới vì bulk update ghi ngay xuống DB',
    '@Modifying luôn tự clear persistence context trước khi chạy câu bulk',
    'Bulk update không được phép chạy trong transaction'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: bulk update bỏ qua persistence context (entity cũ giữ giá trị cũ) và dirty checking sau đó có thể ghi đè.**

### Vì sao đúng
- Câu bulk ({{@Modifying @Query("update ...")}} hoặc {{delete ...}}) được Hibernate gửi **thẳng** xuống DB, không cập nhật các object đang nằm trong persistence context. Bạn update 500 dòng trong DB, nhưng 500 entity đã load trong session vẫn giữ snapshot cũ.
- Nguy hiểm nhất là **ghi đè ngược**: nếu một entity trong session đang dirty (khác snapshot), lúc flush Hibernate sinh UPDATE với giá trị trong bộ nhớ và **đè** lên giá trị DB vừa bị bulk update. Kết quả: thay đổi âm thầm biến mất.
- Cách phòng ngừa: {{@Modifying(clearAutomatically = true, flushAutomatically = true)}} — flush các thay đổi đang chờ **trước** khi chạy bulk, clear session **sau** đó để lần đọc sau lấy dữ liệu mới từ DB.

### Vì sao các phương án còn lại sai
- **Bulk nằm trước find thì find thấy dữ liệu mới**: trong **cùng** transaction, câu bulk đã chạy và đã ghi xuống DB, nên find sau đó đọc đúng dữ liệu mới; nhưng nếu entity đã có trong persistence context, Hibernate trả về **bản trong bộ nhớ** (first-level cache) chứ không query DB. Vì vậy phát biểu này không đúng trong trường hợp entity đã được load.
- **@Modifying luôn tự clear**: mặc định **không**; {{clearAutomatically = true}} mới bật. Tương tự {{flushAutomatically}}.
- **Không được chạy trong transaction**: ngược lại, {{@Modifying}} thiếu {{@Transactional}} sẽ ném TransactionRequiredException.

> Senior tip: quy tắc thực dụng — bulk update chỉ dùng cho hàng nghìn dòng trở lên, và luôn bật clearAutomatically. Với vài chục dòng, load entity rồi sửa bằng setter an toàn và dễ đọc hơn nhiều.`
},
{
  id: 'qz-jpa-033',
  topic: 'jpa', level: 'senior',
  q: `Trong một transaction, code thay đổi trạng thái của một entity managed rồi commit:
~~~java
Order o = orderRepo.findById(7L).orElseThrow();   // SELECT
o.setStatus(OrderStatus.PAID);                    // KHÔNG gọi save
// transaction commit
~~~
Điều gì xảy ra khi commit?`,
  options: [
    'Không có gì xảy ra: thiếu orderRepo.save(o) nên thay đổi không được lưu xuống cơ sở dữ liệu',
    'Một câu UPDATE chạy lúc commit (dirty checking), vì flush mode mặc định là AUTO và UPDATE chỉ gồm các cột thực sự đổi',
    'Một câu UPDATE chạy ngay tại dòng setStatus, không chờ tới lúc commit',
    'Ném TransactionRequiredException vì không gọi save để xác nhận thay đổi'
  ],
  answer: 1,
  explain: `**Đáp án đúng: một câu UPDATE lúc commit, do dirty checking; flush mode mặc định AUTO và chỉ cột đổi mới nằm trong câu UPDATE.**

### Vì sao đúng
- **Persistence context** (còn gọi là first-level cache) là "sổ tay" của Hibernate trong một session: nó giữ các entity đã load kèm một **snapshot** (bản chụp trạng thái lúc load).
- {{findById}} chạy SELECT, đưa entity vào sổ tay và đánh dấu **managed** (Hibernate theo dõi).
- {{setStatus}} chỉ sửa field trong bộ nhớ, chưa có SQL nào.
- Lúc commit, Hibernate **flush**: so sánh từng entity managed với snapshot, thấy khác → sinh UPDATE. Flush mode mặc định của Hibernate là **AUTO**: flush trước khi commit và trước những query cần dữ liệu mới. Nếu method là {{@Transactional(readOnly = true)}}, Spring đặt MANUAL nên sẽ không có UPDATE.
- Hibernate 6 chỉ đưa **cột đã đổi** vào câu UPDATE (dynamic update mặc định theo cột thay đổi), không phải toàn bộ 40 cột.

### Vì sao các phương án còn lại sai
- **Thiếu save thì không lưu**: với entity **managed**, dirty checking đủ; {{save()}} chỉ cần cho entity mới hoặc detached.
- **UPDATE ngay tại setStatus**: setter chỉ đổi bộ nhớ; không có SQL cho tới khi flush.
- **TransactionRequiredException**: lỗi đó xảy ra khi thực thi câu JPQL bulk hoặc gọi repository write method ngoài transaction, không phải khi sửa field của entity managed.

> Senior tip: vì dirty checking chạy trên toàn bộ entity managed, một method {{readOnly = false}} vô tình sửa field sẽ âm thầm ghi DB. Dùng readOnly cho method đọc để biến "quên" thành an toàn.`
},
{
  id: 'qz-jpa-034',
  topic: 'jpa', level: 'senior',
  q: `Service (không có @Transactional) gọi repo.findById(id) trả về Order, rồi ở controller gọi order.getItems().count() để tính số sản phẩm. Exception nào xuất hiện?`,
  options: [
    'Ném TransactionRequiredException ngay tại findById vì thiếu annotation @Transactional trên service',
    'Ném EntityNotFoundException vì items chưa được load từ cơ sở dữ liệu',
    'Không có exception nào, vì mọi quan hệ đều được load kèm trong cùng một câu SELECT mặc định',
    'Ném LazyInitializationException khi controller truy cập items, vì transaction đã kết thúc và session đóng khi repo.findById trả về; sửa bằng cách load items trong service đang mở transaction'
  ],
  answer: 3,
  explain: `**Đáp án đúng: LazyInitializationException khi truy cập collection lazy ngoài session.**

### Vì sao đúng
- Không có {{@Transactional}}, mỗi lần gọi repository method Spring mở một transaction ngắn, mở session, chạy SELECT rồi **đóng session**. Entity trả về là **detached**: nó có dữ liệu nhưng không còn "người theo dõi" để nạp thêm.
- {{items}} là collection lazy (mặc định to-many LAZY). Lúc load Order, items chưa được nạp. Khi controller gọi {{getItems().count()}}, Hibernate cần chạy một câu SELECT nữa nhưng session đã đóng → ném LazyInitializationException.
- Cách sửa: load đủ trong service đang có transaction — {{@EntityGraph(attributePaths = "items")}} trên method, hoặc {{join fetch}}, hoặc trả về DTO/projection đã tính sẵn số lượng.

### Vì sao các phương án còn lại sai
- **TransactionRequiredException**: chỉ xuất hiện khi chạy câu lệnh ghi/bulk ngoài transaction.
- **EntityNotFoundException**: xảy ra khi truy cập một proxy (getReference) mà hàng không tồn tại, không phải khi session đóng.
- **Không exception vì đã load kèm**: chỉ đúng nếu quan hệ EAGER hoặc đã fetch; ở đây là LAZY mặc định.

> Senior tip: LazyInitializationException thường xuất hiện **sau khi** tắt OSIV (spring.jpa.open-in-view=false) — đó là dấu hiệu bạn đang đọc dữ liệu ở tầng sai. Hãy chuyển việc "đếm/hiển thị" vào service, đừng để controller chạm vào collection.`
},
{
  id: 'qz-jpa-035',
  topic: 'jpa', level: 'mid',
  q: `Entity Account có @Version. Hai request cùng sửa số dư:
~~~java
// T1 (đọc version = 7)            // T2 (đọc version = 7)
a.setBalance(90);                  b.setBalance(80);
aRepo.save(a);                     bRepo.save(b);
// T1 commit trước                // T2 commit sau
~~~
Kết quả của T2 là gì?`,
  options: [
    'T2 bị chặn (block) cho tới khi T1 commit xong rồi mới đọc được bản ghi mới nhất từ cơ sở dữ liệu',
    'T2 ném StaleObjectStateException ngay khi gọi save vì version trong bộ nhớ đã cũ so với database',
    'T2 nhận OptimisticLockException (thường được Spring bọc thành ObjectOptimisticLockingFailureException): câu UPDATE kèm WHERE version = 7 không khớp vì version đã là 8',
    'T2 commit thành công và ghi đè balance của T1, vì Hibernate không so sánh version khi save'
  ],
  answer: 2,
  explain: `**Đáp án đúng: T2 nhận OptimisticLockException khi flush, vì điều kiện version không khớp.**

### Vì sao đúng
- {{@Version}} thêm một cột version. Lúc load, entity giữ version = 7. Câu UPDATE của Hibernate có dạng {{update account set balance = ?, version = 8 where id = ? and version = 7}}.
- T1 commit trước: UPDATE khớp (DB version = 7) → 1 dòng bị thay đổi, DB version thành 8.
- T2 commit sau: DB version đã là 8, nhưng câu UPDATE vẫn mang điều kiện version = 7 → **0 dòng** bị ảnh hưởng → Hibernate ném OptimisticLockException (Spring bọc thành ObjectOptimisticLockingFailureException, thường map sang HTTP 409).
- Lỗi xảy ra ở **flush lúc commit**, không phải lúc gọi save: save chỉ đưa entity vào hàng chờ. Đó là lý do bạn cần bọc retry ở tầng service, **ngoài** transaction.

### Vì sao các phương án còn lại sai
- **Ghi đè bản T1**: đó là "last write wins" — chính thứ @Version sinh ra để chặn.
- **Bị chặn (block)**: đó là pessimistic lock (SELECT ... FOR UPDATE, xem câu qz-jpa-017), không phải optimistic.
- **Ném ngay tại save**: save không chạy UPDATE; chỉ flush mới thực thi. (Một số provider có thể ném sớm hơn, nhưng mặc định Hibernate là lúc flush.)

### Cách retry đúng
~~~java
@Retryable(retryFor = ObjectOptimisticLockingFailureException.class, maxAttempts = 3)
@Transactional(propagation = Propagation.REQUIRES_NEW)
public void updateBalance(Long id, BigDecimal amount) { ... }
~~~

> Senior tip: optimistic hợp với tranh chấp thấp (form sửa hồ sơ). Với tranh chấp cao như trừ tồn kho flash sale, retry liên tục sẽ thừa — dùng câu UPDATE có điều kiện hoặc pessimistic lock. Đừng retry bên trong cùng transaction: entity cũ vẫn nằm trong session.`
},
{
  id: 'qz-jpa-036',
  topic: 'jpa', level: 'lead',
  multi: true,
  q: 'Entity dùng @GeneratedValue(strategy = GenerationType.IDENTITY). Bạn import 200.000 dòng bằng saveAll, đã bật hibernate.jdbc.batch_size=50 nhưng log vẫn cho thấy 200.000 câu INSERT riêng lẻ. Những phát biểu nào đúng? (Chọn 2)',
  options: [
    'Batch size bị bỏ qua vì mỗi INSERT phải chạy một câu SELECT lấy id trước',
    'Batch chỉ có tác dụng với UPDATE và DELETE, không áp dụng cho INSERT',
    'Chỉ cần tăng batch_size lên 5.000 là IDENTITY batch được',
    'IDENTITY bắt buộc Hibernate lấy generated key ngay sau mỗi INSERT nên phải insert ngay tại persist; muốn batch được thì đổi sang SEQUENCE (hoặc TABLE generator)',
    'Với SEQUENCE + allocationSize = 50 (pooled optimizer), Hibernate lấy một khối 50 id bằng một lần gọi sequence rồi mới gom INSERT'
  ],
  answer: [3, 4],
  explain: `**Đáp án đúng: IDENTITY buộc insert ngay để lấy key (mất batch); SEQUENCE + pooled optimizer cấp id theo khối nên batch được.**

### Vì sao đúng
- Với IDENTITY, DB sinh id khi INSERT chạy (auto_increment / identity column). Hibernate cần id để đưa entity vào persistence context (id là khoá của first-level cache), nên nó **phải** thực thi INSERT ngay tại {{persist()}} rồi đọc generated key. Không thể hoãn để gom batch → mỗi dòng một round-trip.
- Với SEQUENCE, Hibernate gọi sequence một lần lấy **một khối** id (allocationSize = 50, pooled optimizer) và cấp dần trong bộ nhớ. Vì đã biết id trước, entity có thể nằm chờ trong session và INSERT được gom thành batch lúc flush.
- Kèm theo: {{hibernate.order_inserts=true}} để các INSERT cùng bảng nằm cạnh nhau, và {{flush()}} + {{clear()}} mỗi lô để session không phình.

### Vì sao các phương án còn lại sai
- **Mỗi INSERT có một SELECT lấy id**: đó là hành vi của generator cũ (SELECT max(id)), không phải IDENTITY và không phải SEQUENCE.
- **Batch chỉ cho UPDATE/DELETE**: {{hibernate.jdbc.batch_size}} áp dụng cho INSERT, UPDATE và DELETE.
- **Tăng batch_size là batch được**: con số không giải quyết được nguyên nhân gốc; Hibernate vẫn phải insert ngay từng dòng vì IDENTITY.

> Senior tip: trên PostgreSQL dùng SEQUENCE + allocationSize (nhớ để INCREMENT BY khớp allocationSize); MySQL không có sequence thì dùng TABLE generator. Với hàng chục triệu dòng, cân nhắc bỏ JPA hẳn: JdbcTemplate.batchUpdate hoặc COPY nhanh hơn một bậc.`
},
{
  id: 'qz-jpa-037',
  topic: 'jpa', level: 'lead',
  q: `Danh sách 200 book, mỗi book có khoảng 5 author. Method sau chạy trên một danh sách như vậy:
~~~java
@Transactional(readOnly = true)
public Map<Long, Integer> countAuthors(List<Long> bookIds) {
    Map<Long, Integer> result = new HashMap<>();
    for (Long id : bookIds) {
        Book b = bookRepo.findById(id).orElseThrow();
        result.put(id, b.getAuthors().size());
    }
    return result;
}
~~~`,
  options: [
    '400 câu SELECT: mỗi book chạy 1 câu findById + 1 câu nạp authors (N+1 nhân đôi); sửa bằng JOIN FETCH, @EntityGraph hoặc @BatchSize',
    '201 câu SELECT, vì @ManyToMany mặc định EAGER nên Hibernate đã nạp sẵn authors trong câu SELECT book đầu tiên',
    '400 câu SELECT, nhưng nguyên nhân là readOnly = true: readOnly khiến Hibernate phải query lại từng quan hệ',
    '400 câu SELECT, nhưng vì getAuthors().size() luôn chạy một câu SELECT COUNT cho từng phần tử'
  ],
  answer: 0,
  explain: `**Đáp án đúng: N+1 select nhân đôi — to-many mặc định LAZY nên mỗi book chạy 1 câu findById + 1 câu nạp authors.**

### Vì sao đúng
- Vòng lặp gọi {{findById}} cho **từng** id: 200 câu SELECT cho bảng book.
- {{authors}} là quan hệ **to-many** nên mặc định **LAZY**: lúc load book, danh sách author chưa được nạp.
- {{b.getAuthors()}} buộc Hibernate khởi tạo collection: một câu SELECT vào bảng nối + bảng author cho **từng** book → 200 câu nữa.
- Tổng: 200 + 200 = 400 câu. Đây là biến thể N+1: N câu cho entity chính + N câu cho collection.
- Ba cách sửa: {{@Query("select b from Book b join fetch b.authors where b.id in :ids")}}, {{@EntityGraph(attributePaths = "authors")}} trên method, hoặc {{@BatchSize(size = 50)}} để gom 50 book vào một câu SELECT ... WHERE book_id IN (...).

### Vì sao các phương án còn lại sai
- **EAGER**: to-many mặc định là LAZY, không phải EAGER. Nếu là EAGER thì Hibernate vẫn phải nạp bù **từng** book khi chạy JPQL → vẫn N+1, chỉ khác cách load (xem qz-jpa-009).
- **readOnly**: chỉ đặt flush mode MANUAL; không liên quan tới việc nạp quan hệ.
- **size() chạy COUNT cho từng phần tử**: Hibernate nạp collection rồi trả về size trong bộ nhớ; không có COUNT cho từng phần tử.

> Senior tip: đếm số lượng thì đừng nạp cả collection — dùng projection hoặc câu {{select b.id, count(a) from Book b join b.authors a where b.id in :ids group by b.id}}. Nạp 200 book × 5 author chỉ để lấy con số là lãng phí heap và round-trip.`
},
{
  id: 'qz-jpa-038',
  topic: 'jpa', level: 'lead',
  q: `Entity Order có:
~~~java
@OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
private List<OrderItem> items = new ArrayList<>();

public void addItem(OrderItem item) {
    items.add(item);      // thiếu item.setOrder(this)
}
~~~
Trong một transaction, code tạo order mới, gọi addItem(item) rồi orderRepo.save(order) và commit. Cột order_item.order_id nhận giá trị nào?`,
  options: [
    'NULL (hoặc lỗi constraint nếu cột NOT NULL), vì phía sở hữu quan hệ là OrderItem.order và nó không được gán',
    'id của order, vì cascade ALL đã tự động cập nhật khoá ngoại giúp khi persist order',
    'Item không được lưu, vì cascade chỉ áp dụng khi gọi itemRepo.save(item) thay vì orderRepo.save(order)',
    'id của order, vì Hibernate tự động đồng bộ hai phía của quan hệ hai chiều khi flush'
  ],
  answer: 0,
  explain: `**Đáp án đúng: order_id = NULL (hoặc vi phạm NOT NULL), vì owning side là OrderItem.order không được gán.**

### Vì sao đúng
- Trong quan hệ hai chiều, chỉ **owning side** (phía **không** có {{mappedBy}}, ở đây là {{OrderItem.order}}) quyết định giá trị khoá ngoại. Phía {{mappedBy}} chỉ là "gương" để đọc.
- {{cascade = ALL}} khiến item được persist cùng order, nhưng khi ghi cột order_id, Hibernate đọc {{item.getOrder()}} — đang null → ghi NULL.
- orphanRemoval không liên quan: nó chỉ quyết định "gỡ khỏi collection thì con có bị xoá không".
- Cách đúng là helper đồng bộ hai phía: {{items.add(item); item.setOrder(this);}}.

### Vì sao các phương án còn lại sai
- **Tự động đồng bộ**: Hibernate không tự làm (trừ khi bật bytecode enhancement với association management, ít dùng).
- **Cascade cập nhật khoá ngoại**: cascade chỉ lan toả thao tác persist/remove, không ghi cột.
- **Item không được lưu**: cascade ALL từ order vẫn persist item; chỉ cột order_id sai.

### Cách đúng: helper đồng bộ hai phía
~~~java
public void addItem(OrderItem item) {
    items.add(item);
    item.setOrder(this);   // owning side phải được gán
}
~~~

> Senior tip: luôn để cột khoá ngoại NOT NULL ở DB (Flyway/Liquibase) để bug kiểu này nổ ngay trong test, thay vì âm thầm tạo dữ liệu mồ côi. Và đặt helper addItem/removeItem ở một chỗ duy nhất, đừng rải setOrder khắp service.`
},
{
  id: 'qz-jpa-039',
  topic: 'jpa', level: 'lead',
  multi: true,
  q: 'Entity Inventory có @Version và @OneToMany(mappedBy = "inventory", cascade = ALL, orphanRemoval = true) List<StockMovement> movements. Bạn cần trừ tồn kho 1 đơn vị dưới tải 5.000 request/giây trên **cùng** một dòng. Những cách nào xử lý đúng? (Chọn 2)',
  options: [
    'Gọi quantity-- rồi save trong transaction dài, dùng @Version để đảm bảo đúng',
    'Dùng pessimistic lock (SELECT ... FOR UPDATE) rồi gọi API thanh toán bên ngoài trong lúc vẫn giữ lock',
    ' Optimistic lock: load entity có @Version, trừ quantity rồi save, retry nhiều lần khi OptimisticLockException',
    'Câu UPDATE nguyên tử có điều kiện: update inventory set quantity = quantity - 1 where sku = ? and quantity >= 1, kiểm tra số dòng ảnh hưởng (1 là thành công, 0 là hết hàng)',
    'Đẩy phần "giữ chỗ" sang Redis (DECR hoặc Lua script), sau đó ghi bản ghi tồn kho chính thức qua hàng đợi'
  ],
  answer: [3, 4],
  explain: `**Đáp án đúng: UPDATE nguyên tử có điều kiện ở DB, hoặc đẩy việc giữ chỗ sang Redis rồi ghi sổ qua hàng đợi.**

### Vì sao đúng
- **UPDATE nguyên tử**: cả đọc, kiểm tra và ghi diễn ra trong một câu lệnh bên trong DB, không có vòng "đọc qua mạng → sửa trong JVM → ghi lại". Điều kiện {{quantity >= 1}} chặn bán quá tồn. Kiểm tra số dòng ảnh hưởng: 1 = thành công, 0 = hết hàng.
- **Redis + hàng đợi**: ở mức vài nghìn request/giây trên một khoá nóng, row lock của DB cũng là điểm nghẽn. Các hệ thống thật giữ "suất" bằng {{DECR}} hoặc Lua script (nguyên tử trong Redis), rồi ghi kho chính thức bất đồng bộ qua Kafka/SQS. Đổi lại: phải xử lý bù trừ, đối soát và idempotency khi ghi sổ.
- Cả hai đều tránh vòng read-modify-write qua JVM.

### Vì sao các phương án còn lại sai
- **Optimistic + retry nhiều lần**: 5.000 request cùng tranh một version → hầu hết đều thua, retry chỉ nhân tải (retry storm). Tỉ lệ lỗi và p99 tăng vọt.
- **Transaction dài giữ entity**: giữ lock và connection rất lâu, thông lượng sụp.
- **PESSIMISTIC_WRITE + gọi API thanh toán trong lúc giữ lock**: giữ lock trong lúc gọi mạng chậm → mọi request khác xếp hàng; timeout thanh toán có thể làm treo cả cụm.

### Bài học
> Senior tip: khoá nóng là bài toán "một dòng, nhiều writer". Giải pháp luôn là **giảm thời gian giữ lock** (một câu UPDATE nguyên tử) hoặc **giảm số writer tranh một khoá** (chia bucket tồn kho, hàng đợi, Redis). Đừng cố "tăng retry" để chữa nghẽn.`
},
{
  id: 'qz-jpa-040',
  topic: 'jpa', level: 'senior',
  q: `Export báo cáo cần khoảng 20 trang, mỗi trang 20 order, kèm toàn bộ danh sách dòng sản phẩm (mỗi order khoảng 8 item). Code hiện tại:
~~~java
@Query("select o from Order o join fetch o.items")
List<Order> findAllWithItems(Pageable pageable);   // pageable size = 20
~~~
Bảng order có 5 triệu dòng, order_item 30 triệu dòng. Log cảnh báo HHH90003004. Vấn đề là gì?`,
  options: [
    'Cần thêm INDEX trên order_item.order_id để Hibernate áp dụng LIMIT đúng',
    'JOIN FETCH trên collection làm mỗi item thành một dòng, nên Hibernate bỏ LIMIT và tải toàn bộ kết quả rồi phân trang trong bộ nhớ; sửa bằng hai bước: phân trang id trước rồi fetch theo danh sách id',
    'JOIN FETCH với Pageable luôn ném exception, phải bỏ Pageable',
    'Hibernate tự chuyển thành hai query nên không có vấn đề gì'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Hibernate không thể LIMIT trên SQL khi fetch collection nên tải hết rồi phân trang trong bộ nhớ.**

### Vì sao đúng
- {{join fetch o.items}} làm mỗi order_item thành một dòng kết quả. Nếu đặt LIMIT 20 vào SQL, DB cắt sau 20 dòng — có thể cắt ngang giữa các item của một order, trả về order thiếu item. Sai dữ liệu.
- Vì vậy Hibernate **bỏ** LIMIT khỏi SQL, tải toàn bộ 5 triệu order × số item vào bộ nhớ, rồi mới lấy 20 order. Kết quả đúng nhưng chậm, tốn heap, và cảnh báo HHH90003004 chính là để nhắc bạn.
- Cách đúng là **hai bước**: (1) SELECT id có phân trang + ORDER BY; (2) SELECT ... WHERE order_id IN (:ids) kèm join fetch. Hoặc bỏ JPA cho báo cáo, dùng DTO projection + JDBC.

### Vì sao các phương án còn lại sai
- **Luôn ném exception**: chỉ khi bật {{hibernate.query.fail_on_pagination_over_collection_fetch=true}}, và lúc đó lỗi xảy ra khi chạy query chứ không phải luôn luôn.
- **Thêm index**: index giúp truy vấn nhanh hơn, không cho phép LIMIT đúng trên kết quả join.
- **Hibernate tự tách hai query**: Hibernate không tự làm; bạn phải viết.

> Senior tip: bật cờ fail_on_pagination_over_collection_fetch=true ở môi trường dev để biến cảnh báo im lặng thành lỗi thấy được. Với báo cáo lớn, DTO projection + JDBC (hoặc chỉ SELECT các cột cần) gần như luôn nhanh hơn entity + join fetch.`
},
{
  id: 'qz-jpa-041',
  topic: 'jpa', level: 'lead',
  multi: true,
  q: 'Entity dùng Lombok @Data (sinh equals/hashCode trên toàn bộ field, kể cả quan hệ) và được thêm vào HashSet. Những rủi ro nào có thể xảy ra? (Chọn 3)',
  options: [
    '@Data thêm @Entity giúp cho entity, nên không cần khai báo @Entity nữa',
    '@Data làm entity không thể compile với JPA vì thiếu equals do framework quản lý',
    'equals gọi getter của quan hệ lazy → có thể kích hoạt LazyInitializationException hoặc thêm câu SELECT khi so sánh',
    'Quan hệ hai chiều Order ↔ OrderItem có thể khiến equals/hashCode đệ quy vô hạn (StackOverflowError)',
    'hashCode đổi sau khi entity thay đổi (ví dụ id được gán sau persist) → entity đã nằm trong HashSet không tìm lại được bằng contains'
  ],
  answer: [2, 3, 4],
  explain: `**Đáp án đúng: lazy khi so sánh, đệ quy vô hạn, và hashCode đổi sau khi thay đổi trạng thái.**

### Vì sao đúng
- **Lazy khi so sánh**: {{@Data}} sinh equals/hashCode trên **mọi** field non-static, gồm cả quan hệ. So sánh hai entity sẽ gọi getter của collection/proxy → chạy SELECT hoặc ném LazyInitializationException nếu session đã đóng. Đây là N+1 ẩn trong lúc so sánh.
- **Đệ quy vô hạn**: quan hệ hai chiều Order.items ↔ OrderItem.order khiến equals gọi lẫn nhau qua getter; với collection, so sánh từng phần tử lại quay lại cha → StackOverflowError.
- **hashCode đổi**: nếu hashCode tính từ field thay đổi được (hoặc từ id null → có giá trị sau persist), object đã nằm trong HashSet sẽ rơi vào bucket cũ; contains/get sau đó không tìm thấy vì hashCode tính lại đã khác.
- Cách an toàn: dùng @Getter/@Setter (không @Data), hoặc @EqualsAndHashCode(onlyExplicitlyIncluded = true) chỉ include khoá nghiệp vụ **bất biến** (ví dụ mã SKU), và cân nhắc dùng {{getClass().hashCode()}} hằng số (xem qz-jpa-012).

### Vì sao các phương án còn lại sai
- **Không compile**: @Data không xung đột với JPA ở mức biên dịch; vấn đề là hành vi lúc chạy.
- **@Data thêm @Entity**: @Data là của Lombok, không liên quan JPA; vẫn phải khai báo @Entity và @Id.

> Senior tip: entity là model cho DB, DTO là model cho API. Đừng đưa entity vào HashSet/HashMap làm key; nếu bắt buộc, dùng khoá nghiệp vụ bất biến hoặc id kèm hashCode hằng. Và luôn viết test so sánh equals cho entity có quan hệ hai chiều.`
},
{
  id: 'qz-spring-030',
  topic: 'spring', level: 'senior',
  q: `Ứng dụng khai báo **hai** bean {{SecurityFilterChain}}, mỗi bean đều gọi {{http.authorizeHttpRequests(...)}} nhưng khác {{securityMatcher}}:
~~~java
@Bean @Order(1)
SecurityFilterChain api(HttpSecurity http) throws Exception {
    return http.securityMatcher("/api/**").authorizeHttpRequests(a -> a.requestMatchers("/api/public/**").permitAll().anyRequest().authenticated()).build();
}
@Bean @Order(2)
SecurityFilterChain web(HttpSecurity http) throws Exception {
    return http.securityMatcher("/admin/**").authorizeHttpRequests(a -> a.anyRequest().hasRole("ADMIN")).build();
}
~~~
Một request {{GET /api/orders}} đi qua chuỗi nào?`,
  options: [
    'Chỉ chuỗi {{@Order(2)}} (web), vì nó được khai báo sau nên được ưu tiên',
    'Cả hai chuỗi nối tiếp nhau: đi hết chuỗi 1 rồi tiếp tục chuỗi 2',
    'Chuỗi {{@Order(1)}} (api) xử lý; chuỗi web không được áp dụng cho request này',
    'Spring báo lỗi vì không được khai báo nhiều SecurityFilterChain'
  ],
  answer: 2,
  explain: `**Đáp án đúng: request chỉ đi qua chuỗi {{@Order(1)}} (api), vì matcher của nó khớp {{/api/**}} và chuỗi được sắp theo {{@Order}} tăng dần.**

### Vì sao đúng
Trong Spring Security 6, mỗi {{SecurityFilterChain}} là một bộ lọc độc lập gắn với một {{securityMatcher}}. Khi request đến, Spring duyệt các chuỗi theo thứ tự {{@Order}} tăng dần và **chọn chuỗi đầu tiên** mà {{securityMatcher}} khớp. {{/api/orders}} khớp {{/api/**}} nên chuỗi 1 xử lý và dừng; request không bao giờ rơi xuống chuỗi 2. Đây là lý do thứ tự {{@Order}} rất quan trọng: nếu chuỗi 1 khai báo matcher rộng (ví dụ {{/**}}) đặt trước, nó sẽ "ăn" mọi request và các chuỗi sau thành vô dụng.

### Vì sao các phương án còn lại sai
- **Chuỗi @Order(2) vì khai báo sau**: sai, thứ tự tăng dần nghĩa là số nhỏ xử lý trước; hơn nữa matcher {{/admin/**}} không khớp {{/api/orders}}.
- **Nối tiếp hai chuỗi**: mỗi chuỗi có bộ filter riêng; một request chỉ đi qua **một** chuỗi, không nối tiếp.
- **Báo lỗi khi khai báo nhiều**: hoàn toàn hợp lệ; đây là cách chuẩn để tách cấu hình API và web (ví dụ API stateless dùng JWT, web dùng form login).

> Senior tip: khi có nhiều matcher, hãy đặt chuỗi **cụ thể** (matcher hẹp) lên trước, chuỗi **chung** ({{/**}}) xuống sau cùng. Thêm kiểm tra bằng {{spring-security-test}}'s {{MockMvc}} để chắc mỗi đường dẫn đi đúng chuỗi, tránh lỗ hổng "quên route" do matcher lỡ tay rộng.`
},
{
  id: 'qz-spring-031',
  topic: 'spring', level: 'senior',
  q: `Class cấu hình sau, ứng dụng khởi động với {{app.cache.ttl=30}} trong application.yml nhưng **không** có {{app.cache.max-entries}}:
~~~java
@ConfigurationProperties(prefix = "app.cache")
public record CacheProps(int ttl, Integer maxEntries) {}
~~~
Class này được đăng ký bằng cách nào để giá trị được inject và binding xảy ra?`,
  options: [
    'Chỉ cần đánh dấu {{@ConfigurationProperties}} là đủ, Spring tự quét mọi package',
    'Cần một trong ba: {{@EnableConfigurationProperties(CacheProps.class)}}, hoặc {{@ConfigurationPropertiesScan}}, hoặc khai báo {{@Bean}} trả về {{CacheProps}}; nếu chỉ có annotation mà không đăng ký, bean sẽ không tồn tại',
    '{{@ConfigurationProperties}} chỉ hoạt động trên class {{@Component}}, record không được hỗ trợ',
    'Thiếu {{max-entries}} nên khởi động fail với lỗi binding bắt buộc'
  ],
  answer: 1,
  explain: `**Đáp án đúng: cần đăng ký bean bằng @EnableConfigurationProperties, @ConfigurationPropertiesScan, hoặc @Bean; chỉ đánh dấu annotation mà không đăng ký thì không có bean.**

### Vì sao đúng
{{@ConfigurationProperties}} chỉ là **metadata** mô tả cách bind, nó không tự tạo bean. Spring cần một trong ba cách để biết class này tồn tại:
~~~java
@EnableConfigurationProperties(CacheProps.class)   // cách tường minh, khuyên dùng
// hoặc @ConfigurationPropertiesScan trên class chính
// hoặc @Bean CacheProps cacheProps() { ... }
~~~
Thiếu {{max-entries}} không gây lỗi, vì record binding cho phép giá trị null khi property không có (khác với primitive {{int}}). Nếu là {{int}} thì thiếu property mới fail.

### Vì sao các phương án còn lại sai
- **Chỉ annotation là đủ**: sai, đây là hiểu lầm phổ biến nhất; quên bước đăng ký là lỗi "bean not found" kinh điển.
- **Record không hỗ trợ**: sai, từ Spring Boot 2.6+ record binding được hỗ trợ đầy đủ (constructor binding), còn là cách **khuyên dùng** vì immutable.
- **Thiếu max-entries nên fail**: sai, {{Integer}} nhận null khi thiếu; chỉ primitive hoặc field có validation {{@NotNull}} mới fail.

> Senior tip: dùng constructor binding (record) + {{@Validated}} để validate ngay lúc khởi động, biến lỗi cấu hình thành "fail fast" thay vì NPE lúc chạy. Đặt thuộc tính qua biến môi trường trên Kubernetes để không phải build lại image khi đổi cấu hình.`
},
{
  id: 'qz-spring-032',
  topic: 'spring', level: 'senior',
  multi: true,
  q: 'Thứ tự khởi tạo một singleton bean trong Spring Boot 3 (không có AOP proxy, không có @PostConstruct tranh chấp). Phát biểu nào đúng? (Chọn 2)',
  options: [
    'Constructor chạy trước, sau đó inject field/setter, rồi mới tới các callback khởi tạo',
    '{{@PostConstruct}} chạy trước {{InitializingBean.afterPropertiesSet()}}, và cả hai đều chạy trước khi bean được đưa vào sử dụng',
    '{{@PostConstruct}} chạy trước constructor để chuẩn bị dependency',
    '{{DisposableBean.destroy()}} chạy khi context đóng, sau khi bean không còn được dùng',
    'Thứ tự giữa @PostConstruct và afterPropertiesSet là ngẫu nhiên, không xác định'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: constructor → inject → @PostConstruct → afterPropertiesSet/init-method; destroy() chạy khi context đóng.**

### Vì sao đúng
Thứ tự chuẩn của vòng đời bean (không tính BeanPostProcessor):
~~~text
1. Constructor (constructor injection)
2. Inject field/setter (@Autowired)
3. @PostConstruct          <- CommonAnnotationBeanPostProcessor xử lý
4. afterPropertiesSet()    <- InitializingBean
5. init-method khai báo trong @Bean
6. bean sẵn sàng dùng
...
7. @PreDestroy / destroy() / close() khi context tắt
~~~
{{@PostConstruct}} luôn chạy **trước** {{afterPropertiesSet()}}: cả hai được gọi trong pha khởi tạo, và thứ tự này là cố định trong Spring, không ngẫu nhiên.

### Vì sao các phương án còn lại sai
- **@PostConstruct chạy trước constructor**: bất khả thi, object phải tồn tại trước thì mới gọi được method của nó.
- **@PreDestroy chạy ngẫu nhiên so với afterPropertiesSet**: sai, thứ tự là cố định như bảng trên.
- **destroy() giữa lúc chạy**: sai, nó chỉ chạy khi context đóng (ví dụ shutdown hook).

> Senior tip: đừng dùng cả @PostConstruct lẫn afterPropertiesSet cho cùng một việc, dễ gây khó hiểu. Với logic cần transaction lúc khởi động (warm cache), dùng ApplicationRunner/ApplicationReadyEvent — lúc đó mọi proxy đã sẵn sàng, khác với @PostConstruct (xem qz-spring-009).`
},
{
  id: 'qz-spring-033',
  topic: 'spring', level: 'senior',
  q: `Bạn thêm file {{src/main/resources/app-extra.properties}} chứa {{app.name=from-file}} và muốn nạp nó vào Environment. Bạn viết:
~~~java
@PropertySource("classpath:app-extra.properties")
@Configuration
class ExtraConfig { /* ... */ }
~~~
Property source này có **thấp hơn** hay **cao hơn** {{application.yml}} do Spring Boot quản lý?`,
  options: [
    'Thấp hơn: @PropertySource thêm vào sau, và nguồn thêm bằng API luôn có ưu tiên thấp hơn các nguồn mặc định của Boot (application.yml, env, dòng lệnh)',
    'Cao hơn application.yml vì nó được nạp tường minh',
    'Bằng nhau, Spring gộp rồi chọn giá trị dài hơn',
    'Báo lỗi vì @PropertySource không đọc được .properties'
  ],
  answer: 0,
  explain: `**Đáp án đúng: thấp hơn, vì @PropertySource thêm vào cuối danh sách property source, và các nguồn của Boot (application.yml, biến môi trường, dòng lệnh) có ưu tiên cao hơn.**

### Vì sao đúng
Boot nạp các nguồn theo thứ tự ưu tiên giảm dần (cao → thấp): tham số dòng lệnh > system properties > biến môi trường > application-{profile}.yml ngoài jar > application-{profile}.yml trong jar > application.yml > ... {{@PropertySource}} mặc định chèn vào **sau** các nguồn lõi đó (qua {{ConfigurationClassPostProcessor}}), nên nếu cùng key, giá trị của Boot thắng. Lưu ý quan trọng: {{@PropertySource}} **không** biết profile, nó nạp file bất kể profile nào, nên không thay thế được file application-{profile}.yml.

### Vì sao các phương án còn lại sai
- **Cao hơn vì nạp tường minh**: "nạp tường minh" không đồng nghĩa ưu tiên cao; thứ tự phụ thuộc vị trí chèn vào danh sách.
- **Gộp rồi chọn giá trị dài hơn**: không có logic chọn chuỗi dài; key trùng thì một nguồn thắng theo thứ tự.
- **Không đọc được .properties**: sai, .properties là định dạng mặc định và được hỗ trợ đầy đủ.

> Senior tip: để @PropertySource thắng, dùng {{@PropertySource(..., ignoreResourceNotFound = true)}} và kiểm tra bằng {{/actuator/env/app.name}}. Nhưng tốt hơn là dùng {{spring.config.import}} (Boot 2.4+) để nạp thêm file config mà vẫn tôn trọng profile và thứ tự chuẩn.`
},
{
  id: 'qz-spring-034',
  topic: 'spring', level: 'senior',
  q: `Ứng dụng có **hai** class {{@ControllerAdvice}} cùng bắt {{IllegalStateException}}:
~~~java
@ControllerAdvice @Order(1)
class AdviceA { @ExceptionHandler(IllegalStateException.class) ... }

@ControllerAdvice   // không khai báo @Order
class AdviceB { @ExceptionHandler(IllegalStateException.class) ... }
~~~
Khi controller ném {{IllegalStateException}}, exception handler nào được chọn?`,
  options: [
    'AdviceB, vì nó không có @Order nên được Spring ưu tiên',
    'Cả hai handler cùng chạy, kết quả gộp lại',
    'Spring báo lỗi vì trùng handler',
    'AdviceA, vì nó có @Order(1) ưu tiên cao hơn; @ControllerAdvice không @Order được coi là LOWEST_PRECEDENCE'
  ],
  answer: 3,
  explain: `**Đáp án đúng: AdviceA được chọn vì nó có @Order(1) ưu tiên cao hơn; advice không khai báo @Order rơi về LOWEST_PRECEDENCE.**

### Vì sao đúng
Spring xếp các {{@ControllerAdvice}} theo {{@Order}} (hoặc implements {{Ordered}}), giá trị nhỏ = ưu tiên cao. Advice không khai báo {{@Order}} nhận mặc định {{Ordered.LOWEST_PRECEDENCE}} (là {{Integer.MAX_VALUE}}), nên xếp sau mọi advice có @Order cụ thể. Với cùng một exception, Spring chọn handler của advice ưu tiên cao nhất; advice khác không chạy. Đây là cách bạn kiểm soát "advice nào bắt exception nào trước".

### Vì sao các phương án còn lại sai
- **AdviceB vì không có @Order**: ngược lại, không @Order là ưu tiên **thấp nhất**.
- **Cả hai cùng chạy**: chỉ một handler xử lý một exception, không gộp kết quả.
- **Báo lỗi vì trùng**: hợp lệ; @Order chính là cơ chế phân xử khi nhiều advice cùng bắt một exception.

> Senior tip: đặt advice "bắt rộng" (ví dụ Exception.class) ở @Order thấp (số lớn), advice "bắt hẹp" (ví dụ validation) ở @Order cao. Nếu không, một advice bắt Exception chung sẽ nuốt mọi exception trước khi handler cụ thể kịp chạy.`
},
{
  id: 'qz-spring-035',
  topic: 'spring', level: 'senior',
  multi: true,
  q: 'Method {{sendMail()}} của service có {{@Async}}. Phát biểu nào đúng? (Chọn 2)',
  options: [
    'Gọi {{this.sendMail()}} từ method khác trong cùng bean vẫn chạy bất đồng bộ',
    'Gọi {{sendMail()}} qua bean khác (đã inject) mới chạy bất đồng bộ, vì @Async cần đi qua proxy',
    '@Async dùng executor {{applicationTaskExecutor}} mặc định của Boot (thread pool) khi không khai báo executor riêng',
    '@Async chạy đồng bộ nếu bean không có executor nào được cấu hình',
    'Return type của method @Async nên là void hoặc Future/CompletableFuture; trả về giá trị thường sẽ bị bỏ'
  ],
  answer: [1, 2],
  explain: `**Đáp án đúng: @Async cần gọi qua proxy (từ bean khác); mặc định dùng applicationTaskExecutor.**

### Vì sao đúng
- {{@Async}} hoạt động nhờ một {{AsyncAnnotationBeanPostProcessor}} tạo proxy quanh bean. Chỉ lời gọi từ **bên ngoài qua proxy** mới bị bọc để chạy trên executor khác. Gọi {{this.sendMail()}} là self-invocation, bỏ qua proxy, nên method chạy **đồng bộ** trên thread của caller (cùng lỗi như @Transactional tự gọi, xem qz-spring-029).
- Mặc định Boot auto-config {{ThreadPoolTaskExecutor}} tên {{applicationTaskExecutor}} (8 core thread, queue không giới hạn — xem qz-spring-013). Bạn có thể khai báo executor riêng và chỉ định bằng {{@Async("executorName")}}.

### Vì sao các phương án còn lại sai
- **this.sendMail() vẫn async**: sai, self-invocation bỏ qua proxy nên chạy đồng bộ.
- **Chạy đồng bộ nếu không có executor**: sai, luôn có executor mặc định; chỉ khi executor không tồn tại mới có lỗi, không phải tự chuyển đồng bộ.
- **Trả về giá trị thường sẽ bị bỏ**: trả về void/Future là **khuyến nghị**, nhưng trả về kiểu khác không "bị bỏ" — nó chỉ không mang ý nghĩa bất đồng bộ; phát biểu này quá tuyệt đối nên không chọn.

> Senior tip: nếu method @Async trả về giá trị, hãy dùng {{CompletableFuture}}; với việc gửi mail/notification khối lượng lớn, đừng dùng @Async trong bộ nhớ mà đẩy sang message queue, vì restart pod là mất toàn bộ task đang xếp hàng trong queue (xem qz-spring-013).`
},
{
  id: 'qz-spring-036',
  topic: 'spring', level: 'lead',
  q: `Service sau, method {{process()}} là {{private}} và được gọi từ method public cùng class:
~~~java
@Transactional
private void process() { orderRepo.save(new Order("PENDING")); }

public void handle() { process(); }
~~~
Hành vi transaction của {{process()}} khi {{handle()}} được gọi từ controller?`,
  options: [
    'Vẫn có transaction đầy đủ vì @Transactional áp dụng cho cả class',
    'Không có transaction nào được mở cho process(), vì proxy không thể can thiệp vào method private và lời gọi this.process() là self-invocation',
    'Transaction mở nhưng chỉ read-only vì method private',
    'Compile lỗi vì @Transactional không được đặt trên method private'
  ],
  answer: 1,
  explain: `**Đáp án đúng: không có transaction, vì proxy không bao bọc được method private và self-invocation bỏ qua proxy.**

### Vì sao đúng
Spring AOP dùng proxy (JDK dynamic proxy hoặc CGLIB). Cả hai đều chỉ can thiệp được method **public/protected** (CGLIB subclass không thể override method private; JDK proxy chỉ làm việc qua interface). Method {{private}} nằm ngoài tầm với của proxy. Hơn nữa, {{handle()}} gọi {{this.process()}} là self-invocation, không đi qua proxy. Kết quả: {{@Transactional}} trên {{process()}} **hoàn toàn vô hiệu**, không có transaction nào được mở.

### Vì sao các phương án còn lại sai
- **Áp dụng cho cả class**: @Transactional đặt trên method chỉ áp dụng method đó; đặt trên class mới áp dụng mọi method public. Và kể cả đặt trên class, method private vẫn không được proxy.
- **Transaction read-only**: không có transaction nào cả, không nói tới readOnly.
- **Compile lỗi**: code compile bình thường; annotation chỉ đơn giản là bị bỏ qua lúc chạy — đây là bẫy nguy hiểm vì không có cảnh báo.

> Senior tip: quy tắc an toàn là **chỉ đặt @Transactional trên method public** của bean được gọi từ bean khác. Nếu cần transaction cho logic private, hãy để method public gọi một bean khác có @Transactional, hoặc tự quản lý bằng {{TransactionTemplate}} (không phụ thuộc proxy).`
},
{
  id: 'qz-spring-037',
  topic: 'spring', level: 'mid',
  q: `Controller nhận request body qua {{@Valid @RequestBody OrderRequest req}}. Client gửi thiếu trường {{email}} (đã khai báo {{@NotBlank}}). Không có {{@ControllerAdvice}} nào. Response trả về là gì?`,
  options: [
    'HTTP 200 với body rỗng, lỗi bị bỏ qua',
    'HTTP 400 Bad Request, body chứa thông tin lỗi validation (MethodArgumentNotValidException được xử lý bởi ResponseEntityExceptionHandler mặc định)',
    'HTTP 500 Internal Server Error',
    'HTTP 422 Unprocessable Entity do Spring Boot 3 mặc định'
  ],
  answer: 1,
  explain: `**Đáp án đúng: HTTP 400, body chứa lỗi validation.**

### Vì sao đúng
Khi {{@Valid}} thất bại, Spring ném {{MethodArgumentNotValidException}} trong lúc bind request body. Nếu bạn không tự viết {{@ControllerAdvice}}, Spring cung cấp một {{ResponseEntityExceptionHandler}} mặc định (qua {{ ResponseEntityExceptionHandler}}) biến exception này thành **HTTP 400** với body JSON mô tả lỗi từng field (mặc định Boot 3 tắt phần "message" chi tiết trong một số cấu hình, nhưng status vẫn là 400). Đây là hành vi "bảo vệ" mặc định, không phải 500.

### Vì sao các phương án còn lại sai
- **200 body rỗng**: sai, validation fail là lỗi phía client, Spring không nuốt im lặng.
- **500**: 500 dành cho lỗi hệ thống (NullPointerException, DB lỗi). Validation sai dữ liệu đầu vào là lỗi 4xx.
- **422 mặc định**: Spring **không** mặc định dùng 422 cho validation; 422 thường do bạn tự cấu hình hoặc do framework khác (ví dụ JAX-RS). Boot mặc định là 400.

> Senior tip: đừng dựa vào body lỗi mặc định (nó thay đổi giữa các phiên bản và có thể lộ chi tiết nội bộ). Hãy tự viết một {{@RestControllerAdvice}} bắt {{MethodArgumentNotValidException}} trả về DTO lỗi ổn định: mã lỗi, field, thông điệp đã i18n. Đây là điểm phỏng vấn hay hỏi về "consistent error contract".`
},
{
  id: 'qz-spring-038',
  topic: 'spring', level: 'lead',
  multi: true,
  q: 'API REST stateless dùng JWT, không dùng session, FE gọi từ domain khác. Cấu hình Spring Security 6 nào là hợp lý? (Chọn 3)',
  options: [
    '{{http.csrf(csrf -> csrf.disable())}} khi dùng JWT stateless, vì không có session cookie để bảo vệ',
    '{{http.cors(...)}} để cho phép domain của FE gọi API',
    'Bật lại CSRF token trong header để an toàn hơn cho JWT',
    '{{http.sessionManagement(s -> s.sessionCreationPolicy(STATELESS))}} để không tạo session',
    'Dùng {{authorizeHttpRequests}} với {{requestMatchers("/actuator/**").permitAll()}} cho mọi endpoint actuator'
  ],
  answer: [0, 1, 3],
  explain: `**Đáp án đúng: tắt CSRF (stateless JWT), bật CORS, đặt session STATELESS.**

### Vì sao đúng
- CSRF (Cross-Site Request Forgery) khai thác việc trình duyệt **tự động gửi cookie** session. API stateless dùng JWT (thường gửi trong header Authorization) không có cookie để kẻ tấn công lợi dụng, nên tắt CSRF là chuẩn.
- CORS (Cross-Origin Resource Sharing) là cơ chế của **trình duyệt**, cần cấu hình để domain FE khác được phép gọi. Đây là việc của Spring Security hoặc WebMvc, không phải "tắt bảo mật".
- {{sessionCreationPolicy(STATELESS)}}: Spring không tạo và không dùng HttpSession, phù hợp API thuần JWT.

### Vì sao các phương án còn lại sai
- **Bật lại CSRF cho JWT**: không cần và gây rắc rối; JWT không dựa vào cookie. (Nếu sau này bạn chuyển sang cookie httpOnly thì mới cần bật lại.)
- **permitAll mọi /actuator/**: rất nguy hiểm, /actuator/env và /actuator/heapdump có thể lộ secret và dữ liệu bộ nhớ. Chỉ permitAll đúng endpoint cần (thường là /actuator/health cho probe) và tách cổng actuator riêng (xem qz-spring-016).

> Senior tip: nguyên tắc là **tắt cái không cần, mở đúng cái cần**. Với JWT, hãy để token trong Authorization header (không phải cookie) và đặt chính sách CORS whitelist rõ ràng thay vì {{allowedOrigins("*")}} khi dùng credentials.`
},
{
  id: 'qz-spring-039',
  topic: 'spring', level: 'lead',
  q: `Class cấu hình sau, application.yml có {{app.pool.max-size: 20}} và {{app.pool.min-idle: 5}}, nhưng {{app.pool.timeout-ms}} bị thiếu:
~~~java
@ConfigurationProperties(prefix = "app.pool")
@Validated
public class PoolProps {
    @NotNull @Min(1) private Integer maxSize = 10;
    @NotNull private Integer minIdle = 2;
    @NotNull private Long timeoutMs;
    // getter/setter
}
~~~
Ứng dụng khởi động với cấu hình này thì sao?`,
  options: [
    'Khởi động bình thường, timeoutMs = 0 vì là Long',
    'Khởi động bình thường, mọi field dùng giá trị mặc định đã khai báo',
    'Khởi động bình thường, binding bỏ qua field thiếu',
    'Khởi động fail với lỗi validation, vì timeoutMs là @NotNull nhưng không được cung cấp (giá trị mặc định không gán cho nó)'
  ],
  answer: 3,
  explain: `**Đáp án đúng: khởi động fail vì timeoutMs là @NotNull nhưng không có giá trị nào được cung cấp.**

### Vì sao đúng
{{@Validated}} trên class {{@ConfigurationProperties}} kích hoạt validation bằng Jakarta Bean Validation ngay khi binding xong. {{timeoutMs}} không có giá trị mặc định (khác maxSize=10, minIdle=2 đã gán sẵn) và không được cung cấp trong yml, nên sau binding nó là null. {{@NotNull}} fail, Spring ném lỗi binding và **chặn khởi động** — đây chính là "fail fast" mong muốn. Lưu ý: giá trị mặc định chỉ "cứu" field không bị validate null; nếu field có @NotNull mà mặc định là null thì vẫn fail.

### Vì sao các phương án còn lại sai
- **timeoutMs = 0 vì Long**: Long null vẫn là null, không tự thành 0.
- **Mọi field dùng mặc định**: timeoutMs không có mặc định, nên không thể "dùng giá trị mặc định".
- **Binding bỏ qua field thiếu**: binding không bỏ qua field thiếu khi có validation; @NotNull biến nó thành lỗi.

> Senior tip: luôn khai báo giá trị mặc định hợp lý **hoặc** @NotNull, đừng để field nullable mà không có mặc định. Trong hồ sơ phỏng vấn, đây là minh chứng bạn dùng cấu hình "fail fast" thay vì để lỗi cấu hình nổ ra lúc production chạy.`
},
{
  id: 'qz-spring-040',
  topic: 'spring', level: 'lead',
  q: `Method {{A.report()}} có {{@Transactional(propagation = Propagation.SUPPORTS)}} và được gọi từ controller (hiện **không** có transaction nào đang mở). {{report()}} chỉ đọc dữ liệu. Điều gì xảy ra?`,
  options: [
    'Spring mở một transaction mới vì SUPPORTS luôn mở',
    'Method chạy **không** có transaction, vì SUPPORTS tham gia transaction nếu có, còn không thì chạy không transaction',
    'Spring ném exception vì SUPPORTS cần transaction',
    'Method chạy với transaction read-only mặc định'
  ],
  answer: 1,
  explain: `**Đáp án đúng: chạy không có transaction, vì SUPPORTS = "có thì tham gia, không có thì chạy không transaction".**

### Vì sao đúng
Propagation {{SUPPORTS}} nghĩa là: nếu đã có transaction đang chạy thì method **tham gia** vào đó; nếu không có thì method thực thi **bình thường không transaction**. Đây khác với {{REQUIRED}} (luôn có: tham gia nếu có, mở mới nếu không), {{REQUIRES_NEW}} (luôn mở transaction mới), {{MANDATORY}} (bắt buộc phải có transaction, không có thì ném exception). Với một method đọc thuần, SUPPORTS là lựa chọn hợp lý vì không ép mở transaction tốn connection khi caller không cần.

### Vì sao các phương án còn lại sai
- **Luôn mở mới**: đó là REQUIRED, không phải SUPPORTS.
- **Ném exception**: đó là MANDATORY.
- **Transaction read-only mặc định**: SUPPORTS không tạo transaction, nên không có readOnly; readOnly chỉ có nghĩa khi có transaction (xem qz-spring-014).

> Senior tip: SUPPORTS và REQUIRED khác nhau ở "khi không có transaction". Trên thực tế hầu hết method service dùng REQUIRED (mặc định). SUPPORTS/NOT_SUPPORTED chỉ dùng ở method có thể nằm trong hoặc ngoài transaction tùy caller — hãy chọn có ý thức, đừng để mặc định "nuốt" mọi thứ.`
},
{
  id: 'qz-spring-041',
  topic: 'spring', level: 'lead',
  q: `Bạn viết một {{BeanPostProcessor}}:
~~~java
public class AuditPostProcessor implements BeanPostProcessor {
    @Override
    public Object postProcessAfterInitialization(Object bean, String name) {
        return bean; // (giả sử bọc proxy ở đây)
    }
}
~~~
Vấn đề nào là thật khi bean này áp dụng lên chính nó hoặc lên một bean {{@Configuration}} khác trong cùng context?`,
  options: [
    'BeanPostProcessor chạy quá sớm, trước khi bean được tạo',
    'BeanPostProcessor áp dụng cho mọi bean, kể cả chính nó và các BeanPostProcessor khác, dễ gây vòng lặp hoặc proxy bị bọc nhiều lớp; Spring xử lý bằng cách bỏ qua một số loại bean (ví dụ chính các BeanPostProcessor)',
    'BeanPostProcessor không bao giờ áp dụng cho bean @Configuration',
    'BeanPostProcessor chỉ chạy khi khởi động app lần đầu rồi bị xoá'
  ],
  answer: 1,
  explain: `**Đáp án đúng: BeanPostProcessor áp dụng cho mọi bean trong context, kể cả chính nó và các BeanPostProcessor khác; Spring có cơ chế tránh tự bọc chính nó.**

### Vì sao đúng
{{BeanPostProcessor}} được Spring gọi với **mọi** bean đi qua, không trừ ai. Nếu nó bọc proxy cho mọi bean, thì chính nó và các BeanPostProcessor khác cũng bị bọc, dễ gây vòng lặp vô hạn hoặc bọc nhiều lớp. Spring xử lý bằng cách: (1) bỏ qua chính instance của BeanPostProcessor khi gọi callback, (2) tạo BeanPostProcessor sớm hơn các bean thường. Vì BeanPostProcessor phải sẵn sàng trước, nó không thể phụ thuộc vào bean thường (nếu inject bean thường vào BeanPostProcessor, Spring sẽ tạo bean đó sớm và bỏ qua bước post-process, gây lỗi).

### Vì sao các phương án còn lại sai
- **Chạy trước khi bean được tạo**: sai, nó chạy **sau** khi bean đã được tạo và inject (postProcessAfterInitialization), trước khi bean đưa vào dùng.
- **Không áp dụng cho @Configuration**: sai, @Configuration cũng là bean thường, vẫn bị post-process (đây là lý do @Configuration có thể bị CGLIB proxy).
- **Chỉ chạy lần đầu rồi xoá**: sai, nó là singleton sống suốt vòng đời context, không bị xoá.

> Senior tip: nếu BeanPostProcessor của bạn bọc proxy lên mọi bean, hãy kiểm tra {{bean instanceof AopInfrastructureBean}} hoặc tên bean để tránh bọc chính hạ tầng AOP. Và đừng inject bean nghiệp vụ vào BeanPostProcessor — nó sẽ bị tạo quá sớm, làm mất tác dụng của các post-processor khác.`
},
{
  id: 'qz-spring-042',
  topic: 'spring', level: 'senior',
  q: `Bạn viết auto-configuration cho một thư viện nội bộ:
~~~java
@AutoConfiguration
@ConditionalOnClass(RedisTemplate.class)
public class MyCacheAutoConfiguration {
    @Bean
    @ConditionalOnMissingBean
    public MyCacheClient myCacheClient(RedisTemplate<String, String> redis) { return new MyCacheClient(redis); }
}
~~~
Điều gì xảy ra nếu bạn **quên** {{@ConditionalOnMissingBean}} trên method {{myCacheClient}}?`,
  options: [
    'Người dùng tự khai báo một {{@Bean MyCacheClient}} của riêng họ: context có 2 bean cùng kiểu và fail lúc inject với {{NoUniqueBeanDefinitionException}}',
    'Auto-configuration tự ghi đè bean của người dùng vì nó luôn được nạp sau',
    'Bean của người dùng bị bỏ qua một cách im lặng, không có lỗi nào',
    'Ứng dụng không khởi động vì thiếu {{@ConditionalOnMissingBean}} là lỗi cú pháp'
  ],
  answer: 0,
  explain: `**Đáp án đúng: có hai bean cùng kiểu, và mọi chỗ inject {{MyCacheClient}} sẽ fail vì không biết chọn bean nào.**

### Vì sao đúng
- "Auto-configuration" (tự động cấu hình) là cách Spring Boot đoán giúp bạn các bean thường dùng (DataSource, ObjectMapper, RedisTemplate...) dựa trên classpath và thuộc tính. Mỗi bean do Boot tạo đều được bọc bằng {{@ConditionalOnMissingBean}}: "chỉ tạo nếu người dùng chưa tự tạo bean cùng loại".
- Thiếu điều kiện đó, bean của Boot **vẫn được tạo** kể cả khi người dùng đã khai báo bean riêng. Kết quả là context có 2 bean cùng kiểu {{MyCacheClient}}.
- Spring chỉ báo lỗi khi có chỗ cần **inject** (hoặc khi bạn gọi {{getBean(MyCacheClient.class)}}): lúc đó nó thấy 2 ứng viên, không có {{@Primary}} để phân xử, nên ném {{NoUniqueBeanDefinitionException}}. Đây là lỗi lúc khởi động nếu có bean phụ thuộc vào nó, nhưng nguyên nhân là "hai ứng viên", không phải "thiếu điều kiện".
- Một biến thể hay gặp nữa: nếu inject bằng {{List<MyCacheClient>}} thì không có lỗi nào — ứng dụng chạy với 2 bean, và có thể dùng cả hai mà không hề biết.

### Vì sao các phương án còn lại sai
- **Boot ghi đè bean người dùng**: auto-configuration không ghi đè bean khai báo thủ công; nó chỉ thêm bean còn thiếu.
- **Bean người dùng bị bỏ im lặng**: ngược lại, bean thủ công luôn được giữ; chính bean của Boot mới là bean "dư".
- **Lỗi cú pháp**: annotation là tuỳ chọn, không có nó thì code vẫn hợp lệ.

### Cách đúng
~~~java
@Bean
@ConditionalOnMissingBean        // Boot lùi lại khi người dùng đã có bean riêng
public MyCacheClient myCacheClient(RedisTemplate<String, String> redis) { ... }
~~~

> Senior tip: xem báo cáo bằng {{--debug}} (Condition Evaluation Report) hoặc bật {{logging.level.org.springframework.boot.autoconfigure=DEBUG}}. Quy tắc chung khi viết starter: customize thì dùng Customizer/thuộc tính, còn {{@ConditionalOnMissingBean}} dùng cho mọi bean có thể thay thế.`
},
{
  id: 'qz-spring-043',
  topic: 'spring', level: 'senior',
  q: `Service khai báo một field {{prototype}} và inject vào một singleton:
~~~java
@Service
public class ReportService {
    @Autowired private ReportData data;   // ReportData scope = prototype

    public void render() { data.reset(); data.load(); }
}
~~~
{{ReportData}} được tạo bao nhiêu lần?`,
  options: [
    'Hai lần: một lần lúc khởi động ứng dụng, một lần mỗi lần gọi {{render()}}',
    'Một lần mỗi lần gọi {{render()}} vì prototype luôn tạo mới khi được dùng',
    'Một lần duy nhất lúc khởi động: singleton chỉ nhận đúng một instance prototype lúc nó được tạo, nên mọi lời gọi {{render()}} dùng chung một object',
    'Hai instance được luân phiên giữa các lần gọi'
  ],
  answer: 2,
  explain: `**Đáp án đúng: một lần duy nhất, lúc singleton được tạo; sau đó mọi lời gọi dùng lại chính object đó.**

### Vì sao đúng
- "Scope" (phạm vi sống) quyết định bean được tạo bao nhiêu lần. {{singleton}} = một instance cho cả context; {{prototype}} = **mỗi lần có ai yêu cầu** thì tạo một instance mới.
- Chữ "yêu cầu" ở đây là lúc **dependency được giải quyết**, không phải mỗi lần method chạy. Khi Spring tạo {{ReportService}} (một singleton, tạo đúng một lần lúc khởi động), nó phải inject field {{data}}: nó gọi {{getBean}} một lần, nhận một instance prototype, rồi **giữ tham chiếu đó trong field** suốt đời bean.
- Vì vậy trong ví dụ, {{render()}} dùng **cùng một** {{data}} ở mọi request. Nếu {{render()}} chạy đồng thời trên nhiều thread (mỗi request một thread), hai request sẽ cùng sửa state của một object → dữ liệu lẫn lộn. Đây là bug "prototype inject vào singleton" kinh điển.
- Cách đúng: không giữ prototype trong field, mà lấy mới mỗi lần dùng:
~~~java
@Service
public class ReportService {
    private final ObjectProvider<ReportData> provider;   // hoặc ApplicationContext / @Lookup
    public ReportData newData() { return provider.getObject(); }  // mỗi lần một instance mới
}
~~~

### Vì sao các phương án còn lại sai
- **Hai lần (khởi động + mỗi render)**: Spring không "làm mới" field; nó chỉ inject một lần.
- **Mỗi lần render một instance mới**: chỉ đúng nếu bạn chủ động lấy bean qua {{ObjectProvider}}/{{ApplicationContext}}/{{@Lookup}} hoặc khai báo method {{@Bean}} trong class cấu hình.
- **Luân phiên hai instance**: không có cơ chế như vậy.

### Cách kiểm tra nhanh
Đặt một field id tăng dần trong {{ReportData}} và log nó trong {{render()}}: sẽ thấy cùng một id ở mọi request.

> Senior tip: singleton giữ state per-request (danh sách kết quả, biến tạm, EntityManager) là một trong các nguyên nhân hàng đầu của lỗi "dữ liệu của user A hiện cho user B". Hãy để state đó ở biến local của method hoặc ở bean scope {{request}}/{{prototype}} lấy qua provider, và dùng {{@Scope(proxyMode = ...)}} khi cần inject trực tiếp.`
},
{
  id: 'qz-spring-044',
  topic: 'spring', level: 'senior',
  multi: true,
  q: 'Bạn viết một class {{@Configuration}} và inject bean {{auditService}} vào field của chính nó rồi gọi từ trong method. Phát biểu nào đúng? (Chọn 2)',
  options: [
    'Class {{@Configuration}} được Spring bọc bằng một subclass CGLIB, nhờ đó gọi {{this.myBean()}} trả về đúng singleton đang được quản lý chứ không tạo bean mới mỗi lần',
    'Không nên inject bean nghiệp vụ vào field của class {{@Configuration}}: nó làm các bean bị tạo sớm, trước khi các BeanPostProcessor kịp chạy, dẫn tới bean thiếu proxy hoặc vòng phụ thuộc',
    'Class {{@Configuration}} luôn là bean thường, không bao giờ bị proxy',
    'Cách tốt nhất để dùng lại logic trong class cấu hình là tự gọi method cấu hình bằng {{this}} thay vì qua Spring'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: @Configuration bị CGLIB subclass nên this.myBean() vẫn đi qua lớp proxy đó; nhưng không nên inject bean nghiệp vụ vào field của class cấu hình vì nó tạo bean quá sớm.**

### Vì sao đúng
- **CGLIB proxy cho @Configuration**: để bảo đảm mỗi method {{@Bean}} chỉ tạo bean **một lần**, Spring bọc class cấu hình bằng một **subclass** (CGLIB) ghi đè các method {{@Bean}}. Trong subclass đó, method {{@Bean}} kiểm tra "bean đã tồn tại trong context chưa" rồi mới quyết định trả về instance cũ hay tạo mới. Vì vậy gọi {{this.myBean()}} từ method khác trong cùng class vẫn đi qua subclass và vẫn trả về đúng singleton (khác với self-invocation của bean thường).
- **Không inject bean nghiệp vụ vào field cấu hình**: class cấu hình được xử lý **rất sớm**. Nếu bạn {{@Autowired}} một bean nghiệp vụ vào field của nó, Spring phải tạo bean đó ngay để tiêm, tức là bean đó được tạo **trước** khi các BeanPostProcessor (AOP, @Transactional, @Async) sẵn sàng → bean có thể mất proxy, hoặc sinh vòng phụ thuộc. Thay vào đó hãy nhận bean làm **tham số của method @Bean**, hoặc dùng {{ObjectProvider}}.

### Vì sao các phương án còn lại sai
- **@Configuration luôn là bean thường**: chỉ khi khai báo {{@Configuration(proxyBeanMethods = false)}} để tắt proxy (thường dùng cho các class cấu hình thuần hàm, muốn nhẹ hơn).
- **Tự gọi this để dùng lại logic**: với method @Bean thì this là đúng, nhưng kết luận "cách tốt nhất là tự gọi this" không đúng cho mọi tình huống; logic dùng lại nên nằm ở service riêng, còn class cấu hình chỉ khai báo bean.

### Cách đúng
~~~java
@Configuration
class CacheConfig {
    @Bean
    MyCacheClient client(RedisTemplate<String, String> redis, ObjectProvider<Metrics> metrics) {
        return new MyCacheClient(redis, metrics.getIfAvailable());  // nhận qua tham số, không inject field
    }
}
~~~

> Senior tip: dấu hiệu "cấu hình bị tạo quá sớm" là log kiểu "Bean X is not eligible for getting processed by all BeanPostProcessors". Khi thấy nó, hãy bỏ field injection khỏi class @Configuration, hoặc cân nhắc tách phần logic ra @Component riêng.`
},
{
  id: 'qz-spring-045',
  topic: 'spring', level: 'senior',
  q: `Service có method {{importFile}} (mất 2 giây đọc file) rồi mới ghi DB bằng một câu INSERT, cả method đều {{@Transactional}}. Vấn đề nghiêm trọng nhất của cách viết này là gì?`,
  options: [
    'Giữ transaction mở trong lúc đọc file làm connection DB bị chiếm 2 giây; tải cao sẽ cạn HikariCP và request khác phải chờ lấy connection',
    '{{@Transactional}} làm method chậm hơn đáng kể vì phải bắt đầu transaction trước khi vào code',
    'Nên đổi sang {{REQUIRES_NEW}} cho {{importFile}} để nó không giữ connection lâu',
    'Đọc file xong mới ghi DB nên hai thao tác không cùng transaction, dữ liệu có thể lệch'
  ],
  answer: 0,
  explain: `**Đáp án đúng: transaction mở lâu chiếm connection; nên tách I/O ra khỏi transaction.**

### Vì sao đúng
- Transaction không phải "miễn phí về tài nguyên": khi một method {{@Transactional}} bắt đầu, Spring lấy một connection từ HikariCP và **giữ nó tới khi commit/rollback**. Connection là tài nguyên hữu hạn (mặc định {{maximumPoolSize = 10}}).
- Nếu transaction kéo dài 2 giây vì đọc file, mỗi request giữ 1 connection suốt 2 giây. Với 20 request đồng thời, pool 10 sẽ cạn ngay: các request còn lại xếp hàng chờ connection ({{connectionTimeout}} mặc định 30 giây rồi ném {{SQLTransientConnectionException}}). Đây là cách một tính năng "chỉ đọc file" làm sập cả API.
- Cách đúng: đọc/validate file **ngoài** transaction (biến local), chỉ bọc đoạn ghi DB trong một transaction ngắn:
~~~java
public void importFile(Path file) throws IOException {
    List<Row> rows = parse(Files.readAllBytes(file));   // không có connection nào bị giữ
    saveAll(rows);                                      // @Transactional, chỉ vài trăm ms
}
~~~
- Quy tắc: transaction nên tính bằng **mili giây**, chỉ chứa thao tác DB. Không gọi HTTP, không đọc file, không gửi email, không {{Thread.sleep}} bên trong {{@Transactional}}.

### Vì sao các phương án còn lại sai
- **@Transactional làm code chậm hơn đáng kể**: chi phí bắt đầu transaction là nhỏ (vài micro giây); vấn đề là **thời gian giữ connection**, không phải tốc độ chạy câu lệnh.
- **REQUIRES_NEW cho importFile**: {{REQUIRES_NEW}} tạo transaction thứ hai, vẫn giữ connection trong suốt 2 giây — thậm chí còn giữ **hai** connection nếu caller đã có transaction (xem qz-spring-027). Không giải quyết vấn đề.
- **Hai thao tác không cùng transaction**: sai, cả method đang nằm trong một transaction nên đọc và ghi vẫn cùng một đơn vị công việc (đọc file chỉ là I/O, không tham gia rollback).

> Senior tip: theo dõi metric {{hikaricp_connections_pending}} và {{hikaricp_connections_usage_seconds}}. Nếu pending cao mà DB vẫn rảnh, gần như chắc chắn có transaction dài do I/O hoặc gọi service ngoài nằm bên trong.`
},
{
  id: 'qz-spring-046',
  topic: 'spring', level: 'senior',
  q: 'Ứng dụng Spring Boot 3 (Spring Framework 6.2) không khai báo cấu hình gì thêm. Bean {{PaymentService}} có constructor nhận {{PaymentClient}} và cả {{PaymentService}} lẫn {{PaymentClient}} đều nhận nhau qua constructor. Khi khởi động thì sao?',
  options: [
    'Boot tự động bật lại {{spring.main.allow-circular-references=true}} nên ứng dụng chạy được',
    'Ứng dụng không khởi động được: constructor injection không thể phá vòng, Spring ném {{BeanCurrentlyInCreationException}} và Boot in báo cáo "The dependencies of some of the beans in the application context form a cycle"',
    'Spring tạo một instance thứ hai của một trong hai bean để phá vòng',
    'Ứng dụng khởi động được nhưng một trong hai bean là null'
  ],
  answer: 1,
  explain: `**Đáp án đúng: khởi động fail với lỗi vòng phụ thuộc.**

### Vì sao đúng
- Constructor injection nghĩa là dependency phải sẵn sàng **trước khi** object được tạo. Để tạo A cần B, để tạo B cần A → không có điểm bắt đầu. Đây là lý do constructor injection "fail fast": vòng phụ thuộc bị phát hiện ngay lúc khởi động, kèm sơ đồ chuỗi bean.
- Từ Spring Boot 2.6, vòng phụ thuộc **bị cấm mặc định** ({{spring.main.allow-circular-references=false}}), kể cả với field/setter injection (vốn Spring giải được bằng "early reference": tạo object A chưa xong, đưa tham chiếu sớm cho B, rồi hoàn thiện A sau). Bật lại cờ này chỉ là lùi về hành vi cũ, không phải cách sửa.
- Cách sửa đúng: tách phần dùng chung ra bean thứ ba, hoặc đảo chiều phụ thuộc bằng event ({{ApplicationEventPublisher}}), hoặc dùng {{@Lazy}} trên một tham số constructor như giải pháp tạm.

### Vì sao các phương án còn lại sai
- **Boot tự bật lại cờ**: Boot không tự bật; mặc định là chặn. Bạn phải tự đặt thuộc tính (và không nên).
- **Tạo instance thứ hai**: singleton không bao giờ được nhân đôi để phá vòng.
- **Một bean null**: Spring không bao giờ âm thầm inject null cho dependency bắt buộc.

### Cấu hình "chạy được" (không khuyến nghị)
~~~yaml
spring.main.allow-circular-references: true   # chỉ là băng keo, xem qz-spring-010
~~~

> Senior tip: khi phỏng vấn hỏi về vòng phụ thuộc, câu trả lời tốt nhất là "tôi coi nó là lỗi thiết kế, không phải lỗi cấu hình". Hãy chỉ ra hai class đang ôm cùng một trách nhiệm và đề xuất tách.`
},
{
  id: 'qz-spring-047',
  topic: 'spring', level: 'lead',
  multi: true,
  q: 'Bạn muốn chạy một đoạn logic ngay sau khi ứng dụng đã sẵn sàng nhận request (ví dụ warm cache từ DB). Những cách nào phù hợp? (Chọn 2)',
  options: [
    '{{@PostConstruct}} trên một bean được khởi tạo sớm',
    'Bean implements {{ApplicationRunner}} (hoặc {{CommandLineRunner}})',
    '{{@EventListener(ApplicationReadyEvent.class)}} trên một method',
    'Bắt đầu một thread mới ngay trong static initializer của class'
  ],
  answer: [1, 2],
  explain: `**Đáp án đúng: ApplicationRunner/CommandLineRunner và listener của ApplicationReadyEvent.**

### Vì sao đúng
- {{ApplicationRunner}}/{{CommandLineRunner}}: Boot gọi {{run()}} sau khi context đã refresh xong, ngay trước khi ứng dụng "báo đã sẵn sàng". Đây là chỗ tiêu chuẩn cho việc khởi tạo dữ liệu hay warm cache.
- {{ApplicationReadyEvent}}: sự kiện được phát **sau cùng** khi ứng dụng đã sẵn sàng (sau khi các runner chạy xong). Dùng {{@EventListener}} để xử lý; nếu cần transaction thì mở {{@Transactional}} bình thường — lúc này mọi proxy đã tồn tại.
- Cả hai đều chạy trên thread chính lúc khởi động. Nếu việc warm cache mất 30 giây, hãy cân nhắc chạy bất đồng bộ (có executor riêng) hoặc chuyển sang job nền, vì readiness probe của Kubernetes có thể fail trong lúc chờ.

### Vì sao các phương án còn lại sai
- **@PostConstruct**: chạy quá sớm. Lúc đó proxy AOP (transaction, async) còn chưa được tạo, các bean khác có thể chưa sẵn sàng, và connection pool có thể chưa "ấm". Gọi method {{@Transactional}} trong đó cũng không có transaction (self-invocation, xem qz-spring-009).
- **Thread trong static block**: không có context, không có transaction, không có cách báo lỗi gọn gàng; lỗi trong đó chỉ in ra log rồi mất. Khởi tạo hạ tầng không nên trốn trong static.

### Ví dụ
~~~java
@Component
class Warmup {
    private final PriceCache cache;
    Warmup(PriceCache cache) { this.cache = cache; }

    @EventListener(ApplicationReadyEvent.class)
    @Transactional(readOnly = true)
    public void warm() { cache.reload( findAllLatestPrices() ); }
}
~~~

> Senior tip: đặt timeout cho warm-up và log thời gian thực hiện. Nếu warm-up quá lâu, dùng {{management.endpoint.health.group.readiness}} hoặc tách probe để Kubernetes không đưa traffic vào pod chưa sẵn sàng.`
},
{
  id: 'qz-spring-048',
  topic: 'spring', level: 'senior',
  q: '{{OrderService.create()}} có {{@Transactional}}, bên trong publish {{OrderCreated}}. Bean {{AuditListener}} có hai method: {{onOrder}} ({{@EventListener}}) và {{onOrderTx}} ({{@TransactionalEventListener}}, không khai báo phase). Hỏi: nếu {{create()}} được gọi từ một method **không có** transaction thì điều gì xảy ra?',
  options: [
    '{{onOrder}} chạy đồng bộ ngay trong lúc publish; {{onOrderTx}} mặc định cũng chạy ngay vì nó là @EventListener',
    '{{onOrder}} không chạy vì không có transaction; {{onOrderTx}} chạy ngay',
    '{{onOrder}} chạy bình thường, còn {{onOrderTx}} bị bỏ qua hoàn toàn (im lặng) vì mặc định fallbackExecution = false',
    'Cả hai đều ném exception vì thiếu transaction'
  ],
  answer: 2,
  explain: `**Đáp án đúng: @EventListener vẫn chạy; @TransactionalEventListener bị bỏ qua im lặng vì fallbackExecution = false.**

### Vì sao đúng
- {{@EventListener}} là listener đồng bộ, đơn giản: method được gọi ngay tại thời điểm {{publishEvent}}, trên **cùng thread**, trong cùng transaction (nếu có). Nó không cần transaction, nên vẫn chạy bình thường.
- {{@TransactionalEventListener}} không gọi listener ngay. Nó đăng ký một {{TransactionSynchronization}} gắn với transaction hiện tại; phase mặc định là {{AFTER_COMMIT}}, nên listener chỉ chạy khi commit **thành công**. Nếu **không có** transaction nào, Spring không có gì để đăng ký, và mặc định {{fallbackExecution = false}} khiến listener **bị bỏ qua hoàn toàn** — không lỗi, không log, event biến mất. Đây là cái bẫy nguy hiểm nhất của cơ chế này.
- Sau commit, transaction đã kết thúc: nếu listener cần ghi DB, nó phải tự mở transaction mới ({{@Transactional(propagation = REQUIRES_NEW)}} hoặc để method có {{@Transactional}} trên một bean khác).

### Vì sao các phương án còn lại sai
- **onOrderTx chạy ngay vì là @EventListener**: nó là {{@TransactionalEventListener}}, không phải {{@EventListener}}; và kể cả có transaction thì nó cũng chờ tới sau commit.
- **onOrder không chạy khi không có transaction**: {{@EventListener}} không liên quan tới transaction.
- **Cả hai ném exception**: không có exception nào; listener bị bỏ qua là hành vi im lặng.

### Hai cái bẫy cần nhớ
~~~text
1. publish khi không có transaction  -> onOrderTx KHÔNG chạy (im lặng!)
2. AFTER_COMMIT + ghi DB          -> phải mở transaction mới, nếu không sẽ không được commit
~~~

> Senior tip: AFTER_COMMIT vẫn có khe hở: commit xong mà pod chết trước khi gửi mail thì event mất. Khi event bắt buộc phải tới nơi (thanh toán, tồn kho), dùng transactional outbox: ghi event vào bảng outbox trong cùng transaction, một relay đẩy sang broker (xem qz-spring-015).`
},
{
  id: 'qz-spring-049',
  topic: 'spring', level: 'lead',
  q: '{{CatalogService}} cần gọi chính method {{@Async}} của nó từ một method {{@Transactional}} khác trong cùng class, để việc index diễn ra sau khi transaction commit. Bạn đề xuất cách nào?',
  options: [
    'Đặt {{@Async}} lên method rồi gọi {{this.index()}} ở cuối method {{@Transactional}}',
    'Dùng {{TransactionSynchronizationManager.registerSynchronization(...)}} với {{afterCommit}} để gọi một bean khác có method {{@Async}} (hoặc gọi trong {{@TransactionalEventListener(AFTER_COMMIT)}})',
    'Đặt {{@Async}} lên **class** thay vì method, như vậy self-invocation sẽ được áp dụng',
    'Gọi {{this.index()}} ngay đầu method {{@Transactional}}, trước khi có exception nào'
  ],
  answer: 1,
  explain: `**Đáp án đúng: đăng ký callback afterCommit, và gọi executor/bean khác ở thời điểm đó.**

### Vì sao đúng
Cần đồng thời hai thứ:
1. **Thời điểm đúng**: công việc chỉ nên chạy sau khi commit (nếu không, thread async có thể đọc dữ liệu chưa commit hoặc đọc dữ liệu đã bị rollback).
2. **Proxy đúng**: {{@Async}} chỉ có tác dụng khi lời gọi đi qua proxy, tức là từ **bean khác**. Gọi {{this.index()}} là self-invocation, chạy đồng bộ trên thread của caller (xem qz-spring-035).

Cách làm:
~~~java
@Service
public class CatalogService {
    private final Indexer indexer;   // bean khác, có @Async

    @Transactional
    public void create(Catalog c) {
        catalogRepo.save(c);
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override public void afterCommit() { indexer.indexAsync(c.id()); }  // qua proxy
        });
    }
}
~~~
Hoặc gọn hơn: publish event và để listener dùng {{@TransactionalEventListener(phase = AFTER_COMMIT)}} + {{@Async}} trên method của listener (lúc đó listener là một bean riêng, nên proxy hoạt động).

### Vì sao các phương án còn lại sai
- **this.index() ở cuối method @Transactional**: chạy **trước** commit, và chạy đồng bộ — sai cả thời điểm lẫn cơ chế.
- **@Async trên class**: @Async vẫn là AOP dựa trên proxy; self-invocation vẫn bỏ qua proxy dù annotation đặt ở class. (Đặt trên class chỉ có nghĩa "mọi method public đều async", không thay đổi cách proxy hoạt động.)
- **Gọi đầu method**: chạy trước cả khi save, và vẫn là self-invocation.

> Senior tip: nếu thứ tự "commit rồi mới gửi" quan trọng, hãy nghĩ tới outbox: ghi một dòng công việc vào DB trong cùng transaction, một scheduler/Debezium đọc và đẩy đi. Callback afterCommit mất tác dụng nếu pod chết ngay sau commit — điều rất dễ xảy ra khi deploy.`
},
{
  id: 'qz-spring-050',
  topic: 'spring', level: 'lead',
  multi: true,
  q: 'Bạn thêm một starter mới vào ứng dụng Spring Boot 3 và một bean của bạn "biến mất" sau khi nâng cấp. Cách nào giúp chẩn đoán nhanh vì sao auto-configuration của starter không áp dụng (hoặc áp dụng sai)? (Chọn 2)',
  options: [
    'Chạy ứng dụng với {{--debug}} để xem Condition Evaluation Report (báo cáo điều kiện) và phần "Negative matches" giải thích vì sao từng auto-config bị loại',
    'Bật {{logging.level.org.springframework.boot.autoconfigure=DEBUG}} để thấy chi tiết điều kiện',
    'Xoá sạch {{target}} và build lại, vì mọi lỗi auto-config đều do file cũ',
    'Thêm {{@ComponentScan}} thủ công để quét lại package của starter'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: Condition Evaluation Report (--debug) và log DEBUG của package autoconfigure.**

### Vì sao đúng
- {{--debug}} (hoặc {{java -jar app.jar --debug}}) bật Condition Evaluation Report. Nó liệt kê từng auto-configuration kèm "Positive matches" (điều kiện thoả, bean đã được tạo) và "Negative matches" (điều kiện không thoả, kèm lý do cụ thể như "Did not find 'some.Class' on the classpath" hay "None of the beans matched").
- {{logging.level.org.springframework.boot.autoconfigure=DEBUG}} cho thông tin tương tự ngay trong log thường, hữu ích khi chạy trên Kubernetes (dễ hơn là phải thêm tham số khởi động).
- Với lỗi "bean của tôi biến mất", thường là do @ConditionalOnMissingBean của chính bạn (bạn đã tự khai báo bean trùng nên bean kia bị loại), hoặc do thiếu class/property. Báo cáo điều kiện chỉ thẳng nguyên nhân.

### Vì sao các phương án còn lại sai
- **Xoá target rồi build lại**: không phải nguyên nhân của lỗi auto-config (và cũng không chẩn đoán được gì).
- **Thêm @ComponentScan thủ công**: auto-configuration không nằm trong package của bạn, nó được nạp từ {{META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports}}. Quét lại package không giúp gì, còn có thể vô tình bật những thứ không mong muốn.

### Câu lệnh hữu ích
~~~bash
java -jar app.jar --debug | grep -A 3 "Negative matches" | head -50
~~~

> Senior tip: nếu bạn tự viết starter, hãy đặt tên class theo quy ước ({{XxxAutoConfiguration}}), khai báo trong file imports, và viết test {{ApplicationContextRunner}} để khẳng định bean được tạo khi có điều kiện và **không** được tạo khi thiếu — đây là cách duy nhất chắc chắn starter không "chết im lặng".`
},
{
  id: 'qz-spring-051',
  topic: 'spring', level: 'senior',
  q: '{{ReportService}} có hai dependency: {{JasperReportService}} đánh dấu {{@Lazy}} trên tham số constructor, và {{PdfRenderer}} (bean thường). Khi khởi động, điều gì xảy ra?',
  options: [
    'Cả hai bean đều được tạo ngay lúc khởi động như bình thường',
    'Bean được {{@Lazy}} nhận một proxy: nó chưa được tạo lúc khởi động, chỉ được tạo ở lần gọi method đầu tiên; còn {{PdfRenderer}} vẫn được tạo ngay',
    '{{@Lazy}} làm ứng dụng khởi động chậm hơn vì phải tạo proxy',
    '{{@Lazy}} chỉ có tác dụng trên {{@Bean}} method, không dùng trên tham số constructor'
  ],
  answer: 1,
  explain: `**Đáp án đúng: @Lazy trên tham số constructor khiến Spring inject một proxy; bean thật chỉ được tạo ở lần dùng đầu tiên.**

### Vì sao đúng
- {{@Lazy}} (Spring 4.3+ hỗ trợ trên tham số constructor) làm Spring không tạo bean đó lúc khởi động. Thay vào đó nó inject một **proxy** cùng kiểu; proxy sẽ gọi {{getBean}} và khởi tạo bean thật ở **lần gọi method đầu tiên** (hoặc lần truy cập field đầu tiên).
- Đây là công cụ chính thức để phá vòng phụ thuộc: một trong hai bean không cần tồn tại ngay, nên chuỗi "tạo A cần B, tạo B cần A" không còn là vòng.
- Giá trị khác: khởi động nhanh hơn, và nếu bean đó có lỗi cấu hình thì lỗi chỉ nổ ra khi thực sự dùng (đánh đổi: "fail fast" bị hoãn lại). Vì vậy {{@Lazy}} là giải pháp **cho vòng phụ thuộc**, không phải cách tăng tốc chung — nó làm chậm lần gọi đầu (và có thể gây "lần đầu request bị chậm" nếu khởi tạo nặng).
- {{@Lazy}} cũng dùng được trên {{@Bean}} method, trên field {{@Autowired}}, và trên {{@Configuration}} class.

### Vì sao các phương án còn lại sai
- **Cả hai tạo ngay**: chỉ đúng với bean không có @Lazy.
- **@Lazy làm khởi động chậm hơn vì tạo proxy**: tạo proxy là chi phí nhỏ; khởi động thường **nhanh hơn** vì không phải tạo bean.
- **Chỉ dùng trên @Bean method**: sai, @Lazy dùng được ở nhiều vị trí như trên.

### Lưu ý khi test
~~~java
@Lazy @Autowired private PaymentClient client;   // proxy, chưa khởi tạo
// client.doSomething();                           // lần gọi đầu -> bean thật được tạo
~~~

> Senior tip: đừng lạm dụng @Lazy để "chữa" mọi vấn đề khởi động. Nếu một bean @Lazy hoá ra luôn được dùng trong 5 phút đầu, bạn chỉ dời chi phí khởi tạo sang request của khách hàng. Vòng phụ thuộc thật sự thì nên tách bean hoặc dùng event.`
},
{
  id: 'qz-spring-901',
  topic: 'spring', level: 'senior',
  q: 'Một ứng dụng Spring Boot 3 (Spring 6.2) dùng field injection: {{@Autowired private OrderRepository repo;}}. Điều gì xảy ra nếu không có bean {{OrderRepository}} nào trong context?',
  options: [
    'Vẫn hoạt động bình thường, field nhận null và lỗi chỉ xuất hiện khi gọi method',
    'Spring tự tạo một instance {{OrderRepository}} rỗng để ứng dụng chạy được',
    'Field injection làm bean được tạo hai lần (một cho field, một cho class)',
    'Ứng dụng fail lúc khởi động với {{NoSuchBeanDefinitionException}} (bọc trong {{UnsatisfiedDependencyException}}), vì {{required = true}} là mặc định'
  ],
  answer: 3,
  explain: `**Đáp án đúng: fail lúc khởi động, vì @Autowired(required = true) là mặc định.**

### Vì sao đúng
- Mặc định {{@Autowired(required = true)}}: nếu không tìm thấy bean nào phù hợp, Spring ném {{NoSuchBeanDefinitionException}} (bọc trong {{UnsatisfiedDependencyException}}) và **chặn khởi động**. Đây là "fail fast": lỗi cấu hình nổ ra lúc boot, không phải lúc khách hàng gọi API.
- Muốn cho phép thiếu thì {{@Autowired(required = false)}} hoặc dùng {{Optional<T>}}/{{ObjectProvider<T>}} — nhưng khi đó bạn phải tự xử lý trường hợp null.
- Field injection vẫn chạy được, chỉ bất tiện: field không thể {{final}} (Spring set giá trị sau khi constructor chạy), unit test thuần phải dùng reflection hoặc {{@InjectMocks}}, và class dễ phình mà không ai để ý (không thấy dependency trong constructor).

### Vì sao các phương án còn lại sai
- **Field nhận null**: chỉ khi {{required = false}}; mặc định là fail.
- **Spring tự tạo instance rỗng**: Spring không bao giờ tự tạo bean không được khai báo.
- **Bean được tạo hai lần**: injection chỉ **tham chiếu** tới một bean đã tồn tại; số lần tạo bean do scope quyết định (singleton tạo một lần).

### So sánh nhanh
~~~java
// field injection: test phải dùng reflection
@Service class A { @Autowired private B b; }

// constructor injection: test bằng new, dependency final
@Service class A { private final B b; A(B b) { this.b = b; } }
~~~

> Senior tip: constructor injection là mặc định ngầm định của các dự án Spring hiện đại (Spring 4.3+ không cần @Autowired khi chỉ có một constructor). Khi review, một constructor dài 6–7 tham số là tín hiệu tách class.`
},
{
  id: 'qz-spring-902',
  topic: 'spring', level: 'mid',
  q: '{{PaymentService.applyRefund}} là method {{public}} có {{@Transactional}}, được gọi từ {{OrderController}} qua bean {{paymentService}} (đi qua proxy). Câu nào mô tả đúng thứ tự các bước Spring thực hiện?',
  options: [
    'Mở transaction → chạy method → commit/rollback; exception RuntimeException làm rollback, checked exception mặc định vẫn commit',
    'Chạy method trước, nếu có exception thì mở transaction rồi rollback',
    'Spring mở transaction khi bean được khởi tạo, không phải khi gọi method',
    'Spring commit trước khi method kết thúc để dữ liệu sẵn sàng cho các listener AFTER_COMMIT'
  ],
  answer: 0,
  explain: `**Đáp án đúng: mở transaction trước khi vào method, commit/rollback sau khi method trả về hoặc ném exception.**

### Vì sao đúng
Trình tự thực tế của một lời gọi {{@Transactional}} đi qua proxy:
~~~text
1. Proxy chặn lời gọi từ controller (đi qua bean paymentService)
2. TransactionInterceptor mở transaction: lấy connection từ pool, setAutoCommit(false)
3. Gọi method thật
   - nếu ném RuntimeException/Error  -> đánh dấu rollback, rollback khi ra khỏi method
   - nếu ném checked exception        -> mặc định vẫn COMMIT, rồi mới ném tiếp lên caller
   - nếu return bình thường           -> commit
4. Trả connection về pool, trả kết quả (hoặc ném exception) cho caller
~~~
Điểm quan trọng cho phỏng vấn: exception **không** tự động rollback như bạn nghĩ — mặc định chỉ unchecked. Đây là lý do câu qz-spring-007 và thuộc tính {{rollbackFor = Exception.class}} tồn tại.
Và vì transaction mở ở **proxy** (bên ngoài), mọi lời gọi {{this.method()}} đều không có bước 1–4: đó là self-invocation (qz-spring-021, qz-spring-036).

### Vì sao các phương án còn lại sai
- **Chạy method trước rồi mới mở transaction**: bất khả thi; transaction phải tồn tại trước khi câu SQL đầu tiên chạy.
- **Mở transaction lúc bean khởi tạo**: transaction gắn với **lời gọi method** (thread hiện tại), không phải với vòng đời bean.
- **Commit trước khi method kết thúc để listener chạy**: ngược lại, AFTER_COMMIT chạy **sau** commit, tức sau khi method đã kết thúc.

> Senior tip: đặt một log ở đầu và cuối method có @Transactional, so với log trong một {{TransactionSynchronization.beforeCommit/afterCommit}}: bạn sẽ thấy rõ thứ tự này. Đây là bài kiểm tra nhỏ nhưng rất hiệu quả để chứng minh bạn hiểu proxy chứ không chỉ học thuộc annotation.`
},

{
  id: 'qz-spring-066',
  topic: 'spring', level: 'senior',
  q: `{{OrderService.create()}} có {{@Transactional}}. Bên trong gọi bean khác {{NotificationService.send()}} có {{@Transactional(propagation = Propagation.NOT_SUPPORTED)}}. {{send()}} ghi một dòng vào bảng {{notification}} rồi return. Sau đó {{create()}} ném {{RuntimeException}}.
~~~java
@Transactional
public void create(Order o) {
    orderRepo.save(o);
    notificationService.send(o);   // NOT_SUPPORTED
    throw new RuntimeException("tồn kho lỗi");
}
~~~
Dòng notification có còn trong database sau khi create() rollback không?`,
  options: [
    'Còn: NOT_SUPPORTED treo transaction của create(), send() chạy không có transaction bao quanh, mỗi lệnh ghi tự commit',
    'Không: send() tham gia transaction của create() nên bị rollback theo',
    'Không: NOT_SUPPORTED tạo transaction mới nhưng đánh dấu rollback-only',
    'Ném exception vì NOT_SUPPORTED không được phép khi đã có transaction'
  ],
  answer: 0,
  explain: `**Đáp án đúng: dòng notification vẫn còn.**

### NOT_SUPPORTED nghĩa là gì
NOT_SUPPORTED = "thực thi **không có** transaction". Nếu đang có transaction, Spring **treo** nó: gỡ resource khỏi thread, giữ nguyên connection để dùng lại sau, chạy method trong chế độ không transaction, rồi gắn lại transaction cũ khi xong. Mỗi lời gọi repository trong send() vì thế chạy trong transaction riêng của nó (hoặc autocommit) và **commit ngay**.

### Vì sao khác REQUIRES_NEW và NEVER
- {{REQUIRES_NEW}}: mở transaction **mới**, đảm bảo atomic cho toàn bộ send(); nếu lỗi giữa send() thì rollback toàn bộ phần việc của send().
- {{NOT_SUPPORTED}}: **không** có transaction nào; nếu send() ghi 3 bảng rồi lỗi ở bảng thứ 3, hai bảng đầu vẫn còn. Không có tính nguyên tử.
- {{NEVER}}: giống "không transaction", nhưng nếu **đã có** transaction thì ném exception. NOT_SUPPORTED thì treo và tiếp tục.

### Khi nào dùng
- Gửi thông báo/log/audit không được phép làm hỏng nghiệp vụ chính.
- Gọi dịch vụ ngoài (HTTP, email) mà không muốn giữ transaction DB mở.
Nhưng nếu send() cần nhiều lệnh DB phải thành công cùng nhau, NOT_SUPPORTED là sai — khi đó dùng REQUIRES_NEW.

### Cạm bẫy
NOT_SUPPORTED chỉ treo transaction ở mức Spring; connection của create() vẫn bị giữ, nên pool vẫn tốn 1 connection. Nếu send() gọi dịch vụ chậm, transaction cha vẫn mở suốt thời gian đó → giữ lock và connection lâu, dễ nghẽn pool.

### Trả lời phỏng vấn
"NOT_SUPPORTED chạy không transaction và treo transaction đang mở. Nó phù hợp cho việc phụ như gửi thông báo, nhưng không đảm bảo atomic cho phần việc đó. Nếu cần atomic độc lập thì dùng REQUIRES_NEW; nếu cần cấm gọi ngoài transaction thì dùng NEVER."

### Vì sao các phương án còn lại sai
- **Tham gia transaction cha**: đó là REQUIRED/SUPPORTS, không phải NOT_SUPPORTED.
- **Tạo transaction mới nhưng rollback-only**: mô tả sai; NOT_SUPPORTED không tạo transaction mới.
- **Ném exception**: chỉ NEVER mới ném khi đã có transaction.`
},
{
  id: 'qz-spring-067',
  topic: 'spring', level: 'senior',
  q: `Một method cần **ba ranh giới transaction độc lập**: bước 1 commit, bước 2 commit, bước 3 commit; nếu bước 3 lỗi thì bước 1 và 2 vẫn giữ. Cách nào đúng?
~~~java
public void importAll(List<Row> rows) {
    // cần 3 transaction riêng
}
~~~`,
  options: [
    'Đặt @Transactional lên method rồi gọi this.step2(), this.step3(): mỗi method có transaction riêng',
    'Dùng TransactionTemplate với PROPAGATION_REQUIRES_NEW cho từng bước (hoặc tách thành 3 bean riêng gọi qua proxy)',
    'Đặt @Transactional lên cả 3 method rồi gọi this.step1(): Spring sẽ tạo 3 transaction',
    'Đặt @Transactional(readOnly = false) là đủ để có nhiều transaction'
  ],
  answer: 1,
  explain: `**Đáp án đúng: dùng TransactionTemplate (hoặc tách bean riêng).**

### Vì sao @Transactional không đủ
{{@Transactional}} trên một method tạo **đúng một** transaction bao quanh toàn bộ method. Mọi lời gọi bên trong (kể cả method có @Transactional khác) đều tham gia transaction đó nếu propagation là REQUIRED. Bạn không thể "commit giữa method" rồi tiếp tục nếu lỗi xảy ra sau. Thêm nữa, gọi {{this.step2()}} là self-invocation → proxy bị bỏ qua → @Transactional của step2 không có tác dụng.

### TransactionTemplate
~~~java
@Service
public class ImportService {
    private final TransactionTemplate tx;   // Boot tự tạo bean nếu có PlatformTransactionManager

    public void importAll(List<Row> rows) {
        for (Row r : rows) {
            tx.execute(status -> {
                repo.save(r);
                return null;
            });   // commit (hoặc rollback) ngay sau mỗi lần execute
        }
    }
}
~~~
Mỗi {{execute}} là một ranh giới transaction riêng. Nếu {{repo.save}} ném RuntimeException, TransactionTemplate rollback phần việc trong execute đó rồi ném exception; bạn có thể bắt và đi tiếp với row kế tiếp.

### Cách khác
- Tách 3 bean, mỗi bean một method @Transactional(REQUIRED), gọi qua proxy của bean khác. Mỗi lời gọi là một transaction riêng.
- Hoặc dùng {{TransactionTemplate}} với {{PROPAGATION_REQUIRES_NEW}} nếu cần transaction độc lập thực sự (connection riêng).

### Khi nào nên dùng
- Import/xử lý hàng loạt, mỗi phần tử là một đơn vị công việc.
- Cần retry từng phần, cần biết chính xác phần nào thành công.
- Cần transaction ở tầng service mà không muốn rải annotation.
Nhược điểm: code dài hơn, phải tự xử lý exception, dễ quên rollback nếu dùng lambda trả về.

### Trả lời phỏng vấn
"@Transactional chỉ tạo một ranh giới cho cả method, nên nhiều commit trong một method phải dùng TransactionTemplate hoặc tách bean. Tôi thường dùng TransactionTemplate cho import hàng loạt để mỗi dòng là một transaction: lỗi dòng nào thì dòng đó rollback, các dòng khác vẫn vào."

### Vì sao các phương án còn lại sai
- **this.step2() với @Transactional**: self-invocation, advice không chạy.
- **@Transactional trên cả 3 method rồi gọi this**: vẫn chỉ có một transaction của method cha; các lời gọi this không tạo transaction mới.
- **readOnly = false**: chỉ là cờ, không tạo thêm transaction.`
},
{
  id: 'qz-spring-068',
  topic: 'spring', level: 'senior',
  q: `{{OrderService.create()}} có {{@Transactional}}: insert order, rồi ném công việc sang thread pool {{taskExecutor.submit(() -> auditService.save(id))}}. Thread mới có tham gia transaction của {{create()}} không?
~~~java
@Transactional
public void create(Order o) {
    orderRepo.save(o);
    taskExecutor.submit(() -> auditService.save(o.getId()));
}
~~~`,
  options: [
    'Có, transaction được chia sẻ cho mọi thread trong cùng executor',
    'Không: transaction gắn với thread hiện tại qua ThreadLocal; thread mới không có transaction, và có thể chạy trước khi create() commit',
    'Có, nếu dùng @Async thay vì executor.submit',
    'Có, nếu executor là ThreadPoolTaskExecutor'
  ],
  answer: 1,
  explain: `**Đáp án đúng: không, transaction không lan sang thread khác.**

### Transaction gắn với thread
Spring quản lý transaction bằng {{TransactionSynchronizationManager}}, dùng {{ThreadLocal}} để lưu connection và trạng thái transaction. Thread mới không có ThreadLocal đó → không có transaction. Đây không phải giới hạn riêng của Spring: JDBC connection, Hibernate Session, Security context, MDC (traceId) đều là thread-bound.

### Hai hậu quả
1. **Không thấy dữ liệu chưa commit**: thread mới có thể đọc DB trước khi create() commit → không thấy order (với READ_COMMITTED thì chắc chắn không thấy).
2. **Không rollback theo**: nếu create() rollback, audit vẫn chạy và ghi "đã tạo đơn" — dữ liệu sai. Nếu audit chạy trước khi commit và đọc lại, nó thấy "không có đơn".

### Cách đúng
- Dùng {{@TransactionalEventListener(phase = AFTER_COMMIT)}} hoặc {{TransactionSynchronizationManager.registerSynchronization(...).afterCommit}} để chỉ chạy sau khi commit.
- Dùng {{TransactionTemplate}} với REQUIRES_NEW nếu công việc nền cần transaction riêng.
- Nếu cần lan context sang thread khác, dùng {{TaskDecorator}} (hoặc thư viện context propagation) — nhưng transaction thì không nên "lan", vì nó là tài nguyên gắn với một connection.

### Trả lời phỏng vấn
"Transaction là thread-bound, nên @Async hay executor.submit không tham gia transaction của caller. Tôi dùng AFTER_COMMIT hoặc TransactionTemplate REQUIRES_NEW cho việc nền, để tránh đọc dữ liệu chưa commit và tránh audit khi nghiệp vụ rollback."

### Vì sao các phương án còn lại sai
- **Chia sẻ cho mọi thread**: transaction gắn với một thread và một connection, không chia sẻ.
- **@Async thì có**: @Async cũng chạy trên thread khác, vẫn không có transaction; nếu gọi this.asyncMethod() thì còn không cả async.
- **ThreadPoolTaskExecutor thì có**: executor chỉ là thread pool, không liên quan tới transaction.`
},
{
  id: 'qz-spring-069',
  topic: 'spring', level: 'lead',
  q: `Trong ứng dụng web, bean {{UserContext}} khai báo {{@SessionScope}} (mỗi session một instance) và được inject vào controller singleton. Hai người dùng A và B đăng nhập đồng thời. Phát biểu nào đúng? (Chọn 2)
~~~java
@Component
@SessionScope   // tương đương @Scope("session") với proxyMode = TARGET_CLASS
public class UserContext {
    private String userId;
    // getter/setter
}

@RestController
public class ProfileController {
    private final UserContext ctx;   // inject vào singleton
    ...
}
~~~`,
  multi: true,
  options: [
    'Mỗi session có một instance UserContext riêng; controller giữ scoped proxy, mỗi lời gọi phân giải theo session của request hiện tại',
    'Controller là singleton nên cả A và B dùng chung một instance UserContext',
    'Nếu dùng @Scope("session") với proxyMode mặc định NO rồi inject vào singleton, ứng dụng fail lúc khởi động; cần @SessionScope hoặc proxyMode = TARGET_CLASS',
    'Session scope hoạt động bình thường trong @Scheduled thread vì Spring tự tạo session'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: mỗi session một instance, và phải dùng scoped proxy.**

### Session scope là gì
{{session}} scope: một instance cho mỗi {{HttpSession}} — một phiên làm việc của trình duyệt, nhận diện bằng cookie JSESSIONID. Khi user A đăng nhập, session A có UserContext riêng; user B có instance khác. Dữ liệu không lẫn.

### Vì sao cần proxy
Controller là singleton, chỉ được tạo một lần. Nếu Spring inject thẳng instance session vào field, nó phải chọn một session tại thời điểm khởi động — vô nghĩa. Vì vậy Spring inject một **scoped proxy**: object cùng kiểu, mọi method ủy quyền cho instance thật của session hiện tại. Proxy phân giải theo {{RequestContextHolder}} và session gắn với thread.

### Cạm bẫy proxyMode
{{@Scope}} có {{proxyMode}} mặc định là {{NO}}. Nếu bạn viết {{@Scope("session")}} rồi inject vào singleton, lúc khởi động Spring sẽ cố tạo bean session (không có session nào) và ném lỗi kiểu "Scope 'session' is not active for the current thread; consider defining a scoped proxy". Cách đúng:
- Dùng {{@SessionScope}} (meta-annotation, đã đặt sẵn TARGET_CLASS).
- Hoặc {{@Scope(value = "session", proxyMode = ScopedProxyMode.TARGET_CLASS)}}.
- Hoặc dùng {{ObjectProvider<UserContext>}} / {{@Lookup}}.

### Cạm bẫy thread
Scoped proxy dựa vào ThreadLocal. Nếu gọi {{ctx.getUserId()}} từ thread khác (ví dụ @Async, executor), sẽ không có session → ném lỗi (giống request scope). Session không "lan" sang thread mới.

### Trả lời phỏng vấn
"Session scope tạo một instance mỗi HttpSession. Inject vào singleton phải dùng scoped proxy (@SessionScope hoặc proxyMode TARGET_CLASS), nếu không sẽ fail lúc khởi động. Proxy phân giải theo request hiện tại, nên gọi từ thread không có session sẽ lỗi."

### Vì sao các phương án còn lại sai
- **Dùng chung một instance**: đó là hành vi của singleton; scoped proxy đảm bảo mỗi session có instance riêng.
- **Hoạt động trong @Scheduled**: không có session/request context trong thread scheduled; scoped proxy sẽ ném IllegalStateException.`
},
{
  id: 'qz-spring-070',
  topic: 'spring', level: 'senior',
  q: `Bean {{ReportData}} có {{@Scope("prototype")}} và method {{@PreDestroy public void close()}}. Bean này được inject vào singleton {{ReportService}} và dùng trong nhiều request. Khi ứng dụng tắt, {{close()}} có được gọi không?`,
  options: [
    'Có, Spring gọi @PreDestroy cho mọi bean đã tạo, kể cả instance prototype khi request kết thúc và không cần quản lý lại.',
    'Không: Spring không giữ tham chiếu tới các instance prototype đã tạo, nên không gọi destroy callback cho chúng; phải tự đóng resource',
    'Không: inject vào singleton không làm container theo dõi vòng đời prototype; singleton chỉ nắm một instance, phần còn lại không có callback hủy.',
    'Không: @Bean(destroyMethod) chỉ áp dụng cho bean container quản lý (singleton), không làm prototype có callback hủy.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: không được gọi.**

### Vì sao
Với singleton, container giữ instance trong registry và gọi {{@PreDestroy}}/{{DisposableBean.destroy()}}/destroy-method khi đóng context. Với {{prototype}}, container tạo instance, giao cho bạn, rồi **không giữ tham chiếu** — nó không biết còn bao nhiêu instance, cũng không biết khi nào bạn dùng xong. Vì vậy không có "thời điểm hủy" để gọi callback.

### Hậu quả
Nếu ReportData giữ resource (FileChannel, InputStream, thread pool, kết nối tự tạo), việc không đóng gây **leak**: file lock không nhả, thread không dừng, heap tăng dần. Triệu chứng trên production: sau vài ngày app chậm dần, "Too many open files", hoặc không deploy được vì file bị lock.

### Cách xử lý
- Nếu instance được tạo trong method: dùng try-with-resources (nếu class implement AutoCloseable).
- Nếu cần container quản lý: dùng {{@Bean(destroyMethod = "close")}} cho bean **singleton**, hoặc dùng {{ObjectProvider}} và tự đóng sau khi dùng.
- Nếu dùng prototype cho state tạm, đừng giữ resource; đóng ngay trong method.

### Trả lời phỏng vấn
"Prototype không được container theo dõi vòng đời, nên @PreDestroy không chạy. Tôi tránh giữ resource trong prototype; nếu cần thì dùng try-with-resources hoặc @Bean(destroyMethod) với singleton."

### Vì sao các phương án còn lại sai
- **Có cho mọi bean**: chỉ singleton (và các scope do container quản lý) mới có destroy callback.
- **Chỉ khi inject vào singleton**: inject vào singleton không làm container giữ instance prototype; singleton giữ một instance, các instance khác vẫn không được theo dõi.
- **@Bean(destroyMethod)**: destroyMethod áp dụng cho bean do container tạo và quản lý (singleton); không cứu được prototype.`
},
{
  id: 'qz-spring-071',
  topic: 'spring', level: 'senior',
  q: `Hai auto-configuration của thư viện:
~~~java
@AutoConfiguration
public class FooAutoConfiguration {
    @Bean
    @ConditionalOnMissingBean
    public Foo foo() { return new Foo(); }
}

@AutoConfiguration
public class BarAutoConfiguration {
    @Bean
    public Bar bar(Foo foo) { return new Bar(foo); }   // Bar cần Foo
}
~~~
{{BarAutoConfiguration}} được Spring xử lý **trước** {{FooAutoConfiguration}}. Ứng dụng khởi động thế nào?`,
  options: [
    'Bình thường: Spring tự sắp thứ tự theo tên class, không theo quan hệ phụ thuộc.',
    'Foo được tạo ngay vì @ConditionalOnMissingBean kiểm tra bean đã tồn tại chưa trước khi tạo.',
    'Bar nhận foo = null vì container không báo lỗi thiếu bean khi xử lý Bar trước Foo.',
    'Ném UnsatisfiedDependencyException vì lúc tạo Bar, bean Foo chưa được đăng ký'
  ],
  answer: 3,
  explain: `**Đáp án đúng: ném lỗi vì Bar được xử lý trước khi Foo tồn tại.**

### Auto-configuration được xử lý theo thứ tự
Auto-config không tự "thông minh" theo tên hay theo quan hệ phụ thuộc. Nó được sắp theo:
1. {{@AutoConfigureBefore}} / {{@AutoConfigureAfter}} giữa các auto-config.
2. Thứ tự khai báo trong file {{AutoConfiguration.imports}} (chỉ là mặc định khi không có annotation).
3. {{@DependsOn}} cho bean.

Nếu Bar được xử lý trước Foo, lúc Bar đăng ký {{bar(Foo foo)}}, container chưa có bean definition Foo → {{NoSuchBeanDefinitionException}}, bọc trong {{UnsatisfiedDependencyException}}, ứng dụng fail lúc khởi động.

### Cách sửa
~~~java
@AutoConfiguration
@AutoConfigureAfter(FooAutoConfiguration.class)
public class BarAutoConfiguration {
    @Bean
    public Bar bar(Foo foo) { return new Bar(foo); }
}
~~~
{{@AutoConfigureAfter}} nói "hãy xử lý tôi sau FooAutoConfiguration". Nếu A khai báo after B còn B khai báo after A, Spring báo lỗi vòng lặp.

### Vì sao @ConditionalOnMissingBean không cứu
Điều kiện chỉ quyết định "có tạo bean hay không" khi auto-config được xử lý; nó không hoãn việc tạo Bar. Bar vẫn cần Foo tại thời điểm nó được xử lý.

### Khi nào gặp
Thường khi viết starter: thư viện A cung cấp hạ tầng (Foo), thư viện B cung cấp tính năng dùng Foo. Nếu người dùng thêm cả hai, thứ tự trong file imports quyết định; starter B phải khai báo @AutoConfigureAfter(A).

### Trả lời phỏng vấn
"Auto-config không tự sắp theo phụ thuộc. Tôi dùng @AutoConfigureAfter/@AutoConfigureBefore để đảm bảo bean nền được tạo trước, nếu không sẽ gặp UnsatisfiedDependencyException lúc khởi động."

### Vì sao các phương án còn lại sai
- **Tự sắp theo tên**: không có cơ chế đó; thứ tự do annotation/import quyết định.
- **@ConditionalOnMissingBean tạo Foo ngay**: nó không tạo Foo sớm hơn, chỉ bỏ qua nếu đã có.
- **foo = null**: Spring không inject null cho dependency bắt buộc; constructor injection sẽ fail.`
},
{
  id: 'qz-spring-072',
  topic: 'spring', level: 'senior',
  q: `Auto-configuration của thư viện khai báo:
~~~java
@AutoConfiguration
public class MyCacheAutoConfiguration {
    @Bean
    @ConditionalOnMissingBean(CacheManager.class)
    public CacheManager cacheManager() { return new SimpleCacheManager(); }
}
~~~
Ứng dụng lại có một {{@Configuration}} thông thường khai báo {{@Bean CacheManager appCache()}}. Vì sao bean của ứng dụng thắng và auto-configuration "lùi lại"?
~~~java
@Configuration
public class AppConfig {
    @Bean
    public CacheManager appCache() { return new CustomCacheManager(); }
}
~~~`,
  options: [
    'Vì Spring ưu tiên bean có tên bắt đầu bằng "app", nên appCache được chọn thay bean mặc định của auto-config.',
    'Vì @ConditionalOnMissingBean được đánh giá trước mọi cấu hình của người dùng, nên auto-config tạo bean trước.',
    'Vì auto-configuration được xử lý sau cấu hình của người dùng; khi điều kiện được đánh giá, bean của ứng dụng đã tồn tại',
    'Vì @ConditionalOnMissingBean chỉ xét các @Bean được khai báo trong cùng class cấu hình, không quét toàn bộ context.'
  ],
  answer: 2,
  explain: `**Đáp án đúng: auto-configuration được xử lý sau cấu hình người dùng, nên điều kiện "thiếu bean" đã không còn đúng khi auto-config được xét.**

### @ConditionalOnMissingBean làm gì
Đây là **điều kiện** (condition): chỉ tạo bean nếu trong context **chưa có** bean nào cùng kiểu (mặc định xét theo type, không theo tên). Nó là cách để thư viện nói "tôi cung cấp giá trị mặc định, nhưng nếu ứng dụng đã tự khai báo thì tôi không chen vào".

### Vì sao thứ tự đảm bảo điều đó
Spring nạp cấu hình theo hai lớp:
1. Trước tiên, {{ConfigurationClassPostProcessor}} xử lý các class {{@Configuration}} của người dùng (kể cả @Bean methods) và đăng ký bean definition.
2. Sau đó mới xử lý auto-configuration (thông qua {{AutoConfigurationImportSelector}}), với thứ tự được điều chỉnh bởi {{@AutoConfigureBefore}}/{{@AutoConfigureAfter}}.

Vì vậy khi auto-config chạy, bean {{appCache}} đã nằm trong registry → điều kiện false → auto-config không tạo bean thứ hai. Kết quả: chỉ một CacheManager, và đó là bean của bạn.

### Cạm bẫy
- @ConditionalOnMissingBean chỉ đáng tin trong **auto-configuration**. Nếu bạn đặt nó trong một @Configuration thường mà class đó được xử lý **trước** một @Configuration khác khai báo cùng kiểu, điều kiện sẽ đúng (chưa có bean) và bạn vô tình tạo bean trùng.
- Nó xét theo **type**, không theo tên. Hai bean cùng type khác tên vẫn bị coi là "đã có".
- {{@AutoConfigureBefore}}/{{@AutoConfigureAfter}} chỉ sắp thứ tự giữa các auto-config với nhau, không đổi quan hệ "user config trước, auto-config sau".

### Trả lời phỏng vấn
"@ConditionalOnMissingBean là cơ chế để auto-config lùi bước. Nó hoạt động được vì auto-configuration được xử lý sau cấu hình người dùng. Tôi chỉ tin dùng nó trong auto-config; trong code nghiệp vụ thì khai báo bean tường minh để tránh phụ thuộc thứ tự."

### Vì sao các phương án còn lại sai
- **Ưu tiên tên "app"**: Spring không ưu tiên theo tiền tố tên bean; điều kiện xét theo type.
- **Đánh giá trước cấu hình người dùng**: ngược thứ tự thật; nếu trước thì auto-config đã tạo bean và ứng dụng không ghi đè được.
- **Chỉ xét cùng class**: @ConditionalOnMissingBean quét toàn bộ bean definition đã đăng ký, không giới hạn trong class.`
},
{
  id: 'qz-spring-073',
  topic: 'spring', level: 'senior',
  q: `Bạn viết một thư viện nội bộ và muốn Spring Boot 3 tự động nạp cấu hình của nó (auto-configuration). Cách đăng ký nào đúng?`,
  options: [
    'Khai báo trong META-INF/spring.factories với key org.springframework.boot.autoconfigure.EnableAutoConfiguration',
    'Khai báo tên class trong META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports, mỗi dòng một tên đầy đủ',
    'Đánh dấu class bằng @Configuration và đặt nó trong package org.springframework.boot.autoconfigure',
    'Cả hai cách META-INF/spring.factories và AutoConfiguration.imports đều được Boot 3 chấp nhận'
  ],
  answer: 1,
  explain: `**Đáp án đúng: file AutoConfiguration.imports.**

### Vì sao đổi
Trước Spring Boot 2.7, auto-configuration được đăng ký trong {{META-INF/spring.factories}} với key {{org.springframework.boot.autoconfigure.EnableAutoConfiguration}}. Cách này chậm và khó phân tích (phải đọc cả file, parse properties). Từ Boot 2.7 nó bị đánh dấu deprecated, và **Boot 3.0 loại bỏ hoàn toàn** với auto-configuration. Thay bằng một file text:

~~~text
# META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports
com.acme.cache.MyCacheAutoConfiguration
com.acme.cache.MetricsAutoConfiguration
~~~

Mỗi dòng là một tên class đầy đủ (fully-qualified name), có thể có dòng trống và dòng chú thích bắt đầu bằng {{#}}.

### Nên viết auto-config như thế nào
~~~java
@AutoConfiguration
@ConditionalOnClass(CacheManager.class)
@EnableConfigurationProperties(MyCacheProperties.class)
public class MyCacheAutoConfiguration {
    @Bean
    @ConditionalOnMissingBean
    public CacheManager cacheManager(MyCacheProperties props) { ... }
}
~~~
{{@AutoConfiguration}} là phiên bản chuyên dụng của {{@Configuration}} ({{proxyBeanMethods = false}}), kèm {{@AutoConfigureBefore}}/{{@AutoConfigureAfter}} để sắp thứ tự. Luôn dùng {{@ConditionalOnMissingBean}} cho bean mặc định để ứng dụng ghi đè được.

### spring.factories còn dùng không?
Còn, nhưng **không** cho auto-configuration. Nó vẫn được dùng cho các extension point khác như {{EnvironmentPostProcessor}}, {{ApplicationContextInitializer}}, {{FailureAnalyzer}}.

### Trả lời phỏng vấn
"Boot 3 bỏ spring.factories cho auto-config, chuyển sang AutoConfiguration.imports. Tôi viết auto-config bằng @AutoConfiguration, thêm điều kiện @ConditionalOnClass và @ConditionalOnMissingBean, rồi test bằng ApplicationContextRunner."

### Vì sao các phương án còn lại sai
- **spring.factories với key EnableAutoConfiguration**: đã bị loại bỏ ở Boot 3.0, không còn hiệu lực.
- **Đặt class trong package org.springframework.boot.autoconfigure**: package không quyết định việc nạp; không có file imports thì class không bao giờ được xử lý.
- **Cả hai đều được**: chỉ AutoConfiguration.imports có hiệu lực cho auto-configuration.`
},
{
  id: 'qz-spring-074',
  topic: 'spring', level: 'senior',
  q: `Ứng dụng Boot 2.7 có {{spring.redis.host: 10.0.0.5}} trong application.yml. Sau khi nâng lên Boot 3.2, ứng dụng vẫn khởi động nhưng lại kết nối {{localhost:6379}} và fail. Vì sao?`,
  options: [
    'Boot 3 đổi prefix thành {{spring.data.redis.*}}; {{spring.redis.*}} không còn được bind nên bị bỏ qua im lặng, giá trị mặc định là localhost',
    'Boot 3 bỏ hoàn toàn Redis, nên bạn phải tự viết cấu hình kết nối và không còn dùng spring-boot-starter-data-redis để quản lý.',
    'Thuộc tính phải viết {{redis.host}} (không có prefix) mới đọc được, và Spring sẽ báo lỗi thuộc tính không biết khi khởi động.',
    'Thuộc tính chỉ đọc được từ file .properties, không đọc từ .yml, nên ứng dụng sẽ bỏ qua giá trị đó và dùng mặc định localhost:6379.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: prefix đã đổi thành spring.data.redis.*, property cũ bị bỏ qua.**

### Chuyện gì xảy ra
Từ Spring Boot 3.0, các thuộc tính Redis chuyển từ {{spring.redis.*}} sang {{spring.data.redis.*}} (đồng bộ với MongoDB, Elasticsearch...). Nếu bạn giữ {{spring.redis.host}}, không có @ConfigurationProperties nào bind prefix đó → giá trị bị **bỏ qua im lặng** (unknown property). Redis auto-configuration dùng giá trị mặc định {{localhost:6379}} → kết nối sai.

### Vì sao "im lặng"
Đây là điểm nguy hiểm: Spring không fail khi gặp property lạ. Nếu bạn dùng {{@ConfigurationProperties(ignoreUnknownFields = false)}} cho class của mình thì sẽ báo lỗi, nhưng các property lõi của Boot không hoạt động như vậy. Vì thế lỗi chỉ lộ ra khi app cố kết nối Redis và nhận {{Connection refused}}.

### Cách phòng ngừa
- Đọc release notes / migration guide khi nâng major version.
- Dùng IDE autocomplete: gõ {{spring.data.redis.}} trong application.yml sẽ thấy danh sách property hợp lệ (dựa trên spring-configuration-metadata.json).
- Chạy app với profile test và kiểm tra log kết nối.
- Đặt {{spring.data.redis.timeout}} hợp lý để fail nhanh thay vì treo.

### Trả lời phỏng vấn
"Boot 3 đổi spring.redis.* thành spring.data.redis.*. Property cũ không bind nên bị bỏ qua, app dùng localhost và lỗi chỉ lộ lúc kết nối. Tôi luôn kiểm tra migration guide và dùng IDE autocomplete sau khi nâng major."

### Vì sao các phương án còn lại sai
- **Bỏ Redis**: sai, Redis vẫn được hỗ trợ (spring-boot-starter-data-redis).
- **redis.host không prefix**: không có @ConfigurationProperties nào bind như vậy.
- **Chỉ đọc .properties**: Boot đọc cả .properties và .yml; vấn đề là prefix, không phải định dạng.`
},
{
  id: 'qz-spring-075',
  topic: 'spring', level: 'senior',
  q: `Bạn muốn theo dõi hai thứ trong ứng dụng Spring Boot 3: (a) số đơn hàng tạo thành công, (b) thời gian trung bình mỗi lần gọi {{PricingClient.quote()}}. Cách nào đúng với Micrometer?
~~~java
@Service
public class OrderService {
    private final MeterRegistry registry;
    private final PricingClient pricing;
    ...
}
~~~`,
  options: [
    'Dùng MeterRegistry: Counter.builder("order.created").tag("status","success").register(registry).increment() để đếm đơn, và Timer.builder("pricing.quote").register(registry).record(() -> pricing.quote()) để đo thời gian.',
    'Dùng System.currentTimeMillis() rồi log ra file, sau đó viết script tính trung bình — nhưng không có histogram, percentile, tag, hay dashboard, và rất khó so sánh qua thời gian, không tạo được biểu đồ nào.',
    'Chỉ cần annotation @Counted của Spring Boot là có metric, không cần MeterRegistry — nhưng @Counted của Micrometer vẫn cần aspect và registry để hoạt động (nếu không, annotation bị bỏ qua im lặng).',
    'Metric chỉ được ghi nhận khi bạn mở endpoint metrics trên HTTP; nếu không mở thì không có gì được đo, vì việc expose endpoint chỉ quyết định xem qua HTTP hay không, không ảnh hưởng việc Micrometer đã ghi metric hay chưa.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: dùng MeterRegistry với Counter và Timer (hoặc @Timed).**

### Micrometer là gì
Micrometer là "thư viện đo" của Spring: nó cung cấp một API chung để ghi số liệu (metric), còn việc hiển thị/lưu trữ do backend lo (Prometheus, Datadog, CloudWatch, New Rel...). Nhờ vậy code nghiệp vụ không dính chặt vào một hệ thống giám sát. Spring Boot tự động tạo {{MeterRegistry}} và cấu hình registry phù hợp với dependency bạn thêm.

Các loại meter hay dùng:
- {{Counter}}: chỉ tăng, dùng đếm số lần ("số đơn thành công", "số request lỗi").
- {{Timer}}: đếm số lần **và** đo thời gian; có percentile, trung bình, max.
- {{Gauge}}: giá trị tức thời (ví dụ số phần tử trong queue).
- {{DistributionSummary}}: phân phối các giá trị (ví dụ kích thước payload).

### Tags (nhãn)
{{tag("status","success")}} gắn nhãn cho metric, giúp tách số liệu theo chiều (ví dụ {{order.created}} có tag {{status=success|failed}}). Mỗi tag tạo thêm một time series, nên **đừng** dùng tag có giá trị vô hạn như {{orderId}}, {{userId}} — đó là "cardinality explosion", làm hệ thống giám sát sập. Nếu cần tag chung cho mọi metric, dùng {{management.metrics.tags.env=prod}}.

### Đo thời gian
~~~java
Timer.builder("pricing.quote")
     .tag("provider", "primary")
     .register(registry)
     .record(() -> pricing.quote());
~~~
Hoặc annotation {{@Timed("pricing.quote")}} trên method — nhưng cần có bean {{TimedAspect}} (thường khai báo thủ công) và aspectjweaver trên classpath; nếu không, annotation bị bỏ qua im lặng.

### Trả lời phỏng vấn
"Tôi dùng Micrometer: Counter cho số lượng, Timer cho latency, tag vừa phải để tránh cardinality explosion. Metric được expose qua /actuator/prometheus và Prometheus pull định kỳ. Tôi không log rồi tính tay vì không có histogram/percentile và không tạo được dashboard."

### Vì sao các phương án còn lại sai
- **Log rồi tính bằng script**: không có histogram, percentile, không gắn nhãn, rất khó so sánh qua thời gian; đây là chống-mẫu.
- **@Counted của Spring Boot**: @Counted là annotation của Micrometer ({{io.micrometer.core.annotation.Counted}}), không phải của Spring Boot, và vẫn cần aspect + registry; không có "tự động" như mô tả.
- **Chỉ đo khi mở endpoint**: việc ghi metric hoàn toàn độc lập với việc expose endpoint HTTP; exposure chỉ quyết định có nhìn thấy qua HTTP hay không.`
},
{
  id: 'qz-spring-076',
  topic: 'spring', level: 'senior',
  q: `Bạn muốn Prometheus (hệ thống giám sát theo mô hình **pull**, cứ 15 giây gọi một endpoint để lấy metric) thu thập số liệu từ ứng dụng Spring Boot 3. Cấu hình nào đúng?`,
  options: [
    'Mặc định Boot 3 đã expose /actuator/prometheus, chỉ cần thêm spring-boot-starter-actuator — nhưng thực tế endpoint prometheus không có sẵn trong Boot 3 mà cần registry riêng.',
    'Chỉ cần khai báo management.endpoints.web.exposure.include=prometheus, không cần thêm dependency nào — nhưng thiếu registry thì không có bean và endpoint.',
    'Thêm dependency micrometer-registry-prometheus (bản Boot 3) và khai báo management.endpoints.web.exposure.include=prometheus; endpoint trả về metric ở định dạng text',
    'Viết một @RestController tự đọc MeterRegistry rồi trả JSON — nhưng Prometheus cần text format, và Micrometer đã làm sẵn, tự viết dễ sai và tốn công bảo trì.'
  ],
  answer: 2,
  explain: `**Đáp án đúng: cần registry Prometheus + expose endpoint prometheus.**

### Vì sao cần dependency
Micrometer là API trung lập; để "biên dịch" metric sang định dạng mà Prometheus hiểu, cần một **registry** chuyên biệt. Thêm {{io.micrometer:micrometer-registry-prometheus}} (Boot 3) thì auto-configuration tạo bean {{PrometheusMeterRegistry}} và một endpoint {{/actuator/prometheus}}. Không có dependency này, endpoint {{prometheus}} không tồn tại.

### Vì sao cần expose
Actuator chỉ expose một số endpoint mặc định ({{health}} là ví dụ). {{prometheus}} **không** nằm trong nhóm mặc định, nên phải khai báo:
~~~yaml
management:
  endpoints:
    web:
      exposure:
        include: health,info,metrics,prometheus
~~~
Đừng dùng {{include: "*"}} trên production: nó mở luôn {{env}}, {{heapdump}}, {{loggers}}, {{threaddump}} — kẻ tấn công có thể đọc cấu hình, mật khẩu, dump heap.

### Prometheus hoạt động thế nào
Prometheus là hệ thống giám sát kiểu pull: nó tự gọi {{/actuator/prometheus}} mỗi 15 giây (hoặc theo {{scrape_interval}}), lưu các mẫu theo thời gian, rồi cho phép truy vấn bằng PromQL. Endpoint trả về text đơn giản:
~~~text
# HELP http_server_requests_seconds
# TYPE http_server_requests_seconds summary
http_server_requests_seconds_count{method="GET",uri="/orders",status="200"} 12
http_server_requests_seconds_sum{method="GET",uri="/orders",status="200"} 0.48
~~~
Mỗi dòng là một metric + các tag (label). Đây là lý do tag có giá trị vô hạn (orderId) làm Prometheus "nổ": số dòng tăng vô hạn.

### An toàn
Đặt endpoint quản trị trên port riêng ({{management.server.port=8081}}), hoặc bảo vệ bằng Spring Security (chỉ cho network nội bộ/VPN truy cập). Metric có thể chứa thông tin nhạy cảm (tên API nội bộ, mã lỗi).

### Trả lời phỏng vấn
"Prometheus pull /actuator/prometheus. Tôi thêm micrometer-registry-prometheus, expose đúng endpoint đó, dùng common tags để gắn env/service, và bảo vệ endpoint bằng security hoặc management port riêng. Tôi không dùng expose '*' vì rất rủi ro."

### Vì sao các phương án còn lại sai
- **Mặc định đã expose**: sai, mặc định chỉ có health (và info nếu cấu hình). Prometheus không tự có.
- **Không cần dependency**: sai, thiếu registry thì không có bean và endpoint.
- **Tự viết controller trả JSON**: không sai về nguyên tắc nhưng thừa và sai định dạng: Prometheus cần text format; hơn nữa Micrometer đã làm việc này sẵn, tự viết dễ sai và tốn công bảo trì.`
},
{
  id: 'qz-spring-077',
  topic: 'spring', level: 'senior',
  q: `Bạn dùng constructor binding với record:
~~~java
@ConfigurationProperties(prefix = "app.pool")
public record PoolProps(
    @DefaultValue("10") int size,
    @DefaultValue("30s") Duration timeout,
    List<String> hosts
) {}
~~~
application.yml có {{app.pool.hosts: db1,db2}}. Những phát biểu nào đúng? (Chọn 2)`,
  multi: true,
  options: [
    'Duration không bind được từ chuỗi "30s", phải khai báo kiểu long mili-giây',
    'Duration bind được từ "30s": Spring hỗ trợ cả ISO-8601 (PT30S) và dạng đơn giản có đơn vị (s, ms, m...)',
    'List<String> không bind được từ chuỗi "db1,db2" ngăn cách bằng dấu phẩy; phải dùng YAML list',
    '@DefaultValue chỉ dùng cho constructor binding; với field binding, giá trị mặc định là giá trị khởi tạo của field',
    'Từ Boot 3.0, constructor binding vẫn bắt buộc khai báo @ConstructorBinding trên constructor'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: (2) Duration bind được từ "30s", và (4) @DefaultValue dùng cho constructor binding.**

### Constructor binding là gì
Thay vì tạo object rỗng rồi set từng field (field binding), Spring gọi **constructor** với các giá trị đã chuyển đổi từ cấu hình. Record là ứng viên hoàn hảo vì immutable (không có setter). Từ Spring Boot 3.0, **không cần** {{@ConstructorBinding}} nữa nếu class chỉ có một constructor — Spring tự nhận ra. (Ở Boot 2.x thì phải khai báo.)

### @DefaultValue
Khi property không có trong file cấu hình, giá trị tham số constructor sẽ là null/0 nếu không có gì thay thế. {{@DefaultValue("10")}} cung cấp giá trị dự phòng ngay lúc bind. Với **field binding**, @DefaultValue không có tác dụng; giá trị mặc định là giá trị khởi tạo của field (ví dụ {{private int size = 10;}}).

### Chuyển đổi Duration
Spring có sẵn converter cho {{Duration}}: nhận ISO-8601 ({{PT30S}}, {{PT5M}}) và dạng đơn giản có hậu tố đơn vị ({{30s}}, {{500ms}}, {{10m}}, {{2h}}). Nếu không có đơn vị, giá trị được hiểu là mili-giây. Đây là lý do nên dùng {{Duration}} thay vì {{long}}: code đọc rõ nghĩa, không có "magic number" 30000.

### List từ chuỗi
Relaxed binding cho phép {{db1,db2}} → {{List.of("db1","db2")}}: Spring tách theo dấu phẩy. List trong YAML ({{hosts: [db1, db2]}}) cũng được. Nếu phần tử cần chuyển đổi (ví dụ {{Duration}}), mỗi phần tử được convert riêng.

### Cạm bẫy
- Record với field {{int}} mà thiếu property: binding fail (không có null cho primitive), khác với {{Integer}}.
- Thiếu {{@DefaultValue}} cho {{List}}: giá trị null, code phải xử lý null.
- Muốn validate, thêm {{@Validated}} trên class và các ràng buộc {{jakarta.validation.constraints}} trên record component; lỗi sẽ ném lúc khởi động (fail fast).

### Trả lời phỏng vấn
"Tôi dùng constructor binding với record vì immutable và fail-fast. @DefaultValue cho giá trị mặc định, Duration để không dùng magic number, và @Validated + jakarta validation để lỗi cấu hình lộ ngay lúc khởi động thay vì lúc chạy."

### Vì sao các phương án còn lại sai
- **Duration không bind được**: sai, đây là converter có sẵn; dùng long sẽ mất tính tự giải thích.
- **List không bind được từ chuỗi phẩy**: sai, relaxed binding tách theo dấu phẩy.
- **Vẫn bắt buộc @ConstructorBinding**: sai từ Boot 3.0; annotation này không còn cần với constructor đơn.`
},
{
  id: 'qz-spring-078',
  topic: 'spring', level: 'senior',
  q: `Record {{PoolProps}} có field {{maxEntries}} (kiểu Integer). application.yml:
~~~yaml
app:
  pool:
    max-entries: 100
    unknown-thing: 5
~~~
Điều gì xảy ra khi bind?`,
  options: [
    'maxEntries nhận 100 (relaxed binding: max-entries → maxEntries); unknown-thing bị bỏ qua vì ignoreUnknownFields mặc định true',
    'Bind thất bại vì tên field là maxEntries còn YAML là max-entries, Spring không tự đổi kiểu tên field giữa hai ngữ cảnh.',
    'Bind thất bại vì có property lạ unknown-thing và Spring chạy ignoreUnknownFields = false trong môi trường production này.',
    'maxEntries = null vì record không hỗ trợ relaxed binding, và Spring cũng không ánh xạ tên kebab-case sang camelCase.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: maxEntries = 100; unknown-thing bị bỏ qua.**

### Relaxed binding (bind "dễ tính")
Spring không yêu cầu tên trong file cấu hình trùng khít tên field. Nó chấp nhận nhiều dạng cho cùng một thuộc tính: {{max-entries}} (kebab-case), {{maxEntries}} (camelCase), {{max_entries}} (snake_case), {{MAX_ENTRIES}} (uppercase). Đây là lý do application.yml thường dùng kebab-case còn code dùng camelCase mà vẫn khớp.

### ignoreUnknownFields
Mặc định {{ignoreUnknownFields = true}}: property không tìm được field tương ứng thì **bỏ qua im lặng**. Ở ví dụ trên, {{unknown-thing}} không ảnh hưởng gì. Nếu đặt {{ignoreUnknownFields = false}}, ứng dụng sẽ **fail lúc khởi động** với lỗi binding — rất hữu ích để bắt lỗi chính tả cấu hình sớm (ví dụ {{max-entires}}).

Lưu ý thêm: {{ignoreInvalidFields}} mặc định **false**, nghĩa là nếu giá trị sai kiểu (ví dụ {{max-entries: "abc"}}) thì vẫn báo lỗi dù ignoreUnknownFields = true. Ba cờ này khác nhau: "field lạ" (unknown) khác "field có nhưng giá trị sai" (invalid).

### Vì sao điều này quan trọng
- Giúp đổi cách đặt tên giữa YAML/properties mà không phải sửa code.
- Nhưng cũng dễ **âm thầm bỏ sót** cấu hình sai chính tả: {{max-entires: 100}} sẽ bị bỏ qua, field nhận null, và bạn chỉ phát hiện khi có bug. Với cấu hình quan trọng, cân nhắc {{ignoreUnknownFields = false}} trong môi trường test.

### Trả lời phỏng vấn
"Relaxed binding cho phép kebab-case ánh xạ sang camelCase. ignoreUnknownFields mặc định true nên property lạ bị bỏ qua; tôi thường bật false ở môi trường CI để bắt lỗi chính tả sớm, còn ignoreInvalidFields vẫn false để giá trị sai kiểu vẫn fail."

### Vì sao các phương án còn lại sai
- **Tên phải trùng khít**: sai, relaxed binding chính là để xử lý việc này.
- **Fail vì property lạ**: chỉ fail khi ignoreUnknownFields = false; mặc định là bỏ qua.
- **Record không hỗ trợ relaxed binding**: sai, constructor binding của record vẫn dùng chung cơ chế relaxed binding.`
},
{
  id: 'qz-spring-079',
  topic: 'spring', level: 'senior',
  q: `Ứng dụng Spring Boot 3.2 cần gọi một API nội bộ bằng HTTP GET và đọc JSON. Cách nào đúng với {{RestClient}} (Spring Framework 6.1+)?`,
  options: [
    'RestClient là annotation để khai báo client interface, dùng giống @FeignClient — nhưng RestClient là class bạn khởi tạo và gọi bằng code, hoặc dùng @HttpExchange (Spring 6) nếu muốn khai báo interface.',
    'RestClient chỉ hỗ trợ bất đồng bộ (async), bắt buộc trả về CompletableFuture — nhưng thực ra RestClient là đồng bộ, chỉ WebClient mới là reactive hiện nay, WebClient dùng cho non-blocking.',
    'RestClient không có builder riêng, phải cấu hình qua RestTemplateBuilder — nhưng RestClient có builder riêng và không phụ thuộc RestTemplateBuilder để cấu hình của Spring.',
    'Dùng RestClient.create(baseUrl) hoặc RestClient.builder().build(), rồi chain .get().uri("/orders/{id}", id).retrieve().body(Order.class): đồng bộ, fluent, có message converter và xử lý lỗi qua onStatus.'
  ],
  answer: 3,
  explain: `**Đáp án đúng: RestClient là client HTTP đồng bộ, API fluent, tạo bằng builder/factory.**

### RestClient là gì
RestClient xuất hiện ở Spring Framework 6.1 (Spring Boot 3.2). Nó là **client HTTP đồng bộ** với API dạng chuỗi (fluent): {{get()}}, {{uri()}}, {{retrieve()}}, {{body()}}. Về vị trí, nó nằm giữa {{RestTemplate}} (cũ, imperative, đang ở chế độ bảo trì) và {{WebClient}} (reactive, non-blocking). Nếu ứng dụng của bạn là servlet stack (Spring MVC) và không cần reactive, RestClient là lựa chọn hiện đại.

~~~java
RestClient client = RestClient.builder()
        .baseUrl("http://pricing-service")
        .defaultHeader("Accept", "application/json")
        .build();

Order o = client.get()
        .uri("/orders/{id}", id)
        .retrieve()
        .body(Order.class);
~~~

### Vì sao dùng RestClient thay vì RestTemplate
- API ngắn gọn, dễ đọc; ít phải tạo nhiều lớp trung gian.
- Dùng chung hạ tầng message converter (Jackson) như RestTemplate.
- Có thể chọn request factory: JDK {{HttpClient}}, Apache HttpClient 5, Jetty, hoặc {{SimpleClientHttpRequestFactory}}. Boot tự động phát hiện nếu có dependency.
- Boot 3.2 auto-configure bean {{RestClient.Builder}}: inject builder, thêm interceptor, rồi build.

### Khi nào không dùng
- Cần non-blocking, backpressure, hoặc gọi nhiều service dạng stream → {{WebClient}} (reactive) phù hợp hơn.
- Cần khai báo client dạng interface (không viết code gọi) → cân nhắc {{@HttpExchange}} (Spring 6) hoặc Spring Cloud OpenFeign nếu đã dùng Spring Cloud.

### Test
{{MockRestServiceServer.bindTo(RestClient.Builder)}} cho phép kiểm tra request/response mà không cần server thật. Đây là lý do nên giữ {{RestClient.Builder}} thành bean để test thay thế dễ dàng.

### Trả lời phỏng vấn
"Tôi dùng RestClient cho service-to-service đồng bộ: tạo bean RestClient.Builder, baseUrl và timeout đặt ở một chỗ, xử lý lỗi qua onStatus. Nếu cần reactive hoặc gọi song song nhiều downstream thì tôi chọn WebClient."

### Vì sao các phương án còn lại sai
- **Annotation giống @FeignClient**: RestClient không phải annotation; nó là class bạn khởi tạo và gọi bằng code. (Spring 6 có @HttpExchange cho khai báo interface, nhưng đó là cơ chế khác.)
- **Chỉ async**: RestClient là đồng bộ; WebClient mới là reactive/async.
- **Phải dùng RestTemplateBuilder**: RestClient có builder riêng; không phụ thuộc RestTemplateBuilder.`
},
{
  id: 'qz-spring-080',
  topic: 'spring', level: 'senior',
  q: `Bạn dùng {{RestClient}} để gọi API. Server trả về 404 hoặc 500. Những phát biểu nào đúng? (Chọn 2)
~~~java
Order o = client.get()
        .uri("/orders/{id}", id)
        .retrieve()
        .body(Order.class);
~~~`,
  multi: true,
  options: [
    'Mặc định .retrieve().body(...) ném RestClientResponseException (ví dụ HttpClientErrorException / HttpServerErrorException) với 4xx và 5xx',
    'Mặc định trả về null cho mọi mã lỗi, bạn phải tự kiểm tra status',
    'Có thể dùng .retrieve().onStatus(HttpStatusCode::is4xxClientError, (req, res) -> { throw new NotFoundException(); }).body(...) để tự xử lý lỗi',
    'onStatus chỉ áp dụng cho 2xx; muốn xử lý lỗi phải bọc try/catch quanh body()',
    'RestClient không có cơ chế nào khác ngoài dùng Interceptor của RestTemplate'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: mặc định 4xx/5xx ném RestClientResponseException, và onStatus cho phép tùy biến.**

### Mặc định của retrieve()
{{retrieve()}} nghĩa là "lấy body". Nó có một **default status handler**: nếu response là 4xx → ném {{HttpClientErrorException}}, 5xx → {{HttpServerErrorException}} (cả hai là con của {{RestClientResponseException}}). Bạn không cần try/catch quanh từng lời gọi nếu muốn để lỗi lan lên; exception có {{getStatusCode()}} và {{getResponseBodyAs(MyError.class)}} để đọc chi tiết.

### onStatus
~~~java
Order o = client.get()
        .uri("/orders/{id}", id)
        .retrieve()
        .onStatus(HttpStatusCode::is4xxClientError, (req, res) -> {
            throw new OrderNotFoundException(id);
        })
        .body(Order.class);
~~~
{{onStatus(Predicate<HttpStatusCode>, ErrorHandler)}} đăng ký handler riêng. Khi có lỗi, Spring duyệt các handler theo **thứ tự đăng ký** (handler đăng ký trước được xét trước), còn handler mặc định chạy cuối cùng; nhờ vậy bạn có thể chặn và xử lý mã lỗi trước handler mặc định. Đây là cách để biến 404 thành exception nghiệp vụ có ý nghĩa ({{OrderNotFoundException}}) thay vì exception HTTP chung chung.

### Khi cần đọc cả response
{{exchange()}} (và {{toEntity()}}) cho bạn truy cập {{HttpHeaders}} và {{ResponseEntity}} mà **không** tự ném exception theo status; bạn tự kiểm tra {{getStatusCode()}}. Dùng khi cần đọc header (ví dụ {{Retry-After}}) hoặc xử lý 404 như một kết quả hợp lệ (không phải lỗi).

### Trả lời phỏng vấn
"RestClient mặc định ném RestClientResponseException cho 4xx/5xx. Tôi dùng onStatus để chuyển 404 thành exception nghiệp vụ, hoặc exchange() khi cần đọc header. Tôi không nuốt lỗi rồi trả null vì sẽ đẩy lỗi xuống caller dưới dạng NPE."

### Vì sao các phương án còn lại sai
- **Trả null cho mọi mã lỗi**: sai; mặc định là ném exception.
- **onStatus chỉ áp dụng cho 2xx**: sai; predicate nhận HttpStatusCode bất kỳ, thường dùng cho 4xx/5xx.
- **Chỉ có Interceptor**: sai; RestClient có onStatus và exchange() là cơ chế chính thức.`
},
{
  id: 'qz-spring-081',
  topic: 'spring', level: 'senior',
  q: `Bạn cần chọn client HTTP cho các tình huống khác nhau trong dự án Spring Boot 3.2. Phát biểu nào đúng? (Chọn 2)`,
  multi: true,
  options: [
    'Gọi đồng bộ trong ứng dụng Spring MVC, cần API ngắn gọn và dễ đọc → RestClient (Spring 6.1+) là lựa chọn hợp lý',
    'Cần non-blocking, gọi song song nhiều downstream và có backpressure → WebClient (reactive) phù hợp hơn',
    'RestTemplate đã bị xoá khỏi Spring Framework 6 nên không thể dùng',
    'WebClient chỉ dùng được trong ứng dụng WebFlux, không dùng được trong Spring MVC'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: RestClient cho đồng bộ, WebClient cho reactive.**

### Ba lựa chọn
- {{RestTemplate}}: client đồng bộ lâu đời, vẫn còn trong Spring 6 nhưng ở chế độ bảo trì (không thêm tính năng mới). Nhiều code cũ đang dùng; migrate dần.
- {{RestClient}}: mới ở Spring Framework 6.1 / Boot 3.2, API fluent đồng bộ, dùng chung message converter với RestTemplate. Phù hợp cho service-to-service trong servlet stack.
- {{WebClient}}: reactive, non-blocking, trả {{Mono}}/{{Flux}}; phù hợp khi cần gọi nhiều downstream song song, stream dữ liệu, hoặc ứng dụng WebFlux.

### Vì sao không có lựa chọn "đúng cho mọi thứ"
- RestClient đơn giản, dễ debug (stack trace đồng bộ), nhưng mỗi lời gọi block thread.
- WebClient mạnh về bất đồng bộ nhưng phức tạp hơn: phải hiểu reactive, context propagation, timeout qua {{responseTimeout}}.
- RestTemplate vẫn chạy được; nếu dự án đã có RestTemplate và không cần tính năng mới, giữ nguyên cũng ổn.

### Test
- {{MockRestServiceServer}} bind được vào {{RestClient.Builder}} (Spring 6.1+) hoặc {{RestTemplateBuilder}}.
- WebClient có {{MockWebServer}} (OkHttp) hoặc {{WebTestClient}} cho server.
Chọn công cụ test theo client bạn dùng.

### Trả lời phỏng vấn
"Tôi chọn RestClient cho đồng bộ trong Spring MVC, WebClient khi cần reactive/gọi song song, và RestTemplate chỉ khi bảo trì code cũ. RestTemplate không bị xoá nhưng không còn được đầu tư thêm."

### Vì sao các phương án còn lại sai
- **RestTemplate bị xoá**: sai, vẫn còn trong Spring 6, chỉ ở chế độ bảo trì.
- **WebClient chỉ dùng trong WebFlux**: sai, WebClient là client HTTP của spring-webflux, dùng được cả trong ứng dụng Spring MVC (chỉ cần thêm dependency), miễn là bạn xử lý Mono/Flux.`
},
{
  id: 'qz-spring-082',
  topic: 'spring', level: 'senior',
  q: `Bạn đặt {{spring.mvc.problemdetails.enabled=true}} trong Spring Boot 3. Client gửi request body thiếu trường {{email}} (DTO có {{@NotBlank}}), trong khi controller dùng {{@Valid @RequestBody}}. Response trả về là gì?`,
  options: [
    'JSON kiểu Boot 2: {timestamp, status, error, message, path}, vì validation không thuộc error handling mặc định — nhưng Boot 3 đã đổi định dạng lỗi mặc định sang ProblemDetail.',
    'ProblemDetail có sẵn mảng errors liệt kê từng field và message vi phạm — nhưng mặc định không có; bạn phải tự bổ sung danh sách lỗi field vào response.',
    'ProblemDetail status 400, detail "Invalid request content.", không chứa danh sách lỗi field; muốn có thì override handleMethodArgumentNotValid và setProperty("errors", ...).',
    'HTTP 200 kèm ProblemDetail trong body, nghĩa là validation thành công và server vẫn nhận request dù thiếu trường bắt buộc và không báo lỗi 400.'
  ],
  answer: 2,
  explain: `**Đáp án đúng: ProblemDetail với status 400 và detail chung, không kèm lỗi từng field theo mặc định.**

### Vì sao không có danh sách field
Khi bật {{spring.mvc.problemdetails.enabled=true}}, Boot đăng ký {{ResponseEntityExceptionHandler}} (qua {{ProblemDetailsExceptionHandler}}) để chuyển các exception mặc định của Spring MVC sang ProblemDetail. Với {{MethodArgumentNotValidException}} (exception khi @Valid thất bại), response mặc định là:
~~~json
{
  "type": "about:blank",
  "title": "Bad Request",
  "status": 400,
  "detail": "Invalid request content.",
  "instance": "/orders"
}
~~~
Spring **cố ý không** đưa chi tiết lỗi field vào {{detail}}: thông điệp validation mặc định có thể lộ tên field nội bộ, cấu trúc DTO, hoặc constraint — đây là thông tin nhạy cảm, và cũng là lý do Boot có các property {{server.error.include-message}}/{{include-binding-errors}} mặc định tắt. Bạn chỉ thấy "Invalid request content.".

### Làm sao để có danh sách lỗi
Kế thừa {{ResponseEntityExceptionHandler}} và override:
~~~java
@RestControllerAdvice
public class ApiExceptionHandler extends ResponseEntityExceptionHandler {

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(
            MethodArgumentNotValidException ex, HttpHeaders headers,
            HttpStatusCode status, WebRequest request) {

        List<Map<String, String>> errors = ex.getBindingResult().getFieldErrors().stream()
                .map(fe -> Map.of("field", fe.getField(),
                                  "message", fe.getDefaultMessage()))
                .toList();

        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, "Dữ liệu không hợp lệ");
        problem.setTitle("Validation failed");
        problem.setProperty("errors", errors);
        return handleExceptionInternal(ex, problem, headers, status, request);
    }
}
~~~
Lưu ý: nếu cả handler mặc định của Boot và {{@RestControllerAdvice}} của bạn đều có thể xử lý cùng exception, cần đảm bảo advice của bạn được ưu tiên hơn (ví dụ đặt {{@Order}} với độ ưu tiên cao hơn handler mặc định), nếu không handler mặc định có thể xử lý trước.

### Vì sao đây là câu hỏi hay
Nó kiểm tra xem bạn có thực sự bật và đọc response, hay chỉ nghe nói "Boot 3 có ProblemDetail". Rất nhiều team bật property rồi ngạc nhiên vì FE không thấy lỗi field.

### Trả lời phỏng vấn
"Bật problemdetails.enabled cho response chuẩn, nhưng validation mặc định không kèm lỗi field. Tôi override handleMethodArgumentNotValid, map BindingResult thành danh sách errors rồi setProperty để FE hiển thị đúng field. Tôi cũng cân nhắc i18n message qua MessageSource."

### Vì sao các phương án còn lại sai
- **JSON kiểu Boot 2**: sai, property đã đổi định dạng lỗi mặc định sang ProblemDetail.
- **Có sẵn mảng errors**: sai, mặc định không có; phải tự bổ sung.
- **HTTP 200**: sai, status lấy từ ProblemDetail (400).`
},
{
  id: 'qz-spring-083',
  topic: 'spring', level: 'senior',
  q: `Ứng dụng chạy trên Kubernetes, mật khẩu DB được mount từ Secret thành các file dưới {{/etc/app/secrets/}} (mỗi file một secret, ví dụ file {{db-password}}). Bạn muốn nạp các file này thành property mà không nhúng vào image. Cách đúng trong Spring Boot 3?`,
  options: [
    'spring.config.import=optional:configtree:/etc/app/secrets/ — mỗi file thành một property, tên file là key, nội dung là value của file đó.',
    'spring.config.import=file:/etc/app/secrets/ — chỉ nạp được file .properties/.yml, còn file không có phần mở rộng (như secret K8s) thì không nhận định dạng.',
    'Dùng @Value đọc key db-password là đủ, không cần khai báo nguồn cấu hình — nhưng nếu không khai báo nguồn, app sẽ fail "Could not resolve placeholder".',
    'Đọc file bằng Files.readAllLines trong @PostConstruct rồi System.setProperty — làm được nhưng thủ công, dễ sai, không nhất quán với cơ chế cấu hình của Boot.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: spring.config.import với configtree:.**

### Config tree là gì
Từ Spring Boot 2.4, {{spring.config.import}} cho phép nạp thêm nguồn cấu hình. Với scheme {{configtree:}}, Spring coi **mỗi file trong thư mục** là một property:
- Tên file → key.
- Nội dung file → value (đã trim).

Ví dụ thư mục {{/etc/app/secrets/}} có file {{db-password}} nội dung {{s3cr3t}} → property {{db-password=s3cr3t}} (đọc bằng {{@Value}} với key {{db-password}}, hoặc binding vào @ConfigurationProperties).

### Vì sao hợp với Kubernetes
Secret của K8s thường được mount thành **file**, không phải biến môi trường. Config tree cho phép dùng trực tiếp mà không phải viết code đọc file. Tiền tố {{optional:}} giúp app không fail nếu thư mục chưa tồn tại (ví dụ chạy local).

### Lưu ý
- Secret vẫn là text trong Environment: tránh log toàn bộ Environment ({{/actuator/env}}) trên production.
- Không dùng Base64 "cho an toàn": Base64 chỉ là mã hoá, không phải bảo mật.
- Nếu trùng key giữa các nguồn, nguồn nạp sau thường thắng; hãy kiểm tra thứ tự trong tài liệu nếu cần.

### Trả lời phỏng vấn
"Tôi dùng spring.config.import=configtree: để nạp secret dạng file trên K8s thành property, kèm optional: để không fail khi chạy local. Tôi không log env và không dùng Base64 như một biện pháp bảo mật."

### Vì sao các phương án còn lại sai
- **file: chỉ nạp .properties/.yml**: với file không có phần mở rộng (như secret), config tree mới phù hợp; file: không nhận định dạng.
- **@Value là đủ**: @Value cần property tồn tại; nếu không khai báo nguồn, app fail "Could not resolve placeholder".
- **Đọc file trong @PostConstruct rồi System.setProperty**: làm được nhưng thủ công, dễ sai, không nhất quán với cơ chế cấu hình của Boot, và khó test.`
},
{
  id: 'qz-spring-084',
  topic: 'spring', level: 'senior',
  q: `DTO {{UserRequest}} có {{@NotBlank String email}} và một field lồng {{Address address}} ({{Address}} có {{@NotBlank String city}}). Bạn muốn validate khác nhau khi tạo và khi cập nhật. Phát biểu nào đúng? (Chọn 2)
~~~java
public class UserRequest {
    @NotBlank
    private String email;

    @Valid                 // có annotation này thì Address mới được kiểm tra
    private Address address;
}
~~~`,
  multi: true,
  options: [
    'Dùng groups: đặt {{@NotNull(groups = Create.class)}} trên field, và {{@Validated(Create.class)}} trên method controller; {{@Valid}} luôn chạy nhóm Default',
    '{{@Valid}} và {{@Validated(groups = Create.class)}} tương đương vì cả hai đều chạy mọi nhóm',
    'Field lồng nhau cần {{@Valid}} để cascade; nếu thiếu, Address bên trong không được kiểm tra',
    'Groups chỉ áp dụng cho {{@RequestParam}}, không áp dụng cho {{@RequestBody}}'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: groups + @Validated, và @Valid để cascade.**

### Groups là gì
Bean Validation cho phép gắn một ràng buộc vào **nhóm** (group), mặc định là {{Default}}. Khi validate, bạn chọn nhóm nào sẽ chạy:
~~~java
public interface Create {}
public interface Update {}

public class UserRequest {
    @NotBlank(groups = Create.class)
    private String email;

    @NotBlank(groups = Update.class)
    private String password;   // chỉ bắt buộc khi tạo
}
~~~
Trên controller:
~~~java
@PostMapping
public void create(@Validated(Create.class) @RequestBody UserRequest req) { ... }

@PutMapping
public void update(@Validated(Update.class) @RequestBody UserRequest req) { ... }
~~~

### @Valid vs @Validated
- {{@Valid}} (Jakarta) đánh dấu field/parameter cần validate theo nhóm {{Default}}. Nó **không** chọn nhóm.
- {{@Validated}} (Spring) đặt trên class hoặc parameter để chọn nhóm cụ thể; cũng có thể thay @Valid ở parameter.
- Nếu chỉ dùng {{@Valid}} thì luôn là nhóm Default; muốn nhóm khác phải dùng {{@Validated(groups = ...)}}.

### Cascade object lồng
Nếu {{UserRequest}} có field {{Address address}}, chỉ khi field đó có {{@Valid}} thì validator mới đi vào Address và kiểm tra {{@NotBlank city}}. Nếu thiếu @Valid, Address không được kiểm tra (trừ khi Address có ràng buộc ở cấp class).

### Trả lời phỏng vấn
"Tôi dùng groups để tách validate Create/Update: @NotBlank(groups=Create.class) và @Validated(Create.class) trên controller. Với object lồng, tôi thêm @Valid để cascade. @Valid luôn dùng nhóm Default, @Validated mới chọn được nhóm."

### Vì sao các phương án còn lại sai
- **@Valid và @Validated(groups) tương đương**: sai; @Valid chỉ chạy nhóm Default, không chọn nhóm.
- **Groups chỉ cho @RequestParam**: sai, groups dùng được cho @RequestBody (qua @Validated), @RequestParam, @PathVariable...`
},
{
  id: 'qz-spring-085',
  topic: 'spring', level: 'senior',
  q: `Bạn muốn tắt auto-configuration của Redis trong ứng dụng Spring Boot 3 (vẫn giữ dependency để dùng RedisTemplate ở nơi khác). Cách nào đúng?`,
  options: [
    'spring.autoconfigure.exclude=org.springframework.boot.autoconfigure.data.redis.RedisAutoConfiguration (khai báo trong application.yml)',
    'Xóa @SpringBootApplication khỏi class chính — nhưng bạn sẽ mất component scan và auto-configuration, ứng dụng gần như không chạy.',
    'Đặt spring.main.allow-bean-definition-overriding=true — chỉ cho bean sau ghi đè bean trước, không dùng để tắt auto-config.',
    'Đặt management.endpoints.web.exposure.exclude=redis — nhưng chỉ ảnh hưởng endpoint Actuator, không ảnh hưởng việc tạo bean Redis.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: spring.autoconfigure.exclude.**
 
### Nó làm gì
{{spring.autoconfigure.exclude}} nhận danh sách tên class auto-configuration (phân cách bằng dấu phẩy) cần **loại bỏ** khỏi quá trình nạp. Spring sẽ không xử lý các class đó, nghĩa là không tạo bean mặc định của chúng. Ví dụ trên tắt {{RedisAutoConfiguration}} (không tạo {{RedisConnectionFactory}}, {{RedisTemplate}}), nhưng dependency vẫn còn trên classpath để bạn tự khai báo bean khi cần.
 
~~~yaml
spring:
  autoconfigure:
    exclude:
      - org.springframework.boot.autoconfigure.data.redis.RedisAutoConfiguration
~~~
 
### Các cách khác
- {{@SpringBootApplication(exclude = RedisAutoConfiguration.class)}} hoặc {{@EnableAutoConfiguration(exclude = ...)}}: cùng mục đích, nhưng khai báo bằng code (compile-time, IDE bắt được lỗi chính tả).
- Một số auto-config có property riêng để tắt, ví dụ {{management.health.redis.enabled=false}} (chỉ tắt health indicator), hoặc {{spring.cache.type=none}}. Với Redis thì không có property "enabled" chung, nên exclude là cách chuẩn.
- Nếu auto-config được điều kiện bằng {{@ConditionalOnClass}}, bỏ dependency cũng làm nó không nạp — nhưng bạn nói vẫn muốn giữ dependency.
 
### Vì sao không dùng các cách khác
- **Xóa @SpringBootApplication**: mất luôn component scan và auto-configuration; ứng dụng gần như không chạy được.
- **allow-bean-definition-overriding**: cho phép bean sau ghi đè bean trước; không liên quan tới việc tắt auto-config, và bật nó thường che giấu lỗi trùng bean rất nguy hiểm.
- **management.endpoints...exclude**: chỉ ảnh hưởng endpoint Actuator, không ảnh hưởng việc tạo bean.
 
### Lỗi hay gặp
Sai tên class trong exclude → ứng dụng **fail lúc khởi động** với thông báo "The following classes could not be excluded because they are not auto-configuration classes". Đây là tính năng tốt: nó chặn lỗi chính tả. Nếu bạn tự viết auto-config và muốn cho phép tắt, hãy đặt tên class rõ ràng và ghi vào tài liệu.
 
### Trả lời phỏng vấn
"Tôi tắt auto-config bằng spring.autoconfigure.exclude hoặc @EnableAutoConfiguration(exclude=...). Nó loại đúng class auto-config khỏi quá trình nạp; sai tên sẽ fail fast lúc khởi động. Nếu chỉ cần tắt health check thì dùng property riêng của module đó."
 
> Senior tip: trên production, việc tắt auto-config nên đi kèm lý do rõ ràng trong comment hoặc tài liệu, vì người sau sẽ thắc mắc "vì sao RedisTemplate không có ở đây?". Ưu tiên dùng property chính thức của module nếu có, exclude chỉ là phương án cuối.`
},
{
  id: 'qz-spring-086',
  topic: 'spring', level: 'senior',
  q: `Ứng dụng Spring Boot 3 dùng Spring Security 6. Cấu hình sau khai báo **hai** bean {{SecurityFilterChain}}, mỗi bean có {{securityMatcher}} khác nhau:
~~~java
@Bean @Order(1)
SecurityFilterChain api(HttpSecurity http) throws Exception {
    return http
        .securityMatcher("/api/**")
        .authorizeHttpRequests(a -> a.requestMatchers("/api/public/**").permitAll().anyRequest().authenticated())
        .oauth2ResourceServer(OAuth2ResourceServerConfigurer::jwt)
        .build();
}

@Bean @Order(2)
SecurityFilterChain web(HttpSecurity http) throws Exception {
    return http
        .securityMatcher("/admin/**")
        .authorizeHttpRequests(a -> a.anyRequest().hasRole("ADMIN"))
        .formLogin(Customizer.withDefaults())
        .build();
}
~~~
Request {{GET /api/orders}} (có header Authorization: Bearer <jwt>) được xử lý bởi chuỗi nào?`,
  options: [
    'Chuỗi {{web}} (Order 2), vì nó được khai báo sau nên ưu tiên hơn',
    'Cả hai chuỗi nối tiếp nhau: request đi qua chuỗi api rồi tiếp tục chuỗi web',
    'Chuỗi {{api}} (Order 1) xử lý; chuỗi web không được áp dụng vì matcher không khớp',
    'Spring báo lỗi khởi động vì không được khai báo nhiều SecurityFilterChain'
  ],
  answer: 2,
  explain: `**Đáp án đúng: chuỗi api (Order 1) xử lý request; chuỗi web không áp dụng.**
 
### Vì sao đúng
Trong Spring Security 6, mỗi {{SecurityFilterChain}} là một bộ lọc độc lập gắn với một {{securityMatcher}}. Khi request đến, Spring duyệt các chuỗi theo thứ tự {{@Order}} tăng dần và **chọn chuỗi đầu tiên** mà {{securityMatcher}} khớp. {{/api/orders}} khớp {{/api/**}} nên chuỗi 1 (Order 1) xử lý và dừng; request không bao giờ rơi xuống chuỗi 2. Chuỗi 2 có matcher {{/admin/**}} hoàn toàn không khớp với đường dẫn này.
 
### Vì sao các phương án còn lại sai
- **Chuỗi web vì khai báo sau**: thứ tự được quyết định bởi {{@Order}}, không phải thứ tự khai báo trong code. Order 1 chạy trước Order 2.
- **Nối tiếp hai chuỗi**: một request chỉ đi qua **một** chuỗi filter duy nhất, không nối tiếp. Đây khác với cách filter servlet truyền thống.
- **Báo lỗi khi khai báo nhiều**: hoàn toàn hợp lệ; đây là cách chuẩn để tách cấu hình API (stateless, JWT) và web (stateful, form login).
 
### Lưu ý quan trọng
Nếu chuỗi 1 khai báo matcher rộng {{/**}} và đặt Order thấp (số nhỏ), nó sẽ "ăn" mọi request và các chuỗi sau thành vô dụng. Luôn đặt chuỗi **cụ thể** (matcher hẹp) lên trước, chuỗi **chung** xuống sau.
 
> Senior tip: dùng {{spring-security-test}}'s {{MockMvc}} để viết test xác nhận mỗi endpoint đi đúng chuỗi mong muốn, tránh lỗ hổng "quên route" do matcher lỡ tay rộng.`
},
{
  id: 'qz-spring-087',
  topic: 'spring', level: 'lead',
  q: `API REST stateless dùng JWT, không dùng session, FE gọi từ domain khác. Cấu hình Spring Security 6 nào là **hợp lý nhất**? (Chọn 3)
 
~~~java
@Bean
SecurityFilterChain api(HttpSecurity http) throws Exception {
    return http
        .csrf(csrf -> csrf.disable())
        .cors(cors -> cors.configurationSource(corsConfigurationSource()))
        .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .authorizeHttpRequests(a -> a
            .requestMatchers("/actuator/health").permitAll()
            .anyRequest().authenticated())
        .oauth2ResourceServer(OAuth2ResourceServerConfigurer::jwt)
        .build();
}
~~~`,
  multi: true,
  options: [
    'Tắt CSRF ({{csrf().disable()}}) vì JWT stateless không có session cookie để bảo vệ',
    'Bật CORS ({{cors()}}) để cho phép domain của FE gọi API',
    'Bật lại CSRF token trong header để an toàn hơn cho JWT',
    'Đặt {{sessionCreationPolicy(STATELESS)}} để không tạo HttpSession',
    'Dùng {{permitAll()}} cho mọi endpoint {{/actuator/**}}'
  ],
  answer: [0, 1, 3],
  explain: `**Đáp án đúng: tắt CSRF, bật CORS, đặt session STATELESS.**
 
### Vì sao đúng
- **CSRF**: khai thác việc trình duyệt **tự động gửi cookie** session. API stateless dùng JWT (thường gửi trong header Authorization) không có cookie để kẻ tấn công lợi dụng, nên tắt CSRF là chuẩn.
- **CORS**: là cơ chế của **trình duyệt**, cần cấu hình để domain FE khác được phép gọi. Đây là việc của Spring Security hoặc WebMvc, không phải "tắt bảo mật".
- **STATELESS**: Spring không tạo và không dùng HttpSession, phù hợp API thuần JWT.
 
### Vì sao các phương án còn lại sai
- **Bật lại CSRF cho JWT**: không cần và gây rắc rối; JWT không dựa vào cookie. (Nếu sau này bạn chuyển sang cookie httpOnly thì mới cần bật lại.)
- **permitAll mọi /actuator/**: rất nguy hiểm, /actuator/env và /actuator/heapdump có thể lộ secret và dữ liệu bộ nhớ. Chỉ permitAll đúng endpoint cần (thường là /actuator/health cho probe) và tách cổng actuator riêng.
 
> Senior tip: nguyên tắc là **tắt cái không cần, mở đúng cái cần**. Với JWT, hãy để token trong Authorization header (không phải cookie) và đặt chính sách CORS whitelist rõ ràng thay vì {{allowedOrigins("*")}} khi dùng credentials.`
},
{
  id: 'qz-spring-088',
  topic: 'spring', level: 'senior',
  q: `Spring Security 6, method security bật bằng {{@EnableMethodSecurity}}. Service sau:
~~~java
@Service
public class OrderService {
    @PreAuthorize("hasRole('ADMIN') or @orderSecurity.isOwner(authentication, #id)")
    public void cancel(Long id) { ... }
 
    @PreAuthorize("hasRole('USER')")
    public void view(Long id) { ... }
}
~~~
{{orderSecurity.isOwner}} là một bean {{@Component}} có method:
~~~java
public boolean isOwner(Authentication auth, Long orderId) { ... }
~~~
Phát biểu nào đúng về cách Spring Security xử lý biểu thức này?`,
  options: [
    'Biểu thức {{@orderSecurity.isOwner(...)}} không được phép vì chỉ hỗ trợ SpEL truy cập bean không có tham số',
    'Spring Security gọi method bean với hai đối số: {{authentication}} (đối tượng Authentication hiện tại) và {{#id}} (tham số method cancel)',
    '@PreAuthorize chỉ chạy khi method được gọi từ bean khác (qua proxy); gọi this.cancel() trong cùng class thì biểu thức bị bỏ qua',
    'Cả hai phát biểu: truyền authentication và #id vào bean, và bỏ qua kiểm tra khi gọi this.cancel(), đều đúng'
  ],
  answer: 3,
  explain: `**Đáp án đúng: cả hai phát biểu đều đúng — Spring truyền authentication và tham số method vào bean, và @PreAuthorize bị bỏ qua khi self-invocation.**
 
### Vì sao đúng
1. **Truyền tham số vào bean**: Trong SpEL của {{@PreAuthorize}}, {{@beanName.method(arg)}} cho phép gọi method của bất kỳ bean nào trong context. Spring Security tự động truyền:
   - {{authentication}}: object {{Authentication}} hiện tại (có sẵn trong SecurityContext)
   - {{#id}}: giá trị của tham số method có tên {{id}} (hoặc {{#a0}} cho tham số đầu tiên)
   Bean {{orderSecurity}} được tra theo tên qua BeanFactory nên scope nào cũng dùng được (mặc định singleton).
 
2. **Self-invocation bỏ qua proxy**: {{@PreAuthorize}} (và {{@PostAuthorize}}, {{@Secured}}) hoạt động nhờ **proxy AOP** (do {{@EnableMethodSecurity}} tạo). Chỉ lời gọi từ **bên ngoài qua proxy** mới kích hoạt kiểm tra. Gọi {{this.cancel()}} trong cùng class là self-invocation, bỏ qua proxy, nên biểu thức **không được đánh giá** — method chạy như bình thường không có authorize.
 
### Cách sửa self-invocation
- Tách logic authorize ra bean khác, inject và gọi qua bean đó.
- Hoặc dùng {{AopContext.currentProxy()}} sau khi bật {{@EnableAspectJAutoProxy(exposeProxy = true)}}.
 
### Trả lời phỏng vấn
"@PreAuthorize dùng SpEL, có thể gọi bean @Component với @beanName.method(authentication, #param). Nhưng nó dùng proxy AOP, nên this.method() trong cùng class bỏ qua kiểm tra — đây là bẫy self-invocation quen thuộc như @Transactional."
 
> Senior tip: khi review code, tìm các lời gọi this.method() tới method có @PreAuthorize/@PostAuthorize/@Secured — đó là nơi authorize "biến mất" mà không có cảnh báo.`
},
{
  id: 'qz-spring-089',
  topic: 'spring', level: 'senior',
  q: `Ứng dụng Spring Boot 3 dùng Spring Security 6. Password encoder được cấu hình:
~~~java
@Bean
PasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder(12); // strength = 12
}
~~~
Một user đăng ký với mật khẩu "Abc@123456". Bảng {{users}} lưu hash. Hôm sau, dev đổi strength thành 10 và deploy. User đăng nhập lại thì sao?`,
  options: [
    'Đăng nhập thất bại vì hash cũ (strength 12) không khớp với encoder mới (strength 10)',
    'Đăng nhập thành công: BCrypt encoder tự phát hiện strength từ hash đã lưu và verify đúng',
    'Ném exception vì strength không khớp giữa encode và verify',
    'Đăng nhập thành công nhưng hash được ghi đè lại bằng strength 10'
  ],
  answer: 1,
  explain: `**Đáp án đúng: đăng nhập thành công, BCrypt tự phát hiện strength từ hash.**
 
### Vì sao đúng
{{BCryptPasswordEncoder}} (và {{Pbkdf2PasswordEncoder}}, {{SCryptPasswordEncoder}}) lưu **cả tham số strength/salt/iterations** ngay trong chuỗi hash. Định dạng hash BCrypt:
~~~text
$2a$12$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy
 |  |  |
 |  |  └── salt (22 ký tự)
 |  └────── strength (cost factor = 12)
 └───────── thuật toán + version
~~~
Khi {{matches(rawPassword, storedHash)}}, encoder đọc strength từ hash (12) chứ **không** dùng strength của instance hiện tại (10). Do đó verify vẫn đúng. Khi user đổi mật khẩu lần sau, hash mới sẽ được tạo với strength 10.
 
### Vì sao các phương án còn lại sai
- **Thất bại vì strength không khớp**: đây là hiểu lầm phổ biến; encoder không dùng strength của instance để verify.
- **Ném exception**: BCrypt không ném exception khi strength khác; nó chỉ đọc từ hash.
- **Ghi đè hash ngay**: hash chỉ được cập nhật khi encode lại (ví dụ user đổi password), không phải lúc verify.
 
> Senior tip: migration strength an toàn: chỉ đổi strength trong config; user cũ vẫn đăng nhập được, hash mới sẽ dùng strength mới. Nếu muốn ép tất cả user cập nhật, có thể thêm cờ {{needsRehash}} hoặc kiểm tra strength khi login và encode lại.`
},
{
  id: 'qz-spring-090',
  topic: 'spring', level: 'senior',
  q: `Resource Server dùng JWT (Spring Security 6, {{oauth2ResourceServer().jwt()}}). Token có claim {{scope: "read write"}}, {{client_id: "mobile-app"}}, và {{exp}} hợp lệ. Cấu hình:
~~~java
.authorizeHttpRequests(a -> a
    .requestMatchers(HttpMethod.GET, "/api/**").hasAuthority("SCOPE_read")
    .requestMatchers(HttpMethod.POST, "/api/**").hasAuthority("SCOPE_write")
    .anyRequest().authenticated())
~~~
Request {{GET /api/orders}} với token trên bị từ chối (403). Nguyên nhân là gì?`,
  options: [
    'JWT parser mặc định không map claim "scope" thành authority; cần cấu hình JwtAuthenticationConverter',
    'Token thiếu claim "authorities" nên Spring không có authority nào để so khớp — nhưng JWT thường dùng "scope".',
    'hasAuthority yêu cầu exact match "read" chứ không phải "SCOPE_read" — nhưng tiền tố SCOPE_ là quy ước của Spring.',
    'GET /api/orders cần SCOPE_write vì là truy xuất dữ liệu quan trọng — nhưng GET dùng scope read, write chỉ cho POST.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: JWT parser mặc định không map claim "scope" thành authority; cần JwtAuthenticationConverter.**
 
### Vì sao đúng
Spring Security 6 khi parse JWT, mặc định tạo authority từ claim {{scope}} **chỉ khi** bạn cấu hình {{JwtAuthenticationConverter}} với {{setJwtGrantedAuthoritiesConverter}}. Mặc định, {{JwtAuthenticationConverter}} chỉ tạo authority từ claim {{authorities}} (nếu có) hoặc {{roles}}.
 
Claim {{scope: "read write"}} trong JWT **không tự động** thành {{SCOPE_read}} {{SCOPE_write}}. Bạn phải cấu hình:
~~~java
@Bean
JwtAuthenticationConverter jwtAuthenticationConverter() {
    JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
    converter.setJwtGrantedAuthoritiesConverter(jwt -> {
        String scope = jwt.getClaimAsString("scope");
        if (scope == null) return List.of();
        return Arrays.stream(scope.split(" "))
            .map(s -> "SCOPE_" + s)
            .map(SimpleGrantedAuthority::new)
            .collect(Collectors.toList());
    });
    return converter;
}

@Bean
SecurityFilterChain api(HttpSecurity http) throws Exception {
    return http
        .oauth2ResourceServer(oauth2 -> oauth2
            .authenticationManagerResolver(resolver -> resolver.jwt(jwtConfigurer -> jwtConfigurer.jwtAuthenticationConverter(jwtAuthenticationConverter())))
        )
        ...
        .build();
}
~~~
 
### Vì sao các phương án còn lại sai
- **Token thiếu claim authorities**: JWT thường dùng "scope" (OAuth2) chứ không phải "authorities" (Spring Security cụ thể).
- **hasAuthority yêu cầu exact match "read"**: {{hasAuthority("SCOPE_read")}} khớp authority {{SCOPE_read}} — tiền tố SCOPE_ là quy ước của Spring.
- **Cần SCOPE_write**: GET thường dùng read scope.
 
> Senior tip: luôn kiểm tra authority thực tế bằng breakpoint hoặc log {{authentication.getAuthorities()}} sau khi cấu hình converter. Đây là lỗi #1 khi setup resource server JWT.`
},
{
  id: 'qz-spring-091',
  topic: 'spring', level: 'lead',
  q: `CSRF protection trong Spring Security 6 với ứng dụng **Single Page Application (React/Vue)** gọi API REST stateless (JWT trong header Authorization). Cách cấu hình CSRF phù hợp nhất?`,
  options: [
    'Bật CSRF mặc định (cookie) và đọc token từ cookie XSRF-TOKEN gửi trong header X-XSRF-TOKEN',
    'Tắt CSRF hoàn toàn ({{csrf().disable()}}) vì API stateless JWT không có session cookie',
    'Dùng {{CsrfTokenRequestAttributeHandler}} để lưu token trong request attribute, FE đọc từ meta tag',
    'Bật CSRF với {{CookieCsrfTokenRepository.withHttpOnlyFalse()}} và FE gửi token trong header'
  ],
  answer: 1,
  explain: `**Đáp án đúng: tắt CSRF vì API stateless JWT không có session cookie.**
 
### Vì sao đúng
CSRF (Cross-Site Request Forgery) khai thác việc trình duyệt **tự động gửi cookie** (session cookie) khi request cross-origin. API REST stateless dùng JWT:
- JWT thường gửi trong header **Authorization: Bearer ...** (không phải cookie)
- Không có session cookie → trình duyệt không tự gắn credential → không có mặt tấn công CSRF
- Vì vậy **tắt CSRF là chuẩn** cho kiến trúc này.
 
### Vì sao các phương án còn lại sai
- **Bật CSRF mặc định (cookie)**: cần session cookie; JWT không dùng session cookie nên cơ chế này vô hiệu.
- **CsrfTokenRequestAttributeHandler**: dùng cho server-side rendering (Thymeleaf) nơi form đọc token từ attribute; không phù hợp SPA tách biệt.
- **CookieCsrfTokenRepository**: vẫn cần cookie; nếu bạn lưu JWT trong cookie httpOnly thì mới cần bật CSRF, nhưng lúc đó architecture đã khác (stateful cookie-based).
 
### Khi nào CẦN bật CSRF
- Ứng dụng web truyền thống (server-side rendering) dùng session cookie.
- SPA dùng **cookie httpOnly** để lưu access token (không dùng header Authorization).
- Form đăng nhập/đăng ký công khai (login page) — Spring Security bật CSRF mặc định cho form login.
 
> Senior tip: với JWT trong header Authorization, {{csrf().disable()}} là đúng. Nếu sau này đổi sang cookie httpOnly, hãy bật lại {{csrf()}} và cấu hình {{CookieCsrfTokenRepository.withHttpOnlyFalse()}} (để JS đọc được) hoặc dùng pattern double-submit cookie.`
},
{
  id: 'qz-jpa-042',
  topic: 'jpa', level: 'senior',
  q: `Entity {{Order}} có quan hệ {{@OneToMany(mappedBy = "order") List<OrderItem> items}} (mặc định LAZY). Code sau chạy trong transaction:
~~~java
List<Order> orders = orderRepo.findAll(); // 100 order
for (Order o : orders) {
    System.out.println(o.getItems().size()); // truy cập collection lazy
}
~~~
Log SQL cho thấy 101 câu SELECT. Vấn đề này gọi là gì và các cách sửa nào đúng?
 
~~~text
1. N+1 select problem: 1 câu lấy orders + 100 câu lấy items cho từng order
2. Eager loading problem: Hibernate load sẵn items nên chậm
3. Sửa bằng @EntityGraph(attributePaths = "items") trên method repository
4. Sửa bằng @BatchSize(size = 20) trên field items
5. Sửa bằng join fetch trong JPQL: select o from Order o join fetch o.items
~~~`,
  options: [
    '1, 3',
    '1, 4',
    '1, 3, 5',
    '2, 3, 4'
  ],
  answer: 2,
  explain: `**Đáp án đúng: N+1 select problem; sửa bằng @EntityGraph, @BatchSize, hoặc JOIN FETCH.**
 
### Vì sao đúng
- **N+1 select problem**: 1 câu SELECT lấy 100 order, sau đó **N=100** câu SELECT thêm — mỗi câu nạp items của một order. Nguyên nhân: {{@OneToMany}} mặc định **LAZY**, nên lúc {{findAll()}} chỉ load order; khi code gọi {{o.getItems()}}, Hibernate phải chạy câu SELECT riêng cho từng order.
- Ba cách sửa chuẩn:
  1. **JOIN FETCH**: {{@Query("select o from Order o join fetch o.items")}} — 1 câu SQL, trả về order kèm items. Cẩn thận: không dùng với Pageable (sẽ load toàn bộ rồi phân trang trong bộ nhớ, mã HHH90003004).
  2. **@EntityGraph**: {{@EntityGraph(attributePaths = "items")}} trên method repository — cho phép fetch graph tùy biến, dùng được với Pageable nếu không fetch collection.
  3. **@BatchSize(size = 20)**: trên field {{items}} — gom 20 order_id vào một câu {{SELECT ... WHERE order_id IN (...)}}, giảm từ 100 câu xuống 5 câu. An toàn với Pageable và nhiều collection.
 
### Vì sao các phương án còn lại sai
- **Eager loading problem**: ngược lại, LAZY mới gây N+1; EAGER sẽ load items ngay trong câu đầu (nhưng JPQL vẫn gây N+1 khi load bù, xem qz-jpa-009).
- Chỉ chọn 1 cách sửa: cả 3 cách đều đúng và dùng tùy ngữ cảnh.
 
> Senior tip: @BatchSize là "vũ khí im lặng" an toàn nhất cho collection to-many: không thay đổi câu query chính, không gây tích Descartes, dùng được với Pageable. Đặt {{hibernate.default_batch_fetch_size=20}} cho toàn app nếu không muốn annotate từng field.`
},
{
  id: 'qz-jpa-043',
  topic: 'jpa', level: 'senior',
  q: `Service đọc dữ liệu chỉ để hiển thị (không sửa), method có {{@Transactional(readOnly = true)}}. Phát biểu nào **KHÔNG** phải lợi ích của readOnly?`,
  options: [
    'Hibernate bỏ qua dirty checking và không giữ snapshot, giảm CPU và heap',
    'Connection JDBC được đặt read-only, cho phép driver/DB tối ưu hoặc routing sang read replica',
    'Transaction readOnly không cần connection từ pool (chạy không connection)',
    'Flush mode được đặt MANUAL, nên không có flush tự động lúc commit'
  ],
  answer: 2,
  explain: `**Đáp án đúng: readOnly vẫn cần connection từ pool.**
 
### Vì sao đúng
{{@Transactional(readOnly = true)}} mang lại các lợi ích thực tế:
1. **Bỏ dirty checking**: Hibernate đặt session read-only, flush mode MANUAL. Entity load ra không giữ snapshot, commit không duyệt entity để so sánh — tiết kiệm CPU/heap lớn với hàng nghìn entity.
2. **Connection read-only**: Spring gọi {{Connection.setReadOnly(true)}}. Driver có thể tối ưu (PostgreSQL chuyển transaction sang READ ONLY), {{AbstractRoutingDataSource}} có thể route sang read replica dựa trên {{TransactionSynchronizationManager.isCurrentTransactionReadOnly()}}.
3. **Flush mode MANUAL**: chỉ {{em.flush()}} gọi tay mới đẩy thay đổi; nhưng vì method chỉ đọc nên cũng không có gì để flush.
 
### Vì sao phương án "không cần connection" sai
Transaction read-only **vẫn lấy một connection từ pool** và giữ nó tới hết method. Nó không phải "chạy không connection". Connection được trả về pool sau khi method kết thúc (commit/rollback của transaction read-only là no-op về mặt dữ liệu nhưng vẫn đóng transaction).
 
### Cạm bẫy
Khi dùng routing sang replica, nhớ **replication lag**: luồng "ghi xong đọc lại ngay" phải đọc từ primary, nếu không user thấy dữ liệu cũ. Đừng để readOnly che lấp việc thiếu index hoặc query kém.
 
> Senior tip: pattern phổ biến là đặt {{@Transactional(readOnly = true)}} ở mức class service, rồi ghi đè {{@Transactional}} (mặc định readWrite) trên các method ghi.`
},
{
  id: 'qz-jpa-044',
  topic: 'jpa', level: 'senior',
  q: `Entity {{Product}} có {{@Version Long version}}. Hai request cùng cập nhật giá sản phẩm id=100:
~~~java
// Request A (version=5)          // Request B (version=5)
product.setPrice(90);              product.setPrice(80);
productRepo.save(product);         productRepo.save(product);
// A commit trước                  // B commit sau
~~~
Kết quả của request B?`,
  options: [
    'B bị chặn (block) cho tới khi A commit, rồi đọc bản ghi mới nhất',
    'B ném OptimisticLockException (Spring bọc thành ObjectOptimisticLockingFailureException): UPDATE kèm WHERE version=5 không khớp vì version đã thành 6',
    'B commit thành công và ghi đè price của A (last write wins)',
    'B ném StaleObjectStateException ngay khi gọi save()'
  ],
  answer: 1,
  explain: `**Đáp án đúng: B nhận OptimisticLockException khi flush, vì điều kiện version không khớp.**
 
### Vì sao đúng
- {{@Version}} thêm cột version. Lúc load, entity giữ version=5. Câu UPDATE của Hibernate: {{update product set price=?, version=6 where id=? and version=5}}.
- A commit trước: UPDATE khớp (DB version=5) → 1 dòng thay đổi, DB version thành 6.
- B commit sau: DB version đã là 6, câu UPDATE vẫn mang {{where version=5}} → **0 dòng** bị ảnh hưởng → Hibernate ném {{OptimisticLockException}} (Spring bọc thành {{ObjectOptimisticLockingFailureException}}, thường map sang HTTP 409).
- Lỗi xảy ra ở **flush lúc commit**, không phải lúc {{save()}}: save chỉ đưa entity vào hàng chờ. Do đó retry phải bọc **ngoài** transaction.
 
### Vì sao các phương án còn lại sai
- **Ghi đè bản A**: đó là "last write wins" — chính thứ @Version sinh ra để chặn.
- **Bị chặn (block)**: đó là pessimistic lock ({{SELECT ... FOR UPDATE}}, xem qz-jpa-017), không phải optimistic.
- **Ném ngay tại save**: save không chạy UPDATE; chỉ flush mới thực thi.
 
### Cách retry đúng
~~~java
@Retryable(retryFor = ObjectOptimisticLockingFailureException.class, maxAttempts = 3)
@Transactional(propagation = Propagation.REQUIRES_NEW)
public void updatePrice(Long id, BigDecimal price) { ... }
~~~
 
> Senior tip: optimistic hợp với tranh chấp thấp (form sửa hồ sơ). Với tranh chấp cao như trừ tồn kho flash sale, retry liên tục sẽ thừa — dùng câu UPDATE nguyên tử có điều kiện hoặc pessimistic lock. Đừng retry bên trong cùng transaction: entity cũ vẫn nằm trong session.`
},
{
  id: 'qz-jpa-045',
  topic: 'jpa', level: 'lead',
  q: `Entity dùng id tự sinh (SEQUENCE, allocationSize=50). Batch insert 5.000 dòng bằng {{saveAll}}, đã bật {{hibernate.jdbc.batch_size=50}} và {{hibernate.order_inserts=true}}. Log vẫn cho thấy 5.000 câu INSERT riêng lẻ. Nguyên nhân?`,
  options: [
    'Entity quên khai báo @GeneratedValue nên Hibernate không biết id tự sinh',
    'saveAll luôn chạy tuần tự; đổi sang parallelStream là batch được',
    'Thiếu hibernate.jdbc.batch_versioned_data=true cho entity có @Version',
    'Entity dùng GenerationType.IDENTITY: Hibernate phải INSERT ngay để lấy khóa, phá batch; đổi sang SEQUENCE + pooled optimizer'
  ],
  answer: 3,
  explain: `**Đáp án đúng: GenerationType.IDENTITY buộc Hibernate INSERT ngay để lấy khóa, phá vỡ batching.**
 
### Vì sao đúng
Với {{GenerationType.IDENTITY}}, cơ sở dữ liệu sinh khóa **ngay khi câu INSERT chạy** (identity column / auto_increment). Hibernate cần khóa đó để đưa entity vào persistence context (id là "địa chỉ" của entity trong sổ tay), nên nó **phải** thực thi INSERT ngay tại {{persist()}} rồi đọc generated key. Không thể hoãn để gom nhiều INSERT thành một batch → mỗi dòng một round-trip.
 
Với {{GenerationType.SEQUENCE}}, Hibernate gọi sequence một lần lấy **một khối** khóa ({{allocationSize = 50}}, pooled optimizer) rồi cấp dần trong bộ nhớ. Vì đã biết khóa trước, entity có thể nằm chờ trong session và INSERT được gom thành batch lúc flush.
 
Kèm theo: {{hibernate.order_inserts=true}} để các INSERT cùng bảng nằm cạnh nhau, và {{flush()}} + {{clear()}} mỗi lô để session không phình.
 
### Vì sao các phương án còn lại sai
- **Entity quên @GeneratedValue**: nếu thiếu @GeneratedValue thì Hibernate coi entity là "id gán tay", vẫn có thể batch (nếu id đã có) hoặc dùng merge.
- **saveAll chạy tuần tự**: batch_size làm việc ở mức JDBC, không phụ thuộc saveAll hay loop tay.
- **batch_versioned_data**: chỉ ảnh hưởng batch cho UPDATE/DELETE có @Version, không phải INSERT.
 
> Senior tip: trên PostgreSQL dùng SEQUENCE + allocationSize (nhớ để INCREMENT BY khớp allocationSize); MySQL không có sequence thì dùng TABLE generator. Với hàng chục triệu dòng, cân nhắc bỏ JPA: JdbcTemplate.batchUpdate hoặc COPY nhanh hơn một bậc.`
},
{
  id: 'qz-jpa-046',
  topic: 'jpa', level: 'senior',
  q: `Màn hình danh sách cần hiển thị 10.000 order, chỉ dùng 3 cột: id, mã đơn, trạng thái. Entity {{Order}} có 40 cột. Cách nào **tối ưu nhất** cho use case này?`,
  options: [
    'Dùng findAll() rồi stream().map(o -> new OrderRow(o.getId(), o.getCode(), o.getStatus()))',
    'Interface projection đóng: interface OrderRow { Long getId(); String getCode(); String getStatus(); } làm kiểu trả về',
    'Thêm @Transactional(readOnly = true) cho findAll()',
    'Đánh dấu 37 cột còn lại là @Basic(fetch = FetchType.LAZY)'
  ],
  answer: 1,
  explain: `**Đáp án đúng: interface projection đóng (closed projection).**
 
### Vì sao đúng
Khi trả entity đầy đủ, Hibernate SELECT **toàn bộ 40 cột**, tạo 10.000 entity managed, mỗi entity giữ snapshot cho dirty checking. Với màn hình chỉ cần 3 cột, đó là lãng phí I/O, heap và CPU.
 
Interface projection đóng (chỉ có getter ánh xạ thẳng thuộc tính) cho phép Spring Data sinh query **chỉ chọn các cột cần** và trả về proxy/tuple, **không phải entity managed**:
~~~java
interface OrderRow {
    Long getId();
    String getCode();
    String getStatus();
}

List<OrderRow> findAllProjectedBy(); // Spring Data hiểu tự động
~~~
Kết quả: query nhẹ, không entity trong persistence context, không dirty checking, ít heap.
 
### Vì sao các phương án còn lại sai
- **findAll rồi map**: vẫn SELECT đủ 40 cột và nạp 10.000 entity vào persistence context; map chỉ xảy ra sau đó.
- **readOnly = true**: bớt dirty checking nhưng vẫn SELECT đủ 40 cột và vẫn tạo entity.
- **@Basic(fetch = LAZY)**: với Hibernate, lazy cho cột thường chỉ có hiệu lực khi bật bytecode enhancement; nếu không thì bị bỏ qua. Mà kể cả có hiệu lực, vẫn tạo entity managed.
 
> Senior tip: quy tắc thực dụng — **đọc để hiển thị thì dùng projection/DTO, ghi thì dùng entity**. Trên bảng rộng có cột TEXT/JSONB lớn, chuyển màn hình danh sách sang projection thường giảm vài lần cả thời gian query lẫn heap.`
},
{
  id: 'qz-jpa-047',
  topic: 'jpa', level: 'senior',
  q: `Trong một transaction, persistence context đã có entity {{Invoice}} (managed). Code chạy bulk update xoá hàng loạt {{invoice_item}} của hoá đơn đó, rồi gọi {{itemRepo.findAllByInvoiceId(id)}}. Phát biểu nào đúng? (Chọn 2)`,
  multi: true,
  options: [
    'Câu bulk update đi thẳng xuống DB, bỏ qua persistence context; entity đã load trước đó vẫn giữ giá trị cũ trong bộ nhớ',
    'Nếu entity đó bị dirty và commit sau bulk update, dirty checking có thể ghi đè lại giá trị cũ lên dữ liệu vừa bulk update',
    'Nếu câu bulk update nằm trước lệnh find trong cùng transaction, find sẽ thấy dữ liệu mới vì bulk update ghi ngay xuống DB',
    '@Modifying luôn tự clear persistence context trước khi chạy câu bulk',
    'Bulk update không được phép chạy trong transaction'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: bulk update bỏ qua persistence context (entity cũ giữ giá trị cũ) và dirty checking sau đó có thể ghi đè.**
 
### Vì sao đúng
- Câu bulk ({{@Modifying @Query("update ...")}} hoặc {{delete ...}}) được Hibernate gửi **thẳng** xuống DB, không cập nhật các object đang nằm trong persistence context. Bạn update 500 dòng trong DB, nhưng 500 entity đã load trong session vẫn giữ snapshot cũ.
- Nguy hiểm nhất là **ghi đè ngược**: nếu một entity trong session đang dirty (khác snapshot), lúc flush Hibernate sinh UPDATE với giá trị trong bộ nhớ và **đè** lên giá trị DB vừa bị bulk update. Kết quả: thay đổi âm thầm biến mất.
- Cách phòng ngừa: {{@Modifying(clearAutomatically = true, flushAutomatically = true)}} — flush các thay đổi đang chờ **trước** khi chạy bulk, clear session **sau** đó để lần đọc sau lấy dữ liệu mới từ DB.
 
### Vì sao các phương án còn lại sai
- **Bulk trước find thì find thấy dữ liệu mới**: trong **cùng** transaction, câu bulk đã chạy và đã ghi xuống DB, nên find sau đó đọc đúng dữ liệu mới; **nhưng** nếu entity đã có trong persistence context, Hibernate trả về **bản trong bộ nhớ** (first-level cache) chứ không query DB.
- **@Modifying luôn tự clear**: mặc định **không**; {{clearAutomatically = true}} mới bật. Tương tự {{flushAutomatically}}.
- **Không được chạy trong transaction**: ngược lại, {{@Modifying}} thiếu {{@Transactional}} sẽ ném TransactionRequiredException.
 
> Senior tip: quy tắc thực dụng — bulk update chỉ dùng cho hàng nghìn dòng trở lên, và luôn bật clearAutomatically. Với vài chục dòng, load entity rồi sửa bằng setter an toàn và dễ đọc hơn nhiều.`
},
{
  id: 'qz-jpa-048',
  topic: 'jpa', level: 'senior',
  q: `Service (không có @Transactional) gọi {{repo.findById(id)}} trả về {{Order}}, rồi ở controller gọi {{order.getItems().count()}} để tính số sản phẩm. Exception nào xuất hiện?`,
  options: [
    'TransactionRequiredException ngay tại findById',
    'EntityNotFoundException vì items chưa được load',
    'Không exception, mọi quan hệ đều load kèm trong cùng câu SELECT',
    'LazyInitializationException khi controller truy cập items, vì transaction đã kết thúc và session đóng khi repo.findById trả về'
  ],
  answer: 3,
  explain: `**Đáp án đúng: LazyInitializationException khi truy cập collection lazy ngoài session.**
 
### Vì sao đúng
- Không có {{@Transactional}}, mỗi lần gọi repository method Spring mở một transaction ngắn, mở session, chạy SELECT rồi **đóng session**. Entity trả về là **detached**: nó có dữ liệu nhưng không còn "người theo dõi" để nạp thêm.
- {{items}} là collection lazy (mặc định to-many LAZY). Lúc load Order, items chưa được nạp. Khi controller gọi {{getItems().count()}}, Hibernate cần chạy một câu SELECT nữa nhưng session đã đóng → ném LazyInitializationException.
- Cách sửa: load đủ trong service đang có transaction — {{@EntityGraph(attributePaths = "items")}} trên method, hoặc {{join fetch}}, hoặc trả về DTO/projection đã tính sẵn số lượng.
 
### Vì sao các phương án còn lại sai
- **TransactionRequiredException**: chỉ xuất hiện khi chạy câu lệnh ghi/bulk ngoài transaction.
- **EntityNotFoundException**: xảy ra khi truy cập một proxy ({{getReference}}) mà hàng không tồn tại, không phải khi session đóng.
- **Không exception vì đã load kèm**: chỉ đúng nếu quan hệ EAGER hoặc đã fetch; ở đây là LAZY mặc định.
 
> Senior tip: LazyInitializationException thường xuất hiện **sau khi** tắt OSIV ({{spring.jpa.open-in-view=false}}) — đó là dấu hiệu bạn đang đọc dữ liệu ở tầng sai. Hãy chuyển việc "đếm/hiển thị" vào service, đừng để controller chạm vào collection.`
},
{
  id: 'qz-jpa-049',
  topic: 'jpa', level: 'lead',
  q: `Entity {{Inventory}} có {{@Version}} và {{@OneToMany(mappedBy = "inventory", cascade = ALL, orphanRemoval = true) List<StockMovement> movements}}. Cần trừ tồn kho 1 đơn vị dưới tải 5.000 request/giây trên **cùng** một dòng. Cách nào xử lý đúng? (Chọn 2)`,
  multi: true,
  options: [
    'Gọi quantity-- rồi save trong transaction dài, dùng @Version để đảm bảo đúng',
    'Dùng pessimistic lock (SELECT ... FOR UPDATE) rồi gọi API thanh toán bên ngoài trong lúc vẫn giữ lock',
    'Optimistic lock: load entity có @Version, trừ quantity rồi save, retry nhiều lần khi OptimisticLockException',
    'Câu UPDATE nguyên tử có điều kiện: update inventory set quantity = quantity - 1 where sku = ? and quantity >= 1, kiểm tra số dòng ảnh hưởng (1 là thành công, 0 là hết hàng)',
    'Đẩy phần "giữ chỗ" sang Redis (DECR hoặc Lua script), sau đó ghi bản ghi tồn kho chính thức qua hàng đợi'
  ],
  answer: [3, 4],
  explain: `**Đáp án đúng: UPDATE nguyên tử có điều kiện ở DB, hoặc đẩy việc giữ chỗ sang Redis rồi ghi sổ qua hàng đợi.**
 
### Vì sao đúng
- **UPDATE nguyên tử**: cả đọc, kiểm tra và ghi diễn ra trong một câu lệnh bên trong DB, không có vòng "đọc qua mạng → sửa trong JVM → ghi lại". Điều kiện {{quantity >= 1}} chặn bán quá tồn. Kiểm tra số dòng ảnh hưởng: 1 = thành công, 0 = hết hàng.
- **Redis + hàng đợi**: ở mức vài nghìn request/giây trên một khoá nóng, row lock của DB cũng là điểm nghẽn. Các hệ thống thật giữ "suất" bằng {{DECR}} hoặc Lua script (nguyên tử trong Redis), rồi ghi kho chính thức bất đồng bộ qua Kafka/SQS. Đổi lại: phải xử lý bù trừ, đối soát và idempotency khi ghi sổ.
- Cả hai đều tránh vòng read-modify-write qua JVM.
 
### Vì sao các phương án còn lại sai
- **Optimistic + retry nhiều lần**: 5.000 request cùng tranh một version → hầu hết đều thua, retry chỉ nhân tải (retry storm). Tỉ lệ lỗi và p99 tăng vọt.
- **Transaction dài giữ entity**: giữ lock và connection rất lâu, thông lượng sụp.
- **PESSIMISTIC_WRITE + gọi API thanh toán trong lúc giữ lock**: giữ lock trong lúc gọi mạng chậm → mọi request khác xếp hàng; timeout thanh toán có thể làm treo cả cụm.
 
> Senior tip: khoá nóng là bài toán "một dòng, nhiều writer". Giải pháp luôn là **giảm thời gian giữ lock** (một câu UPDATE nguyên tử) hoặc **giảm số writer tranh một khoá** (chia bucket tồn kho, hàng đợi, Redis). Đừng cố "tăng retry" để chữa nghẽn.`
},
{
  id: 'qz-jpa-050',
  topic: 'jpa', level: 'senior',
  q: `Entity {{Order}} có:
~~~java
@OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
private List<OrderItem> items = new ArrayList<>();

public void addItem(OrderItem item) {
    items.add(item);      // thiếu item.setOrder(this)
}
~~~
Trong một transaction, code tạo order mới, gọi {{addItem(item)}} rồi {{orderRepo.save(order)}} và commit. Cột {{order_item.order_id}} nhận giá trị nào?`,
  options: [
    'NULL (hoặc lỗi constraint nếu cột NOT NULL), vì phía sở hữu quan hệ là OrderItem.order và nó không được gán',
    'id của order, vì cascade ALL đã cập nhật khoá ngoại giúp',
    'Item không được lưu, vì cascade chỉ áp dụng khi gọi itemRepo.save(item)',
    'id của order, vì Hibernate tự đồng bộ hai phía của quan hệ hai chiều'
  ],
  answer: 0,
  explain: `**Đáp án đúng: order_id = NULL (hoặc vi phạm NOT NULL), vì owning side là OrderItem.order không được gán.**
 
### Vì sao đúng
- Trong quan hệ hai chiều, chỉ **owning side** (phía **không** có {{mappedBy}}, ở đây là {{OrderItem.order}}) quyết định giá trị khoá ngoại. Phía {{mappedBy}} chỉ là "gương" để đọc.
- {{cascade = ALL}} khiến item được persist cùng order, nhưng khi ghi cột order_id, Hibernate đọc {{item.getOrder()}} — đang null → ghi NULL.
- orphanRemoval không liên quan: nó chỉ quyết định "gỡ khỏi collection thì con có bị xoá không".
- Cách đúng là helper đồng bộ hai phía: {{items.add(item); item.setOrder(this);}}.
 
### Vì sao các phương án còn lại sai
- **Tự đồng bộ**: Hibernate không tự làm (trừ khi bật bytecode enhancement với association management, ít dùng).
- **Cascade cập nhật khoá ngoại**: cascade chỉ lan toả thao tác persist/remove, không ghi cột.
- **Item không được lưu**: cascade ALL từ order vẫn persist item; chỉ cột order_id sai.
 
### Cách đúng: helper đồng bộ hai phía
~~~java
public void addItem(OrderItem item) {
    items.add(item);
    item.setOrder(this);   // owning side phải được gán
}
~~~
 
> Senior tip: luôn để cột khoá ngoại NOT NULL ở DB (Flyway/Liquibase) để bug kiểu này nổ ngay trong test, thay vì âm thầm tạo dữ liệu mồ côi. Và đặt helper addItem/removeItem ở một chỗ duy nhất, đừng rải setOrder khắp service.`
},
{
  id: 'qz-jpa-051',
  topic: 'jpa', level: 'mid',
  q: `Flush mode mặc định của Hibernate là AUTO. Method sau có {{@Transactional}} (mặc định REQUIRED):
~~~java
public void process() {
    Order o = orderRepo.findById(7L).orElseThrow(); // SELECT
    o.setStatus(OrderStatus.PAID);                    // KHÔNG gọi save
    // không có flush() thủ công
}
~~~
Khi nào câu UPDATE cho status được chạy?`,
  options: [
    'Ngay tại dòng setStatus vì dirty checking chạy real-time',
    'Khi transaction commit (hoặc trước một query cần dữ liệu mới), do flush mode AUTO',
    'Không bao giờ, vì thiếu orderRepo.save(o)',
    'Khi method kết thúc, trước khi trả về cho caller'
  ],
  answer: 1,
  explain: `**Đáp án đúng: khi transaction commit (hoặc trước query cần dữ liệu mới), do flush mode AUTO.**
 
### Vì sao đúng
- {{findById}} chạy SELECT, đưa entity vào **persistence context** (first-level cache) kèm một **snapshot** (bản chụp trạng thái lúc load).
- {{setStatus}} chỉ sửa field trong bộ nhớ, **không có SQL** nào chạy lúc này.
- Lúc commit, Hibernate **flush**: so sánh entity managed với snapshot, thấy khác → sinh UPDATE. Flush mode mặc định của Hibernate là **AUTO**: flush trước khi commit VÀ trước những query cần dữ liệu mới (để kết quả query đúng).
- Nếu method là {{@Transactional(readOnly = true)}}, Spring đặt flush mode **MANUAL** nên sẽ không có UPDATE (và không dirty checking).
 
### Vì sao các phương án còn lại sai
- **Ngay tại setStatus**: setter chỉ đổi bộ nhớ; flush mới đẩy xuống DB.
- **Thiếu save thì không chạy**: với entity **managed**, dirty checking đủ; {{save()}} chỉ cần cho entity mới hoặc detached.
- **Khi method kết thúc**: method kết thúc và commit transaction là gần như cùng lúc, nhưng điểm chính xác là **flush lúc commit** (hoặc trước query), không phải "khi method return".
 
> Senior tip: vì dirty checking chạy trên toàn bộ entity managed, một method {{readOnly = false}} vô tình sửa field sẽ âm thầm ghi DB. Dùng readOnly cho method đọc để biến "quên" thành an toàn.`
},
{
  id: 'qz-security-038',
  topic: 'security', level: 'mid',
  q: 'Spring Security 6 yêu cầu cấu hình chuỗi bộ lọc bảo mật bằng cách khai báo bean {{SecurityFilterChain}}. Phát biểu nào mô tả đúng cơ chế chọn chuỗi cho một request?',
  options: [
    'Mỗi request đi qua tất cả các SecurityFilterChain theo thứ tự @Order',
    'Spring duyệt các chuỗi theo @Order tăng dần, chọn chuỗi đầu tiên có securityMatcher khớp request',
    'Chỉ chuỗi có @Order nhỏ nhất được dùng cho mọi request',
    'Request được phân chia ngẫu nhiên giữa các chuỗi để cân bằng tải'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Spring duyệt các chuỗi theo @Order tăng dần, chọn chuỗi đầu tiên có securityMatcher khớp.**

### Vì sao đúng
Trong Spring Security 6, mỗi {{SecurityFilterChain}} là một bộ lọc độc lập gắn với một {{securityMatcher}}. Khi request đến, Spring duyệt các chuỗi theo thứ tự {{@Order}} tăng dần và **chọn chuỗi đầu tiên** mà {{securityMatcher}} khớp. Ví dụ: chuỗi Order 1 matcher {{/api/**}} xử lý {{/api/orders}}; chuỗi Order 2 matcher {{/admin/**}} không bao giờ thấy request này. Đây là lý do thứ tự {{@Order}} rất quan trọng: nếu chuỗi 1 khai báo matcher rộng (ví dụ {{/**}}) đặt trước, nó sẽ "ăn" mọi request và các chuỗi sau thành vô dụng.

### Vì sao các phương án còn lại sai
- **Đi qua tất cả các chuỗi**: một request chỉ đi qua **một** chuỗi filter duy nhất, không nối tiếp. Đây khác với cách filter servlet truyền thống.
- **Chỉ chuỗi Order nhỏ nhất dùng cho mọi request**: chỉ đúng nếu matcher của nó khớp mọi request. Nếu matcher hẹp thì chỉ xử lý phần khớp.
- **Phân chia ngẫu nhiên**: không có cơ chế load balancing giữa các SecurityFilterChain.

> Senior tip: luôn đặt chuỗi **cụ thể** (matcher hẹp) lên trước (Order nhỏ), chuỗi **chung** ({{/**}}) xuống sau cùng. Thêm test dùng {{spring-security-test}}'s {{MockMvc}} để chắc mỗi endpoint đi đúng chuỗi mong muốn, tránh lỗ hổng "quên route" do matcher lỡ tay rộng.`
},
{
  id: 'qz-security-039',
  topic: 'security', level: 'senior',
  q: 'JWT access token (stateless) ký bằng thuật toán RS256, TTL 15 phút. Server dùng public key để verify chữ ký. Một kẻ tấn công đánh cắp token và chỉnh sửa claim {{"role": "user"}} thành {{"role": "admin"}}. Điều gì xảy ra khi token này gửi lên server?',
  options: [
    'Server verify chữ ký thất bại vì hash của payload đã đổi, từ chối token',
    'Server verify chữ ký thành công vì chỉ kiểm tra header, không kiểm tra payload',
    'Server accept token vì RS256 không bảo vệ integrity của payload',
    'Server ném exception do thuật toán không khớp'
  ],
  answer: 0,
  explain: `**Đáp án đúng: verify chữ ký thất bại vì hash của payload đã đổi, từ chối token.**

### Vì sao đúng
JWT (JSON Web Token) gồm 3 phần: {{header}}, {{payload}}, {{signature}}. Chữ ký được tính bằng cách ký **hash của header + payload** dùng private key (RS256). Khi verify, server dùng public key để kiểm tra chữ ký có khớp với header+payload hiện tại không. Nếu kẻ tấn công sửa payload, hash thay đổi, chữ ký không còn khớp → verify thất bại → token bị từ chối. Đây là tính chất **integrity** (toàn vẹn) của chữ ký số: không thể sửa payload mà không có private key.

### Vì sao các phương án còn lại sai
- **Chỉ kiểm tra header**: sai, chữ ký bao phủ cả header và payload.
- **RS256 không bảo vệ integrity**: ngược lại, RS256 (RSA + SHA-256) chính là cơ chế bảo vệ integrity và authenticity.
- **Thuật toán không khớp**: thuật toán trong header (alg) vẫn là RS256, không đổi; vấn đề là chữ ký không khớp dữ liệu.

> Senior tip: luôn dùng thuật toán bất đối xứng (RS256, ES256) cho JWT production thay vì HS256 (đối xứng), để resource server chỉ cần public key mà không cần chia sẻ secret. Kiểm tra {{alg}} trong header khớp với cấu hình server để chống algorithm confusion attack.`
},
{
  id: 'qz-security-040',
  topic: 'security', level: 'senior',
  multi: true,
  q: 'Hệ thống dùng JWT access token (TTL 15 phút) + refresh token (TTL 7 ngày, lưu trong DB, có rotation). Phát biểu nào đúng về cơ chế refresh token rotation? (Chọn 2)',
  options: [
    'Mỗi lần dùng refresh token, server trả về access token mới VÀ refresh token mới, rồi thu hồi (revoke) refresh token cũ',
    'Refresh token rotation chỉ cần thiết khi dùng HS256, với RS256 thì không cần',
    'Nếu kẻ tấn công đánh cắp refresh token và dùng trước user thật, server phát hiện vì refresh token cũ đã bị thu hồi (reuse detection)',
    'Refresh token không cần lưu trong DB nếu dùng JWT cho cả hai loại token',
    'Rotation làm user phải đăng nhập lại mỗi 15 phút'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: mỗi lần refresh trả access token mới + refresh token mới + thu hồi token cũ; reuse detection phát hiện token bị đánh cắp.**

### Vì sao đúng
Refresh token rotation là kỹ thuật: mỗi lần client gửi refresh token hợp lệ, server:
1. Kiểm tra refresh token trong DB (chưa hết hạn, chưa bị revoke).
2. **Thu hồi (revoke) refresh token cũ** ngay lập tức.
3. Tạo **cặp mới**: access token mới (TTL ngắn) + refresh token mới (TTL dài), lưu refresh token mới vào DB.

**Reuse detection**: nếu kẻ tấn công đánh cắp refresh token và dùng trước user thật, request của kẻ tấn công sẽ thành công (vì token chưa revoke), nhưng refresh token đó bị đánh dấu revoke. Khi user thật sau đó dùng cùng token đó, server thấy token đã revoke → **phát hiện reuse** → có thể thu hồi toàn bộ session của user (bảo vệ tài khoản).

### Vì sao các phương án còn lại sai
- **Chỉ cần với HS256**: rotation độc lập với thuật toán ký; nó bảo vệ refresh token (trạng thái) chứ không phải access token.
- **Không cần lưu trong DB**: rotation **bắt buộc** lưu trạng thái refresh token trong DB (hoặc Redis) để kiểm tra revoke. JWT cho refresh token không tự hủy được.
- **Đăng nhập lại mỗi 15 phút**: access token 15 phút, nhưng refresh token 7 ngày + rotation cho phép lấy access token mới mà không nhập lại mật khẩu.

> Senior tip: luôn triển khai reuse detection (revoke toàn bộ chuỗi token khi phát hiện reuse). Với refresh token, hãy lưu {{userId}}, {{clientId}}, {{issuedAt}}, {{revokedAt}}, {{replacedByTokenId}} để trace được chuỗi xoay vòng.`
},
{
  id: 'qz-security-041',
  topic: 'security', level: 'senior',
  q: 'Ứng dụng Spring Boot 3 dùng session cookie (JSESSIONID) để xác thực. Một trang web độc hại {{evil.com}} nhúng form ẩn tự submit POST tới {{/api/transfer}} của ứng dụng khi victim truy cập. Ví dụ victim đã đăng nhập, trình duyệt tự gửi cookie. Cấu hình Spring Security 6 nào ngăn chặn tấn công này?',
  options: [
    '{{http.csrf(csrf -> csrf.disable())}} để tắt CSRF vì API dùng cookie',
    '{{http.csrf(csrf -> csrf.csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse()))}} bật CSRF với cookie token',
    '{{http.csrf(csrf -> csrf.requireCsrfProtectionMatcher(request -> false))}} tắt CSRF cho mọi request',
    'Mặc định Spring Security 6 đã bật CSRF protection cho các request state-changing (POST, PUT, DELETE...) khi dùng session'
  ],
  answer: 3,
  explain: `**Đáp án đúng: Spring Security 6 mặc định bật CSRF protection cho request state-changing khi dùng session.**

### Vì sao đúng
CSRF (Cross-Site Request Forgery) khai thác việc trình duyệt **tự động gửi cookie** (session cookie) khi request cross-origin. Spring Security 6 mặc định:
- Bật CSRF protection cho các method state-changing: {{POST}}, {{PUT}}, {{DELETE}}, {{PATCH}}.
- Yêu cầu token CSRF (mặc định lưu trong session, hoặc qua {{CookieCsrfTokenRepository}}) phải có trong request (header {{X-CSRF-TOKEN}} hoặc parameter {{_csrf}}).
- Với ứng dụng truyền thống (server-side rendering Thymeleaf/JSP), token được render vào form hidden.

Trong tình huống trên, {{evil.com}} không thể đọc CSRF token của ứng dụng (Same-Origin Policy), nên request POST từ form ẩn sẽ thiếu token → Spring từ chối với 403.

### Vì sao các phương án còn lại sai
- **{{csrf().disable()}}**: tắt bảo vệ, mở cửa cho tấn công CSRF.
- **{{CookieCsrfTokenRepository.withHttpOnlyFalse()}}**: dùng cho SPA (React/Vue) đọc cookie bằng JS; không phải mặc định và không cần thiết cho server-side rendering.
- **{{requireCsrfProtectionMatcher(...)}} trả false**: tắt CSRF cho mọi request, tương tự disable.

> Senior tip: với API REST stateless dùng JWT trong header Authorization (không cookie), hãy **tắt CSRF** vì không có cookie để khai thác. Với ứng dụng dùng session cookie, giữ CSRF bật (mặc định). Luôn test bằng cách submit form từ domain khác để xác nhận 403.`
},
{
  id: 'qz-security-042',
  topic: 'security', level: 'lead',
  q: 'OAuth2 Authorization Code Flow với PKCE (Proof Key for Code Exchange) được thiết kế để bảo vệ điều gì trong public client (SPA, mobile app) không thể giữ client secret?',
  options: [
    'Bảo vệ access token không bị lộ trên URL redirect',
    'Ngăn chặn authorization code bị interception (đ nghe) và dùng bởi kẻ tấn công để đổi lấy token',
    'Mã hoá refresh token trong lưu trữ client',
    'Xác thực resource owner mà không cần password'
  ],
  answer: 1,
  explain: `**Đáp án đúng: ngăn chặn authorization code bị interception và dùng bởi kẻ tấn công.**

### Vì sao đúng
Trong Authorization Code Flow chuẩn, public client (SPA, mobile) không thể giữ {{client_secret}} an toàn. Kẻ tấn công có thể nghe thấy {{authorization_code}} trên redirect URI (qua log server, history trình duyệt, hoặc man-in-the-middle nếu không HTTPS). Nếu có code, kẻ tấn công có thể gọi {{/token}} endpoint (vì không cần client secret cho public client) để đổi lấy access token.

**PKCE (RFC 7636)** giải quyết bằng cách:
1. Client sinh ngẫu nhiên {{code_verifier}} (chuỗi dài, high-entropy).
2. Tính {{code_challenge = BASE64URL(SHA256(code_verifier))}} (hoặc plain).
3. Gửi {{code_challenge}} và {{code_challenge_method}} trong request {{/authorize}}.
4. Authorization server lưu {{code_challenge}}.
5. Khi đổi code lấy token ({{/token}}), client **bắt buộc** gửi {{code_verifier}}.
6. Server verify {{SHA256(code_verifier) == code_challenge}}.

Kẻ tấn công có code nhưng **không có code_verifier** → không đổi được token.

### Vì sao các phương án còn lại sai
- **Bảo vệ access token trên URL**: PKCE bảo vệ authorization code, không phải access token. Access token không bao giờ qua URL redirect (trừ Implicit Flow - đã deprecated).
- **Mã hoá refresh token**: PKCE không liên quan đến lưu trữ refresh token.
- **Xác thực resource owner**: đó là việc của bước {{/authorize}} (login, consent), PKCE chỉ bảo vệ bước trao đổi code.

> Senior tip: luôn bật PKCE ({{code_challenge_method=S256}}) cho mọi public client. Spring Authorization Server và các provider (Keycloak, Auth0, Google) đều hỗ trợ. Đừng dùng Implicit Flow (đã bị OAuth 2.1 deprecated).`
},
{
  id: 'qz-security-043',
  topic: 'security', level: 'mid',
  q: 'Hệ thống lưu mật khẩu user bằng BCrypt strength 12. Một dev mới đề xuất đổi sang Argon2id (memory=64MB, iterations=3, parallelism=4). Phát biểu nào đúng về việc chọn giữa BCrypt và Argon2id?',
  options: [
    'BCrypt tốt hơn vì đã được chứng minh qua thời gian, Argon2id còn mới và rủi ro',
    'Argon2id tốt hơn vì thiết kế chống GPU/ASIC qua tham số memory-hard, BCrypt chỉ CPU-hard',
    'Hai thuật toán tương đương, chỉ khác API; BCrypt strength 12 ≈ Argon2id memory=64MB',
    'Argon2id chỉ dùng cho hash file, không dùng cho mật khẩu'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Argon2id tốt hơn vì memory-hard, chống GPU/ASIC hiệu quả hơn BCrypt (chỉ CPU-hard).**

### Vì sao đúng
- **BCrypt**: "CPU-hard" — làm chậm bằng cách lặp nhiều vòng (cost factor). GPU hiện đại có thể parallel hóa tốt, giảm hiệu quả chống brute-force.
- **Argon2id** (biến thể của Argon2, thắng Password Hashing Competition 2015): **memory-hard** — yêu cầu lượng RAM lớn (ví dụ 64MB) cho mỗi lần hash. GPU/ASIC bị giới hạn bởi bandwidth bộ nhớ, rất khó parallel hóa hàng nghìn hash cùng lúc. Argon2id kết hợp Argon2i (chống side-channel) và Argon2d (chống GPU), cân bằng an toàn.

Spring Security 5.8+ hỗ trợ {{Argon2PasswordEncoder}} (cần dependency BouncyCastle). Cấu hình điển hình:
~~~java
new Argon2PasswordEncoder(16, 32, 4, 65536, 3); // (saltLength, hashLength, parallelism, memoryKiB=64MiB, iterations)
~~~

### Vì sao các phương án còn lại sai
- **BCrypt tốt hơn vì cũ**: "cũ" không đồng nghĩa "an toàn hơn". Argon2 được thiết kế hiện đại hơn, giải quyết điểm yếu GPU của BCrypt.
- **Tương đương**: không, memory-hard tạo rào cản lớn hơn cho attacker có phần cứng chuyên dụng.
- **Chỉ hash file**: Argon2 được thiết kế **chính thức cho password hashing**, không phải hash file.

> Senior tip: khi migrate từ BCrypt sang Argon2id, dùng {{DelegatingPasswordEncoder}} để hỗ trợ cả hai: hash cũ vẫn verify bằng BCrypt, hash mới dùng Argon2id. Không cần reset mật khẩu toàn bộ user.`
},
{
  id: 'qz-security-044',
  topic: 'security', level: 'senior',
  q: 'Endpoint {{GET /products?sort=price,asc}} cho phép client truyền động tham số {{sort}} để ORDER BY. Code backend nối chuỗi trực tiếp: {{"ORDER BY " + sort}}. Kẻ tấn công gửi {{sort=price,asc; DROP TABLE users; --}}. Điều gì xảy ra và cách phòng đúng?',
  options: [
    'JDBC driver tự chặn multiple statements, không có nguy hiểm',
    'SQL Injection: nếu driver cho phép multiple statements, bảng users bị xóa. Phòng bằng cách validate sort đối với whitelist các cột cho phép',
    'Chỉ có nguy hiểm nếu dùng PreparedStatement sai cách',
    'Spring Data JPA tự escape tham số sort nên an toàn'
  ],
  answer: 1,
  explain: `**Đáp án đúng: SQL Injection qua dynamic ORDER BY; phòng bằng whitelist cột cho phép.**

### Vì sao đúng
ORDER BY **không thể dùng parameter binding** ({{?}}) như WHERE — nó là một phần của cú pháp SQL, không phải giá trị. Nhiều dev sai lầm nghĩ "chỉ WHERE mới bị injection". Khi nối chuỗi {{"ORDER BY " + sort}}, kẻ tấn công có thể chèn SQL tùy ý:
- {{price,asc; DROP TABLE users; --}} (nếu driver cho multiple statements)
- {{price,asc; UPDATE users SET role='admin' WHERE id=1; --}}
- {{(SELECT CASE WHEN (1=1) THEN price ELSE password END)}} (blind injection)

**Cách phòng duy nhất an toàn**: **whitelist** các giá trị sort hợp lệ.
~~~java
Set<String> allowed = Set.of("price,asc", "price,desc", "name,asc", "createdAt,desc");
String safeSort = allowed.contains(sort) ? sort : "createdAt,desc";
query = "SELECT * FROM products ORDER BY " + safeSort;
~~~
Không dùng regex thay thế, không dùng "sanitize" — whitelist là chuẩn.

### Vì sao các phương án còn lại sai
- **JDBC tự chặn multiple statements**: nhiều driver (MySQL, PostgreSQL) cho phép multiple statements nếu bật flag ({{allowMultiQueries=true}}), và ngay cả khi tắt, injection vẫn có thể qua subquery hoặc UNION.
- **Chỉ PreparedStatement mới bị**: injection xảy ra ở **mọi nơi** nối chuỗi SQL, không chỉ PreparedStatement.
- **Spring Data JPA tự escape**: Spring Data JPA {{Sort}} object an toàn nếu bạn dùng API đúng ({{Sort.by("price")}}), nhưng nếu bạn tự viết query native và nối chuỗi thì **không** có bảo vệ tự động.

> Senior tip: đừng bao giờ cho client truyền thô tên cột/hướng sort. Luôn map từ enum hoặc code ngắn ({{"price_asc"}}) sang câu ORDER BY an toàn trong code server.`
},
{
  id: 'qz-security-045',
  topic: 'security', level: 'mid',
  q: 'IDOR (Insecure Direct Object Reference) xảy ra khi API endpoint trả về chi tiết đơn hàng chỉ dựa trên {{orderId}} trong path (ví dụ: ~~~text GET /api/orders/{orderId} ~~~), **không kiểm tra** người gọi có sở hữu đơn hàng đó. User A ({{id=10}}) đổi {{orderId}} từ 1001 sang 1002 (của User B) và thấy đơn hàng. Cách khắc phục cốt lõi là gì?',
  options: [
    'Dùng UUID thay vì Long cho orderId để kẻ tấn công không đoán được',
    'Kiểm tra quyền ở server: lấy principal từ token đã xác thực, so sánh với order.ownerId, trả 403 nếu không khớp',
    'Ẩn endpoint này khỏi tài liệu API (Swagger) để kẻ tấn công không biết',
    'Rate limit endpoint này để hạn chế số lần thử orderId'
  ],
  answer: 1,
  explain: `**Đáp án đúng: kiểm tra quyền ở server so sánh principal với owner của tài nguyên.**

### Vì sao đúng
IDOR là lỗi **authorization** (phân quyền), không phải lỗi định danh. UUID chỉ làm khó đoán (security by obscurity), không ngăn user hợp pháp truy cập tài nguyên người khác nếu họ biết ID (qua log, chia sẻ link, brute-force UUID v4 vẫn có collision). Rate limit chỉ chậm tấn công, không ngăn bản chất. Swagger không công khai không bảo vệ gì vì attacker có thể brute-force endpoint.

**Cách khắc phục đúng**: ở tầng service/controller, **luôn** kiểm tra quyền sở hữu trước khi trả dữ liệu:
~~~java
@GetMapping("/orders/{orderId}")
public OrderDto getOrder(@PathVariable Long orderId, Authentication auth) {
    Long userId = getUserIdFromAuth(auth); // từ JWT principal
    Order order = orderRepo.findByIdAndOwnerId(orderId, userId)
        .orElseThrow(() -> new AccessDeniedException("Không có quyền"));
    return OrderDto.from(order);
}
~~~
Query {{findByIdAndOwnerId}} đảm bảo chỉ trả đơn hàng của đúng user. Hoặc dùng Spring Security {{@PreAuthorize("@orderSecurity.isOwner(authentication, #orderId)")}}.

### Vì sao các phương án còn lại sai
- **UUID khó đoán**: security by obscurity; nếu ID lộ (log, email, referral) thì bảo vệ tan vỡ. Không thay thế được authorization check.
- **Ẩn khỏi Swagger**: attacker vẫn gọi được endpoint; Swagger chỉ là tài liệu.
- **Rate limit**: chỉ hạn chế tần suất, user kiên nhẫn vẫn truy cập được tài nguyên không phải của họ.

> Senior tip: IDOR là lỗi #1 trong OWASP API Top 10 (Broken Object Level Authorization). Luôn test với 2 user khác nhau và cùng một resource ID. Viết integration test: user A tạo order, user B gọi GET order của A → kỳ vọng 403.`
},
{
  id: 'qz-security-046',
  topic: 'security', level: 'senior',
  multi: true,
  q: 'Ứng dụng Spring Boot 3 có hai SecurityFilterChain: chuỗi A ({{@Order(1)}}) matcher {{/api/**}}, chuỗi B ({{@Order(2)}}) matcher {{/**}}. Cả hai đều dùng {{authorizeHttpRequests}}. Phát biểu nào đúng? (Chọn 2)',
  options: [
    'Request {{GET /api/orders}} được xử lý bởi chuỗi A; chuỗi B không bao giờ thấy request này',
    'Request {{GET /admin/dashboard}} được xử lý bởi chuỗi A vì matcher {{/api/**}} khớp tiền tố',
    'Nếu chuỗi A khai báo matcher {{/**}} (rộng) và Order 1, nó sẽ "ăn" mọi request, chuỗi B thành vô dụng',
    'Hai chuỗi chạy song song cho mỗi request để tăng bảo mật',
    'Thứ tự @Order không quan trọng, Spring tự sắp theo độ cụ thể của matcher'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: request {{/api/**}} đi chuỗi A; chuỗi matcher rộng Order thấp sẽ "ăn" mọi request làm chuỗi sau vô dụng.**

### Vì sao đúng
Trong Spring Security 6, mỗi {{SecurityFilterChain}} là bộ lọc độc lập với {{securityMatcher}}. Khi request đến, Spring duyệt các chuỗi theo **@Order tăng dần** và chọn **chuỗi đầu tiên** mà matcher khớp.
- {{GET /api/orders}}: khớp {{/api/**}} của chuỗi A (Order 1) → xử lý bởi A, dừng lại. Chuỗi B ({{/**}}) không bao giờ thấy.
- Nếu chuỗi A khai báo matcher {{/**}} (rộng nhất) và đặt {{@Order(1)}} (ưu tiên cao), nó khớp **mọi** request → chuỗi B và các chuỗi sau **hoàn toàn không bao giờ được chạy**. Đây là lỗi cấu hình phổ biến.

### Vì sao các phương án còn lại sai
- **{{/admin/dashboard}} đi chuỗi A**: matcher {{/api/**}} **không** khớp {{/admin/**}}.
- **Hai chuỗi song song**: một request chỉ đi qua **một** chuỗi duy nhất.
- **Spring tự sắp theo độ cụ thể**: không, thứ tự do {{@Order}} quyết định, không phải độ cụ thể của matcher. Dev phải chủ động đặt chuỗi cụ thể (matcher hẹp) Order thấp, chuỗi chung Order cao.

> Senior tip: quy tắc an toàn: **matcher hẹp (cụ thể) -> Order nhỏ (ưu tiên cao); matcher rộng (chung) -> Order lớn (ưu tiên thấp)**. Luôn test với {{MockMvc}} xác nhận mỗi endpoint đi đúng chuỗi mong muốn.`
},
{
  id: 'qz-security-047',
  topic: 'security', level: 'lead',
  multi: true,
  q: 'Resource Server dùng JWT (Spring Security 6, {{oauth2ResourceServer().jwt()}}). Token có claim {{"scope": "read write"}}, {{"client_id": "mobile-app"}}, {{"exp"}} hợp lệ. Cấu hình authority mapping đúng để {{hasAuthority("SCOPE_read")}} hoạt động? (Chọn 2)',
  options: [
    'Mặc định Spring Security tự map claim "scope" thành authority "SCOPE_read", "SCOPE_write"',
    'Cần cấu hình JwtAuthenticationConverter với JwtGrantedAuthoritiesConverter đọc claim "scope", tách bởi space, thêm tiền tố "SCOPE_"',
    'Claim "scope" trong JWT phải là mảng JSON {{["read", "write"]}} thay vì chuỗi',
    'Cần đặt {{jwt().jwtAuthenticationConverter(converter)}} trong SecurityFilterChain',
    'Spring Security chỉ đọc claim "authorities" hoặc "roles", không bao giờ đọc "scope"'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: cần JwtAuthenticationConverter đọc claim "scope" + tiền tố "SCOPE_", và đăng ký trong SecurityFilterChain.**

### Vì sao đúng
Spring Security 6 khi parse JWT, **mặc định không** map claim {{scope}} thành authority. Mặc định {{JwtAuthenticationConverter}} chỉ tạo authority từ claim {{authorities}} (nếu có) hoặc {{roles}}.
Claim {{scope: "read write"}} (chuỗi, tách bởi space, theo chuẩn OAuth2) **không tự động** thành {{SCOPE_read}} {{SCOPE_write}}. Bạn phải cấu hình:
1. {{JwtGrantedAuthoritiesConverter}} đọc claim {{scope}}, split space, map sang {{SimpleGrantedAuthority("SCOPE_" + s)}}.
2. Đăng ký converter vào {{JwtAuthenticationConverter}}.
3. Đăng ký converter vào {{SecurityFilterChain}} qua {{oauth2ResourceServer(oauth2 -> oauth2.authenticationManagerResolver(...))}} hoặc {{.jwt(jwt -> jwt.jwtAuthenticationConverter(converter))}}.

~~~java
@Bean
JwtAuthenticationConverter jwtAuthenticationConverter() {
    JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
    converter.setJwtGrantedAuthoritiesConverter(jwt -> {
        String scope = jwt.getClaimAsString("scope");
        if (scope == null) return List.of();
        return Arrays.stream(scope.split(" "))
            .map(s -> "SCOPE_" + s)
            .map(SimpleGrantedAuthority::new)
            .collect(Collectors.toList());
    });
    return converter;
}

@Bean
SecurityFilterChain api(HttpSecurity http) throws Exception {
    return http
        .oauth2ResourceServer(oauth2 -> oauth2
            .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter())))
        ...
        .build();
}
~~~

### Vì sao các phương án còn lại sai
- **Mặc định tự map scope**: sai, đây là lỗi #1 khi setup resource server JWT. Mặc định chỉ đọc claim {{authorities}}/{{roles}}.
- **Scope phải là mảng JSON**: JWT spec cho phép scope là chuỗi space-delimited (RFC 6749); Spring đọc được cả hai nếu cấu hình converter đúng.
- **Chỉ đọc authorities/roles**: sai, có thể đọc scope nếu cấu hình converter.

> Senior tip: luôn breakpoint hoặc log {{authentication.getAuthorities()}} sau khi cấu hình converter để xác nhận authority thực tế. Đây là lỗi phổ biến nhất khiến {{hasAuthority("SCOPE_read")}} luôn false dù token có scope read.`
},
 
{
  id: 'qz-security-048',
  topic: 'security', level: 'lead',
  q: 'Resource server nhận request với JWT access token vẫn đúng chữ ký nhưng claim {{exp}} đã là thời điểm trong quá khứ (token hết hạn 2 phút trước). Server phản hồi thế nào và vì sao?',
  options: [
    'Chấp nhận token vì chữ ký vẫn đúng, chữ ký không liên quan thời hạn',
    'Từ chối với 401, client dùng refresh token lấy access token mới',
    'Từ chối với 403 Forbidden vì hết quyền',
    'Chấp nhận nhưng chỉ ghi log cảnh báo'
  ],
  answer: 1,
  explain: `**Đáp án đúng: từ chối với 401, client dùng refresh token lấy access token mới.**

### Vì sao đúng
JWT access token có claim {{exp}} (expiration) là thời điểm hết hạn dạng Unix timestamp (số giây từ 1970). Khi verify token, resource server không chỉ kiểm tra chữ ký mà còn so {{exp}} với thời gian hiện tại. Token hết hạn nên server trả **401 Unauthorized** (kèm header {{WWW-Authenticate}}). Client (SPA, mobile) bắt 401 rồi gọi endpoint refresh với refresh token để lấy cặp token mới, không cần user nhập lại mật khẩu.

Phân biệt 401 và 403: **401** nghĩa là "chưa xác thực / phiên hết hạn" (thiếu token, chữ ký sai, token hết hạn). **403** nghĩa là "đã xác thực nhưng không đủ quyền". Hết hạn thuộc nhóm 401.

### Vì sao các phương án còn lại sai
- **Chấp nhận vì chữ ký đúng**: chữ ký chỉ bảo đảm toàn vẹn (không bị sửa), không bảo đảm còn hạn. Bỏ qua {{exp}} khiến token bị đánh cắp dùng được mãi mãi.
- **403 Forbidden**: 403 dành cho user đã đăng nhập nhưng thiếu quyền; hết hạn là 401.
- **Chấp nhận + log**: vô hiệu hoá cơ chế hết hạn, mở cửa cho token cũ.

> Senior tip: thêm "leeway" (clock skew) 30-60 giây khi validate {{exp}} để tránh lỗi lệch giờ giữa các server; nhưng đừng đặt quá lớn kẻo kéo dài thời gian sống của token đã hết hạn.`
},
{
  id: 'qz-security-049',
  topic: 'security', level: 'senior',
  multi: true,
  q: 'SPA cần lưu token để gọi API. So sánh lưu token trong cookie {{HttpOnly; Secure; SameSite=Lax}} với lưu trong {{localStorage}}. Phát biểu nào đúng? (Chọn 2)',
  options: [
    'Cookie HttpOnly không cho JavaScript đọc được token, giảm rủi ro bị đánh cắp qua XSS',
    'localStorage an toàn hơn cookie vì không gửi kèm mỗi request',
    'SameSite=Lax giúp giảm CSRF vì cookie không gửi trong request cross-site dạng POST',
    'Cookie HttpOnly bảo vệ hoàn toàn khỏi mọi tấn công XSS'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: HttpOnly chặn JS đọc token (giảm thiệt hại XSS); SameSite=Lax giảm CSRF.**

### Vì sao đúng
- **HttpOnly**: cờ trên cookie khiến trình duyệt không cho {{document.cookie}} đọc cookie đó. Nếu trang bị XSS, kẻ tấn công vẫn chạy được JS nhưng **không copy được token** ra ngoài, giảm thiệt hại.
- **SameSite=Lax**: cookie chỉ được gửi khi request cùng site; request POST cross-site (ví dụ form ẩn từ evil.com) không kèm cookie, nên chặn phần lớn CSRF. Lax vẫn cho phép cookie trong điều hướng GET top-level.
- **localStorage**: JS đọc/ghi tự do, nên XSS copy token dễ dàng. Đây là lý do token trong localStorage rủi ro hơn cookie HttpOnly.

### Vì sao các phương án còn lại sai
- **localStorage an toàn hơn**: ngược lại, localStorage là mục tiêu đầu tiên của XSS.
- **HttpOnly bảo vệ hoàn toàn khỏi XSS**: không, XSS vẫn thực thi hành động thay user (gọi API ngay trong trang) dù không đọc được token; HttpOnly chỉ chặn việc trích token.

> Senior tip: không có nơi lưu token là "hoàn hảo". Cookie HttpOnly + Secure + SameSite là mặc định an toàn nhất cho trình duyệt; nếu buộc dùng localStorage (API Bearer thuần) thì phải siết CSP và escape output để chặn XSS.`
},
{
  id: 'qz-security-050',
  topic: 'security', level: 'mid',
  q: 'Trong OAuth2 Authorization Code Flow, tham số {{state}} gửi kèm request {{/authorize}} có mục đích bảo mật chính là gì?',
  options: [
    'Mã hoá access token khi redirect về client',
    'Lưu refresh token an toàn phía client',
    'Chống CSRF/login CSRF: client sinh state ngẫu nhiên và so khớp khi nhận callback',
    'Thay thế hoàn toàn PKCE cho public client'
  ],
  answer: 2,
  explain: `**Đáp án đúng: state chống CSRF bằng cách so khớp giá trị ngẫu nhiên ở bước callback.**

### Vì sao đúng
Client sinh một chuỗi {{state}} ngẫu nhiên, gửi kèm request {{/authorize}} và lưu lại (session hoặc cookie). Authorization server trả nguyên vẹn {{state}} về {{redirect_uri}} khi callback. Client so {{state}} nhận được với {{state}} đã lưu; không khớp thì từ chối. Cơ chế này chặn **login CSRF / authorization code injection**: kẻ tấn công tự khởi tạo một luồng OAuth rồi ép victim hoàn tất callback bằng code của kẻ tấn công. Bản chất {{state}} là một "nonce" (số dùng một lần) để đối chiếu, **không mã hoá** gì cả.

### Vì sao các phương án còn lại sai
- **Mã hoá access token**: state không mã hoá; access token cũng không đi qua {{/authorize}}.
- **Lưu refresh token**: không liên quan; refresh token do bước {{/token}} trả về.
- **Thay PKCE**: state và PKCE giải quyết hai vấn đề khác nhau. PKCE chống việc authorization code bị chặn; state chống CSRF. Cần dùng **cả hai**.

> Senior tip: luôn bật đồng thời state (ngẫu nhiên, so khớp một lần) và PKCE ({{code_challenge_method=S256}}) cho public client; thiếu state thì vẫn dính login CSRF dù đã có PKCE.`
},
{
  id: 'qz-security-051',
  topic: 'security', level: 'mid',
  q: 'Hệ thống dùng {{BCryptPasswordEncoder}}. Một user đặt mật khẩu dài 100 ký tự. Phát biểu nào đúng về hành vi của BCrypt với mật khẩu này?',
  options: [
    'BCrypt hash toàn bộ 100 ký tự, không có giới hạn',
    'BCrypt báo lỗi và từ chối mật khẩu quá dài',
    'BCrypt chỉ dùng 72 byte đầu; phần sau byte 72 bị bỏ qua, hai mật khẩu khác nhau ở phần đuôi có thể cho cùng hash',
    'BCrypt mã hoá mật khẩu rồi mới hash nên không giới hạn độ dài'
  ],
  answer: 2,
  explain: `**Đáp án đúng: BCrypt chỉ dùng 72 byte đầu, phần dư bị bỏ qua âm thầm.**

### Vì sao đúng
Thuật toán BCrypt (dựa trên Blowfish) có giới hạn cố định **72 byte** cho đầu vào. Mọi byte sau byte thứ 72 bị **bỏ qua âm thầm**. Hệ quả: hai mật khẩu dài khác nhau nhưng giống hệt nhau ở 72 byte đầu (ví dụ cùng 72 byte rồi một bên thêm "x", một bên thêm "y") sẽ tạo ra **cùng một hash**, nên đăng nhập được bằng cả hai. Đây là cái bẫy "trộn lẫn": hệ thống tưởng đã hash đủ, thực ra đã đánh mất phần đuôi. Lưu ý 72 là **byte** chứ không phải ký tự; ký tự Unicode (tiếng Việt có dấu, emoji) thường chiếm nhiều hơn 1 byte.

### Vì sao các phương án còn lại sai
- **Hash toàn bộ 100 ký tự**: sai, có giới hạn 72 byte.
- **Báo lỗi**: BCrypt không báo lỗi, nó cắt âm thầm nên rất khó phát hiện.
- **Mã hoá rồi hash**: BCrypt không mã hoá; và dù có thì vẫn bị giới hạn đầu vào.

> Senior tip: nếu cần mật khẩu rất dài, hãy pre-hash bằng SHA-256 rồi Base64 trước khi đưa vào BCrypt (kỹ thuật "pre-hash/pepper") để vượt mốc 72 byte; hoặc dùng Argon2id vốn không có giới hạn này.`
},
{
  id: 'qz-security-052',
  topic: 'security', level: 'lead',
  q: 'Resource server verify JWT nhưng code không cố định (pin) thuật toán, mà đọc {{alg}} từ chính header của token. Kẻ tấn công sửa header thành {{"alg": "none"}} rồi bỏ phần signature. Nếu server tin alg, điều gì xảy ra?',
  options: [
    'Token được chấp nhận vì alg none nghĩa là không cần kiểm tra chữ ký',
    'Server luôn từ chối vì thiếu signature',
    'Server ném lỗi JSON parse',
    'Server tự chuyển sang RS256 mặc định'
  ],
  answer: 0,
  explain: `**Đáp án đúng: nếu tin alg=none, server bỏ qua kiểm tra chữ ký và chấp nhận token giả.**

### Vì sao đúng
{{none}} là thuật toán JWT nghĩa là "không ký". Nếu server để kẻ tấn công tự chọn thuật toán qua header {{alg}} và không pin danh sách thuật toán cho phép, kẻ tấn công đặt {{alg: none}}, sửa payload (ví dụ {{role: admin}}), bỏ signature, thì server verify "thành công" một cách rỗng và chấp nhận. Đây là tấn công **algorithm confusion / alg none** kinh điển. Cách phòng: **pin** thuật toán ở phía server (chỉ cho RS256 hoặc ES256), không bao giờ để token tự quyết định cách verify. Thư viện như Nimbus hay java-jwt đều có API chỉ định cứng thuật toán.

### Vì sao các phương án còn lại sai
- **Luôn từ chối vì thiếu signature**: chỉ đúng khi server pin thuật toán; nếu tin alg thì không.
- **JSON parse error**: token vẫn là JSON hợp lệ, parse không lỗi.
- **Chuyển RS256 mặc định**: không có cơ chế đó; server làm theo đúng alg trong token.

> Senior tip: trong Spring Security, cấu hình {{JwtDecoder}} với thuật toán cố định ({{NimbusJwtDecoder.withRsaPublicKey(...)}} hoặc {{withSecretKey(...)}}) để server pin RS256/ES256. Luôn có test token {{alg:none}} phải bị 401.`
},
{
  id: 'qz-security-053',
  topic: 'security', level: 'senior',
  multi: true,
  q: 'Ứng dụng dùng MyBatis. So sánh cú pháp #{param} và ${param} trong mapper XML, kèm lưu ý khi ORDER BY động. Phát biểu nào đúng? (Chọn 2)',
  options: [
    'Cú pháp #{param} dùng PreparedStatement binding, giá trị được escape an toàn, chống SQL injection',
    'Cú pháp ${param} nối thẳng chuỗi vào SQL, dễ SQL injection; với ORDER BY động phải whitelist cột',
    'Cú pháp ${param} cũng an toàn như #{param} vì MyBatis tự escape mọi giá trị',
    'ORDER BY không bao giờ dùng được #{param}, nên bắt buộc dùng ${param} và không cần kiểm tra gì'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: #{param} binding an toàn; \${param} nối chuỗi nguy hiểm, ORDER BY cần whitelist.**

### Vì sao đúng
Cú pháp #{param} sinh placeholder ? và bind qua PreparedStatement, nên driver escape giá trị, an toàn với mọi input. Cú pháp \${param} thay thẳng văn bản vào câu SQL trước khi gửi xuống DB, nên nếu param đến từ user thì sinh SQL injection. ORDER BY là **phần cú pháp** của câu SQL, không bind được bằng ?, nên MyBatis buộc dùng \${param} cho sort. Chính vì vậy với ORDER BY động **phải whitelist** giá trị sort ở server (map từ enum/mã cố định) trước khi đưa vào \${param}. Kết hợp đúng: WHERE luôn dùng #{param}, \${param} chỉ xuất hiện ở sort/tên bảng đã whitelist.

### Vì sao các phương án còn lại sai
- **\${param} an toàn như #{param}**: sai, \${param} là nối chuỗi thô, không escape.
- **ORDER BY bắt buộc \${param} và không cần kiểm tra**: vế "không cần kiểm tra" sai; chính vì dùng \${param} nên càng phải whitelist.

> Senior tip: quy ước an toàn: WHERE luôn dùng #{param}, \${param} chỉ dùng cho ORDER BY/tên bảng với giá trị map từ enum cố định. Review code mà thấy \${param} nhận input trực tiếp từ request là red flag.`
},
{
  id: 'qz-security-054',
  topic: 'security', level: 'senior',
  q: 'Endpoint DELETE /admin/users/{id} chỉ yêu cầu user đã đăng nhập (authenticated) mà không kiểm tra role. Một user thường đăng nhập vẫn gọi được API này và xoá user khác. Lỗi này thuộc loại nào và cách sửa cốt lõi?',
  options: [
    'Lỗi CSRF; sửa bằng cách thêm CSRF token vào header request',
    'Lỗi SQL injection; sửa bằng cách dùng PreparedStatement cho mọi câu lệnh',
    'Broken Function Level Authorization (thiếu kiểm tra quyền theo vai trò); sửa bằng {{@PreAuthorize("hasRole(ADMIN)")}} hoặc kiểm tra role ở server',
    'Lỗi IDOR do dùng UUID; sửa bằng cách đổi khóa chính sang kiểu Long tự tăng'
  ],
  answer: 2,
  explain: `**Đáp án đúng: thiếu kiểm tra vai trò (function-level authorization); sửa bằng @PreAuthorize hasRole.**

### Vì sao đúng
Xác thực (authentication) trả lời "bạn là ai"; phân quyền (authorization) trả lời "bạn được làm gì". Endpoint chỉ kiểm tra authenticated nên **mọi** user đã đăng nhập đều gọi được, đây là **Broken Function Level Authorization** (thiếu phân quyền theo chức năng/vai trò). Sửa cốt lõi là bắt buộc role ở phía server. Spring có method security:
~~~java
@EnableMethodSecurity
class SecurityConfig {}

@PreAuthorize("hasRole('ADMIN')")
@DeleteMapping("/admin/users/{id}")
public void deleteUser(@PathVariable Long id) { /* ... */ }
~~~
Ngoài ra có thể dùng {{authorizeHttpRequests}} với {{requestMatchers("/admin/**").hasRole("ADMIN")}}. Không dựa vào việc ẩn nút trên UI.

### Vì sao các phương án còn lại sai
- **Phương án "Lỗi CSRF; sửa bằng CSRF token"**: đây là user hợp lệ chủ động gọi, không phải giả mạo request cross-site từ trang khác.
- **Phương án "Lỗi SQL injection; sửa bằng PreparedStatement"**: không liên quan tới câu lệnh SQL, đây là lỗi phân quyền.
- **Phương án "Lỗi IDOR do dùng UUID; sửa bằng đổi sang Long"**: đây là lỗi phân quyền theo vai trò (ngang dọc), không phải truy cập trái phép object theo ID; đổi kiểu khóa không giải quyết được.

> Senior tip: khi phỏng vấn hãy tách bạch authentication vs authorization. Bật {{@EnableMethodSecurity}} và phủ @PreAuthorize cho mọi endpoint admin; viết test: user thường gọi /admin phải nhận 403.`
},
{
  id: 'qz-security-055',
  topic: 'security', level: 'mid',
  q: 'App dùng session cookie và đặt {{SameSite=Lax}} để chống CSRF. Phát biểu nào đúng về giới hạn của SameSite so với CSRF token?',
  options: [
    'SameSite=Lax loại bỏ hoàn toàn CSRF, không cần token nữa',
    'SameSite=Lax chặn phần lớn CSRF cross-site nhưng không phải lá chắn tuyệt đối; nên kết hợp CSRF token',
    'SameSite chỉ ảnh hưởng cookie, không liên quan gì tới CSRF',
    'SameSite=Strict khiến cookie gửi trong mọi request nên an toàn hơn Lax'
  ],
  answer: 1,
  explain: `**Đáp án đúng: SameSite=Lax giảm mạnh CSRF nhưng không tuyệt đối; nên kết hợp CSRF token.**

### Vì sao đúng
SameSite=Lax khiến cookie không được gửi trong các request POST/PUT/DELETE cross-site, nên chặn phần lớn CSRF. Nhưng vẫn còn khe hở: (1) cookie vẫn gửi trong điều hướng GET top-level, nên endpoint GET gây side-effect vẫn có thể bị lợi dụng; (2) "same-site" khác "same-origin", một subdomain bị chiếm (ví dụ evil.congty.com) vẫn tính là same-site và gửi được cookie; (3) trình duyệt cũ không hỗ trợ SameSite. Vì vậy chuẩn mực vẫn là **CSRF token** (synchronizer token) kết hợp SameSite để phòng thủ nhiều lớp.

### Vì sao các phương án còn lại sai
- **Phương án "SameSite=Lax loại bỏ hoàn toàn CSRF"**: không, còn khe hở GET và same-site subdomain.
- **Phương án "SameSite chỉ ảnh hưởng cookie, không liên quan CSRF"**: sai, SameSite là một lớp phòng CSRF.
- **Phương án "SameSite=Strict gửi mọi request nên an toàn hơn"**: ngược lại, Strict gửi **ít** cookie nhất (chỉ same-site), và còn làm hỏng luồng đăng nhập khi user bấm link từ site khác.

> Senior tip: phòng thủ theo lớp: CSRF token + SameSite + kiểm tra Origin/Referer cho request state-changing. Đừng trông cậy một biện pháp duy nhất.`
},
{
  id: 'qz-security-056',
  topic: 'security', level: 'senior',
  multi: true,
  q: 'API có cấu hình CORS. Phát biểu nào đúng về CORS và bảo mật? (Chọn 2)',
  options: [
    'CORS chặn được request từ curl/attacker vì họ cũng phải tuân theo chính sách',
    'CORS chỉ điều khiển việc trình duyệt cho JS trang khác đọc response; không phải cơ chế xác thực',
    'Đặt {{Access-Control-Allow-Origin: *}} cùng {{Access-Control-Allow-Credentials: true}} là cấu hình sai',
    'CORS bảo vệ server khỏi SQL injection'
  ],
  answer: [1, 2],
  explain: `**Đáp án đúng: CORS chỉ là chính sách phía trình duyệt (không xác thực); ACAO * kèm credentials là sai.**

### Vì sao đúng
CORS (Cross-Origin Resource Sharing) là cơ chế **của trình duyệt**: nó quyết định JS của origin A có được đọc response từ origin B hay không. CORS **không** xác thực danh tính và **không** chặn được client không phải trình duyệt (curl, Postman, server-to-server bỏ qua CORS hoàn toàn). Mục đích CORS là nới lỏng Same-Origin Policy một cách có kiểm soát, không phải để bảo mật. Cấu hình {{Access-Control-Allow-Origin: *}} cho phép mọi origin; kết hợp {{Access-Control-Allow-Credentials: true}} (cho gửi cookie) là mâu thuẫn và trình duyệt sẽ từ chối. Nếu server cố tình echo lại Origin kèm credentials thì biến thành lỗ hổng đọc dữ liệu cross-site.

### Vì sao các phương án còn lại sai
- **CORS chặn curl**: sai, curl không thực thi CORS; attacker gọi API trực tiếp thoải mái.
- **CORS chống SQL injection**: không liên quan, SQLi là lỗi tầng dữ liệu.

> Senior tip: whitelist origin cụ thể cho API có cookie, đừng để dấu *; và nhớ CORS không thay thế authorization, endpoint vẫn phải kiểm tra token và quyền ở server.`
},
{
  id: 'qz-security-057',
  topic: 'security', level: 'mid',
  q: 'Authorization Server không kiểm tra {{redirect_uri}} client gửi lên khớp CHÍNH XÁC với giá trị đã đăng ký (chỉ kiểm tra theo prefix). Kẻ tấn công lợi dụng điều này để redirect code về server của hắn. Rủi ro và cách sửa đúng là gì?',
  options: [
    'Không rủi ro vì code đã được mã hoá, attacker không thể đọc được',
    'Rủi ro thấp, chỉ cần bật HTTPS là đủ để bảo vệ toàn bộ luồng',
    'Chỉ ảnh hưởng refresh token, không ảnh hưởng authorization code',
    'Authorization code bị lộ cho attacker để đổi lấy token; sửa bằng so khớp redirect_uri CHÍNH XÁC (exact match) đã đăng ký'
  ],
  answer: 3,
  explain: `**Đáp án đúng: code lộ cho attacker; sửa bằng exact-match redirect_uri.**

### Vì sao đúng
{{redirect_uri}} là nơi authorization server trả {{code}}. Nếu chỉ kiểm tra prefix hoặc không kiểm tra, kẻ tấn công trỏ redirect về domain hắn kiểm soát (ví dụ prefix {{https://app.example.com}} nhưng host thật là {{https://app.example.com.evil.com}}), nhận được code qua callback rồi đổi lấy token. Phòng đúng: **đăng ký trước** danh sách redirect_uri và **so khớp tuyệt đối** (scheme + host + port + path) với từng request; không cho wildcard, không so theo prefix.

### Vì sao các phương án còn lại sai
- **Phương án "Không rủi ro vì mã hoá"**: code không được mã hoá, nó là bearer (ai giữ cũng dùng được).
- **Phương án "Chỉ cần HTTPS"**: HTTPS chống nghe lén nhưng không chống việc redirect sai địa chỉ.
- **Phương án "Chỉ refresh token"**: cả authorization code lẫn access token đều có thể lộ.

> Senior tip: redirect_uri exact match là yêu cầu bắt buộc của OAuth2 (RFC 6749). Test bằng cách gửi redirect_uri lạ (khác path, khác host, hoặc thêm ký tự @) phải bị từ chối.`
},
{
  id: 'qz-security-058',
  topic: 'security', level: 'lead',
  q: `Hệ thống dùng JWT access token stateless (không lưu trạng thái), thời gian sống 15 phút. Giám sát phát hiện một access token bị đánh cắp. Vì sao không thể "xóa" token ngay lập tức, và cách xử lý đúng là gì?`,
  options: [
    'Server xóa token đã ký khỏi bộ nhớ, lần sau verify sẽ thất bại',
    'JWT stateless: server không lưu token, không thu hồi trực tiếp; phải dùng deny-list (danh sách từ chối) lưu jti (mã nhận dạng token duy nhất) trong Redis/DB và kiểm tra mỗi request',
    'Server đổi public key dùng verify, chỉ token bị đánh cắp mà hết hiệu lực',
    'Gọi endpoint chuẩn /jwt/revoke của JWT để thu hồi token'
  ],
  answer: 1,
  explain: `**Đáp án đúng: JWT stateless không thu hồi trực tiếp; cần deny-list lưu jti và kiểm tra mỗi request.**

### Cái gì và vì sao cần
JWT (JSON Web Token) là chuỗi gồm ba phần: header, payload, signature. access token stateless nghĩa là sau khi server ký và gửi cho client, server **không lưu lại** token đó ở bất kỳ nơi nào. Mỗi lần client gửi request, server chỉ verify chữ ký và xem claim exp (thời gian hết hạn). Vì không có cơ sở dữ liệu danh sách token đã phát hành, server không có cách nào "kéo lại" một token đã cho ra ngoài.

### Hoạt động thế nào
Khi một access token bị đánh cắp, attacker giữ được token đó đến thời điểm hết hạn (ở đây 15 phút sau khi phát hành). Để thu hồi sớm hơn, mô hình thực tế làm như sau:
1. Khi phát hành token, gắn claim {{jti}} (JWT ID, mã nhận dạng duy nhất cho từng token).
2. Lưu {{jti}} vào deny-list (ví dụ Redis hoặc bảng DB) với thời gian hết hạn bằng thời gian còn lại của token.
3. Mỗi request, sau khi verify chữ ký thành công, server tra deny-list: nếu {{jti}} có trong danh sách → từ chối với 401 Unauthorized.

Ví dụ số liệu: token bị đánh cắp lúc 10:00, hết hạn 10:15. Thêm jti vào deny-list với TTL 15 phút. Lúc 10:05 attacker gửi request kèm token → server thấy jti trong danh sách từ chối → chặn ngay.

### Lỗi hay gặp
Sai lầm phổ biến: nghĩ "xóa token ở server là xong". Với JWT stateless, server không tra bản lưu khi verify, nên xóa bản lưu (nếu có) không tác dụng gì.

### Trả lời mẫu khi phỏng vấn
"JWT stateless không thu hồi trực tiếp. Tôi sẽ thiết kế access token TTL ngắn (15 phút), gắn claim jti, lưu deny-list trong Redis và kiểm tra mỗi request; token nghi ngờ bị đánh cắp đưa vào deny-list ngay. Refresh token được lưu trạng thái trong DB để thu hồi và xoay vòng khi cần."

> Senior tip: deny-list chỉ nên lưu token **đã bị thu hồi sớm** (bị đánh cắp, logout), không phải tất cả token đã phát hành; nếu không danh sách sẽ lớn bằng số token ra ngoài, mất ý nghĩa của mô hình stateless.`
},
{
  id: 'qz-security-059',
  topic: 'security', level: 'senior',
  q: `Spring Security 6 có hai bean {{SecurityFilterChain}}: A ({{@Order(1)}}, securityMatcher chỉ khớp {{/api/**}}) và B ({{@Order(2)}}, **không khai báo securityMatcher**). Request {{GET /api/orders}} đi vào chuỗi nào?`,
  options: [
    'B, vì chain không securityMatcher được ưu tiên xử lý mọi request',
    'Cả hai chain chạy tuần tự cho cùng một request',
    'A, vì duyệt theo {{@Order}} tăng dần, chọn chain đầu tiên có securityMatcher khớp; chain không matcher chỉ làm mặc định cho request còn lại',
    'Spring báo lỗi khởi động vì chain B thiếu securityMatcher'
  ],
  answer: 2,
  explain: `**Đáp án đúng: request {{/api/orders}} vào chain A; chain không khai báo matcher là chain mặc định (catch-all) cho những request không khớp chain nào trước đó.**

### Cái gì và vì sao cần
Mỗi {{SecurityFilterChain}} là một "bức tường" bộ lọc bảo mật riêng, có thể đi kèm {{securityMatcher}} để lọc request theo URL, header... Khi request đến, Spring Security duyệt các chain theo thứ tự {{@Order}} từ nhỏ đến lớn và **dừng tại chain đầu tiên** mà matcher khớp request. Chain không khai báo matcher khớp **mọi** request, nhưng chỉ được đến khi các chain trước không khớp.

### Hoạt động thế nào
- {{GET /api/orders}}: khớp matcher {{/api/**}} của chain A (Order 1) → Spring chọn A, dừng ngay. Chain B (Order 2) không bao giờ thấy request này.
- {{GET /trang-chu}}: không khớp {{/api/**}} của A → sang B, matcher của B khớp mọi request → vào B.

Quy tắc thiết kế: chain **cụ thể** (matcher hẹp) đặt trước (Order nhỏ), chain **chung** (matcher rộng hoặc không matcher) đặt sau. Nếu chain A khai báo matcher {{/**}} (rộng nhất) ở Order 1, nó sẽ "ăn" mọi request và chain B hoàn toàn vô dụng — đây là lỗi cấu hình phổ biến.

### Ví dụ số liệu
Giả sử có 3 chain: Order 1 matcher {{/api/**}}, Order 2 matcher {{/admin/**}}, Order 3 không matcher. Request {{/api/orders}} vào chain 1; request {{/admin/users}} vào chain 2; request {{/trang-chu}} vào chain 3. Mỗi request chỉ đi qua đúng một chain.

### Lỗi hay gặp
Nghĩ một request đi qua nhiều chain nối tiếp. Sai — một request chỉ đi qua **một** chain duy nhất, khác với filter servlet truyền thống.

### Trả lời mẫu khi phỏng vấn
"Spring chọn chain đầu tiên theo thứ tự @Order có matcher khớp request. Chain không matcher khớp mọi request nên dùng làm chain mặc định cuối cùng. Đặt chain cụ thể trước, chain chung sau, và viết test bằng MockMvc xác nhận mỗi endpoint đi đúng chain mong muốn."

> Senior tip: luôn đặt chain matcher hẹp (ví dụ {{/api/**}}, {{/actuator/**}}) lên trước, chain {{/**}} xuống cuối; kiểm tra với MockMvc mỗi endpoint bảo mật đúng chain, tránh lỗ hổng "quên route" do matcher sai.`
},
{
  id: 'qz-security-060',
  topic: 'security', level: 'senior',
  multi: true,
  q: 'OAuth2 Authorization Code Flow với PKCE (Proof Key for Code Exchange) cho public client (SPA, ứng dụng di động không giữ client secret), phát biểu nào đúng? (Chọn 2)',
  options: [
    'Client sinh {{code_verifier}} ngẫu nhiên cao entropy và gửi {{code_challenge = BASE64URL(SHA256(code_verifier))}} trong yêu cầu {{/authorize}}',
    '{{code_challenge_method=plain}} khuyên dùng như {{S256}}, chỉ khác về tốc độ tính toán',
    'Authorization server lưu {{code_challenge}}; khi đổi mã code lấy token ở điểm cuối {{/token}}, client gửi {{code_verifier}}, server băm rồi so sánh',
    'PKCE thay thế hoàn toàn {{client_secret}} cho confidential client'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: client sinh code_verifier, gửi code_challenge (băm SHA-256) ở /authorize; server lưu lại và yêu cầu code_verifier ở /token để so sánh.**

### Cái gì và vì sao cần
Public client (SPA, ứng dụng di động) không thể giữ {{client_secret}} bí mật: mã ứng dụng dễ dàng bị dịch ngược hoặc xem qua công cụ phát triển trình duyệt. Trong luồng Authorization Code Flow chuẩn, attacker có thể nghe thấy {{authorization_code}} trên URL chuyển hướng (qua log máy chủ, lịch sử trình duyệt, hoặc nghe lén nếu không HTTPS), rồi gọi điểm cuối {{/token}} đổi lấy access token vì public client không cần client_secret. PKCE (RFC 7636) giải quyết bằng cách ràng buộc mã code với một giá trị chỉ client thực sự biết.

### Hoạt động thế nào
1. Client sinh {{code_verifier}} (chuỗi ngẫu nhiên dài, ví dụ 43–128 ký tự).
2. Tính {{code_challenge = BASE64URL(SHA256(code_verifier))}} (hoặc plain).
3. Gửi {{code_challenge}} và {{code_challenge_method}} trong yêu cầu {{/authorize}}.
4. Server lưu {{code_challenge}} kèm mã code.
5. Khi đổi mã code lấy token ở điểm cuối {{/token}}, client **bắt buộc** gửi {{code_verifier}}.
6. Server verify {{SHA256(code_verifier) == code_challenge}}.

Attacker có mã code nhưng không có {{code_verifier}} → không đổi được token.

### Ví dụ số liệu
code_verifier 128 ký tự → attacker brute-force gần như không thể trong thời gian hợp lý.

### Lỗi hay gặp
Nghĩ plain bằng đẳng S256. Plain chỉ nên dùng khi client **không thể** tính SHA-256 (hầu như không còn trường hợp nào); S256 mới là giá trị khuyên dùng.

### Trả lời mẫu khi phỏng vấn
"PKCE bảo vệ mã authorization code bị nghe lén ở public client: client tạo code_verifier, gửi code_challenge = base64url(sha256(code_verifier)) ở bước authorize, server lưu và kiểm tra code_verifier ở bước token. S256 là bắt buộc cho public client hiện đại; PKCE không thay thế client_secret của confidential client."

> Senior tip: luôn bật đồng thời {{state}} (chống CSRF đăng nhập) và PKCE {{code_challenge_method=S256}} cho public client; thiếu state vẫn dính login CSRF dù đã có PKCE.`
},
{
  id: 'qz-security-061',
  topic: 'security', level: 'mid',
  q: `SPA lưu JWT access token trong cookie {{HttpOnly; Secure; SameSite=Lax}} và gửi cookie khi gọi API cùng origin. Spring Security cấu hình {{oauth2ResourceServer().jwt()}} (stateless). Phát biểu đúng về CSRF (Cross-Site Request Forgery, giả mạo yêu cầu giữa các trang) là gì?`,
  options: [
    'Stateless JWT nên tắt CSRF hoàn toàn, cookie không ảnh hưởng',
    'CSRF chỉ xảy ra khi token nằm {{localStorage}}',
    '{{SameSite=Lax}} đã chặn đủ CSRF, không cần CSRF token thêm',
    'Token trong cookie được trình duyệt gửi tự động ở mỗi request cùng origin, nên request thay đổi trạng thái vẫn cần CSRF protection'
  ],
  answer: 3,
  explain: `**Đáp án đúng: JWT nằm trong cookie vẫn dễ bị CSRF vì trình duyệt tự động kèm cookie; cần CSRF protection cho request thay đổi trạng thái.**

### Cái gì và vì sao cần
CSRF khai thác việc trình duyệt **tự động gửi cookie của domain** cùng với request cross-origin. Nếu access token nằm trong cookie, mỗi khi trình duyệt gửi request đến API của bạn (dù request được khởi tạo từ trang khác), cookie kèm theo → server xác thực token hợp lệ và thực hiện hành động thay người dùng. CSRF là lỗ hổng **phía trình duyệt + cookie**, không liên quan đến JWT stateless hay stateful.

### Hoạt động thế nào
Victim đã đăng nhập, cookie JWT của {{app.com}} nằm trong trình duyệt. Victim truy cập {{evil.com}}, trang đó có form ẩn tự submit POST tới {{app.com/api/chuyen-khoan}}. Trình duyệt tự đính kèm cookie JWT của app.com. Nếu API không kiểm tra CSRF token, server verify chữ ký JWT hợp lệ và thực hiện chuyển khoản.

### Phân biệt hai cách lưu JWT
- JWT trong header {{Authorization: Bearer <token>}} (gửi bằng JavaScript): trình duyệt **không tự động gửi** → CSRF không áp dụng (thường tắt CSRF cho API stateless này).
- JWT trong cookie: trình duyệt tự động gửi → CSRF áp dụng như session cookie.

### Lỗi hay gặp
Nghĩ "stateless JWT = không cần CSRF". Đúng chỉ khi token **không** được lưu trong cookie. SameSite=Lax giúp chặn phần lớn yêu cầu POST cross-site nhưng không phải lá chắn tuyệt đối (xem câu về phương thức GET thay đổi trạng thái).

### Trả lời mẫu khi phỏng vấn
"Nếu JWT để trong cookie HttpOnly, trình duyệt gửi kèm mỗi request cùng origin nên vẫn cần CSRF protection cho POST/PUT/DELETE. Nếu JWT để trong header Authorization và gửi bằng JavaScript, CSRF không liên quan. SameSite=Lax là phòng thủ lớp thêm, không thay thế CSRF token."

> Senior tip: với JWT trong cookie, hãy bật CSRF (hoặc dùng mô hình Double Submit Cookie) và SameSite=Strict/Lax; với JWT trong header Authorization, tắt CSRF và chỉ quan tâm XSS (token có thể bị JavaScript đọc).`
},
{
  id: 'qz-security-062',
  topic: 'security', level: 'senior',
  q: `Hệ thống dùng {{BCryptPasswordEncoder}} strength 10. Sau hai năm, phần cứng mạnh hơn, team muốn strength 14 cho mật khẩu **mới**. Cách xử lý mật khẩu cũ đã lưu trong DB là gì?`,
  options: [
    'Khi user đăng nhập thành công bằng mật khẩu cũ, hash lại với strength mới và lưu (còn gọi {{upgradeEncoding}}) — dần dần di chuyển toàn bộ hệ thống',
    'Tăng strength rồi hash lại toàn bộ mật khẩu đã lưu trong DB ngay lập tức',
    'Giữ strength 10 vĩnh viễn để không làm hỏng mật khẩu cũ',
    'Yêu cầu toàn bộ user reset mật khẩu trước khi tăng strength'
  ],
  answer: 0,
  explain: `**Đáp án đúng: khi user đăng nhập thành công, kiểm tra encoder cũ; nếu mật khẩu đúng và strength cũ, hash lại với strength mới và lưu (upgradeEncoding). Di chuyển dần dần khi từng user đăng nhập.**

### Cái gì và vì sao cần
BCrypt strength (cost factor) quyết định số vòng lặp băm: strength 10 khoảng 2^10 vòng, strength 14 khoảng 2^14 vòng (gấp 16 lần chi phí). Tăng strength làm chậm brute-force khi attacker trộm DB, nhưng **không thể hash lại mật khẩu cũ mà không biết mật khẩu gốc** — hàm băm là một chiều, không đảo ngược được.

### Hoạt động thế nào
Spring Security cung cấp phương thức {{PasswordEncoder.upgradeEncoding}}:
1. User đăng nhập, hệ thống verify bằng encoder cũ (strength 10) → đúng.
2. Lúc này hệ thống **biết** rawPassword (mật khẩu người dùng vừa nhập trên form).
3. Hash rawPassword bằng encoder mới (strength 14), lưu đè hash cũ trong DB.
4. Lần đăng nhập tiếp theo, user dùng encoder mới.
User không đăng nhập trong thời gian dài vẫn giữ hash cũ, verify bình thường. Không cần yêu cầu ai reset mật khẩu.

### Lỗi hay gặp
Nghĩ "tăng strength là xong" — hash cũ strength 10 vẫn được verify bình thường, attacker vẫn brute-force được những hash cũ trong khoảng thời gian dài (cho đến khi user đó đăng nhập và được hash lại). Nên ưu tiên hash lại cho các tài khoản đặc quyền (admin) sớm.

### Trả lời mẫu khi phỏng vấn
"BCrypt không thể hash lại mà không có password gốc. Tôi sẽ cấu hình DelegatingPasswordEncoder hoặc gọi upgradeEncoding ngay sau khi verify thành công: hash lại với strength mới và lưu. Admin và user đăng nhập thường xuyên được hash lại sớm; phần còn lại chuyển đổi dần dần theo thời gian."

> Senior tip: kết hợp tăng strength với giới hạn độ dài mật khẩu hợp lý và giám sát số lần sai mật khẩu; strength cao quá làm chậm việc login chính chủ (ví dụ strength 16 có thể mất khoảng 1 giây mỗi lần verify).`
},
{
  id: 'qz-security-063',
  topic: 'security', level: 'mid',
  q: `API cho phép client truyền tên cột để sắp xếp. Dev dùng JPA Criteria: {{root.get(sort)}} với {{sort}} lấy trực tiếp từ request. Phát biểu đúng là gì?`,
  options: [
    '{{root.get}} tự bind tham số nên không bị SQL injection, accepts bất kỳ chuỗi sort nào',
    'Criteria API tạo {{Path}} từ metamodel nên tránh SQL injection, nhưng sort không phải thuộc tính của entity ném {{IllegalArgumentException}}; cần whitelist các cột cho phép trước khi gọi {{root.get}}',
    'Dùng native query nối chuỗi {{"ORDER BY " + sort}} an toàn hơn vì DB tự validate tên cột',
    'Parameter binding {{?}} dùng được cho mệnh đề {{ORDER BY}} nên an toàn'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Criteria API tránh SQL injection vì tạo Path từ metamodel, nhưng tên cột không hợp lệ ném lỗi; vẫn cần whitelist các cột cho phép.**

### Cái gì và vì sao cần
Trong SQL, mệnh đề ORDER BY là **cú pháp câu lệnh**, không phải dữ liệu. Nên parameter binding {{?}} (PreparedStatement) **không dùng được** cho tên cột hoặc hướng sắp xếp — bạn chỉ bind được giá trị (ví dụ WHERE ten = ?). Nếu nối thẳng chuỗi từ client vào ORDER BY, attacker có thể chèn SQL tùy ý (xem câu về SQL injection qua ORDER BY động qua native query).

### Hoạt động thế nào
JPA Criteria API: {{root.get("gia")}} sinh đường dẫn thuộc tính từ **metamodel** của entity (tương đương cột SQL đã được whitelist bởi chính cấu hình entity). Driver không nhận chuỗi thô từ client làm đoạn SQL, nên **không có SQL injection** qua đường này. Tuy nhiên, nếu client gửi {{sort = "gia; DROP TABLE users"}}, đó không phải tên thuộc tính entity → Criteria ném {{IllegalArgumentException}} ngay khi tạo query, không đưa dữ liệu sai xuống DB.

Vậy vẫn cần whitelist: ánh xạ mã an toàn từ client sang tên cột thực:
~~~java
Set<String> choPhep = Set.of("gia", "ten", "ngayTao");
String anToan = choPhep.contains(sort) ? sort : "ngayTao";
criteria.orderBy(cb.asc(root.get(anToan)));
~~~

### Ví dụ số liệu
Client gửi {{sort=gia}} → được phép. Gửi {{sort=ngay_tao}} (cột không tồn tại trong entity) → ném IllegalArgumentException, bắt được và trả 400 thay vì để lỗi trôi xuống DB.

### Lỗi hay gặp
Nghĩ "viết Criteria API bằng Java thì tự động an toàn hoàn toàn, không cần kiểm tra input". Criteria tránh injection nhưng không tránh lỗi tên cột không hợp lệ, và không thay thế việc whitelist business (ví dụ không cho client sắp xếp theo cột {{luong}} nhạy cảm).

### Trả lời mẫu khi phỏng vấn
"Criteria API tạo Path từ metamodel nên không bị SQL injection qua tên cột, nhưng tên cột không hợp lệ ném IllegalArgumentException. Tôi vẫn whitelist các cột cho phép từ client trước khi gọi root.get, và không bao giờ nối chuỗi nhận input trực tiếp từ request vào native query ORDER BY."

> Senior tip: quy tắc an toàn — WHERE luôn dùng parameter binding (#{param} trong MyBatis, ? trong JDBC/JPA), ORDER BY hoặc tên bảng chỉ dùng giá trị đã whitelist từ enum hoặc mã cố định ở server. Review code thấy nối chuỗi nhận input trực tiếp từ request vào câu SQL là báo động đỏ.`
},
{
  id: 'qz-security-064',
  topic: 'security', level: 'senior',
  multi: true,
  q: `Endpoint GET /api/don-hang nhận query param customerId và trả đơn hàng của customer đó. Code lấy customerId trực tiếp từ param mà không so với user đang đăng nhập. Phát biểu nào đúng? (Chọn 2)`,
  options: [
    'Dùng UUID cho mã đơn hàng đã khắc phục IDOR vì attacker không đoán được',
    'Đây là IDOR: attacker đặt customerId=102 xem đơn của user B',
    'Rate limit đủ để ngăn IDOR vì attacker chỉ thử được vài lần',
    'Phải lấy principal từ authentication đã xác thực, lọc theo ownerId (ví dụ timKiemTheoMaVaChuSoHuu), trả 403 nếu không khớp'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: đây là IDOR do tin cậy query param; phải lấy user đã xác thực và lọc theo chủ sở hữu, trả 403 khi không khớp.**

### Cái gì và vì sao cần
IDOR (Insecure Direct Object Reference, tham chiếu đối tượng trực tiếp không an toàn) là lỗ hổng **phân quyền**: API lấy đối tượng dựa trên ID từ client mà không kiểm tra người gọi có quyền truy cập đối tượng đó hay không. Xác thực (authentication) trả lời "bạn là ai"; phân quyền (authorization) trả lời "bạn được làm gì". Endpoint chỉ xác thực nhưng không phân quyền → mọi user đăng nhập đều xem đơn hàng của ai cũng được.

### Hoạt động thế nào
User A (id=10) đăng nhập, gọi {{GET /api/don-hang?customerId=102}}. Server lấy customerId=102 từ param, query đơn hàng của customer 102, trả về. Attacker xem được toàn bộ đơn hàng của user B — đây là le thang quyền ngang (horizontal privilege escalation).

### Lỗi hay gặp
- Dùng UUID cho mã đơn hàng: chỉ làm khó đoán (security by obscurity), attacker có thể thu thập ID qua log, email, chia sẻ link — không thay thế kiểm tra phân quyền.
- Rate limit: chỉ chậm việc thử, không ngăn bản chất.

### Cách xử lý đúng
Lấy principal (user đã đăng nhập) từ {{Authentication}} (ví dụ từ JWT), rồi lấy đơn hàng với kiểm tra chủ sở hữu:
~~~java
DonHang donHang = donHangRepo.timKiemTheoMaVaChuSoHuu(maDonHang, idUserHienTai)
    .orElseThrow(() -> new AccessDeniedException("Khong co quyen"));
~~~
Hoặc lọc danh sách theo {{ownerId}} của user hiện tại thay vì tin cậy customerId từ param.

### Ví dụ số liệu
Một hệ thống có 10.000 đơn hàng; nếu không kiểm tra chủ sở hữu, một request duy nhất của attacker có thể liệt kê hoặc thay đổi đơn hàng của 9.999 user khác.

### Trả lời mẫu khi phỏng vấn
"IDOR là lỗi phân quyền, không phải xác thực. Tôi không bao giờ tin cậy ID từ query param hoặc path param làm chủ sở hữu; phải lấy principal từ authentication đã xác thực, so sánh với ownerId của đối tượng, trả 403 khi không khớp. Viết test: user A tạo đơn, user B gọi GET đơn của A → kỳ vọng 403."

> Senior tip: IDOR là lỗi số một trong OWASP API Top 10 (Broken Object Level Authorization). Luôn kiểm tra quyền sở hữu ở tầng service/controller, không dựa vào việc ẩn nút trên UI.`
},
{
  id: 'qz-security-065',
  topic: 'security', level: 'senior',
  q: `Chức năng hủy đơn hàng dùng phương thức GET /api/don-hang/{id}/huy (thay đổi trạng thái) để "đơn giản". Attacker gửi link lừa tới victim đã đăng nhập; victim bấm link. Tại sao điều này vẫn nguy hiểm nếu ứng dụng dùng SameSite=Lax?`,
  options: [
    'GET theo thông số HTTP không thể thay đổi trạng thái',
    'CSRF token tự động được đính kèm vào request GET cross-site',
    'SameSite=Lax vẫn gửi cookie khi victim bấm link dẫn tới GET từ site khác (điều hướng trang đầu), nên request hủy đơn kèm session cookie và thành công',
    'SameSite=Lax chặn mọi request GET từ site khác'
  ],
  answer: 2,
  explain: `**Đáp án đúng: SameSite=Lax vẫn gửi cookie trong điều hướng GET top-level từ trang khác, nên endpoint GET thay đổi trạng thái vẫn bị CSRF.**

### Cái gì và vì sao cần
SameSite là thuộc tính cookie điều khiển khi nào trình duyệt gửi cookie cùng với request cross-site. Lax có nghĩa là cookie được gửi khi người dùng **bấm link dẫn tới trang của bạn** (điều hướng top-level bằng GET), nhưng **không** gửi khi trang khác gửi form POST, iframe, AJAX fetch đến API của bạn. Mục đích SameSite là giảm CSRF, chứ không phải loại bỏ hoàn toàn.

### Hoạt động thế nào
Victim đã đăng nhập vào {{app.com}}, session cookie kèm SameSite=Lax. Attacker gửi email có link https://app.com/api/don-hang/123/huy. Victim bấm link → trình duyệt thực hiện điều hướng GET top-level đến app.com → **kèm theo session cookie** (Lax cho phép) → server xử lý hủy đơn. Nếu API dùng GET để thay đổi trạng thái, tấn công thành công.

### Lỗi hay gặp
Nghĩ SameSite=Lax đã đủ chống CSRF, nên dùng GET cho các chức năng xóa/hủy. Sai — GET không được dùng cho thao tác thay đổi trạng thái theo thiết kế HTTP (mục đích an toàn, idempotent).

### Cách xử lý đúng
Không dùng GET cho thao tác thay đổi trạng thái. Dùng POST/DELETE kèm CSRF token, hoặc đặt SameSite=Strict và kết hợp kiểm tra Origin/Referer.

### Trả lời mẫu khi phỏng vấn
"Không bao giờ dùng GET cho thao tác thay đổi trạng thái. SameSite=Lax vẫn gửi cookie khi người dùng bấm link từ trang khác (điều hướng GET top-level), nên attacker có thể lừa victim bấm link hủy đơn. Phải dùng POST/DELETE + CSRF token, và kiểm tra Origin/Referer làm lớp phòng thêm."

> Senior tip: theo chuẩn HTTP, GET phải là an toàn và idempotent (chỉ đọc, không thay đổi dữ liệu). Endpoint thay đổi trạng thái phải dùng POST/PUT/DELETE và có CSRF protection khi xác thực bằng cookie.`
},
{
  id: 'qz-security-066',
  topic: 'security', level: 'mid',
  q: `JWT access token chứa claim role là admin và email là nguoidung@example.com, được ký HS256. Attacker đánh cắp token. Điều attacker có thể làm ngay lập tức là gì?`,
  options: [
    'Vì có chữ ký HS256, attacker không thể đọc nội dung token',
    'Attacker biết mật khóa chung nên tạo token mới có role admin',
    'Thay đổi role thành admin, server chấp nhận vì không verify chữ ký',
    'Giải mã payload (base64 không mã hóa) và đọc claim; không thể thay đổi được token nếu không có mật khóa'
  ],
  answer: 3,
  explain: `**Đáp án đúng: payload của JWT chỉ được mã hóa base64 (không mã hóa), nên ai cũng có thể đọc; chữ ký chỉ bảo vệ không bị thay đổi.**

### Cái gì và vì sao cần
JWT gồm ba phần cách nhau bởi dấu chấm: header, payload, signature. Header và payload chỉ được **mã hóa base64url** (để truyền qua URL an toàn), không phải mã hóa hay bí mật. Ai cũng có thể giải mã và đọc nội dung. Chữ ký (signature) được tính từ header + payload dùng khóa riêng hoặc khóa chung; server verify chữ ký để biết token không bị chỉnh sửa và xuất từ nhà phát hành đáng tin cậy.

### Hoạt động thế nào
Attacker đánh cắp token (ví dụ qua log trình duyệt hoặc XSS). Attacker lấy phần payload, giải mã base64 → thấy {"role": "user", "email": "..."}. Attacker **đọc được** thông tin này, nhưng nếu sửa payload (ví dụ đổi role thành admin) thì chữ ký không còn khớp → server từ chối, trừ khi attacker biết khóa ký (HS256 dùng khóa chung shared secret).

~~~json
{"role": "user", "email": "lan@example.com"}
~~~

### Ví dụ số liệu
Payload eyJ1c2VybmFtZSI6ImxhbiJ9 giải mã thành {"username":"lan"}. Mọi người có thể dán đoạn base64 này vào trang giải mã trực tuyến và đọc ngay.

### Lỗi hay gặp
Lưu thông tin nhạy cảm (mật khẩu, số CMND/CCCD, mã thẻ) vào claim JWT. payload không bí mật; attacker đọc được ngay khi đánh cắp hoặc thậm chí nếu token được ghi vào log.

### Trả lời mẫu khi phỏng vấn
"JWT không mã hóa payload, chỉ ký để bảo toàn vẹn. Tôi không bao giờ lưu dữ liệu nhạy cảm vào JWT; chỉ lưu các claim không nhạy cảm như userId, role, jti. Nếu cần giữ thông tin kín, dùng mã hóa riêng (JWE) hoặc lưu ở phía server và chỉ gửi mã tham chiếu trong token."

> Senior tip: coi payload JWT như bảng thông điệp công khai: bất kỳ ai nắm được token đều đọc được. Chỉ đặt các claim cần cho phân quyền và hết hạn, không đặt PII (tên, email, số điện thoại) trừ khi thực sự cần và chấp nhận rủi ro.`
},
{
  id: 'qz-security-067',
  topic: 'security', level: 'mid',
  q: `Hệ thống băm mật khẩu bằng {{BCrypt(password + pepper)}}, trong đó pepper (mã bảo mật bổ sung) lưu trong biến môi trường/server, **không lưu trong DB**. Nếu attacker trộm được DB, lợi ích của pepper là gì?`,
  options: [
    'Attacker không brute-force được từng hash vì thiếu pepper (mã bảo mật bổ sung) cần để xác thực mỗi lần đoán',
    'Pepper thay thế salt, lưu trong DB cùng hash',
    'Pepper giúp BCrypt băm nhanh hơn, giảm tải server',
    'Pepper mã hóa mật khẩu nên attacker không đọc được'
  ],
  answer: 0,
  explain: `**Đáp án đúng: attacker trộm DB nhưng thiếu pepper (lưu ở env/server), nên không thể xác thực mỗi lần đoán khi brute-force hash.**

### Cái gì và vì sao cần
Băm mật khẩu (password hashing) biến mật khẩu người dùng thành chuỗi dài cố định bằng hàm một chiều, ví dụ BCrypt hoặc Argon2id. Salt (muối) là chuỗi ngẫu nhiên gắn vào mỗi mật khẩu trước khi băm, để hai mật khẩu giống nhau có hash khác nhau và attacker không dùng bảng Rainbow Table (mảng bản băm đã tính toán sẵn). Pepper là một chuỗi bí mật **khác**, lưu riêng ngoài DB (biến môi trường, secret manager), và cũng được gắn vào mật khẩu trước khi băm.

### Hoạt động thế nào
Hash = BCrypt(password + salt + pepper). Salt lưu cùng hash trong DB, pepper **không** lưu trong DB. Khi attacker trộm DB, attacker có hash và salt nhưng **không có pepper**. Mỗi lần attacker đoán một mật khẩu, attacker cần biết pepper để tính hash và so sánh → brute-force gặp tường đá (trừ khi attacker cũng trộm được server/env).

### Ví dụ số liệu
Với BCrypt strength 12, attacker có thể thử hàng triệu mật khẩu/giây nếu chỉ có DB. Có pepper, mỗi lần thử cần pepper chính xác; nếu pepper 128 bit ngẫu nhiên, brute-force gần như không thể mà không trộm thêm server.

### Lỗi hay gặp
Nghĩ pepper thay thế salt — sai, hai công cụ cùng dùng: salt chống Rainbow Table, pepper chống trộm DB đơn thuần. Hoặc nghĩ pepper mã hóa mật khẩu — sai, pepper vẫn đi vào hàm băm, không mã hóa.

### Trả lời mẫu khi phỏng vấn
"Pepper là bí mật bổ sung lưu ngoài DB, kết hợp với salt trước khi băm. Khi DB bị lộ, attacker thiếu pepper nên không brute-force được hash. Pepper không thay thế salt và không mã hóa mật khẩu."

> Senior tip: lưu pepper ở secret manager (AWS Secrets Manager, HashiCorp Vault) hoặc biến môi trường của server, quay vòng pepper định kỳ; lưu ý việc quay vòng pepper làm hết hiệu lực tất cả hash cũ, nên có kế hoạch reset mật khẩu nếu phải quay vòng.`
},
{
  id: 'qz-db-931',
  topic: 'db', level: 'senior',
  q: `Trong PostgreSQL isolation level Repeatable Read, transaction A đọc X=100. Transaction B commit cập nhật X=200. A đọc lại X. Kết quả?`,
  options: [
    '200 (đọc giá trị mới)',
    '100 (snapshot của A giữ nguyên)',
    'serialization_failure',
    'NULL, A bị rollback tự động'
  ],
  answer: 1,
  explain: `**Đáp án đúng: 100, vì Repeatable Read giữ snapshot.**

### Vì sao đúng
PostgreSQL thực hiện Repeatable Read bằng MVCC snapshot: mọi statement trong transaction thấy cùng một snapshot dữ liệu được chụp lúc transaction bắt đầu. Vì vậy A vẫn thấy X=100 dù B đã commit X=200.

### Vì sao các phương án còn lại sai
- **200**: hành vi của Read Committed, nơi mỗi statement lấy snapshot mới.
- **serialization_failure**: xảy ra khi hai transaction cùng ghi và xung đột, không phải khi chỉ đọc.
- **NULL/rollback**: PostgreSQL không tự rollback chỉ vì có commit khác.

> Senior tip: Repeatable Read trong PostgreSQL mạnh hơn chuẩn SQL (không cho phantom read); cần phát hiện xung đột ghi thì dùng {{SERIALIZABLE}}.`
  },
{
  id: 'qz-db-932',
  topic: 'db', level: 'mid',
  q: `Câu nào mô tả đúng về MVCC trong PostgreSQL?`,
  options: [
    'MVCC khóa toàn bộ bảng khi có transaction ghi',
    'Mỗi phiên bản dòng (tuple) được giữ với xmin/xmax; reader không bị writer chặn và writer không bị reader chặn',
    'MVCC chỉ hoạt động với isolation level Serializable',
    'MVCC tự động xóa các dòng cũ ngay khi transaction commit'
  ],
  answer: 1,
  explain: `**Đáp án đúng: MVCC giữ nhiều phiên bản dòng, reader/writer không chặn nhau.**

### Vì sao đúng
PostgreSQL lưu mỗi thay đổi thành một tuple mới với {{xmin}} (transaction tạo) và {{xmax}} (transaction xóa/cập nhật). Transaction đọc chọn tuple phù hợp snapshot của mình, nên reader không bị writer chặn và writer không bị reader chặn.

### Vì sao các phương án còn lại sai
- **Phương án "MVCC khóa toàn bộ bảng"**: đó là pessimistic locking truyền thống, không phải MVCC.
- **Phương án "MVCC chỉ hoạt động với Serializable"**: MVCC áp dụng ở mọi isolation level.
- **Phương án "MVCC tự xóa ngay"**: dòng cũ được VACUUM dọn sau, không ngay lập tức.

> Senior tip: MVCC làm PostgreSQL đọc nhanh nhưng tạo dead tuple cần VACUUM; theo dõi {{pg_stat_user_tables.n_dead_tup}}.`
},
  {
  id: 'qz-db-933',
  topic: 'db', level: 'senior',
  multi: true,
  q: `Khi nào nên dùng index GIN thay vì B-tree trong PostgreSQL? (Chọn 2)`,
  options: [
    'Tìm kiếm full-text (tsvector)',
    'Truy vấn JSONB với toán tử {{@>}}',
    'Index cột số nguyên để range scan',
    'Khóa chính tự tăng',
    'Index cột boolean duy nhất'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: full-text search và JSONB containment.**

### Vì sao đúng
GIN (Generalized Inverted Index) tối ưu cho dữ liệu composite chứa nhiều phần tử: full-text search trên {{tsvector}}, và JSONB với toán tử containment {{@>}}, {{?}}, {{?|}}.

### Vì sao các phương án còn lại sai
- **Range scan số nguyên**: B-tree tối ưu cho so sánh thứ tự và range.
- **Khóa chính tự tăng**: B-tree mặc định, hỗ trợ unique và range.
- **Boolean duy nhất**: B-tree đủ dùng; GIN tốn chi phí ghi lớn cho dữ liệu đơn giản.

> Senior tip: GIN chậm khi ghi; cân nhắc {{fastupdate}} và theo dõi kích thước index.`
  },
{
  id: 'qz-db-934',
  topic: 'db', level: 'mid',
  q: `BRIN index trong PostgreSQL phù hợp nhất cho loại dữ liệu nào?`,
  options: [
    'Bảng nhỏ, truy cập ngẫu nhiên theo khóa chính',
    'Bảng lớn với dữ liệu có thứ tự vật lý rõ ràng (time-series theo thời gian insert)',
    'Cột có cardinality cao và phân tán ngẫu nhiên',
    'Tra cứu JSONB containment'
  ],
  answer: 1,
  explain: `**Đáp án đúng: bảng lớn có thứ tự vật lý (time-series).**

### Vì sao đúng
BRIN (Block Range Index) lưu min/max cho từng block range (mặc định 128 trang). Nếu dữ liệu được insert theo thứ tự (ví dụ timestamp tăng dần), BRIN rất nhỏ và cho phép loại bỏ nhanh các block không chứa giá trị cần.

### Vì sao các phương án còn lại sai
- **Phương án "Bảng nhỏ/random access"**: B-tree tốt hơn.
- **Phương án "Cardinality cao phân tán"**: BRIN không hiệu quả vì min/max range quá rộng.
- **Phương án "JSONB"**: dùng GIN.

> Senior tip: BRIN nhỏ hơn B-tree rất nhiều; kiểm tra {{pg_stat_user_indexes}} để xem index có được dùng.`
},
{
  id: 'qz-db-935',
  topic: 'db', level: 'mid',
  q: `Partial index trong PostgreSQL là gì và khi nào dùng?`,
  options: [
    'Index chỉ chứa một phần cột của bảng',
    'Index chỉ đánh index các dòng thỏa điều kiện WHERE, hữu ích cho trạng thái hiếm (ví dụ đơn chưa xử lý)',
    'Index được tạo song song trên nhiều cột',
    'Index tự động xóa sau một thời gian'
  ],
  answer: 1,
  explain: `**Đáp án đúng: index có điều kiện WHERE, cho trạng thái hiếm.**

### Vì sao đúng
Partial index: {{CREATE INDEX ... WHERE status = 'pending'}}. Chỉ index các dòng thỏa điều kiện, nên index nhỏ hơn, ghi nhanh hơn, và truy vấn lọc theo điều kiện đó dùng index hiệu quả.

### Vì sao các phương án còn lại sai
- **Phương án "Chỉ một phần cột"**: đó là covering index / expression index, không phải partial.
- **Phương án "Song song nhiều cột"**: đó là composite index.
- **Phương án "Tự xóa"**: không có cơ chế này.

> Senior tip: Partial index kết hợp covering (INCLUDE) cho query hot path; kiểm tra planner có dùng index với điều kiện khớp.`
},
{
  id: 'qz-db-936',
  topic: 'db', level: 'mid',
  q: `Covering index trong PostgreSQL (INCLUDE) giúp gì?`,
  options: [
    'Cho phép index tự động update',
    'Cho phép truy vấn lấy thêm cột từ index mà không cần truy cập heap (index-only scan)',
    'Giảm kích thước index xuống 0',
    'Thay thế primary key'
  ],
  answer: 1,
  explain: `**Đáp án đúng: index-only scan không cần heap.**

### Vì sao đúng
{{CREATE INDEX ... ON t(col) INCLUDE (col2, col3)}} lưu thêm col2, col3 trong index. Nếu query chỉ cần các cột này và visibility map cho biết tất cả tuple visible, PostgreSQL thực hiện index-only scan, tránh random I/O vào heap.

### Vì sao các phương án còn lại sai
- **Phương án "Tự update"**: index luôn được update khi ghi, không liên quan INCLUDE.
- **Phương án "Kích thước 0"**: INCLUDE tăng kích thước index.
- **Phương án "Thay PK"**: covering index không thay primary key.

> Senior tip: Index-only scan cần visibility map được vacuum; bảng churn cao có thể fallback heap scan.`
},
{
  id: 'qz-db-937',
  topic: 'db', level: 'senior',
  q: `Khi nào dùng advisory lock thay vì row-level lock trong PostgreSQL?`,
  options: [
    'Khi cần khóa một dòng cụ thể theo primary key',
    'Khi cần khóa một tài nguyên logic không tương ứng dòng (ví dụ job scheduler, migration, distributed lock)',
    'Khi cần khóa toàn bộ bảng',
    'Khi cần tăng tốc SELECT'
  ],
  answer: 1,
  explain: `**Đáp án đúng: khóa tài nguyên logic không phải dòng.**

### Vì sao đúng
Advisory lock ({{pg_advisory_lock}}) là lock do ứng dụng tự quản lý trên một số nguyên/bigint, không gắn với dòng nào. Phù hợp distributed lock, job scheduler đảm bảo chỉ một instance chạy, migration lock, tránh duplicate processing. Row-level lock ({{SELECT FOR UPDATE}}) gắn với dòng cụ thể.

### Vì sao các phương án còn lại sai
- **Phương án "Khóa dòng theo PK"**: dùng SELECT FOR UPDATE.
- **Phương án "Khóa toàn bảng"**: dùng LOCK TABLE.
- **Phương án "Tăng tốc SELECT"**: advisory lock không tăng tốc đọc.

> Senior tip: Advisory lock transaction-level ({{pg_advisory_xact_lock}}) tự giải phóng khi commit/rollback, an toàn hơn session-level.`
},
{
  id: 'qz-db-938',
  topic: 'db', level: 'senior',
  q: `PostgreSQL row-level lock: SELECT ... FOR UPDATE và FOR SHARE khác nhau thế nào?`,
  options: [
    'FOR UPDATE cho phép reader khác đọc; FOR SHARE chặn mọi reader',
    'FOR UPDATE khóa ghi (writer), FOR SHARE khóa ghi nhưng cho phép reader khác cũng SHARE',
    'Cả hai đều khóa toàn bảng',
    'FOR SHARE nhanh hơn FOR UPDATE vì không ghi log'
  ],
  answer: 1,
  explain: `**Đáp án đúng: FOR UPDATE khóa ghi mạnh hơn; FOR SHARE cho phép nhiều reader SHARE.**

### Vì sao đúng
{{SELECT ... FOR UPDATE}} lấy exclusive row lock: transaction khác không thể UPDATE/DELETE dòng đó (phải chờ). {{SELECT ... FOR SHARE}} lấy shared row lock: nhiều transaction có thể SHARE cùng lúc, nhưng UPDATE/DELETE phải chờ.

### Vì sao các phương án còn lại sai
- **Phương án "FOR UPDATE cho phép reader"**: reader thường không bị chặn (MVCC), nhưng writer bị chặn.
- **Phương án "Khóa toàn bảng"**: đó là LOCK TABLE.
- **Phương án "FOR SHARE nhanh hơn"**: cả hai đều ghi WAL và có chi phí.

> Senior tip: Dùng {{FOR UPDATE SKIP LOCKED}} cho queue pattern để worker không chờ nhau.`
},
{
  id: 'qz-db-939',
  topic: 'db', level: 'mid',
  q: `Connection pool sizing: theo công thức phổ biến, maximumPoolSize nên đặt khoảng bao nhiêu?`,
  options: [
    'Bằng số thread trong ứng dụng (ví dụ 200)',
    'Khoảng (core_count * 2) + số disk spindle, thường 10-20 cho DB đơn',
    'Càng lớn càng tốt để tránh pending',
    'Bằng max_connections của PostgreSQL'
  ],
  answer: 1,
  explain: `**Đáp án đúng: (core*2)+spindle, thường 10-20.**

### Vì sao đúng
Công thức HikariCP/PostgreSQL: connections = ((core_count * 2) + effective_spindle_count). DB xử lý I/O và CPU; quá nhiều connection gây context switching và lock contention, giảm throughput.

### Vì sao các phương án còn lại sai
- **Phương án "Bằng số thread"**: thread nhiều nhưng DB không xử lý song song được; gây contention.
- **Phương án "Càng lớn càng tốt"**: tăng latency và có thể làm DB quá tải.
- **Phương án "Bằng max_connections"**: dành toàn bộ connection cho một app, không còn cho admin/monitoring.

> Senior tip: Theo dõi {{hikaricp_connections_pending}} và {{pg_stat_activity}}; nếu pending > 0 mới tăng pool.`
},
{
  id: 'qz-db-940',
  topic: 'db', level: 'mid',
  q: `VACUUM trong PostgreSQL làm gì và autovacuum khi nào chạy?`,
  options: [
    'VACUUM xóa toàn bộ dữ liệu cũ để giải phóng disk ngay',
    'VACUUM đánh dấu dead tuple là có thể tái sử dụng; autovacuum chạy khi dead tuple vượt ngưỡng (scale_factor * rows + threshold)',
    'VACUUM chỉ chạy thủ công, autovacuum không tồn tại',
    'VACUUM rebuild toàn bộ index'
  ],
  answer: 1,
  explain: `**Đáp án đúng: VACUUM đánh dấu dead tuple tái sử dụng; autovacuum theo ngưỡng.**

### Vì sao đúng
MVCC tạo dead tuple khi UPDATE/DELETE. VACUUM dọn dead tuple, đánh dấu không gian trống để tái sử dụng và cập nhật visibility map (hỗ trợ index-only scan). Autovacuum tự chạy khi dead tuple vượt {{autovacuum_vacuum_scale_factor * n_live_tup + autovacuum_vacuum_threshold}}. VACUUM không giải phóng disk về OS trừ khi VACUUM FULL.

### Vì sao các phương án còn lại sai
- **Phương án "Xóa toàn bộ dữ liệu cũ"**: VACUUM không xóa dữ liệu còn sống.
- **Phương án "Chỉ thủ công"**: autovacuum mặc định bật.
- **Phương án "Rebuild index"**: đó là REINDEX, không phải VACUUM.

> Senior tip: Bảng churn cao cần tune autovacuum (scale_factor thấp, cost_limit cao); theo dõi {{last_autovacuum}} và {{n_dead_tup}}.`
},

  {
    id: 'qz-jpa-921',
    topic: 'jpa', level: 'mid',
    q: `Trong Spring Data JPA, {{ OrderRepository.findById(id) }} trả về entity đã load. Nếu bạn sửa field {{ status }} rồi commit mà không gọi {{ save() }}, điều gì xảy ra?`,
    options: [
      'Không có câu SQL nào được sinh; thay đổi bị mất',
      'Hibernate dirty checking sinh UPDATE khi flush/commit',
      'Chỉ sinh UPDATE nếu gọi {{ save() }}',
      'Chỉ sinh UPDATE nếu {{ @Transactional }} có {{ readOnly = false }}'
    ],
    answer: 1,
    explain: `**Đáp án đúng: Hibernate dirty checking sinh UPDATE khi flush/commit.**

### Vì sao đúng
Entity load trong persistence context được quản lý (managed). Khi transaction commit, Hibernate flush: duyệt managed entity, so snapshot, sinh UPDATE nếu khác. {{ save() }} chỉ cần cho entity mới hoặc detached; với managed entity, save() chỉ merge/no-op.

### Vì sao các phương án còn lại sai
- **Không có SQL, thay đổi mất**: sai vì managed entity luôn được dirty check.
- **Chỉ nếu save()**: save() không bắt buộc cho managed entity.
- **readOnly false**: readOnly=true tắt dirty checking; mặc định readOnly=false nên dirty check chạy.

> Senior tip: đặt {{ @Transactional(readOnly = true) }} cho method chỉ đọc để Hibernate bỏ snapshot và dirty checking, giảm CPU/heap.`
  },

  {
    id: 'qz-jpa-922',
    topic: 'jpa', level: 'senior',
    multi: true,
    q: `LazyInitializationException xảy ra trong tình huống nào? (Chọn 2)`,
    options: [
      'Gọi truy cập collection lazy sau khi Session/EntityManager đã đóng',
      'Gọi {{ entityManager.find() }} trong transaction',
      'Truy cập field lazy của entity detached ngoài transaction',
      'Flush mode AUTO sinh INSERT trước SELECT trong cùng transaction'
    ],
    answer: [0, 2],
    explain: `**Đáp án đúng: gọi lazy sau khi Session đóng; truy cập field lazy của entity detached ngoài transaction.**

### Vì sao đúng
Lazy proxy/collection chỉ load được khi Session còn mở và entity còn managed. Sau khi transaction kết thúc, Session đóng, entity detached; truy cập lazy ném LazyInitializationException.

### Vì sao các phương án còn lại sai
- **find() trong transaction**: find() load eagerly entity gốc, không ném.
- **Flush mode AUTO sinh INSERT trước SELECT**: là hành vi flush, không liên quan lazy.

> Senior tip: giải pháp: fetch join/@EntityGraph, {{ spring.jpa.open-in-view=false }} + DTO projection, hoặc {{ @Transactional }} bao trọn luồng truy cập.`
  },

{
  id: 'qz-jpa-923',
  topic: 'jpa', level: 'senior',
  q: `Bạn cần load {{ Order }} kèm {{ items }} (OneToMany) cho 100 đơn hàng. Cách nào tránh N+1 và vẫn an toàn paging?`,
  options: [
    'Fetch join {{ items }} + {{ Pageable }} trên query',
    '@EntityGraph(attributePaths = "items") + Pageable',
    'Fetch join gây duplicate row và không an toàn paging; dùng @EntityGraph hoặc batch size',
    'Set {{ hibernate.default_batch_fetch_size }} = 1 không ảnh hưởng'
  ],
  answer: 2,
  explain: `**Đáp án đúng: fetch join duplicate row và không an toàn paging; dùng @EntityGraph hoặc batch size.**

### Vì sao đúng
Fetch join trên collection tạo cartesian product, Hibernate không thể phân trang ở DB (in-memory pagination) và duplicate entity. @EntityGraph hoặc {{ @BatchSize }}/default_batch_fetch_size sinh thêm query theo batch, an toàn với Pageable.

### Vì sao các phương án còn lại sai
- **Phương án "Fetch join + Pageable"**: Hibernate cảnh báo firstResult/maxResults trên collection fetch join.
- **Phương án "@EntityGraph + Pageable"**: @EntityGraph trên collection cũng có thể gây in-memory pagination tương tự; batch size an toàn hơn.
- **Phương án "batch size = 1"**: vẫn N+1, không giải quyết.

> Senior tip: với collection lớn, ưu tiên {{ @BatchSize(size=50) }} hoặc {{ default_batch_fetch_size=50 }}; với cần toàn bộ, fetch join nhưng không paging.`
},

{
  id: 'qz-jpa-924',
  topic: 'jpa', level: 'mid',
  q: `Khác biệt giữa {{ orphanRemoval = true }} và {{ cascade = CascadeType.REMOVE }} là gì?`,
  options: [
    'orphanRemoval xóa con khi bị gỡ khỏi collection; CascadeType.REMOVE xóa con khi parent bị xóa',
    'Hai cái giống hệt nhau',
    'orphanRemoval chỉ áp cho @OneToOne',
    'CascadeType.REMOVE xóa con khi bị gỡ khỏi collection; orphanRemoval xóa khi parent bị xóa'
  ],
  answer: 0,
  explain: `**Đáp án đúng: orphanRemoval xóa con khi bị gỡ khỏi collection; CascadeType.REMOVE xóa con khi parent bị xóa.**

### Vì sao đúng
orphanRemoval=true: khi entity con bị remove khỏi collection của parent ({{ parent.getItems().remove(child) }}), Hibernate sinh DELETE cho con. CascadeType.REMOVE: khi parent bị delete, con bị delete theo (cascade delete).

### Vì sao các phương án còn lại sai
- **Phương án "Giống hệt"**: khác nhau về trigger.
- **Phương án "orphanRemoval chỉ OneToOne"**: áp dụng cả OneToMany.
- **Phương án "Đảo ngược"**: sai nghĩa.

> Senior tip: dùng orphanRemoval cho collection con thuộc parent (order items); CascadeType.REMOVE cho quan hệ dependent. Cẩn thận với soft delete và audit.`
},

{
  id: 'qz-jpa-925',
  topic: 'jpa', level: 'senior',
  q: `Khi hai transaction cùng update cùng row, Hibernate dùng {{ @Version }} để làm gì?`,
  options: [
    'Khóa row ở DB bằng SELECT ... FOR UPDATE',
    'Kiểm tra version ở WHERE của UPDATE; nếu version cũ thì throw OptimisticLockException',
    'Tự retry transaction khi conflict',
    'Version chỉ dùng cho logging'
  ],
  answer: 1,
  explain: `**Đáp án đúng: kiểm tra version ở WHERE của UPDATE; nếu version cũ thì throw OptimisticLockException.**

### Vì sao đúng
Hibernate sinh {{ UPDATE ... WHERE id=? AND version=? }}. Nếu row đã bị transaction khác update (version tăng), affected rows = 0 → throw OptimisticLockException. Không khóa DB, cho phép concurrency cao.

### Vì sao các phương án còn lại sai
- **Phương án "SELECT FOR UPDATE"**: đó là pessimistic lock, không phải @Version.
- **Phương án "Tự retry"**: Hibernate không retry; ứng dụng phải retry.
- **Phương án "Chỉ logging"**: version là cơ chế kiểm soát đồng thời.

> Senior tip: optimistic lock phù hợp read-heavy; conflict hiếm. Retry ở service layer với idempotency; pessimistic lock cho write-heavy/conflict cao.`
},

  {
    id: 'qz-jpa-926',
    topic: 'jpa', level: 'mid',
    multi: true,
    q: `Về equals/hashCode của JPA entity, thực hành tốt là gì? (Chọn 2)`,
    options: [
      'Dùng id database (generated) làm equals ngay từ khi new entity',
      'Dùng business key (natural key) không đổi',
      'Tránh dùng id generated trước khi persist vì hashCode thay đổi',
      'Dùng Object identity mặc định luôn an toàn với Hibernate collection'
    ],
    answer: [1, 2],
    explain: `**Đáp án đúng: dùng business key; tránh dùng id generated trước persist vì hashCode thay đổi.**

### Vì sao đúng
id generated chỉ có sau persist; dùng id làm equals/hashCode khiến entity thay đổi hashCode khi persist → mất trong Set/Map. Business key (email, code) ổn định. Nếu không có business key, override equals/hashCode theo id nhưng chỉ coi equal khi id != null, fallback identity.

### Vì sao các phương án còn lại sai
- **Dùng id generated ngay**: hashCode thay đổi sau persist.
- **Object identity mặc định luôn an toàn**: Hibernate dùng Set cho collection; identity có thể gây duplicate khi merge/detach.

> Senior tip: implement equals/hashCode dựa trên business key; nếu không có, dùng pattern: {{ if (id == null) return this == o; }}.`
  },

{
  id: 'qz-jpa-927',
  topic: 'jpa', level: 'mid',
  q: `FlushMode.COMMIT khác FlushMode.AUTO ở điểm nào?`,
  options: [
    'COMMIT chỉ flush khi commit; AUTO flush trước query nếu cần',
    'AUTO không bao giờ flush',
    'COMMIT flush trước mọi query',
    'Hai mode giống nhau'
  ],
  answer: 0,
  explain: `**Đáp án đúng: COMMIT chỉ flush khi commit; AUTO flush trước query nếu cần.**

### Vì sao đúng
AUTO: trước mỗi query, Hibernate flush các thay đổi pending nếu query có thể đọc chúng. COMMIT: chỉ flush tại commit, không flush trước query → query có thể thấy dữ liệu cũ (stale) trong cùng transaction.

### Vì sao các phương án còn lại sai
- **Phương án "AUTO không flush"**: sai, AUTO flush khi cần.
- **Phương án "COMMIT flush trước query"**: sai, đó là AUTO.
- **Phương án "Giống nhau"**: khác nhau rõ ràng.

> Senior tip: dùng AUTO mặc định; COMMIT khi batch insert lớn và query chỉ đọc dữ liệu trước đó, giảm flush overhead. Cẩn thận stale read.`
},

  {
    id: 'qz-jpa-928',
    topic: 'jpa', level: 'mid',
    q: `Bạn cần soft delete entity {{ User }}. Cách nào giữ referential integrity và tránh orphan?`,
    options: [
      'Dùng @SQLDelete + @Where và không cascade remove',
      'Dùng CascadeType.REMOVE để xóa vật lý',
      'Dùng orphanRemoval để xóa con',
      'Dùng @PreRemove để set deleted=true rồi vẫn để Hibernate delete'
    ],
    answer: 0,
    explain: `**Đáp án đúng: dùng @SQLDelete + @Where và không cascade remove.**

### Vì sao đúng
@SQLDelete override câu DELETE thành UPDATE deleted=true. @Where (hoặc @Filter) tự thêm điều kiện deleted=false vào query. Không cascade remove để tránh xóa vật lý con.

### Vì sao các phương án còn lại sai
- **CascadeType.REMOVE**: xóa vật lý, không soft delete.
- **orphanRemoval**: xóa vật lý con khi gỡ.
- **@PreRemove**: vẫn để Hibernate sinh DELETE; không override.

> Senior tip: soft delete cần index trên deleted và cân nhắc unique constraint (partial index) để tránh trùng email đã xóa.`
  },

  {
    id: 'qz-jpa-929',
    topic: 'jpa', level: 'mid',
    q: `Trong JPA, {{ entityManager.merge(detachedEntity) }} trả về gì?`,
    options: [
      'Cùng instance detachedEntity đã được cập nhật',
      'Một instance managed mới, detachedEntity không đổi',
      'null nếu entity không tồn tại',
      'Luôn ném exception nếu entity detached'
    ],
    answer: 1,
    explain: `**Đáp án đúng: trả về instance managed mới, detachedEntity không đổi.**

### Vì sao đúng
merge() copy state từ detached entity vào một managed entity (load từ DB hoặc mới tạo) và trả về managed instance. Instance gốc (detached) không được thay đổi.

### Vì sao các phương án còn lại sai
- **Cùng instance**: merge không biến detached thành managed.
- **null**: merge trả về managed instance, không null (trừ entity null).
- **Luôn ném**: merge hợp lệ cho detached entity.

> Senior tip: sau merge, dùng instance trả về, không dùng instance cũ; trong @Transactional thường không cần merge vì entity đã managed.`
  },

{
  id: 'qz-jpa-930',
  topic: 'jpa', level: 'mid',
  q: `Bạn muốn bulk update 10.000 row. Cách nào hiệu quả và lưu ý gì?`,
  options: [
    'Load 10.000 entity rồi save từng cái',
    'Dùng @Modifying + @Query UPDATE; nhớ clear persistence context hoặc detach',
    '@Modifying không cần flush/clear; Hibernate tự đồng bộ',
    'Bulk update tự động trigger lifecycle callback @PreUpdate'
  ],
  answer: 1,
  explain: `**Đáp án đúng: dùng @Modifying + @Query UPDATE; nhớ clear persistence context hoặc detach.**

### Vì sao đúng
Bulk update sinh một câu UPDATE duy nhất ở DB, không load entity. Nhưng persistence context có thể giữ stale snapshot; cần {{ entityManager.clear() }} hoặc {{ @Modifying(clearAutomatically=true) }} để tránh dữ liệu cũ.

### Vì sao các phương án còn lại sai
- **Phương án "Load rồi save từng cái"**: N+1 UPDATE, chậm và tốn memory.
- **Phương án "Không cần clear"**: persistence context stale → dirty overwrite sau đó.
- **Phương án "Tự trigger @PreUpdate"**: bulk update bypass lifecycle callback và dirty checking.

> Senior tip: bulk update là công cụ mạnh cho batch; cân nhắc event/outbox nếu cần side effect; đo thời gian và lock.`
},

  {
    id: 'qz-sql-057',
    topic: 'sql', level: 'mid',
    q: `Bảng {{orders}} có cột {{customer_id}} và {{amount}}. Câu lệnh sau chạy trên PostgreSQL:
~~~sql
SELECT customer_id, SUM(amount) AS total
FROM orders
GROUP BY customer_id
HAVING SUM(amount) > 1000 AND COUNT(*) >= 3;
~~~
Câu nào mô tả ĐÚNG kết quả?`,
    options: [
      'Lọc những dòng có amount > 1000 trước khi gom nhóm',
      'HAVING được thực thi trước GROUP BY nên lọc dòng rồi mới gom',
      'Chỉ trả về các customer có tổng amount > 1000 VÀ số đơn >= 3',
      'WHERE và HAVING dùng thay thế cho nhau, kết quả như nhau'
    ],
    answer: 2,
    explain: `**Đáp án đúng: chỉ trả về các customer có tổng amount > 1000 VÀ số đơn >= 3.**

### Vì sao đúng
Thứ tự xử lý logic của một câu SELECT có GROUP BY là:
1. FROM (đọc bảng, JOIN nếu có).
2. WHERE (lọc **từng dòng** trước khi gom — không dùng được hàm tổng hợp như SUM).
3. GROUP BY (gom các dòng thành nhóm theo customer_id).
4. HAVING (lọc **từng nhóm** sau khi đã tính SUM, COUNT — dùng được hàm tổng hợp).
5. SELECT (chọn cột hiển thị).
6. ORDER BY, LIMIT.

Ở đây HAVING nhận điều kiện trên kết quả tổng hợp: {{SUM(amount) > 1000}} (tổng tiền nhóm) và {{COUNT(*) >= 3}} (số đơn trong nhóm). Chỉ nhóm thỏa **cả hai** mới xuất hiện.

### Vì sao các phương án còn lại sai
- **Lọc amount > 1000 trước khi gom**: đó là việc của WHERE trên dòng lẻ, không phải HAVING. HAVING chạy sau khi đã gom nhóm.
- **HAVING trước GROUP BY**: ngược thứ tự logic. HAVING cần nhóm đã tồn tại mới lọc được.
- **WHERE thay thế HAVING**: WHERE không thấy được SUM/COUNT của nhóm (vì chạy trước GROUP BY). Muốn lọc theo tổng phải dùng HAVING; muốn lọc theo dòng lẻ mới dùng WHERE.

### Ví dụ số liệu
~~~text
orders: (1, 600), (1, 500), (1, 200), (2, 2000), (3, 100), (3, 100)
Sau GROUP BY:  cust1 = 1300 (3 đơn), cust2 = 2000 (1 đơn), cust3 = 200 (2 đơn)
HAVING total>1000 AND count>=3:  chỉ cust1 (1300, 3 đơn) được giữ.
~~~

> Senior tip: nếu điều kiện lọc trên cột thường (không tổng hợp) đi kèm, hãy đặt ở WHERE để giảm số dòng phải gom; chỉ để HAVING cho điều kiện tổng hợp. PostgreSQL vẫn tối ưu, nhưng tách đúng giúp đọc ý định rõ ràng.`
  },

  {
    id: 'qz-sql-058',
    topic: 'sql', level: 'senior',
    multi: true,
    q: `Về window function (hàm cửa sổ) trên PostgreSQL, phát biểu nào ĐÚNG? (Chọn 2)`,
    options: [
      'ROW_NUMBER() đánh số liên tục 1,2,3 kể cả khi có giá trị bằng nhau; RANK() để lại lỗ khi có "tie" (1,1,3); DENSE_RANK() không để lại lỗ (1,1,2)',
      'Window function làm thay đổi số dòng trả về (gộp nhóm) giống hệt GROUP BY',
      'Mọi window function bắt buộc phải có ORDER BY bên trong OVER()',
      'SUM(amount) OVER (PARTITION BY customer_id) tính tổng theo từng khách nhưng vẫn giữ nguyên mọi dòng chi tiết'
    ],
    answer: [0, 3],
    explain: `**Đáp án đúng: 0 và 3.**

### Vì sao 0 đúng
Ba hàm xếp hạng xử lý "hạng bằng nhau" (tie) khác nhau, giả sử điểm số là 90, 90, 80:
- {{ROW_NUMBER()}}: 1, 2, 3 — luôn tăng liên tục, không quan tâm tie. Dùng khi cần đánh số dòng duy nhất.
- {{RANK()}}: 1, 1, 3 — hai người cùng hạng 1, người kế tiếp nhảy lên 3 (bỏ trống 2). Dùng khi "cùng điểm thì cùng hạng, hạng sau tính cả người phía trên".
- {{DENSE_RANK()}}: 1, 1, 2 — cùng hạng 1, hạng kế tiếp là 2 (không bỏ trống). Dùng khi muốn đếm số mức điểm khác nhau.

### Vì sao 3 đúng
Window function tính trên một "cửa sổ" các dòng liên quan nhưng **không gộp** chúng lại. {{SUM(amount) OVER (PARTITION BY customer_id)}} trả về bảng gốc đủ số dòng, chỉ thêm một cột tổng riêng cho từng khách. Đây là điểm khác biệt cốt lõi so với GROUP BY (vốn làm mất dòng chi tiết).

### Vì sao 1 và 2 sai
- **1 (giống GROUP BY)**: sai. GROUP BY rút gọn nhiều dòng thành một; window function giữ nguyên số dòng.
- **2 (bắt buộc ORDER BY)**: sai. ORDER BY trong OVER() là **tùy chọn**. Không có ORDER BY thì cửa sổ là toàn bộ partition (ví dụ SUM toàn nhóm). ORDER BY chỉ cần khi muốn tính tích lũy (running total) hoặc xếp hạng.

### Ví dụ
~~~sql
SELECT name, score,
       ROW_NUMBER() OVER (ORDER BY score DESC) AS rn,
       RANK()       OVER (ORDER BY score DESC) AS rk,
       DENSE_RANK() OVER (ORDER BY score DESC) AS dr
FROM players;
-- score 90,90,80  ->  rn: 1,2,3   rk: 1,1,3   dr: 1,1,2
~~~

> Senior tip: trong phỏng vấn, "lấy top N mỗi nhóm" là kinh điển: dùng ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC) rồi lọc rn <= N ở CTE ngoài (không lọc trực tiếp trong WHERE cùng cấp được).`
  },

{
  id: 'qz-sql-059',
  topic: 'sql', level: 'senior',
  q: `Cần tìm các user CÓ ít nhất một order. Bảng {{users}} 5 triệu dòng, {{orders}} 50 triệu dòng, cột {{orders.user_id}} đã có index. Điều kiện nào hiệu quả và an toàn với NULL nhất?`,
  options: [
    'WHERE u.id IN (SELECT user_id FROM orders) — luôn là cách nhanh nhất',
    'WHERE EXISTS (SELECT 1 FROM orders o WHERE o.user_id = u.id) — dừng ngay khi thấy dòng đầu tiên, không bị NULL làm hỏng',
    'JOIN orders rồi SELECT DISTINCT u.* — luôn tối ưu nhất',
    'WHERE u.id NOT IN (SELECT user_id FROM orders)'
  ],
  answer: 1,
  explain: `**Đáp án đúng: EXISTS — dừng ngay khi thấy dòng đầu tiên, không bị NULL làm hỏng.**

### Vì sao đúng
EXISTS chạy **correlated subquery** (truy vấn con gắn với từng dòng ngoài): với mỗi user, nó kiểm tra "có tồn tại order nào của user này không". Ngay khi tìm thấy **một** dòng khớp, EXISTS trả true và **dừng**, không quét hết. Bản chất EXISTS chỉ quan tâm "có/không", nên:
- Không cần đọc toàn bộ tập kết quả con.
- Không bị ảnh hưởng bởi NULL trong danh sách (khác với NOT IN).

### Vì sao các phương án còn lại sai
- **Phương án "IN (SELECT ...)"**: về kết quả thường đúng, nhưng IN phải so với **toàn bộ** tập giá trị con (thực tế planner có thể tối ưu thành semi-join, nhưng EXISTS an toàn và rõ ý định hơn). Câu "luôn nhanh nhất" là khẳng định quá chắc.
- **Phương án "JOIN + DISTINCT"**: nếu một user có nhiều order, JOIN sẽ **nhân đôi** dòng user; phải DISTINCT để gộp lại → tốn thêm bước sắp xếp/gộp. Không tối ưu cho câu chỉ cần "có/không".
- **Phương án "NOT IN"**: đây là câu tìm user **chưa** có order, ngược yêu cầu; hơn nữa NOT IN rất dễ sai khi có NULL (xem câu qz-sql-060).

### Ví dụ
~~~sql
SELECT u.id, u.name
FROM users u
WHERE EXISTS (
  SELECT 1 FROM orders o WHERE o.user_id = u.id
);
~~~

> Senior tip: EXISTS vs IN vs JOIN thường cho cùng kết quả và planner hiện đại tự tối ưu; nhưng EXISTS thắng rõ khi chỉ cần kiểm tra tồn tại và khi dữ liệu con có thể chứa NULL. Khi cần lấy thêm cột từ bảng con thì mới JOIN.`
},

  {
    id: 'qz-sql-060',
    topic: 'sql', level: 'senior',
    q: `Bảng {{orders}} có cột {{user_id}} (nullable), trong đó có vài dòng {{user_id}} là NULL. Cần tìm user CHƯA có order, ai đó viết:
~~~sql
SELECT id FROM users
WHERE id NOT IN (SELECT user_id FROM orders);
~~~
Điều gì xảy ra?`,
    options: [
      'Trả về tập rỗng — vì có NULL trong danh sách khiến mọi phép NOT IN thành UNKNOWN',
      'Trả về đúng các user chưa có order',
      'Báo lỗi cú pháp vì trộn NULL với NOT IN',
      'Trả về tất cả user có order'
    ],
    answer: 0,
    explain: `**Đáp án đúng: trả về tập rỗng — vì có NULL trong danh sách khiến mọi phép NOT IN thành UNKNOWN.**

### Vì sao đúng
NOT IN được viết lại về mặt logic thành chuỗi AND các phép "khác":
{{id NOT IN (a, b, NULL)}} nghĩa là {{id <> a AND id <> b AND id <> NULL}}.
Mà {{id <> NULL}} luôn cho **UNKNOWN** (không phải true). Trong SQL, một điều kiện chỉ giữ dòng khi nó là **TRUE**; UNKNOWN bị loại. Vì có ít nhất một số hạng UNKNOWN trong chuỗi AND, **toàn bộ** biểu thức không bao giờ TRUE → không dòng nào được giữ → kết quả rỗng.

Đây là bẫy NULL kinh điển: chỉ cần **một** NULL trong tập con là câu NOT IN "chết".

### Vì sao các phương án còn lại sai
- **Đúng các user chưa có order**: đó là điều người viết mong đợi, nhưng NULL phá hỏng.
- **Báo lỗi cú pháp**: cú pháp hoàn toàn hợp lệ; đây là lỗi **ngữ nghĩa**, không phải cú pháp.
- **Trả về user có order**: logic ngược, và vẫn rỗng vì lý do NULL.

### Cách sửa đúng
Dùng NOT EXISTS (an toàn với NULL):
~~~sql
SELECT id FROM users u
WHERE NOT EXISTS (
  SELECT 1 FROM orders o WHERE o.user_id = u.id
);
~~~
Hoặc thêm bộ lọc NULL vào tập con: {{WHERE id NOT IN (SELECT user_id FROM orders WHERE user_id IS NOT NULL)}}.

> Senior tip: quy tắc an toàn — "NOT IN" + cột nullable = báo động đỏ. Mặc định dùng NOT EXISTS cho mọi bài toán "chưa có / không thuộc về".`
  },

  {
    id: 'qz-sql-061',
    topic: 'sql', level: 'senior',
    q: `Bảng {{events}} có index composite {{CREATE INDEX ON events (tenant_id, status, created_at)}}. Truy vấn:
~~~sql
SELECT * FROM events
WHERE tenant_id = 7 AND status = 'PAID'
ORDER BY created_at DESC;
~~~
Vì sao index này phù hợp?`,
    options: [
      'Vì created_at đứng đầu index nên lọc theo ngày rất nhanh',
      'Vì index luôn dùng đủ mọi cột bất kể thứ tự khai báo',
      'Truy vấn không dùng được index vì thiếu điều kiện trên created_at',
      'Hai cột so sánh bằng (tenant_id, status) đứng đầu để định vị nhóm, rồi created_at đã sắp sẵn theo DESC nên tránh được bước Sort'
    ],
    answer: 3,
    explain: `**Đáp án đúng: hai cột equality đứng đầu định vị nhóm, created_at sắp sẵn theo DESC nên tránh Sort.**

### Vì sao đúng
Index composite hoạt động theo **leftmost prefix** (tiền tố trái): các cột đầu phải khớp điều kiện "bằng" trước, rồi mới đến cột dùng cho khoảng/sắp xếp. Ở đây:
1. {{tenant_id = 7}} (bằng) → cột 1.
2. {{status = 'PAID'}} (bằng) → cột 2.
3. {{created_at}} (ORDER BY DESC) → cột 3.

PostgreSQL nhảy thẳng tới đúng nhóm (tenant_id=7, status='PAID'), và trong nhóm đó các entry đã được sắp theo created_at. Vì index lưu thứ tự này, planner đọc theo chiều DESC (Index Scan Backward) và **không cần Sort** — rất quan trọng khi có LIMIT hoặc khi muốn tránh tràn work_mem.

### Vì sao các phương án còn lại sai
- **created_at đứng đầu**: sai thứ tự — created_at là cột 3, không đứng đầu.
- **Index luôn dùng đủ mọi cột bất kể thứ tự**: sai; thứ tự cột quyết định (leftmost prefix). Đảo (created_at, status, tenant_id) sẽ kém cho truy vấn này.
- **Không dùng được index vì thiếu created_at**: sai; điều kiện bằng trên hai cột đầu vẫn dùng được index, và ORDER BY created_at còn được index "cho không" thứ tự.

### Ví dụ minh hoạ
~~~text
Index (tenant_id, status, created_at) sắp như:
(7,'PAID', 2024-01-01), (7,'PAID', 2024-02-01), (7,'PENDING', ...), (8,'PAID', ...)
Truy vấn nhảy tới (7,'PAID') rồi đọc giảm dần created_at -> không Sort.
~~~

> Senior tip: nguyên tắc thiết kế index cho "lọc + sắp xếp": cột equality trước, cột ORDER BY sau cùng, và chiều index khớp chiều ORDER BY. Kiểm chứng bằng EXPLAIN (ANALYZE, BUFFERS): không thấy node Sort kèm Limit nhỏ là đạt.`
  },

  {
    id: 'qz-sql-062',
    topic: 'sql', level: 'senior',
    multi: true,
    q: `Đọc kết quả EXPLAIN ANALYZE trên PostgreSQL, phát biểu nào ĐÚNG? (Chọn 2)`,
    options: [
      'Seq Scan luôn chậm hơn Index Scan trong mọi trường hợp',
      'Bitmap Heap Scan đọc các trang dữ liệu theo thứ tự vật lý sau khi Bitmap Index Scan đã thu thập bit, hiệu quả khi phải lấy nhiều dòng rải rác',
      'Planner chọn Seq Scan khi bảng nhỏ hoặc truy vấn phải trả về phần lớn bảng, vì đọc tuần tự rẻ hơn I/O ngẫu nhiên',
      'Index Scan không bao giờ phải đọc bảng (heap), chỉ đọc trong index là đủ'
    ],
    answer: [1, 2],
    explain: `**Đáp án đúng: 1 và 2.**

### Vì sao 1 đúng
Bitmap Index Scan quét index, bật bit cho các dòng khớp, rồi Bitmap Heap Scan đọc các trang dữ liệu (heap) **theo thứ tự trang vật lý** (đã sắp bit theo trang). Khi truy vấn khớp **nhiều dòng rải rác khắp bảng**, đọc tuần tự theo trang rẻ hơn nhiều so với Index Scan nhảy random từng dòng. Đây là "vùng ngọt" của Bitmap: độ chọn lọc trung bình (không quá ít, không quá nhiều).

### Vì sao 2 đúng
Đọc tuần tự (sequential) rẻ hơn đọc ngẫu nhiên (random) trên đĩa/SSD. Khi bảng nhỏ (nằm gọn vài trang) hoặc truy vấn trả về **phần lớn** bảng, dùng index rồi nhảy random từng dòng còn tốn hơn là quét tuần tự toàn bảng. Planner dựa vào statistics để ước lượng và chọn Seq Scan — đó là lựa chọn **đúng**, không phải "chậm".

### Vì sao 0 và 3 sai
- **0 (Seq Scan luôn chậm hơn)**: sai. Với bảng nhỏ/trả nhiều dòng, Seq Scan nhanh hơn Index Scan.
- **3 (Index Scan không cần đọc heap)**: sai. Index chỉ chứa khóa + con trỏ; để lấy các cột không nằm trong index, phải đọc heap. (Chỉ "index-only scan" mới tránh đọc heap, và chỉ khi mọi cột cần đều có trong index + visibility map đủ.)

### Ba loại quét hay gặp
~~~text
Seq Scan        : đọc toàn bộ bảng tuần tự.
Index Scan      : nhảy index -> đọc từng dòng heap (random), tốt khi khớp ít dòng.
Bitmap Heap Scan: gom bit từ index -> đọc heap theo trang, tốt khi khớp nhiều dòng rải rác.
~~~

> Senior tip: đừng "sửa" Seq Scan bằng mọi giá. Hãy nhìn rows ước lượng vs rows thực, và Buffers (shared read/hit). Seq Scan trên bảng nhỏ là bình thường; VẤN ĐỀ là khi Seq Scan xuất hiện trên bảng lớn mà đáng lẽ phải lọc bớt.`
  },

  {
    id: 'qz-sql-063',
    topic: 'sql', level: 'mid',
    q: `Trên PostgreSQL, câu upsert:
~~~sql
INSERT INTO users (email, name) VALUES ('a@x.com', 'Lan')
ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name;
~~~
{{EXCLUDED}} ở đây là gì?`,
    options: [
      'Bảng đích users sau khi đã cập nhật xong',
      'Dòng cũ bị thay thế do xung đột email',
      'Dòng "được đề xuất chèn" (proposed row) — chính là các giá trị mới muốn insert, dùng để lấy name mới gán vào',
      'Một CTE tạm do PostgreSQL tự tạo'
    ],
    answer: 2,
    explain: `**Đáp án đúng: EXCLUDED là dòng được đề xuất chèn (proposed row) — các giá trị mới muốn insert.**

### Vì sao đúng
Khi INSERT vi phạm UNIQUE (email đã tồn tại), thay vì báo lỗi, {{ON CONFLICT (email) DO UPDATE}} chuyển sang cập nhật. {{EXCLUDED}} là "bảng đặc biệt" chứa **dòng mà lệnh INSERT định thêm** (phiên bản ứng viên, chưa được chèn). Vì dòng đó chưa nằm trong bảng, PostgreSQL đặt nó vào EXCLUDED để bạn tham chiếu. {{SET name = EXCLUDED.name}} nghĩa là: lấy name từ giá trị mới (đề xuất) gán vào cột name của dòng đã có.

### Vì sao các phương án còn lại sai
- **Bảng đích sau cập nhật**: EXCLUDED là dòng đề xuất, không phải bảng đích; bảng đích là {{users}} (viết trực tiếp, không có tiền tố).
- **Dòng cũ bị thay thế**: dòng cũ chính là hàng đang có trong users; nó không nằm trong EXCLUDED. Muốn giữ giá trị cũ thì dùng {{name = users.name}} (không đổi).
- **CTE tạm**: EXCLUDED là pseudo-table dựng sẵn của upsert, không phải CTE do người dùng viết.

### Ví dụ
~~~sql
-- Lần 1: chèn Lan. Lần 2: email trùng -> cập nhật name = 'Lan Mới' (từ EXCLUDED)
INSERT INTO users (email, name) VALUES ('a@x.com', 'Lan Mới')
ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name;
-- Muốn KHÔNG làm gì khi trùng: DO NOTHING
~~~

> Senior tip: ON CONFLICT cần một "conflict target" (UNIQUE/EXCLUDE constraint) — ở đây là (email). Nếu không khai báo target mà chỉ DO NOTHING thì áp dụng cho mọi xung đột; còn DO UPDATE bắt buộc có target. Đây là công cụ chuẩn để "insert-hoặc-update" an toàn, tránh race condition của check-then-insert.`
  },

  {
    id: 'qz-sql-064',
    topic: 'sql', level: 'mid',
    q: `Bảng {{users}} có 100 dòng, trong đó 20 user CHƯA có order; 80 user còn lại mỗi người đúng 1 order. Chạy:
~~~sql
SELECT COUNT(*), COUNT(o.id)
FROM users u
LEFT JOIN orders o ON o.user_id = u.id;
~~~
Kết quả là gì?`,
    options: [
      '100, 100',
      '100, 80',
      '80, 80',
      '120, 100'
    ],
    answer: 1,
    explain: `**Đáp án đúng: 100, 80.**

### Vì sao đúng
LEFT JOIN giữ **mọi** dòng bảng trái (users), kể cả user không có order. Với 20 user chưa có order, phần bảng phải (orders) điền NULL vào mọi cột, nhưng **dòng user vẫn tồn tại**. Vậy tổng số dòng kết quả = 100 (80 user có order + 20 user "NULL order").
- {{COUNT(*)}} đếm mọi dòng, kể cả dòng có o.id = NULL → 100.
- {{COUNT(o.id)}} bỏ qua NULL → chỉ đếm 80 dòng thực sự có order.

### Vì sao các phương án còn lại sai
- **100, 100**: nhầm COUNT(o.id) cũng đếm dòng NULL; thực tế COUNT(cột) bỏ qua NULL.
- **80, 80**: nhầm LEFT JOIN thành INNER JOIN (bỏ user không order); LEFT JOIN không bỏ dòng trái.
- **120, 100**: không có cơ chế nào tạo thêm 20 dòng; mỗi user nhiều nhất 1 order ở đề.

### Quy tắc nhớ
~~~text
COUNT(*)        = số dòng (kể cả NULL).
COUNT(cột)      = số dòng có cột KHÁC NULL.
SUM(cột)        = bỏ qua NULL; nếu mọi giá trị NULL -> NULL (không phải 0).
~~~

> Senior tip: khi đếm "số user có order", dùng COUNT(o.id) trên LEFT JOIN; khi đếm "tổng số user", dùng COUNT(*) hoặc COUNT(u.id). Phân biệt rõ hai con số này tránh báo cáo sai tỉ lệ.`
  },

  {
    id: 'qz-sql-065',
    topic: 'sql', level: 'senior',
    multi: true,
    q: `So sánh GROUP BY và window function, phát biểu nào ĐÚNG? (Chọn 2)`,
    options: [
      'GROUP BY gộp nhiều dòng thành một dòng mỗi nhóm; window function giữ nguyên số dòng và chỉ BỔ SUNG cột tính toán',
      'Window function bắt buộc phải đi kèm GROUP BY mới chạy được',
      'Trong cùng một SELECT có thể tính nhiều mức tổng khác nhau: SUM(x) OVER () và SUM(x) OVER (PARTITION BY y)',
      'Window function không dùng được ORDER BY bên trong OVER()'
    ],
    answer: [0, 2],
    explain: `**Đáp án đúng: 0 và 2.**

### Vì sao 0 đúng
Đây là khác biệt nền tảng:
- {{GROUP BY y}} làm **mất** các dòng chi tiết, mỗi nhóm còn 1 dòng tổng hợp. Bạn không còn thấy từng đơn hàng, chỉ thấy tổng theo nhóm.
- {{SUM(x) OVER (PARTITION BY y)}} **giữ** toàn bộ dòng, thêm một cột tổng theo nhóm bên cạnh. Vừa thấy chi tiết vừa thấy tổng — rất tiện cho báo cáo "tỉ lệ từng dòng trên tổng nhóm".

### Vì sao 2 đúng
Mỗi cửa sổ (OVER) độc lập, nên một câu SELECT có thể có nhiều mức tổng:
- {{SUM(x) OVER ()}}: tổng toàn bộ bảng (không partition).
- {{SUM(x) OVER (PARTITION BY y)}}: tổng theo từng y.
- {{SUM(x) OVER (ORDER BY t ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)}}: tổng tích lũy theo thời gian.
Dùng chung một câu, cùng mức chi tiết dòng.

### Vì sao 1 và 3 sai
- **1 (window bắt buộc GROUP BY)**: sai. Window function độc lập, không cần GROUP BY; chạy trực tiếp trên bảng.
- **3 (không dùng ORDER BY trong OVER)**: sai. ORDER BY trong OVER là hợp lệ và cần cho xếp hạng/tổng tích lũy.

### Ví dụ
~~~sql
SELECT dept, name, salary,
       SUM(salary) OVER (PARTITION BY dept) AS dept_total,
       SUM(salary) OVER ()                  AS company_total,
       name || ' = ' || ROUND(100.0*salary/SUM(salary) OVER (PARTITION BY dept),1) || '%' AS pct
FROM emp;
-- Mỗi dòng giữ nguyên, thêm tổng nhóm, tổng công ty, và % trong nhóm.
~~~

> Senior tip: "tính % của từng dòng trên tổng nhóm" mà không làm xẹp bảng là use-case số 1 của window function. Nếu thấy mình định làm GROUP BY rồi JOIN ngược lại bảng gốc để lấy chi tiết, hãy nghĩ tới window function — gọn và nhanh hơn.`
  },

  {
    id: 'qz-sql-066',
    topic: 'sql', level: 'senior',
    q: `Mỗi user có thể có NHIỀU order. Bạn chỉ cần danh sách user (id, name), không cần thông tin order. Nếu viết {{FROM users u JOIN orders o ON o.user_id = u.id}}, điều gì xảy ra và tránh thế nào?`,
    options: [
      'JOIN làm nhân đôi dòng user (mỗi order một bản); nên dùng EXISTS thay vì JOIN khi chỉ cần kiểm tra tồn tại',
      'JOIN luôn trả đúng một dòng mỗi user, không cần lo',
      'Dùng LEFT JOIN rồi LIMIT 1 là cách chuẩn',
      'Thêm GROUP BY nhưng vẫn bị nhân đôi dòng'
    ],
    answer: 0,
    explain: `**Đáp án đúng: JOIN làm nhân đôi dòng user; dùng EXISTS khi chỉ cần kiểm tra tồn tại.**

### Vì sao đúng
Một user có 3 order thì JOIN tạo 3 dòng giống hệt phần user (chỉ khác cột order). Kết quả bị **nhân bản** theo số order — sai số lượng và tốn I/O vô ích. Vì bạn không cần cột nào của orders, cách gọn và đúng là EXISTS: nó chỉ trả true/false cho mỗi user, không tạo dòng thừa, và dừng sớm khi thấy order đầu tiên.
~~~sql
SELECT u.id, u.name
FROM users u
WHERE EXISTS (SELECT 1 FROM orders o WHERE o.user_id = u.id);
~~~

### Vì sao các phương án còn lại sai
- **JOIN luôn 1 dòng/user**: sai; số dòng = tổng số order của các user khớp.
- **LEFT JOIN + LIMIT 1**: LIMIT 1 cắt **toàn cục** (chỉ 1 user), không phải "1 order mỗi user"; sai hẳn mục đích.
- **GROUP BY vẫn nhân đôi**: GROUP BY gộp được, nhưng phải gộp theo u.id, u.name và viết lằng nhằng hơn EXISTS; khẳng định "vẫn nhân đôi" là sai (nó gộp lại), nhưng đây không phải lựa chọn tốt nhất.

### Khi nào JOIN mới đúng
Khi bạn **thực sự cần** cột từ orders (amount, status...). Khi đó chấp nhận nhân dòng, hoặc dùng window/aggregate có chủ đích.

> Senior tip: "chỉ kiểm tra tồn tại" → EXISTS; "cần dữ liệu bảng con" → JOIN; "cần tổng hợp bảng con" → EXISTS/IN với aggregate hoặc CTE. Chọn đúng công cụ tránh cả nhân dòng lẫn quét thừa.`
  },
  {
    id: 'qz-spring-923',
    topic: 'spring', level: 'lead',
    q: 'Trong một {{@Service}} Spring, method {{@Transactional}} {{placeOrder()}} gọi trực tiếp {{this.sendEmail()}} cũng có {{@Transactional}}. Điều gì xảy ra với transaction khi sendEmail() chạy?',
    options: [
      'Spring mở một transaction mới cho sendEmail() vì nó có @Transactional',
      'sendEmail() có transaction riêng do kế thừa @Transactional từ placeOrder()',
      'Spring ném exception vì self-invocation không được phép',
      'sendEmail() gọi qua this. bỏ qua proxy, nên @Transactional của nó bị bỏ qua; chạy trong transaction của placeOrder() nếu có, không tạo transaction riêng'
    ],
    answer: 3,
    explain: `**Đáp án đúng: @Transactional của sendEmail() bị bỏ qua do self-invocation bypass proxy; sendEmail() chạy trong transaction của placeOrder() nếu có, không tạo transaction riêng.**
### Vì sao đúng
{{@Transactional}} hoạt động qua proxy AOP bao quanh bean. Khi code gọi {{this.sendEmail()}}, nó gọi trực tiếp method trên object gốc, không đi qua proxy, nên không có interceptor nào can thiệp, không có transaction nào được mở. sendEmail() chạy trong transaction của placeOrder() nếu có, nhưng annotation của nó bị bỏ qua hoàn toàn.
### Vì sao các phương án còn lại sai
- **Mở transaction mới**: chỉ xảy ra khi gọi qua proxy (từ bean khác) với REQUIRES_NEW.
- **Tham gia transaction hiện có**: đó là hành vi khi gọi qua proxy với propagation mặc định REQUIRED, không phải self-invocation.
- **Ném exception**: Spring không cấm self-invocation, chỉ silently bỏ qua advice.
> Senior tip: self-invocation là lỗi kinh điển với @Transactional, @Async, @Cacheable. Cách sửa: tách method sang bean khác, hoặc inject chính bean vào chính nó ({{@Lazy}}), hoặc dùng {{AopContext.currentProxy()}}.`
  },
  {
    id: 'qz-spring-924',
    topic: 'spring', level: 'lead',
    q: 'Method {{@Transactional}} private {{doWork()}} trong một Spring bean. Khi bean khác gọi method public gọi đến doWork(), transaction có được mở không?',
    options: [
      'Có, vì @Transactional trên method private vẫn được áp dụng',
      'Không, vì Spring AOP (proxy-based) chỉ intercept method public; method private chạy mà không có advice',
      'Có, nếu dùng CGLIB proxy',
      'Spring ném exception lúc khởi động vì annotation trên private method'
    ],
    answer: 1,
    explain: `**Đáp án đúng: không, vì proxy-based AOP chỉ intercept method public.**
### Vì sao đúng
Spring mặc định dùng proxy (JDK dynamic proxy hoặc CGLIB). Proxy chỉ override được method public (với CGLIB còn protected/package-private trong một số trường hợp, nhưng private thì không). Method private không thể bị override, nên advice @Transactional không bao giờ chạy. Spring silently không áp dụng advice cho method private (không ném lỗi, không mở transaction).
### Vì sao các phương án còn lại sai
- **@Transactional private vẫn áp dụng**: sai, annotation không có tác dụng.
- **CGLIB xử lý được**: CGLIB cũng không override private method.
- **Ném exception lúc khởi động**: Spring thường chỉ cảnh báo, không fail.
> Senior tip: luôn khai báo method @Transactional là public. Nếu cần transaction cho logic private, tách sang bean khác hoặc gọi transactionTemplate.execute() bên trong.`
  },
  {
    id: 'qz-spring-925',
    topic: 'spring', level: 'lead',
    q: 'Method {{@Transactional(propagation = REQUIRES_NEW)}} {{audit()}} được gọi từ trong một transaction đang có. Điều gì xảy ra?',
    options: [
      'audit() tham gia vào transaction hiện có, không tạo mới',
      'Transaction hiện có bị suspend, một transaction vật lý mới được tạo cho audit(); commit/rollback độc lập',
      'Spring ném IllegalTransactionStateException',
      'audit() chạy trong savepoint của transaction hiện có'
    ],
    answer: 1,
    explain: `**Đáp án đúng: transaction hiện có bị suspend, transaction vật lý mới được tạo độc lập.**
### Vì sao đúng
REQUIRES_NEW luôn tạo transaction vật lý mới. Spring suspend transaction hiện tại (giữ lại), tạo transaction mới. Khi audit() xong, transaction mới commit/rollback độc lập; sau đó transaction cũ được resume. Nếu audit() ném exception và rollback, transaction cũ không bị ảnh hưởng.
### Vì sao các phương án còn lại sai
- **Tham gia transaction hiện có**: đó là REQUIRED (mặc định).
- **Ném exception**: REQUIRES_NEW hợp lệ trong mọi trường hợp.
- **Savepoint**: đó là NESTED.
> Senior tip: REQUIRES_NEW giữ 2 connection cùng lúc (transaction cũ suspend nhưng connection có thể vẫn giữ). Với pool nhỏ và tải cao có thể deadlock pool. Chỉ dùng khi thực sự cần commit độc lập (audit, notification).`
  },
  {
    id: 'qz-spring-926',
    topic: 'spring', level: 'mid',
    q: 'Bean {{@Component}} có scope mặc định. Mỗi lần {{ApplicationContext.getBean()}} trả về instance như thế nào?',
    options: [
      'Mỗi lần getBean() tạo một instance mới',
      'Luôn trả về cùng một instance trong suốt vòng đời của ApplicationContext',
      'Tạo mới instance cho mỗi thread',
      'Tạo mới instance cho mỗi HTTP request'
    ],
    answer: 1,
    explain: `**Đáp án đúng: luôn trả về cùng một instance (singleton).**
### Vì sao đúng
Scope mặc định của bean Spring là singleton: container tạo một instance duy nhất khi khởi tạo (hoặc lazy) và tái sử dụng cho mọi lần getBean() và mọi injection. Đây là scope mặc định cho @Component, @Service, @Repository, @Controller.
### Vì sao các phương án còn lại sai
- **Mỗi lần tạo mới**: đó là scope prototype.
- **Mỗi thread**: đó là scope thread (ít dùng, không có sẵn mặc định).
- **Mỗi HTTP request**: đó là scope request (web scope).
> Senior tip: singleton bean phải thread-safe (không giữ state thay đổi theo request). State theo request nên đặt trong method local hoặc dùng request scope bean. Prototype bean inject vào singleton sẽ bị "đóng băng" thành singleton nếu không dùng ObjectFactory/Provider.`
  },
  {
    id: 'qz-spring-927',
    topic: 'spring', level: 'lead',
    multi: true,
    q: 'Khi viết auto-configuration cho Spring Boot 3, annotation nào dùng điều kiện dựa trên sự tồn tại của bean trong context? (Chọn 2)',
    options: [
      '@ConditionalOnMissingBean',
      '@ConditionalOnBean',
      '@ConditionalOnProperty',
      '@ConditionalOnClass',
      '@ConditionalOnWebApplication'
    ],
    answer: [0, 1],
    explain: `**Đáp án đúng: @ConditionalOnMissingBean và @ConditionalOnBean.**
### Vì sao đúng
- @ConditionalOnMissingBean: chỉ tạo bean nếu context chưa có bean cùng type/name → cho phép user override.
- @ConditionalOnBean: chỉ tạo bean nếu context đã có bean cùng type/name → dùng khi bean phụ thuộc bean khác.
Cả hai đều kiểm tra sự tồn tại của bean trong context tại thời điểm auto-config chạy.
### Vì sao các phương án còn lại sai
- @ConditionalOnProperty: dựa vào property trong config, không phải bean.
- @ConditionalOnClass: dựa vào class có trong classpath.
- @ConditionalOnWebApplication: dựa vào loại application context (web).
> Senior tip: thứ tự auto-config quan trọng. @ConditionalOnMissingBean chỉ kiểm tra bean đã đăng ký trước đó; nếu bean user được tạo sau auto-config (qua @ComponentScan muộn), điều kiện có thể đánh giá sai. Dùng @AutoConfigureBefore/@AutoConfigureAfter để kiểm soát thứ tự.`
  },
  {
    id: 'qz-spring-928',
    topic: 'spring', level: 'mid',
    q: 'Trong Spring Boot, @Profile("dev") trên một @Bean. Khi chạy với profile "prod" active, bean đó có được tạo không?',
    options: [
      'Có, vì @Profile chỉ là hint, không chặn tạo bean',
      'Không, bean chỉ được đăng ký khi profile "dev" đang active',
      'Có, nhưng bean bị đánh dấu lazy',
      'Spring ném exception vì profile không khớp'
    ],
    answer: 1,
    explain: `**Đáp án đúng: không, bean chỉ được đăng ký khi profile dev active.**
### Vì sao đúng
@Profile là điều kiện đăng ký bean: bean chỉ được thêm vào context khi profile chỉ định đang active. Với profile prod active, bean bị bỏ qua hoàn toàn, như thể không khai báo. Nhiều profile có thể chỉ định: @Profile({"dev","test"}).
### Vì sao các phương án còn lại sai
- **Chỉ là hint**: sai, @Profile có tác dụng thực sự.
- **Lazy**: không liên quan.
- **Ném exception**: Spring không lỗi khi profile không khớp, chỉ bỏ qua bean.
> Senior tip: tránh dùng @Profile cho logic nghiệp vụ; dùng cho cấu hình theo môi trường (DataSource, client endpoint). Với Spring Boot, spring.config.activate.on-profile trong application.yml rõ ràng hơn. Đặt profile mặc định qua spring.profiles.default.`
  },
  {
    id: 'qz-spring-929',
    topic: 'spring', level: 'senior',
    q: 'Khi expose endpoint Actuator qua HTTP, cách nào bảo vệ endpoint nhạy cảm như /actuator/env đúng theo best practice Spring Boot 3?',
    options: [
      'Đặt management.endpoints.web.exposure.include=* là đủ vì Spring Security tự bảo vệ',
      'Dùng Spring Security để phân quyền endpoint; tách management.server.port sang cổng riêng; không expose env/heapdump ra internet',
      'Đặt spring.security.user.password trong application.yml',
      'Dùng @PreAuthorize trên từng endpoint actuator'
    ],
    answer: 1,
    explain: `**Đáp án đúng: dùng Spring Security phân quyền, tách cổng management, không expose endpoint nhạy cảm ra internet.**
### Vì sao đúng
Best practice: expose chỉ health/info/prometheus qua HTTP; endpoint env, beans, heapdump, threaddump chỉ bật ở môi trường dev hoặc qua JMX/cổng nội bộ. Tách management.server.port sang cổng riêng (8081) và không mở ra internet. Spring Security config phân quyền: permitAll cho health, authenticated cho còn lại.
### Vì sao các phương án còn lại sai
- **include=* là đủ**: mặc định Spring Security bảo vệ, nhưng expose env/heapdump vẫn rủi ro nếu config sai; nên không expose.
- **spring.security.user.password**: chỉ tạo user mặc định, không đủ phân quyền chi tiết.
- **@PreAuthorize trên endpoint**: endpoint actuator không phải bean controller thông thường; dùng SecurityFilterChain.
> Senior tip: trên Kubernetes, /actuator/health/liveness và /actuator/health/readiness tự bật; đừng nhét kiểm tra DB vào liveness. Dùng management.endpoint.health.probes.enabled=true.`
  },
  {
    id: 'qz-spring-930',
    topic: 'spring', level: 'mid',
    q: 'Method @Async void sendMail() trả về void. Caller gọi method này và ngay sau đó kiểm tra DB. Điều gì xảy ra?',
    options: [
      'Caller chờ sendMail() xong mới tiếp tục',
      'Caller tiếp tục ngay, sendMail() chạy trên thread khác; caller không biết khi nào xong và không bắt được exception',
      'Spring tự động block caller cho đến khi async task hoàn thành',
      'Method @Async void không được phép, Spring ném exception'
    ],
    answer: 1,
    explain: `**Đáp án đúng: caller tiếp tục ngay, async chạy trên thread khác; không biết khi nào xong và không bắt được exception.**
### Vì sao đúng
@Async với void trả về: caller nhận null ngay, task chạy trên executor khác. Exception trong task bị nuốt (trừ khi có AsyncUncaughtExceptionHandler). Caller không có handle để chờ.
### Vì sao các phương án còn lại sai
- **Caller chờ**: chỉ với Future/CompletableFuture trả về.
- **Spring block**: @Async không block caller.
- **Không được phép**: @Async void hợp lệ.
> Senior tip: nếu cần biết kết quả hoặc xử lý lỗi, trả về CompletableFuture và dùng whenComplete/exceptionally. Luôn cấu hình AsyncUncaughtExceptionHandler để log lỗi async, nếu không lỗi "chết im lặng".`
  },
  {
    id: 'qz-spring-931',
    topic: 'spring', level: 'lead',
    multi: true,
    q: 'Khi review code, bạn thấy @Transactional trên method public của bean Spring. Phát biểu nào đúng về proxy và self-invocation? (Chọn 2)',
    options: [
      'Gọi method từ bean khác qua injection sẽ đi qua proxy và transaction được mở',
      'Gọi method từ chính bean đó (this.method()) sẽ không mở transaction mới',
      'Gọi method từ chính bean đó vẫn mở transaction vì annotation nằm trên method',
      'Proxy chỉ tạo cho bean có interface, class-based bean không có proxy'
    ],
    answer: [0, 1],
    explain: `**Đáp án đúng: gọi từ bean khác đi qua proxy; self-invocation không mở transaction.**
### Vì sao đúng
- Gọi từ bean khác: đi qua proxy, interceptor @Transactional chạy, transaction mở.
- Self-invocation (this.method()): gọi trực tiếp object gốc, bỏ qua proxy, annotation bị ignore.
### Vì sao các phương án còn lại sai
- **Self-invocation vẫn mở transaction**: sai, đây là hiểu lầm phổ biến.
- **Proxy chỉ cho interface**: Spring Boot mặc định dùng CGLIB (class-based proxy) từ Spring Boot 2.0+, nên class không interface vẫn có proxy. JDK proxy chỉ khi có interface và spring.aop.proxy-target-class=false.
> Senior tip: test transaction bằng cách inject bean và gọi method; đừng test bằng cách gọi this.method() trong cùng class, vì sẽ cho kết quả sai (không có transaction).`
  },
  {
    id: 'qz-spring-932',
    topic: 'spring', level: 'mid',
    q: 'Auto-configuration class có @ConditionalOnMissingBean(DataSource.class). Khi ứng dụng tự định nghĩa một @Bean DataSource, điều gì xảy ra với auto-config DataSource của Spring Boot?',
    options: [
      'Cả hai DataSource bean cùng tồn tại, Spring chọn ngẫu nhiên',
      'Auto-config DataSource bị bỏ qua vì đã có bean DataSource do user định nghĩa',
      'Spring ném NoUniqueBeanDefinitionException',
      'Auto-config DataSource override bean của user'
    ],
    answer: 1,
    explain: `**Đáp án đúng: auto-config DataSource bị bỏ qua.**
### Vì sao đúng
@ConditionalOnMissingBean(DataSource.class) nghĩa là: chỉ tạo bean DataSource nếu context chưa có bean nào cùng type. Vì user đã định nghĩa @Bean DataSource, điều kiện false, auto-config "lùi lại", bean của user được dùng. Đây là cơ chế cho phép override mặc định.
### Vì sao các phương án còn lại sai
- **Cả hai tồn tại**: không, auto-config không tạo bean.
- **NoUniqueBeanDefinitionException**: chỉ khi có 2 bean không có @Primary/@Qualifier, ở đây chỉ có 1.
- **Override bean user**: auto-config không override; user bean thắng.
> Senior tip: đây là nguyên lý "convention over configuration": mặc định hoạt động, nhưng user luôn có thể override bằng cách định nghĩa bean cùng type. Để biết auto-config nào bật/tắt, chạy với --debug hoặc xem ConditionEvaluationReport.`
  },
  {
    id: 'qz-testing-031',
    topic: 'testing', level: 'mid',
    q: 'Test dùng JUnit 5 @ParameterizedTest với @MethodSource cung cấp 3 tập tham số. Khi một tập thất bại, hành vi của JUnit là gì?',
    options: [
      'Dừng toàn bộ test class ngay lập tức',
      'Chạy tiếp các tập tham số còn lại, báo lỗi từng tập riêng biệt',
      'Chỉ báo lỗi tập đầu tiên thất bại, bỏ qua các tập sau',
      'Chạy lại tập thất bại 3 lần trước khi báo lỗi'
    ],
    answer: 1,
    explain: `**Đáp án đúng: chạy tiếp các tập tham số còn lại, báo lỗi từng tập riêng biệt.**
### Vì sao đúng
@ParameterizedTest tạo ra **nhiều instance test độc lập** (dynamic test), mỗi instance tương ứng một tập tham số. Khi một instance thất bại, JUnit **không dừng** mà tiếp tục chạy các instance còn lại. Kết quả hiển thị: mỗi tập là một test riêng (ví dụ {{testCase[0]}}, {{testCase[1]}}, {{testCase[2]}}), có pass/fail riêng. Điều này giúp dev thấy ngay tập nào pass, tập nào fail, không bị che khuất bởi lỗi đầu tiên.
### Vì sao các phương án còn lại sai
- **Dừng toàn bộ test class**: đó là hành vi của {{@Test}} thường (nếu không cấu hình), nhưng @ParameterizedTest được thiết kế để chạy hết tất cả tham số.
- **Chỉ báo lỗi tập đầu tiên**: sai, JUnit báo lỗi đầy đủ từng tham số.
- **Chạy lại 3 lần**: đó là {{@RepeatedTest}} hoặc Retry extension, không phải @ParameterizedTest mặc định.
> Senior tip: dùng {{@CsvSource}}, {{@ValueSource}}, {{@MethodSource}}, {{@ArgumentsSource}} để cung cấp tham số. @MethodSource linh hoạt nhất: method static trả Stream<Arguments> có thể đọc file, DB, sinh dữ liệu phức tạp. Khi debug, IDE cho phép chạy từng instance riêng lẻ.`
  },
  {
    id: 'qz-testing-032',
    topic: 'testing', level: 'mid',
    q: 'Test class có @Nested class bên trong. Phát biểu nào đúng về vòng đời @BeforeEach/@AfterEach?',
    options: [
      '@BeforeEach của class ngoài chạy trước @BeforeEach của class lồng, @AfterEach chạy theo thứ tự ngược lại',
      'Mỗi @Nested class có vòng đời hoàn toàn tách biệt, không chia sẻ @BeforeEach/@AfterEach với class ngoài',
      '@BeforeEach của class lồng chạy trước @BeforeEach của class ngoài',
      'Chỉ @BeforeAll/@AfterAll của class ngoài được kế thừa, @BeforeEach/@AfterEach thì không'
    ],
    answer: 0,
    explain: `**Đáp án đúng: @BeforeEach class ngoài chạy trước @BeforeEach class lồng; @AfterEach ngược lại.**
### Vì sao đúng
JUnit 5 thực thi @Nested class theo cơ chế **cascade lifecycle**:
- Trước khi chạy test trong @Nested: chạy @BeforeEach của class ngoài -> chạy @BeforeEach của class lồng -> chạy test.
- Sau test: chạy @AfterEach của class lồng -> chạy @AfterEach của class ngoài.
- @BeforeAll/@AfterAll: class ngoài chạy trước/sau, class lồng có thể có @BeforeAll/@AfterAll riêng (phải là static hoặc dùng @TestInstance(Lifecycle.PER_CLASS)).
Điều này cho phép @Nested class tái sử dụng setup của class ngoài (ví dụ: class ngoài khởi tạo Spring context, class lồng thiết lập dữ liệu test cụ thể).
### Vì sao các phương án còn lại sai
- **Vòng đời tách biệt**: sai, JUnit thiết kế @Nested để **chia sẻ** lifecycle, không tách biệt.
- **@BeforeEach lồng chạy trước**: ngược lại, cha luôn chạy trước con.
- **Chỉ @BeforeAll/@AfterAll được kế thừa**: sai, @BeforeEach/@AfterEach cũng cascade.
> Senior tip: @Nested giúp nhóm test theo ngữ nghĩa (ví dụ: "khi giỏ hàng rỗng", "khi giỏ hàng có hàng", "khi áp dụng mã giảm giá") trong cùng một class, giảm lặp code setup. Tránh lồng quá sâu (hơn 2 cấp) vì khó đọc.`
  },
  {
    id: 'qz-testing-033',
    topic: 'testing', level: 'mid',
    q: `Method dưới đây ném IllegalArgumentException khi input null. Cách dùng assertThrows đúng nhất để kiểm tra là gì?
~~~java
public void process(String input) {
    if (input == null) throw new IllegalArgumentException("input required");
}
~~~`,
    options: [
      'assertThrows(IllegalArgumentException.class, () -> service.process(null));',
      'assertThrows(IllegalArgumentException.class, service.process(null));',
      'assertThrows(() -> service.process(null), IllegalArgumentException.class);',
      'assertThrows(IllegalArgumentException.class, "input required", () -> service.process(null));'
    ],
    answer: 0,
    explain: `**Đáp án đúng: assertThrows(IllegalArgumentException.class, () -> service.process(null));**
### Vì sao đúng
assertThrows nhận 2 tham số: **expectedType** (Class<? extends Throwable>) và **executable** (Executable - functional interface có method execute()). Lambda {{() -> service.process(null)}} là một Executable. JUnit thực thi lambda, bắt exception, kiểm tra kiểu. Nếu exception đúng kiểu (hoặc subtype), test pass và trả về exception để có thể assert thêm message.
### Vì sao các phương án còn lại sai
- **Thứ tự ngược / thiếu lambda**: assertThrows không nhận exception instance trực tiếp, và executable phải là lambda/method reference, không phải kết quả gọi method (sẽ ném exception ngay trước khi assertThrows chạy).
- **Tham số thứ 3 là message**: assertThrows không có overload 3 tham số với message như vậy. Muốn kiểm tra message: {{assertEquals("input required", assertThrows(IllegalArgumentException.class, () -> service.process(null)).getMessage());}}
> Senior tip: dùng assertThrows thay vì try/catch thủ công. Nó ngắn gọn, an toàn (không quên fail khi không ném exception), và trả về exception để kiểm tra message/cause. Đối với exception checked, assertThrows vẫn hoạt động (cần {{@SuppressWarnings("unchecked")}} hoặc ép kiểu).`
  },
  {
    id: 'qz-testing-034',
    topic: 'testing', level: 'senior',
    multi: true,
    q: 'Về sự khác biệt giữa when/thenReturn và doReturn/when trong Mockito, phát biểu nào đúng? (Chọn 2)',
    options: [
      'when(mock.method()).thenReturn(value) dùng cho stubbing thông thường, type-safe ở compile time',
      'doReturn(value).when(mock).method() dùng khi method là void, hoặc khi spy gọi method thật gây side effect',
      'Hai cú pháp hoàn toàn tương đương, dùng cái nào cũng được',
      'when/thenReturn không hoạt động với final method, doReturn/when thì hoạt động',
      'doReturn/when an toàn hơn vì không gọi method thật khi stub'
    ],
    answer: [0, 1],
    explain: `**Đáp án đúng: when/thenReturn cho stub thông thường (type-safe); doReturn/when cho void method hoặc spy tránh side effect.**
### Vì sao đúng
- **when(mock.method()).thenReturn(value)**: Mockito gọi method thật trên mock (do proxy) để ghi nhận lời gọi, rồi trả về value. Type-safe vì compiler kiểm tra kiểu trả về. **Vấn đề**: nếu mock là **spy** (spy gọi method thật), method thật sẽ chạy — có thể gây side effect (ghi DB, gọi API).
- **doReturn(value).when(mock).method()**: Không gọi method thật khi stub. Dùng cho: (1) method **void** (when(voidMethod()) không compile), (2) **spy** muốn tránh chạy method thật, (3) stub chồng nhiều lần cùng method.
### Vì sao các phương án còn lại sai
- **Hoàn toàn tương đương**: sai, doReturn/when không type-safe (trả Object), và quan trọng hơn là không gọi method thật khi stub.
- **when/thenReturn không hoạt động với final method**: Mockito 3+ (khi dùng mockito-inline) mock được final method cho cả hai cú pháp.
- **doReturn/when an toàn hơn vì không gọi method thật**: đúng về mặt tránh side effect, nhưng mất type-safety; không phải "luôn an toàn hơn".
> Senior tip: mặc định dùng when/thenReturn (ngắn, type-safe). Chỉ chuyển sang doReturn/when khi bắt buộc: void method, spy tránh side effect, hoặc stub nhiều lần liên tiếp.`
  },
  {
    id: 'qz-testing-035',
    topic: 'testing', level: 'senior',
    q: 'Test cần xác minh mock được gọi **đúng 2 lần** với **bất kỳ đối số nào** trong vòng 500ms. Cách viết verify đúng?',
    options: [
      'verify(mock, times(2)).method(any());',
      'verify(mock, timeout(500).times(2)).method(any());',
      'verify(mock, atLeast(2)).method(any());',
      'verify(mock, timeout(500).atLeast(2)).method(any());'
    ],
    answer: 1,
    explain: `**Đáp án đúng: verify(mock, timeout(500).times(2)).method(any());**
### Vì sao đúng
Mockito {{VerificationMode}} có thể kết hợp: {{timeout(millis)}} chờ đến khi điều kiện thỏa mãn hoặc hết giờ; {{times(n)}} yêu cầu đúng n lần. Kết hợp {{timeout(500).times(2)}} nghĩa là: **chờ tối đa 500ms để thấy đúng 2 lần gọi**. Nếu sau 500ms mới có 1 lần hoặc 3 lần thì fail. {{any()}} match bất kỳ đối số nào.
### Vì sao các phương án còn lại sai
- **times(2) không timeout**: kiểm tra ngay lập tức, không chờ. Nếu code chạy async ({{CompletableFuture}}, {{@Async}}), verify có thể chạy trước khi mock được gọi → fail oan.
- **atLeast(2)**: cho phép 2, 3, 4... lần; không khớp yêu cầu "đúng 2 lần".
- **timeout(500).atLeast(2)**: chờ 500ms để thấy **ít nhất** 2 lần, cho phép 3 lần trở lên.
> Senior tip: với code async, luôn dùng timeout trong verify. Giá trị timeout đủ lớn (500ms–2s) tùy độ trễ hệ thống. Tránh {{verifyNoMoreInteractions()}} trong test async vì nó không chờ.`
  },
  {
    id: 'qz-testing-036',
    topic: 'testing', level: 'senior',
    q: 'Service gọi {{discountClient.apply(code, order)}} (client interface). Test muốn lấy đối số {{code}} thực tế được truyền vào để assert là "SUMMER20". Cách dùng ArgumentCaptor đúng?',
    options: [
      'ArgumentCaptor<String> captor = ArgumentCaptor.forClass(String.class); verify(discountClient).apply(captor.capture(), any()); assertEquals("SUMMER20", captor.getValue());',
      'ArgumentCaptor<String> captor = ArgumentCaptor.forClass(String.class); when(discountClient.apply(captor.capture(), any())).thenReturn(...);',
      'ArgumentCaptor<String> captor = ArgumentCaptor.forClass(String.class); verify(discountClient).apply(captor.getValue(), any());',
      'ArgumentCaptor<String> captor = ArgumentCaptor.forClass(String.class); verify(discountClient).apply(eq("SUMMER20"), any());'
    ],
    answer: 0,
    explain: `**Đáp án đúng: ArgumentCaptor.forClass(String.class); verify(...).apply(captor.capture(), any()); assertEquals(..., captor.getValue());**
### Vì sao đúng
ArgumentCaptor dùng để **bắt giá trị đối số** trong verify (không phải trong when). Quy trình:
1. Tạo captor: {{ArgumentCaptor.forClass(String.class)}}.
2. Verify với {{captor.capture()}} ở vị trí đối số cần bắt.
3. Sau verify, đọc giá trị qua {{captor.getValue()}} (lần gọi cuối) hoặc {{captor.getAllValues()}} (danh sách tất cả lần gọi).
### Vì sao các phương án còn lại sai
- **Dùng trong when**: captor chỉ hoạt động trong verify; dùng trong when sẽ không bắt được giá trị thực tế.
- **captor.getValue() bên trong verify**: getValue() chỉ có giá trị **sau** khi verify xong; đặt trong verify là sai trình tự.
- **eq("SUMMER20")**: chỉ kiểm tra giá trị mong đợi, không **lấy** giá trị thực để assert thêm (ví dụ kiểm tra length, pattern, hoặc so sánh phức tạp).
> Senior tip: với nhiều lần gọi, dùng {{captor.getAllValues()}} trả List theo thứ tự. Nếu cần bắt nhiều đối số cùng lúc, tạo nhiều captor khác nhau. ArgumentCaptor chỉ dùng cho verification, không thay thế được eq()/any() trong stubbing.`
  },
  {
    id: 'qz-testing-037',
    topic: 'testing', level: 'senior',
    q: 'Cần mock method static {{IdGenerator.next()}} (trả về String) để test unit một service. Mockito 5+ cung cấp cách nào?',
    options: [
      'Mockito.mockStatic(IdGenerator.class) trả về MockedStatic, dùng try-with-resources, khi nào thoát block thì tự unmock',
      'PowerMockito.mockStatic(IdGenerator.class) (cần PowerMock runner)',
      'Mockito.when(IdGenerator.next()).thenReturn("TEST") trực tiếp',
      'Không thể mock static method, phải refactor code để inject dependency'
    ],
    answer: 0,
    explain: `**Đáp án đúng: Mockito.mockStatic(IdGenerator.class) trong try-with-resources.**
### Vì sao đúng
Từ Mockito 3.4+ (ổn định từ 5+), {{Mockito.mockStatic(Class)}} trả về {{MockedStatic<T>}} implements AutoCloseable. Dùng try-with-resources đảm bảo static mock được **tự động unmock** khi thoát block (dù pass hay fail), tránh rò rỉ mock sang test khác.
~~~java
try (MockedStatic<IdGenerator> mocked = Mockito.mockStatic(IdGenerator.class)) {
    mocked.when(IdGenerator::next).thenReturn("TEST-ID");
    // test service dùng IdGenerator.next()
}
// mocked tự đóng, static method trở về thật
~~~
### Vì sao các phương án còn lại sai
- **PowerMock**: cũ, phức tạp, không tương thích tốt với JUnit 5, không cần thiết nữa vì Mockito bản mới đã hỗ trợ.
- **when(IdGenerator.next()) trực tiếp**: không compile vì IdGenerator.next() là static method, không phải mock instance.
- **Không thể mock static**: sai từ Mockito 3.4+, tuy nhiên **khuyến nghị** refactor để inject {{IdGenerator}} (interface) thay vì dùng static — dễ test hơn, không phụ thuộc Mockito inline.
> Senior tip: static mock dùng {{mockito-inline}} dependency. Chỉ mock static khi không thể refactor (thư viện thứ 3, legacy code). Ưu tiên thiết kế cho test: inject dependency thay vì static method.`
  },
  {
    id: 'qz-testing-038',
    topic: 'testing', level: 'senior',
    q: 'Test tích hợp dùng Testcontainers với PostgreSQL. Cách khởi động container trong @SpringBootTest đúng nhất?',
    options: [
      'Khởi động container thủ công trong @BeforeAll static, dừng trong @AfterAll',
      'Dùng @Testcontainers trên class test, field static PostgreSQLContainer với @Container annotation',
      'Cấu hình spring.datasource.url trỏ tới localhost:5432, giả định DB đã chạy',
      'Dùng @DynamicPropertySource đăng ký property, nhưng không dùng @Container'
    ],
    answer: 1,
    explain: `**Đáp án đúng: @Testcontainers trên class + field static @Container PostgreSQLContainer.**
### Vì sao đúng
Testcontainers JUnit 5 extension ({{@Testcontainers}}) quản lý vòng đời container tự động:
- {{@Container}} trên field static: container khởi động **một lần** trước tất cả test (static field), dừng sau khi class test xong. Tái sử dụng container giữa các test nhanh hơn khởi động lại mỗi test.
- {{@Testcontainers}} + {{@Container}} chỉ quản lý vòng đời container. Để Spring Boot dùng CSDL của container, vẫn phải ánh xạ thuộc tính: dùng {{@DynamicPropertySource}} (Spring Boot < 3.1) hoặc {{@ServiceConnection}} (Spring Boot 3.1+) gán {{spring.datasource.url/username/password}} từ container.
~~~java
@Testcontainers
@SpringBootTest
class OrderRepositoryTest {
    @Container
    static PostgreSQLContainer<?> pg = new PostgreSQLContainer<>("postgres:16")
        .withDatabaseName("test")
        .withUsername("test")
        .withPassword("test");
    @DynamicPropertySource
    static void props(DynamicPropertyRegistry r) {
        r.add("spring.datasource.url", pg::getJdbcUrl);
        r.add("spring.datasource.username", pg::getUsername);
        r.add("spring.datasource.password", pg::getPassword);
    }
}
~~~
### Vì sao các phương án còn lại sai
- **Khởi động thủ công @BeforeAll**: mất tự động dọn dẹp, dễ rò rỉ container khi test fail, không có dynamic property override.
- **Giả định localhost DB**: không cách ly (isolation), test phụ thuộc môi trường, chạy song song bị xung đột.
- **@DynamicPropertySource mà không @Container**: container không được quản lý vòng đời, không tự start/stop.
> Senior tip: dùng {{postgres:16-alpine}} image nhẹ hơn. Với nhiều test class, cân nhắc shared container (Testcontainers Singleton) hoặc Testcontainers Cloud. Luôn đặt {{@Testcontainers}} trên class, không phải method.`
  },
  {
    id: 'qz-testing-039',
    topic: 'testing', level: 'mid',
    q: 'Test slice @DataJpaTest kết hợp Testcontainers PostgreSQL. Cách cấu hình đúng để thay thế H2 mặc định?',
    options: [
      'Chỉ cần @DataJpaTest + @Testcontainers + @Container PostgreSQLContainer, Spring Boot tự dùng container thay H2',
      'Phải loại trừ H2 auto-config bằng @AutoConfigureTestDatabase(replace = Replace.NONE) và cung cấp DataSource trỏ tới container',
      '@DataJpaTest không tương thích Testcontainers, phải dùng @SpringBootTest',
      'Cấu hình spring.datasource.url trong application-test.yml trỏ tới localhost:5432'
    ],
    answer: 1,
    explain: `**Đáp án đúng: @AutoConfigureTestDatabase(replace = Replace.NONE) + DataSource từ container.**
### Vì sao đúng
{{@DataJpaTest}} mặc định tự cấu hình **H2 in-memory** (thay thế DataSource thật) để test nhanh. Khi dùng Testcontainers PostgreSQL, bạn **không muốn H2** mà muốn DB thật. Cách làm:
1. {{@AutoConfigureTestDatabase(replace = Replace.NONE)}}: báo Spring Boot **đừng** thay thế DataSource bằng H2.
2. Cung cấp DataSource trỏ tới container: dùng {{@DynamicPropertySource}} static method set {{spring.datasource.url/username/password}} từ {{PostgreSQLContainer}}.
~~~java
@DataJpaTest
@Testcontainers
@AutoConfigureTestDatabase(replace = Replace.NONE)
class OrderRepositoryTest {
    @Container
    static PostgreSQLContainer<?> pg = new PostgreSQLContainer<>("postgres:16");
    @DynamicPropertySource
    static void props(DynamicPropertyRegistry r) {
        r.add("spring.datasource.url", pg::getJdbcUrl);
        r.add("spring.datasource.username", pg::getUsername);
        r.add("spring.datasource.password", pg::getPassword);
    }
}
~~~
### Vì sao các phương án còn lại sai
- **Spring Boot tự dùng container**: sai, @DataJpaTest có logic cứng thay H2, không tự phát hiện Testcontainers.
- **Không tương thích**: sai, kết hợp được, chỉ cần tắt H2 replacement.
- **application-test.yml localhost**: mất isolation, không tự động quản lý container.
> Senior tip: {{@DataJpaTest}} + Testcontainers cho test repository nhanh hơn {{@SpringBootTest}} (chỉ nạp JPA slice). Nên dùng {{Replace.NONE}} + {{DynamicPropertySource}}. {{Flyway/Liquibase}} migration sẽ chạy tự động trên container.`
  },
  {
    id: 'qz-testing-040',
    topic: 'testing', level: 'senior',
    multi: true,
    q: 'Về Test Pyramid (kim tự tháp test) và độ bao phủ mã (code coverage) trong dự án Java Spring Boot thực tế, phát biểu nào đúng? (Chọn 2)',
    options: [
      'Unit test (không Spring context) nên chiếm tỷ trọng lớn nhất: chạy nhanh, cách ly tốt, dễ debug',
      'Mục tiêu coverage 100% là bắt buộc cho production-ready',
      'Integration test (@SpringBootTest) nên ít hơn unit test, tập trung vào happy path và luồng cross-cutting',
      'Test slice (@WebMvcTest, @DataJpaTest) thuộc tầng integration test và nên chạy sau unit test trong CI',
      'Mutation testing thay thế hoàn toàn code coverage vì nó đo lường chất lượng assertion'
    ],
    answer: [0, 2],
    explain: `**Đáp án đúng: unit test chiếm đa số; integration test ít hơn, tập trung happy path/cross-cutting.**
### Vì sao đúng
**Test Pyramid** (Mike Cohn) áp dụng cho Spring Boot:
- **Đáy (lớn nhất): Unit test** — không Spring context, test logic nghiệp vụ thuần (service, domain, util). Chạy < 1ms/test, có hàng nghìn test, chạy toàn bộ trong vài giây. Dễ debug, không flaky.
- **Giữa: Test slice** — {{@WebMvcTest}}, {{@DataJpaTest}}, {{@JsonTest}}... nạp một phần context. Chạy vài chục ms/test. Test mapping, validation, query, serialization.
- **Đỉnh (nhỏ nhất): Integration test** — {{@SpringBootTest}}, Testcontainers. Nạp toàn bộ context, khởi động DB, broker. Chạy vài giây/test. Chỉ viết cho happy path chính, luồng end-to-end, cấu hình cross-cutting (security, transaction, async).
**Coverage**: 100% **không** bắt buộc và thường **không thực tế** (code generated, DTO, config, exception handler...). Mục tiêu thực dụng: 70–85% trên logic nghiệp vụ quan trọng, 0% trên DTO/config. Coverage cao nhưng assertion yếu = Coverage Theatre.
### Vì sao các phương án còn lại sai
- **100% bắt buộc**: sai, leads to coverage theatre, lãng phí effort, không đảm bảo chất lượng.
- **Test slice là integration test**: đúng phân loại rộng, nhưng trong pyramid chúng ở **giữa**, không phải đỉnh. Chạy song song với unit test trong CI (không nhất thiết "sau").
- **Mutation testing thay thế coverage**: mutation testing ({{Pitest}}) **bổ sung** coverage, đo lường assertion quality (kill mutant), không thay thế. Chạy chậm, dùng cho module quan trọng.
> Senior tip: CI pipeline: unit test (mọi PR) -> test slice (mỗi PR) -> integration test (nightly/main branch). Dùng {{JaCoCo}} + {{Pitest}} trên module core. Không gán KPI coverage 100% cho dev.`
  },

{
  id: 'qz-sql-067',
  topic: 'sql', level: 'senior',
  q: 'Truy vấn nào trả về tổng tiền cho từng khách hàng, kể cả khách chưa có đơn?',
  options: [
    'SELECT c.id, COALESCE(SUM(o.amount),0) FROM customers c LEFT JOIN orders o ON o.customer_id=c.id GROUP BY c.id',
    'SELECT c.id, SUM(o.amount) FROM customers c JOIN orders o ON o.customer_id=c.id GROUP BY c.id',
    'SELECT c.id, SUM(o.amount) FROM customers c LEFT JOIN orders o ON o.customer_id=c.id',
    'SELECT c.id, COUNT(o.amount) FROM customers c LEFT JOIN orders o ON o.customer_id=c.id GROUP BY c.id'
  ],
  answer: 0,
  explain: `**Đáp án đúng: LEFT JOIN + GROUP BY + COALESCE.**
### Vì sao đúng
- LEFT JOIN giữ mọi khách hàng.
- GROUP BY c.id gom theo khách.
- COALESCE biến NULL thành 0 cho khách không có đơn.
### Vì sao các phương án còn lại sai
- INNER JOIN: loại khách không có đơn.
- Thiếu GROUP BY: lỗi SQL hoặc gom toàn bảng.
- COUNT: đếm số đơn, không phải tổng tiền.
> Senior tip: Luôn kiểm tra NULL semantics khi aggregate.`
},
{
  id: 'qz-sql-068',
  topic: 'sql', level: 'mid',
  q: 'HAVING trong GROUP BY dùng để làm gì?',
  options: [
    'Lọc nhóm sau khi gom, có thể dùng aggregate',
    'Lọc hàng trước khi gom',
    'Sắp xếp kết quả',
    'Tạo index'
  ],
  answer: 0,
  explain: `**Đáp án đúng: lọc nhóm sau gom.**
### Vì sao đúng
- Thứ tự logic: FROM -> WHERE -> GROUP BY -> HAVING -> SELECT. HAVING chạy sau GROUP BY nên dùng được COUNT/SUM.
### Vì sao các phương án còn lại sai
- Lọc hàng trước gom: đó là WHERE.
- Sắp xếp: ORDER BY.
- Index: DDL riêng.
> Senior tip: Đẩy điều kiện cột gốc xuống WHERE để dùng index.`
},


{
  id: 'qz-sql-069',
  topic: 'sql', level: 'mid',
  q: 'Window function ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC) làm gì?',
  options: ['Đánh số thứ tự trong từng phòng ban theo lương giảm dần','Gom nhóm và tính tổng','Lọc top mỗi phòng','Sắp xếp toàn bảng'],
  answer: 0,
  explain: `**Đáp án đúng: đánh số thứ tự trong partition.**
### Vì sao đúng
- PARTITION BY chia nhóm nhưng không gộp hàng; ORDER BY trong OVER xác định thứ tự.
### Vì sao các phương án còn lại sai
- Gom/tổng là GROUP BY + SUM.
- Lọc top cần subquery bọc ngoài.
- Sắp xếp toàn bảng là ORDER BY cuối query.
> Senior tip: Top N per group = ROW_NUMBER rồi filter rn <= N.`
},
{
  id: 'qz-sql-070',
  topic: 'sql', level: 'mid',
  q: 'Khi nào EXISTS thường nhanh hơn IN?',
  options: ['Subquery trả nhiều dòng, EXISTS dừng sớm khi tìm thấy','Subquery 1 dòng','Cần lấy cột từ subquery','EXISTS luôn chậm hơn'],
  answer: 0,
  explain: `**Đáp án đúng: EXISTS dừng sớm (short-circuit).**
### Vì sao đúng
- EXISTS là semi-join, dừng ngay khi gặp match đầu tiên.
### Vì sao các phương án còn lại sai
- 1 dòng: IN tối ưu tốt.
- Lấy cột: dùng JOIN.
- EXISTS luôn chậm: sai.
> Senior tip: EXISTS an toàn hơn IN khi có NULL.`
},
{
  id: 'qz-sql-071',
  topic: 'sql', level: 'lead',
  multi: true,
  q: 'Composite index (a,b,c). Chọn 2 truy vấn dùng index hiệu quả (prefix). (Chọn 2)',
  options: ['WHERE a=1 AND b=2','WHERE b=2 AND c=3','WHERE a=1 AND c=3','WHERE a=1'],
  answer: [0,3],
  explain: `**Đáp án đúng: (a,b) và (a).**
### Vì sao đúng
- Composite index tận dụng prefix từ trái.
### Vì sao các phương án còn lại sai
- (b,c): thiếu a.
- (a,c): bỏ b, không tận dụng thứ tự b.
> Senior tip: Đặt cột hay lọc ở đầu index.`
},
{
  id: 'qz-sql-072',
  topic: 'sql', level: 'mid',
  q: 'EXPLAIN hiển thị Seq Scan on users. Ý nghĩa?',
  options: ['Quét toàn bảng','Dùng index','Gộp nhiều index','Chỉ đọc index'],
  answer: 0,
  explain: `**Đáp án đúng: quét toàn bảng.**
### Vì sao đúng
- Seq Scan đọc mọi trang heap, O(n).
### Vì sao các phương án còn lại sai
- Index Scan: dùng index rồi fetch heap.
- Bitmap Scan: gộp index.
- Index Only Scan: chỉ đọc index.
> Senior tip: Seq Scan trên bảng lớn + điều kiện chọn lọc -> thiếu index.`
},
{
  id: 'qz-sql-073',
  topic: 'sql', level: 'mid',
  q: 'Index Only Scan xuất hiện khi nào?',
  options: ['Tất cả cột SELECT có trong index và visibility map cho phép','Index có cột WHERE nhưng SELECT có cột khác','Bảng rất nhỏ','Không có WHERE'],
  answer: 0,
  explain: `**Đáp án đúng: covering index + visibility map.**
### Vì sao đúng
- Đọc index không fetch heap, cần mọi cột trong index và trang all-visible.
### Vì sao các phương án còn lại sai
- SELECT có cột ngoài index -> fetch heap.
- Bảng nhỏ -> Seq Scan.
- Không WHERE không phải điều kiện bắt buộc.
> Senior tip: Dùng INCLUDE để covering; VACUUM thường xuyên.`
},
{
  id: 'qz-sql-074',
  topic: 'sql', level: 'senior',
  q: 'NOT IN trả rỗng dù có hàng không khớp. Nguyên nhân?',
  options: ['Subquery chứa NULL làm kết quả UNKNOWN','Thiếu index','JOIN duplicate','ORDER BY thiếu'],
  answer: 0,
  explain: `**Đáp án đúng: NULL trong subquery.**
### Vì sao đúng
- x NOT IN (...,NULL) = UNKNOWN, WHERE chỉ giữ TRUE.
### Vì sao các phương án còn lại sai
- Thiếu index: hiệu năng.
- Duplicate: không làm rỗng toàn bộ.
- ORDER BY: không ảnh hưởng tập kết quả.
> Senior tip: Dùng NOT EXISTS thay NOT IN khi có thể NULL.`
},
{
  id: 'qz-sql-075',
  topic: 'sql', level: 'mid',
  q: 'UPSERT trong PostgreSQL dùng cú pháp nào?',
  options: ['INSERT ... ON CONFLICT (key) DO UPDATE SET ...','MERGE INTO','INSERT OR REPLACE','UPSERT INTO'],
  answer: 0,
  explain: `**Đáp án đúng: ON CONFLICT DO UPDATE.**
### Vì sao đúng
- PostgreSQL hỗ trợ ON CONFLICT DO UPDATE với EXCLUDED.
### Vì sao các phương án còn lại sai
- MERGE: PostgreSQL 15+ mới có, cú pháp khác.
- INSERT OR REPLACE: SQLite/MySQL.
- UPSERT INTO: không tồn tại.
> Senior tip: Dùng EXCLUDED để lấy giá trị insert.`
},
{
  id: 'qz-sql-076',
  topic: 'sql', level: 'senior',
  multi: true,
  q: 'Chọn 2 cách giảm Seq Scan trên bảng lớn. (Chọn 2)',
  options: ['Tạo index phù hợp','Chạy ANALYZE','Tăng shared_buffers lên 90% RAM','Dùng SELECT *'],
  answer: [0,1],
  explain: `**Đáp án đúng: index + ANALYZE.**
### Vì sao đúng
- Index phù hợp cho phép Index/Bitmap Scan.
- ANALYZE cập nhật thống kê.
### Vì sao các phương án còn lại sai
- shared_buffers 90%: quá cao, thường 25%.
- SELECT *: planner tránh index-only.
> Senior tip: Dùng EXPLAIN (ANALYZE, BUFFERS).`
}
,
{
  id: 'qz-spring-933',
  topic: 'spring', level: 'senior',
  q: `Trong Spring Boot, method {{@Transactional}} tự gọi chính nó (self-invocation) qua {{this.doWork()}} thì transaction có mở không?`,
  options: [
    'Có, Spring vẫn mở transaction vì method có annotation',
    'Không, vì gọi qua this bỏ qua proxy AOP',
    'Có, nhưng chỉ rollback unchecked exception',
    'Phụ thuộc vào propagation'
  ],
  answer: 1,
  explain: `**Đáp án đúng: không mở transaction, vì self-invocation bypass proxy.**

### Vì sao đúng
Spring AOP dựa trên proxy: bean trả về cho caller là proxy bọc bean gốc. Chỉ khi gọi qua proxy, advice (@Transactional) mới chạy. Gọi {{this.method()}} là gọi trực tiếp trên object gốc, proxy không tham gia, nên @Transactional bị bỏ qua hoàn toàn, kể cả rollback.

### Vì sao các phương án còn lại sai
- **Có vì annotation**: annotation chỉ là metadata, tác dụng qua proxy.
- **Rollback unchecked**: không có transaction để rollback.
- **Phụ thuộc propagation**: propagation chỉ có ý nghĩa khi transaction context tồn tại.

> Senior tip: để self-call có transaction, tách logic sang bean khác hoặc inject chính bean qua proxy ({{AopContext.currentProxy()}}) — nhưng cách đầu tiên sạch hơn.`
},
{
  id: 'qz-spring-934',
  topic: 'spring', level: 'lead',
  multi: true,
  q: 'Khai báo {{@Transactional}} trên method {{private}} có hiệu lực không? (Chọn 2)',
  options: [
    'Có hiệu lực nếu dùng CGLIB proxy',
    'Không hiệu lực với JDK dynamic proxy',
    'Không hiệu lực với CGLIB proxy',
    'Hiệu lực nếu method là static'
  ],
  answer: [1, 2],
  explain: `**Đáp án đúng: không hiệu lực với CGLIB; hiệu lực nếu public.**

### Vì sao đúng
Spring AOP chỉ intercept method có thể override được. Với CGLIB (subclass), private method không thể override → advice không chạy. Method public + non-final mới được intercept. JDK dynamic proxy chỉ proxy interface method (public).

### Vì sao các phương án còn lại sai
- **Có hiệu lực CGLIB**: sai, private không override được.
- **Không hiệu lực JDK**: đúng nhưng không phải đáp án vì câu hỏi hỏi hiệu lực; JDK proxy chỉ intercept interface public.

> Senior tip: luôn đặt @Transactional trên public method; IDE/plugin cảnh báo nếu đặt trên private.`
},
{
  id: 'qz-spring-935',
  topic: 'spring', level: 'mid',
  q: 'Propagation {{REQUIRES_NEW}} khác {{REQUIRED}} ở điểm nào?',
  options: [
    'REQUIRES_NEW luôn reuse transaction hiện có',
    'REQUIRES_NEW suspend TX hiện có và mở TX mới độc lập',
    'REQUIRES_NEW chỉ dùng savepoint',
    'REQUIRED mở TX mới nếu chưa có'
  ],
  answer: 1,
  explain: `**Đáp án đúng: REQUIRES_NEW suspend transaction hiện có và mở transaction mới độc lập.**

### Vì sao đúng
REQUIRED tham gia transaction hiện có nếu có. REQUIRES_NEW luôn tạo transaction vật lý mới, suspend cái cũ; commit/rollback độc lập. Dùng cho audit log để không bị rollback cùng nghiệp vụ chính.

### Vì sao các phương án còn lại sai
- **reuse**: đó là REQUIRED.
- **savepoint**: đó là NESTED.
- **REQUIRED mở mới nếu chưa có**: đúng nhưng không phân biệt.

> Senior tip: REQUIRES_NEW giữ 2 connection cùng lúc; pool nhỏ có thể deadlock.`
},
{
  id: 'qz-spring-936',
  topic: 'spring', level: 'mid',
  q: 'Bean scope {{prototype}} trong Spring: mỗi lần gọi getBean() trả về instance mới, nhưng lifecycle callback @PreDestroy có được gọi không?',
  options: [
    'Có, Spring gọi @PreDestroy khi container đóng',
    'Không, Spring không quản lý destruction của prototype bean',
    'Có, nếu khai báo destroy-method',
    'Chỉ khi dùng @Scope(proxyMode=...)'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Spring không quản lý destruction của prototype bean.**

### Vì sao đúng
Prototype bean: container tạo instance mới mỗi lần request, nhưng không theo dõi nó sau khi trả về, nên không gọi @PreDestroy/destroy-method. Trách nhiệm cleanup thuộc về caller.

### Vì sao các phương án còn lại sai
- **Gọi khi container đóng**: chỉ singleton.
- **destroy-method**: không được gọi cho prototype.
- **proxyMode**: proxy không thay đổi lifecycle.

> Senior tip: tài nguyên cần đóng (connection, file) trong prototype bean nên dùng try-with-resources hoặc callback.`
},
{
  id: 'qz-spring-937',
  topic: 'spring', level: 'mid',
  q: 'Method {{@Async}} trả về {{CompletableFuture}}. Nếu method ném exception, future sẽ ở trạng thái nào?',
  options: [
    'Completed normally với null',
    'Completed exceptionally với exception',
    'Chạy lại tự động',
    'Transaction rollback'
  ],
  answer: 1,
  explain: `**Đáp án đúng: future completed exceptionally.**

### Vì sao đúng
@Async chạy trên task executor khác thread. Exception trong method được capture và set vào CompletableFuture (completeExceptionally). Caller phải handle qua exceptionally/whenComplete.

### Vì sao các phương án còn lại sai
- **null**: sai, exception được propagate.
- **retry**: @Async không tự retry.
- **transaction rollback**: @Async không có transaction context mặc định.

> Senior tip: luôn attach exceptionally để log; nếu không, exception bị nuốt và khó debug.`
},
{
  id: 'qz-spring-938',
  topic: 'spring', level: 'mid',
  q: 'Auto-configuration class với {{@ConditionalOnMissingBean(SomeBean.class)}} sẽ behave thế nào nếu context đã có SomeBean?',
  options: [
    'Tạo thêm một bean nữa',
    'Bỏ qua auto-config bean đó',
    'Ném ConflictingBeanDefinitionException',
    'Override bean cũ'
  ],
  answer: 1,
  explain: `**Đáp án đúng: bỏ qua auto-config bean.**

### Vì sao đúng
@ConditionalOnMissingBean kiểm tra context: nếu đã có bean type SomeBean thì condition false → auto-config method không chạy. Đây là cơ chế "customize don't replace".

### Vì sao các phương án còn lại sai
- **Tạo thêm**: không, condition false.
- **Ném exception**: không.
- **Override**: auto-config không override user bean.

> Senior tip: dùng @ConditionalOnMissingBean để cung cấp default; user override bằng @Bean.`
},
{
  id: 'qz-spring-939',
  topic: 'spring', level: 'mid',
  q: 'Profile {{prod}} active. {{application-prod.yml}} và {{application.yml}} cùng định nghĩa {{server.port}}. Giá trị nào dùng?',
  options: [
    'application.yml',
    'application-prod.yml',
    'Biến môi trường SERVER_PORT nếu có',
    'Random port'
  ],
  answer: 2,
  explain: `**Đáp án đúng: biến môi trường SERVER_PORT nếu có (ưu tiên cao hơn file config).**

### Vì sao đúng
Thứ tự ưu tiên: command line > env > system props > profile-specific file > default file. Nếu env SERVER_PORT tồn tại, nó thắng cả application-prod.yml.

### Vì sao các phương án còn lại sai
- **application.yml**: ưu tiên thấp nhất.
- **application-prod.yml**: thắng application.yml nhưng thua env.
- **Random**: không mặc định.

> Senior tip: debug qua /actuator/env.`
},
{
  id: 'qz-spring-940',
  topic: 'spring', level: 'lead',
  multi: true,
  q: 'Bảo vệ Actuator endpoints trong production: những practice nào đúng? (Chọn 2)',
  options: [
    'Expose tất cả endpoints qua web',
    'Chỉ expose health, info; bảo vệ còn lại bằng security',
    'Dùng management.server.port riêng',
    'Tắt security cho actuator để dễ debug'
  ],
  answer: [1, 2],
  explain: `**Đáp án đúng: chỉ expose health/info; dùng port riêng cho management.**

### Vì sao đúng
Production nên hạn chế exposure (management.endpoints.web.exposure.include=health,info) và tách management server port để firewall. Security filter chain bảo vệ sensitive endpoints.

### Vì sao các phương án còn lại sai
- **Expose tất cả**: rò rỉ thông tin.
- **Tắt security**: nguy hiểm.

> Senior tip: dùng separate management port + network policy.`
},
{
  id: 'qz-spring-941',
  topic: 'spring', level: 'mid',
  q: 'Trong Spring, bean scope {{request}} chỉ tồn tại trong một HTTP request. Nếu inject request-scoped bean vào singleton bean trực tiếp, điều gì xảy ra?',
  options: [
    'Spring tự tạo proxy để resolve theo request hiện tại',
    'Lỗi tại startup vì scope mismatch',
    'Singleton nhận instance đầu tiên và reuse',
    'Bean trở thành prototype'
  ],
  answer: 1,
  explain: `**Đáp án đúng: lỗi scope mismatch tại startup (hoặc cần proxy).**

### Vì sao đúng
Singleton được tạo khi context khởi động, không có request context → không thể resolve request-scoped dependency trực tiếp. Spring báo lỗi hoặc yêu cầu @Scope(proxyMode=TARGET_CLASS) để inject proxy.

### Vì sao các phương án còn lại sai
- **Tự tạo proxy**: chỉ nếu khai báo proxyMode.
- **Reuse instance đầu**: không, không có request.
- **Prototype**: không tự chuyển scope.

> Senior tip: dùng proxyMode hoặc inject ObjectProvider/Provider.`
},
{
  id: 'qz-spring-942',
  topic: 'spring', level: 'mid',
  q: 'Method {{@Transactional(readOnly=true)}}: tác dụng chính là gì?',
  options: [
    'Chặn mọi write operation ở DB',
    'Gợi ý Hibernate không dirty-check và tối ưu flush',
    'Tự động rollback sau method',
    'Bắt buộc read replica'
  ],
  answer: 1,
  explain: `**Đáp án đúng: gợi ý tối ưu, không chặn write.**

### Vì sao đúng
readOnly=true là hint cho transaction manager/Hibernate: không cần dirty checking/flush tự động, có thể route đến read replica nếu cấu hình. Nó không chặn write ở DB level.

### Vì sao các phương án còn lại sai
- **Chặn write**: không, DB vẫn cho phép.
- **Auto rollback**: không.
- **Bắt buộc replica**: cần cấu hình routing datasource.

> Senior tip: dùng readOnly cho query để giảm overhead; vẫn phải đảm bảo code không write.`
},

{
  id: 'qz-spring-943',
  topic: 'spring', level: 'lead',
  q: 'Trong Spring, method {{process()}} gọi {{this.save()}} (cùng class) và {{save()}} có @Transactional. Giao dịch có được mở không?',
  options: [
    'Có, vì annotation nằm trên method',
    'Không, vì gọi qua this bypass proxy',
    'Có nếu method là public',
    'Có nếu dùng @Transactional trên class'
  ],
  answer: 1,
  explain: `**Đáp án đúng: không, vì gọi qua this bypass proxy.**

### Vì sao đúng
Spring AOP dựa vào proxy bao quanh bean. Khi code bên trong cùng object gọi this.save(), không đi qua proxy nên advice @Transactional không chạy. Đây là lỗi self-invocation kinh điển.

### Vì sao các phương án còn lại sai
- **Có vì annotation**: annotation chỉ có tác dụng khi invocation qua proxy.
- **Public**: visibility không giải quyết self-invocation.
- **Class-level**: vẫn cần đi qua proxy.

> Senior tip: tách logic vào bean khác hoặc gọi qua ApplicationContext/AopContext.`
},
{
  id: 'qz-spring-944',
  topic: 'spring', level: 'lead',
  multi: true,
  q: 'Method @Transactional private có hoạt động transaction không? (Chọn 2)',
  options: [
    'Không, proxy không intercept private method (CGLIB/JDK)',
    'Có nếu dùng AspectJ weaving',
    'Có nếu method public',
    'Không bao giờ vì Spring cấm @Transactional'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: không qua proxy; có nếu AspectJ weaving.**

### Vì sao đúng
Proxy-based AOP mặc định không intercept private method. AspectJ (compile/load-time weaving) có thể weave cả private.

### Vì sao các phương án còn lại sai
- **Có nếu public**: public vẫn qua proxy được, nhưng câu hỏi về private.
- **Không bao giờ**: sai vì AspectJ hỗ trợ.

> Senior tip: giữ @Transactional trên public method của bean.`
},
{
  id: 'qz-spring-945',
  topic: 'spring', level: 'mid',
  q: 'REQUIRES_NEW được dùng khi nào?',
   options: [
     'Luôn thay thế REQUIRED vì hiệu năng tốt hơn và transaction mới luôn nhanh hơn',
     'Khi cần transaction độc lập commit/rollback riêng (ví dụ audit log lưu dù business rollback)',
     'Để tăng performance và giảm tài nguyên sử dụng bằng cách tách transaction',
     'Để đọc dữ liệu only mà không cần mở transaction mới'
   ],
  answer: 1,
  explain: `**Đáp án đúng: transaction độc lập.**

### Vì sao đúng
REQUIRES_NEW suspend transaction hiện tại và tạo transaction mới; commit/rollback độc lập. Hữu ích cho audit log phải lưu dù business transaction rollback.

### Vì sao các phương án còn lại sai
- **Luôn luôn thay thế REQUIRED vì hiệu năng tốt hơn**: sai, REQUIRES_NEW khác ngữ nghĩa với REQUIRED (suspend vs join), không phải thay thế duy nhất.
- **Để tăng performance và giảm tài nguyên sử dụng**: sai, tạo transaction mới có overhead lớn hơn, không phải để tăng performance.
- **Để đọc dữ liệu only mà không cần transaction**: sai, đọc chỉ nên dùng readOnly, không phải REQUIRES_NEW.

> Senior tip: audit/notification nên REQUIRES_NEW để không bị rollback theo business.`
},
{
  id: 'qz-spring-946',
  topic: 'spring', level: 'mid',
  q: 'Checked exception mặc định có rollback transaction không?',
   options: [
     'Có, mọi checked exception đều rollback mặc định',
     'Không, chỉ rollback unchecked (RuntimeException/Error) trừ khi khai báo rollbackFor',
     'Tùy theo database và driver đang dùng',
     'Chỉ rollback nếu annotation @Rollback được đặt'
   ],
  answer: 1,
  explain: `**Đáp án đúng: không, chỉ unchecked.**

### Vì sao đúng
Spring mặc định rollback cho RuntimeException và Error. Checked exception không rollback trừ khi khai báo rollbackFor.

### Vì sao các phương án còn lại sai
- **Có**: nhầm với EJB.
- **Tùy DB**: DB không quyết định.
- **@Rollback**: annotation test, không phải runtime default.

> Senior tip: khai báo rollbackFor = Exception.class nếu muốn rollback cả checked.`
},
{
  id: 'qz-spring-947',
  topic: 'spring', level: 'mid',
  q: 'Bean scope prototype: mỗi lần inject/getBean trả về instance mới?',
  options: [
    'Có',
    'Không, singleton mặc định',
    'Chỉ khi @Lazy',
    'Chỉ trong web scope'
  ],
  answer: 0,
  explain: `**Đáp án đúng: có.**

### Vì sao đúng
Scope prototype tạo instance mới mỗi lần request bean từ container.

### Vì sao các phương án còn lại sai
- **Singleton mặc định**: đúng là default nhưng prototype thì mới mỗi lần.
- **@Lazy**: không đổi scope.
- **Web scope**: request/session là scope web khác.

> Senior tip: prototype bean inject vào singleton sẽ bị "frozen" singleton instance; dùng ObjectProvider/lookup.`
},
{
  id: 'qz-spring-948',
  topic: 'spring', level: 'mid',
  q: '@Async method trả về void: exception được xử lý thế nào?',
   options: [
     'Tự propagate cho caller như method đồng bộ',
     'Mất nếu không có AsyncUncaughtExceptionHandler đăng ký',
     'Luôn log error tự động qua logger mặc định',
     'Rollback transaction đang chạy của caller'
   ],
  answer: 1,
  explain: `**Đáp án đúng: mất nếu không handler.**

### Vì sao đúng
@Async void không trả future; exception không propagate. Cần đăng ký AsyncUncaughtExceptionHandler để xử lý.

### Vì sao các phương án còn lại sai
- **Propagate**: chỉ Future/CompletableFuture trả về mới propagate.
- **Luôn log**: không tự động.
- **Rollback tx**: không liên quan.

> Senior tip: prefer trả CompletableFuture để xử lý lỗi rõ ràng.`
},
{
  id: 'qz-spring-949',
  topic: 'spring', level: 'mid',
  q: '@ConditionalOnMissingBean dùng để làm gì trong auto-configuration?',
   options: [
     'Bắt buộc bean phải tồn tại trước khi tạo',
     'Chỉ tạo bean nếu user chưa định nghĩa bean cùng type',
     'Tạo bean theo profile đang active',
     'Tạo bean khi property cấu hình là true'
   ],
  answer: 1,
  explain: `**Đáp án đúng: chỉ tạo nếu user chưa định nghĩa.**

### Vì sao đúng
@ConditionalOnMissingBean cho phép auto-config cung cấp default bean, nhưng bị override khi user khai báo bean cùng type.

### Vì sao các phương án còn lại sai
- **Bắt buộc tồn tại**: là ConditionalOnBean.
- **Profile**: ConditionalOnProfile.
- **Property**: ConditionalOnProperty.

> Senior tip: đây là cơ chế "convention over configuration" của Spring Boot.`
},
{
  id: 'qz-spring-950',
  topic: 'spring', level: 'mid',
  q: 'Spring profile active qua property nào?',
   options: [
     'spring.profiles.active',
     'spring.profile.name (không phải property chuẩn)',
     'spring.env.active (không tồn tại)',
     'app.profile (custom, không chuẩn Spring)'
   ],
  answer: 0,
  explain: `**Đáp án đúng: spring.profiles.active.**

### Vì sao đúng
Property chuẩn Spring Boot: spring.profiles.active=dev,prod.

### Vì sao các phương án còn lại sai
- **spring.profile.name**: không chuẩn.
- **spring.env.active**: không có.
- **app.profile**: custom.

> Senior tip: dùng spring.config.activate.on-profile trong file yaml hiện đại.`
},
{
  id: 'qz-spring-951',
  topic: 'spring', level: 'mid',
  q: 'Bảo vệ Actuator endpoints nên làm thế nào?',
   options: [
     'Mở hết endpoint cho tiện debug và giám sát',
     'Chỉ expose endpoint cần thiết và bảo vệ bằng Spring Security',
     'Dùng port mặc định 8080 cho management',
     'Tắt management hoàn toàn để an toàn tuyệt đối'
   ],
  answer: 1,
  explain: `**Đáp án đúng: expose cần thiết + security.**

### Vì sao đúng
Actuator có endpoint nhạy cảm (env, beans, threaddump). Chỉ expose cần thiết và bảo vệ bằng Spring Security, thường port riêng.

### Vì sao các phương án còn lại sai
- **Mở hết**: rò rỉ thông tin.
- **Port mặc định**: nên tách port management.
- **Tắt hoàn toàn**: mất observability.

> Senior tip: management.server.port + security filter chain riêng.`
},
{
  id: 'qz-spring-952',
  topic: 'spring', level: 'lead',
  multi: true,
  q: 'Cách tránh transaction proxy không áp dụng cho method gọi nội bộ? (Chọn 2)',
  options: [
    'Tách method sang bean khác',
    'Dùng AopContext.currentProxy()',
    'Đổi tên method',
    'Thêm @Transactional trên class'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: tách bean hoặc dùng AopContext.**

### Vì sao đúng
Self-invocation bypass proxy. Tách sang bean khác hoặc lấy proxy qua AopContext.currentProxy() (khi exposeProxy=true) giải quyết.

### Vì sao các phương án còn lại sai
- **Đổi tên**: không ảnh hưởng.
- **Class-level annotation**: vẫn bypass khi self-call.

> Senior tip: enable exposeProxy khi cần self-call có transaction.`
},
{
  id: 'qz-testing-041',
  topic: 'testing', level: 'mid',
  q: 'Test dùng {{@WebMvcTest(OrderController.class)}}. Phát biểu nào đúng về những gì Spring nạp và cách test?',
  options: [
    'Nạp toàn bộ context ứng dụng giống hệt @SpringBootTest, kể cả service và repository',
    'Chỉ nạp lớp web (controller, filter, advice, converter liên quan), không nạp service/repository; các dependency khác phải khai báo mock bằng @MockBean hoặc @MockitoBean, rồi gọi qua MockMvc',
    'Tự động kết nối tới DB thật để controller đọc/ghi dữ liệu',
    '@WebMvcTest chỉ test được repository, không test được controller'
  ],
  answer: 1,
  explain: `**Đáp án đúng: @WebMvcTest chỉ nạp "lát cắt" web, các dependency khác phải mock, test qua MockMvc.**
### Vì sao đúng
{{@WebMvcTest}} là một **test slice** (lát cắt kiểm thử): nó chỉ bật những auto-configuration liên quan tới tầng web ({{DispatcherServlet}}, {{MockMvc}}, {{HttpMessageConverter}}, {{@ControllerAdvice}}, filter, Spring Security nếu có) và chỉ nạp **controller** bạn chỉ định. Service, repository, client HTTP... **không** được nạp, nên nếu controller phụ thuộc chúng, bạn phải khai báo bản mock bằng {{@MockBean}} (Spring Boot < 3.4) hoặc {{@MockitoBean}} (3.4+). Sau đó dùng {{MockMvc}} để gửi request giả lập và kiểm tra status, JSON trả về.
### Vì sao các phương án còn lại sai
- **Nạp toàn bộ context**: đó là {{@SpringBootTest}}; @WebMvcTest cố tình nạp ít để test nhanh (vài chục ms thay vì vài giây).
- **Kết nối DB thật**: slice web không cấu hình DataSource; muốn DB thật phải dùng @SpringBootTest + Testcontainers.
- **Chỉ test repository**: ngược lại, slice này test controller; repository là slice {{@DataJpaTest}}.
> Senior tip: @WebMvcTest rất hợp để test validation ({{@Valid}}), serialize/deserialize JSON, và mapping lỗi sang HTTP status. Đừng lạm dụng @SpringBootTest cho việc chỉ cần kiểm tra một controller — vừa chậm vừa dễ flaky.`
},
{
  id: 'qz-testing-042',
  topic: 'testing', level: 'lead',
  q: 'Trong Spring Boot 3.4+, {{@MockBean}} đã bị đánh dấu deprecated. Annotation nào được khuyến nghị thay thế để ghi đè một bean bằng mock trong test?',
  options: [
    '{{@MockitoSettings}}',
    '{{@MockBean}} vẫn là cách duy nhất, không có phương án thay thế',
    '{{@MockitoBean}} thuộc package {{org.springframework.test.context.bean.override.mockito}}',
    '{{@SpyBean}}'
  ],
  answer: 2,
  explain: `**Đáp án đúng: @MockitoBean (Spring Framework 6.2, dùng từ Spring Boot 3.4).**
### Vì sao đúng
Từ Spring Framework 6.2 (đi kèm Spring Boot 3.4.0), cơ chế ghi đè bean trong test được làm lại: {{@MockitoBean}} và {{@MockitoSpyBean}} thay cho {{@MockBean}}/{{@SpyBean}} cũ. Chúng nằm trong package {{org.springframework.test.context.bean.override.mockito}}. Lý do đổi: cơ chế cũ tự **reset** mock giữa các test theo cách khó đoán (ai cũng reset sau mỗi method), gây nhầm lẫn; cơ chế mới rõ ràng hơn về vòng đời và reset. @MockitoBean khai báo trên field test, Spring thay bean cùng type trong context bằng mock do Mockito tạo.
### Vì sao các phương án còn lại sai
- **@MockitoSettings**: chỉ cấu hình độ strict của Mockito (ví dụ {{Strictness.LENIENT}}), không ghi đè bean Spring.
- **Vẫn là duy nhất**: sai, 3.4 đã có thay thế và @MockBean bị deprecated (vẫn chạy nhưng nên bỏ).
- **@SpyBean**: cũng deprecated, và spy (gọi method thật) khác mock (thay hoàn toàn); tên mới là @MockitoSpyBean.
> Senior tip: khi nâng cấp lên Spring Boot 3.4+, đổi dần @MockBean sang @MockitoBean để tránh cảnh báo deprecation và hành vi reset khác. Với test thuần Mockito (không Spring) thì dùng @Mock/@InjectMocks, không cần annotation Spring.`
},
{
  id: 'qz-testing-043',
  topic: 'testing', level: 'lead',
  q: `Khi stub: {{when(repo.save(eq(order), 100)).thenReturn(saved);}} — một tham số dùng matcher {{eq()}}, một tham số là giá trị thô {{100}}. Mockito xử lý thế nào?
~~~java
when(repo.save(eq(order), 100)).thenReturn(saved);
~~~`,
  options: [
    'Ném InvalidUseOfMatchersException: đã dùng matcher cho một tham số thì mọi tham số phải là matcher',
    'Hoạt động bình thường, 100 được hiểu là eq(100)',
    'Trả về null mà không báo lỗi gì',
    'Chỉ eq(order) được dùng, 100 bị bỏ qua'
  ],
  answer: 0,
  explain: `**Đáp án đúng: ném InvalidUseOfMatchersException vì trộn matcher và giá trị thô.**
### Vì sao đúng
Mockito quy định: nếu **bất kỳ** tham số nào trong một lời gọi dùng matcher ({{eq}}, {{any}}, {{anyInt}}...), thì **tất cả** tham số phải là matcher. Lý do: matcher được ghi vào một stack nội bộ khi compile-time; giá trị thô không đẩy gì vào stack, khiến Mockito không ghép được tham số với matcher và báo lỗi "misplaced argument" / InvalidUseOfMatchersException. Cách sửa: {{when(repo.save(eq(order), eq(100))).thenReturn(saved);}} hoặc dùng {{anyInt()}} cho tham số thứ hai.
### Vì sao các phương án còn lại sai
- **Hiểu là eq(100)**: Mockito không tự bọc giá trị thô thành matcher; nó yêu cầu bạn viết rõ.
- **Trả về null im lặng**: Mockito fail nhanh (fail-fast) để bạn phát hiện lỗi test ngay, không im lặng.
- **Bỏ qua 100**: không có chuyện bỏ tham số; lỗi ném ra trước khi stub có hiệu lực.
> Senior tip: quy tắc "tất cả hoặc không" áp dụng cho cả {{when}} lẫn {{verify}}. Khi verify {{verify(repo).save(eq(order), anyInt());}} cũng phải toàn matcher. Lỗi này rất hay gặp khi thêm tham số mới vào method.`
},
{
  id: 'qz-testing-044',
  topic: 'testing', level: 'senior',
  q: 'Phân biệt {{verifyNoInteractions(mock)}} và {{verifyNoMoreInteractions(mock)}} trong Mockito?',
  options: [
    'Hai method là alias, hoàn toàn cùng ý nghĩa',
    'verifyNoMoreInteractions kiểm tra mock chưa từng được gọi lần nào',
    'verifyNoInteractions kiểm tra không còn tương tác nào khác ngoài những gì đã verify',
    'verifyNoInteractions: mock không được gọi bất kỳ lần nào; verifyNoMoreInteractions: sau các verify đã thực hiện, không còn tương tác nào khác'
  ],
  answer: 3,
  explain: `**Đáp án đúng: verifyNoInteractions = mock chưa từng bị gọi; verifyNoMoreInteractions = sau các verify, không còn tương tác dư.**
### Vì sao đúng
- {{verifyNoInteractions(mock)}}: khẳng định mock này **không có bất kỳ tương tác nào** (0 lần gọi mọi method). Dùng để chắc chắn một dependency không bị đụng tới (ví dụ: khi validation fail sớm, service không được gọi tới repository).
- {{verifyNoMoreInteractions(mock)}}: kiểm tra **sau khi** bạn đã verify các tương tác mong muốn, mock **không còn** tương tác nào khác. Nó "chốt" rằng không có lời gọi thừa.
### Vì sao các phương án còn lại sai
- **Alias**: sai, hai mục đích khác nhau (không có gì vs không có gì thừa).
- **verifyNoMoreInteractions = chưa từng gọi**: nhầm vai trò; đó là verifyNoInteractions.
- **verifyNoInteractions = không còn tương tác khác**: cũng nhầm vai trò.
> Senior tip: verifyNoMoreInteractions dễ làm test giòn (brittle) vì mọi thay đổi nhỏ thêm một lời gọi hợp lệ cũng làm fail. Ưu tiên verifyNoInteractions cho "không được gọi", và dùng verifyNoMoreInteractions có chọn lọc.`
},
{
  id: 'qz-testing-045',
  topic: 'testing', level: 'senior',
  q: '{{@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT)}} khác {{WebEnvironment.MOCK}} ở điểm nào?',
  options: [
    'RANDOM_PORT không nạp context, chỉ test service thuần',
    'RANDOM_PORT khởi tạo web server thật (Tomcat) trên cổng ngẫu nhiên, test gọi HTTP thật qua TestRestTemplate/WebTestClient; MOCK chỉ tạo môi trường servlet giả, không mở cổng',
    'RANDOM_PORT luôn dùng cổng 8080 cố định',
    'Hai chế độ giống hệt nhau, chỉ khác tên'
  ],
  answer: 1,
  explain: `**Đáp án đúng: RANDOM_PORT mở server thật trên cổng ngẫu nhiên; MOCK dùng servlet giả, không có cổng.**
### Vì sao đúng
{{WebEnvironment}} quyết định môi trường web khi chạy @SpringBootTest:
- {{MOCK}} (mặc định): nạp context web nhưng dùng {{MockMvc}}/môi trường servlet giả, **không** mở port, không có HTTP thật. Nhanh, hợp test controller qua MockMvc.
- {{RANDOM_PORT}}: khởi tạo **web server thật** (Tomcat/Jetty/Undertow) lắng nghe một cổng ngẫu nhiên (tránh đụng 8080 khi chạy song song), test gửi HTTP thật bằng {{TestRestTemplate}} hoặc {{WebTestClient}} (với WebFlux). Chậm hơn nhưng test được cả tầng mạng, filter, serialization thật.
- {{DEFINED_PORT}}: dùng cổng cố định (thường 8080). {{NONE}}: không tạo web environment.
### Vì sao các phương án còn lại sai
- **Không nạp context**: sai, RANDOM_PORT nạp full context và chạy server.
- **Cổng 8080 cố định**: đó là DEFINED_PORT; RANDOM_PORT chọn cổng trống ngẫu nhiên.
- **Giống hệt nhau**: khác hẳn về có/không server thật.
> Senior tip: RANDOM_PORT hợp cho test end-to-end qua HTTP thật (kể cả redirect, cookie, security filter). MOCK nhanh hơn cho phần lớn test controller. Đừng dùng DEFINED_PORT trong CI chạy song song — dễ đụng cổng.`
},
{
  id: 'qz-testing-046',
  topic: 'testing', level: 'mid',
  q: 'Trong JUnit 5 (mặc định), vì sao method {{@BeforeAll}} thường phải khai báo {{static}}?',
  options: [
    'Vì JUnit cấm mọi method non-static có annotation',
    'Vì @BeforeAll chạy sau @AfterAll nên cần static',
    'Vì mặc định mỗi test method chạy trên một instance test class mới (PER_METHOD), @BeforeAll không có instance để gọi; phải static, hoặc dùng @TestInstance(Lifecycle.PER_CLASS) để chia sẻ một instance',
    'Vì @BeforeAll bắt buộc truy cập static field'
  ],
  answer: 2,
  explain: `**Đáp án đúng: mặc định vòng đời PER_METHOD nên @BeforeAll không có instance; cần static hoặc @TestInstance(PER_CLASS).**
### Vì sao đúng
JUnit 5 mặc định tạo **một instance mới của class test cho mỗi test method** (lifecycle {{PER_METHOD}}). {{@BeforeAll}} chạy **một lần trước tất cả** test, nên tại thời điểm đó chưa có instance nào gắn với test method — do đó method phải {{static}} để gọi được mà không cần instance. Nếu muốn @BeforeAll/@AfterAll non-static (tiện dùng field instance, khởi tạo context...), đặt {{@TestInstance(TestInstance.Lifecycle.PER_CLASS)}} lên class: khi đó JUnit tạo **một instance dùng chung** cho cả class, @BeforeAll có instance để gọi.
### Vì sao các phương án còn lại sai
- **Cấm non-static có annotation**: sai, @BeforeEach/@Test được non-static bình thường.
- **@BeforeAll chạy sau @AfterAll**: ngược lại, @BeforeAll chạy trước.
- **Bắt buộc truy cập static field**: không phải lý do; static chỉ là hệ quả của PER_METHOD.
> Senior tip: @BeforeAll static hay gặp khi khởi tạo container Testcontainers dùng chung. Khi cần chia sẻ state giữa các test, cân nhắc @TestInstance(PER_CLASS) nhưng nhớ state sẽ dính giữa các method — dễ lây nhiễm, phải tự reset.`
},
{
  id: 'qz-testing-047',
  topic: 'testing', level: 'lead',
  multi: true,
  q: 'Nhiều test class cùng cần một PostgreSQL qua Testcontainers. Phát biểu nào đúng về cách dùng container hiệu quả? (Chọn 2)',
  options: [
    'Dùng singleton container: tạo static, tự start() một lần trong static block, KHÔNG gắn @Container và không tự stop; các test class dùng chung',
    'Đặt @Container trên field non-static ở mỗi class để container tự start/stop theo từng class',
    'Container singleton không được stop thủ công; cơ chế dọn dẹp Ryuk của Testcontainers tự xóa khi JVM thoát',
    'Không thể chia sẻ container giữa các class, mỗi class bắt buộc tạo container riêng'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: singleton container (static, start một lần, không @Container, không stop) + Ryuk tự dọn.**
### Vì sao đúng
Đây là **Singleton Container pattern** của Testcontainers: container được tạo và {{start()}} đúng **một lần** cho cả JVM (thường trong static initializer của một class base/abstract), **không** gắn {{@Container}} (vì @Container sẽ dừng container khi class test kết thúc). Container **không** được {{stop()}} thủ công — cơ chế dọn dẹp {{Ryuk}} (một container phụ do Testcontainers dựng) sẽ tự xóa mọi container khi JVM thoát. Nhờ vậy mọi test class dùng lại cùng một DB, tiết kiệm 1–3 giây khởi động mỗi lần. Các test tự tạo schema/dữ liệu riêng (hoặc rollback transaction) để không đụng nhau.
### Vì sao các phương án còn lại sai
- **@Container non-static mỗi class**: mỗi class start/stop container riêng, chậm và tốn tài nguyên; đây là điều singleton pattern muốn tránh.
- **Không thể chia sẻ**: sai, singleton pattern là khuyến nghị chính thức khi nhiều class cùng cần.
> Senior tip: kết hợp singleton container với {{@ServiceConnection}} (Spring Boot 3.1+) để tự nạp connection string, khỏi lặp @DynamicPropertySource. Vẫn phải cô lập dữ liệu giữa test (truncate/transaction) vì container dùng chung.`
},
{
  id: 'qz-testing-048',
  topic: 'testing', level: 'mid',
  q: 'Test method có {{@Transactional}} (mặc định JUnit/Spring rollback khi xong). Trong test gọi {{service.method()}} mà method đó khai báo {{@Transactional(propagation = REQUIRES_NEW)}}. Dữ liệu do REQUIRES_NEW ghi có bị rollback sau test không?',
  options: [
    'Có, vì @Transactional của test bao trùm mọi transaction con',
    'Có, REQUIRES_NEW luôn bị rollback theo test',
    'Không liên quan, REQUIRES_NEW không dùng transaction',
    'Không, REQUIRES_NEW suspend transaction của test và mở transaction mới độc lập, commit thật; rollback của test chỉ áp dụng cho transaction của chính test'
  ],
  answer: 3,
  explain: `**Đáp án đúng: REQUIRES_NEW commit thật, không bị rollback theo test → dữ liệu còn lại gây ô nhiễm.**
### Vì sao đúng
Khi test method có {{@Transactional}}, Spring mở một transaction bao quanh test và **rollback** khi test kết thúc (giúp test không để lại dữ liệu). Nhưng {{REQUIRES_NEW}} **suspend** transaction đó và mở một transaction **mới, độc lập**; transaction mới này commit ngay khi method service kết thúc. Rollback của test chỉ tác động tới transaction của test, không chạm tới transaction mới đã commit. Hậu quả: dữ liệu REQUIRES_NEW **vẫn nằm trong DB sau test**, làm state rò rỉ sang test khác (test pollution) và có thể khiến test chạy đơn lẻ pass nhưng chạy cả suite fail.
### Vì sao các phương án còn lại sai
- **Test bao trùm mọi transaction con**: REQUIRES_NEW cố tình tách ra, không nằm trong transaction test.
- **REQUIRES_NEW luôn rollback theo test**: ngược lại, nó commit độc lập.
- **Không dùng transaction**: sai, REQUIRES_NEW mở transaction mới.
> Senior tip: đây là bẫy kinh điển khi test audit log dùng REQUIRES_NEW. Cách xử lý: dọn dữ liệu thủ công trong @AfterEach, dùng @DirtiesContext, hoặc thiết kế lại để test không phụ thuộc. Đừng tin rollback của test là "thần chú" luôn sạch.`
},
{
  id: 'qz-testing-049',
  topic: 'testing', level: 'lead',
  q: 'Dùng {{@InjectMocks OrderService service;}} với {{@Mock OrderRepo repo;}} (OrderService inject qua constructor). Khi nào @InjectMocks có thể KHÔNG inject mock như bạn mong đợi?',
  options: [
    '@InjectMocks luôn inject đúng mọi constructor, không bao giờ sai',
    'Khi class có nhiều constructor hoặc constructor cần dependency không có mock tương ứng, Mockito chọn constructor "lớn nhất" và truyền null cho tham số thiếu, service nhận null mà không báo lỗi (chỉ log cảnh báo)',
    '@InjectMocks không hỗ trợ constructor injection',
    '@InjectMocks bắt buộc dùng field injection'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Mockito chọn constructor lớn nhất và truyền null cho dependency thiếu, không báo lỗi rõ ràng.**
### Vì sao đúng
{{@InjectMocks}} thử inject theo thứ tự: **constructor** trước (chọn constructor có nhiều tham số nhất mà Mockito "thỏa mãn" được), rồi setter, rồi field. Nếu constructor cần 3 dependency nhưng bạn chỉ khai báo 2 @Mock, Mockito vẫn chọn constructor đó và truyền {{null}} cho tham số còn thiếu, **không** ném lỗi (chỉ log cảnh báo mức thấp). Test vẫn chạy, nhưng service nhận null và có thể ném NullPointerException ở nơi khác — rất khó lần. Đây là lý do nhiều team bỏ @InjectMocks, chuyển sang **constructor injection thủ công** trong @BeforeEach để ép compiler bắt lỗi thiếu dependency.
### Vì sao các phương án còn lại sai
- **Luôn đúng**: sai, cơ chế "constructor lớn nhất + null" khiến thiếu mock bị im lặng.
- **Không hỗ trợ constructor**: sai, constructor injection là cách đầu tiên Mockito thử.
- **Bắt buộc field injection**: sai, field chỉ là phương án cuối.
> Senior tip: với service nhiều dependency, tự {{new OrderService(repo, paymentClient, ...)}} trong setup rõ ràng hơn @InjectMocks: bạn thấy ngay thiếu mock nào, và không phụ thuộc thứ tự inject của Mockito.`
},
{
  id: 'qz-testing-050',
  topic: 'testing', level: 'senior',
  multi: true,
  q: 'Về viết test hiệu quả trong dự án Spring Boot thực tế, phát biểu nào đúng? (Chọn 2)',
  options: [
    'Không nên mock những class do chính mình viết (DTO, value object, entity đơn giản); chỉ mock ở ranh giới hệ thống (DB, HTTP, message broker)',
    'Cứ mock mọi dependency, kể cả entity và DTO, để test chạy nhanh nhất có thể',
    'Test nên kiểm tra hành vi và kết quả (behavior/observable output), tránh over-specification kiểu verify từng lời gọi mock chi tiết',
    'Coverage càng cao càng tốt, nên viết test cho cả getter/setter và code do framework sinh ra'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: chỉ mock ranh giới hệ thống; test hành vi thay vì verify chi tiết từng lời gọi.**
### Vì sao đúng
- **Chỉ mock ranh giới**: mock là công cụ để cách ly phần **chậm, không xác định, ngoài tầm kiểm soát** (DB, API bên thứ ba, broker). Class do mình viết (DTO, value object, logic thuần) nên dùng thật — mock chúng chỉ tạo ra "test cái mock" chứ không kiểm chứng logic thật.
- **Test hành vi**: khẳng định output/biến đổi trạng thái quan sát được (giá trị trả về, dữ liệu lưu, exception) tốt hơn là verify chính xác thứ tự/số lần gọi mock. Over-specification (verify quá chi tiết) làm test giòn: mỗi lần refactor nội bộ là đỏ, dù hành vi không đổi.
### Vì sao các phương án còn lại sai
- **Mock mọi thứ**: dẫn tới test chạy nhanh nhưng vô nghĩa, không bắt được lỗi tích hợp, và phải bảo trì nhiều mock.
- **Coverage tối đa cho getter/setter/code generated**: coverage không phải mục tiêu tự thân; 100% trên DTO/config là "coverage theatre", tốn công mà không tăng độ tin cậy.
> Senior tip: nguyên tắc thực dụng: mock ở biên, dùng object thật ở lõi; assert kết quả, không assert chi tiết triển khai. Coverage 70–85% trên logic nghiệp vụ là hợp lý, đừng ép 100%.`
},
{
  id: 'qz-security-068',
  topic: 'security', level: 'mid',
  q: `Resource server cấu hình chỉ verify chữ ký RS256 và dùng validator mặc định (kiểm tra {{exp}}, {{nbf}}), **không** khai báo {{issuer}} hay {{audience}}. Một token do đúng issuer tin cậy ký, còn hạn, nhưng claim {{aud}} lại là của một dịch vụ khác. Khi token này gửi tới resource server, điều gì xảy ra?`,
  options: [
    'Server từ chối, vì mặc định Spring Security đã kiểm tra {{aud}} khớp với resource server',
    'Server từ chối mọi token có claim {{aud}}, vì {{aud}} là claim bắt buộc',
    'Server chấp nhận token (chữ ký đúng, {{exp}}/{{nbf}} hợp lệ) vì không cấu hình validator {{aud}}/{{iss}}; đây là lỗ hổng "token confusion" — nên thêm validator audience/issuer',
    'Server tự sửa {{aud}} về giá trị mặc định rồi mới verify chữ ký'
  ],
  answer: 2,
  explain: `**Đáp án đúng: server chấp nhận token vì chỉ kiểm tra chữ ký và {{exp}}/{{nbf}}; muốn ràng buộc {{aud}}/{{iss}} phải cấu hình validator riêng.**

### Cái gì và vì sao cần
{{aud}} (audience) là claim cho biết token này **dành cho ai** — ví dụ dịch vụ {{order-service}}. {{iss}} (issuer) cho biết **ai phát hành** token — ví dụ {{https://auth.congty.com}}. Nếu resource server không kiểm tra {{aud}}, nó sẽ nhận bất kỳ token nào **đúng chữ ký của issuer tin cậy**, kể cả token vốn dành cho dịch vụ khác. Đây gọi là **token confusion / cross-service replay**: một token hợp lệ ở dịch vụ A bị dùng lại ở dịch vụ B.

### Hoạt động thế nào
Khi tạo {{JwtDecoder}} chỉ với public key (hoặc {{NimbusJwtDecoder.withRsaPublicKey}}), Spring Security dùng bộ validator mặc định {{JwtValidators.createDefault()}}: chỉ kiểm tra {{exp}} (hết hạn) và {{nbf}} (chưa tới thời điểm hiệu lực). Nó **không** kiểm tra {{aud}} hay {{iss}} trừ khi bạn chủ động cấu hình:
~~~java
JwtDecoder decoder = NimbusJwtDecoder.withIssuerLocation("https://auth.congty.com").build();
// withIssuerLocation tự thêm validator kiểm tra iss
// hoặc thêm audience:
// decoder.setJwtValidator(JwtValidators.createDefaultWithIssuer("https://auth.congty.com"));
~~~
Nếu chỉ verify chữ ký, attacker lấy token của dịch vụ A (cùng issuer) gửi sang dịch vụ B → B chấp nhận → leo thang/qua mặt phân vùng quyền giữa các service.

### Vì sao các phương án còn lại sai
- **Mặc định kiểm tra aud**: sai, mặc định **không**; đây chính là bẫy cấu hình phổ biến nhất.
- **Từ chối mọi token có aud**: sai, token hợp lệ có aud đúng vẫn phải được nhận; vấn đề là không so khớp.
- **Tự sửa aud**: không có cơ chế này; server không "sửa" token của client.

### Ví dụ số liệu
Hệ thống 5 microservice cùng một issuer. Nếu không kiểm tra aud, một access token cấp cho service đọc-thấp có thể gọi được cả service quản trị (nếu chữ ký chung) — bề mặt tấn công tăng gấp 5 lần chỉ vì thiếu một dòng cấu hình.

> Senior tip: luôn đặt {{aud}} (và {{iss}}) tường minh cho từng resource server; kiểm tra bằng test: token có aud sai phải nhận 401. Trong Spring, dùng {{JwtIssuerValidator}} hoặc cấu hình {{spring.security.oauth2.resourceserver.jwt.issuer-uri}} để bật kiểm tra issuer tự động.`
},
{
  id: 'qz-security-069',
  topic: 'security', level: 'senior',
  multi: true,
  q: `Resource server dùng {{NimbusJwtDecoder.withJwkSetUri(...)}} để verify JWT RS256 (issuer công bố khóa qua endpoint JWKS). Phát biểu nào đúng về {{kid}} và việc xoay vòng khóa (key rotation)? (Chọn 2)`,
  options: [
    'Header {{kid}} (key id) của token cho biết khóa nào trong JWKS đã ký token; decoder dò {{kid}} để chọn đúng khóa verify',
    'Server phải khởi động lại mỗi khi issuer xoay khóa, vì JWKS chỉ nạp đúng một lần lúc khởi động',
    'Decoder tải JWKS từ issuer và cache lại; khi gặp {{kid}} lạ (chưa có trong cache) sẽ tải lại JWKS để lấy khóa mới',
    '{{kid}} chính là khóa bí mật dùng để verify chữ ký'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: {{kid}} định danh khóa trong JWKS; decoder cache JWKS và tải lại khi gặp {{kid}} lạ.**

### Cái gì và vì sao cần
**JWKS (JSON Web Key Set)** là một endpoint công khai (ví dụ {{https://auth.congty.com/.well-known/jwks.json}}) liệt kê các **khóa công khai** của issuer, mỗi khóa có một {{kid}} (key id) — một chuỗi định danh ngắn, ví dụ {{kid: "2026-01"}}. Khi ký token, issuer đặt {{kid}} vào header để bên verify biết **dùng khóa nào** trong nhiều khóa. Đây là cách **xoay vòng khóa** an toàn: thêm khóa mới (kid mới) song song với khóa cũ, token mới dùng kid mới, token cũ vẫn verify được bằng kid cũ cho tới khi hết hạn.

### Hoạt động thế nào
1. Client gửi token, header có {{kid}}.
2. {{NimbusJwtDecoder}} tra cache; nếu đã có khóa khớp {{kid}} thì verify ngay.
3. Nếu {{kid}} chưa có trong cache, decoder tải lại JWKS từ issuer, tìm khóa khớp {{kid}}, cache lại rồi verify.
4. Khi issuer **thêm** khóa mới, resource server tự lấy khóa mới ở lần gặp {{kid}} mới — **không cần restart**.
5. Khi issuer **gỡ** khóa cũ, token ký bằng khóa cũ sẽ verify thất bại sau khi cache được làm mới (hoặc khi token hết hạn).

### Vì sao các phương án còn lại sai
- **Phải restart**: sai, cơ chế JWKS + cache + tải lại chính là để tránh restart khi xoay khóa.
- **{{kid}} là khóa bí mật**: sai, {{kid}} chỉ là **nhãn định danh** khóa công khai, không phải bí mật; khóa riêng (private key) nằm ở issuer, không bao giờ gửi cho resource server.

### Ví dụ số liệu
Issuer xoay khóa mỗi 90 ngày, giữ khóa cũ thêm 30 ngày để token cũ (TTL 15 phút) kịp hết hạn. Resource server chỉ cần tải JWKS lại một lần khi gặp kid mới, chi phí gần như bằng 0.

> Senior tip: đặt timeout và cache hợp lý cho JWKS (mặc định Nimbus cache vài phút); nếu issuer đổi khóa mà resource server không cập nhật, sẽ thấy 401 hàng loạt ngay sau khi deploy issuer — hãy tune cache và thêm metric lỗi verify để phát hiện sớm.`
},
{
  id: 'qz-security-070',
  topic: 'security', level: 'senior',
  q: `App dùng {{PasswordEncoderFactories.createDelegatingPasswordEncoder()}}. Trong DB có ba loại hash với prefix nằm trong ngoặc nhọn: {bcrypt} (dạng $2a$10$...), {argon2} (dạng $argon2id$...), {sha256} (dạng ...). Prefix cho biết thuật toán. Khi user đăng nhập và khi tạo mật khẩu mới, encoder hoạt động thế nào?`,
  options: [
    'Luôn dùng bcrypt cho mọi hash, các prefix khác bị bỏ qua',
    'Đọc prefix trong ngoặc nhọn để chọn encoder tương ứng (bcrypt, argon2, sha256...); mật khẩu mới dùng encoder mặc định (bcrypt)',
    'Cần khai báo một {{PasswordEncoder}} riêng cho mỗi cột, không đọc prefix',
    'Prefix chỉ để hiển thị, không ảnh hưởng việc verify'
  ],
  answer: 1,
  explain: `**Đáp án đúng: đọc prefix để chọn encoder; mật khẩu mới băm bằng encoder mặc định (bcrypt).**

### Cái gì và vì sao cần
{{DelegatingPasswordEncoder}} là "bộ chuyển đổi": nó không tự băm mà **ủy quyền** cho encoder khác dựa trên **prefix** ở đầu chuỗi hash. Prefix có dạng {id} — ví dụ {bcrypt}, {argon2}, {pbkdf2}, {sha256}. Nhờ vậy một hệ thống có thể **chứa nhiều thuật toán cùng lúc** và **di trú dần** mà không cần reset mật khẩu của toàn bộ user.

### Hoạt động thế nào
- **Verify (đăng nhập)**: đọc {{id}} trong ngoặc nhọn, tìm encoder đăng ký tương ứng, ủy quyền verify. Nếu không có encoder cho {{id}} đó → ném {{IllegalArgumentException}} (một tín hiệu cấu hình thiếu, không phải mật khẩu sai).
- **Tạo mới (encode)**: dùng encoder **mặc định** (mặc định là {{bcrypt}}), và **tự thêm prefix** {bcrypt} vào hash mới.
- Khi muốn đổi thuật toán mặc định (ví dụ sang argon2), chỉ cần một dòng cấu hình; hash cũ vẫn verify bình thường vì còn prefix cũ.

~~~java
PasswordEncoder pe = PasswordEncoderFactories.createDelegatingPasswordEncoder();
pe.matches(raw, "{argon2}$argon2id$v=19$m=65536,t=3,p=4$..."); // chọn theo prefix argon2
pe.encode("mat-khau"); // -> {bcrypt}$2a$10$... (mặc định bcrypt)
~~~

### Vì sao các phương án còn lại sai
- **Luôn bcrypt**: sai, mục đích của delegating là hỗ trợ nhiều thuật toán; bỏ qua prefix sẽ verify sai mọi hash argon2/sha256.
- **Mỗi cột một encoder**: không cần; prefix trong chuỗi hash đã đủ để chọn.
- **Prefix chỉ hiển thị**: sai, prefix là **dữ liệu điều khiển** quyết định thuật toán verify.

### Ví dụ số liệu
Hệ thống 200.000 user đang bcrypt; team đổi mặc định sang argon2. Ngay lập tức user **mới** có hash prefix {argon2}, user cũ vẫn prefix {bcrypt}; không ai phải reset mật khẩu, và tỷ lệ chuyển đổi tăng dần theo số lần đăng nhập.

> Senior tip: đừng dùng {noop} (encoder không băm) ngoài môi trường dev/test; trên production luôn để delegating với bcrypt/argon2 làm mặc định, và giám sát log lỗi "There is no PasswordEncoder mapped for the id" — đó là dấu hiệu dữ liệu hash bị hỏng prefix.`
},
{
  id: 'qz-security-071',
  topic: 'security', level: 'senior',
  q: `Hai user có **cùng** mật khẩu {{Abc@12345}}. Vì sao hai hash BCrypt lưu trong DB lại khác nhau, và salt (muối) nằm ở đâu?`,
  options: [
    'Salt lưu ở một cột riêng tên {{salt}} trong bảng user',
    'BCrypt không dùng salt, nên hai hash giống hệt nhau',
    'Salt được sinh ra từ {{user_id}}, nên hai user khác id cho hash khác nhau',
    'Mỗi lần băm, BCrypt sinh một salt ngẫu nhiên và **nhúng luôn** vào chuỗi hash {{$2a$10$<salt><hash>}}; không cần cột salt riêng'
  ],
  answer: 3,
  explain: `**Đáp án đúng: BCrypt tự sinh salt ngẫu nhiên và nhúng vào chuỗi hash; không cần cột salt riêng.**

### Cái gì và vì sao cần
**Salt** là một chuỗi ngẫu nhiên gắn vào mật khẩu trước khi băm, để hai mật khẩu **giống nhau** vẫn cho **hash khác nhau**. Mục đích: chặn **Rainbow Table** (bảng hash tính sẵn) và chặn việc attacker nhận ra "hai user dùng cùng mật khẩu". **BCrypt** khác nhiều thuật toán ở chỗ nó **tự quản lý salt**: salt được sinh ngẫu nhiên mỗi lần băm và **nằm ngay trong chuỗi kết quả**.

### Hoạt động thế nào
Chuỗi hash BCrypt có dạng:
~~~text
$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy
 \\__/ \\__\\___________________________/
  |    |    |
  |    |    +-- hash (31 ký tự)
  |    +------- salt (22 ký tự, mã hóa base64 của 16 byte ngẫu nhiên)
  +------------ version + cost factor (strength 10)
~~~
Khi verify, BCrypt **đọc lại salt từ chính chuỗi hash**, ghép với mật khẩu người dùng nhập, băm lại và so sánh. Vì mỗi lần băm sinh salt mới, hai user cùng mật khẩu {{Abc@12345}} cho hai chuỗi hash hoàn toàn khác nhau — đúng như mong đợi.

### Vì sao các phương án còn lại sai
- **Cột salt riêng**: không cần với BCrypt; salt đã nhúng trong hash. (Một số hệ thống tự thêm **pepper** lưu ngoài DB, nhưng đó là bí mật bổ sung, khác salt.)
- **Không dùng salt**: sai, nếu không salt thì hai mật khẩu giống nhau cho hash giống nhau — dính Rainbow Table.
- **Salt từ user_id**: không; salt phải **ngẫu nhiên** (không suy ra được), nếu suy ra từ id thì attacker tính lại được.

### Ví dụ số liệu
Cùng {{Abc@12345}}: user A lưu {{$2a$10$N9qo8uLO...}}, user B lưu {{$2a$10$3xY7...}}. Khi A đăng nhập, server lấy salt {{N9qo8uLO...}} trong hash của A để verify; không liên quan gì tới B.

> Senior tip: vì salt nằm trong hash, bạn **không** cần thêm cột DB cho salt; chỉ cần cột {{password_hash}} đủ rộng (ví dụ VARCHAR(100)). Khi đổi cost factor, chỉ cần băm lại lúc user đăng nhập (upgradeEncoding) — xem câu về nâng strength.`
},
{
  id: 'qz-security-072',
  topic: 'security', level: 'senior',
  multi: true,
  q: `SPA (React) gọi API Spring Security 6, xác thực bằng cookie và dùng {{CookieCsrfTokenRepository.withHttpOnlyFalse()}} để chống CSRF. Phát biểu nào đúng? (Chọn 2)`,
  options: [
    'Cookie {{XSRF-TOKEN}} phải để {{HttpOnly=false}} để JavaScript đọc được, rồi SPA gửi lại giá trị đó ở header {{X-XSRF-TOKEN}}',
    'Trong Spring Security 6, {{CsrfToken}} được nạp theo kiểu deferred (lười); nếu trang không "chạm" tới token thì cookie có thể chưa được set, gây 403 ở request POST đầu tiên',
    'Bật {{HttpOnly=true}} giúp SPA đọc token dễ hơn',
    'Đã xác thực bằng cookie thì không cần CSRF token nữa'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: cookie để HttpOnly=false cho JS đọc và gửi lại ở header; token deferred nên cookie có thể chưa set gây 403 lần đầu.**

### Cái gì và vì sao cần
Với SPA, server không render sẵn form có token như app server-side. Thay vào đó, {{CookieCsrfTokenRepository.withHttpOnlyFalse()}} đặt token vào cookie {{XSRF-TOKEN}} **không HttpOnly** để JavaScript đọc được, rồi SPA gửi lại token đó trong header (mặc định {{X-XSRF-TOKEN}}) khi gọi API. Đây là mô hình **double submit**: cookie mang token, header lặp lại token, server so khớp.

### Hoạt động thế nào
1. SPA tải trang, gọi một endpoint để server set cookie {{XSRF-TOKEN}} (HttpOnly=false).
2. JS đọc {{document.cookie}}, lấy giá trị token.
3. Khi POST/PUT/DELETE, SPA gắn header {{X-XSRF-TOKEN: <token>}}.
4. Server so token trong header với token trong session/cookie → khớp thì cho qua.

**Bẫy deferred token (Spring Security 6)**: {{CsrfToken}} giờ được nạp **lười** — cookie chỉ được ghi khi có ai đó thực sự **đọc** token (ví dụ gọi {{csrfToken.getToken()}}). Nếu SPA không kích hoạt việc đọc token, cookie {{XSRF-TOKEN}} không được set, request POST đầu tiên thiếu token → **403**. Cách xử lý: dùng {{CsrfTokenRequestAttributeHandler}} và đảm bảo token được "chạm" (một filter nhỏ gọi {{token.getToken()}}), hoặc render token vào một thẻ meta.

### Vì sao các phương án còn lại sai
- **HttpOnly=true giúp SPA đọc dễ hơn**: ngược lại, HttpOnly **chặn** JS đọc cookie; SPA không lấy được token.
- **Cookie thì không cần CSRF token**: sai, cookie tự động gửi kèm request nên vẫn cần CSRF token chống giả mạo cross-site.

### Ví dụ số liệu
SPA gọi {{GET /api/csrf}} để nhận cookie, sau đó mọi POST kèm {{X-XSRF-TOKEN}}. Nếu bỏ bước "chạm" token, 100% request POST đầu tiên trả 403 — triệu chứng kinh điển khi lên Spring Security 6.

> Senior tip: với SPA thuần, cân nhắc mô hình token trong header {{Authorization: Bearer}} (không cookie) để **tắt CSRF**; nếu buộc dùng cookie thì giữ {{CookieCsrfTokenRepository}} + {{CsrfTokenRequestAttributeHandler}} và nhớ xử lý deferred token.`
},
{
  id: 'qz-security-073',
  topic: 'security', level: 'mid',
  q: `App dùng OIDC (Keycloak/Auth0). Dev lấy {{id_token}} (một JWT) rồi gửi nó làm {{Authorization: Bearer}} khi gọi REST API backend. Vấn đề cốt lõi là gì?`,
  options: [
    '{{id_token}} cấp cho **ứng dụng client** để biết danh tính user ({{aud}} = client), không phải credential để gọi API; API cần {{access_token}} ({{aud}} = API, có {{scope}}). Dùng {{id_token}} là sai mục đích, API có thể từ chối hoặc nhận token thiếu scope',
    '{{id_token}} và {{access_token}} giống hệt nhau, dùng cái nào cũng được',
    '{{id_token}} hết hạn nhanh hơn nên chỉ cần refresh là đủ',
    'API luôn yêu cầu {{id_token}}, không nhận {{access_token}}'
  ],
  answer: 0,
  explain: `**Đáp án đúng: {{id_token}} để client biết "user là ai"; gọi API phải dùng {{access_token}}.**

### Cái gì và vì sao cần
Trong luồng OIDC (OpenID Connect) trên nền OAuth2, authorization server trả về **hai** token khác mục đích:
- **{{id_token}}**: một JWT chứa **danh tính** user (sub, name, email...). Nó dành cho **ứng dụng client** để biết người vừa đăng nhập là ai. {{aud}} của nó là **client id** của ứng dụng.
- **{{access_token}}**: **credential** (giấy thông hành) để gọi API. {{aud}} là **API/resource server**, và nó mang {{scope}} (quyền) mà API kiểm tra.

### Hoạt động thế nào
Client đăng nhập → nhận id_token (để hiển thị "Xin chào Lan") + access_token (để gọi API). Khi gọi {{GET /api/orders}}, client gửi access_token. API verify chữ ký, kiểm tra {{aud}} = chính nó, kiểm tra {{scope}}. Nếu client gửi id_token: {{aud}} là client (không phải API) → API từ chối (hoặc nếu API lỏng lẻo không kiểm aud thì token **thiếu scope** cần thiết → từ chối vì không đủ quyền). Ngoài ra id_token thường có {{nonce}} và không được thiết kế để ủy quyền.

### Vì sao các phương án còn lại sai
- **Giống hệt nhau**: sai, khác aud, khác mục đích, khác claim.
- **id_token hết hạn nhanh hơn**: không phải vấn đề; vấn đề là sai loại token.
- **API luôn yêu cầu id_token**: ngược lại, API chuẩn yêu cầu access_token.

### Ví dụ số liệu
id_token {{aud: "react-app"}}, access_token {{aud: "order-api", scope: "orders:read"}}. Gọi order-api bằng id_token → 401 (aud sai) hoặc 403 (thiếu scope). Đúng phải dùng access_token.

> Senior tip: nguyên tắc vàng: **id_token không bao giờ rời khỏi client** để đi gọi API; chỉ access_token mới đi qua mạng tới resource server. Refactor: kiểm tra {{aud}} phía API để ép đúng loại token.`
},
{
  id: 'qz-security-074',
  topic: 'security', level: 'mid',
  q: `Khi đăng ký, {{username}} được lưu **an toàn** bằng PreparedStatement (bind {{?}}). Về sau, tính năng xuất báo cáo lại nối thẳng: {{'SELECT ... WHERE owner = "' + username + '"'}}. Lỗi này là gì?`,
  options: [
    'Không phải SQL injection, vì lúc nhập đã escape an toàn',
    'Chỉ là lỗi hiển thị, không ảnh hưởng bảo mật',
    'Second-order SQL injection: dữ liệu do user kiểm soát được lưu an toàn nhưng **dùng lại không an toàn** ở câu SQL sau; phải coi dữ liệu đã lưu là không tin cậy và luôn bind',
    'PreparedStatement ở bước lưu đã triệt tiêu mọi rủi ro vĩnh viễn'
  ],
  answer: 2,
  explain: `**Đáp án đúng: second-order SQL injection — dữ liệu lưu an toàn nhưng bị nối chuỗi ở câu SQL sau.**

### Cái gì và vì sao cần
**Second-order SQL injection** (SQL injection bậc hai) xảy ra khi input độc hại được **lưu trữ an toàn** (qua bind) ở bước này, nhưng sau đó **được lấy ra và nối thẳng vào câu SQL khác** ở bước sau. Việc bind ở bước lưu chỉ bảo vệ **câu INSERT lúc đó**; nó không "làm sạch" dữ liệu. Khi dữ liệu quay lại dưới dạng chuỗi và bị nối vào SQL động, nó trở thành vũ khí.

### Hoạt động thế nào
1. Attacker đăng ký {{username}} = {{x" ; DROP TABLE orders; --}} (hoặc payload blind). Câu INSERT dùng bind nên **lưu thành công**, username nằm trong DB như một chuỗi bình thường.
2. Khi admin chạy báo cáo, code nối: {{SELECT ... WHERE owner = 'x" ; DROP TABLE orders; --'}}. Câu SQL giờ có cú pháp bị chèn → injection xảy ra **ở ngữ cảnh khác**, nơi attacker không trực tiếp nhập.
3. Đây là lý do "escape lúc nhập" là hiểu lầm: không có khái niệm "chuỗi đã an toàn vĩnh viễn".

### Vì sao các phương án còn lại sai
- **Không phải injection vì đã escape lúc nhập**: sai, an toàn chỉ đúng cho câu INSERT; câu SELECT nối chuỗi vẫn dính.
- **Chỉ lỗi hiển thị**: sai, hậu quả là đọc/xóa/sửa dữ liệu.
- **PreparedStatement triệt tiêu vĩnh viễn**: sai, bind chỉ bảo vệ câu lệnh tại thời điểm bind.

### Cách sửa đúng
Mọi câu SQL, kể cả ở bước sau, đều phải bind:
~~~java
// Đúng: bind ở cả câu SELECT
String sql = "SELECT ... WHERE owner = ?";
try (var ps = conn.prepareStatement(sql)) {
    ps.setString(1, username);
    // ...
}
~~~
Và với ORDER BY/tên bảng (không bind được) thì whitelist.

### Ví dụ số liệu
Một hệ thống 50.000 user; nếu báo cáo nối username thô, một attacker chỉ cần một tài khoản có username độc hại để kích hoạt SQLi khi admin mở báo cáo — thiệt hại lan ra toàn bộ dữ liệu.

> Senior tip: nguyên tắc bất di bất dịch: **dữ liệu từ DB cũng là dữ liệu không tin cậy**. Không bao giờ nối chuỗi từ biến (dù biến đến từ DB, config hay hằng số nội bộ) vào SQL; luôn bind hoặc whitelist.`
},
{
  id: 'qz-security-075',
  topic: 'security', level: 'mid',
  q: `App chuyển sang {{Argon2id}} với {{memory=64MB, iterations=3, parallelism=4}}. Khi kẻ tấn công spam hàng nghìn lần đăng nhập mỗi giây, rủi ro nổi bật nhất là gì và cách giảm thiểu?`,
  options: [
    'Không có rủi ro, Argon2 càng tốn tài nguyên càng an toàn',
    'Mỗi lần verify tốn 64MB RAM + CPU; spam login gây cạn bộ nhớ/CPU (tấn công DoS). Giảm bằng rate limit, giới hạn độ dài input, đặt tham số vừa phải, tách riêng dịch vụ xác thực',
    'Argon2id khiến DB bị SQL injection',
    'Cần tắt Argon2id và chuyển về lưu mật khẩu dạng plaintext cho nhanh'
  ],
  answer: 1,
  explain: `**Đáp án đúng: mỗi lần verify ngốn 64MB RAM + CPU; spam login gây DoS; giảm bằng rate limit và tham số hợp lý.**

### Cái gì và vì sao cần
{{Argon2id}} là thuật toán băm mật khẩu **memory-hard**: mỗi lần băm/verify cần một lượng RAM lớn (ở đây 64MB) trong suốt quá trình tính. Chính đặc tính "tốn RAM có chủ đích" làm nó **chống GPU/ASIC** — nhưng cũng tạo ra một mặt trái: **mỗi request đăng nhập là một khoản chi tài nguyên lớn**. Nếu không giới hạn, attacker spam login sẽ bắt server cấp phát hàng nghìn × 64MB → cạn RAM/CPU.

### Hoạt động thế nào
- Mỗi lần verify: cấp phát ~64MB, chạy 3 vòng, dùng 4 luồng → tốn cả RAM lẫn CPU.
- 1.000 login/giây × 64MB = 64GB RAM tức thời → OOM hoặc GC sập.
- Đây là **DoS do băm đắt**: không cần đúng mật khẩu, chỉ cần gửi thật nhiều yêu cầu.

### Cách giảm thiểu
1. **Rate limit** theo IP/tài khoản (ví dụ 5 lần/phút) — chặn spam.
2. **Giới hạn độ dài mật khẩu** đầu vào (ví dụ tối đa 64–128 ký tự) để attacker không ép băm chuỗi khổng lồ.
3. **Tham số vừa phải** theo phần cứng (đo bằng benchmark), không đặt quá cao.
4. **Tách dịch vụ xác thực** (auth service) với auto-scaling và circuit breaker, để login không kéo sập service chính.
5. Cân nhắc **CAPTCHA** sau vài lần sai.

### Vì sao các phương án còn lại sai
- **Càng tốn càng an toàn, không rủi ro**: đúng về chống brute-force nhưng bỏ qua rủi ro DoS tài nguyên.
- **Gây SQL injection**: không liên quan, đây là vấn đề tài nguyên.
- **Về plaintext**: phản tác dụng hoàn toàn, mất luôn bảo mật.

### Ví dụ số liệu
Argon2id 64MB, 1.000 login/giây → cần 64GB RAM chỉ cho băm. Thêm rate limit 5 lần/phút/IP → attacker từ 1 IP chỉ tạo được 5 hash/phút, tải giảm hàng nghìn lần.

> Senior tip: đo chi phí verify trên production hardware rồi đặt tham số sao cho một lần login khoảng 50–150ms; kết hợp rate limit ở tầng gateway/WAF. Đừng để tham số "an toàn" biến endpoint login thành điểm chết tài nguyên.`
},
{
  id: 'qz-security-076',
  topic: 'security', level: 'senior',
  multi: true,
  q: `Cấu hình HTTP security header trong Spring Security (mặc định đã bật nhiều header). Phát biểu nào đúng? (Chọn 2)`,
  options: [
    '{{Strict-Transport-Security}} (HSTS) buộc trình duyệt chỉ dùng HTTPS trong tương lai, chống tấn công hạ cấp (downgrade/SSL stripping)',
    'HSTS tự mã hóa nội dung traffic giữa client và server',
    '{{Content-Security-Policy}} (CSP) chặn được SQL injection ở tầng cơ sở dữ liệu',
    '{{X-Content-Type-Options: nosniff}} chặn trình duyệt đoán sai MIME type, giảm rủi ro XSS qua file upload'
  ],
  answer: [0, 3],
  explain: `**Đáp án đúng: HSTS ép HTTPS chống downgrade; nosniff chặn đoán MIME type.**

### Cái gì và vì sao cần
Trình duyệt và server trao đổi nhiều **header bảo mật** để giảm rủi ro phía client. Spring Security mặc định bật một loạt (HSTS, X-Content-Type-Options, X-Frame-Options...). Hiểu đúng từng header giúp cấu hình không nhầm.

### Hoạt động thế nào
- **HSTS (Strict-Transport-Security)**: server trả header {{Strict-Transport-Security: max-age=31536000; includeSubDomains}}. Trình duyệt **ghi nhớ** rằng domain này chỉ được truy cập qua HTTPS trong {{max-age}} giây, tự chuyển mọi request HTTP sang HTTPS. Chống **SSL stripping** (attacker ép victim dùng HTTP). HSTS **không mã hóa** gì — việc mã hóa là của TLS/HTTPS; HSTS chỉ **ép dùng** HTTPS.
- **X-Content-Type-Options: nosniff**: chặn trình duyệt "đoán" (sniff) kiểu nội dung. Nếu file upload đính nhãn {{image/png}} nhưng thực ra là HTML/JS, nosniff không cho chạy như script → giảm XSS qua upload.
- **CSP (Content-Security-Policy)**: whitelist nguồn script/style/connect được phép chạy, giảm XSS — nhưng **không liên quan SQL injection** (SQLi là lỗi tầng dữ liệu).

### Vì sao các phương án còn lại sai
- **HSTS mã hóa traffic**: sai, mã hóa là của TLS; HSTS chỉ ép dùng HTTPS.
- **CSP chặn SQL injection**: sai hoàn toàn, SQLi xử lý ở tầng DB (bind/whitelist), không phải header.

### Ví dụ số liệu
Nếu thiếu HSTS, attacker ở Wi-Fi công cộng có thể hạ victim về HTTP rồi đọc/ghi phiên. Bật HSTS {{max-age=1 năm}} → trình duyệt tự chặn HTTP cho domain đó.

> Senior tip: đặt HSTS chỉ sau khi chắc chắn toàn site chạy HTTPS (kèm {{includeSubDomains}} cẩn thận vì nó áp cho cả subdomain); dùng {{report-uri}}/{{report-to}} cho CSP để thu báo cáo vi phạm trước khi siết chặt.`
},
{
  id: 'qz-security-077',
  topic: 'security', level: 'mid',
  q: `API cập nhật profile nhận JSON và **bind thẳng** vào entity {{User}} (entity có field {{role}}, {{isAdmin}}). User thường gửi thêm {"role":"admin"} trong body. Hậu quả và cách sửa cốt lõi là gì?`,
  options: [
    'Không sao, Spring tự bỏ qua field lạ',
    'Đây là lỗi CSRF, sửa bằng CSRF token',
    'Chỉ ảnh hưởng khi dùng JPA, không liên quan REST',
    'Mass assignment (over-posting): attacker tự nâng quyền qua field {{role}}; sửa bằng DTO chỉ chứa field cho phép (hoặc {{@JsonIgnore}}, {{WebDataBinder.setAllowedFields}})'
  ],
  answer: 3,
  explain: `**Đáp án đúng: mass assignment — attacker lạm dụng field {{role}} để tự nâng quyền; sửa bằng DTO/allowlist.**

### Cái gì và vì sao cần
**Mass assignment (over-posting)** là lỗi khi server **tin tưởng** dữ liệu client gửi và **gán hàng loạt** vào object (thường là entity) mà không lọc field. Nếu entity có field nhạy cảm ({{role}}, {{isAdmin}}, {{balance}}, {{ownerId}}) và request body chứa chúng, attacker chỉ cần gửi thêm field đó để **tự thay đổi** thuộc tính mình không được phép. Đây là lỗi **phân quyền ở tầng thuộc tính** (Broken Object Property Level Authorization trong OWASP API Top 10 2023).

### Hoạt động thế nào
1. {{User}} entity có {{role}} (USER/ADMIN) và {{isAdmin}}.
2. {{PUT /api/profile}} bind JSON thẳng vào {{User}}: {{user.setRole(body.role)}}.
3. User thường gửi {"name":"Lan","role":"admin"} → server gán {{role=admin}} → user trở thành admin.
4. Tương tự có thể sửa {{balance}}, {{ownerId}} (IDOR qua body), {{emailVerified}}...

### Cách sửa cốt lõi
- **DTO riêng** chỉ chứa field được phép sửa ({{name}}, {{avatarUrl}}); map sang entity, **không** bind thẳng entity.
- Hoặc {{@JsonIgnore}} trên field nhạy cảm (chặn cả đọc lẫn ghi nếu để chung).
- Hoặc {{WebDataBinder}} với {{setAllowedFields("name","avatarUrl")}} (allowlist).
- Không bao giờ nhận entity từ client.

~~~java
public record UpdateProfileDto(String name, String avatarUrl) {} // chỉ field an toàn
// controller: user.setName(dto.name()); KHÔNG đụng role
~~~

### Vì sao các phương án còn lại sai
- **Spring bỏ qua field lạ**: sai, field {{role}} **tồn tại** trong entity nên được bind; "field lạ" chỉ bị bỏ khi không có setter.
- **CSRF**: đây là user hợp lệ chủ động gửi, không phải giả mạo cross-site.
- **Chỉ khi dùng JPA**: sai, lỗi xảy ra ở tầng binding web (MVC), độc lập JPA.

### Ví dụ số liệu
Một API profile bind thẳng entity; 1 request {"role":"admin"} biến user thường thành admin — leo thang đặc quyền (vertical privilege escalation) chỉ với một field.

> Senior tip: quy ước an toàn: **luôn** dùng DTO/record cho request, không bind entity; whitelist field qua allowlist; viết test: user thường gửi {{role=admin}} → role không đổi. Kết hợp kiểm tra phân quyền ở server (xem câu về @PreAuthorize).`},
{
  id: 'qz-api-046',
  topic: 'api', level: 'lead',
  multi: true,
  q: 'API {{POST /payments}} dùng header {{Idempotency-Key}} để client an toàn retry sau khi mạng ngắt. Hai request dùng **cùng key** nhưng **body khác nhau** (số tiền khác). Phát biểu nào đúng? (Chọn 2)',
  options: [
    'Key đã được dùng với body khác → server trả 409 Conflict, không xử lý request mới',
    'Cùng key + cùng body → trả lại response đã lưu từ lần đầu, không tạo thanh toán mới',
    'Server tự áp dụng body mới vì key chỉ dùng để theo dõi, không khóa nội dung',
    'Idempotency-Key chỉ có nghĩa với GET, với POST thì bỏ qua'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: cùng key nhưng body khác → 409 Conflict; cùng key và cùng body → trả response đã lưu.**

### Vì sao đúng
**Idempotency-Key** là mã do client sinh, server dùng để nhận biết request đã xử lý. Khi lưu key, server cũng lưu nội dung request (hoặc hash) và response đã trả:
- Nhận cùng key nhưng **body khác**: key đã được "claim" cho nội dung khác. Nếu chấp nhận body mới, client chờ kết quả A nhưng server thực hiện B — phá hợp đồng idempotency. Đúng nhất là trả **409 Conflict** (kèm body giải thích), client hãy dùng key khác.
- Nhận cùng key và **cùng body**: đây là retry hợp lệ sau khi response bị mất. Server trả lại response đã lưu (cùng status code, header, body) thay vì xử lý lại, tránh tạo thanh toán trùng.

### Vì sao các phương án còn lại sai
- **Tự áp dụng body mới**: key không chỉ dùng để theo dõi, nó khóa nội dung lần đầu. Nhận body khác với cùng key mà lặng lẽ xử lý là sai.
- **Chỉ có nghĩa với GET**: ngược lại, GET đã safe và idempotent theo định nghĩa HTTP; Idempotency-Key hữu ích nhất cho POST và các method ghi dữ liệu (PATCH, PUT) vốn không idempotent tự nhiên.

> Senior tip: lưu key, hash body, status code và body response trong bảng, đặt unique constraint trên key để hai request đồng thời không cùng vượt qua (claim nguyên tử). Gắn TTL (ví dụ 24 giờ) để bảng không tăng vô hạn. Xem thêm qz-api-023.`,
},
{
  id: 'qz-api-047',
  topic: 'api', level: 'lead',
  q: 'Client gọi {{POST /orders}} kèm header {{Idempotency-Key: abc-123}}. Server đã tạo đơn và trả 201 Created kèm header Location, nhưng response bị mất do mạng ngắt. Client **retry với cùng key và cùng body**. Server nên trả gì?',
  options: [
    'Tạo đơn thứ hai với id mới, vì key chỉ dùng để ghi log',
    '409 Conflict vì key đã tồn tại',
    'Trả lại response cũ (201 Created) kèm Location của đơn đã tạo, không tạo đơn mới',
    '422 Unprocessable Content vì request trùng lặp'
  ],
  answer: 2,
  explain: `**Đáp án đúng: trả lại response đã lưu (201 Created + Location), không tạo đơn mới.**

### Vì sao đúng
Idempotency-Key tồn tại chính để **làm an toàn việc retry**. Server lưu key kèm response đã trả; nhận lại cùng key và cùng body là retry hợp lệ, server replay response cũ thay vì xử lý lại. Kết quả: chỉ có một đơn được tạo, client vẫn nhận được Location để theo dõi đơn đó. Đây là cách POST (không idempotent theo định nghĩa HTTP) được an toàn khi client hoặc gateway tự động retry.

### Vì sao các phương án còn lại sai
- **Tạo đơn thứ hai**: vi phạm idempotency, gây thanh toán hoặc đơn trùng — lỗi nghiêm trọng với dữ liệu tiền tệ.
- **409 Conflict**: chỉ dùng khi cùng key nhưng **body khác** (xem qz-api-046).
- **422 Unprocessable Content**: request hợp lệ về cú pháp và nghiệp vụ, không phải lỗi validation.

> Senior tip: lưu status code, header và body (giới hạn kích thước) của response theo key với TTL. Nếu client retry cùng key nhưng khác body → 409; cùng body → replay response cũ. Gateway và client HTTP nên được cấu hình tự động retry khi có idempotency key, giảm số lần người dùng phải thao tác lại.`,
},
{
  id: 'qz-api-048',
  topic: 'api', level: 'senior',
  q: 'Client gọi {{PUT /products/42}} với header {{If-Match: "v123"}} để cập nhật giá. Sản phẩm hiện tại đã bị đổi, ETag của server là "v124". Server nên trả mã nào?',
  options: [
    '200 OK, vẫn cập nhật vì If-Match chỉ là gợi ý',
    '412 Precondition Failed, từ chối cập nhật vì điều kiện trước không thỏa mãn',
    '409 Conflict, vì dữ liệu xung đột với trạng thái hiện tại',
    '304 Not Modified, vì sản phẩm đã thay đổi'
  ],
  answer: 1,
  explain: `**Đáp án đúng: 412 Precondition Failed.**

### Vì sao đúng
{{If-Match}} là **conditional request** dùng cho viết (PUT/PATCH/DELETE): server chỉ xử lý nếu ETag của resource khớp với giá trị trong header. Ở đây ETag client ("v123") khác ETag server ("v124") → điều kiện thất bại → trả **412 Precondition Failed**, không thay đổi gì. Đây là cách triển khai **optimistic locking trên HTTP** mà không cần field version trong body: client đọc (có ETag), sửa, gửi lại If-Match; nếu ai đó đã sửa giữa lúc, update bị từ chối và client phải đọc lại.

### Vì sao các phương án còn lại sai
- **If-Match chỉ là gợi ý**: sai, nó là điều kiện bắt buộc; thất bại thì không được xử lý request.
- **409 Conflict**: dùng cho xung đột trên **trạng thái nghiệp vụ** (tài khoản không đủ tiền, email đã tồn tại), không phải thất bại điều kiện HTTP. If-Match thất bại chuẩn là 412.
- **304 Not Modified**: dùng cho GET có {{If-None-Match}} khi bản cache còn mới, không dùng cho PUT.

> Senior tip: kết hợp If-Match với ETag mạnh (không bắt đầu bằng W/). Tránh giữ transaction DB mở trong lúc chờ client gửi lại request với If-Match — transaction dài làm cạn connection pool.`,
},
{
  id: 'qz-api-049',
  topic: 'api', level: 'mid',
  q: 'ETag của response là {{W/"abc123"}} (bắt đầu bằng W/). Phát biểu nào đúng về validator yếu này?',
  options: [
    'Dùng được cho cả If-None-Match và If-Match như validator mạnh',
    'Validator yếu không được lưu vào cache hoặc trình duyệt',
    'Validator yếu chỉ đảm bảo hai biểu diễn "ngữ nghĩa tương đương": có thể dùng với If-None-Match, nhưng **không** dùng với If-Match',
    'W/ có nghĩa response đã được nén, không liên quan đến caching'
  ],
  answer: 2,
  explain: `**Đáp án đúng: validator yếu chỉ dùng được với If-None-Match, không dùng với If-Match.**

### Vì sao đúng
ETag có hai loại:
- **Mạnh**: ví dụ {{"abc123"}}, đảm bảo biểu diễn giống hệt bit về bit, dùng được cho cả If-None-Match (GET cache) và If-Match (chống cập nhật xung đột).
- **Yếu**: bắt đầu bằng {{W/}}, chỉ đảm bảo hai biểu diễn là "ngữ nghĩa tương đương" (ví dụ khác khoảng trắng, thứ tự thuộc tính JSON) nhưng không đồng nhất bit về bit. Do đó **chỉ dùng cho If-None-Match**; với If-Match server phải bỏ qua validator yếu (RFC 9110), vì weak ETag không đủ tin cậy để bảo vệ cập nhật.

Ví dụ: hai bản JSON cùng trường nhưng khác thứ tự key có cùng weak ETag, tuy nhiên byte khác nhau → không an toàn dùng If-Match.

### Vì sao các phương án còn lại sai
- **Dùng cho cả hai**: sai, If-Match yêu cầu strong validator.
- **W/ nghĩa nén**: W/ là weak validator, không phải nén (nén là Content-Encoding).
- **Không được lưu cache**: weak ETag vẫn được cache, chỉ hạn chế trường hợp sử dụng.

> Senior tip: server hãy tạo ETag mạnh từ hash nội dung (SHA-256 cắt ngắn) nếu muốn hỗ trợ If-Match; weak ETag dùng khi nội dung có sai khác không quan trọng (ví dụ định dạng ngày hiển thị).`,
},
{
  id: 'qz-api-050',
  topic: 'api', level: 'lead',
  multi: true,
  q: 'Danh sách sự kiện sắp xếp {{createdAt}} giảm dần, dùng cursor pagination. Nhiều sự kiện có cùng giá trị {{createdAt}}. Phát biểu nào đúng? (Chọn 2)',
  options: [
    'Cursor phải mã hoá cả {{createdAt}} và {{id}} của phần tử cuối trang (tie-breaker), tránh bỏ qua hoặc trùng bản ghi khi createdAt trùng',
    'Cursor cho phép client nhảy thẳng đến trang số 57 như offset pagination',
    'Khi có sự kiện mới chèn vào đầu danh sách, cursor trang sau vẫn lấy đúng các phần tử "cũ hơn" con trỏ, không bị dời vị trí',
    'Cursor phải hết hạn sau 24 giờ theo chuẩn HTTP'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: cursor mã hoá createdAt + id làm tie-breaker; cursor định nghĩa theo giá trị, không bị dời bởi dữ liệu mới chèn vào đầu.**

### Vì sao đúng
Offset pagination định nghĩa trang theo **vị trí** (trang 3 = phần tử thứ 41–60). Nếu 5 sự kiện mới chèn vào đầu, mọi phần tử bị dời 5 vị trí → bản ghi cuối trang 2 xuất hiện lại đầu trang 3 (trùng) hoặc bị bỏ sót.
Cursor (keyset) pagination định nghĩa theo **giá trị**: "lấy các phần tử có (created_at, id) nhỏ hơn con trỏ vừa thấy". Vì nhiều dòng cùng created_at, cursor phải chứa cả id làm cột phân định thứ tự (tie-breaker), không thì DB không biết điểm dừng rõ ràng → trùng hoặc bỏ qua. Và vì con trỏ gắn vào giá trị, dữ liệu mới chèn vào đầu không làm dịch các trang sau.

### Vì sao các phương án còn lại sai
- **Nhảy thẳng trang 57**: cursor không lưu số trang, chỉ lưu vị trí liên tiếp; không nhảy được (đánh đổi chấp nhận được cho infinite scroll).
- **Hết hạn 24 giờ**: HTTP không quy định hết hạn cho cursor; tùy API thiết kế (có thể hết hạn sau khi dữ liệu cũ bị xoá).

> Senior tip: cursor nên **opaque** (base64 JSON, có thể ký HMAC) để sau này thay đổi cách sắp xếp mà không phá client. Trong SQL hãy dùng WHERE (created_at, id) < (?, ?) kèm ORDER BY created_at DESC, id DESC trên index composite.`,
},
{
  id: 'qz-api-051',
  topic: 'api', level: 'mid',
  q: 'PATCH /inventory/42 giảm tồn kho 5 cái, nhưng kho chỉ còn 2. Cùng lúc, một request khác gửi {{quantity: -10}} (số âm). Phân loại mã lỗi theo RFC 9110 là gì?',
  options: [
    'Cả hai đều 400 Bad Request vì là lỗi từ phía client',
    'Tồn kho không đủ → 422; số âm → 409 Conflict',
    'Cả hai đều 409 Conflict vì trạng thái không cho phép',
    'Tồn kho không đủ → 409 Conflict (xung đột với trạng thái hiện tại của resource); số âm → 422 Unprocessable Content (cú pháp đúng nhưng không hợp lý về nghiệp vụ)'
  ],
  answer: 3,
  explain: `**Đáp án đúng: tồn kho không đủ → 409 Conflict; số âm → 422 Unprocessable Content.**

### Vì sao đúng
RFC 9110 phân biệt:
- **409 Conflict**: request xung đột với **trạng thái hiện tại** của resource. Kho chỉ còn 2, yêu cầu giảm 5 thì vi phạm invariant "không được âm" do trạng thái hiện tại → 409. Client có thể giải quyết bằng đọc lại số tồn kho mới và gửi yêu cầu nhỏ hơn.
- **422 Unprocessable Content**: server hiểu cú pháp (JSON hợp lệ, số âm là số hợp lệ về mặt cú pháp) nhưng không xử lý được vì **ngữ nghĩa sai** (số âm không hợp lệ cho trường này), bất kể trạng thái kho.

### Vì sao các phương án còn lại sai
- **Cả hai 400**: 400 dành cho request server **không hiểu** (JSON hỏng, thiếu header, param không parse được). Cả hai request ở trên đều parse được, chỉ sai về nghiệp vụ/trạng thái.
- **409 cho số âm**: số âm không phụ thuộc trạng thái kho, ngay cả khi kho có 1 triệu cũng không hợp lệ → 422, không phải 409.
- **Cả hai 409**: số âm không phải xung đột với trạng thái resource.

> Senior tip: trả body Problem Details với extension {{errors}} liệt kê từng trường (quantity: "không được âm", inventory: "không đủ tồn kho") để frontend hiển thị đúng ô. Phân biệt rõ 409/422 vì client retry khác nhau: 409 thì đọc lại trạng thái trước khi retry, 422 thì sửa input.`,
},
{
  id: 'qz-api-052',
  topic: 'api', level: 'senior',
  q: 'API trả header {{Cache-Control: must-revalidate, max-age=60}}. Sau 60 giây, bản cache đã stale (hết hạn). Client gửi lại nhưng **mất kết nối tới server** hoàn toàn. Trình duyệt/cache nên làm gì?',
  options: [
    'Không được dùng bản stale mà không revalidate; khi không liên lạc được server phải báo lỗi (ví dụ 504 Gateway Timeout), không dùng bản cũ',
    'Trả bản cache cũ mà không cảnh báo, vì stale vẫn được dùng lại mặc định',
    'Tự động gửi yêu cầu kèm {{If-Modified-Since}} dù không có mạng',
    'Xóa cache và trả 408 Request Timeout'
  ],
  answer: 0,
  explain: `**Đáp án đúng: không dùng stale khi không revalidate được; báo lỗi (ví dụ 504 Gateway Timeout).**

### Vì sao đúng
{{must-revalidate}} nghĩa là khi bản cache stale, cache **không được tự mình dùng lại**, phải kiểm tra lại với server (revalidate). Nếu không kết nối được server, cache không được "giả vờ" mới và không được phục vụ bản cũ; gateway hoặc trình duyệt phải báo lỗi (thông thường 504 Gateway Timeout từ gateway). Điều này quan trọng với dữ liệu cần chính xác (số dư, giá giao dịch) — dùng stale sai có thể gây thiệt hại thực tế.

### Vì sao các phương án còn lại sai
- **Dùng stale mặc định**: chỉ đúng khi không có must-revalidate, hoặc khi dùng thêm {{stale-while-revalidate}}/{{stale-if-error}} cho phép dùng bản cũ trong thời gian ngắn.
- **Gửi {{If-Modified-Since}}**: yêu cầu kết nối tới server; không có mạng thì không gửi được.
- **408 Request Timeout**: là server hủy yêu cầu vì client gửi quá chậm, không liên quan đến cache stale.

> Senior tip: must-revalidate phù hợp dữ liệu tài chính; nếu chấp nhận dùng bản cũ ngắn khi server mất nối, hãy dùng {{stale-while-revalidate}} hoặc {{stale-if-error}} thay vì must-revalidate một mình, và luôn ghi log khi phục vụ stale để giám sát.`,
},
{
  id: 'qz-api-053',
  topic: 'api', level: 'mid',
  q: 'API trả lỗi theo RFC 9457 (Problem Details) với media type {{application/problem+json}}. Phát biểu nào đúng về trường {{type}} và {{instance}}?',
  options: [
    'type và instance là cùng một thứ: cả hai là URL trỏ đến tài liệu giải thích lỗi',
    'type là URI định danh **loại lỗi** chung (mặc định {{about:blank}}), client dựa vào type để quyết định xử lý; instance là URI chỉ định **lỗi cụ thể lần này**, có thể là URL tra cứu log chi tiết',
    'instance bắt buộc là URL có thể truy cập được trên internet',
    'type phải là URL thật, luôn bắt đầu bằng http hoặc https'
  ],
  answer: 1,
  explain: `**Đáp án đúng: type định danh loại lỗi chung; instance chỉ định sự cố cụ thể.**

### Vì sao đúng
RFC 9457 tách hai mục đích:
- {{type}}: URI nhận diện **loại lỗi** ở cấp độ chung (mặc định là {{about:blank}} nếu không khai báo). Client lập mã xử lý dựa trên type (ví dụ hiển thị thông báo "tài khoản bị khóa" khi type là tài khoản khóa).
- {{instance}}: URI nhận diện **lần xảy ra cụ thể** của lỗi này, thường là URL tra cứu log (kèm traceId) hoặc id nội bộ. Support dùng instance để tìm chi tiết trong hệ thống logging.

### Vì sao các phương án còn lại sai
- **Cùng một thứ**: type và instance khác mục đích; nhầm sẽ làm client xử lý sai.
- **instance phải truy cập được trên internet**: instance có thể là relative URI hoặc id opaque, không nhất thiết là URL thật.
- **type phải là http/https**: type có thể là {{about:blank}} hoặc urn, không bắt buộc là URL có thể mở.

> Senior tip: gắn instance bằng traceId của request và xuất cùng log truy vết; client hiển thị instance (mã sự cố) để người dùng gửi cho support, giảm thời gian khắc phục.`,
},
{
  id: 'qz-api-054',
  topic: 'api', level: 'senior',
  multi: true,
  q: 'Gateway REST gọi nội bộ bằng gRPC và ánh xạ gRPC status code sang HTTP status code cho client. Phát biểu nào đúng? (Chọn 2)',
  options: [
    'gRPC {{NOT_FOUND}} ánh xạ sang HTTP 404 Not Found',
    'gRPC {{ALREADY_EXISTS}} ánh xạ sang HTTP 409 Conflict',
    'gRPC {{INVALID_ARGUMENT}} ánh xạ sang HTTP 422 Unprocessable Content',
    'gRPC {{INTERNAL}} ánh xạ sang HTTP 503 Service Unavailable'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: gRPC NOT_FOUND → HTTP 404; ALREADY_EXISTS → HTTP 409.**

### Vì sao đúng
gRPC có riêng bộ status code của nó, **không phải mã HTTP**. Gateway/rest proxy phải ánh xạ rõ ràng, ví dụ:
- NOT_FOUND → 404 Not Found
- ALREADY_EXISTS → 409 Conflict (tạo resource trùng)
- INVALID_ARGUMENT → 400 Bad Request
- UNAUTHENTICATED → 401 Unauthorized
- PERMISSION_DENIED → 403 Forbidden
- RESOURCE_EXHAUSTED → 429 Too Many Requests
- INTERNAL → 500 Internal Server Error
- UNAVAILABLE → 503 Service Unavailable

Ánh xạ đúng giúp client retry đúng cách (503 có thể retry tự động, 500 thì thận trọng) và alert đúng mức.

### Vì sao các phương án còn lại sai
- **INVALID_ARGUMENT → 422**: sai, chuẩn ánh xạ là 400 Bad Request (tham số không hợp lệ). 422 dành cho cú pháp đúng nhưng ngữ nghĩa sai.
- **INTERNAL → 503**: sai, INTERNAL là lỗi nội bộ server → 500; 503 (dịch vụ không sẵn sàng) ánh xạ từ UNAVAILABLE.

> Senior tip: gRPC status kèm theo message chi tiết; khi ánh xạ sang Problem Details (RFC 9457), hãy giữ message vào trường detail và type ánh xạ từ gRPC code, giúp client xử lý nhất quán giữa REST và gRPC.`,
},
{
  id: 'qz-api-055',
  topic: 'api', level: 'senior',
  q: 'Dịch vụ nội bộ viết bằng gRPC (HTTP/2 + Protobuf). Ứng dụng web frontend muốn gọi trực tiếp gRPC từ JavaScript trong trình duyệt. Điều gì xảy ra?',
  options: [
    'Trình duyệt **không gọi trực tiếp được gRPC** (JavaScript không kiểm soát đủ khung HTTP/2, không đọc được metadata cuối cùng chứa mã lỗi gRPC); cần gRPC-Web kèm proxy hoặc dịch vụ trình bày REST/JSON',
    'Hoạt động bình thường, trình duyệt hỗ trợ gRPC nguyên bản qua fetch()',
    'Chỉ gọi được nếu dịch vụ gRPC bật TLS 1.3',
    'gRPC từ trình duyệt nhanh hơn REST vì không cần chuyển sang JSON'
  ],
  answer: 0,
  explain: `**Đáp án đúng: trình duyệt không gọi trực tiếp gRPC; cần gRPC-Web + proxy hoặc REST/JSON.**

### Vì sao đúng
Mã trạng thái gRPC nằm trong **trailing metadata** của HTTP/2, và JavaScript trong trình duyệt (fetch/XMLHttpRequest) không đủ quyền kiểm soát khung HTTP/2 để gửi request gRPC hay đọc trailing metadata. Do đó gọi trực tiếp gRPC từ trình duyệt không thực hiện được. Giải pháp thực tế:
- **gRPC-Web**: client JavaScript dùng định dạng gRPC-Web qua HTTP/1.1, proxy (Envoy, Nginx) chuyển tiếp thành gRPC thật phía sau.
- Hoặc dịch vụ frontend gọi **REST/JSON facade** mà backend gọi gRPC nội bộ.

### Vì sao các phương án còn lại sai
- **Trình duyệt hỗ trợ gốc qua fetch()**: sai, fetch không gọi được gRPC thô.
- **TLS 1.3**: bảo mật lớp truyền, không thay đổi giới hạn trình duyệt với HTTP/2 gRPC.
- **Nhanh hơn REST**: gRPC-Web còn thêm chi phí transcoding; cho frontend, REST/JSON qua HTTP/1.1/2 là lựa chọn đơn giản và dễ debug hơn.

> Senior tip: dùng gRPC cho service-to-service nội bộ (thông lượng cao, latency thấp, hợp đồng .proto chặt), dùng REST/JSON hoặc gRPC-Web qua proxy cho frontend; tránh để trình duyệt trực diện gRPC do khó debug và bị giới hạn trình duyệt.`,
},
{
  id: 'qz-api-056',
  topic: 'api', level: 'senior',
  q: 'API {{GET /catalog}} trả mô tả sản phẩm theo ngôn ngữ đọc từ header {{Accept-Language}} của request. Phía trước có một CDN dùng chung cache response. Một người dùng tiếng Anh lại nhận được mô tả tiếng Việt do người khác vừa xem. Thiếu header nào khiến CDN cache và phục vụ sai như vậy?',
  options: [
    'Cache-Control: public',
    'ETag',
    'Vary: Accept-Language',
    'Content-Language'
  ],
  answer: 2,
  explain: `**Đáp án đúng: thiếu {{Vary: Accept-Language}}.**

### Vì sao đúng
CDN (và mọi cache dùng chung) lưu response theo một **khoá cache**. Mặc định khoá này thường là URL (và vài header chuẩn). Khi response phụ thuộc vào một request header nào đó, server phải nói cho cache biết bằng header {{Vary}}: "hãy coi giá trị của header này là một phần của khoá".

Ở đây nội dung phụ thuộc {{Accept-Language}}. Nếu không có {{Vary}}, CDN lưu response tiếng Việt của người xem đầu tiên rồi phục vụ nó cho **mọi** người, kể cả người Anh. Khi có {{Vary: Accept-Language}}, CDN tách thành hai bản: một bản cho {{vi}}, một bản cho {{en}}.

~~~text
Request A: Accept-Language: vi  -> CDN miss -> về origin -> cache["vi"]
Request B: Accept-Language: en  -> CDN miss (khác khoá) -> origin -> cache["en"]
Request C: Accept-Language: vi  -> CDN hit -> trả bản "vi"
~~~

### Vì sao các phương án còn lại sai
- **Cache-Control: public**: chỉ cho phép cache dùng chung được lưu; nó không nói cache phải tách theo ngôn ngữ.
- **ETag**: là validator để kiểm tra bản cache còn mới (304), không phải một phần của khoá cache.
- **Content-Language**: mô tả response đang viết bằng ngôn ngữ nào, nhưng **không** yêu cầu cache tách bản theo request; vai trò của nó là thông tin, không phải điều khiển cache.

### Bẫy thực tế
Đặt {{Vary}} cho quá nhiều header làm số bản cache tăng vọt (cache cardinality), giảm tỉ lệ hit và tốn băng thông. {{Vary: *}} nghĩa là "không bao giờ dùng bản cache", gần như tắt cache. Chỉ {{Vary}} đúng những header thật sự làm nội dung khác đi.

> Senior tip: sự cố "trả sai ngôn ngữ/ sai tiền tệ" gần như luôn là thiếu {{Vary}} (hoặc cache không tôn trọng {{Vary}}). Khi debug, xem response header thật qua curl -I và kiểm tra cấu hình cache key của CDN.`
},
{
  id: 'qz-api-057',
  topic: 'api', level: 'senior',
  q: 'Client gọi {{GET /orders/42}} lần đầu, nhận {{200 OK}} kèm {{ETag: "v7"}} và body đầy đủ. Lần sau client gửi lại {{If-None-Match: "v7"}}, dữ liệu đơn không đổi. Server nên trả gì để tiết kiệm băng thông mà vẫn đúng ngữ nghĩa?',
  options: [
    '200 OK kèm body đầy đủ như lần đầu',
    '412 Precondition Failed',
    '204 No Content',
    '304 Not Modified, không có body, client dùng lại bản đã cache'
  ],
  answer: 3,
  explain: `**Đáp án đúng: 304 Not Modified, không body.**

### Vì sao đúng
{{If-None-Match}} biến request thành **conditional request** (request có điều kiện). Server so ETag hiện tại với giá trị trong header: nếu **khớp** (dữ liệu chưa đổi), server trả {{304}} và **không gửi body**, ra hiệu cho client "bản bạn đang giữ vẫn còn mới, cứ dùng nó". Nếu **không khớp**, server trả {{200}} kèm body mới.

~~~text
GET /orders/42  If-None-Match: "v7"
  ETag hiện tại == "v7"  -> 304 Not Modified (0 byte body)
  ETag hiện tại != "v7"  -> 200 OK + body mới + ETag mới
~~~

Đây là cách tiết kiệm băng thông lớn nhất của HTTP caching: xác nhận "không đổi" chỉ tốn vài trăm byte header thay vì toàn bộ representation.

### Vì sao các phương án còn lại sai
- **200 kèm body đầy đủ**: đúng nhưng lãng phí, chính là điều 304 sinh ra để tránh.
- **412 Precondition Failed**: là kết quả khi {{If-Match}} (dùng cho ghi) thất bại, không phải {{If-None-Match}} trên GET.
- **204 No Content**: nghĩa "thành công, không có nội dung", không mang ý "bản cache còn mới"; client không biết có nên dùng bản cũ hay không.

### Bẫy cần nhớ
304 **không được** có body. Khi trả 304, nếu metadata (Cache-Control, ETag) đổi thì vẫn phải gửi các header đó. Trong Spring, {{ResponseEntity.ok().eTag("v7").cacheControl(...).build()}} kết hợp {{ShallowEtagHeaderFilter}} hoặc xử lý {{If-None-Match}} sẽ tự sinh 304.

> Senior tip: 304 chỉ có ý nghĩa khi client còn giữ bản cache. Với API có Authorization, nhớ {{Cache-Control: private}} để cache dùng chung không giữ dữ liệu cá nhân (xem qz-api-015).`
},
{
  id: 'qz-api-058',
  topic: 'api', level: 'senior',
  multi: true,
  q: 'Gateway nhận request từ client và đặt **deadline 2 giây**, rồi gọi gRPC sang 3 service downstream (A gọi B, B gọi C). Phát biểu nào đúng về deadline trong gRPC? (Chọn 2)',
  options: [
    'Deadline nên được truyền (propagate) xuống các lời gọi downstream, để cả chuỗi cùng bị hủy khi hết 2 giây',
    'Mỗi downstream nên tự đặt deadline riêng 10 giây, độc lập với deadline của gateway',
    'Khi hết deadline, các lời gọi còn đang chạy bị hủy (DEADLINE_EXCEEDED) và không nên tiếp tục tính toán tốn tài nguyên',
    'Deadline chỉ là gợi ý, server có thể bỏ qua và vẫn xử lý tới cùng'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: deadline lan truyền xuống downstream; khi hết hạn thì hủy và dừng làm việc vô ích.**

### Vì sao đúng
**Deadline** là một **mốc thời gian tuyệt đối** (ví dụ "trước 12:00:02.000Z"), không phải khoảng thời gian tương đối. gRPC tự động truyền deadline qua metadata ({{grpc-timeout}}) theo chuỗi lời gọi. Nhờ vậy, nếu client đã bỏ đi sau 2 giây, các service A, B, C cũng biết để **cùng dừng**, không ai tiếp tục đốt CPU/DB cho một kết quả không còn người nhận.

~~~text
client -> gateway (deadline = now+2s)
       -> A (còn ~1.9s) -> B (còn ~1.5s) -> C (còn ~1.2s)
hết 2s: mọi lời gọi đang chạy bị hủy, trả DEADLINE_EXCEEDED
~~~

Lan truyền deadline là cơ chế chống **latency dây chuyền** (cascading latency): một service chậm không được phép kéo sập cả hệ thống chỉ vì các tầng trên vẫn chờ.

### Vì sao các phương án còn lại sai
- **Mỗi downstream tự đặt 10 giây**: tổng thời gian chờ có thể lên 30 giây, trong khi client đã hủy từ giây thứ 2; tài nguyên bị lãng phí và request dồn ứ.
- **Deadline là gợi ý**: sai, deadline là ràng buộc; khi vượt, lời gọi bị hủy với trạng thái {{DEADLINE_EXCEEDED}}.

### Bẫy thực tế
Ngân sách thời gian phải **giảm dần** khi đi sâu: mỗi tầng đặt timeout cho lời gọi con = thời gian còn lại, không phải một con số cố định. Retry tự động của gRPC cũng phải tôn trọng deadline, nếu không sẽ retry sau khi đã hết hạn.

> Senior tip: luôn đặt deadline cho mọi lời gọi gRPC (đừng để vô hạn). Deadline giúp phát hiện service chậm và làm hệ thống "fail nhanh" thay vì treo, đồng thời là dữ liệu tốt để đặt alert theo tỉ lệ DEADLINE_EXCEEDED.`
},
{
  id: 'qz-api-059',
  topic: 'api', level: 'mid',
  q: 'Mobile app gọi {{PATCH /inventory/42}} với body {{"op":"increment","value":5}} để tăng tồn kho. Mạng chập chờn nên client **retry 3 lần** cùng một request (cùng nội dung). Kết quả với tồn kho là gì?',
  options: [
    'Tồn kho tăng 15, vì mỗi lần retry cộng thêm 5 — thao tác "tăng thêm" (relative) không idempotent',
    'Tồn kho tăng 5, vì PATCH luôn idempotent',
    'Server trả 409 Conflict nên không tăng lần nào',
    'Tồn kho tăng 5, vì request giống hệt nhau nên chỉ tính một lần'
  ],
  answer: 0,
  explain: `**Đáp án đúng: tồn kho tăng 15, vì PATCH "tăng thêm" là thao tác tương đối, không idempotent.**

### Vì sao đúng
**Idempotent** nghĩa là gửi request nhiều lần có cùng **hiệu ứng** như gửi một lần. PATCH **không** được HTTP đảm bảo idempotent (RFC 5789); tính idempotent phụ thuộc vào nội dung patch:
- Patch kiểu **tương đối** ({{increment}}, "thêm 1 vào mảng", "nhân đôi") → mỗi lần áp dụng lại làm trạng thái đổi thêm → 3 lần retry = +15.
- Patch kiểu **tuyệt đối** (đặt {{quantity = 10}}) → áp dụng lại vẫn ra 10 → idempotent.

~~~text
Retry 1: 100 -> 105
Retry 2: 105 -> 110
Retry 3: 110 -> 115   (cộng dồn 15, không phải 5)
~~~

### Vì sao các phương án còn lại sai
- **PATCH luôn idempotent**: sai, HTTP không cam kết điều đó cho PATCH.
- **409 Conflict**: request hợp lệ, không có xung đột trạng thái; server không có lý do trả 409.
- **Request giống nhau nên tính một lần**: server không tự nhớ các request giống nhau; muốn vậy phải có cơ chế chống trùng.

### Cách sửa
1. Dùng **Idempotency-Key** (xem qz-api-023, qz-api-039): client gửi kèm key, server lưu key + kết quả, retry cùng key thì trả lại kết quả cũ.
2. Mô hình hoá thành **đặt giá trị tuyệt đối** (PUT {{quantity: 105}}) thay vì "tăng thêm".
3. Đưa version/điều kiện vào thao tác ghi.

> Senior tip: khi thiết kế API ghi, luôn hỏi "nếu client retry thì chuyện gì xảy ra?". Với thao tác tương đối (tăng tiền, cộng điểm), Idempotency-Key gần như bắt buộc, vì tiền/tồn kho sai một lần là thiệt hại thật.`
},
{
  id: 'qz-api-060',
  topic: 'api', level: 'mid',
  q: 'Một client gửi {{POST /orders}} hai lần. Lần 1 body JSON bị thiếu dấu "}" (hỏng cú pháp). Lần 2 body JSON hợp lệ nhưng trường {{quantity = -3}} (số âm, không hợp lệ về nghiệp vụ). Hai lỗi này nên trả mã nào cho đúng ngữ nghĩa HTTP?',
  options: [
    'Cả hai đều 400 Bad Request',
    'Cả hai đều 422 Unprocessable Content',
    'JSON hỏng cú pháp → 400 Bad Request; JSON hợp lệ nhưng quantity âm → 422 Unprocessable Content',
    'JSON hỏng cú pháp → 415; quantity âm → 400'
  ],
  answer: 2,
  explain: `**Đáp án đúng: JSON hỏng cú pháp → 400; JSON hợp lệ nhưng sai nghiệp vụ → 422.**

### Vì sao đúng
Hai lỗi khác **bản chất**:
- **400 Bad Request**: server **không hiểu/không parse được** request. JSON thiếu "}" là cú pháp hỏng, không deserialize được. Jackson ném {{HttpMessageNotReadableException}}, Spring trả 400.
- **422 Unprocessable Content**: server **hiểu** cú pháp (JSON parse được, kiểu dữ liệu đúng) nhưng **không xử lý được về ngữ nghĩa** (số lượng âm). Đây là lỗi nội dung, không phải lỗi cú pháp.

~~~text
Body: { "quantity": -3 }        -> parse OK, type OK, nhưng nghiệp vụ sai -> 422
Body: { "quantity": -3          -> parse FAIL (thiếu }) -> 400
~~~

Phân biệt này quan trọng vì client xử lý khác nhau: 400 nghĩa "sửa cách gửi/định dạng", 422 nghĩa "sửa giá trị".

### Vì sao các phương án còn lại sai
- **Cả hai 400**: gộp hai loại lỗi, mất thông tin; nhiều team làm vậy cho đơn giản nhưng kém chính xác.
- **Cả hai 422**: JSON hỏng cú pháp không phải "nội dung không xử lý được", nó là request không đọc nổi → 400.
- **415**: dành cho Content-Type không hỗ trợ, không liên quan cú pháp JSON.

### Lưu ý về Spring
Mặc định {{@Valid}} fail ({{MethodArgumentNotValidException}}) trả **400**, không phải 422. Muốn 422 phải tự cấu hình {{@RestControllerAdvice}}. Điều quan trọng là **nhất quán toàn API** và kèm danh sách lỗi theo từng field.

> Senior tip: dù chọn 400 hay 422 cho validation, hãy trả body Problem Details (RFC 9457) với extension {{errors}} liệt kê từng trường sai, để frontend gắn lỗi đúng ô. Xem qz-api-009 và qz-api-051.`
},
{
  id: 'qz-api-061',
  topic: 'api', level: 'senior',
  q: 'Endpoint {{/orders/42}} chỉ hỗ trợ {{GET}} và {{DELETE}}. Một client gửi {{PUT /orders/42}}. Theo RFC 9110, server nên trả mã nào kèm header gì?',
  options: [
    '405 Method Not Allowed, kèm header {{Allow: GET, DELETE}}',
    '404 Not Found',
    '501 Not Implemented',
    '400 Bad Request'
  ],
  answer: 0,
  explain: `**Đáp án đúng: 405 Method Not Allowed kèm header Allow liệt kê các method được hỗ trợ.**

### Vì sao đúng
{{405}} nghĩa là **method được server biết đến nhưng không cho phép dùng trên resource này**. RFC 9110 yêu cầu response 405 **phải** có header {{Allow}} liệt kê các method hợp lệ, để client biết resource này nhận gì. {{PUT}} không nằm trong {{GET, DELETE}} nên bị từ chối bằng 405.

~~~text
PUT /orders/42
-> 405 Method Not Allowed
   Allow: GET, DELETE
~~~

Trong Spring MVC, gọi sai method sẽ ném {{HttpRequestMethodNotSupportedException}} và Spring tự trả 405 kèm header {{Allow}} (dựa trên các mapping của handler).

### Vì sao các phương án còn lại sai
- **404 Not Found**: resource {{/orders/42}} **có tồn tại**, chỉ là không hỗ trợ PUT; dùng 404 sẽ nói sai rằng không có tài nguyên.
- **501 Not Implemented**: dành cho trường hợp server **không hỗ trợ method đó ở bất kỳ đâu** (ví dụ server không biết PATCH), không phải "method này không dùng cho resource này".
- **400 Bad Request**: request không hề hỏng cú pháp; vấn đề là method không được phép, có mã chính xác hơn là 405.

### Bẫy thực tế
Đừng dùng 404 để "giấu" method không hỗ trợ; client sẽ tưởng sai URL. 405 kèm {{Allow}} giúp client tự khám phá API. CORS preflight (OPTIONS) cũng dựa vào các method/ header được phép.

> Senior tip: khi viết test hợp đồng, kiểm tra cả mã lỗi lẫn header {{Allow}}. Một số gateway/WAF viết đè 405 thành 400/403 chung chung, làm client khó chẩn đoán; hãy xác minh ở tầng ứng dụng.`
},
{
  id: 'qz-api-062',
  topic: 'api', level: 'senior',
  multi: true,
  q: 'API tạo báo cáo mất ~40 giây. Server trả {{202 Accepted}} kèm {{Location: /report-jobs/abc}}. Phát biểu nào đúng về cách client nên xử lý? (Chọn 2)',
  options: [
    'Client nên giữ kết nối HTTP mở chờ tới khi báo cáo xong',
    '202 nghĩa server đã nhận và sẽ xử lý sau, **chưa** đảm bảo thành công',
    '202 đảm bảo báo cáo chắc chắn sẽ thành công',
    'Client gọi {{GET /report-jobs/abc}} để xem trạng thái PENDING / SUCCEEDED / FAILED rồi tải kết quả khi sẵn sàng'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: 202 là "đã nhận, xử lý sau, chưa chắc thành công"; client theo dõi qua resource trạng thái.**

### Vì sao đúng
{{202 Accepted}} nói: request đã được chấp nhận nhưng **chưa xử lý xong**, và **không hứa** kết quả cuối cùng. Đi kèm nên có {{Location}} (hoặc một địa chỉ) trỏ tới **resource trạng thái** của job. Client gọi GET địa chỉ đó để xem {{PENDING}}, {{SUCCEEDED}} hoặc {{FAILED}}, rồi tải kết quả. Cách này giải phóng kết nối HTTP ban đầu thay vì treo 40 giây.

~~~text
POST /reports           -> 202 Accepted, Location: /report-jobs/abc
GET  /report-jobs/abc   -> 200 { status: "PENDING" }
... (lặp lại có backoff) ...
GET  /report-jobs/abc   -> 200 { status: "SUCCEEDED", resultUrl: "..." }
~~~

### Vì sao các phương án còn lại sai
- **Giữ kết nối mở chờ**: nếu client vẫn chờ đồng bộ thì 202 mất ý nghĩa; 202 sinh ra chính để tránh giữ kết nối lâu.
- **202 đảm bảo thành công**: sai, 202 chỉ nói "đã nhận", job vẫn có thể FAILED vì lỗi dữ liệu, timeout, hay sự cố downstream.

### Bẫy thực tế
Job bất đồng bộ cần: timeout, trạng thái lỗi đọc được, và **chống tạo job trùng** khi client retry POST (dùng Idempotency-Key, xem qz-api-023). Nếu không, client retry lúc timeout sẽ sinh nhiều job cùng loại.

> Senior tip: đừng để client poll quá dày (gây tải); nên có {{Retry-After}} hoặc hướng dẫn backoff, và cân nhắc webhook/callback khi job xong thay vì polling liên tục.`
},
{
  id: 'qz-api-063',
  topic: 'api', level: 'senior',
  q: 'Client muốn **tạo mới** user id 42 nhưng chỉ khi nó **chưa tồn tại** (tránh ghi đè nhầm dữ liệu cũ). Client gửi {{PUT /users/42}} kèm header {{If-None-Match: *}}. User 42 đã tồn tại. Server nên trả gì?',
  options: [
    '201 Created, ghi đè user cũ bằng body mới',
    '204 No Content',
    '200 OK kèm user cũ',
    '412 Precondition Failed, không tạo và không ghi đè'
  ],
  answer: 3,
  explain: `**Đáp án đúng: 412 Precondition Failed, không ghi đè.**

### Vì sao đúng
{{If-None-Match: *}} có nghĩa "chỉ thực hiện nếu resource **không tồn tại**". Khi user 42 đã có, điều kiện thất bại → server trả {{412 Precondition Failed}} và **không** thay đổi gì. Đây là mẫu **create-if-absent** (tạo nếu chưa có), an toàn cho việc tạo idempotent mà không đè dữ liệu.

~~~text
PUT /users/42  If-None-Match: *
  resource chưa tồn tại -> tạo mới -> 201 Created
  resource đã tồn tại  -> 412 Precondition Failed (không đụng vào)
~~~

So sánh với {{If-Match}} (điều kiện "chỉ ghi nếu đang ở phiên bản X") dùng cho update-if-exists (xem qz-api-031, qz-api-048). Cặp {{If-None-Match}}/{{If-Match}} là hai mặt của optimistic concurrency trên HTTP.

### Vì sao các phương án còn lại sai
- **201 ghi đè**: vi phạm chính điều kiện {{If-None-Match: *}}; client đã yêu cầu "chỉ tạo khi chưa có".
- **204 No Content**: không mang ý điều kiện, và không báo cho client biết vì sao không tạo.
- **200 OK kèm user cũ**: trả về như thể thành công, che giấu việc điều kiện đã thất bại.

### Bẫy cần nhớ
{{If-None-Match: *}} trên {{PUT}} = "tạo nguyên tử, không đè". Trên {{GET}}, {{If-None-Match: *}} hiếm dùng (nghĩa "chỉ trả nếu không có bản nào", thường dẫn tới 304/412 tùy ngữ cảnh). Luôn dùng **strong ETag** cho If-Match; weak ETag (W/) không được dùng cho ghi (xem qz-api-049).

> Senior tip: mẫu create-if-absent rất hợp cho "đăng ký idempotent" hoặc "khởi tạo cấu hình một lần". Kết hợp với transaction để việc kiểm tra tồn tại và ghi là nguyên tử, tránh hai request đồng thời cùng tạo.`
},
{
  id: 'qz-api-064',
  topic: 'api', level: 'lead',
  multi: true,
  q: 'Bảng {{orders}} có 50 triệu dòng, đã có index. Offset pagination {{GET /orders?page=50000&size=20}} (tức OFFSET 1.000.000) rất chậm, có khi vài giây. Vì sao chậm và cách xử lý đúng? (Chọn 2)',
  options: [
    'OFFSET n buộc DB phải sinh ra rồi bỏ qua n dòng đầu, chi phí tăng theo độ sâu của trang',
    'Tăng size lên 1000 để giảm số trang là đủ',
    'Dùng cursor/keyset pagination: {{WHERE (created_at, id) < (?, ?) ORDER BY created_at DESC, id DESC LIMIT 20}}, DB nhảy thẳng nhờ index',
    'Thêm LIMIT lớn hơn để DB trả về nhanh hơn'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: OFFSET phải quét bỏ n dòng nên chậm dần theo độ sâu; cursor/keyset đọc đúng 20 dòng nhờ index.**

### Vì sao đúng
Offset pagination định nghĩa trang theo **vị trí**: trang 50000 = bỏ qua 1.000.000 dòng rồi lấy 20. DB **không thể** "nhảy" tới dòng thứ 1.000.000; nó phải duyệt qua (và loại bỏ) từng dòng trước đó, nên chi phí tỉ lệ với OFFSET. Trang càng sâu càng chậm — đây là vấn đề **hiệu năng**, khác với vấn đề trùng/lệch khi dữ liệu chèn thêm (xem qz-api-012, qz-api-050).

Cursor (keyset) định nghĩa trang theo **giá trị**: "lấy các dòng có (created_at, id) nhỏ hơn con trỏ của dòng cuối trang trước". Với index composite trên (created_at, id), DB dùng chính index để định vị ngay điểm bắt đầu và chỉ đọc 20 dòng, **bất kể** đã đi sâu bao nhiêu.

~~~text
OFFSET 1.000.000 LIMIT 20  -> quét 1.000.020 dòng, trả 20  (chậm)
WHERE (created_at,id) < (?,?) ORDER BY created_at DESC, id DESC LIMIT 20
                            -> dùng index, đọc ~20 dòng       (nhanh, ổn định)
~~~

### Vì sao các phương án còn lại sai
- **Tăng size lên 1000**: giảm số trang nhưng mỗi trang vẫn OFFSET sâu; và trả 1000 dòng mỗi lần tốn băng thông/heap hơn.
- **LIMIT lớn hơn**: LIMIT chỉ giới hạn số dòng trả về, không giảm chi phí OFFSET; còn làm nặng thêm.

### Đánh đổi của cursor
Không nhảy được tới "trang 57" (không có số trang), và cần index composite khớp đúng thứ tự sắp xếp. Với feed/infinite scroll thì đây là lựa chọn đúng; với UI cần phân trang số trang thì phải cân nhắc.

> Senior tip: theo dõi thời gian truy vấn theo độ sâu trang (p95). Nếu người dùng thật sự cần "trang cuối", dùng "last page" riêng hoặc precompute, đừng để OFFSET millions chạy trên mỗi request.`
},
{
  id: 'qz-api-065',
  topic: 'api', level: 'mid',
  q: 'Spring Boot 3. Bạn muốn **mọi** lỗi (kể cả lỗi mặc định như 404, 405, 415) trả về Problem Details (RFC 9457) với media type {{application/problem+json}}, và thêm một field {{errors}} liệt kê lỗi theo từng field. Cách làm đúng?',
  options: [
    'Tự viết {{@ExceptionHandler}} trả về {{Map}} cho từng loại lỗi',
    'Đặt {{spring.mvc.problemdetails.enabled=true}} để lỗi mặc định dùng ProblemDetail, và viết {{@RestControllerAdvice}} trả {{ResponseEntity<ProblemDetail>}} gọi {{setProperty("errors", ...)}} cho lỗi validation',
    'Dùng {{@ResponseStatus}} trên mọi exception',
    'Chỉ cần đặt {{spring.mvc.problemdetails.enabled=true}} là đủ, không cần viết thêm gì'
  ],
  answer: 1,
  explain: `**Đáp án đúng: bật {{spring.mvc.problemdetails.enabled=true}} cho lỗi mặc định, và dùng {{@RestControllerAdvice}} trả ProblemDetail có setProperty cho field errors.**

### Vì sao đúng
Spring 6 có sẵn {{ProblemDetail}} (biểu diễn RFC 9457). Khi đặt {{spring.mvc.problemdetails.enabled=true}}, các lỗi mặc định của Spring MVC (404, 405, 415, 400 do parse...) được trả theo format Problem Details với media type {{application/problem+json}} thay vì body JSON tự chế.

Để **thêm field tuỳ biến** (như {{errors}}), bạn viết advice bắt exception validation và trả về {{ResponseEntity<ProblemDetail>}}, dùng {{setProperty}} để gắn extension member:

~~~java
@RestControllerAdvice
class ApiErrorHandler {
  @ExceptionHandler(MethodArgumentNotValidException.class)
  ResponseEntity<ProblemDetail> onInvalid(MethodArgumentNotValidException e) {
    ProblemDetail pd = ProblemDetail.forStatusAndDetail(
        HttpStatus.UNPROCESSABLE_ENTITY, "Dữ liệu không hợp lệ");
    pd.setProperty("errors", /* danh sách field + message */ List.of());
    return ResponseEntity.unprocessableEntity().body(pd);
  }
}
~~~

### Vì sao các phương án còn lại sai
- **Tự viết Map cho từng lỗi**: chạy được nhưng không theo chuẩn, client phải tự đoán cấu trúc; không tận dụng ProblemDetail.
- **@ResponseStatus trên exception**: chỉ đặt status code, không sinh body Problem Details.
- **Chỉ bật cờ là đủ**: cờ chỉ đổi định dạng lỗi **mặc định**; nó không tự thêm field {{errors}} cho lỗi validation của bạn.

### Bẫy cần nhớ
{{ProblemDetail}} có các trường chuẩn {{type, title, status, detail, instance}}; extension member đặt qua {{setProperty}}. Đừng đưa stack trace/SQL vào {{detail}}; log kèm traceId rồi trả traceId cho client (xem qz-api-017, qz-api-053).

> Senior tip: giữ {{type}} ổn định (một URI định danh loại lỗi) để client phân nhánh xử lý; {{title}}/{{detail}} có thể đổi theo ngôn ngữ. Đây là điểm mấu chốt để frontend và backend không vỡ khi bạn chỉnh câu chữ.`
}

,
{
  id: 'qz-spring-953',
  topic: 'spring', level: 'senior',
  q: 'Method {{Foo.bar()}} có {{@Transactional}} và bên trong gọi {{this.baz()}} (cũng {{@Transactional}}). {{baz}} ném {{RuntimeException}}. Kết quả?',
  options: [
    'Transaction rollback vì method baz cũng có @Transactional và ném RuntimeException',
    'Transaction không rollback vì self-invocation không qua proxy, @Transactional của baz bị bỏ qua',
    'Spring ném proxy exception do self-invocation không đi qua proxy',
    'Method baz tự động chạy trong transaction riêng REQUIRES_NEW và rollback độc lập'
  ],
  answer: 1,
  explain: `**Đáp án đúng: self-invocation không qua proxy nên @Transactional của baz bị bỏ qua, và transaction của bar rollback do RuntimeException lan truyền.**

### Vì sao đúng
Spring AOP proxy chỉ kích hoạt khi gọi **qua bean** (từ bean khác). Gọi {{this.baz()}} là gọi trực tiếp object gốc, proxy không can thiệp, nên {{@Transactional}} trên {{baz}} không có tác dụng. Tuy nhiên {{RuntimeException}} lan truyền ra ngoài {{bar()}}, proxy của {{bar}} thấy exception và rollback transaction của {{bar}}.

### Vì sao các phương án còn lại sai
- **Rollback vì baz có @Transactional**: baz không được proxy nên annotation vô nghĩa; rollback thực ra do exception lan truyền ra bar.
- **Proxy exception**: Spring không ném proxy exception, chỉ bỏ qua annotation.
- **REQUIRES_NEW tự động**: không tự động; phải khai báo propagation = REQUIRES_NEW.

> Senior tip: self-invocation là bẫy kinh điển. Nếu cần transaction riêng, inject chính bean đó ({{@Lazy}}) hoặc tách sang bean khác.`
},

{
  id: 'qz-spring-954',
  topic: 'spring', level: 'lead',
  multi: true,
  q: 'Phương án nào về @Transactional trên method private là đúng? (Chọn 2)',
  options: [
    'Spring có thể proxy method private bằng CGLIB',
    '@Transactional trên method private không có tác dụng vì proxy không intercept private method',
    'Nên khai báo @Transactional ở mức public method',
    'Private method vẫn chạy trong transaction của caller nếu caller có @Transactional',
    'JDK dynamic proxy hỗ trợ private method'
  ],
  answer: [1, 2],
  explain: `**Đáp án đúng: @Transactional trên private không có tác dụng; nên đặt ở public method.**

### Vì sao đúng
Spring AOP (JDK proxy hoặc CGLIB) chỉ intercept method có thể override (public, và protected với CGLIB trong một số trường hợp). Private method không thể bị override, nên proxy bỏ qua. Vì vậy {{@Transactional}} trên private method bị bỏ qua hoàn toàn.

### Vì sao các phương án còn lại sai
- **CGLIB proxy private**: sai, private không override được.
- **JDK dynamic proxy private**: sai.
- **Chạy trong transaction của caller**: đúng là nếu caller có transaction thì private method tham gia, nhưng đó là do caller, không phải do annotation.

> Senior tip: đặt @Transactional ở public entrypoint; logic private bên trong chỉ là implementation detail.`
},
{
  id: 'qz-spring-955',
  topic: 'spring', level: 'mid',
  q: 'Bean scope prototype được inject vào singleton. Phát biểu nào đúng?',
  options: [
    'Mỗi lần singleton gọi method dùng prototype, một instance mới được tạo ra',
    'Prototype chỉ được tạo một lần khi singleton khởi tạo, sau đó tái sử dụng',
    'Spring báo lỗi circular dependency khi inject prototype vào singleton',
    'Prototype tự động là thread-safe vì mỗi thread có instance riêng'
  ],
  answer: 1,
  explain: `**Đáp án đúng: prototype chỉ được tạo một lần khi singleton khởi tạo, sau đó tái sử dụng.**

### Vì sao đúng
Dependency injection xảy ra tại thời điểm tạo bean singleton. Prototype bean được resolve và inject một lần vào singleton; sau đó singleton giữ tham chiếu đó, không tạo mới mỗi lần dùng.

### Vì sao các phương án còn lại sai
- **Mỗi lần dùng tạo mới**: chỉ khi dùng ObjectFactory/Provider hoặc @Lookup.
- **Circular dependency**: không liên quan đến scope.
- **Thread-safe tự động**: prototype không thread-safe tự động; tuỳ implementation.

> Senior tip: nếu cần instance mới mỗi lần, inject ObjectProvider<PrototypeBean> và gọi getObject().`
},

{
  id: 'qz-spring-956',
  topic: 'spring', level: 'mid',
  q: 'Auto-configuration class dùng @ConditionalOnMissingBean(MyService.class). Khi nào auto-config bị skip?',
  options: [
    'Khi context đã có bean MyService do user hoặc config khác định nghĩa',
    'Khi property spring.autoconfigure.exclude chứa class auto-config',
    'Khi ứng dụng chạy trên Kubernetes cluster',
    'Khi profile test active và disable auto-config'
  ],
  answer: 0,
  explain: `**Đáp án đúng: khi context đã có bean MyService.**

### Vì sao đúng
@ConditionalOnMissingBean kiểm tra ApplicationContext: nếu đã tồn tại bean kiểu MyService (hoặc tên bean chỉ định), condition false, auto-config bean không được tạo. Đây là cơ chế customize-don't-replace.

### Vì sao các phương án còn lại sai
- **exclude property**: cũng skip nhưng là cách khác, không phải điều kiện @ConditionalOnMissingBean.
- **Kubernetes/test profile**: không liên quan mặc định.

> Senior tip: thứ tự bean definition quan trọng; auto-config thường evaluate sau user config.`
},

{
  id: 'qz-spring-957',
  topic: 'spring', level: 'senior',
  multi: true,
  q: 'Profile trong Spring Boot: phát biểu đúng? (Chọn 2)',
  options: [
    'spring.profiles.active có thể set qua env SPRING_PROFILES_ACTIVE',
    'application-{profile}.yml luôn được load kể cả profile không active',
    'Profile-specific properties override base application.yml',
    '@Profile trên @Configuration class điều kiện load bean',
    'Mặc định không có profile nào active'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: env SPRING_PROFILES_ACTIVE set được; profile-specific override base.**

### Vì sao đúng
Relaxed binding map SPRING_PROFILES_ACTIVE -> spring.profiles.active. File application-{profile}.yml chỉ load khi profile active và override giá trị base.

### Vì sao các phương án còn lại sai
- **Luôn load profile file**: sai, chỉ load khi active.
- **@Profile**: @Profile đúng về bean nhưng câu hỏi chỉ chọn 2 đáp án; @Profile dùng cho class @Configuration cũng đúng.
- **Mặc định không có profile nào active**: sai, profile 'default' được active nếu không profile nào khác.
`,
},
{
  id: 'qz-spring-958',
  topic: 'spring', level: 'mid',
  q: 'Bảo vệ Actuator: endpoint /actuator/env chứa secret. Cách nào đúng?',
  options: [
    'Expose env qua web và dựa vào network policy để bảo vệ',
    'Không expose env qua web; nếu cần thì bảo vệ bằng Spring Security và chỉ cho role ADMIN',
    'Đặt management.server.port khác và mở endpoint ra internet',
    'Dùng @Profile("prod") để disable endpoint env'
  ],
  answer: 1,
  explain: `**Đáp án đúng: không expose env; nếu cần thì bảo vệ bằng Security role.**

### Vì sao đúng
Principle of least privilege: env chứa property source và có thể lộ secret. Chỉ expose health/prometheus; env chỉ khi cần debug và phải authz.

### Vì sao các phương án còn lại sai
- **Expose env + network policy**: rủi ro cao, secret vẫn lộ qua endpoint.
- **Port khác mở internet**: không an toàn.
- **@Profile disable**: không phải cơ chế bảo vệ endpoint.

> Senior tip: dùng separate management port và firewall.`
},

{
  id: 'qz-spring-959',
  topic: 'spring', level: 'mid',
  q: 'REQUIRES_NEW propagation: điều gì đúng?',
  options: [
    'Tham gia transaction hiện tại nếu có, không tạo mới',
    'Luôn tạo transaction mới, suspend transaction hiện tại',
    'Không tạo transaction, chạy non-transactional',
    'Chỉ dùng cho read-only query'
  ],
  answer: 1,
  explain: `**Đáp án đúng: luôn tạo transaction mới, suspend transaction hiện tại.**

### Vì sao đúng
REQUIRES_NEW yêu cầu transaction mới vật lý; nếu có transaction hiện tại, nó bị suspend. Commit/rollback độc lập.

### Vì sao các phương án còn lại sai
- **Tham gia**: đó là REQUIRED.
- **Non-transactional**: đó là NOT_SUPPORTED/SUPPORTS.
- **Chỉ read-only**: không, propagation không giới hạn read-only.

> Senior tip: chú ý giữ 2 connection cùng lúc; pool nhỏ có thể deadlock.`
},

{
  id: 'qz-spring-960',
  topic: 'spring', level: 'mid',
  q: 'Rollback với checked exception: cách đúng?',
  options: [
    '@Transactional(rollbackFor = Exception.class)',
    '@Transactional(noRollbackFor = RuntimeException.class)',
    'Bắt exception và throw new RuntimeException',
    'Cả rollbackFor = Exception.class lẫn bọc thành RuntimeException đều đúng'
  ],
  answer: 3,
  explain: `**Đáp án đúng: cả rollbackFor = Exception.class lẫn bọc checked exception thành RuntimeException đều đúng.**

### Vì sao đúng
rollbackFor = Exception.class làm rollback cả checked. Hoặc bọc checked thành unchecked. Cả hai đều đạt mục đích.

### Vì sao các phương án còn lại sai
- **noRollbackFor**: ngược lại.
- **Chỉ một trong hai cách**: thiếu, vì cách còn lại cũng đúng.

> Senior tip: thống nhất quy ước team.`
},
{
  id: 'qz-spring-961',
  topic: 'spring', level: 'mid',
  q: 'Bean scope request trong web app: phát biểu đúng?',
  options: [
    'Một instance cho mỗi HTTP request',
    'Một instance cho toàn application',
    'Một instance cho mỗi session',
    'Prototype tương đương'
  ],
  answer: 0,
  explain: `**Đáp án đúng: một instance cho mỗi HTTP request.**

### Vì sao đúng
Scope request tạo bean mới cho mỗi request HTTP, proxy giữ reference theo request context.

### Vì sao các phương án còn lại sai
- **Singleton**: application scope.
- **Session**: per session.
- **Prototype**: mỗi lần getObject, không gắn request.

> Senior tip: cần proxy (scoped proxy) khi inject request bean vào singleton.`
},
{
  id: 'qz-spring-962',
  topic: 'spring', level: 'lead',
  multi: true,
  q: 'Auto-configuration và @ConditionalOnMissingBean: lưu ý đúng? (Chọn 2)',
  options: [
    'Bean user-defined được ưu tiên',
    'Auto-config chỉ tạo bean khi chưa có',
    'Auto-config luôn override bean user',
    'Thứ tự không quan trọng',
    'Có thể exclude auto-config bằng property'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: bean user ưu tiên; auto-config chỉ tạo khi chưa có.**

### Vì sao đúng
@ConditionalOnMissingBean đảm bảo không ghi đè bean đã tồn tại. Exclude property cũng có thể tắt auto-config.

### Vì sao các phương án còn lại sai
- **Override**: sai.
- **Thứ tự không quan trọng**: sai, bean definition order matters.
- **Exclude property**: đúng cơ chế (spring.autoconfigure.exclude) nhưng câu hỏi chỉ chọn 2 đáp án chính về @ConditionalOnMissingBean, nên không đưa vào đáp án.

> Senior tip: customize via Customizer thay vì replace bean.`
},
{
  id: 'qz-testing-051',
  topic: 'testing', level: 'senior',
  q: `Bạn viết một test kiểm tra 3 điều trên cùng một kết quả, nhưng muốn **cả 3 lỗi hiện ra cùng lúc** thay vì dừng ở lỗi đầu tiên. Dùng assertThat nào của JUnit 5?
~~~java
String name = service.normalize("  HO     KIEM  "); // trả về nhiều space
~~~`,
  options: [
    'assertAll("chuẩn hoá", () -> assertEquals("HO KIEM", name), () -> assertTrue(name.length() < 8), () -> assertFalse(name.contains("  ")));',
    'assertEquals("HO KIEM", name); assertTrue(name.length() < 8); assertFalse(name.contains("  "));',
    'assertThrows(AssertionError.class, () -> assertEquals("HO KIEM", name));',
    'assertAll chỉ dùng được với @ParameterizedTest, không dùng trong @Test thường'
  ],
  answer: 0,
  explain: `**Đáp án đúng: dùng assertAll, gom nhiều lambda assert, chạy hết rồi mới báo lỗi gộp.**

### Vì sao đúng
{{assertAll}} nhận một danh sách {{Executable}} (mỗi lambda là một phép khẳng định). JUnit **chạy hết** mọi lambda, thu thập tất cả {{AssertionError}} rồi ném ra **một** lỗi gộp kiểu {{MultipleFailuresError}}, liệt kê từng phần thất bại. Nhờ vậy trong một lần chạy bạn thấy **đồng thời** cả 3 vấn đề (thiếu space, độ dài, còn space đôi) thay vì phải sửa rồi chạy lại nhiều lần. Rất hợp khi một method có nhiều điều kiện cần kiểm.

### Vì sao các phương án còn lại sai
- **Gọi assert tuần tự**: JUnit dừng ngay ở {{assertEquals}} đầu tiên fail, hai assert sau **không bao giờ chạy**, bạn không biết chúng đúng hay sai.
- **assertThrows(AssertionError...)**: chỉ bắt được lỗi do chính bạn cố tình ném, không phải cách gom nhiều assert; và nuốt lỗi đi.
- **Chỉ dùng với @ParameterizedTest**: sai, {{assertAll}} dùng được trong mọi {{@Test}}, {{@BeforeEach}}, thậm chí lồng nhau.

> Senior tip: đừng lạm dụng assertAll cho các assert **phụ thuộc** nhau (assert sau cần kết quả của assert trước) — khi đó fail đầu làm các assert sau vô nghĩa. assertAll hợp cho các điều kiện **độc lập** trên cùng dữ liệu.`
},
{
  id: 'qz-testing-052',
  topic: 'testing', level: 'senior',
  q: `Bạn cần test một method **có thể treo** (ví dụ chờ lock, chờ I/O). Bạn muốn: nếu quá 2 giây thì **chủ động ngắt** thread của nó, chứ không chỉ báo trễ sau khi nó chạy xong. Dùng gì?
~~~java
assertTimeoutPreemptively(Duration.ofSeconds(2), () -> service.mayHangForever());
~~~`,
  options: [
    'assertTimeout(Duration.ofSeconds(2), ...)',
    'assertTimeoutPreemptively(Duration.ofSeconds(2), ...)',
    'Thread.sleep(2000) rồi kiểm tra biến cờ',
    '@Timeout(2) ở mức method luôn ngắt thread ngay'
  ],
  answer: 1,
  explain: `**Đáp án đúng: assertTimeoutPreemptively, vì nó chạy callback ở thread khác và ngắt thread đó khi quá giờ.**

### Vì sao đúng
{{assertTimeoutPreemptively}} thực thi callback trên **một thread riêng**. Khi vượt {{timeout}}, JUnit **gọi interrupt** lên thread đó để cố ngắt nó; nếu thread không chịu dừng, nó tiếp tục chạy nền sau khi assert đã trả về, nhưng test đã fail ngay. Đây là "preemptive" (chủ động ngắt), hợp với code có nguy cơ treo vô hạn.

Ngược lại, {{assertTimeout}} chạy callback trên **chính thread của test**, chỉ **đo thời gian**: nếu quá giờ nó fail **sau khi** callback chạy xong, không hề ngắt. Một method treo (ví dụ {{CountDownLatch.await()}} không bao giờ được đếm) sẽ làm {{assertTimeout}} **treo theo mãi mãi**.

### Vì sao các phương án còn lại sai
- **assertTimeout**: chỉ báo trễ sau khi xong, không ngắt; code treo sẽ treo luôn test.
- **Thread.sleep(2000)**: ngủ ở thread test không ngắt được thread khác, không phải assert, và tự nó cũng có thể bị treo nếu logic sai.
- **@Timeout(2) luôn ngắt ngay**: {{@Timeout}} mặc định chạy ở **same thread** (chỉ fail sau khi xong) trừ khi cấu hình {{junit.jupiter.execution.timeout.thread.mode.default=SEPARATE_THREAD}}; bản thân annotation không đảm bảo ngắt.

> Senior tip: cẩn thận khi dùng assertTimeoutPreemptively với code Spring có {{@Transactional}}: transaction bị bind vào {{ThreadLocal}} của thread test, callback chạy ở thread khác sẽ **không** nằm trong transaction đó, nên thao tác DB **commit thật** dù test rollback.`
},
{
  id: 'qz-testing-053',
  topic: 'testing', level: 'senior',
  multi: true,
  q: `@ParameterizedTest với @CsvSource sau. Phát biểu nào đúng về giá trị truyền vào? (Chọn 2)
~~~java
@ParameterizedTest
@CsvSource({ "null, 10", "'', 20", "NA, 30" })
void test(String a, int b) { ... }
~~~`,
  options: [
    'Dòng "null, 10": a là literal null (không phải chuỗi "null") vì cột trống/không có giá trị luôn thành null; ở đây "null" là chuỗi nên KHÔNG phải null',
    'Dòng "\'\', 20": a là chuỗi rỗng (empty string), không phải null',
    'Mọi cột không parse được đều thành chuỗi rỗng',
    'Muốn "NA" thành null phải khai báo nullValues = "NA"',
    'Cột trống hoàn toàn (ví dụ ", 10") cũng thành chuỗi rỗng (empty string) giống ""',
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: '' là chuỗi rỗng; muốn "NA" thành null phải dùng nullValues.**

### Vì sao đúng
- **'' (được nháy đơn) = empty string**: một giá trị rỗng **có nháy** được hiểu là {{emptyValue}} (mặc định {{""}}), tức chuỗi rỗng, **không** phải null.
- **nullValues = "NA"**: để biến một chuỗi cụ thể như "NA" thành {{null}} thật, phải khai báo {{nullValues = "NA"}}. Mặc định {{nullValues}} rỗng nên "NA" chỉ là chuỗi thường.

### Vì sao các phương án còn lại sai
- **"null" là literal null**: sai. Ở dòng {{null, 10}}, chữ {{null}} là **chuỗi** "null" (4 ký tự), không phải null. Chỉ có cột **trống hoàn toàn** (ví dụ {{, 10}}) hoặc giá trị nằm trong {{nullValues}} mới thành null.
- **Mọi cột không parse được thành chuỗi rỗng**: sai, parse lỗi (ví dụ ép "abc" sang int) ném {{ArgumentConversionException}}, không âm thầm thành rỗng.
- **Cột trống cũng là chuỗi rỗng**: sai — cột trống **không nháy** (ví dụ {{, 10}}) luôn được hiểu là {{null}} (bất kể cấu hình {{nullValues}}), chỉ giá trị rỗng **có nháy** ({{''}}) mới là chuỗi rỗng ({{emptyValue}}, mặc định {{""}}).

> Senior tip: khi test cần cả null lẫn chuỗi rỗng (rất hay gặp với input form), dùng '' cho rỗng và một giá trị sentinel + nullValues cho null. Tránh dùng chữ "null" trần trong CSV rồi tưởng nó là null — bug âm thầm này làm test pass oan.`
},
{
  id: 'qz-testing-054',
  topic: 'testing', level: 'senior',
  q: `Service gọi repo.save() rồi repo.flush() theo đúng thứ tự. Bạn muốn **chắc chắn thứ tự** hai lời gọi này. Cách verify đúng?
~~~java
verify(repo).save(order);
verify(repo).flush();
~~~`,
  options: [
    'Hai dòng verify trên đã đảm bảo đúng thứ tự save trước flush',
    'verify thứ tự không quan trọng; muốn kiểm tra thứ tự phải dùng InOrder: InOrder in = inOrder(repo); in.verify(repo).save(order); in.verify(repo).flush();',
    'Dùng verify(repo, times(2)).save(order) để bắt thứ tự',
    'Mockito không hỗ trợ verify thứ tự'
  ],
  answer: 1,
  explain: `**Đáp án đúng: verify thường KHÔNG kiểm tra thứ tự; phải dùng InOrder.**

### Vì sao đúng
{{verify(repo).save(...)}} và {{verify(repo).flush()}} chỉ khẳng định **mỗi lời gọi đã xảy ra** (mặc định đúng 1 lần), **không** ràng buộc cái nào trước cái nào. Mockito ghi nhận tương tác theo thời gian thực, nhưng verify rời rạc không so sánh vị trí.

{{InOrder}} tạo một " lát cắt" kiểm tra theo trình tự:
~~~java
InOrder in = inOrder(repo);
in.verify(repo).save(order);   // phải xảy ra trước
in.verify(repo).flush();       // xảy ra sau
~~~
Nếu flush chạy trước save, verify thứ hai fail với {{VerificationInOrderFailure}}.

### Vì sao các phương án còn lại sai
- **Hai verify thường đủ**: sai, chúng độc lập, đảo thứ tự vẫn pass.
- **times(2).save()**: chỉ đếm số lần, không liên quan thứ tự, và ở đây save chỉ gọi 1 lần.
- **Không hỗ trợ**: sai, InOrder là tính năng chuẩn từ lâu.

> Senior tip: lạm dụng InOrder làm test giòn (brittle). Chỉ dùng khi thứ tự **thực sự là hợp đồng** (ví dụ validate trước khi persist, publish sau commit). Phần lớn trường hợp chỉ cần verifyNoMoreInteractions hoặc assert kết quả là đủ.`
},
{
  id: 'qz-testing-055',
  topic: 'testing', level: 'senior',
  q: `Bạn muốn stub sao cho **mỗi lần** gọi repo.nextId() trả về một giá trị khác nhau (1, 2, 3...) để test sinh mã tăng dần. Cách viết đúng?
~~~java
when(repo.nextId()).thenReturn(1L, 2L, 3L);
~~~`,
  options: [
    'thenReturn(1L, 2L, 3L): lần gọi 1 trả 1, lần 2 trả 2, lần 3 trả 3, từ lần 4 trở đi trả 3 (giá trị cuối) mãi',
    'thenReturn(1L, 2L, 3L) chỉ trả về 1L mọi lần, các giá trị sau bị bỏ',
    'Phải dùng thenAnswer với lambda mới trả được nhiều giá trị',
    'thenReturn nhận đúng một tham số, viết 3 tham số không compile'
  ],
  answer: 0,
  explain: `**Đáp án đúng: thenReturn nhận nhiều giá trị, trả lần lượt, hết thì lặp giá trị cuối.**

### Vì sao đúng
{{thenReturn(T... values)}} là varargs. Mockito trả giá trị thứ i cho lần gọi thứ i; khi đã dùng hết, nó **trở về giá trị cuối cùng** cho mọi lần gọi sau. Ở đây: 1, 2, 3, rồi 3, 3, 3... Hữu ích khi cần dãy cố định mà không muốn viết lambda.

### Vì sao các phương án còn lại sai
- **Chỉ trả 1L**: sai, Mockito tiêu thụ lần lượt từng giá trị.
- **Phải dùng thenAnswer**: không bắt buộc; {{thenAnswer}} linh hoạt hơn (tính theo input, số lần...) nhưng với dãy cố định thì thenReturn varargs gọn hơn.
- **Không compile với 3 tham số**: sai, chính là varargs nên compile bình thường.

> Senior tip: nếu cần trả theo **đầu vào** (ví dụ id chẵn trả A, lẻ trả B) thì dùng {{thenAnswer(inv -> ...)}}. Nếu cần đếm số lần để trả khác nhau vô hạn thì kết hợp {{thenReturn(...).thenReturn(...)}} hoặc {{Answer}} tự tăng. Cẩn thận: giá trị cuối lặp mãi có thể che lỗi "gọi quá số lần mong đợi".`
},
{
  id: 'qz-testing-056',
  topic: 'testing', level: 'senior',
  multi: true,
  q: `Về @SpringBootTest và việc tái sử dụng context giữa các test class (context caching). Phát biểu nào đúng? (Chọn 2)
~~~java
@SpringBootTest
class ATest { @Autowired OrderService s; }
~~~`,
  options: [
    'Spring Test Framework cache context theo bộ cấu hình (annotations, active profile, property...); các class có cấu hình giống nhau dùng lại cùng một context đã khởi tạo',
    'Đặt @DirtiesContext(classMode = BEFORE_CLASS/AFTER_CLASS) giúp tái sử dụng context giữa các class, làm test nhanh hơn',
    'Mỗi @SpringBootTest luôn tạo context mới, không bao giờ dùng lại',
    'Thêm @MockBean khác nhau giữa các class KHÔNG tạo context mới, nên cache luôn hit',
    'Context cache giúp giảm thời gian test nhưng state (static, cache trong bean singleton) có thể rò rỉ giữa các class dùng chung context'
  ],
  answer: [0, 4],
  explain: `**Đáp án đúng: context được cache theo cấu hình và dùng lại; state singleton/static có thể rò rỉ.**

### Vì sao đúng
- **Context caching**: Spring Test giữ một hoặc nhiều {{ApplicationContext}} theo **key** gồm các yếu tố tạo context (class test, annotations như {{@SpringBootTest}}/{{@ActiveProfiles}}, {{@TestPropertySource}}, thứ tự {{ContextCustomizer}}...). Hai class có key giống nhau **dùng lại** context đã tạo, tiết kiệm 1–5 giây khởi động mỗi class. Đây là lý do nên **giữ cấu hình test thống nhất** giữa các class.
- **Rò rỉ state**: vì context (và mọi bean singleton trong nó) được **dùng chung**, một test làm bẩn state (ghi field static, put vào cache nội bộ, đổi dữ liệu DB) sẽ ảnh hưởng class sau. Phải tự reset trong {{@BeforeEach}}/{{@AfterEach}} hoặc dùng {{@DirtiesContext}} khi thật sự cần.

### Vì sao các phương án còn lại sai
- **@DirtiesContext giúp tái sử dụng context**: sai — {{@DirtiesContext}} **buộc** bỏ context khỏi cache và nạp lại → **chậm hơn** (không tái sử dụng), đôi khi cần để cô lập state.
- **Mỗi class context mới**: sai, mục đích của cache là dùng lại.
- **@MockBean khác nhau KHÔNG tạo context mới**: **ngược lại** — mỗi tổ hợp {{@MockBean}}/{{@MockitoBean}} khác nhau tạo **key khác** → **context mới**, làm cache miss và test chậm. Đây là bẫy hay gặp.

> Senior tip: thống nhất một "base test class" chung cấu hình để tối đa hoá cache hit. Tránh rải rác {{@MockBean}} với tập mock khác nhau — mỗi biến thể là một context riêng ngốn RAM và thời gian.`
},
{
  id: 'qz-testing-057',
  topic: 'testing', level: 'senior',
  q: `Bạn chỉ muốn test việc (de)serialize JSON của một DTO (Jackson), không cần web server, không cần DB. Slice test nào phù hợp nhất?
~~~java
@JsonTest
class OrderJsonTest { @Autowired JacksonTester<Order> tester; }
~~~`,
  options: [
    '@SpringBootTest đầy đủ',
    '@WebMvcTest',
    '@JsonTest',
    '@DataJpaTest'
  ],
  answer: 2,
  explain: `**Đáp án đúng: @JsonTest.**

### Vì sao đúng
{{@JsonTest}} là test slice chuyên cho **Jackson (JSON)**: nó chỉ nạp các auto-config liên quan {{ObjectMapper}}, {{JacksonTester}}, {{@JsonComponent}}, module Jackson... **không** nạp controller, service, repository, web server. {{JacksonTester}} cho phép {{tester.write(order)}} và {{tester.read(...)}} để kiểm tra serialize/deserialize, field name, date format... Nhanh (vài chục ms), đúng trọng tâm.

### Vì sao các phương án còn lại sai
- **@SpringBootTest đầy đủ**: nạp cả app, khởi động mọi thứ, chậm; thừa cho việc chỉ kiểm JSON.
- **@WebMvcTest**: slice cho tầng web (controller + MockMvc), không phải để test thuần Jackson; tuy có nạp converter nhưng nặng hơn và không có {{JacksonTester}} tiện lợi.
- **@DataJpaTest**: slice cho JPA/DB, hoàn toàn không liên quan JSON.

> Senior tip: các slice ({{@JsonTest}}, {{@WebMvcTest}}, {{@DataJpaTest}}) đều **roll back** test và **không** thay DB thật (trừ khi cấu hình). Dùng đúng slice giúp test nhanh và tránh phải mock những thứ không liên quan.`
},
{
  id: 'qz-testing-058',
  topic: 'testing', level: 'senior',
  q: `Trong @DataJpaTest, bạn muốn persist một entity rồi đọc lại để test. Ngoài repo, Spring cung cấp sẵn helper nào để thao tác EntityManager (persist, flush, clear) ngay trong test?
~~~java
@DataJpaTest
class RepoTest {
  @Autowired TestEntityManager em;
  @Autowired OrderRepo repo;
}
~~~`,
  options: [
    'EntityManagerFactory',
    'TestEntityManager',
    'JdbcTemplate',
    'DataSource'
  ],
  answer: 1,
  explain: `**Đáp án đúng: TestEntityManager.**

### Vì sao đúng
{{TestEntityManager}} là helper chỉ có trong test (do {{@DataJpaTest}} tự nạp), bọc {{EntityManager}} và thêm các method tiện cho test: {{em.persistAndFlush(o)}} (persist + flush để có id ngay), {{em.find(Order.class, id)}}, {{em.clear()}} (xoá persistence context để lần đọc sau đi thật xuống DB, tránh cache L1 che kết quả). Nó giúp test repository mà không phải tự xử lý transaction thủ công.

### Vì sao các phương án còn lại sai
- **EntityManagerFactory**: là factory để tạo {{EntityManager}}, không phải helper thao tác trực tiếp; dùng nó phải tự mở/đóng em và quản transaction, rườm rà.
- **JdbcTemplate**: chạy SQL thô, bỏ qua JPA lifecycle, không hợp để test repository qua ORM.
- **DataSource**: chỉ là nguồn kết nối, không thao tác entity.

> Senior tip: hay dùng {{em.persistAndFlush}} rồi {{em.clear()}} trước khi gọi repo để đảm bảo test đọc từ DB chứ không từ cache L1 của persistence context — nếu không, bạn có thể test nhầm chính object trong bộ nhớ.`
},
{
  id: 'qz-testing-059',
  topic: 'testing', level: 'senior',
  multi: true,
  q: `Về BDDMockito (given/willReturn) so với Mockito thường (when/thenReturn). Phát biểu nào đúng? (Chọn 2)
~~~java
given(repo.findById(1)).willReturn(Optional.of(order)); // BDD
when(repo.findById(1)).thenReturn(Optional.of(order));    // thường
~~~`,
  options: [
    'given(...).willReturn(...) và when(...).thenReturn(...) làm cùng một việc, chỉ khác phong cách đọc (BDD "Given-When-Then" đọc như tiếng Anh)',
    'given/willReturn chậm hơn when/thenReturn nên không nên dùng',
    'Với void method, BDD dùng willDoNothing().given(mock).method(); with when thì dùng doNothing().when(mock).method()',
    'BDDMockito không hỗ trợ verify, chỉ hỗ trợ stubbing',
    'given chỉ dùng được với @MockBean của Spring, không dùng với mock thuần'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: cùng chức năng khác phong cách; void method dùng willDoNothing().given(...).**

### Vì sao đúng
- **Cùng chức năng**: {{given(x).willReturn(y)}} tương đương {{when(x).thenReturn(y)}}; {{given(x).willThrow(e)}} ~ {{when(x).thenThrow(e)}}. Khác biệt thuần **phong cách**: BDD đọc liền mạch "Given điều kiện → When hành động → Then kết quả", hợp với {{@DisplayName}} tiếng Việt và cấu trúc Given/When/Then.
- **Void method**: {{when(void)}} không compile nên phải dùng {{doNothing().when(mock).method()}}. BDD có bản đối xứng {{willDoNothing().given(mock).method()}} (và {{willThrow(e).given(mock).method()}}).

### Vì sao các phương án còn lại sai
- **Chậm hơn**: sai, chỉ là wrapper gọi lại API cũ, hiệu năng như nhau.
- **Không hỗ trợ verify**: sai, BDD có {{then(mock).should().method()}} thay cho {{verify}}.
- **Chỉ dùng với @MockBean**: sai, BDDMockito là lớp tiện ích thuần Mockito, dùng với {{@Mock}} bình thường.

> Senior tip: chọn một phong cách và **nhất quán** trong dự án. Nhiều team thích BDD cho service test vì test đọc như đặc tả nghiệp vụ. Dù chọn gì, tránh trộn when và given trong cùng một test gây rối.`
},
{
  id: 'qz-testing-060',
  topic: 'testing', level: 'senior',
  q: `Method {{service.find(id)}} ném {{NotFoundException}} (checked exception) khi không thấy. Bạn muốn test đúng hành vi "ném exception này" một cách gọn gàng. Cách viết đúng?
~~~java
assertThrows(NotFoundException.class, () -> service.find(999));
~~~`,
  options: [
    'assertThrows(NotFoundException.class, service.find(999));',
    'try { service.find(999); fail("phải ném"); } catch (NotFoundException e) { }',
    'assertThrows(NotFoundException.class, () -> service.find(999));',
    'assertDoesNotThrow(() -> service.find(999));'
  ],
  answer: 2,
  explain: `**Đáp án đúng: assertThrows(NotFoundException.class, () -> service.find(999)).**

### Vì sao đúng
{{assertThrows}} nhận kiểu exception mong đợi và một {{Executable}} (lambda). Với checked exception như {{NotFoundException}}, lambda {{() -> service.find(999)}} vẫn compile vì {{Executable.execute()}} khai báo {{throws Throwable}}. JUnit chạy lambda, nếu ném đúng kiểu (hoặc subtype) thì pass và **trả về** exception để assert thêm message; nếu không ném hoặc ném kiểu khác thì fail. Gọn, không quên {{fail()}}.

### Vì sao các phương án còn lại sai
- **Truyền kết quả trực tiếp**: {{service.find(999)}} được **đánh giá ngay** khi dựng tham số, ném exception **trước khi** {{assertThrows}} chạy → test báo lỗi chứ không phải pass có kiểm soát.
- **try/catch + fail thủ công**: chạy được nhưng dài dòng; dễ quên {{fail()}} (khi không ném, test pass oan), và không trả về exception để kiểm message.
- **assertDoesNotThrow**: khẳng định **không** ném, ngược hoàn toàn yêu cầu.

> Senior tip: muốn kiểm thêm nội dung, dùng {{NotFoundException ex = assertThrows(...); assertEquals("không thấy id 999", ex.getMessage());}}. Với lambda cần ném checked exception khác, {{assertThrows}} vẫn nhận (Executable throws Throwable) nên không cần try/catch bọc.`
},
{
  id: 'qz-api-066',
  topic: 'api', level: 'mid',
  q: `API {{DELETE /orders/42}} xóa đơn hàng thành công và server không cần gửi lại nội dung gì cho client. Mã trạng thái HTTP phù hợp nhất là gì?`,
  options: [
    '200 OK kèm body JSON {"message": "đã xóa"}',
    '201 Created kèm header Location trỏ tới đơn đã xóa',
    '204 No Content, không có body',
    '404 Not Found vì đơn hàng đã không còn'
  ],
  answer: 2,
  explain: `**Đáp án đúng: 204 No Content, không có body.**

### Vì sao đúng
{{204 No Content}} nghĩa là server đã xử lý yêu cầu thành công, nhưng **không có nội dung** cần gửi lại. Thường dùng cho {{DELETE}} (xóa xong không còn gì để trả) hoặc {{PUT/PATCH}} cập nhật mà không muốn gửi lại representación. Client biết thao tác thành công từ mã 2xx, không cần phân tích body.

### Ví dụ số liệu
~~~text
DELETE /orders/42
HTTP/1.1 204 No Content
(rỗng, không có body)
~~~

### Vì sao các phương án còn lại sai
- **200 OK kèm body**: chạy được, nhưng gửi body rác ("đã xóa") tốn băng thông và client không cần; 204 tinh gọn hơn cho thao tác xóa.
- **201 Created**: dùng khi **tạo mới** resource (ví dụ {{POST}} tạo đơn, xem câu qz-api-014), không dùng khi xóa.
- **404 Not Found**: dùng khi resource **không tồn tại** trước khi xóa; ở đây xóa thành công nên không phải 404. (Một số API chọn trả 204 cả khi đơn đã bị xóa trước đó, vì hiệu ứng "đơn không còn" đã đạt — xem câu qz-api-008.)

> Senior tip: với {{DELETE}}, nhiều team trả 204 cho cả hai trường hợp (đơn vừa xóa và đơn đã bị xóa trước đó), vì từ góc nhìn client kết quả là như nhau: đơn không còn. Nếu cần phân biệt, hãy ghi rõ trong tài liệu API.`
},
{
  id: 'qz-api-067',
  topic: 'api', level: 'senior',
  q: `Bài viết {{GET /articles/42}} lần đầu server trả kèm header {{Last-Modified: Wed, 21 Oct 2026 07:20:50 GMT}}. Lần sau client gửi lại kèm {{If-Modified-Since: Wed, 21 Oct 2026 07:20:50 GMT}}. Nếu bài viết **không đổi** kể từ thời điểm đó, server nên trả gì?`,
  options: [
    '200 OK kèm body đầy đủ như lần đầu',
    '304 Not Modified, không body, client dùng lại bản cache',
    '412 Precondition Failed',
    '206 Partial Content'
  ],
  answer: 1,
  explain: `**Đáp án đúng: 304 Not Modified, không body.**

### Cái gì và vì sao cần
{{Last-Modified}} là header response ghi **ngày giờ chỉnh sửa lần cuối** của tài liệu. {{If-Modified-Since}} là header request client gửi lên hỏi: "tài liệu đã thay đổi kể từ thời điểm này chưa?". Hai header tạo thành **conditional request** (request có điều kiện): nếu chưa đổi, server trả 304 và client dùng bản đang có trong cache, tiết kiệm băng thông và thời gian tải.

### Hoạt động thế nào
1. Lần đầu: server trả {{200 OK}} kèm body bài viết và header {{Last-Modified}}.
2. Client lưu bản sao kèm thời điểm đó.
3. Lần sau: client gửi {{If-Modified-Since}} với thời điểm đã lưu.
4. Nếu bài viết vẫn cũ: server trả {{304 Not Modified}}, không body → client dùng bản cache.
5. Nếu đã sửa: server trả {{200 OK}} kèm body mới và {{Last-Modified}} mới.

### Nhược điểm quan trọng (lỗi hay gặp)
Thời gian trong {{Last-Modified}} chỉ chính xác tới **giây**. Nếu bài viết được sửa **hai lần trong cùng một giây**, giá trị {{Last-Modified}} không đổi, client gửi {{If-Modified-Since}} cũ → server vẫn trả 304 → client dùng **dữ liệu cũ (stale)**. Đây là lý do ưu tiên dùng {{ETag}} (mã hash nội dung, chính xác tới byte) thay vì hoặc kết hợp với {{Last-Modified}}.

### Vì sao các phương án còn lại sai
- **200 OK kèm body đầy đủ**: đúng về mặt kỹ thuật nhưng lãng phí; chính là điều 304 sinh ra để tránh.
- **412 Precondition Failed**: dùng khi {{If-Match}} (dành cho ghi) thất bại, không dùng cho {{If-Modified-Since}} trên GET.
- **206 Partial Content**: dùng khi client chỉ muốn tải **một phần** file (ví dụ resume download, xem câu qz-api-068), không dùng cho caching.

> Senior tip: {{Last-Modified}} và {{ETag}} có thể cùng dùng trên một response; client sẽ ưu tiên {{ETag}} nếu cả hai có. Đặt {{Last-Modified}} từ cột {{updated_at}} của DB là phổ biến, nhưng nhớ nhược điểm độ chính xác giây.`
},
{
  id: 'qz-api-068',
  topic: 'api', level: 'senior',
  q: `Client muốn tải file báo cáo lớn (5 MB) nhưng mạng bị gián đoạn ở byte thứ 1 MB. Client gửi header {{Range: bytes=1048576-4194303}} để yêu cầu đoạn từ 1 MB đến 4 MB. Server nên trả mã nào và header gì?`,
  options: [
    '200 OK kèm toàn bộ file 5 MB',
    '416 Range Not Satisfiable vì file bị cắt',
    '304 Not Modified vì client đã có một phần file',
    '206 Partial Content kèm header {{Content-Range: bytes 1048576-4194303/5242880}}'
  ],
  answer: 3,
  explain: `**Đáp án đúng: 206 Partial Content kèm Content-Range.**

### Cái gì và vì sao cần
{{206 Partial Content}} nghĩa là server **thành công và trả về một đoạn (phần) của tài liệu**, không phải toàn bộ. Dùng cho **tải file lớn theo đoạn** (ví dụ video, bản sao lưu) và **resume download** (tải tiếp từ nơi bị ngắt). Client gửi header {{Range}} cho biết đoạn byte muốn nhận; server phản hồi 206 kèm header {{Content-Range}} ghi đoạn thực sự trả về và tổng kích thước.

### Hoạt động thế nào
~~~text
Request:  Range: bytes=1048576-4194303   (từ byte 1 MB đến 4 MB)
Response: 206 Partial Content
          Content-Range: bytes 1048576-4194303/5242880
          Content-Length: 3145728
          (body: 3 MB đoạn file)
~~~
5242880 là tổng kích thước file (5 MB). Client nối đoạn này vào đoạn đã tải trước (0–1 MB) và tiếp tục tải phần còn lại.

### Vì sao các phương án còn lại sai
- **200 OK kèm toàn bộ file**: bỏ qua header {{Range}}, client phải tải lại từ đầu, tốn băng thông và thời gian.
- **416 Range Not Satisfiable**: dùng khi đoạn yêu cầu **không hợp lệ** (ví dụ yêu cầu byte 10 MB của file 5 MB), không phải trường hợp này.
- **304 Not Modified**: dùng cho caching (xem câu qz-api-067), không liên quan tải đoạn file.

> Senior tip: để hỗ trợ resume, server phải nhận header {{Range}} và trả 206; nếu server bỏ qua {{Range}} và trả 200 toàn bộ, trình duyệt/đầu tải không thể nối đoạn đã có. Đồng thời nên gửi {{Accept-Ranges: bytes}} để client biết endpoint hỗ trợ tải theo đoạn.`
},
{
  id: 'qz-api-069',
  topic: 'api', level: 'senior',
  q: `File CSS {{main.a1b2c3.css}} có tên kèm mã băm (hash) của nội dung. Bạn đặt header {{Cache-Control: public, max-age=31536000, immutable}}. Người dùng nhấn F5 reload trang trong vòng 1 năm. Trình duyệt xử lý ra sao?`,
  options: [
    'Luôn gửi request kiểm tra lại server (revalidate) trước khi dùng CSS cũ',
    'Chỉ dùng cache nếu có kết nối internet, mất mạng thì không load được',
    'Xóa cache ngay lập tức vì immutable có nghĩa nội dung không được thay đổi',
    'Trong 1 năm, trình duyệt dùng CSS từ cache ngay cả khi nhấn F5, không gọi server'
  ],
  answer: 3,
  explain: `**Đáp án đúng: trong 1 năm, trình duyệt dùng CSS từ cache ngay cả khi nhấn F5, không gọi server.**

### Cái gì và vì sao cần
{{immutable}} là giá trị của header {{Cache-Control}} (mô tả trong RFC 8246) khẳng định: **bản response sẽ không bao giờ thay đổi trong thời gian {{max-age}}**. Vì nội dung không đổi, trình duyệt **không cần revalidate** (gửi request hỏi server) ngay cả khi người dùng nhấn F5/Ctrl+R; chỉ dùng bản cache cho đến khi hết hạn. Điều này tiết kiệm request và làm trang load nhanh hơn lần tới.

### Tại dùng kèm hash trong tên file
Tên file {{main.a1b2c3.css}} chứa hash của nội dung. Nếu equipe sửa CSS, nội dung đổi → hash đổi → tên file mới (ví dụ {{main.z9y8x7.css}}). Trình duyệt coi là file khác, tải bản mới; file cũ vẫn giữ cache cho đến hết hạn. Kỹ thuật này gọi **cache busting** (đẩy cache cũ ra ngoài) mà không cần xóa cache thủ công.

### Ví dụ số liệu
Trang web có 20 file tĩnh (CSS, JS, hình ảnh) tổng 2 MB. Với {{immutable}}, lần thứ hai vào trang trình duyệt có thể gửi **0 request** cho các file này thay vì 20 request revalidate, tiết kiệm hàng trăm KB và vài giây trên mạng di động.

### Vì sao các phương án còn lại sai
- **Luôn revalidate**: đó là hành vi của {{no-cache}} (xem câu qz-api-015), không phải {{immutable}}.
- **Xóa cache ngay lập tức**: {{immutable}} không có nghĩa "nội dung không đổi vĩnh viễn"; nó chỉ cam kết không đổi trong khoảng {{max-age}}. Sau khi hết hạn, trình duyệt sẽ revalidate như bình thường.
- **Phải có internet**: dùng cache hoàn toàn không cần kết nối, ngược lại với những gì phương án nói.

> Senior tip: chỉ đặt {{immutable}} cho tài nguyên **thực sự không đổi** trong thời hạn (file kèm hash, hình ảnh sản phẩm cũ...). Đừng dùng cho HTML trang chủ hoặc JSON API có dữ liệu thay đổi, nếu không người dùng sẽ không thấy bản mới cho đến khi hết hạn.`
},
{
  id: 'qz-api-070',
  topic: 'api', level: 'senior',
  q: `API {{PATCH /articles/42}} yêu cầu client phải gửi header {{If-Match}} với ETag hiện tại, để tránh hai người cùng sửa ghi đè lẫn nhau. Một client quên gửi {{If-Match}} và chỉ gửi body JSON mới. Theo RFC 6585, server nên trả mã nào?`,
  options: [
    '412 Precondition Failed vì điều kiện không khớp',
    '409 Conflict vì dữ liệu xung đột',
    '400 Bad Request vì request thiếu thông tin',
    '428 Precondition Required, yêu cầu client gửi header điều kiện (If-Match)'
  ],
  answer: 3,
  explain: `**Đáp án đúng: 428 Precondition Required.**

### Cái gì và vì sao cần
{{428 Precondition Required}} (RFC 6585) nghĩa là server **bắt buộc** request phải kèm header điều kiện (ví dụ {{If-Match}} hoặc {{If-Unmodified-Since}}) nhưng client **không gửi**. Phân biệt với {{412 Precondition Failed}}: 412 là client **đã gửi** điều kiện nhưng điều kiện **sai** (ETag không khớp phiên bản hiện tại); 428 là client **chưa gửi gì** nên server không thể xác định phiên bản nào đang sửa.

### Hoạt động thế nào
1. Người A mở bài viết, server trả {{ETag: "v7"}}.
2. Người A sửa, gửi {{PATCH /articles/42}} kèm {{If-Match: "v7"}} → thành công, ETag thành "v8".
3. Người B mở bài viết cũng nhận "v7", nhưng gửi {{PATCH}} **thiếu** {{If-Match}} → server trả {{428}}: "bạn phải gửi If-Match trước khi được phép sửa".
4. Nếu người B gửi {{If-Match: "v7"}} khi hiện tại là "v8" → server trả {{412 Precondition Failed}} (xem câu qz-api-048).

### Vì sao các phương án còn lại sai
- **412 Precondition Failed**: chỉ khi client **đã gửi** If-Match nhưng giá trị cũ; ở đây client không gửi header nào.
- **409 Conflict**: dùng khi xung đột về **trạng thái nghiệp vụ** (ví dụ tên đăng nhập đã tồn tại, xem câu qz-api-075), không phải thiếu header điều kiện.
- **400 Bad Request**: dùng khi request **lỗi cú pháp** (JSON hỏng, thiếu trường bắt buộc), không phải vì thiếu header điều kiện HTTP.

> Senior tip: nếu muốn **ép mọi client phải xử lý xung đột**, trả 428 khi thiếu {{If-Match}} (hoặc {{If-Unmodified-Since}}) trên PUT/PATCH/DELETE. Kết hợp với cột {{version}} của JPA (xem câu qz-jpa-024) để phía DB cũng từ chối ghi đè.`
},
{
  id: 'qz-api-071',
  topic: 'api', level: 'lead',
  multi: true,
  q: 'API giới hạn kích thước file upload và độ dài query string. Nhiều client upload file quá lớn hoặc gửi query string dài ngáf. Phát biểu nào về mã trạng thái là đúng? (Chọn 2)',
  options: [
    '{{415 Unsupported Media Type}} dùng khi body upload file quá lớn',
    '{{413 Payload Too Large}}: nội dung request (ví dụ body upload file) vượt quá giới hạn mà server muốn nhận',
    '{{413}} dùng khi response trả về quá lớn, client không đọc hết',
    '{{414 URI Too Long}}: query string hoặc đường dẫn URL quá dài, server không xử lý được'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: 413 cho request body quá lớn; 414 cho URI/query string quá dài.**

### Cái gì và vì sao cần
- **{{413 Payload Too Large}}** (RFC 9110): server từ chối xử lý vì **request body** quá lớn so với giới hạn (ví dụ upload ảnh 50 MB trong khi giới hạn 10 MB). Server có thể kèm header {{Retry-After}} nếu đây là giới hạn tạm thời.
- **{{414 URI Too Long}}**: server từ chối vì **URI** (đường dẫn kèm query string) quá dài. Thường xảy ra khi client đưa quá nhiều tham số vào query string thay vì gửi body POST.

### Ví dụ số liệu
~~~text
POST /upload   Content-Length: 52428800   (50 MB, giới hạn 10 MB)
-> 413 Payload Too Large

GET /search?q=a&... (URL 30.000 ký tự, giới hạn 8.000)
-> 414 URI Too Long
~~~

### Vì sao các phương án còn lại sai
- **415 Unsupported Media Type**: dùng khi **định dạng** body không được hỗ trợ (ví dụ gửi XML khi API chỉ nhận JSON, xem câu qz-api-021), không dùng khi body quá lớn.
- **413 dùng cho response quá lớn**: sai, 413 chỉ về request body gửi từ client lên; response lớn không có mã trạng thái riêng cho trường hợp này.

> Senior tip: đặt giới hạn upload (ví dụ {{spring.servlet.multipart.max-file-size=10MB}}) và giới hạn URI (server container như Tomcat có {{maxHttpHeaderSize}}) phù hợp; trả 413/414 kèm message rõ ràng giúp client biết phải giảm kích thước file hay đổi cách gọi API.`
},
{
  id: 'qz-api-072',
  topic: 'api', level: 'lead',
  q: `Server trả {{GET /products/42}} kèm {{ETag: "abc123"}} và body giá 100.000 đồng. Sau đó admin đổi giá thành 120.000 đồng **nhưng nhầm để ETag vẫn là "abc123"**. Client lần sau gửi {{If-None-Match: "abc123"}}. Điều gì xảy ra và lỗi gì?`,
  options: [
    '200 OK kèm body mới 120.000 và ETag mới',
    '412 Precondition Failed',
    '304 Not Modified, client dùng lại bản cache giá 100.000 đồng → hiển thị dữ liệu cũ (stale)',
    '409 Conflict vì ETag trùng'
  ],
  answer: 2,
  explain: `**Đáp án đúng: server trả 304 Not Modified, client dùng lại bản cache giá cũ → dữ liệu stale.**

### Cái gì và vì sao cần
{{ETag}} là mã biểu diễn **phiên bản** của tài liệu (thường là hash của nội dung, gọi là representation). Header {{If-None-Match}} dùng trong **conditional GET**: client nói "cho tôi bản mới chỉ nếu ETag thay đổi". Nếu ETag khớp, server trả {{304 Not Modified}} và client dùng bản cache. Nhìn chung 304 tiết kiệm băng thông, nhưng chỉ an toàn khi **ETag luôn thay đổi kèm theo nội dung thay đổi**.

### Hoạt động thế nào (lỗi ở đâu)
1. Server trả ETag "abc123" kèm giá 100.000 đồng; client cache.
2. Admin đổi giá 120.000 đồng, **nhầm không đổi ETag** (vẫn "abc123").
3. Client gửi {{If-None-Match: "abc123"}}; server so sánh: ETag hiện tại "abc123" === ETag client → trả {{304}}.
4. Client hiểu "chưa đổi", dùng lại bản cache giá 100.000 đồng → người dùng thấy **giá cũ**, đơn hàng tính sai tiền.

### Nguyên nhân gốc
ETag được sinh từ nội dung cũ nhưng không được tính lại khi nội dung đổi. Quy tắc: **bất kỳ byte nào của representation (biểu diễn, tức bytes server gửi về) thay đổi (giá, khoảng trắng, thứ tự thuộc tính JSON, encoding) thì ETag mạnh phải thay đổi**. Nếu không, conditional request sẽ bất chính.

### Vì sao các phương án còn lại sai
- **200 OK kèm body mới**: chỉ xảy ra khi ETag **không khớp**; ở đây khớp nên server không cần gửi body.
- **412 Precondition Failed**: dùng cho {{If-Match}} trên ghi (PUT/PATCH), không cho {{If-None-Match}} trên GET.
- **409 Conflict**: dùng cho xung đột trạng thái nghiệp vụ, không phải sai ETag.

> Senior tip: sinh ETag từ hash nội dung (hoặc cột {{version}} của DB) và tính lại **mỗi lần nội dung đổi**. Nếu dùng CDN/cache phía sau, một ETag cũ còn hiệu lực có thể làm hàng nghìn client thấy dữ liệu cũ trong thời gian dài.`
},
{
  id: 'qz-api-073',
  topic: 'api', level: 'senior',
  q: `Client đang tải file video 100 MB, mạng ngắt ở byte 50 MB. Client muốn tải tiếp từ byte 50 MB, nhưng sợ file đã được cập nhật giữa lúc. Client gửi header {{Range: bytes=52428800-}} kèm {{If-Range: "v9"}}. File hiện tại trên server vẫn có ETag "v9". Server nên trả gì?`,
  options: [
    '416 Range Not Satisfiable vì file đã cũ',
    '304 Not Modified vì ETag khớp',
    '200 OK kèm toàn bộ file 100 MB',
    '206 Partial Content kèm đoạn từ byte 50 MB đến cuối'
  ],
  answer: 3,
  explain: `**Đáp án đúng: 206 Partial Content, trả đoạn từ byte 50 MB đến cuối.**

### Cái gì và vì sao cần
{{If-Range}} là header kết hợp giữa **conditional request** và **Range request**: client nói "nếu tài liệu vẫn có ETag này (chưa đổi), hãy trả đoạn tôi yêu cầu; nếu đã đổi, hãy trả **toàn bộ** tài liệu mới (200 OK)". Dùng cho **resume download** an toàn: tránh tình huống nối đoạn mới vào file cũ đã bị thay đổi → file hỏng.

### Hoạt động thế nào
1. Client đã tải 0–50 MB của file có ETag "v9".
2. Mất mạng, sau đó kết nối lại.
3. Client gửi {{Range: bytes=52428800-}} (từ 50 MB đến hết) kèm {{If-Range: "v9"}}.
4. Server kiểm tra ETag hiện tại:
   - Vẫn "v9" → trả {{206 Partial Content}} kèm đoạn từ 50 MB đến cuối.
   - Đã đổi (ví dụ "v10") → trả {{200 OK}} kèm **toàn bộ** file mới, client bỏ đoạn cũ và tải lại từ đầu.

### Ví dụ số liệu
~~~text
Range: bytes=52428800-        (50 MB = 52.428.800 byte)
If-Range: "v9"
-> 206 Partial Content
   Content-Range: bytes 52428800-104857599/104857600
   (body: 50 MB cuối cùng)
~~~
File 100 MB = 104.857.600 byte. Client nối 50 MB đầu + 50 MB sau = file đầy đủ.

### Vì sao các phương án còn lại sai
- **416 Range Not Satisfiable**: chỉ khi đoạn yêu cầu nằm ngoài file (ví dụ yêu cầu byte 200 MB của file 100 MB).
- **304 Not Modified**: dùng cho caching không có Range (xem câu qz-api-067); với Range + If-Range, ETag khớp thì trả 206 đoạn, không phải 304.
- **200 OK toàn bộ file**: chỉ khi ETag đã đổi (file mới); ở đây ETag khớp nên trả 206 đoạn cần.

> Senior tip: {{If-Range}} cũng có thể dùng với {{If-Modified-Since}} thay vì ETag, nhưng ETag chính xác hơn vì Last-Modified chỉ chính xác tới giây (xem nhược điểm ở câu qz-api-067).`
},
{
  id: 'qz-api-074',
  topic: 'api', level: 'senior',
  multi: true,
  q: 'API có tính năng chỉnh sửa nội dung và yêu cầu kiểm tra phiên bản bằng {{If-Match}}. Hai tình huống: (1) client đăng ký email đã được người khác dùng; (2) client gửi {{PUT}} kèm {{If-Match: "v7"}} nhưng bài viết hiện tại là phiên bản "v8". Mã trạng thái đúng cho mỗi tình huống là gì? (Chọn 2)',
  options: [
    'Tình huống 1: {{409 Conflict}} vì email xung đột với trạng thái hiện tại của hệ thống (ràng buộc duy nhất)',
    'Tình huống 1: {{412 Precondition Failed}} vì email đã tồn tại',
    'Tình huống 2: {{412 Precondition Failed}} vì điều kiện {{If-Match}} không khớp phiên bản hiện tại',
    'Tình huống 2: {{409 Conflict}} vì hai client cùng sửa'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: tình huống 1 → 409 Conflict; tình huống 2 → 412 Precondition Failed.**

### Cái gì và vì sao cần
Hai mã đều biểu thị "xung đột" nhưng ở **khác tầng**:
- **{{409 Conflict}}**: xung đột về **trạng thái nghiệp vụ** của resource — ví dụ email đã được tài khoản khác dùng, số dư không đủ để chuyển, tên đăng nhập trùng. Client thường cần **đọc lại trạng thái mới** và điều chỉnh input trước khi retry.
- **{{412 Precondition Failed}}**: điều kiện **HTTP trước** thất bại — client gửi {{If-Match}} (hoặc {{If-Unmodified-Since}}) nhưng phiên bản trên server đã khác. Client nên **tải lại phiên bản mới, kèm ETag mới vào If-Match, rồi gửi lại**.

### Ví dụ
~~~text
Tình huống 1: POST /users  body {email: "lan@example.com"} (đã có người dùng)
-> 409 Conflict  (email trùng, ràng buộc duy nhất)

Tình huống 2: PUT /articles/42  If-Match: "v7"   (hiện tại là "v8")
-> 412 Precondition Failed  (phiên bản cũ, không được ghi đè)
~~~

### Vì sao các phương án còn lại sai
- **Tình huống 1 trả 412**: 412 chỉ khi có header điều kiện như If-Match; đăng ký email không gửi If-Match, và email trùng là xung đột nghiệp vụ, không phải thất bại điều kiện HTTP.
- **Tình huống 2 trả 409**: 409 dùng cho xung đột nghiệp vụ; ở đây có header If-Match và sai phiên bản, nên đúng mã là 412 theo RFC 9110.

> Senior tip: ghi trong tài liệu API rằng endpoint nào trả 409, endpoint nào trả 412, và client xử lý như thế nào (409 → đọc lại trạng thái; 412 → lấy ETag mới rồi gửi lại). Không dùng lẫn lộn sẽ khiến client retry sai cách.`
},
{
  id: 'qz-api-075',
  topic: 'api', level: 'senior',
  q: `{{PUT /users/42}} đổi tên đăng nhập thành "admin", nhưng tên này đã được tài khoản id 99 dùng. Hệ thống ràng buộc tên đăng nhập duy nhất ở database. Server nên trả mã nào?`,
  options: [
    '400 Bad Request vì tên đăng nhập sai định dạng',
    '422 Unprocessable Content vì tên đăng nhập không hợp lệ',
    '200 OK và đặt tên "admin" cho cả hai tài khoản',
    '409 Conflict vì tên đăng nhập đã tồn tại, xung đột với trạng thái hiện tại của hệ thống'
  ],
  answer: 3,
  explain: `**Đáp án đúng: 409 Conflict vì tên đăng nhập đã tồn tại (vi phạm ràng buộc duy nhất).**

### Cái gì và vì sao cần
{{409 Conflict}} nghĩa là request **hiểu được và cú pháp đúng**, nhưng **xung đột với trạng thái hiện tại** của resource hoặc hệ thống, nên server không thể xử lý. Tên đăng nhập "admin" đã thuộc tài khoản id 99 → việc gán tên này cho tài khoản 42 vi phạm quy tắc "một tên đăng nhập chỉ thuộc một tài khoản" → xung đột trạng thái → 409. Client đọc thông báo, chọn tên khác, rồi gửi lại.

### Hoạt động thế nào
1. Client gửi {{PUT /users/42}} kèm body {"username": "admin"}.
2. Server kiểm tra database: tên "admin" đã thuộc tài khoản id 99.
3. Server trả {{409 Conflict}} kèm body giải thích (ví dụ Problem Details, xem câu qz-api-017), không đổi database.
4. Client hiển thị "tên đăng nhập này đã được sử dụng, vui lòng chọn tên khác" cho người dùng.

### Ví dụ số liệu
~~~text
PUT /users/42
{ "username": "admin" }

-> 409 Conflict
{
  "type": "https://api.shop.vn/problems/username-already-exists",
  "title": "Tên đăng nhập đã tồn tại",
  "status": 409,
  "detail": "Tên đăng nhập admin đã được tài khoản 99 sử dụng"
}
~~~

### Vì sao các phương án còn lại sai
- **400 Bad Request**: tên "admin" **đúng định dạng**, cú pháp JSON hợp lệ; lỗi nằm ở việc tên đã bị người khác dùng, không phải sai định dạng.
- **422 Unprocessable Content**: cú pháp đúng nhưng **ngữ nghĩa trường** sai (ví dụ số lượng âm, xem câu qz-api-051); ở đây tên đúng định dạng, chỉ bị trùng với dữ liệu hiện có → 409 chính xác hơn.
- **200 OK và đặt tên cho cả hai**: vi phạm ràng buộc duy nhất, hai tài khoản chia sẻ tên → hỗ trợ khách hàng rất khó xác định ai là ai, lỗi bảo mật.

> Senior tip: 409 kèm body Problem Details giúp client hiển thị lỗi đúng ô (ví dụ gắn lỗi vào ô tên đăng nhập). Không dùng 400 "chung chung" cho mọi lỗi từ client, vì 400/409/422 nói cho client biết cách xử lý khác nhau (400 sửa cách gửi, 409 chọn giá trị khác, 422 sửa giá trị trường).`
}
,
{
  id: 'qz-spring-963',
  topic: 'spring', level: 'senior',
  q: 'Self-invocation @Transactional: transaction mới?',
  options: ['Có', 'Không, bypass proxy', 'Có nếu private', 'Có nếu REQUIRES_NEW'],
  answer: 1,
  explain: `**Đáp án đúng: không, bypass proxy.**

### Vì sao đúng
Self-invocation không qua proxy nên @Transactional bị bỏ qua.

### Vì sao các phương án còn lại sai
- **Có**: sai.
- **private**: không intercept.
- **REQUIRES_NEW**: vẫn bypass.

> Senior tip: tách bean hoặc dùng TransactionTemplate.`
},
{
  id: 'qz-spring-964',
  topic: 'spring', level: 'lead',
  multi: true,
  q: '@Transactional rollback checked exception? (Chọn 2)',
  options: ['Mặc định chỉ RuntimeException', 'rollbackFor=Exception.class', 'Checked tự rollback', 'noRollbackFor', 'rollbackFor phải Error'],
  answer: [0,1],
  explain: `**Đáp án đúng: mặc định RuntimeException; rollbackFor checked.**

### Vì sao đúng
Checked không rollback trừ khi khai báo rollbackFor.

### Vì sao các phương án còn lại sai
- **Checked tự rollback**: sai.
- **noRollbackFor**: ngược lại.
- **phải Error**: sai.

> Senior tip: khai báo rollbackFor rõ ràng.`
},
{
  id: 'qz-spring-965',
  topic: 'spring', level: 'mid',
  q: 'REQUIRES_NEW hành vi?',
  options: ['Suspend + tạo mới', 'Tham gia hiện tại', 'Không tạo', 'Rollback cả ngoài'],
  answer: 0,
  explain: `**Đáp án đúng: suspend + tạo mới.**

### Vì sao đúng
REQUIRES_NEW tạo transaction độc lập.

### Vì sao các phương án còn lại sai
- **Tham gia**: REQUIRED.
- **Không tạo**: NOT_SUPPORTED.
- **Rollback cả ngoài**: sai.

> Senior tip: audit log commit dù main fail.`
},
{
  id: 'qz-spring-966',
  topic: 'spring', level: 'mid',
  q: 'Prototype scope?',
  options: ['Mỗi lần getBean tạo instance mới', 'Singleton mặc định', 'Chỉ tạo mới khi gọi getBean thủ công', '@Lazy quyết định có tạo mới hay không'],
  answer: 0,
  explain: `**Đáp án đúng: mỗi lần getBean tạo instance mới.**

### Vì sao đúng
Prototype scope tạo instance mỗi request từ container, kể cả inject vào singleton qua ObjectFactory/Provider.

### Vì sao các phương án còn lại sai
- **Singleton mặc định**: default scope là singleton, không phải prototype.
- **Chỉ getBean mới**: inject cũng tạo mới khi resolve.
- **@Lazy**: không quyết định scope.

> Senior tip: dùng ObjectFactory/Provider để lấy instance mới đúng lúc.`
},

{
  id: 'qz-spring-967',
  topic: 'spring', level: 'mid',
  q: '@Async điều kiện?',
  options: ['Method public và gọi qua proxy với @EnableAsync', 'Method private vẫn được proxy', 'Method static vẫn được proxy', 'Không cần proxy vẫn chạy async'],
  answer: 0,
  explain: `**Đáp án đúng: method public và gọi qua proxy với @EnableAsync.**

### Vì sao đúng
@Async dựa AOP proxy và cần @EnableAsync; chỉ method public qua bean mới được intercept.

### Vì sao các phương án còn lại sai
- **private/static**: không intercept được.
- **Không cần proxy**: sai, cần proxy.

> Senior tip: enable @EnableAsync và đảm bảo gọi qua bean.`
},

{
  id: 'qz-spring-968',
  topic: 'spring', level: 'lead',
  multi: true,
  q: 'Auto-config @ConditionalOnMissingBean? (Chọn 2)',
  options: ['User bean ưu tiên', 'Chỉ tạo khi chưa có', 'Luôn override', 'Thứ tự không quan trọng', 'Exclude property'],
  answer: [0,1],
  explain: `**Đáp án đúng: user ưu tiên; chỉ tạo khi chưa có.**

### Vì sao đúng
@ConditionalOnMissingBean tránh ghi đè.

### Vì sao các phương án còn lại sai
- **Override**: sai.
- **Thứ tự**: sai.

> Senior tip: customize via Customizer.`
},
{
  id: 'qz-spring-969',
  topic: 'spring', level: 'mid',
  q: '@Profile active?',
  options: ['Bean chỉ tạo khi active', 'Tạo bean dù không active', 'Tạo nhưng không inject', '@ConditionalOnMissingBean'],
  answer: 0,
  explain: `**Tóm tắt:** @Profile chỉ tạo và đăng ký bean khi profile đang khớp; nếu profile không active, bean bị bỏ qua hoàn toàn.

### Vì sao đúng
@Profile gắn vào bean hoặc lớp cấu hình. Spring chỉ tạo bean này vào ApplicationContext khi một profile được khai báo đang active (đặt qua spring.profiles.active, biến môi trường, hoặc @ActiveProfiles trong test). Nếu không profile nào khớp, bean không được tạo, do đó cũng không inject được.

### Vì sao các phương án còn lại sai
- **Tạo bean dù không active**: trái ngược mục đích của @Profile, bean sẽ bị bỏ qua khi profile không active.
- **Tạo nhưng không inject**: @Profile kiểm soát việc tạo/đăng ký bean, không kiểm soát inject; bean đã tạo vẫn có thể inject bình thường.
- **@ConditionalOnMissingBean**: annotation khác, kiểm tra bean chưa tồn tại mới tạo, không liên quan đến profile active.

> Senior tip: kết hợp @Profile với spring.profiles.active để phân tách môi trường dev/test/prod, tránh hard-code bean vào sai môi trường.`
},
{
  id: 'qz-spring-970',
  topic: 'spring', level: 'mid',
  q: 'Bảo vệ Actuator?',
  options: ['Security + expose cần thiết', 'Mở toàn bộ endpoint Actuator', 'Tắt bảo mật cho Actuator', 'Chỉ dùng cổng management'],
  answer: 0,
  explain: `**Tóm tắt:** Actuator hiển thị nhiều endpoint nhạy cảm (thông tin hệ thống, metrics, heap dump...), nên phải kết hợp bảo mật và chỉ expose những endpoint thực sự cần thiết.

### Vì sao đúng
Security + expose cần thiết nghĩa là thêm Spring Security vào classpath, cấu hình xác thực/phân quyền cho các endpoint Actuator, và chỉ set management.endpoints.web.exposure.include cho những endpoint cần (ví dụ health, info). Endpoint nhạy cảm như env, heapdump, threaddump không được expose công khai.

### Vì sao các phương án còn lại sai
- **Mở toàn bộ endpoint Actuator**: expose whole ('*') rò rỉ thông tin hệ thống, metrics, cấu hình cho attacker.
- **Tắt bảo mật cho Actuator**: actuator endpoint không được bảo vệ, attacker có thể truy cập trực tiếp.
- **Chỉ dùng cổng management**: chỉ tách cổng không đủ; vẫn cần authentication, phân quyền và chỉ expose endpoint cần thiết.

> Senior tip: trên prod chỉ expose health và info; heapdump/threaddump chỉ cho nội bộ và cần xác thực chặt chẽ.`
},
{
  id: 'qz-spring-971',
  topic: 'spring', level: 'lead',
  q: 'private method @Transactional?',
  options: ['Không intercept', 'Có, intercept hết', 'Có nếu CGLIB', 'Có nếu JDK proxy'],
  answer: 0,
  explain: `**Tóm tắt:** Phương án private không bị Spring intercept nên @Transactional trên method private không hiệu lực, transaction không bắt đầu.

### Vì sao đúng
Spring @Transactional thực hiện qua proxy (JDK dynamic proxy cho interface, CGLIB cho class). Proxy chỉ intercept các public method được gọi từ bên ngoài bean. Khi một method private được gọi (ngay cả từ public method cùng class), lệnh gọi không đi qua proxy nên Spring không nhìn thấy, không bắt đầu transaction và không rollback.

### Vì sao các phương án còn lại sai
- **Có, intercept hết**: sai — proxy không intercept private method dù method đó có annotation.
- **Có nếu CGLIB**: sai — CGLIB tạo subclass và override method, nhưng private method không thể bị override nên vẫn không intercept được.
- **Có nếu JDK proxy**: sai — JDK proxy chỉ proxy interface, không thay đổi hành vi private method bên trong class.

> Senior tip: nếu cần transactional cho method private, tách logic ra bean riêng và gọi qua bean đó, hoặc đặt @Transactional trên public method wrapper.`
},
{
  id: 'qz-spring-972',
  topic: 'spring', level: 'mid',
  q: 'Self-invocation @Async?',
  options: ['Chạy đồng bộ', 'Async', 'Ném exception', 'Phụ thuộc pool'],
  answer: 0,
  explain: `**Đáp án đúng: chạy đồng bộ.**

### Vì sao đúng
Bypass proxy nên @Async bỏ qua.

### Vì sao các phương án còn lại sai
- **Async**: sai.
- **Exception**: không.

> Senior tip: tách bean hoặc dùng event.`
},
{
  id: 'qz-testing-061',
  topic: 'testing', level: 'mid',
  q: 'Test có method gắn @RepeatedTest(5) (lặp 5 lần) và mỗi lần cần database sạch. Về vòng đời JUnit 5, phát biểu nào đúng?',
  options: [
    'Mỗi lần lặp là một test độc lập: JUnit tạo instance test class mới, chạy @BeforeEach → test → @AfterEach cho mỗi lần (mặc định)',
    '@RepeatedTest chỉ chạy một lần, các lần lặp sau bị bỏ qua, bắt buộc dùng kèm @TestFactory mới có nhiều lần lặp',
    '5 lần lặp chia sẻ cùng một instance test class, @BeforeEach/@AfterEach chỉ chạy một lần trước và sau toàn bộ lớp test',
    '@RepeatedTest bắt buộc phải dùng kèm @ParameterizedTest, không thể dùng đơn lẻ cho bất kỳ test method nào'
  ],
  answer: 0,
  explain: `**Tóm tắt:** Mỗi lần lặp của @RepeatedTest là một test hoàn toàn riêng biệt, có instance mới và vòng đời @BeforeEach/@AfterEach riêng.

### Vì sao đúng
@RepeatedTest(n) lặp lại cùng một test method n lần. Mặc định JUnit 5 dùng vòng đời PER_METHOD: mỗi lần lặp (repetition) được thực thi như một test method độc lập → JUnit tạo instance mới của class test, chạy @BeforeEach → chạy test → chạy @AfterEach. Nhờ vậy database/state bị làm bẩn ở lần này không lan sang lần khác. Có thể inject RepetitionInfo để biết số thứ tự lần lặp và tổng số.

### Ví dụ
~~~java
@RepeatedTest(value = 5, name = "Lần {currentRepetition}/{totalRepetitions}")
void testGoiApi() { ... } // chạy 5 lần, mỗi lần @BeforeEach/@AfterEach riêng
~~~

### Vì sao các phương án còn lại sai
- **@RepeatedTest chỉ chạy một lần**: sai, @RepeatedTest chạy đủ n lần theo khai báo.
- **Chia sẻ instance, @BeforeEach chỉ chạy một lần**: ngược lại, mặc định là instance mới mỗi lần. Chỉ khi dùng @TestInstance(Lifecycle.PER_CLASS) mới chia sẻ instance (xem câu qz-testing-046).
- **Bắt buộc kèm @ParameterizedTest**: sai, dùng đơn lẻ hoàn toàn được. @ParameterizedTest chạy test với input khác nhau, @RepeatedTest chạy cùng input n lần (dùng kiểm tra ổn định, flaky, thời gian).

> Senior tip: dùng @RepeatedTest khi cần phát hiện lỗi ngẫu nhiên (race condition, flaky test) hoặc kiểm tra hành vi dưới tải nhẹ; không lạm dụng để làm chậm test suite.`
},
{
  id: 'qz-testing-062',
  topic: 'testing', level: 'senior',
  q: 'Test cần ghi file tạm (ví dụ xuất PDF, ghi log) rồi kiểm tra nội dung. Cách an toàn nhất để file không đụng nhau giữa các test và tự dọn dẹp sau khi xong?',
  options: [
    'Ghi vào thư mục java.io.tmpdir của hệ thống, nhiều test có thể đụng nhau và JVM không tự xóa file sau mỗi test',
    'Dùng @TempDir (JUnit 5): JUnit cung cấp thư mục tách biệt cho mỗi test (hoặc class), tự xóa sạch khi test kết thúc',
    'Tạo thư mục bằng Files.createTempDirectory trong @BeforeAll nhưng không xóa lại, để rác trong ổ cứng và chia sẻ cho cả class',
    'Ghi vào thư mục dự án (ví dụ target/test-output) để dễ kiểm tra sau khi chạy, nhưng ô nhiễm source control và khác nhau giữa dev và CI'
  ],
  answer: 1,
  explain: `**Tóm tắt:** @TempDir tạo thư mục tạm thời riêng cho từng test method hoặc class, tự động xóa sau khi test kết thúc (pass hay fail đều xóa).

### Vì sao đúng
@TempDir là annotation của JUnit 5 để tạo thư mục tạm thời **riêng biệt** cho test. Test chỉ cần khai báo field Path gắn @TempDir (hoặc tham số của method/lifecycle callback), JUnit tạo thư mục, test ghi file vào đó, và JUnit **xóa toàn bộ thư mục sau khi test kết thúc**. Mục đích: test đọc/ghi file mà không ô nhiễm máy phát triển, không đụng nhau giữa các test chạy song song, và không để rác sau khi chạy xong.

### Hoạt động thế nào
~~~java
class ExportTest {
    @TempDir Path tmpDir; // thư mục riêng cho mỗi test method

    @Test
    void xuatPdf() throws Exception {
        Path file = tmpDir.resolve("report.pdf");
        service.export(file);
        assertTrue(Files.exists(file));
    } // JUnit xóa tmpDir ở đây
}
~~~

### Vì sao các phương án còn lại sai
- **java.io.tmpdir**: là thư mục chung của hệ thống, các test có thể đụng nhau (ghi đè file), và JVM **không tự xóa** file bạn tạo sau mỗi test.
- **Files.createTempDirectory @BeforeAll không xóa**: để rác trong ổ cứng, và nếu tạo trong @BeforeAll thì cùng thư mục chia sẻ cho cả class.
- **Thư mục dự án (target/...)**: ô nhiễm source control, khác nhau giữa môi trường dev và CI, dễ xóa nhầm source thật.

> Senior tip: dùng @TempDir cho mọi test đọc/ghi file; tránh hard-code đường dẫn tuyệt đối (ví dụ C:/temp, /tmp) vì test sẽ hỏng trên hệ điều hành khác.`
},
{
  id: 'qz-testing-063',
  topic: 'testing', level: 'senior',
  multi: true,
  q: `Service có method {{tinhTien()}} gọi method {{tinhThue()}} cùng class. Bạn muốn test {{tinhTien()}} còn tính thuế được xử lý bằng giả. Phát biểu nào đúng về {{@Mock}} và {{@Spy}}? (Chọn 2)`,
  options: [
    '{{@Mock}} tạo đối tượng giả toàn bộ: method chưa stub trả giá trị mặc định (null, 0, false), không chạy code thật',
    '{{@Spy}} bọc đối tượng thật: method không stub vẫn chạy code thật, chỉ những method bạn stub mới bị thay đổi hành vi',
    '{{@Spy}} có thể stub mọi method kể cả private/final vì không dùng proxy',
    '{{@Mock}} và {{@Spy}} hoàn toàn tương đương, dùng cái nào cũng được'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: @Mock tạo giả hoàn toàn; @Spy bọc object thật và chỉ override method bạn stub.**

### Vì sao đúng
- **{{@Mock}}**: Mockito tạo đối tượng giả cho class/interface. Mọi method chưa được stub ({{when(...)}}) trả **giá trị mặc định** của Java (null cho object, 0 cho số, false cho boolean) và **không chạy code thật** bên trong. Dùng khi muốn cách lệ hoàn toàn dependency (DB, API bên ngoài...).
- **{{@Spy}}**: Mockito bọc một **object thật** (có thể gọi {{new OrderService()}}). Method bạn không stub vẫn chạy **code thật**; chỉ method bạn stub mới trả giá trị giả. Hợp khi muốn test một phần class thật, chỉ giả một vài method phức tạp (ví dụ gọi API thanh toán bên trong {{tinhTien()}}).

### Ví dụ
~~~java
OrderService spy = Mockito.spy(new OrderService());
Mockito.doReturn(1000).when(spy).tinhThue("HN"); // chỉ tinhThue bị giả, tinhTien vẫn chạy thật
assertEquals(..., spy.tinhTien());
~~~

### Vì sao các phương án còn lại sai
- **Spy stub private/final**: sai, Spring/Mockito dùng proxy, **không intercept** private/final method (tương tự @Transactional trên private không chạy, xem qz-spring-934).
- **Tương đương**: sai, mục đích khác: mock cách biệt hoàn toàn, spy giữ phần lớn code thật.

> Senior tip: ưu tiên @Mock cho dependency ngoài lớp (repo, client). Chỉ dùng @Spy khi thật sự cần test một method gọi method khác cùng class và không thể tách ra bean riêng.`,
},
{
  id: 'qz-testing-064',
  topic: 'testing', level: 'mid',
  q: 'Dùng MockitoExtension của JUnit 5, bạn stub repo.findById(1) nhưng trong test KHÔNG gọi repo. Khi chạy test bị lỗi gì, và cách sửa đúng là gì?',
  options: [
    'Chạy bình thường, stub không được dùng không ảnh hưởng kết quả, test vẫn pass và Mockito không báo cảnh báo nào',
    'Ném NoSuchElementException vì không tìm thấy stub, nhưng đây là lỗi của Optional không phải của Mockito strict stubs',
    'Ném UnnecessaryStubbingException vì MockitoExtension mặc định dùng STRICT_STUBS: stub không được dùng thì test fail',
    'Bị bỏ qua test mà không báo lỗi gì, Mockito coi stub không dùng là bình thường, không ném exception và không fail test'
  ],
  answer: 2,
  explain: `**Tóm tắt:** MockitoExtension (JUnit 5) bật chế độ Strict Stubs mặc định: mọi stub phải được dùng ít nhất một lần, không thì ném UnnecessaryStubbingException.

### Vì sao đúng
Khi dùng @ExtendWith(MockitoExtension.class) (hoặc @MockitoSettings) với JUnit 5, Mockito mặc định hoạt động ở chế độ **strict stubs**: mọi stub bạn viết phải được **dùng ít nhất một lần** trong test (qua verify hoặc tương tác thực tế). Nếu có stub không dùng → Mockito ném UnnecessaryStubbingException và test fail. Mục đích bắt lỗi test "stub rác": người viết thêm stub cho trường hợp không bao giờ xảy ra, làm test thiếu ý nghĩa và dễ bỏ sót case thật.

### Cách sửa
- Xóa stub không dùng, **hoặc**
- Đánh dấu stub cho phép không dùng: Mockito.lenient().when(repo.findById(1)).thenReturn(...)
~~~java
lenient().when(repo.findById(1)).thenReturn(Optional.of(order));
~~~
Dùng lenient() khi stub đó là dữ liệu mặc định cho nhiều case, không bắt buộc phải dùng trong test cụ thể.

### Vì sao các phương án còn lại sai
- **Chạy bình thường**: đúng với Mockito mặc định (lenient), nhưng **không** đúng với MockitoExtension/JUnit 5 mặc định strict.
- **NoSuchElementException**: không phải lỗi của Mockito trong trường hợp này.
- **Bỏ qua lặng lẽ**: Mockito fail-fast, không bỏ qua.

> Senior tip: strict stubbing là lưu ý tốt nhưng có thể làm test giòn nếu lạm dụng. Chỉ dùng lenient() cho stub thực sự không cần verify; mọi stub quan trọng vẫn nên được verify.`
},
{
  id: 'qz-testing-065',
  topic: 'testing', level: 'senior',
  q: 'Dùng Testcontainers PostgreSQL trong @SpringBootTest (Spring Boot 3.1+). Cách đơn giản nhất để Spring tự nạp connection string, không phải viết @DynamicPropertySource?',
  options: [
    'Đặt spring.datasource.url trong application-test.yml trỏ tới localhost:5432, nhưng mất cách ly và phụ thuộc DB máy dev',
    'Thêm @ServiceConnection trên class test (cùng @Testcontainers + field @Container), Spring Boot tự lấy URL/tên/mật khẩu từ container',
    'Chỉ cần field @Container, Spring Boot tự phát hiện container và cấu hình datasource mà không cần @ServiceConnection',
    'Phải viết @DynamicPropertySource cho mỗi trường, Spring Boot không có cách ngắn gọn hơn và @ServiceConnection không tồn tại'
  ],
  answer: 1,
  explain: `**Tóm tắt:** @ServiceConnection (Spring Boot 3.1+) tự động ánh xạ thông tin kết nối từ Testcontainers container vào spring.datasource.*, loại bỏ @DynamicPropertySource thủ công.

### Vì sao đúng
@ServiceConnection nói với Spring: "container Testcontainers này cung cấp dịch vụ (DB, broker...), hãy tự lấy thông tin kết nối và gán vào spring.datasource.*". Bạn vẫn cần @Testcontainers trên class và field @Container (ví dụ PostgreSQLContainer) để khởi động/đóng container, nhưng **không cần** @DynamicPropertySource viết tay cho URL/user/password.

### Hoạt động thế nào
~~~java
@Testcontainers
@SpringBootTest
@ServiceConnection
class OrderRepositoryTest {
    @Container
    static PostgreSQLContainer<?> pg = new PostgreSQLContainer<>("postgres:16")
        .withDatabaseName("test")
        .withUsername("test")
        .withPassword("test");
    // Spring Boot tự cài spring.datasource.url/username/password từ pg
}
~~~

Hỗ trợ nhiều dịch vụ: PostgreSQL, MySQL, MariaDB, MongoDB, Redis, Kafka, RabbitMQ, Elasticsearch...

### Vì sao các phương án còn lại sai
- **application-test.yml localhost**: mất cách ly (isolation), test phụ thuộc DB máy dev, chạy song song bị xung đột cổng.
- **Chỉ @Container**: container được quản lý vòng đời nhưng Spring chưa biết connection string, vẫn cần @DynamicPropertySource.
- **Phải viết @DynamicPropertySource**: cách cũ (Spring Boot < 3.1), vẫn chạy được nhưng dài dòng hơn.

> Senior tip: dùng @ServiceConnection cho ít boilerplate; kết hợp singleton container (xem câu qz-testing-047) khi nhiều class cùng cần DB để tiết kiệm thời gian khởi động.`
},
{
  id: 'qz-testing-066',
  topic: 'testing', level: 'senior',
  multi: true,
  q: `Mặc định JUnit 5 chạy các test method trong một class theo thứ tự nào, và cách nào để buộc thứ tự ổn định khi thực sự cần? (Chọn 2)`,
  options: [
    'JUnit khẳng định chạy theo thứ tự viết trong file (từ trên xuống dưới)',
    'Mặc định thứ tự **không đảm bảo** (dựa trên reflection/JVM, deterministic trong cùng một phiên bản JVM nhưng có thể khác giữa các phiên bản JDK)',
    'Đặt {{@Order(1)}}, {{@Order(2)}} lên method và {{@TestMethodOrder(MethodOrderer.OrderAnnotation.class)}} trên class',
    'Phải dùng {{@TestMethodOrder(Random.class)}} để test không dính nhau'
  ],
  answer: [1, 2],
  explain: `**Đáp án đúng: mặc định thứ tự không đảm bảo; bắt thứ tự bằng @TestMethodOrder(OrderAnnotation) + @Order.**

### Cái gì và vì sao cần
JUnit 5 không chạy test theo thứ tự bạn viết trong file. Mặc định dùng {{MethodOrderer.Default}}: thứ tự dựa trên reflection của JVM (deterministic trong cùng một phiên bản JVM nhưng **không được đảm bảo**), thường **không giống thứ tự viết** và có thể khác giữa các phiên bản JDK. Thiết kế này ép bạn viết test **độc lập**: mỗi test tự thiết lập dữ liệu, không dựa vào test trước chạy xong. Nếu test A tạo dữ liệu rồi test B dựa vào đó, test sẽ fail oan khi chạy lại hay chạy song song.

### Cách bắt thứ tự (khi thực sự cần)
~~~java
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class SeedTest {
    @Order(1)
    @Test
    void taoDuLieuMau() { ... }

    @Order(2)
    @Test
    void kiemTraDuLieu() { ... }
}
~~~
Có sẵn {{MethodOrderer.Alphanumeric}} (theo tên method), {{MethodOrderer.OrderAnnotation}} (theo {{@Order}}), {{MethodOrderer.Random}} (ngẫu nhiên, dùng để phát hiện test dính nhau).

### Vì sao các phương án còn lại sai
- **Chạy theo thứ tự viết**: sai, JUnit không bảo đảm điều này.
- **Phải dùng Random**: sai, Random là tuỳ chọn để kiểm tra độc lập, không phải bắt buộc. Nên giữ test độc lập thay vì ép thứ tự.

> Senior tip: chỉ ép thứ tự khi không thể tránh (ví dụ seed dữ liệu rồi verify). Thứ tự xấu nhất là ép thứ tự khi không cần; viết test độc lập, mỗi test tự tạo/xóa dữ liệu của mình.`,
},
{
  id: 'qz-testing-067',
  topic: 'testing', level: 'senior',
  q: `Method {{void send()}} của client sẽ ném {{IOException}} khi mạng lỡ. Muốn stub mock ném exception khi gọi method **void**. Cách viết đúng?`,
  options: [
    '{{when(client.send()).thenThrow(new IOException());}} (void method, compile bình thường)',
    '{{doThrow(new IOException.class).when(client).send();}}',
    'Method void không thể stub exception, phải dùng @Mock mới ném được',
    '{{doThrow(new IOException()).when(client).send();}}'
  ],
  answer: 3,
  explain: `**Đáp án đúng: doThrow(new IOException()).when(client).send().**

### Cái gì và vì sao cần
Mockito yêu cầu tham số trong {{when(...)}} là **kết quả của một lời gọi method**. Nhưng gọi method void không trả về kết quả → không compile. Do đó, để stub method void, Mockito cung cấp cú pháp khác: {{doThrow(n exception).when(mock).methodVoid()}}. Nó ném exception khi method đó được gọi trong test. Cùng kiểu: {{doNothing().when(mock).voidMethod()}} (làm gì cả), {{doAnswer(...).when(...)}} (trả lời tùy chỉnh).

### Ví dụ
~~~java
doThrow(new IOException("mất mạng")).when(client).send();
assertThrows(IOException.class, () -> client.send());
~~~

### Vì sao các phương án còn lại sai
- **when(client.send())**: không compile vì {{send()}} là void, không có giá trị để đưa vào when.
- **doThrow(new IOException.class)**: sai cú pháp — class literal phải viết {{IOException.class}} (không có {{new}}); {{new IOException.class}} không biên dịch được.
- **Void không stub được**: sai, stub được bằng doThrow/doNothing/doAnswer.

> Senior tip: method có giá trị trả về dùng {{when(...).thenThrow(...)}}; method void dùng {{doThrow(...).when(...)}}. Không trộn lẫn.`,
},
{
  id: 'qz-testing-068',
  topic: 'testing', level: 'senior',
  q: `Test tốn tài nguyên (khởi động container lớn) nên chỉ chạy khi developer bật thủ công bằng biến môi trường. Annotation JUnit 5 nào hợp lý nhất?`,
  options: [
    '{{@Test(enabled = false)}}: bỏ qua vĩnh viễn, không bật lại được',
    '{{@DisabledIfEnvironmentVariable(named = "RUN_SLOW_TESTS", matches = "true")}}: test BỎ QUA khi biến = true, nên chỉ chạy khi biến khác true/không có — ngược lại mong muốn',
    '{{@EnabledIfEnvironmentVariable(named = "RUN_SLOW_TESTS", matches = "true")}}: test CHỈ chạy khi biến môi trường bằng "true", còn lại bị skip',
    '{{@Disabled}} chỉ dùng được cho class, không dùng cho method'
  ],
  answer: 2,
  explain: `**Đáp án đúng: @EnabledIfEnvironmentVariable — chỉ chạy khi biến môi trường khớp.**

### Cái gì và vì sao cần
JUnit 5 cung cấp các annotation chạy có điều kiện:
- {{@Disabled}}: bỏ qua test (dùng cho method và class).
- {{@EnabledIf}} / {{@DisabledIf}}: điều kiện theo biểu thức EL.
- {{@EnabledIfEnvironmentVariable}} / {{@DisabledIfEnvironmentVariable}}: dựa trên biến môi trường.
- {{@EnabledIfSystemProperty}} / {{@DisabledForJreRange}}...: dựa trên thuộc tính hệ thống, phiên bản JDK...

Muốn test **chỉ chạy khi bật thủ công** → đặt biến môi trường (ví dụ {{RUN_SLOW_TESTS=true}}) rồi gắn {{@EnabledIfEnvironmentVariable(named = "RUN_SLOW_TESTS", matches = "true")}} trên method/class. Khi biến không có hoặc khác "true", JUnit skip test (không chạy, không báo fail).

### Vì sao các phương án còn lại sai
- **enabled = false**: bỏ qua vĩnh viễn, không có cách bật lại qua biến môi trường.
- **@DisabledIfEnvironmentVariable ... matches = "true"**: nghĩa là **bỏ qua khi biến bằng true** — chính là ngược lại yêu cầu.
- **@Disabled chỉ class**: sai, dùng được cả method lẫn class.

> Senior tip: biến môi trường kiểm trên CI (ví dụ GitHub Actions) hoặc máy dev khi cần kiểm tra hiệu năng; test slow không được đưa vào suite chạy mỗi PR vì làm chậm phản hồi.`,
},
{
  id: 'qz-testing-069',
  topic: 'testing', level: 'senior',
  q: 'Test method có @Transactional (Spring rollback transaction khi test xong). Bạn muốn dữ liệu test ghi vào DB **giữ lại** sau khi kết thúc (ví dụ seed dữ liệu tham khảo). Làm thế nào?',
  options: [
    'Thêm @Rollback(false) (hoặc @Commit trên Spring Framework 5.2+/Boot 2.6+) → transaction commit thật, dữ liệu lưu lại trong DB',
    '@Transactional test luôn rollback, không thể giữ dữ liệu sau test và không có cách nào để commit dữ liệu lại',
    'Gọi em.clear() để dữ liệu được lưu vào DB thật, nhưng em.clear chỉ xóa persistence context không ảnh hưởng rollback',
    'Dùng @BeforeEach tạo lại dữ liệu mỗi lần (không liên quan đến giữ dữ liệu) và dữ liệu vẫn bị rollback sau khi test kết thúc'
  ],
  answer: 0,
  explain: `**Tóm tắt:** @Rollback(false) hoặc @Commit cho phép transaction test commit thật thay vì rollback, dữ liệu sẽ còn lại trong DB.

### Vì sao đúng
Khi test method dùng @Transactional (do Spring Test cung cấp), Spring mở transaction bao quanh test và **rollback** khi kết thúc → mục đích là test không để lại rác trong DB. Nhưng một số trường hợp bạn **muốn dữ liệu lưu lại** (ví dụ seed dữ liệu tham khảo, tạo user mẫu cho các test khác). Lúc đó:
- @Rollback(false): bảo Spring **không rollback** → transaction commit, dữ liệu còn trong DB.
- @Commit: ghi rõ ý định commit, ý nghĩa tương tự.

### Ví dụ
~~~java
@Test
@Transactional
@Rollback(false) // hoặc @Commit
void seedDuLieuThamKhao() {
    repo.save(new SanPham("iPhone 16", 25000000));
} // sau test, hàng này vẫn nằm trong DB
~~~

### Cảnh báo
Dữ liệu lưu lại có thể **ô nhiễm test khác** (test pollution): test B đọc DB thấy hàng của test A. Nên dọn dẹp trong @AfterEach, dùng database riêng, hoặc chỉ seed một lần trong container tests.

### Vì sao các phương án còn lại sai
- **Luôn rollback không thể giữ**: sai, @Rollback(false)/@Commit cho phép giữ.
- **em.clear()**: chỉ xóa persistence context (cache L1), không ảnh hưởng transaction rollback của Spring Test.
- **@BeforeEach**: tạo dữ liệu trước mỗi test nhưng vẫn bị rollback sau mỗi test.

> Senior tip: dùng @Commit/@Rollback(false) liêmẫn, chỉ cho dữ liệu thực sự cần lưu (seed). Mọi test business vẫn nên rollback để suite chạy nhanh và độc lập.`
},
{
  id: 'qz-testing-070',
  topic: 'testing', level: 'senior',
  q: 'Test gọi REST API thật qua server nhúng (WebEnvironment.RANDOM_PORT). Library nào phù hợp nhất và lý do?',
  options: [
    'WebTestClient: chỉ chạy được với WebFlux, không dùng được với Spring MVC và không hỗ trợ gọi HTTP thật qua socket',
    'TestRestTemplate không hỗ trợ RANDOM_PORT, bắt buộc phải dùng cổng cố định 8080 và dễ bị xung đột khi nhiều test chạy song song',
    'Cả hai giống hệt nhau, chọn tùy thích và không có sự khác biệt nào về cách sử dụng hay kết quả trả về trong test Spring MVC',
    'TestRestTemplate: client đồng bộ (dựa trên RestTemplate), gọi HTTP thật, dùng được với MOCK, RANDOM_PORT và DEFINED_PORT — phù hợp Spring MVC'
  ],
  answer: 3,
  explain: `**Tóm tắt:** TestRestTemplate là client đồng bộ đơn giản cho gọi HTTP thật trong test Spring MVC, hỗ trợ đầy đủ RANDOM_PORT để tránh xung đột cổng.

### Vì sao đúng
TestRestTemplate là wrapper xung quanh RestTemplate, do Spring Boot cung cấp để test API thật:
- Dùng với @SpringBootTest(webEnvironment = RANDOM_PORT) (hoặc MOCK, DEFINED_PORT): nó lấy cổng thật của server nhúng và gửi HTTP request thật qua socket.
- Phù hợp Stack servlet (Spring MVC), code đơn giản, đồng bộ.
- Kết quả trả về ResponseEntity với status, header, body.

WebTestClient là client reactive (non-blocking) của Spring: chạy được với WebFlux, và cũng chạy được với MVC thông qua MockMvc (chế độ MOCK). API phong cách fluent (.get().uri(...).exchange()), linh hoạt nhưng phức tạp hơn cho trường hợp chỉ cần gọi HTTP thật đơn giản.

### Vì sao các phương án còn lại sai
- **WebTestClient chỉ WebFlux**: sai, nó cũng hỗ trợ Spring MVC (qua MockMvc), nhưng không phải lựa chọn đơn giản nhất ở đây.
- **TestRestTemplate không hỗ trợ RANDOM_PORT**: sai, RANDOM_PORT là trường hợp chính thức dùng TestRestTemplate (giúp tránh đụng cổng 8080 khi chạy song song).
- **Giống hệt nhau**: khác API (đồng bộ vs reactive), khác mức độ cấu hình.

> Senior tip: chọn TestRestTemplate khi chỉ cần gọi API thật và kiểm tra status/JSON đơn giản; chọn WebTestClient khi cần stream SSE, WebSocket, hoặc test reactive. Luôn dùng RANDOM_PORT trong CI để tránh xung đột cổng.`
},
{
  id: 'qz-db-941',
  topic: 'db', level: 'lead',
  q: 'Transaction A ở mức READ COMMITTED đọc hàng đơn hàng id = 5, thấy trạng thái PENDING. Transaction B cập nhật hàng đó thành SHIPPED và commit. A đọc lại cùng hàng id = 5. A thấy gì?',
  options: [
    'Vẫn thấy PENDING, vì READ COMMITTED cũng giữ snapshot trong suốt transaction của A',
    'Thấy SHIPPED, vì mỗi câu lệnh trong READ COMMITTED lấy snapshot mới nhất đã commit tại thời điểm chạy',
    'PostgreSQL báo serialization_failure và buộc A phải retry, dù chỉ là thao tác đọc ở mức READ COMMITTED',
    'A bị tự động rollback vì dữ liệu đã đổi, PostgreSQL hủy transaction của A khi có transaction khác ghi cùng hàng'
  ],
  answer: 1,
  explain: `**Tóm tắt:** Ở mức READ COMMITTED, mỗi câu SELECT chụp snapshot mới → A thấy SHIPPED sau khi B commit (non-repeatable read).

### Vì sao đúng
READ COMMITTED là mức isolation mặc định của PostgreSQL. Ý tưởng: mỗi câu lệnh SQL nhìn thấy một snapshot (bức ảnh dữ liệu) chụp ở thời điểm câu lệnh bắt đầu, bao gồm tất cả thay đổi đã commit trước đó. Lần đọc đầu A thấy PENDING. Sau khi B commit SHIPPED, câu lệnh SELECT tiếp theo của A chụp snapshot mới → thấy SHIPPED. Hiện tượng này gọi là non-repeatable read (đọc lại không khớp) và là cho phép của READ COMMITTED theo tiêu chuẩn SQL.

~~~sql
BEGIN; -- A, READ COMMITTED (mặc định)
SELECT status FROM orders WHERE id = 5; -- PENDING
-- ở bên kia: B cập nhật thành SHIPPED rồi COMMIT
SELECT status FROM orders WHERE id = 5; -- SHIPPED, snapshot mới
COMMIT;
~~~

### Vì sao các phương án còn lại sai
- **Vẫn thấy PENDING**: đó là Repeatable Read (snapshot cố định cả transaction), không phải READ COMMITTED.
- **serialization_failure**: lỗi này chỉ xảy ra ở mức SERIALIZABLE khi có xung đột ghi, không phải chỉ đọc ở READ COMMITTED.
- **Tự động rollback**: PostgreSQL không rollback transaction của bạn chỉ vì dữ liệu bị transaction khác đổi.

> Senior tip: READ COMMITTED phù hợp hầu hết giao diện người dùng, nhưng nếu business logic yêu cầu "đọc rồi tính toán rồi ghi dựa trên giá trị đã đọc" (ví dụ kiểm tra số dư trước khi trừ), READ COMMITTED không đủ — cần SELECT ... FOR UPDATE, câu UPDATE có điều kiện, hoặc mức isolation cao hơn kèm retry.`
},
{
  id: 'qz-db-942',
  topic: 'db', level: 'lead',
  q: 'Hai transaction T1 và T2 cùng mức SERIALIZABLE đều đọc số dư tài khoản id = 7 (100 USD), rồi cả hai cùng trừ 50 USD và commit. PostgreSQL xử lý thế nào?',
  options: [
    'Cả hai commit thành công, số dư cuối là 0 USD (mỗi transaction trừ một lần, lost update xảy ra)',
    'PostgreSQL khóa dòng để T2 chờ T1, không bao giờ báo lỗi 40001 và chờ đến khi T1 commit hoặc rollback',
    'Một transaction bị PostgreSQL từ chối với mã SQLSTATE 40001, ứng dụng bắt lỗi và retry trong transaction MỚI',
    'Mã 40001 chỉ xảy ra ở mức Read Committed, SERIALIZABLE không bao giờ phát hiện xung đột đọc-ghi'
  ],
  answer: 2,
  explain: `**Tóm tắt:** Ở mức SERIALIZABLE, PostgreSQL dùng SSI phát hiện xung đột đọc-ghi → abort một transaction với lỗi 40001, ứng dụng phải retry trong transaction mới.

### Vì sao đúng
SERIALIZABLE của PostgreSQL dùng SSI (Serializable Snapshot Isolation): theo dõi các phụ thuộc đọc-ghi giữa transaction. Nếu hai transaction cùng đọc dữ liệu rồi cùng ghi (rủi ro lost update), PostgreSQL phát hiện xung đột và abort một trong hai với lỗi "could not serialize access due to concurrent update", mã SQLSTATE 40001. Transaction còn lại commit bình thường. Ứng dụng phải bắt lỗi 40001 và làm lại toàn bộ thao tác trong một transaction mới — không được retry trong transaction cũ vì transaction cũ đã bị đánh dấu abort.

### Vì sao các phương án còn lại sai
- **Cả hai commit thành công**: nếu PostgreSQL để y như vậy thì hai lượt trừ 50 đều ghi thành 50 (từ 100) thay vì 0 — lost update, vi phạm serializable.
- **Khóa dòng không bao giờ báo 40001**: SSI không dùng pessimistic lock để chặn; nó cho chạy rồi phát hiện xung đột khi commit bằng lỗi 40001.
- **40001 chỉ Read Committed**: ngược lại, 40001 đặc trưng của SERIALIZABLE (và Repeatable Read khi cập nhật dòng đã đổi); Read Committed đơn thuần không ngăn lost update.

> Senior tip: khi dùng SERIALIZABLE hoặc Repeatable Read trên PostgreSQL, hãy bọc vòng retry ngoài method @Transactional (ví dụ Spring Retry quanh method), và giới hạn số lần thử để tránh vòng lặp vô hạn khi tranh chấp thực sự cao.`
},
{
  id: 'qz-db-943',
  topic: 'db', level: 'mid',
  q: 'Bảng orders sau một sự kiện flash sale có hàng triệu hàng bị UPDATE/DELETE, dung lượng bảng tăng gấp hai nhưng số hàng thực tế không đổi. DBA cần giải phóng trống về hệ điều hành. Phát biểu nào đúng?',
  options: [
    'VACUUM thường ngay lập tức trả toàn bộ dung lượng về hệ điều hành, vì bảng được dọn sạch ngay và không còn chứa hàng đã xóa nào cả hay thu hồi không gian',
    'VACUUM FULL có thể chạy trực tuyến, bảng vẫn đọc ghi bình thường trong suốt quá trình và không cần cửa sổ bảo trì hay ngừng dịch vụ hay ảnh hưởng người dùng',
    'VACUUM FULL chỉ rebuild index, không động vào bảng dữ liệu và chỉ tác động lên cấu trúc index còn lại, dữ liệu hàng vẫn nguyên vẹn và không bị xóa',
    'VACUUM thường đánh dấu hàng đã xóa để tái sử dụng; VACUUM FULL viết lại toàn bộ bảng để trả trống về hệ điều hành, cần khóa toàn bảng nên chạy trong cửa sổ bảo trì'
  ],
  answer: 3,
  explain: `**Tóm tắt:** VACUUM thường chỉ đánh dấu trống để tái dùng trong bảng; VACUUM FULL mới viết lại bảng trả trống về OS, nhưng khóa toàn bảng nên phải chạy lúc bảo trì.

### Vì sao đúng
PostgreSQL dùng MVCC: UPDATE/DELETE không xóa ngay hàng cũ, mà tạo phiên bản mới và đánh dấu hàng cũ là dead tuple. VACUUM thường quét bảng, đánh dấu khoảng trống của dead tuple để các INSERT sau này tái sử dụng, và cập nhật visibility map — nhưng **không trả dung lượng về hệ điều hành**. VACUUM FULL viết lại toàn bộ bảng và index vào tệp mới, rồi xóa tệp cũ, do đó trả trống về hệ điều hành. Làm vậy cần khóa ACCESS EXCLUSIVE trên bảng (không đọc được, không ghi được) trong toàn thời gian chạy, nên chỉ thực hiện trong cửa sổ bảo trì.

### Vì sao các phương án còn lại sai
- **VACUUM thường trả trống về hệ điều hành ngay**: sai, nó chỉ đánh dấu trống để tái sử dụng bên trong bảng.
- **VACUUM FULL chạy trực tuyến, bảng vẫn đọc ghi bình thường**: sai, khóa toàn bảng nên bảng bị ngừng phục vụ trong lúc chạy.
- **VACUUM FULL chỉ rebuild index**: sai, nó viết lại cả bảng dữ liệu.

> Senior tip: nếu không thể ngừng bảng, có công cụ bên thứ ba (ví dụ pg_repack) viết lại bảng mà không giữ khóa lâu dài. Tránh để bảng bloat quá lâu vì ảnh hưởng hiệu năng quét và index-only scan.`
},
{
  id: 'qz-db-944',
  topic: 'db', level: 'lead',
  multi: true,
  q: `Bảng đơn hàng 50 triệu hàng có khóa chính id, cột created_at (thời gian tạo) và cột JSONB tags. Bạn thường chạy: (1) tìm đơn theo id và khoảng created_at, (2) tìm đơn có tag chứa urgent bằng toán tử JSONB containment, (3) quét đơn cũ theo created_at để lưu trữ. Loại index nào phù hợp? (Chọn 2)`,
  options: [
    'B-tree phù hợp cho khóa chính id và range scan trên created_at',
    'JSONB containment (tags @> ["urgent"]) nên dùng GIN',
    'BRIN là lựa chọn tốt nhất cho khóa chính id số nguyên tự tăng',
    'GIN ghi nhanh hơn B-tree nên dùng GIN cho mọi cột để tìm kiếm linh hoạt'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: B-tree cho id và range; GIN cho JSONB containment.**

### Vì sao đúng
- **B-tree** là index mặc định, lưu giá trị đã sắp xếp. Phù hợp với khóa chính id (tìm bằng, duy nhất) và tìm kiếm khoảng (created_at BETWEEN ...), kể cả ORDER BY created_at.
- **GIN** (Generalized Inverted Index) thiết kế cho dữ liệu có nhiều giá trị trong một ô: vector tìm kiếm toàn văn (tsvector) và JSONB với toán tử containment @> (tags chứa phần tử urgent). Một dòng JSONB có nhiều tag tạo nhiều entry trong GIN, nên truy vấn containment rất nhanh.

### Vì sao các phương án còn lại sai
- **BRIN cho khóa chính id**: BRIN lưu min/max của từng khối trang, hiệu quả khi dữ liệu có thứ tự vật lý (time-series insert theo thời gian), không dùng cho khóa chính tra cứu nhanh; B-tree mới đúng.
- **GIN ghi nhanh hơn B-tree**: ngược lại, GIN chi phí ghi cao hơn rất nhiều (mỗi phần tử trong mảng hoặc JSONB đều cập nhật index), không nên dùng lạm dụng cho mọi cột.

> Senior tip: trước khi chọn GIN hay BRIN, chạy EXPLAIN (ANALYZE, BUFFERS) trên query thực. GIN to và chậm ghi; BRIN cực nhỏ nhưng chỉ loại được khối trang khi dữ liệu có thứ tự. B-tree vẫn là default hợp lý cho hầu hết khóa tìm kiếm.`,
},
{
  id: 'qz-db-945',
  topic: 'db', level: 'senior',
  q: 'DBA tạo partial index: CREATE INDEX ON orders (created_at) WHERE status = \'PENDING\'. Câu query sau đây planner có thể sử dụng index này?',
  options: [
    'Điều kiện WHERE của query có thể được chứng minh là khớp với điều kiện của index (ví dụ status bằng giá trị PENDING)',
    'Mọi query lọc cột status đều dùng được partial index này, dù điều kiện WHERE khác với giá trị khai báo của index',
    'Partial index chỉ chứa một phần của cột, nên query phải SELECT đúng cột đó và không thể dùng cho các cột khác',
    'Partial index tự động xóa khi không còn hàng nào thỏa điều kiện và không cần DROP INDEX để loại bỏ'
  ],
  answer: 0,
  explain: `**Tóm tắt:** Partial index chỉ dùng được khi điều kiện WHERE của query khớp (được planner chứng minh) với predicate của index.

### Vì sao đúng
Partial index chỉ lưu các hàng thỏa điều kiện của nó, ví dụ chỉ hàng status = PENDING. Khi lập kế hoạch, PostgreSQL phải chứng minh mọi hàng trả về bởi query đều nằm trong điều kiện của index. Nếu query viết WHERE status = PENDING AND created_at < ..., planner thấy điều kiện status khớp nên có thể dùng index. Nếu query viết WHERE status IN (PENDING, PROCESSING), planner không thể đảm bảo mỗi hàng đều PENDING, nên bỏ qua partial index (trừ khi viết lại query).

### Vì sao các phương án còn lại sai
- **Mọi query lọc status đều dùng**: sai, ví dụ status <> PENDING hoặc status IN (...) không khớp được predicate của index.
- **Chỉ chứa một phần cột**: đó là covering index (INCLUDE) hoặc expression index, không phải partial. Partial là lọc các hàng, không phải cột.
- **Tự động xóa**: không có cơ chế này; index vẫn tồn tại cho đến khi DROP INDEX.

> Senior tip: partial index cực kỳ hiệu quả cho trạng thái hiếm (ví dụ chỉ 0,1% hàng là PENDING): index nhỏ, nằm trong RAM, và hàng ghi trạng thái khác không làm cập nhật index. Lưu ý query phải viết điều kiện khớp đúng với predicate đã khai báo.`
},
{
  id: 'qz-db-946',
  topic: 'db', level: 'senior',
  q: 'Index: CREATE INDEX ON orders (customer_id) INCLUDE (status). Query SELECT status FROM orders WHERE customer_id = ?. Khi nào PostgreSQL có thể làm index-only scan (không đọc bảng)?',
  options: [
    'INCLUDE nghĩa là index chỉ chứa cột status, bỏ customer_id đi và chỉ dùng cột status để tìm kiếm, customer_id bị bỏ qua hoàn toàn không còn dùng để lọc',
    'Khi visibility map đánh dấu các trang all-visible, PostgreSQL đọc toàn bộ từ index, chỉ truy cập heap cho các trang chưa all-visible; bảng ghi nhiều cần VACUUM thường xuyên',
    'INCLUDE thay thế PRIMARY KEY và không có ràng buộc duy nhất, nên index INCLUDE có thể đóng vai trò khóa chính và kiểm tra trùng lặp dữ liệu',
    'Index-only scan luôn nhanh hơn, bất kể bảng vừa ghi bao nhiêu hàng và không phụ thuộc vào visibility map hay VACUUM mà luôn đọc toàn bộ từ index'
  ],
  answer: 1,
  explain: `**Tóm tắt:** Index-only scan xảy ra khi visibility map cho biết trang heap all-visible; nếu không thì PostgreSQL vẫn phải đọc heap, mất lợi ích.

### Vì sao đúng
INCLUDE thêm cột vào phần lá của index mà không tham gia sắp xếp. Query cần customer_id (tìm kiếm) và status (trả về) — hai cột đều nằm trong index. Nếu visibility map cho biết tất cả tuple trên trang heap đều visible (đã được VACUUM), PostgreSQL không cần truy cập heap, gọi là index-only scan, tránh đọc ngẫu nhiên bảng. Bảng có nhiều UPDATE/DELETE → visibility map lỗi thời → heap fetches cao → cần VACUUM thường xuyên (hoặc autovacuum mạnh hơn cho bảng đó).

### Vì sao các phương án còn lại sai
- **INCLUDE chỉ chứa status, bỏ customer_id**: customer_id là khóa index (trước INCLUDE), vẫn được lưu và dùng để tìm kiếm.
- **INCLUDE thay thế PRIMARY KEY**: index bao gồm không ràng buộc duy nhất, không thay khóa chính.
- **Luôn nhanh hơn bất kể ghi nhiều**: nếu visibility map lỗi thời, PostgreSQL vẫn phải đọc heap, index-only scan mất lợi ích; lại có chi phí bảo trì index lớn hơn khi ghi.

> Senior tip: kiểm tra EXPLAIN (ANALYZE, BUFFERS), dòng Heap Fetches cho biết số lần vẫn phải đọc bảng. Heap Fetches cao nghĩa visibility map lạc hậu, cần chỉnh autovacuum cho bảng đó.`
},
{
  id: 'qz-db-947',
  topic: 'db', level: 'lead',
  q: 'Transaction T1 chạy SELECT * FROM orders WHERE id = 5 FOR UPDATE và chưa commit. Transaction T3 chạy cùng câu lệnh nhưng thêm NOWAIT. Điều gì xảy ra?',
  options: [
    'FOR UPDATE khóa toàn bộ bảng, T3 phải chờ và không thể đọc bất kỳ hàng nào cho đến khi T1 kết thúc',
    'NOWAIT khiến T3 chờ vô thời hạn cho đến khi T1 commit hoặc rollback rồi mới tiếp tục',
    'FOR UPDATE khóa các hàng trả về cho đến khi T1 commit/rollback; NOWAIT báo lỗi ngay thay vì chờ',
    'SELECT không bao giờ bị khóa, nên T3 đọc bình thường không bị ảnh hưởng, chỉ FOR UPDATE mới khóa hàng'
  ],
  answer: 2,
  explain: `**Tóm tắt:** FOR UPDATE khóa hàng đến hết transaction; NOWAIT khiến PostgreSQL báo lỗi ngay thay vì chờ (mã 55P03).

### Vì sao đúng
SELECT ... FOR UPDATE lấy row-level lock (khóa hàng) trên các hàng query trả về, giữ đến khi transaction commit hoặc rollback. Transaction khác muốn UPDATE/DELETE hoặc cũng FOR UPDATE cùng hàng phải chờ. Nếu thêm FOR UPDATE NOWAIT, PostgreSQL không chờ: ngay lập tức báo lỗi "could not obtain lock on row" (mã 55P03), ứng dụng kịp quyết định retry hay bỏ qua. Đây là nền tảng của mẫu hàng đợi công việc (job queue) với SKIP LOCKED.

### Vì sao các phương án còn lại sai
- **Khóa toàn bộ bảng**: FOR UPDATE chỉ khóa các hàng mà câu SELECT trả về, không phải LOCK TABLE.
- **NOWAIT chờ vô thời hạn**: ngược lại, NOWAIT là không chờ whatsoever; chờ mặc định (không có NOWAIT/SKIP LOCKED) thì mới chờ đến hết lock timeout.
- **SELECT không bao giờ bị ảnh hưởng**: SELECT thông thường đọc snapshot (MVCC) không bị writer chặn, nhưng SELECT ... FOR UPDATE là lệnh ghi lock, nó phối hợp với các transaction ghi khác.

> Senior tip: dùng FOR UPDATE SKIP LOCKED khi nhiều worker cùng lấy việc từ hàng đợi — mỗi worker bỏ qua hàng đang bị khác khóa và lấy hàng khác, tránh xếp hàng chờ một hàng duy nhất.`
},
{
  id: 'qz-db-948',
  topic: 'db', level: 'lead',
  q: 'Ứng dụng dùng pg_advisory_lock(12345) trên một kết nối từ HikariCP để đảm bảo chỉ một instance chạy job migration. Ứng dụng bị crash trước khi gọi unlock. Điều gì xảy ra với khóa đó, và cách an toàn hơn là gì?',
  options: [
    'Advisory lock gắn với một hàng dữ liệu, mất khi hàng đó đổi và chỉ có hiệu lực trong cùng một bảng, không chia sẻ giữa các session hay instance ứng dụng và không giúp triển khai distributed lock',
    'pg_advisory_lock tự giải phóng khi transaction commit và không liên quan đến session, nên an toàn dùng khi ứng dụng crash giữa chừng hay job scheduler bị gián đoạn bất ngờ',
    'Advisory lock chỉ tồn tại trong một session, không chia sẻ giữa các instance ứng dụng và không giúp triển khai distributed lock trên cùng một database hay cluster khác',
    'pg_advisory_lock là khóa ở mức session: nếu session kết thúc mà không unlock rõ ràng, khóa vẫn còn; dùng pg_advisory_xact_lock (mức transaction) tự giải phóng khi commit/rollback an toàn hơn cho scheduler'
  ],
  answer: 3,
  explain: `**Tóm tắt:** Session-level advisory lock vẫn còn nếu session không unlock rõ ràng; nên dùng transaction-level (pg_advisory_xact_lock) cho job scheduler.

### Vì sao đúng
Advisory lock là khóa do ứng dụng tự quản lý trên một số nguyên (bigint), không gắn với hàng hay bảng nào. pg_advisory_lock(key) ở mức session: khóa giữ nguyên cho đến khi cùng session gọi pg_advisory_unlock(key) hoặc session ngắt kết nối. Nếu ứng dụng crash hoặc kết nối trả về pool mà quên unlock, khóa còn treo và các instance khác bị chặn (cho đến khi khởi động lại DB). pg_advisory_xact_lock(key) ở mức transaction: tự giải phóng khi transaction commit hoặc rollback, an toàn hơn cho mô hình job scheduler hay migration lock.

### Vì sao các phương án còn lại sai
- **Gắn với hàng dữ liệu**: advisory lock không liên quan hàng/bản ghi; SELECT FOR UPDATE mới khóa hàng.
- **Tự giải phóng khi commit**: đúng với _xact_lock, không phải pg_advisory_lock mức session.
- **Chỉ tồn tại trong một session, không chia sẻ**: advisory lock chính là cơ chế chia sẻ giữa các session/instance, đó mới là lý do dùng làm distributed lock trong một database.

> Senior tip: advisory lock không tự hết hạn theo thời gian (trừ khi ngắt session), nên tránh dùng session-level trong mã ứng dụng có thể crash giữa chừng. Luôn có thời gian chờ hoặc dùng xact-lock, và theo dõi pg_locks để phát hiện khóa treo.`
},
{
  id: 'qz-db-949',
  topic: 'db', level: 'lead',
  multi: true,
  q: `Hệ thống chạy 3 pod, mỗi pod HikariCP maximumPoolSize = 30, PostgreSQL max_connections = 100. Phát biểu nào đúng về việc điều kích thước pool? (Chọn 2)`,
  options: [
    'Tổng connection của mọi pod (số pod × maximumPoolSize) phải còn dưới max_connections, trừ đi chỗ cho admin, monitoring và replication',
    'maximumPoolSize càng lớn thì latency ứng dụng càng thấp, không có giới hạn trên',
    'Theo dõi HikariCP metric connections_pending: nếu pending tăng cao trong khi CPU DB còn trống, có thể cần tăng pool; nếu pending cao kèm CPU DB 100%, pool đã quá lớn',
    'Set maximumPoolSize bằng max_connections để tận dụng toàn bộ kết nối database'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: tổng pool của tất cả instâncias phải để chỗ cho max_connections; theo dõi pending cùng với CPU DB để điều chỉnh.**

### Vì sao đúng
Mỗi pod 30 kết nối, 3 pod = 90 kết nối đến một database cho phép tối đa 100. Cần trừ đi kết nối dành cho superuser (superuser_reserved_connections), admin, monitoring và các công cụ quản trị, nếu không các tác vụ vận hành bị từ chối kết nối. HikariCP đo connections_pending — số request đang chờ lấy kết nối từ pool. Nếu pending cao nhưng CPU database còn trống, pool nhỏ quá, có thể tăng. Nếu pending cao đồng thời CPU database 100%, pool đã quá lớn: hàng chục connection tranh CPU, lock, làm mọi query chậm. Giảm pool giúp request chờ ở phía ứng dụng (rẻ) thay vì chen nhau trong database (đắt).

### Vì sao các phương án còn lại sai
- **Càng lớn càng thấp latency**: chỉ đúng đến mức nào đó; quá lớn gây context switching và contention trên database, latency tăng.
- **Set bằng max_connections**: cùng một database dùng cho nhiều ứng dụng và quản trị; chiếm hết sẽ chặn kết nối admin và có thể gây too many clients already.

> Senior tip: công thức tham khảo HikariCP/PostgreSQL là connections = (số_core × 2) + số_disk, thường khoảng 10–20 cho một database đơn. Khi nhiều pod, chia quota cho từng pod và để chỗ trống. Nếu dùng PgBouncer ở chế độ transaction pooling, có thể để pool ứng dụng nhỏ hơn và để PgBouncer multiplex.`,
},
{
  id: 'qz-db-950',
  topic: 'db', level: 'lead',
  q: 'Code xử lý database bằng JDBC thuần nhưng quên đóng Connection trong một nhánh xử lý lỗi. Sau một thời gian chạy, các request mới bị treo rồi báo timeout. Nguyên nhân gốc và cách sửa?',
  options: [
    'Connection bị rò rỉ (không đóng) làm HikariCP cạn kiệt: maximumPoolSize hết, request mới chờ trong hàng pending rồi timeout; sửa bằng try-with-resources và không lưu Connection lâu dài',
    'Tăng maximumPoolSize lên cao là cách xử lý tốt nhất, bù đắp rò rỉ nhưng dễ gây quá tải database khi nhiều request cùng truy cập và chạy song song',
    'Connection leak chỉ xảy ra khi database restart, không liên quan đến việc code quên đóng kết nối trong try-with-resources hay finally, mà là do developer quên đóng kết nối sau mỗi lần dùng',
    'HikariCP tự đóng connection sau 30 giây dù code chưa đóng, nên không cần lo lắng về rò rỉ connection và try-with-resources là dư thừa, HikariCP chỉ cảnh báo rò rỉ, không tự khắc phục'
  ],
  answer: 0,
  explain: `**Tóm tắt:** Rò rỉ connection làm cạn kiệt pool, request mới chờ pending rồi timeout; sửa gốc bằng try-with-resources, không giữ connection lâu.

### Vì sao đúng
Mỗi lần lấy Connection từ pool mà không đóng (thiếu try-with-resources hoặc finally: connection.close()), connection đó vẫn được tính là đang dùng cho đến khi ứng dụng khởi động lại. Sau một thời gian, số connection đang dùng đạt maximumPoolSize; mọi request mới phải chờ trong hàng đợi pool (connections_pending tăng) đến khi hết connectionTimeout (mặc định 30 giây) rồi báo timeout. Cách sửa: lấy Connection thông qua DataSource/HikariCP, luôn đóng trong try-with-resources, và không giữ Connection trong biến tĩnh hoặc class-level — mỗi đơn vị làm việc mở, dùng, đóng ngay.

~~~java
try (Connection conn = dataSource.getConnection()) {
    // dùng conn
} // tự động đóng, kể cả có exception
~~~

### Vì sao các phương án còn lại sai
- **Tăng maximumPoolSize cao**: bù lỡ rò rỉ, sau một thời gian tiếp theo vẫn cạn kiệt, đồng thời dễ làm quá tải database.
- **Chỉ xảy ra khi database restart**: ngược lại, restart database mới làm kết nối treo bị đóng và pool reset, lỗi tạm thời biến mất mà nguyên nhân vẫn còn.
- **HikariCP tự đóng sau 30 giây**: HikariCP đóng connection uất (idleTimeout) nhưng connection đang được code check out mà không đóng không tự thu hồi theo mặc định (cần bật leak detection riêng và nó chỉ cảnh báo, không tự sửa an toàn).

> Senior tip: bật HikariCP leak detection (leakDetectionThreshold, ví dụ 60000 ms) ở môi trường dev/staging để phát hiện đoạn code quên đóng qua log, nhưng đó chỉ là cảnh báo; sửa gốc vẫn là try-with-resources và không giữ connection lâu dài.`
},
{
  id: 'qz-api-076',
  topic: 'api', level: 'senior',
  q: 'Client gửi {{PUT /users/123}} với body JSON hợp lệ, trường {{email}} trùng với user khác đang tồn tại. Theo RFC 9110, mã trạng thái nào diễn tả chính xác nhất tình huống này?',
  options: [
    '400 Bad Request vì email không hợp lệ',
    '409 Conflict vì trạng thái resource hiện tại (email đã tồn tại) xung đột với yêu cầu',
    '422 Unprocessable Content vì cú pháp đúng nhưng ngữ nghĩa trường sai',
    '403 Forbidden vì client không có quyền dùng email đó'
  ],
  answer: 1,
  explain: `**Đáp án đúng: 409 Conflict.**
 
### Vì sao đúng
RFC 9110 định nghĩa 409: request xung đột với **trạng thái hiện tại** của resource mục tiêu. Email đã bị user khác chiếm là trạng thái resource hiện tại, không phải lỗi cú pháp hay ngữ nghĩa trường (cú pháp email hợp lệ, chỉ bị trùng). Server nên trả 409 kèm body Problem Details (RFC 9457) để client biết chọn email khác.
 
### Vì sao các phương án còn lại sai
- **400 Bad Request**: dành cho request sai cú pháp (JSON vỡ, thiếu field bắt buộc). Email trùng không phải lỗi cú pháp.
- **422 Unprocessable Content**: RFC 9110 dùng cho "server hiểu kiểu nội dung, cú pháp đúng, nhưng không xử lý được chỉ thị trong đó" — thường cho validation ngữ nghĩa như số lượng âm, ngày trong tương lai. Trùng khóa duy nhất là xung đột trạng thái, không phải ngữ nghĩa trường.
- **403 Forbidden**: nghĩa là không có quyền truy cập resource, retry vô ích. Client có quyền tạo user, chỉ cần đổi email.
 
### Phân biệt nhanh
| Mã | Khi nào dùng | Ví dụ |
|---|---|---|
| 400 | Cú pháp request vỡ | JSON parse error, thiếu field required |
| 422 | Cú pháp đúng, ngữ nghĩa sai | age = -5, startDate > endDate |
| 409 | Xung đột với trạng thái DB | email trùng, version lạc hậu, xoá resource đang bị tham chiếu |
 
> Senior tip: 409 kèm {{instance}} trỏ tới resource xung đột (ví dụ {{/users/456}} là user đang giữ email đó) giúp frontend gắn lỗi đúng ô. Không dùng 400 "chung chung" cho mọi lỗi client — 400/409/422 nói cho client cách xử lý khác nhau.`,
},
{
  id: 'qz-api-077',
  topic: 'api', level: 'senior',
  multi: true,
  q: 'Về tính idempotent của PUT, PATCH, POST theo RFC 9110, phát biểu nào đúng? (Chọn 2)',
  options: [
    'PUT idempotent vì gửi cùng body nhiều lần để lại cùng trạng thái resource (replace toàn bộ)',
    'PATCH luôn idempotent vì chỉ cập nhật một phần',
    'POST không idempotent; muốn retry an toàn phải dùng Idempotency-Key',
    'PUT không idempotent nếu server tự sinh field như {{updatedAt}} thay đổi mỗi lần',
    'PATCH dùng JSON Merge Patch (RFC 7396) là idempotent, dùng JSON Patch (RFC 6902) có thể không idempotent'
  ],
  answer: [0, 4],
  explain: `**Đáp án đúng: PUT idempotent (replace toàn bộ); PATCH có thể không idempotent tuỳ format.**
 
### Vì sao đúng
- **PUT**: client gửi **toàn bộ representation** mới của resource. Gửi 10 lần cùng body → resource ở cùng trạng thái (trừ field server tự sinh như updatedAt, nhưng RFC coi đó là metadata không ảnh hưởng trạng thái nghiệp vụ). Do đó PUT idempotent.
- **PATCH**: chỉ cập nhật một phần. RFC 5789 **không đảm bảo** PATCH idempotent.
  - **JSON Merge Patch (RFC 7396)**: gửi object một phần, field null nghĩa là xoá. Gửi nhiều lần cho cùng kết quả → **idempotent**.
  - **JSON Patch (RFC 6902)**: mảng các operation (add, remove, replace, move, copy, test). Operation {{"op": "add", "path": "/tags/-", "value": "x"}} thêm vào cuối mảng — chạy 2 lần thêm 2 phần tử → **không idempotent**. Operation {{"op": "replace", "path": "/count", "value": 5}} thì idempotent.
 
### Vì sao các phương án còn lại sai
- **PATCH luôn idempotent**: sai, chỉ Merge Patch mới idempotent; JSON Patch thường không.
- **PUT không idempotent vì updatedAt**: RFC coi field do server sinh (timestamp, version) là metadata, không thay đổi "trạng thái dự định" của resource.
- **POST không idempotent, cần Idempotency-Key**: đúng POST không idempotent, nhưng đây là nhận định, không phải đặc điểm của PUT/PATCH.
 
> Senior tip: khi thiết kế API, hãy ghi chú rõ format PATCH (Merge Patch hay JSON Patch) trong tài liệu. Với JSON Patch, client phải tự đảm bảo idempotent (dùng replace thay vì add, hoặc kèm Idempotency-Key).`,
},
{
  id: 'qz-api-078',
  topic: 'api', level: 'senior',
  q: 'Server hỗ trợ ETag mạnh (strong ETag). Client gửi {{PUT /items/5}} kèm header {{If-Match: "v7"}} nhưng resource hiện tại có ETag {{"v8"}}. Theo RFC 9110, server trả mã nào?',
  options: [
    '409 Conflict',
    '412 Precondition Failed',
    '400 Bad Request',
    '200 OK (bỏ qua If-Match vì ETag khác)'
  ],
  answer: 1,
  explain: `**Đáp án đúng: 412 Precondition Failed.**
 
### Vì sao đúng
{{If-Match}} là **precondition** (điều kiện tiên quyết): "chỉ thực hiện request nếu ETag hiện tại khớp một trong các giá trị trong header". Không khớp → server **không** thực hiện request, trả {{412 Precondition Failed}} (RFC 9110, section 13.1.1). Mã này chuyên dùng cho thất bại điều kiện tiên quyết, khác 409 (xung đột nghiệp vụ) và 400 (lỗi cú pháp).
 
### Vì sao các phương án còn lại sai
- **409 Conflict**: dành cho xung đột trạng thái nghiệp vụ (email trùng, version lạc hậu do optimistic locking). 412 là "điều kiện client đặt không thỏa mãn lúc này".
- **400 Bad Request**: request hợp lệ về cú pháp, chỉ không thỏa điều kiện If-Match.
- **200 OK bỏ qua If-Match**: vi phạm nghiêm trọng RFC; If-Match là bắt buộc phải kiểm tra, không được bỏ qua.
 
### Strong vs Weak ETag
- **Strong ETag** ({{"v8"}}): thay đổi khi **bất kỳ byte nào** của representation đổi. Dùng cho {{If-Match}}, {{If-None-Match}}.
- **Weak ETag** ({{W/"v8"}}): chỉ thay đổi khi **ngữ nghĩa** đổi (có thể byte khác nhưng ý nghĩa cùng). **Không được dùng cho If-Match** (chỉ dùng cho If-None-Match/GET caching), vì weak ETag không đảm bảo byte-for-byte identical.
 
### Mẫu optimistic locking
~~~text
1. GET /items/5 -> ETag: "v7"
2. Client sửa, PUT /items/5, If-Match: "v7"
   - Nếu không ai sửa giữa chừng: 200 OK, ETag mới "v8"
   - Nếu ai đó đã sửa: 412 Precondition Failed -> client GET lại, merge, retry
~~~
 
> Senior tip: luôn dùng strong ETag cho ghi (PUT/PATCH/DELETE kèm If-Match). Weak ETag chỉ cho caching GET. Nếu dùng {{@Version}} JPA, ETag có thể là version number; Spring MVC hỗ trợ {{ResponseEntity}} với {{ETag}} tự động qua {{ShallowEtagHeaderFilter}} hoặc {{ServletWebRequest.checkNotModified}}.`,
},
{
  id: 'qz-api-079',
  topic: 'api', level: 'senior',
  q: 'API {{GET /notifications}} dùng cursor pagination: response trả {{nextCursor}} mã hoá {{(created_at, id)}} của phần tử cuối. Client dùng cursor để lấy trang sau. Tình huống nào khiến cursor pagination **vẫn** trả kết quả trùng hoặc sót?',
  options: [
    'Có thông báo mới chèn vào đầu danh sách (created_at mới hơn)',
    'Thứ tự sắp xếp thay đổi giữa hai lần gọi (ví dụ admin đổi mặc định từ created_at DESC sang priority DESC)',
    'Một thông báo bị xoá sau khi client lấy trang 1',
    'Client mã hoá sai cursor khi gửi request trang 2'
  ],
  answer: 1,
  explain: `**Đáp án đúng: thứ tự sắp xếp thay đổi giữa hai lần gọi.**
 
### Vì sao đúng
Cursor pagination định nghĩa trang theo **giá trị**: "các phần tử cũ hơn (theo thứ tự sắp xếp) của phần tử cuối đã thấy". Nó **giả định thứ tự sắp xếp cố định**. Nếu giữa trang 1 và trang 2, backend đổi {{ORDER BY}} (ví dụ từ {{created_at DESC}} sang {{priority DESC}}), thì điều kiện {{WHERE (sort_key, id) < (cursor_value)}} không còn khớp với thứ tự mới — kết quả có thể trùng, sót, hoặc lộn xộn.
 
### Vì sao các phương án còn lại sai
- **Thông báo mới chèn vào đầu**: cursor pagination **chịu được** chuyện này. Trang 2 lấy "cũ hơn phần tử cuối trang 1", phần tử mới chèn lên đầu không ảnh hưởng tập "cũ hơn".
- **Phần tử bị xoá**: chỉ làm trang 2 thiếu đi phần tử đó (ít hơn 1 phần tử), không trùng/sót logic. Offset pagination mới bị sót nghiêm trọng khi xoá.
- **Client mã hoá sai cursor**: lỗi client, không phải khuyết tật của cursor pagination.
 
### Cách phòng ngừa
- **Cursor opaque + ký HMAC**: server ký cursor, client không thể sửa. Nếu server đổi sort order, chữ ký vẫn khớp nhưng logic sai → nên **ghi sort order vào cursor** (ví dụ:
~~~json
{"sort": "created_at_desc", "after": "..."}
~~~)
và kiểm tra khi decode.
- **Không bao giờ đổi sort order cho cùng một endpoint**; nếu cần sort khác, tạo endpoint mới (ví dụ {{/notifications?sort=priority}}).
- **Cursor có TTL** (ví dụ 5 phút) để ép client refresh nếu sort order có thể đổi.
 
> Senior tip: cursor pagination không hỗ trợ "nhảy tới trang 50" — đây là đánh đổi chấp nhận được cho feed/infinite scroll. Với admin cần nhảy trang, dùng offset + index covering.`,
},
{
  id: 'qz-api-080',
  topic: 'api', level: 'lead',
  multi: true,
  q: 'Theo RFC 9457 (Problem Details), phát biểu nào đúng về thiết kế trường {{type}} và {{instance}}? (Chọn 2)',
  options: [
    '{{type}} là URI định danh **loại lỗi**; client nên phân nhánh xử lý dựa vào {{type}}, không parse {{title}}/{{detail}}',
    '{{instance}} là URI định danh **lần xảy ra cụ thể** (có thể là request path + trace ID), giúp tra cứu log',
    '{{type}} bắt buộc phải là URL http(s) trỏ tới tài liệu công khai',
    '{{instance}} bắt buộc phải là absolute URL, không được dùng relative path',
    'Khi không có {{type}}, client coi như {{"about:blank"}}; khi đó {{title}} trở thành định danh chính'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: type là định danh loại lỗi (client switch theo type); instance là URI lần xảy ra cụ thể.**
 
### Vì sao đúng
- **{{type}}**: URI xác định **loại** lỗi (ví dụ {{https://api.shop.vn/problems/insufficient-funds}}). Client nên {{switch (problem.type)}} để xử lý: hiển thị modal nạp tiền, retry, chuyển hướng... Không nên parse {{title}}/{{detail}} vì chúng dành cho người đọc, có thể được dịch (i18n). Mặc định thiếu type = {{"about:blank"}} (lỗi chung chung).
- **{{instance}}**: URI xác định **lần xảy ra cụ thể** (ví dụ {{/payments/abc123?traceId=xyz}}). Giúp client hoặc support tra log, correlate request. Không bắt buộc absolute URL; relative path + query string cũng được.
 
### Ví dụ đầy đủ
~~~json
{
  "type": "https://api.shop.vn/problems/insufficient-funds",
  "title": "Số dư không đủ",
  "status": 422,
  "detail": "Số dư 30.000 nhỏ hơn số tiền 50.000",
  "instance": "/payments/abc123?traceId=7f9e",
  "balance": 30000,
  "required": 50000
}
~~~
 
### Vì sao các phương án còn lại sai
- **type bắt buộc URL công khai**: RFC chỉ yêu cầu URI (có thể URN, ví dụ {{urn:example:problems:insufficient-funds}}), không bắt buộc dereference được.
- **instance bắt buộc absolute URL**: không, relative path chấp nhận được.
- **Thiếu type thì title thành định danh**: sai, thiếu type = about:blank, title vẫn chỉ cho người đọc.
 
> Senior tip: thiết kế type namespace rõ ràng (ví dụ:
~~~text
/problems/{domain}/{error-code}
~~~
). Đừng đưa stack trace hay SQL vào detail — log chúng kèm traceId, trả traceId cho client. Spring 6 {{ProblemDetail}} hỗ trợ {{setProperty}} cho extension member.`,
},
{
  id: 'qz-api-081',
  topic: 'api', level: 'senior',
  q: 'Endpoint cá nhân {{GET /me/profile}} cần: browser cache được nhưng **mỗi lần dùng phải revalidate** (có thể nhận 304), CDN/proxy dùng chung **không được lưu**. Kết hợp header nào **không** đạt yêu cầu?',
  options: [
    'Cache-Control: private, no-cache, must-revalidate + ETag',
    'Cache-Control: private, max-age=0, must-revalidate + ETag',
    'Cache-Control: no-store',
    'Cache-Control: private, no-cache + ETag'
  ],
  answer: 2,
  explain: `**Đáp án đúng: Cache-Control: no-store — không đạt yêu cầu "browser được giữ bản sao".**
 
### Vì sao đúng
Yêu cầu: browser **lưu được** bản cache (để tận dụng 304 Not Modified tiết kiệm băng thông), nhưng **bắt buộc revalidate** mỗi lần dùng; CDN/proxy **không được lưu**.
 
- **no-store**: cấm lưu ở **bất kỳ đâu** (browser, CDN, proxy). Mỗi lần đều tải đầy đủ body, không có 304. Vi phạm "browser được giữ bản sao".
 
### Các tổ hợp đạt yêu cầu
| Header | Giải thích |
|---|---|
| {{private, no-cache, must-revalidate + ETag}} | private: chỉ browser lưu; no-cache: bắt buộc revalidate; must-revalidate: cấm dùng cache cũ khi server không liên lạc được; ETag cho 304. **Đạt hết**. |
| {{private, max-age=0, must-revalidate + ETag}} | max-age=0 tương đương no-cache (RFC 9111), kèm must-revalidate + ETag. **Đạt hết**. |
| {{private, no-cache + ETag}} | no-cache đã ngụ ý revalidate; must-revalidate thêm an toàn. **Đạt**. |
 
### Vì sao các phương án khác đạt
- {{private}} ngăn CDN/proxy dùng chung lưu.
- {{no-cache}} / {{max-age=0}} bắt buộc revalidate (gửi If-None-Match).
- {{must-revalidate}} ngăn dùng cache cũ khi server down (tránh phục vụ dữ liệu lỗi thời).
- {{ETag}} cho phép 304 Not Modified (không tải body).
 
> Senior tip: Spring Security mặc định thêm {{no-store, no-cache, must-revalidate}} cho response có Authorization. Muốn bật 304 cho endpoint cá nhân, phải chủ động ghi đè {{Cache-Control}} (ví dụ {{private, no-cache, must-revalidate}}) và sinh ETag. Đừng tin mặc định.`,
},
{
  id: 'qz-api-082',
  topic: 'api', level: 'senior',
  q: 'Hệ thống dùng JWT access token (TTL 15 phút) + refresh token lưu DB (có thể thu hồi). User đăng nhập thiết bị A, sau đó admin khoá tài khoản. Thiết bị A vẫn gọi API được bao lâu tối đa?',
  options: [
    'Ngay lập tức bị chặn, vì refresh token đã bị thu hồi',
    'Tối đa 15 phút (TTL access token còn lại), sau đó refresh token bị từ chối',
    'Vĩnh viễn, vì access token stateless không tra DB',
    'Cho đến khi access token hết hạn, rồi refresh token mới bị từ chối — tổng cộng có thể lên tới 15 phút + thời gian refresh thành công trước khi khoá'
  ],
  answer: 1,
  explain: `**Đáp án đúng: tối đa 15 phút (TTL access token còn lại).**
 
### Vì sao đúng
- **Access token** (JWT stateless) được xác minh chỉ bằng chữ ký và {{exp}}, **không tra DB**. Nó vẫn hợp lệ cho đến khi hết hạn (15 phút).
- **Refresh token** lưu DB, admin khoá tài khoản → thu hồi refresh token ngay. Khi access token hết hạn, thiết bị A dùng refresh token để xin token mới → server kiểm tra DB, thấy refresh token bị thu hồi → từ chối (401).
- Do đó "cửa sổ lọt lưới" = **thời gian còn lại của access token** (≤ 15 phút). Không thể thu hồi access token đã phát trừ khi dùng denylist (thêm stateful, phức tạp).
 
### Vì sao các phương án còn lại sai
- **Ngay lập tức bị chặn**: access token không tra DB, server không biết tài khoản đã khoá.
- **Vĩnh viễn**: access token có {{exp}}, sẽ hết hạn.
- **15 phút + refresh thành công trước khi khoá**: admin khoá **trước** access token hết hạn, nên refresh token đã bị thu hồi khi thiết bị A thử refresh. Không có.refresh thành công sau khoá.
 
### Các chiến lược giảm cửa sổ
1. **Access token ngắn hơn** (5 phút) → cửa sổ ≤ 5 phút.
2. **Denylist (blocklist) trong Redis** theo {{jti}} hoặc {{userId + issuedBefore}}: mỗi request access token nhạy cảm tra Redis → stateful, tốn latency, chỉ dùng cho endpoint quan trọng (chuyển tiền, đổi quyền).
3. **Opaque token + introspection endpoint** (RFC 7662): token là random string, server tra DB/cache để validate — thu hồi tức thì nhưng mọi request đều tra DB.
 
> Senior tip: stateless JWT có giá: không thu hồi tức thì. Thiết kế phải chấp nhận cửa sổ ≤ TTL access token, hoặc trả tiền stateful cho endpoint nhạy cảm. Không có "miễn phí" cả hai.`,
},
{
  id: 'qz-api-083',
  topic: 'api', level: 'lead',
  multi: true,
  q: 'So sánh gRPC và REST cho giao tiếp nội bộ microservice (20k rps, cần latency thấp, hợp đồng chặt, có luồng server push cập nhật giá realtime). Phát biểu nào đúng? (Chọn 2)',
  options: [
    'gRPC dùng HTTP/2 multiplex: một TCP connection phục vụ nhiều request song song, giảm chi phí connection so với HTTP/1.1',
    'REST/JSON qua HTTP/1.1 với keep-alive đủ nhanh cho 20k rps, không cần gRPC',
    'gRPC Protocol Buffers binary nhỏ gọn, parse nhanh hơn JSON; schema .proto là hợp đồng duy nhất, sinh stub cho client/server',
    'gRPC streaming (server streaming) giải quyết luồng đẩy giá realtime tự nhiên, REST phải dùng SSE hoặc polling',
    'Load balancer L4 (TCP) cân bằng gRPC tốt như REST vì connection HTTP/2 ngắn'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: gRPC HTTP/2 multiplex giảm chi phí connection; Protobuf binary + schema .proto là hợp đồng chặt; streaming cho realtime.**
 
### Vì sao đúng
- **HTTP/2 multiplex**: một TCP connection mang nhiều stream request/response đồng thời. 20k rps không cần mở hàng ngàn connection như HTTP/1.1 (dù keep-alive, HTTP/1.1 serial trên một connection). Giảm CPU/context-switch cho cả client và server.
- **Protobuf**: binary, nhỏ hơn JSON 30–50%, parse nhanh hơn (không parse string, không allocation trung gian). File {{.proto}} là **single source of truth** — sinh code cho 10+ ngôn ngữ, quy tắc tiến hoá field number rõ ràng (không tái dùng số, optional/required rõ ràng).
- **Streaming**: gRPC hỗ trợ server streaming, client streaming, bidirectional streaming built-in. Luồng đẩy giá realtime chỉ cần {{rpc SubscribePrices(Filter) returns (stream PriceUpdate)}} — không cần SSE, WebSocket, polling.
 
### Vì sao các phương án còn lại sai
- **REST/HTTP 1.1 keep-alive đủ nhanh**: keep-alive giúp tái dùng connection nhưng HTTP/1.1 vẫn **serial** trên một connection (pipelining ít dùng, head-of-line blocking). 20k rps cần nhiều connection → tốn resource, latency cao hơn gRPC.
- **L4 LB cân bằng gRPC tốt**: **sai**. HTTP/2 connection sống lâu, L4 LB (round-robin TCP) sẽ dính connection vào một backend. Cần **L7 LB (Envoy, NGINX, HAProxy)** hiểu HTTP/2 để cân bằng theo stream, hoặc **client-side load balancing** (gRPC resolver).
 
### Chi phí vận hành gRPC
- L7 LB hoặc client-side LB bắt buộc.
- Debug khó hơn curl (dùng {{grpcurl}}, {{buf}}).
- Browser không gọi trực tiếp (cần gRPC-Web + proxy).
- Deadline/timeout bắt buộc cho mọi call.
 
> Senior tip: API public vẫn dùng REST/JSON (dễ onboard, cache, tooling). Nội bộ high-throughput + streaming → gRPC. Luôn đặt deadline ({{Context.WithTimeout}}) cho client gRPC để tránh treo vô hạn.`,
},
{
  id: 'qz-api-084',
  topic: 'api', level: 'lead',
  q: 'Webhook gửi sự kiện thanh toán: server ký HMAC-SHA256 trên {{timestamp + "." + rawBody}}, gửi chữ ký trong header {{X-Signature}}. Phía nhận phải kiểm tra gì để chống replay attack?',
  options: [
    'Chỉ so sánh chữ ký HMAC (constant-time) là đủ',
    'So sánh chữ ký + kiểm tra timestamp lệch ≤ 5 phút + lưu event ID đã xử lý trong cửa sổ timestamp',
    'Chỉ kiểm tra timestamp (chữ ký chỉ để xác thực nguồn)',
    'Whitelist IP nguồn gửi webhook thay vì kiểm tra chữ ký'
  ],
  answer: 1,
  explain: `**Đáp án đúng: so sánh chữ ký HMAC constant-time + kiểm tra timestamp window + deduplication event ID.**
 
### Vì sao đúng
Chống replay cần **ba lớp** cùng lúc:
1. **Xác thực nguồn & toàn vẹn**: HMAC-SHA256 trên {{timestamp.rawBody}} — chỉ sender và receiver biết secret. So sánh **constant-time** ({{MessageDigest.isEqual}}) để chống timing attack.
2. **Chống replay qua thời gian**: timestamp nằm trong phần được ký. Receiver từ chối nếu {{|now - timestamp| > 5 phút}} (cửa sổ cho phép clock skew). Kẻ replay request cũ sẽ bị chặn vì timestamp quá cũ.
3. **Chống replay trong cửa sổ**: Kẻ bắt request hợp lệ và replay **ngay trong 5 phút**. Cần lưu **event ID** (hoặc hash {{timestamp+body}}) đã xử lý trong Redis/set với TTL ≥ cửa sổ (ví dụ 10 phút). Request trùng event ID → từ chối.
 
~~~java
// Receiver
String timestamp = request.getHeader("X-Timestamp");                 // epoch giây, nằm trong phần được ký
String sig = request.getHeader("X-Signature").replace("sha256=", ""); // "sha256=abc123" -> "abc123"
long age = Math.abs(Instant.now().getEpochSecond() - Long.parseLong(timestamp));
if (age > 300) reject();                                              // lệch quá 5 phút
byte[] expected = hmacSha256(secret, timestamp + "." + rawBody);
if (!MessageDigest.isEqual(expected, HexFormat.of().parseHex(sig))) reject();
if (redis.setIfAbsent("webhook:" + eventId, "1", Duration.ofMinutes(10)) == false) reject(); // đã xử lý
~~~
 
### Vì sao các phương án còn lại sai
- **Chỉ so sánh chữ ký**: không chống replay — request cũ chữ ký vẫn hợp lệ, timestamp vẫn trong window nếu attacker replay nhanh.
- **Chỉ kiểm tra timestamp**: không xác thực được nguồn (ai cũng gửi được timestamp hợp lệ).
- **Whitelist IP**: IP cloud thay đổi, có thể shared, không bảo vệ toàn vẹn body, không chống replay.
 
> Senior tip: hỗ trợ **nhiều secret cùng lúc** (key rotation không downtime) — gửi kèm {{keyId}} trong header, receiver thử các secret đang active. Phía sender retry với exponential backoff + jitter; webhook bản chất là at-least-once, receiver phải xử lý idempotent.`,
},
{
  id: 'qz-api-085',
  topic: 'api', level: 'lead',
  multi: true,
  q: 'Endpoint {{POST /orders}} tạo đơn hàng bất đồng bộ: server nhận request, validation qua, đẩy job vào queue, trả response ngay. Theo RFC 9110, tổ hợp status code + header nào **chuẩn nhất**? (Chọn 2)',
  options: [
    '202 Accepted + header Location trỏ tới resource job/status (ví dụ {{/jobs/abc123}})',
    '201 Created + Location trỏ tới đơn hàng (đơn hàng đã tạo xong)',
    '202 Accepted + header Retry-After gợi ý khi nào client nên poll job status',
    '200 OK với body {{"status": "queued", "jobId": "abc123"}}',
    '202 Accepted + header Content-Location trỏ tới kết quả cuối cùng (đơn hàng)'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: 202 Accepted + Location trỏ tới job/status; 202 Accepted + Retry-After gợi ý poll interval.**
 
### Vì sao đúng
- **202 Accepted** (RFC 9110, 15.3.3): request **đã được chấp nhận xử lý** nhưng **chưa hoàn tất**. Dùng cho tác vụ dài, async, batch. Không cam kết thành công.
- **Location**: RFC khuyến nghị trả Location trỏ tới resource **theo dõi tiến trình** (job queue, status endpoint). Client GET Location để biết trạng thái.
- **Retry-After**: gợi ý client khi nào nên poll lại (số giây hoặc HTTP-date). Giúp client không dội server.
 
### Ví dụ response
~~~http
HTTP/1.1 202 Accepted
Location: /jobs/abc123
Retry-After: 5
Content-Type: application/json

{"jobId": "abc123", "status": "QUEUED", "estimatedCompletion": "2026-01-01T12:00:00Z"}
~~~
 
Client poll {{GET /jobs/abc123}}:
- 200 OK + body job status (PROCESSING/DONE/FAILED)
- Khi DONE: body có {{resultUrl}} trỏ tới resource kết quả ({{/orders/981}})
 
### Vì sao các phương án còn lại sai
- **201 Created**: dùng khi resource **đã tạo xong** (đơn hàng đã commit DB). Ở đây đơn hàng chưa tạo, chỉ có job.
- **200 OK + body**: 200 nghĩa là xử lý xong thành công, vi phạm ngữ nghĩa "chưa xong". Cũng thiếu Location chuẩn cho client tự động theo dõi.
- **Content-Location**: RFC 9110 dùng cho "URI của representation cụ thể trong response này", không dùng cho job tracking. Location là chuẩn cho 202.
 
> Senior tip: 202 không nghĩa là "thành công" — job có thể fail sau. Client phải poll cho đến DONE/FAILED. Thiết kế job status endpoint trả {{resultUrl}} khi DONE để client chuyển sang GET resource thật.`,
},
{
  id: 'qz-api-086',
  topic: 'api', level: 'lead',
  q: 'Service dùng optimistic locking: entity {{Order}} có {{@Version Long version}}. Hai request {{PUT /orders/100}} cùng lúc đọc version 5, client A cập nhật trước, client B gửi sau. Theo RFC 9110, server nên trả mã nào cho request của B khi detect conflict?',
  options: [
    '400 Bad Request vì version không khớp',
    '409 Conflict vì trạng thái resource hiện tại (version 6) xung đột với điều kiện của request (If-Match: 5)',
    '412 Precondition Failed vì header If-Match không khớp',
    '422 Unprocessable Content vì payload hợp lệ nhưng không áp dụng được'
  ],
  answer: 2,
  explain: `**Đáp án đúng: 412 Precondition Failed.**
 
### Vì sao đúng
Khi dùng optimistic locking, client gửi {{If-Match: "5"}} (header chuẩn RFC 9110) kèm request. Server so sánh version hiện tại (6) với giá trị trong If-Match (5), không khớp → trả **412 Precondition Failed**. Đây chính là ngữ nghĩa của 412: một hoặc nhiều precondition trong header request (If-Match, If-None-Match, If-Unmodified-Since...).evaluate thành false.
 
RFC 9110 phân biệt rõ:
- **409 Conflict**: request xung đột với **trạng thái hiện tại của resource** (ví dụ email đã tồn tại, xoá resource đang bị tham chiếu), thường **không** dùng header precondition.
- **412 Precondition Failed**: client **tự đặt điều kiện** qua header (If-Match, If-None-Match) và điều kiện đó sai.
- **422**: payload đúng cú pháp nhưng semantic error (validation), không liên quan đến precondition.
 
### Code Spring
~~~java
@PutMapping("/orders/{id}")
public ResponseEntity<OrderDto> update(@PathVariable Long id,
        @RequestBody OrderRequest req,
        @RequestHeader(name = "If-Match", required = false) String ifMatch) {
    Order order = repo.findById(id).orElseThrow(() -> new NotFound());
    if (ifMatch != null && !ifMatch.equals("\"" + order.getVersion() + "\"")) {
        return ResponseEntity.status(HttpStatus.PRECONDITION_FAILED).build(); // 412
    }
    // cập nhật...
}
~~~
 
### Vì sao các phương án còn lại sai
- **400**: quá chung chung, không phản ánh được bản chất "precondition không thành công".
- **409**: dành cho xung đột nghiệp vụ không dùng precondition header.
- **422**: dùng cho validation nội dung body, không phải concurrency.
 
> Senior tip: nhiều team dùng 409 cho mọi xung đột (kể cả optimistic lock) vì client cũ không hiểu 412. Nếu team thống nhất dùng 409, hãy ghi rõ trong API spec và trả kèm body ProblemDetail có {{type}} riêng để client phân biệt.`,
},
{
  id: 'qz-api-087',
  topic: 'api', level: 'lead',
  q: 'POST /payments không idempotent mặc định. Để client retry an toàn khi network timeout, team dùng header {{Idempotency-Key: "abc-123"}}. Server lưu key + response trong Redis TTL 24h. Phát biểu nào **sai** về pattern này?',
  options: [
    'Key phải do client sinh (UUID v4), không phải server',
    'Server phải check key **trước** khi xử lý nghiệp vụ, tránh chạy hai lần',
    'Response trả về cho request trùng key phải **y hệt** response lần đầu (status, header, body)',
    'Nên lưu cả request body hash để phát hiện client gửi key cũ với payload khác'
  ],
  answer: 2,
  explain: `**Đáp án sai: response cho request trùng key phải y hệt response lần đầu.**
 
### Vì sao phương án này sai
Khi nhận request trùng Idempotency-Key, server trả response **đã lưu** từ lần đầu. Nhưng **status code có thể khác** nếu request đầu đang xử lý (202 Accepted) và request sau đến khi đã xong (200 OK/201 Created). RFC và các gateway (Stripe, PayPal) khuyến nghị: trả response **mới nhất** (trạng thái hiện tại của operation), không bắt buộc y hệt byte-by-byte. Quan trọng là **không thực hiện side effect lần hai**.
 
### Vì sao các phương án còn lại đúng
- **Client sinh key**: server không biết intent của client; UUID v4 tránh va chạm.
- **Check trước xử lý**: pattern "check-set" (GET key, nếu có thì trả cached, SETNX nếu chưa) phải atomic (Lua script Redis) để tránh race condition giữa hai request cùng key.
- **Lưu request hash**: phát hiện "replay attack" — kẻ dùng key hợp lệ nhưng đổi payload. Nếu hash khác → trả 400/409 thay vì dùng cached response.
 
### Lưu ý concurrency
~~~lua
-- Redis Lua script atomic check-and-set
local key = KEYS[1]
local bodyHash = ARGV[1]
local ttl = ARGV[2]
local existing = redis.call('GET', key)
if existing then
    local stored = cjson.decode(existing)
    if stored.hash ~= bodyHash then return {409, "Key reused with different payload"} end
    return {200, stored.response}
end
redis.call('SET', key, cjson.encode({hash=bodyHash, response=ARGV[3]}), 'EX', ttl)
return {201, ARGV[3]}
~~~
 
> Senior tip: Idempotency-Key chỉ bảo vệ **một operation**. Nếu POST /payments gọi dịch vụ thứ ba (bank) không idempotent, bạn vẫn cần idempotency ở tầng đó. Đừng quên xóa key khi operation **fail vĩnh viễn** (không retry nữa) để client có thể dùng lại key cho lần thử sau.`,
},
{
  id: 'qz-api-088',
  topic: 'api', level: 'lead',
  multi: true,
  q: 'API {{GET /products}} hỗ trợ ETag mạnh (strong ETag). Client có ETag {{"v123"}}. Phát biểu nào đúng về hành vi server khi client gửi các header sau? (Chọn 2)',
  options: [
    'GET /products kèm If-None-Match: "v123" → server trả 304 Not Modified nếu ETag hiện tại vẫn là "v123", không có body',
    'GET /products kèm If-Match: "v123" → server trả 200 OK nếu ETag khớp, 412 nếu không khớp',
    'PUT /products/1 kèm If-Match: "v123" → server chỉ cập nhật nếu ETag khớp, tránh lost update',
    'GET /products kèm If-None-Match: * → server trả 304 nếu resource **tồn tại bất kỳ ETag nào**, 404 nếu chưa tồn tại',
    'GET /products kèm If-Match: * → server luôn trả 200 vì * khớp mọi ETag'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: (1) If-None-Match trên GET cho 304; (3) If-Match trên PUT cho optimistic lock.**
 
### Vì sao đúng
- **If-None-Match: "v123" trên GET/HEAD**: semantic "chỉ gửi body nếu ETag **khác** giá trị này". Khớp → 304 Not Modified (không body, có header ETag mới). Không khớp → 200 OK + body mới.
- **If-Match: "v123" trên PUT/PATCH/DELETE**: semantic "chỉ thực hiện nếu ETag **khớp** giá trị này". Khớp → xử lý bình thường. Không khớp → 412 Precondition Failed. Đây là cơ chế optimistic locking chuẩn.
 
### Vì sao các phương án còn lại sai
- **If-Match trên GET**: If-Match **không được định nghĩa** cho GET/HEAD (RFC 9110). Server nên bỏ qua hoặc trả 400/405. Đừng dùng If-Match để "chỉ đọc nếu khớp".
- **If-None-Match: ***: ý nghĩa là "chỉ gửi nếu resource **chưa tồn tại**". Khớp (resource tồn tại) → 412 Precondition Failed. Không khớp (resource chưa tồn tại) → 200/404 tuỳ implement. **Không** trả 304.
- **If-Match: ***: ý nghĩa "chỉ thực hiện nếu resource **tồn tại** (bất kỳ ETag nào)". Trên PUT/POST: resource tồn tại → xử lý; không tồn tại → 412. **Không** phải "khớp mọi ETag" trên GET.
 
### Bảng tóm tắt
| Header | Method | Khớp | Không khớp |
|---|---|---|---|
| If-None-Match: "etag" | GET/HEAD | 304 | 200 |
| If-None-Match: * | GET/HEAD | 412 (tồn tại) | 200/404 (chưa tồn tại) |
| If-Match: "etag" | PUT/PATCH/DELETE | 200/204 | 412 |
| If-Match: * | PUT/PATCH/DELETE | 200/204 (tồn tại) | 412 (chưa tồn tại) |
 
> Senior tip: ETag yếu (weak, có tiền tố {{W/}}) chỉ dùng cho **cache** (If-None-Match), **không** dùng cho If-Match (optimistic lock) vì weak ETag cho phép nội dung khác nhau nhưng "semantic equivalent". Chỉ strong ETag mới dùng cho If-Match.`,
},
{
  id: 'qz-api-089',
  topic: 'api', level: 'lead',
  q: 'Spring 6+ có {{ProblemDetail}} (RFC 9457). Trong {{@ControllerAdvice}}, bạn muốn trả lỗi validation {{@Valid}} (MethodArgumentNotValidException) theo format ProblemDetail kèm danh sách lỗi field. Cách nào đúng?',
  options: [
    'Bắt exception, tạo ProblemDetail thủ công, set {{detail}} là chuỗi nối tất cả message lỗi',
    'Bật {{spring.mvc.problemdetails.enabled=true}}, Spring tự chuyển MethodArgumentNotValidException thành ProblemDetail có extension {{errors}} (mảng field/message)',
    'Không thể dùng ProblemDetail cho validation error, phải tự viết {{@ExceptionHandler}} trả Map',
    'Dùng {{ResponseEntity.status(422).body(new ProblemDetail())}} rỗng, frontend tự đọc header'
  ],
  answer: 1,
  explain: `**Đáp án đúng: bật spring.mvc.problemdetails.enabled=true, Spring tự xử lý.**
 
### Vì sao đúng
Từ Spring 6 (Boot 3), {{ProblemDetail}} là type chuẩn cho RFC 9457. Bật property:
~~~yaml
spring.mvc.problemdetails.enabled: true
~~~
Spring MVC sẽ tự bọc các exception phổ biến ({{MethodArgumentNotValidException}}, {{HttpMessageNotReadableException}}, {{MissingServletRequestParameterException}}...) thành ProblemDetail. Với validation error, ProblemDetail có:
- {{status: 400}}
- {{type: "about:blank"}}
- {{title: "Bad Request"}}
- **extension {{errors}}**: mảng object {{field}}, {{message}} (từ {{FieldError}}), ví dụ:
~~~json
{
  "type": "about:blank",
  "title": "Bad Request",
  "status": 400,
  "detail": "Validation failed for 2 fields",
  "errors": [
    {"field": "email", "message": "must be a valid email"},
    {"field": "age", "message": "must be >= 18"}
  ]
}
~~~
 
### Vì sao các phương án còn lại sai
- **Tạo thủ công set detail là chuỗi**: mất cấu trúc machine-readable; frontend không gắn lỗi được từng field. Extension {{errors}} mới là cách chuẩn.
- **Không thể dùng**: sai, Spring 6 hỗ trợ đầy đủ.
- **ProblemDetail rỗng**: vi phạm RFC, client không có thông tin gì.
 
### Tùy chỉnh
~~~java
@ControllerAdvice
class GlobalHandler {
    @ExceptionHandler(MethodArgumentNotValidException.class)
    ProblemDetail handle(MethodArgumentNotValidException ex) {
        ProblemDetail pd = ex.getBody(); // ProblemDetail đã tạo sẵn
        pd.setProperty("traceId", tracer.currentSpan().context().traceId());
        return pd;
    }
}
~~~
 
> Senior tip: {{spring.mvc.problemdetails.enabled=true}} cũng làm **tất cả** lỗi Spring MVC (404, 405, 415...) trả ProblemDetail. Nếu API public cần format khác, hãy tắt property này và tự viết {{@ExceptionHandler}} cho từng loại, hoặc dùng {{ErrorResponse}} (Spring 6.1+) để custom selector.`,
},
{
  id: 'qz-api-090',
  topic: 'api', level: 'lead',
  q: `Endpoint công khai {{GET /api/v1/products}} trả danh sách sản phẩm, cache 5 phút. Team muốn: browser cache được, CDN cache được, nhưng **khi bản cache đã quá 5 phút (stale) thì cache tuyệt đối không được trả bản cũ, kể cả lúc origin tạm thời không liên lạc được, mà phải hỏi lại origin**. Header nào đạt yêu cầu?`,
  options: [
    'Cache-Control: public, max-age=300',
    'Cache-Control: public, max-age=300, must-revalidate',
    'Cache-Control: public, max-age=300, no-cache',
    'Cache-Control: public, max-age=300, stale-while-revalidate=60'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Cache-Control: public, max-age=300, must-revalidate.**

### Vì sao đúng
- {{public}}: cho phép CDN và browser cache.
- {{max-age=300}}: fresh 5 phút, trong khoảng này cache trả trực tiếp **không hỏi origin**.
- {{must-revalidate}}: **khi đã stale (hết 5 phút)**, cache **không được** dùng lại response cho tới khi revalidate thành công với origin (RFC 9111, mục 5.2.2.2). Nếu không liên lạc được origin, cache phải trả lỗi (thường là 504 Gateway Timeout) chứ không được trả bản cũ.

### Vì sao các phương án còn lại sai
- **Chỉ max-age**: RFC 9111 (mục 4.2.4) cho phép cache trả bản stale trong một số trường hợp, ví dụ khi mất kết nối tới origin hoặc CDN cấu hình "serve stale on error". Không có {{must-revalidate}} thì không có cam kết "không bao giờ trả bản cũ".
- **no-cache**: nghĩa là "luôn revalidate trước khi dùng", kể cả khi còn fresh. Mỗi request đều hỏi origin → mất lợi ích cache 5 phút.
- **stale-while-revalidate**: ngược yêu cầu: cho phép trả stale **ngay lập tức** trong 60s sau khi hết hạn, đồng thời revalidate ở nền.

### Lưu ý: must-revalidate không liên quan tới F5
{{must-revalidate}} **không** ảnh hưởng tới response còn fresh. F5 hay Ctrl+F5 tải lại là do header **request** trình duyệt gửi đi:

| Hành động user | Header request browser gửi | Kết quả |
|---|---|---|
| Click link / Enter URL | (không header cache đặc biệt) | Trả cached nếu còn fresh |
| F5 / Refresh | {{Cache-Control: max-age=0}} | Gửi conditional request để revalidate |
| Ctrl+F5 / Shift+F5 | {{Cache-Control: no-cache}} | Browser bỏ qua cache của chính nó; CDN có tôn trọng hay không tuỳ cấu hình CDN |

> Senior tip: đừng dùng {{must-revalidate}} như "nút ép F5 tải mới". Muốn người dùng thấy dữ liệu mới ngay sau khi sửa, hãy giảm {{max-age}}, dùng {{s-maxage}} riêng cho CDN kèm purge theo tag/URL khi dữ liệu đổi, hoặc version hoá URL.`,
},
{
  id: 'qz-api-091',
  topic: 'api', level: 'senior',
  q: 'Hai service nội bộ giao tiếp gRPC. Service A gọi service B với deadline 2 giây. Service B xử lý 1.5 giây, rồi gọi service C (deadline kế thừa 0.5 giây). Service C xử lý 0.8 giây. Điều gì xảy ra?',
  options: [
    'Service C hoàn thành, trả về B, B hoàn thành, trả về A, tất cả thành công',
    'Service C bị context deadline exceeded (0.5s), ném lỗi, B catch và retry, cuối cùng A thành công',
    'Service C bị context deadline exceeded, ném lỗi lên B, B không catch → lỗi lan ngược lên A, A nhận DEADLINE_EXCEEDED',
    'gRPC tự động gia hạn deadline cho B và C nên mọi thứ thành công'
  ],
  answer: 2,
  explain: `**Đáp án đúng: deadline lan truyền, service C bị timeout, lỗi lan ngược lên A.**
 
### Vì sao đúng
gRPC **deadline propagation** là cơ chế cốt lõi: client đặt deadline tuyệt đối (timestamp), truyền qua metadata {{grpc-timeout}} cho server. Server tính **remaining time** và tạo context con với deadline đó cho các lời gọi đi (outbound).
 
Dòng thời gian:
~~~text
t=0:    A gọi B, deadline tuyệt đối = now+2s
t=0:    B nhận, thấy remaining = 2s, tạo context con deadline = now+2s
t=1.5s: B gọi C, truyền deadline tuyệt đối = now+2s (còn 0.5s)
t=1.5s: C nhận, tạo context deadline = now+2s (còn 0.5s)
t=2.3s: C chưa xong (cần 0.8s), context hết hạn → DEADLINE_EXCEEDED
t=2.3s: B nhận lỗi từ C, nếu không catch → ném tiếp
t=2.3s: A nhận DEADLINE_EXCEEDED từ B
~~~
 
### Vì sao các phương án còn lại sai
- **Tất cả thành công**: deadline không tự gia hạn; 0.5s < 0.8s chắc chắn timeout.
- **B catch và retry**: retry trong 0.5s còn lại không kịp; hơn nữa retry không tự động, code phải viết.
- **gRPC tự gia hạn**: hoàn toàn sai, deadline chỉ **giảm**, không bao giờ tăng.
 
### Code pattern an toàn
~~~java
// Service B
public Price getPrice(String id) {
    Context ctx = Context.current(); // deadline đã truyền từ A
    // Có thể check remaining trước khi gọi C
    if (ctx.getDeadline() != null && ctx.getDeadline().isBefore(Instant.now().plusSeconds(1))) {
        throw Status.DEADLINE_EXCEEDED.withDescription("Không đủ thời gian gọi C").asRuntimeException();
    }
    return stubC.getPrice(id); // deadline tự truyền
}
~~~
 
> Senior tip: **luôn đặt deadline cho mọi outbound call**. Không có deadline, một call chậm có thể treo thread vô hạn, cạn pool, gây cascade failure. Dùng {{Context.withDeadlineAfter}} (Java) hoặc {{context.WithTimeout}} (Go). Monitor metric {{grpc_server_handling_seconds}} và {{grpc_client_roundtrip_latency}} để điều chỉnh deadline hợp lý (p99 + margin).`,
},
{
  id: 'qz-api-092',
  topic: 'api', level: 'lead',
  multi: true,
  q: 'API {{GET /orders}} dùng cursor pagination (keyset) với điều kiện {{WHERE created_at < ? AND id < ? ORDER BY created_at DESC, id DESC LIMIT 20}}. Phát biểu nào đúng về cursor này? (Chọn 2)',
  options: [
    'Cursor cần encode cả {{created_at}} và {{id}} để đảm bảo thứ tự ổn định khi nhiều order cùng created_at',
    'Client có thể nhảy tới trang bất kỳ (ví dụ trang 50) bằng cách tính toán cursor trước',
    'Khi có order mới chèn vào (created_at lớn hơn), các trang đã load **không bị lệch** (không lặp, không sót)',
    'Filter thêm {{status = "PAID"}} trong query làm cursor không thể dùng lại, phải reset về trang đầu',
    'Index {{(created_at DESC, id DESC)}} là tối ưu cho query này'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: cursor encode cả created_at + id; dữ liệu mới chèn lên đầu không làm lệch trang đã load; index composite (created_at DESC, id DESC) tối ưu.**
 
### Vì sao đúng
- **Encode cả created_at và id**: nhiều order có thể trùng {{created_at}} (cùng mili-giây). Chỉ dùng created_at làm cursor sẽ không phân biệt được, dẫn đến lặp hoặc sót. Id là tie-breaker duy nhất.
- **Không lệch khi chèn dữ liệu mới**: cursor định nghĩa "phần tử cũ hơn (created_at, id) của phần tử cuối đã thấy". Order mới có created_at **lớn hơn** (mới hơn) nên nằm **trước** cursor, không ảnh hưởng tập kết quả "cũ hơn cursor". Đây là ưu điểm lớn so với offset pagination.
- **Index {{(created_at DESC, id DESC)}}**: query dùng {{WHERE (created_at, id) < (?, ?) ORDER BY created_at DESC, id DESC}}. Index theo đúng thứ tự sắp xếp cho phép **index range scan ngược** (backward scan) lấy 20 dòng đầu tiên mà **không filesort**. Nếu index {{(created_at ASC, id ASC)}}, planner phải quét toàn bộ rồi sort.
 
### Vì sao các phương án còn lại sai
- **Nhảy tới trang 50**: cursor pagination **không hỗ trợ random access**. Cursor chỉ biết "tiếp theo" từ vị trí hiện tại. Muốn nhảy trang phải load tuần tự từ đầu hoặc dùng offset pagination cho tính năng đó.
- **Filter status làm cursor không dùng lại**: **sai**. Filter chỉ thêm điều kiện {{AND status = ?}} vào WHERE. Cursor vẫn hoạt động bình thường (cursor vẫn là (created_at, id) của phần tử cuối trang trước). Chỉ khi **thay đổi thứ tự sắp xếp** hoặc **thêm/bớt cột trong ORDER BY** thì cursor mới phải reset.
 
### Ví dụ cursor
~~~json
// Response trang 1
{
  "items": [...],
  "nextCursor": "eyJjIjoiMjAyNi0wMS0xNVQxMDowMDowMFoiLCJpIjoiMTAwMSJ9"  // base64({created_at, id})
}

// Request trang 2
GET /orders?limit=20&cursor=eyJjIjoiMjAyNi0wMS0xNVQxMDowMDowMFoiLCJpIjoiMTAwMSJ9
~~~
 
> Senior tip: cursor nên **opaque** (base64, có thể ký HMAC) để sau này đổi format mà không phá client. Với filter động, hãy encode cả filter vào cursor hoặc dùng cursor versioning để tránh client dùng cursor cũ với filter mới.`,
},
{
  id: 'qz-api-093',
  topic: 'api', level: 'lead',
  q: 'Công ty có API public v1 dùng URL versioning ({{/v1/...}}). Muốn ra v2 với breaking change (đổi tên field, xoá endpoint). Chiến lược chuyển tiếp nào **an toàn nhất** cho mobile app cũ (không update được ngay)?',
  options: [
    'Deploy v2 song song, giữ v1 không đổi; thêm header {{Sunset}} trên response v1 kèm ngày ngừng hỗ trợ; monitor traffic v1, chỉ tắt khi < 1%',
    'Chuyển tất cả traffic sang v2 ngay, dùng API gateway rewrite request v1 thành v2',
    'Giữ một codebase, dùng {{@RequestMapping("/v{version}/...")}} và {{if (version == 1) transformResponse()}}',
    'Yêu cầu tất cả client cập nhật trong 2 tuần, sau đó xoá v1'
  ],
  answer: 0,
  explain: `**Đáp án đúng: deploy song song, header Sunset, monitor, tắt khi traffic v1 gần 0.**
 
### Vì sao đúng
Mobile app không tự update như web. Phiên bản cũ có thể sống **năm** (người dùng không bật auto-update, OS cũ không hỗ trợ app mới). Chiến lược "expand/contract" an toàn:
1. **Expand**: thêm v2 mới, v1 giữ nguyên (codebase tách hoặc branch). Không sửa v1.
2. **Communicate**: response v1 thêm header {{Sunset: Sat, 01 Jan 2027 00:00:00 GMT}}, {{Deprecation: true}}, {{Link: <https://api.example.com/v2/...>; rel="successor-version"}}. Client thấy header → log cảnh báo, team ưu tiên update.
3. **Monitor**: dashboard traffic theo version (API gateway, logging). Chỉ lên kế hoạch tắt khi traffic v1 < ngưỡng (ví dụ 1%).
4. **Contract**: khi tắt, trả {{410 Gone}} kèm ProblemDetail chỉ đường dẫn v2, không trả 404 (gây nhầm lẫn là bug).
 
### Vì sao các phương án còn lại sai
- **Gateway rewrite v1→v2**: breaking change nghĩa là **request/response khác nhau**. Rewrite không thể tự biến đổi payload đúng semantics (đổi tên field, xoá field, thay đổi validation). Sẽ gây bug lạ ở client cũ.
- **Một codebase if/else**: phức tạp, dễ bug, coupling v1/v2, test khó, deploy rủi ro. Tách codebase (hoặc module) rõ ràng hơn.
- **Yêu cầu update 2 tuần**: không thực tế với mobile. App store review mất ngày, user không update ngay, enterprise device quản lý chặt.
 
### Header Sunset chuẩn (RFC 8594)
~~~http
HTTP/1.1 200 OK
Deprecation: true
Sunset: Sat, 01 Jan 2027 00:00:00 GMT
Link: <https://api.example.com/v2/orders>; rel="successor-version"
Link: <https://developer.example.com/changelog/v1-to-v2>; rel="deprecation"
~~~
 
> Senior tip: hãy **contract test** (Pact, Spring Cloud Contract) cho cả v1 và v2 trong CI. Mỗi lần sửa v1, test v1 phải pass; mỗi lần thêm v2, test v2 pass. Đừng tin "chạy thử là được".`,
},
{
  id: 'qz-api-094',
  topic: 'api', level: 'senior',
  multi: true,
  q: 'Webhook server ký request bằng HMAC-SHA256 trên {{timestamp + "." + rawBody}}. Phía nhận dùng Java {{Mac}} verify. Phát biểu nào đúng về bảo mật implementation? (Chọn 2)',
  options: [
    'So sánh chữ ký bằng {{MessageDigest.isEqual(expected, received)}} để chống timing attack',
    'Parse JSON body thành object, serialize lại (Jackson) rồi mới tính HMAC — an toàn hơn raw body',
    'Lưu event ID (hoặc hash timestamp+body) trong Redis với TTL ≥ window timestamp để chống replay trong cửa sổ',
    'Chỉ cần kiểm tra timestamp ≤ 5 phút, không cần lưu event ID vì attacker không đoán được secret',
    'Dùng {{SecretKeySpec(secret, "HmacSHA256")}} với secret là chuỗi ASCII ngắn (8 ký tự) để dễ rotate'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: so sánh constant-time (MessageDigest.isEqual); lưu event ID trong Redis TTL ≥ window để chống replay.**
 
### Vì sao đúng
- **Constant-time compare**: {{Mac.doFinal}} trả byte[]. So sánh bằng {{==}} hoặc {{Arrays.equals}} dừng sớm khi khác byte đầu → attacker đoán được chữ ký từng byte qua timing side-channel. {{MessageDigest.isEqual}} (từ Java 9) hoặc {{java.security.MessageDigest.isEqual}} so sánh **toàn bộ mảng** trước khi trả kết quả, không rò rỉ thông tin qua thời gian.
- **Lưu event ID chống replay**: timestamp window (5 phút) chỉ chặn request cũ. Kẻ bắt request hợp lệ và replay **ngay trong 5 phút** (timestamp vẫn hợp lệ, chữ ký hợp lệ) sẽ vượt qua nếu không có deduplication. Lưu {{eventId}} (hoặc {{SHA256(timestamp+body)}}) trong Redis {{SETNX}} TTL 10 phút → request trùng bị từ chối.
 
### Vì sao các phương án còn lại sai
- **Parse JSON rồi serialize lại**: **rất nguy hiểm**. Jackson có thể đổi thứ tự field, bỏ null, format số/số ngày khác → serialized body khác raw body → chữ ký không khớp. **Luôn tính HMAC trên raw body bytes** ({{request.getInputStream().readAllBytes()}}).
- **Chỉ kiểm tra timestamp**: attacker replay trong window timestamp → bypass hoàn toàn. Secret chỉ bảo vệ toàn vẹn, không bảo vệ tính "mới" (freshness) trong window.
- **Secret 8 ký tự ASCII**: HMAC-SHA256 cần secret **≥ 32 byte (256 bit)** entropy. 8 ký tự ASCII ≈ 52 bit, dễ brute-force offline nếu attacker có cặp (message, signature). Dùng secret random 32+ byte (base64/hex).
 
### Code verify an toàn
~~~java
public boolean verify(String timestampHeader, String signatureHeader, byte[] rawBody) {
    // 1. Parse timestamp, check window
    Instant ts = Instant.parse(timestampHeader);
    if (Duration.between(ts, Instant.now()).abs().compareTo(Duration.ofMinutes(5)) > 0) return false;
 
    // 2. Tính HMAC trên raw body
    Mac mac = Mac.getInstance("HmacSHA256");
    mac.init(new SecretKeySpec(secretBytes, "HmacSHA256")); // secretBytes ≥ 32 byte
    String expected = HexFormat.of().formatHex(mac.doFinal((timestampHeader + "." + new String(rawBody, UTF_8)).getBytes(UTF_8)));
 
    // 3. Constant-time compare
    byte[] expectedBytes = HexFormat.of().parseHex(expected);
    byte[] receivedBytes = HexFormat.of().parseHex(signatureHeader.split("=")[1]);
    if (!MessageDigest.isEqual(expectedBytes, receivedBytes)) return false;
 
    // 4. Deduplication (Redis SETNX)
    String eventId = sha256Hex(timestampHeader + "." + new String(rawBody, UTF_8));
    return redis.setIfAbsent("webhook:" + eventId, "1", Duration.ofMinutes(10));
}
~~~
 
> Senior tip: hỗ trợ **multi-secret** (key rotation không downtime): gửi {{keyId}} trong header, receiver thử lần lượt các secret active. Secret mới thêm vào set, secret cũ giữ thêm 24h sau khi không còn traffic dùng.`,
},
{
  id: 'qz-api-095',
  topic: 'api', level: 'mid',
  q: 'API gateway rate limit dùng **sliding window log** (lưu timestamp mỗi request) thay vì token bucket. Ưu điểm chính của sliding window log so với token bucket là gì?',
  options: [
    'Bộ nhớ O(1) bất kể traffic, phù hợp high-throughput',
    'Độ chính xác tuyệt đối: không bao giờ cho vượt giới hạn trong bất kỳ cửa sổ thời gian nào',
    'Hiệu năng tốt hơn token bucket vì không cần atomic operation',
    'Dễ implement trên Redis hơn vì chỉ dùng INCR'
  ],
  answer: 1,
  explain: `**Đáp án đúng: độ chính xác tuyệt đối — không bao giờ cho vượt giới hạn trong bất kỳ cửa sổ nào.**
 
### Vì sao đúng
Sliding window log lưu **timestamp chính xác của mỗi request** (sorted set trong Redis). Khi request mới đến:
1. Xoá timestamp cũ hơn {{now - window}}.
2. Đếm số timestamp còn lại.
3. Nếu {{count < limit}} → cho phép, thêm timestamp hiện tại.
4. Ngay cả burst tại ranh cửa sổ (ví dụ 10 request ở cuối giây 59 + 10 request đầu giây 60) cũng bị chặn đúng vì cửa sổ trượt liên tục.
 
Token bucket cho phép burst lên tới **bucket capacity**. Nếu bucket = 50, rate = 10/s, client im lặng 5s tích 50 token, dùng hết trong 1 giây → 50 request/giây (vượt 10/s trung bình). Sliding window log **không cho phép** điều này: trong bất kỳ cửa sổ 1 giây nào cũng tối đa 10 request.
 
### Vì sao các phương án còn lại sai
- **Bộ nhớ O(1)**: sai. Sliding window log tốn **O(N)** bộ nhớ (N = số request trong window). 10k rps × 60s = 600k timestamp/key. Token bucket chỉ lưu (token count, lastRefill) = O(1).
- **Hiệu năng tốt hơn**: sai. Cần atomic read-trim-count-write (Lua script), chậm hơn token bucket (chỉ GET/SET vài key).
- **Dùng INCR trên Redis**: INCR chỉ dùng cho fixed window counter. Sliding window log cần **Sorted Set (ZSET)**: {{ZREMRANGEBYSCORE}} xoá cũ, {{ZCARD}} đếm, {{ZADD}} thêm mới.
 
### Khi nào dùng cái nào?
| Yêu cầu | Chọn |
|---|---|
| High-throughput (10k+ rps), chấp nhận burst kiểm soát | Token bucket (Bucket4j, Envoy local rate limit) |
| Cần **tuyệt đối không vượt limit** (billing, quota chính sách cứng) | Sliding window log |
| Đơn giản, traffic thấp, fixed window chấp nhận được | Fixed window counter (Redis INCR + TTL) |
 
### Hybrid thực tế
Nhiều gateway dùng **token bucket cục bộ** (trong process, O(1), nhanh) cho path thông thường, chỉ fallback sang **sliding window log trên Redis** khi cục bộ gần hết quota hoặc cần chính xác tuyệt đối (tier enterprise).
 
> Senior tip: sliding window log trên Redis có race condition nếu không dùng Lua script atomic. Luôn gom toàn bộ logic (trim, count, check, add) vào **một script Lua** chạy atomic trên Redis, không bao giờ đọc về client xử lý rồi ghi lại.`,
},
{
  id: 'qz-spring-973',
  topic: 'spring',
  level: 'mid',
  q: `Ứng dụng của bạn đang nâng cấp từ Spring Boot 3 lên Spring Boot 4 / Spring Framework 7. Về nền tảng (baseline), phát biểu nào đúng?`,
  options: [
    'JDK 17 là phiên bản tối thiểu, và các API của Spring dùng gói jakarta.* (Jakarta EE 11)',
    'JDK 8 vẫn là tối thiểu, các API giữ gói javax.* như Spring Boot 3',
    'Bắt buộc dùng JDK 25, ứng dụng không khởi động được trên JDK 17',
    'Chỉ hỗ trợ Jakarta EE 10 cùng JDK 11'
  ],
  answer: 0,
  explain: `**Đáp án đúng: JDK 17 là tối thiểu, Spring dùng gói jakarta.* (Jakarta EE 11).**

### Tóm tắt
Spring Boot 4 / Spring Framework 7 yêu cầu JDK 17 làm nền tảng tối thiểu được hỗ trợ và dùng Jakarta EE 11, nên các API của Spring chuyển sang không gian tên jakarta.* (ví dụ jakarta.servlet.HttpServletRequest, jakarta.persistence.Entity) thay vì javax.*. Khi nâng từ Spring Boot 3, bạn phải đổi mọi import javax.* sang jakarta.*, nếu không code báo lỗi "package javax does not exist".

### Vì sao đúng
Spring Framework 7 và Spring Boot 4 nhắm Java 17 làm bản LTS thấp nhất. Jakarta EE 11 là bản đặc tả dùng không gian tên jakarta.* sau khi Eclipse chuyển Java EE sang Jakarta Foundation. Việc nâng Spring Boot 3 (javax.*) lên Boot 4 bắt buộc đổi gói import cho servlet, JPA, validation… Code chưa đổi sẽ không biên dịch.

### Vì sao các phương án còn lại sai
- **JDK 8 và javax.***: đó là Spring Boot 2/3, không phải Boot 4.
- **Bắt buộc JDK 25**: sai. Spring Blog xác nhận Boot 4 "first class support Java 25" nhưng vẫn giữ tương thích JDK 17, nên ứng dụng chạy được trên JDK 17.
- **Jakarta EE 10 + JDK 11**: sai, Boot 4 dùng Jakarta EE 11 và JDK 17.

> Senior tip: trước khi nâng Boot 4, hãy tìm tất cả import javax.* trong dự án và đổi sang jakarta.*. Kiểm tra lại các Maven/Gradle dependency vì một số thư viện cũ chưa có bản jakarta.`
},
{
  id: 'qz-spring-974',
  topic: 'spring',
  level: 'mid',
  q: `Spring Boot 4 tiến hành mô-đun hóa toàn bộ codebase thành các starter nhỏ hơn, tập trung hơn (modular starters). Lợi ích chính của thay đổi này là gì?`,
  options: [
    'Jar nhỏ hơn, ứng dụng chỉ kéo vào thư viện thực sự cần cho tính năng mà nó dùng',
    'Bắt buộc phải dùng GraalVM native image',
    'Tắt hoàn toàn tự động cấu hình (auto-configuration)',
    'Chỉ chạy được trên JDK 25'
  ],
  answer: 0,
  explain: `**Đáp án đúng: jar nhỏ hơn, chỉ phụ thuộc vào thư viện thực sự sử dụng.**

### Tóm tắt
Mô-đun hóa chia các starter lớn thành nhiều jar nhỏ, chuyên biệt hơn. Ứng dụng chỉ kéo vào những thứ nó thực sự dùng, giảm kích thước triển khai và giảm rủi ro bảo mật từ thư viện thừa nằm trong classpath.

### Vì sao đúng
Trước Boot 4, spring-boot-starter-web kéo theo nhiều thứ có thể không cần. Boot 4 tách thành các jar nhỏ, tập trung, nên bạn thêm vào build chỉ những starter mình cần (starter-webmvc, starter-webflux, starter-data-jpa…). Giảm tổng dung lượng jar, giảm thời gian khởi động, và giảm diện mục tấn công.

### Vì sao các phương án còn lại sai
- **Bắt buộc GraalVM**: sai, mô-đun hóa hỗ trợ native image tốt hơn nhưng không bắt buộc dùng GraalVM.
- **Tắt auto-configuration**: sai, tự động cấu hình vẫn hoạt động như trước, chỉ khởi động có chọn lọc hơn.
- **Chỉ JDK 25**: sai, Boot 4 vẫn chạy trên JDK 17; Java 25 chỉ là được hỗ trợ xuất sắc thêm.

> Senior tip: khi khởi tạo dự án trên start.spring.io, chỉ chọn đúng starter cần thiết; sau đó kiểm tra dependency tree (mvn dependency:tree hoặc Gradle dependencies) để loại starter không dùng.`
},
{
  id: 'qz-spring-975',
  topic: 'spring',
  level: 'senior',
  q: `Spring Boot 4 dùng Jackson 3 làm trình xử lý JSON mặc định. Bạn đặt spring.jackson.serialization.write-dates-as-timestamps=false trong application.yml. Điều gì xảy ra với ngày giờ (ví dụ LocalDateTime) khi serialize ra JSON?`,
  options: [
    'Spring vẫn đọc thuộc tính spring.jackson.* và áp dụng vào ObjectMapper thông qua builder, nên LocalDateTime được xuất theo chuỗi ISO-8601',
    'Spring Boot 4 đã bỏ hỗ trợ spring.jackson.*, bạn phải cấu hình Jackson bằng code Java',
    'Thuộc tính chỉ tác dụng cho WebFlux, Spring MVC bỏ qua hoàn toàn',
    'Jackson 3 tự áp dụng spring.jackson.* lên mọi ObjectMapper do ứng dụng tự tạo, kể cả new ObjectMapper()'
  ],
  answer: 0,
  explain: `**Đáp án đúng: spring.jackson.* vẫn được Spring Boot 4 đọc và áp dụng qua builder, nên LocalDateTime xuất ra chuỗi ISO-8601.**

### Tóm tắt
Các thuộc tính bắt đầu bằng spring.jackson.* vẫn được Spring Boot 4 đọc và đưa vào ObjectMapper thông qua builder mặc định. Việc nâng Jackson lên phiên bản 3 không thay đổi cơ chế này, nên ngày giờ sẽ ra JSON dưới dạng chuỗi (ví dụ 2026-12-03T14:07:00) thay vì số milliseconds, cho cả Spring MVC và WebFlux.

### Vì sao đúng
Spring Boot đọc spring.jackson.* và áp dụng vào {{Jackson2ObjectMapperBuilder}} (hoặc builder tương đương trong Boot 4) để cấu hình ObjectMapper do auto-configuration tạo ra. Thuộc tính write-dates-as-timestamps=false được ánh xạ sang {{SerializationFeature.WRITE_DATES_AS_TIMESTAMPS}}. Kết quả ngày giờ xuất ra chuỗi ISO-8601 thay vì timestamp số.

### Vì sao các phương án còn lại sai
- **Bỏ spring.jackson.***: sai, các thuộc tính này vẫn được hỗ trợ đầy đủ trong Boot 4.
- **Chỉ WebFlux**: sai, ObjectMapper dùng chung cấu hình cho cả Spring MVC và WebFlux.
- **Jackson 3 áp dụng lên new ObjectMapper()**: sai, ObjectMapper do ứng dụng tự tạo bằng new ObjectMapper() không đi qua builder của Boot, nên không nhận spring.jackson.*. Nếu muốn giữ cấu hình của Boot, hãy dùng Jackson2ObjectMapperBuilderCustomizer thay vì thay thế ObjectMapper bằng @Bean mới.

> Senior tip: quy tắc "customize, đừng replace" — tùy chỉnh ObjectMapper của Boot qua Customizer thay vì định nghĩa lại @Bean ObjectMapper bằng new ObjectMapper(), nếu không sẽ mất toàn bộ cấu hình spring.jackson.* và module mặc định.`
},
{
  id: 'qz-spring-976',
  topic: 'spring',
  level: 'senior',
  q: `Bạn muốn giới hạn số luồng gọi đồng thời vào method gửi thông báo bằng tính năng resilience mới của Spring Framework 7. Phát biểu nào đúng?`,
  options: [
    'Gắn @ConcurrencyLimit(10) lên method và @EnableResilientMethods lên class @Configuration, framework sẽ hạn chế tối đa 10 lần gọi method chạy đồng thời',
    'Chỉ cần gắn @ConcurrencyLimit lên method, không cần @EnableResilientMethods nữa',
    '@ConcurrencyLimit giới hạn tổng số request của toàn cluster (tất cả pod cùng chia sẻ giới hạn)',
    '@ConcurrencyLimit chỉ hoạt động với Virtual Threads, không dùng được với luồng plataform thông thường'
  ],
  answer: 0,
  explain: `**Đáp án đúng: @ConcurrencyLimit(n) giới hạn số lần gọi đồng thời trên một bean instance, và bạn phải bật nó bằng @EnableResilientMethods trên class @Configuration mới có hiệu lực.**

### Tóm tắt
Spring Framework 7 giới thiệu tính năng "concurrency throttling" để bảo vệ tài nguyên bị truy cập bởi quá nhiều luồng cùng lúc — điều quan trọng với Virtual Threads vì thường không giới hạn kích thước pool luồng. Để dùng, ghi {{@ConcurrencyLimit(10)}} lên method (hoặc lên class để áp tất cả method trong class) và thêm {{@EnableResilientMethods}} vào class {{@Configuration}} để Spring tạo AOP interceptor can thiệp vào gọi method.

### Vì sao đúng
Nếu 10 luồng đang chạy method thì luồng thứ 11 sẽ bị hạn chế (chờ), tránh làm quá tải tài nguyên mục tiêu. @EnableResilientMethods là điều kiện cần để Spring bật interceptor và @ConcurrencyLimit mới có tác dụng thực.

### Vì sao các phương án còn lại sai
- **Không cần {{@EnableResilientMethods}}**: sai, annotation chỉ là đánh dấu; nếu không bật resilient methods thì Spring không tạo interceptor và {{@ConcurrencyLimit}} không làm gì.
- **Giới hạn toàn cluster**: sai, {{@ConcurrencyLimit}} vận hành trong một JVM/bean instance, không chia sẻ giới hạn giữa các pod. Muốn giới hạn toàn cluster cần hệ thống riêng (ví dụ distributed rate limiter).
- **Chỉ Virtual Threads**: sai, hoạt động với cả luồng plataform thông thường và Virtual Threads.

> Senior tip: @ConcurrencyLimit(1) hiệu quả như khóa trên bean instance, hữu ích cho method không an toàn khi chạy đồng thời (ví dụ viết tệp duy nhất). Giới hạn quá thấp sẽ làm request chờ và tăng latency, hãy theo dõi số luồng đang chờ trước khi cắt sâu.`
},
{
  id: 'qz-spring-977',
  topic: 'spring',
  level: 'lead',
  multi: true,
  q: `Với @Retryable mới trong Spring Framework 7 (không phải dự án Spring Retry riêng), phát biểu nào sau đây đúng? (Chọn 2)`,
  options: [
    'Mặc định, method sẽ được thử lại cho mọi exception, tối đa 3 lần THỬ LẠI sau lần thất bại đầu, cách nhau 1 giây',
    'maxAttempts = 5 nghĩa là tổng cộng gọi method 5 lần (kể cả lần đầu), giống hệt hành vi của Spring Retry',
    'maxAttempts trong Spring Framework chỉ áp dụng cho các lần THỬ LẠI, không tính lần gọi đầu, do đó khác với Spring Retry',
    '@Retryable chỉ được khai báo trên method, không được khai báo trên lớp'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: @Retryable mới của Spring Framework 7 mặc định retry mọi exception, tối đa 3 lần thử lại sau lần thất bại đầu với khoảng 1 giây; và maxAttempts chỉ đếm số lần thử lại (không tính lần gọi đầu), khác với Spring Retry cũ.**

### Tóm tắt
Theo tài liệu Spring Framework 7, một method {{@Retryable}} mặc định sẽ được retry cho bất kỳ exception nào, tối đa 3 lần THỬ LẠI sau lần thất bại đầu, mỗi lần cách 1 giây. Ngoài ra, Spring Framework ghi rõ {{maxAttempts}} chỉ áp dụng cho các lần retry thực tế, không tính invoke đầu tiên; Spring Retry (dự án riêng) thì {{maxAttempts}} tính cả invoke đầu.

### Vì sao đúng
- Đúng thứ nhất: đúng theo tài liệu, mặc định retry mọi exception, tối đa 3 lần thử lại sau lần thất bại đầu, cách nhau 1 giây.
- Đúng thứ hai: {{@Retryable(maxAttempts = 5)}} trong Spring Framework 7 = 1 invoke đầu + tối đa 5 retry = tới 6 lần gọi; trong khi Spring Retry {{maxAttempts = 5}} = tổng cộng 5 lần gọi. Đây là điểm khác biệt quan trọng khi đọc tài liệu hay code cũ.

### Vì sao các phương án còn lại sai
- **{{maxAttempts = 5}} tổng cộng 5 lần**: đúng cho Spring Retry cũ, sai cho Spring Framework 7 (tại sao đã giải thích trên).
- **Chỉ trên method**: sai, {{@Retryable}} cũng có thể khai báo trên lớp (type-level) để áp dụng cho tất cả method được gọi qua proxy trong hệ phân cấp class đó.

### Lưu ý khi dùng
Bạn cần {{@EnableResilientMethods}} trên class {{@Configuration}} để Spring bật interceptor và {{@Retryable}} mới có tác dụng. Ngoài ra {{@Retryable}} cũng hỗ trợ method reactive (trả về Mono/Flux) bằng cách trang bị lại pipeline của Reactor.

> Senior tip: maxAttempts có ý nghĩa khác nhau giữa Spring Retry và Spring Framework 7 — khi đọc code cũ hoặc tài liệu, hãy xác nhận rõ từng phiên bản để không tính nhầm số lần gọi, đặc biệt quan trọng với gọi API bên ngoài có giới hạn tần suất.`
},
{
  id: 'qz-spring-978',
  topic: 'spring',
  level: 'senior',
  q: `Bạn cấu hình API versioning qua header API-Version và viết @GetMapping(path = "/account/{id}", version = "1.1+") trên một controller method. Hệ thống hỗ trợ phiên bản 1.1 và 1.2. Khách gọi với header API-Version: 1.2. Điều gì xảy ra?`,
  options: [
    'Request được xử lý bởi method này, vì "1.1+" là phiên bản cơ sở (baseline) hỗ trợ 1.1 và các phiên bản sau (1.2, 1.3…)',
    'Request bị từ chối vì method chỉ hỗ trợ đúng phiên bản 1.1, không phải 1.2',
    'Chỉ khớp nếu khách gửi đồng thời cả header 1.1 và 1.2',
    'Bạn phải viết method riêng cho 1.2, không thể dùng phiên bản cơ sở'
  ],
  answer: 0,
  explain: `**Đáp án đúng: request được xử lý bởi method này, vì "1.1+" là phiên bản cơ sở (baseline) hỗ trợ 1.1 và các phiên bản sau (1.2, 1.3…).**

### Tóm tắt
Trong API versioning của Spring Framework 7, một method có thể khai báo phiên bản cố định (ví dụ "1.1") hoặc phiên bản cơ sở (baseline) như "1.1+"; baseline có nghĩa method đó hỗ trợ phiên bản khai báo và tất cả phiên bản sau, nên header 1.2 vẫn khớp method version "1.1+".

### Vì sao đúng
Spring Framework 7 phân tích phiên bản theo semantic version (major.minor.patch, minor mặc định 0 nếu không có). Trong mapping, version có thể là bản cố định hoặc bản cơ sở ({{"1.1+"}}): bản cơ sở hữu ích khi thay đổi được áp dụng dần dần cho một số endpoint, không cần tạo thêm method cho endpoint chưa thay đổi. Với supported versions là 1.1 và 1.2, method version {{"1.1+"}} sẽ xử lý cả hai, vì 1.2 ≥ 1.1 và nằm trong phạm vi baseline. Spring cũng có thể gửi header phản hồi ({{Deprecation}}, {{Sunset}}, {{Link}} theo RFC 9745, RFC 8594) nếu bạn cấu hình bộ xử lý đánh dấu cũ.

### Vì sao các phương án còn lại sai
- **Chỉ hỗ trợ đúng 1.1**: đó là hành vi của phiên bản cố định ({{"1.1"}} không dấu +), không phải baseline {{"1.1+"}}.
- **Gửi cùng lúc 1.1 và 1.2**: header API-Version chỉ mang một giá trị cho một request.
- **Phải viết method riêng**: chính là vấn đề mà baseline version muốn giải quyết — giảm trùng lặp method khi endpoint chưa thay đổi.

> Senior tip: phiên bản trong đường dẫn (path) thì phải khai báo như một biến URI (ví dụ ~~~text "/api/{version}" ~~~); phiên bản trong header/tham số/query/media type không cần khai báo thêm trong mapping.`
},
{
  id: 'qz-spring-979',
  topic: 'spring',
  level: 'senior',
  multi: true,
  q: `Bạn định nghĩa nhiều Java interface gắn @HttpExchange/@GetExchange để gọi các REST API khác nhau. Spring Framework 7 thêm gì để giảm chi phí cấu hình khi số lượng interface tăng? (Chọn 2)`,
  options: [
    'HTTP Service Registry với annotation @ImportHttpServices: tự tạo và đăng ký proxy bean, cấu hình HTTP client theo nhóm (group)',
    'Phải viết @Bean HttpServiceProxyFactory riêng cho từng interface, Spring không có cách tự động hóa',
    'Mọi proxy HTTP service được đăng ký tự động và có thể truy cập thông qua bean HttpServiceProxyRegistry',
    'Chỉ hỗ trợ RestTemplate, đã loại bỏ WebClient'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: Spring Framework 7 giới thiệu HTTP Service Registry (@ImportHttpServices) để khai báo nhóm các HTTP service, tự động tạo và đăng ký proxy bean, và các proxy có thể truy cập qua bean HttpServiceProxyRegistry, giúp không cần viết @Bean factory cho từng interface.**

### Tóm tắt
Spring Framework 7 thêm một lớp registry phía trên {{HttpServiceProxyFactory}}. Bạn khai báo các HTTP service bởi nhóm (group) bằng ~~~text @ImportHttpServices(group = "...", types = {...}) ~~~ hoặc basePackages; Spring tự sinh proxy bean cho từng interface và đăng ký vào ứng dụng. Các proxy này có thể truy cập qua bean {{HttpServiceProxyRegistry}}.

### Vì sao đúng
- Đúng thứ nhất: {{@ImportHttpServices}} cho phép khai báo nhiều HTTP service cùng lúc, grouped theo cấu hình HTTP client chung (ví dụ cùng base-url); Spring tự tạo và đăng ký proxy bean, bạn không cần viết {{@Bean}} factory cho từng interface.
- Đúng thứ hai: sau khi đăng ký, bạn có thể lấy tất cả proxy client qua bean {{HttpServiceProxyRegistry}}, thuận tiện quản lý nhiều client. Mỗi nhóm mặc định dùng {{RestClient}}, có thể chuyển sang {{WebClient}} qua thuộc tính clientType. Spring Boot 4 còn áp dụng cấu hình client theo nhóm qua thuộc tính như {{spring.http.serviceclient.<ten-nhom>.base-url}}.

### Vì sao các phương án còn lại sai
- **Viết {{@Bean}} factory cho từng interface**: đó là cách làm cũ, rườm rà khi có nhiều interface; registry mới ra để khắc phục.
- **Chỉ {{RestTemplate}}**: sai, HTTP service client đã hỗ trợ {{RestClient}}, {{RestTemplate}} và {{WebClient}} từ Spring Framework 6, và Boot 4 giữ nguyên.

### Cách khai báo
~~~java
@ImportHttpServices(group = "github", types = {MilestoneService.class, ReleaseService.class})
@ImportHttpServices(group = "github", basePackages = "client.github")
@Configuration
public class ClientConfig { }
~~~
Sau đó inject MilestoneService trực tiếp vào controller/service mà không cần viết {{@Bean}} factory.

> Senior tip: nếu bạn gọi nhiều REST API bên ngoài, hãy nhóm chúng theo chung cấu hình (base-url, timeout) và dùng {{@ImportHttpServices}} để Spring quản lý vòng đời proxy, tránh viết lặp code tạo {{HttpServiceProxyFactory}}.`
},
{
  id: 'qz-spring-980',
  topic: 'spring',
  level: 'mid',
  multi: true,
  q: `Spring Boot 4 / Spring Framework 7 chuyển hỗ trợ null-safety sang JSpecify (kiểu dữ liệu gắn nhãn nullability). Phát biểu nào đúng? (Chọn 2)`,
  options: [
    '@Nullable, @NonNull, @NullMarked của gói org.jspecify.annotations dùng để biểu diễn rõ ràng nullable hay không nullable của một kiểu dữ liệu',
    'Các annotation cũ trong org.springframework.lang (ví dụ @Nullable, @NonNull) bị đánh dấu cũ (deprecated), thay bằng JSpecify',
    'JSpecify annotation chỉ có hiệu lực khi ứng dụng chạy, không ảnh hưởng quá trình biên dịch',
    'Bắt buộc phải cấu hình NullAway mới được phép viết @Nullable vào code'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: JSpecify cung cấp chuẩn annotation type-use (@Nullable, @NonNull, @NullMarked) trong gói org.jspecify.annotations để biểu diễn nullability trong kiểu dữ liệu; Spring Framework 7 đánh dấu các annotation cũ của org.springframework.lang là deprecated và khuyên dùng JSpecify thay thế.**

### Tóm tắt
@Nullable đánh dấu phần tử có thể là null, @NonNull đánh dấu không thể null, @NullMarked gói dấu tất cả kiểu trong gói là non-null theo mặc định (chỉ những gì gắn @Nullable mới có thể null). Đây là annotation type-use, gắn trực tiếp lên kiểu (ví dụ List<@Nullable String>), giúp công cụ phân tích và IDE hiểu rõ. Spring Framework 7 đánh dấu các annotation cũ của org.springframework.lang là deprecated.

### Vì sao đúng
- Đúng thứ nhất: {{@Nullable}}, {{@NonNull}}, {{@NullMarked}} của {{org.jspecify.annotations}} dùng để biểu diễn rõ ràng nullable hay không nullable của một kiểu dữ liệu.
- Đúng thứ hai: Spring Blog xác nhận "former Spring nullability annotations in the org.springframework.lang package are now deprecated in favor of JSpecify ones." Vì vậy {{org.springframework.lang.Nullable}}, {{@NonNull}}… vẫn có thể dùng để tương thích ngược nhưng không nên dùng trong code mới.

### Vì sao các phương án còn lại sai
- **Chỉ hiệu lực khi chạy**: sai, JSpecify là annotation trong mã nguồn, công cụ (IDE, NullAway, trình kiểm tra null tại biên dịch) đọc để phát hiện rủi ro NullPointerException sớm; thời gian chạy Java không nhìn thấy annotation type-use trừ khi có reflective processing riêng.
- **Bắt buộc NullAway**: sai, bạn có thể viết @Nullable để IDE cảnh báo mà không cần NullAway; NullAway chỉ là công cụ kiểm tra nghiêm ngặt hơn tại build nếu bạn muốn.

> Senior tip: dùng @NullMarked trên gói chứa phần lớn kiểu không-null, rồi chỉ gắn @Nullable cho những trường thực sự có thể null — giảm nhét annotation khắp nơi và giúp IDE/NullAway tập trung vào điểm nguy hiểm.`
},
{
  id: 'qz-spring-981',
  topic: 'spring',
  level: 'senior',
  q: `Bạn dùng RestClient với API versioning, cấu hình apiVersionInserter(ApiVersionInserter.useHeader("API-Version")) rồi gọi client.get().uri("/accounts/1").apiVersion(1.1).retrieve(). Vai trò của apiVersion(1.1) là gì?`,
  options: [
    'Chèn giá trị phiên bản (1.1) vào request, ví dụ header API-Version, qua ApiVersionInserter trước khi gửi đến server',
    'Buộc server phải trả về response theo cấu trúc phiên bản 1.1 bất kể endpoint hỗ trợ gì',
    'Tự chuyển đổi (downgrade) nội dung JSON trả về về định dạng phiên bản 1.1',
    'Chỉ dùng để ghi log phía client, không được gửi đi thực tế'
  ],
  answer: 0,
  explain: `**Đáp án đúng: apiVersion(1.1) chỉ định phiên bản API mà client muốn gọi; ApiVersionInserter (ví dụ dùng header API-Version) sẽ chèn giá trị đó vào request trước khi gửi, và server dùng ApiVersionStrategy để khớp với endpoint hỗ trợ phiên bản đó.**

### Tóm tắt
Trên phía client, Spring cung cấp ApiVersionInserter để xác định cách chèn phiên bản vào yêu cầu. RestClient.builder().apiVersionInserter(ApiVersionInserter.useHeader("API-Version")) có nghĩa là mỗi request sẽ mang header API-Version: 1.1 (khi bạn gọi .apiVersion(1.1)). Server sau đó phân tích header, so sánh với phiên bản các controller method (fixed version hoặc baseline "x.y+") và chọn method khớp, hoặc trả về lỗi nếu không có phiên bản nào hỗ trợ.

### Vì sao đúng
.Trong flow gọi RestClient, .apiVersion(1.1) gắn phiên bản vào yêu cầu; ApiVersionInserter.useHeader("API-Version") cho giá trị này vào header API-Version. Server dùng ApiVersionStrategy để phân tích header, so sánh với phiên bản các controller method, rồi chọn method khớp hoặc trả lỗi nếu không có phiên bản hỗ trợ.

### Vì sao các phương án còn lại sai
- **Buộc server trả cấu trúc 1.1**: sai, phiên bản chỉ dùng để chọn endpoint/method; nội dung response vẫn do controller quyết định.
- **Tự chuyển đổi JSON**: sai, Spring không có cơ chế biến đổi body giữa các phiên bản tự động; việc chuyển đổi dữ liệu (nếu có) do bạn viết code.
- **Chỉ ghi log**: sai, phiên bản được gửi kèm request để server xử lý, không chỉ để log.

> Senior tip: trên phía server, hãy cấu hình spring.mvc.apiversion.use.header=API-Version (Spring Boot 4) và dùng version attribute trên @GetMapping/@PostMapping… để server biết chấp nhận phiên bản nào.`
},
{
  id: 'qz-spring-982',
  topic: 'spring',
  level: 'lead',
  q: `Trong Spring Framework 7 / Spring Boot 4, các annotation null-safety cũ trong gói org.springframework.lang (ví dụ @Nullable, @NonNull) được xử lý thế nào, và bạn nên thay thế bằng gì?`,
  options: [
    'Đánh dấu cũ (deprecated), khuyên thay bằng các annotation của JSpecify trong gói org.jspecify.annotations (@Nullable, @NonNull, @NullMarked)',
    'Bị xóa hoàn toàn, code dùng org.springframework.lang sẽ không biên dịch được',
    'Vẫn là cách khuyên dùng, JSpecify chỉ dùng cho Kotlin',
    'Chuyển sang dùng javax.annotation.Nullable của Jakarta EE'
  ],
  answer: 0,
  explain: `**Đáp án đúng: các annotation null-safety cũ trong org.springframework.lang bị đánh dấu cũ (deprecated), khuyên thay bằng JSpecify (org.jspecify.annotations: @Nullable, @NonNull, @NullMarked).**

### Tóm tắt
Spring Framework 7 đánh dấu các annotation null-safety cũ trong org.springframework.lang là deprecated và khuyên dùng các annotation JSpecify trong org.jspecify.annotations (@Nullable, @NonNull, @NullMarked) để biểu diễn nullability kiểu dữ liệu. Các annotation cũ vẫn có thể dùng để duy trì tương thích ngược, nhưng code mới nên dùng JSpecify.

### Vì sao đúng
Spring Blog về null-safety trong Spring Boot 4 khẳng định: "former Spring nullability annotations in the org.springframework.lang package are now deprecated in favor of JSpecify ones." Vì vậy org.springframework.lang.Nullable, @NonNull… vẫn biên dịch và chạy được (tương thích ngược), nhưng code mới nên dùng org.jspecify.annotations.Nullable, @NonNull, @NullMarked. JSpecify là chuẩn chung của hệ sinh thái Java (không ràng buộc với một công cụ cụ thể), và Kotlin 2 (baseline mới của Boot 4) tự chuyển JSpecify sang nullability của Kotlin.

### Vì sao các phương án còn lại sai
- **Bị xóa hoàn toàn**: sai, chỉ là deprecated, vẫn biên dịch và chạy được để không phá code đang tồn tại.
- **Vẫn là cách khuyên dùng, JSpecify chỉ Kotlin**: sai, JSpecify là chuẩn Java, Spring khuyên dùng thay cho org.springframework.lang; Kotlin chỉ là một trong những ngôn ngữ hưởng lợi.
- **javax.annotation.Nullable**: sai, javax.* là không gian tên cũ của Java EE/Jakarta EE trước khi chuyển sang jakarta.*, không phải giải pháp null-safety hiện đại của Spring.

### Cách di dời
~~~java
// Cũ (Spring Framework 6 / Boot 3)
import org.springframework.lang.Nullable;
public Order find(@Nullable Long id) { ... }

// Mới (Spring Framework 7 / Boot 4)
import org.jspecify.annotations.Nullable;
public Order find(@Nullable Long id) { ... }
~~~

> Senior tip: khi di dời, hãy bung @NullMarked lên gói chứa phần lớn kiểu không-null, rồi chỉ gắn @Nullable cho trường thực sự có thể null; đồng thời cấu hình IDE (IntelliJ IDEA 2025.3+ hỗ trợ JSpecify) để nhận cảnh báo NullPointerException tiềm ẩn ngay khi viết code.`
},
{
  id: 'qz-spring-983',
  topic: 'spring',
  level: 'senior',
  q: `Spring Framework 7 thêm HTTP Service Registry để giảm chi phí cấu hình khi khai báo nhiều HTTP interface client (gắn @HttpExchange/@GetExchange). Tính năng nào KHÔNG được cung cấp bởi registry này?`,
  options: [
    'Tự động tạo và đăng ký proxy bean cho từng HTTP interface',
    'Cho phép nhóm các HTTP service theo chung cấu hình HTTP client (group)',
    'Cung cấp bean HttpServiceProxyRegistry để truy cập tất cả proxy đã đăng ký',
    'Bắt buộc phải viết @Bean HttpServiceProxyFactory riêng cho từng interface'
  ],
  answer: 3,
  explain: `**Đáp án đúng: registry KHÔNG bắt buộc viết @Bean factory cho từng interface — chính là vấn đề mà registry giải quyết.**

### Vì sao đúng
Spring Framework 7 giới thiệu HTTP Service Registry (qua @ImportHttpServices) để khai báo nhóm HTTP service; Spring tự sinh proxy bean cho từng interface và đăng ký vào context. Bạn không cần viết @Bean factory thủ công. Các proxy có thể truy xuất qua bean HttpServiceProxyRegistry.

### Vì sao các phương án còn lại sai
- **Tự động tạo proxy**: đúng, registry làm chính việc này.
- **Nhóm theo group**: đúng, @ImportHttpServices(group = "...") cho phép nhóm chung cấu hình HTTP client (base-url, timeout...).
- **HttpServiceProxyRegistry**: đúng, bean này cho phép truy cập tất cả proxy đã đăng ký.

### Cách dùng
~~~java
@ImportHttpServices(group = "github", types = {MilestoneService.class, ReleaseService.class})
@Configuration
public class ClientConfig { }
// Inject MilestoneService trực tiếp, không cần @Bean factory
~~~

> Senior tip: khi gọi nhiều REST API bên ngoài, hãy nhóm theo chung cấu hình (base-url, timeout) và dùng @ImportHttpServices để Spring quản lý vòng đời proxy, tránh viết lặp code tạo HttpServiceProxyFactory.`
},
{
  id: 'qz-spring-984',
  topic: 'spring',
  level: 'senior',
  multi: true,
  q: `Trong API Versioning của Spring Framework 7 / Spring Boot 4, phát biểu nào đúng về baseline version (ví dụ "1.1+")? (Chọn 2)`,
  options: [
    'Baseline version "1.1+" có nghĩa method hỗ trợ phiên bản 1.1 và mọi phiên bản sau (1.2, 1.3…)',
    'Baseline version chỉ hoạt động khi API version được truyền qua path variable, không hỗ trợ header',
    'Khi supported versions là 1.1 và 1.2, method version "1.1+" sẽ khớp cả hai phiên bản',
    'Phải viết method riêng cho từng phiên bản, không thể dùng baseline version'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: baseline version "1.1+" hỗ trợ phiên bản khai báo và tất cả phiên bản sau; với supported versions 1.1 và 1.2, method version "1.1+" khớp cả hai.**

### Tóm tắt
Spring Framework 7 phân tích phiên bản theo semantic version (major.minor.patch). Trong mapping, version có thể là bản cố định ("1.1") hoặc baseline ("1.1+"): baseline hữu ích khi thay đổi áp dụng dần cho một số endpoint, không cần tạo thêm method cho endpoint chưa thay đổi.

### Vì sao đúng
- Đúng thứ nhất: "1.1+" có nghĩa method đó hỗ trợ phiên bản 1.1 và mọi phiên bản sau (1.2, 1.3...).
- Đúng thứ ba: Spring so sánh semantic version; 1.2 ≥ 1.1 và nằm trong phạm vi baseline, nên khớp.

### Vì sao các phương án còn lại sai
- **Chỉ path variable**: sai, baseline version hoạt động với mọi cách truyền version (header, query param, media type, path).
- **Phải viết method riêng**: sai, đó chính là vấn đề baseline version giải quyết — giảm trùng lặp method.

### Cấu hình
~~~properties
spring.mvc.apiversion.use.header=API-Version
~~~
~~~java
@GetMapping(path = "/account/{id}", version = "1.1+")
public Account getAccount() { }
~~~

> Senior tip: phiên bản trong đường dẫn (path) khai báo như biến URI ("/api/{version}"); phiên bản trong header/tham số/query/media type không cần khai báo thêm trong mapping.`
},
{
  id: 'qz-spring-985',
  topic: 'spring',
  level: 'lead',
  q: `Spring Framework 7 đưa core retry support vào spring-core (@Retryable, @ConcurrencyLimit, RetryTemplate). Khác biệt quan trọng về maxAttempts giữa @Retryable của Spring Framework 7 và Spring Retry cũ là gì?`,
  options: [
    'Spring Framework 7: maxAttempts = số lần retry SAU lần gọi đầu (tổng = maxAttempts + 1); Spring Retry: maxAttempts = tổng số lần gọi',
    'Cả hai đều tính maxAttempts = tổng số lần gọi (kể cả lần đầu)',
    'Spring Framework 7: maxAttempts = tổng số lần gọi; Spring Retry: maxAttempts = số lần retry',
    'Không có khác biệt, cả hai dùng chung ngữ nghĩa'
  ],
  answer: 0,
  explain: `**Đáp án đúng: Spring Framework 7 @Retryable(maxAttempts = 5) = 1 lần gọi đầu + tối đa 5 lần retry = tới 6 lần gọi; Spring Retry @Retryable(maxAttempts = 5) = tổng cộng 5 lần gọi.**

### Tóm tắt
Đây là điểm khác biệt quan trọng khi đọc tài liệu hay code cũ. Spring Framework 7 thiết kế lại retry support tối giản từ Spring Retry, đổi ngữ nghĩa maxAttempts để rõ ràng hơn: nó chỉ đếm số lần *thử lại* (retry attempts), không kể lần gọi ban đầu.

### Vì sao đúng
Blog "Core Spring Resilience Features" và release notes khẳng định: "the value for the maxAttempts attribute in Spring Retry's @Retryable annotation applies to the initial invocation of the retryable operation as well as the retry attempts; whereas, maxAttempts in Spring Framework only applies to the actual retry attempts."

### Vì sao các phương án còn lại sai
- **Cả hai cùng ngữ nghĩa**: sai, là khác biệt thiết kế có chủ đích.
- **Spring Framework 7 tính tổng số lần**: sai, ngược lại Spring Retry mới tính tổng.
- **Không khác biệt**: sai.

### Ví dụ
~~~java
// Spring Framework 7: 1 initial + 5 retry = 6 lần gọi tối đa
@Retryable(maxAttempts = 5, delay = 100)
public void callExternalApi() { ... }

// Spring Retry (cũ): maxAttempts = 5 nghĩa là tổng 5 lần gọi
~~~

### Kích hoạt
Cần @EnableResilientMethods trên class @Configuration hoặc định nghĩa RetryAnnotationBeanPostProcessor bean.

> Senior tip: khi di dời từ Spring Retry sang Spring Framework 7, hãy điều chỉnh maxAttempts: nếu code cũ dùng maxAttempts = 3 (tổng 3 lần), code mới nên dùng maxAttempts = 2 để giữ hành vi giống nhau. Đặc biệt quan trọng với API bên ngoài có giới hạn tần suất (rate limit).`
},
{
  id: 'qz-spring-986',
  topic: 'spring',
  level: 'senior',
  q: `Bạn muốn giới hạn độ song song của method sendNotification() xuống tối đa 10 luồng cùng lúc. Annotation nào của Spring Framework 7 dùng cho việc này, và cần kích hoạt thế nào?`,
  options: [
    '@ConcurrencyLimit(10) trên method + @EnableResilientMethods trên @Configuration',
    '@RateLimiter(10) trên method + @EnableRateLimiting trên @Configuration',
    '@Async(10) trên method + @EnableAsync trên @Configuration',
    '@Bulkhead(10) trên method + @EnableResilience4j trên @Configuration'
  ],
  answer: 0,
  explain: `**Đáp án đúng: @ConcurrencyLimit(10) trên method + @EnableResilientMethods trên @Configuration.**

### Tóm tắt
Spring Framework 7 thêm @ConcurrencyLimit (trong gói org.springframework.resilience.annotation) để giới hạn số lượng lời gọi đồng thời vào một method. Mặc định limit = 1 (chỉ 1 luồng cùng lúc). Kích hoạt bằng @EnableResilientMethods.

### Vì sao đúng
Blog "Core Spring Resilience Features" và release notes mô tả: "Simply annotate a method in a Spring-managed component with @ConcurrencyLimit and annotate a @Configuration class with @EnableResilientMethods to enable automatic throttling."

### Vì sao các phương án còn lại sai
- **@RateLimiter/@EnableRateLimiting**: không tồn tại trong Spring Framework core (có thể có trong Resilience4j hoặc Spring Cloud Circuit Breaker).
- **@Async(10)**: @Async không nhận tham số số lượng luồng; executor quản lý pool size riêng.
- **@Bulkhead/@EnableResilience4j**: Resilience4j là thư viện riêng, không phải Spring Framework core.

### Ví dụ
~~~java
@ConcurrencyLimit(10)
public void sendNotification() {
    this.jmsClient.destination("notifications").send(...);
}

@Configuration
@EnableResilientMethods
public class ResilienceConfig { }
~~~

> Senior tip: @ConcurrencyLimit đặc biệt hữu ích với Virtual Threads (không có pool limit mặc định) để bảo vệ tài nguyên downstream (DB connection, API bên ngoài). Có thể đặt ở type-level để áp dụng cho toàn bộ class hierarchy.`
},
{
  id: 'qz-spring-987',
  topic: 'spring',
  level: 'senior',
  multi: true,
  q: `Spring Boot 4 / Spring Framework 7 chuyển null-safety sang JSpecify. Phát biểu nào đúng? (Chọn 2)`,
  options: [
    'Annotation JSpecify (@Nullable, @NonNull, @NullMarked) nằm trong gói org.jspecify.annotations, dùng để biểu diễn nullability của kiểu dữ liệu (type-use)',
    'Các annotation cũ trong org.springframework.lang (@Nullable, @NonNull) bị đánh dấu deprecated, khuyên thay bằng JSpecify',
    'JSpecify annotation chỉ có hiệu lực ở runtime, không ảnh hưởng biên dịch hay IDE',
    'Bắt buộc phải cấu hình NullAway mới được phép viết @Nullable vào code'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: JSpecify cung cấp annotation type-use (@Nullable, @NonNull, @NullMarked) trong org.jspecify.annotations; Spring Framework 7 đánh dấu org.springframework.lang annotations là deprecated khuyên dùng JSpecify.**

### Tóm tắt
@Nullable đánh dấu phần tử có thể null, @NonNull đánh dấu không thể null, @NullMarked gói dấu tất cả kiểu trong gói là non-null mặc định (chỉ những gì gắn @Nullable mới có thể null). Đây là annotation type-use, gắn trực tiếp lên kiểu (ví dụ List<@Nullable String>), giúp công cụ phân tích và IDE hiểu rõ.

### Vì sao đúng
- Đúng thứ nhất: @Nullable, @NonNull, @NullMarked của org.jspecify.annotations biểu diễn nullability kiểu dữ liệu.
- Đúng thứ hai: Spring Blog khẳng định "former Spring nullability annotations in the org.springframework.lang package are now deprecated in favor of JSpecify ones." Các annotation cũ vẫn biên dịch/chạy được (tương thích ngược) nhưng code mới nên dùng JSpecify.

### Vì sao các phương án còn lại sai
- **Chỉ hiệu lực runtime**: sai, JSpecify là annotation trong mã nguồn, IDE/NullAway/trình kiểm tra null tại biên dịch đọc để phát hiện NPE sớm; runtime Java không nhìn thấy annotation type-use trừ khi có reflective processing riêng.
- **Bắt buộc NullAway**: sai, bạn có thể viết @Nullable để IDE cảnh báo mà không cần NullAway; NullAway chỉ là công cụ kiểm tra nghiêm ngặt hơn tại build nếu muốn.

### Di dời
~~~java
// Cũ (Spring Framework 6 / Boot 3)
import org.springframework.lang.Nullable;
public Order find(@Nullable Long id) { ... }

// Mới (Spring Framework 7 / Boot 4)
import org.jspecify.annotations.Nullable;
public Order find(@Nullable Long id) { }
~~~

> Senior tip: dùng @NullMarked trên gói chứa phần lớn kiểu không-null, rồi chỉ gắn @Nullable cho trường thực sự có thể null — giảm nhét annotation khắp nơi và giúp IDE/NullAway tập trung vào điểm nguy hiểm. IntelliJ IDEA 2025.3+ hỗ trợ JSpecify tự động.`
},
{
  id: 'qz-spring-988',
  topic: 'spring',
  level: 'lead',
  q: `Spring Framework 7 mặc định hỗ trợ Jackson 3.x (package tools.jackson) và deprecate Jackson 2.x. Khẳng định nào SAI về thay đổi này?`,
  options: [
    'Jackson 3.x dùng package tools.jackson thay vì com.fasterxml.jackson',
    'Các annotation trong jackson-annotations (@JsonView, @JsonTypeInfo) vẫn ở com.fasterxml.jackson để dễ nâng cấp',
    'Không có Jackson2ObjectMapperBuilder tương đương trong Jackson 3.x; khuyên dùng JsonMapper.builder()',
    'Jackson 2.x bị xóa hoàn toàn khỏi Spring Framework 7, không thể dùng được nữa'
  ],
  answer: 3,
  explain: `**Đáp án SAI: Jackson 2.x KHÔNG bị xóa hoàn toàn — nó vẫn được hỗ trợ dưới dạng deprecated (fallback), plan là disable auto-detection ở 7.1 và remove ở 7.2.**

### Tóm tắt
Spring Framework 7 default sang Jackson 3.x, nhưng giữ Jackson 2.x ở dạng deprecated để không phá vỡ ứng dụng hiện tại. Đây là thay đổi lớn nhưng có lộ trình chuyển đổi rõ ràng.

### Vì sao đúng (phương án 3 là SAI)
Release notes: "we default to supporting Jackson 3.x in our entire stack, falling back to Jackson 2.x. Support for the Jackson 2.x generation has been deprecated in Spring Framework, and our current plan is to disable its auto-detection in 7.1, and remove its support entirely in 7.2."

### Vì sao các phương án còn lại ĐÚNG (không phải đáp án)
- **Package tools.jackson**: đúng, Jackson 3.x dùng package mới.
- **jackson-annotations vẫn ở com.fasterxml.jackson**: đúng, để dễ upgrade.
- **Không có Jackson2ObjectMapperBuilder**: đúng, khuyên dùng JsonMapper.builder(), CBORMapper.builder().

> Senior tip: khi upgrade, hãy thay Jackson2ObjectMapperBuilder bằng JsonMapper.builder() và kiểm tra các module Jackson phụ thuộc (datatype, datatype-jsr310...). Nếu project còn dùng Jackson 2.x, có thể tạm thời giữ lại nhưng nên lập kế hoạch chuyển sang 3.x trước Spring Framework 7.2.`
},
{
  id: 'qz-spring-989',
  topic: 'spring',
  level: 'senior',
  q: `Spring Framework 7 thêm Programmatic Bean Registration với BeanRegistrar. Vấn đề nào mà cơ chế này giải quyết so với @Bean truyền thống?`,
  options: [
    'Cho phép đăng ký nhiều bean trong một phương thức, và khai báo kiểu trả về trừu tượng hơn',
    'Thay thế hoàn toàn @Configuration và @ComponentScan',
    'Chỉ dùng cho bean prototype, không hỗ trợ singleton',
    'Bắt buộc phải dùng XML configuration để khai báo BeanRegistrar'
  ],
  answer: 0,
  explain: `**Đáp án đúng: BeanRegistrar cho phép đăng ký nhiều bean trong một lần đăng ký, và không bắt buộc kiểu trả về phải là kiểu cụ thể nhất (concrete type) như @Bean method.**

### Tóm tắt
@Bean method truyền thống: một method = một bean, phải khai báo kiểu trả về cụ thể nhất. BeanRegistrar (interface trong org.springframework.context) cho phép logic đăng ký phức tạp, đăng ký nhiều bean, và dùng kiểu trừu tượng.

### Vì sao đúng
Release notes: "Applications should never attempt to register several beans within a single @Bean method... Those requirements often get in the way of more flexible bean registrations when more logic is required, or when multiple registration is needed. This major version introduces a new programmatic bean registration mechanism with the BeanRegistrar contract."

### Vì sao các phương án còn lại sai
- **Thay thế @Configuration/@ComponentScan**: sai, BeanRegistrar bổ sung, không thay thế.
- **Chỉ prototype**: sai, hỗ trợ mọi scope.
- **Bắt buộc XML**: sai, là Java-based registration.

### Ví dụ
~~~java
@Component
public class MyBeanRegistrar implements BeanRegistrar {
    @Override
    public void registerBeans(BeanRegistry registry) {
        registry.registerBean("beanA", BeanDefinitionBuilder.genericBeanDefinition(ServiceA.class).getBeanDefinition());
        registry.registerBean("beanB", BeanDefinitionBuilder.genericBeanDefinition(ServiceB.class).getBeanDefinition());
    }
}
~~~

> Senior tip: dùng BeanRegistrar khi cần đăng ký bean động dựa trên điều kiện runtime, hoặc khi một module cần contribute nhiều bean mà không muốn lộ chi tiết implement qua @Bean method.`
},
{
  id: 'qz-spring-990',
  topic: 'spring',
  level: 'senior',
  q: `Spring Framework 7 thêm RestTestClient — biến thể non-reactive của WebTestClient. Khẳng định nào SAI về RestTestClient?`,
  options: [
    'Có thể bind vào live server, MVC @Controller, hoặc ApplicationContext',
    'Cung cấp fluent API và assertions giống WebTestClient',
    'Chỉ hỗ trợ reactive stack (WebFlux), không dùng được cho Spring MVC',
    'Có thể cấu hình ApiVersionInserter cho client-side API versioning trong test'
  ],
  answer: 2,
  explain: `**Đáp án SAI: RestTestClient KHÔNG chỉ hỗ trợ reactive stack — nó là client non-reactive, dùng cho cả Spring MVC (servlet stack) và live server.**

### Tóm tắt
RestTestClient là biến thể blocking (non-reactive) của WebTestClient, thiết kế cho các ứng dụng không dùng WebFlux. Nó test được cả servlet stack (Spring MVC) và live server.

### Vì sao đúng (phương án 2 là SAI)
Release notes: "providing a non-reactive variant for WebTestClient. Developers like the way WebTestClient can test live servers and mock setups... This is now done with the new RestTestClient; you can bind it to a live server, an MVC @Controller or the application context."

### Vì sao các phương án còn lại ĐÚNG (không phải đáp án)
- **Bind live server/@Controller/ApplicationContext**: đúng, 3 chế độ setup.
- **Fluent API và assertions**: đúng, API tương tự WebTestClient.
- **ApiVersionInserter trong test**: đúng, client-side API versioning được hỗ trợ trong RestTestClient/WebTestClient.

> Senior tip: nếu project dùng Spring MVC (servlet), hãy dùng RestTestClient thay vì WebTestClient để tránh kéo dependency reactor-test không cần thiết.`
},
{
  id: 'qz-spring-991',
  topic: 'spring',
  level: 'lead',
  multi: true,
  q: `Spring Framework 7 loại bỏ một số API cũ. Phát biểu nào ĐÚNG về các loại bỏ này? (Chọn 2)`,
  options: [
    'spring-jcl module bị xóa, thay bằng Apache Commons Logging 1.3.0 (transparent cho hầu hết ứng dụng)',
    'Annotation javax.annotation.* và javax.inject.* (như @Resource, @PostConstruct, @Inject) KHÔNG còn hỗ trợ, phải chuyển sang jakarta.*',
    'Undertow support bị xóa vì Undertow chưa hỗ trợ Servlet 6.1 (baseline mới)',
    'RestTemplate bị xóa hoàn toàn trong Spring Framework 7'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: (1) spring-jcl → Apache Commons Logging 1.3.0; (2) javax.* annotations không còn hỗ trợ, bắt buộc chuyển sang jakarta.*.**

### Giải thích chi tiết

**Đúng 1**: spring-jcl module removed in favor of Apache Commons Logging 1.3.0. Transparent cho hầu hết app vì spring-jcl là transitive dependency.

**Đúng 2**: "Removed support for javax.annotation and javax.inject annotations" — các annotation như @javax.annotation.Resource, @javax.annotation.PostConstruct, @javax.inject.Inject không còn hoạt động. Phải migrate sang jakarta.annotation và jakarta.inject.

**Đúng 3 (nhưng không chọn do chỉ Chọn 2)**: "Undertow support removed" — Undertow hiện không hỗ trợ Servlet 6.1 (baseline Spring Framework 7). Spring MVC app vẫn deploy được trên Undertow nếu dùng standard Servlet support sau khi Undertow cập nhật.

**SAI 4**: RestTemplate KHÔNG bị xóa — nó bị **deprecated** trong reference documentation, và sẽ mark @Deprecated chính thức ở Spring Framework 7.1. Hiện vẫn dùng được.

> Senior tip: khi upgrade lên Spring Framework 7 / Boot 4, ưu tiên fix javax.* → jakarta.* trước (compile error), rồi xử lý deprecation RestTemplate (chuyển sang RestClient/HttpServiceClient).`
},
{
  id: 'qz-spring-992',
  topic: 'spring',
  level: 'senior',
  q: `Spring Framework 7 cải tiến SpEL để hỗ trợ java.util.Optional tốt hơn. Điều nào KHÔNG phải là khả năng mới?`,
  options: [
    'Gọi null-safe operations trên Optional với tự động unwrap (ví dụ: optionalValue?.property)',
    'Dùng Elvis operator (?:) để unwrap Optional tự động',
    'Optional.empty() tự động chuyển thành null khi so sánh với ==',
    'Có thể truy cập phần tử bên trong Optional mà không cần gọi .get() hoặc .orElse() tường minh'
  ],
  answer: 2,
  explain: `**Đáp án KHÔNG phải khả năng mới: Optional.empty() KHÔNG tự động chuyển thành null khi so sánh với ==.**

### Tóm tắt
Spring Framework 7 cải tiến SpEL: null-safe operator (?.) và Elvis operator (?:) giờ hoạt động trực tiếp trên java.util.Optional, tự unwrap giá trị bên trong.

### Vì sao đúng
Release notes: "The java.util.Optional type is now better supported in SpEL expressions. Not only can you now call null-safe operations on Optional types with transparent unwrapping, but you can also use the Elvis operator to automatically unwrap an Optional."

### Vì sao các phương án còn lại LÀ khả năng mới (đúng)
- **Null-safe operator trên Optional**: optionalValue?.property tự unwrap và truy cập property, trả null nếu Optional.empty().
- **Elvis operator unwrap Optional**: optionalValue ?: defaultValue tự unwrap, trả default nếu empty.
- **Truy cập phần tử không cần .get()**: chính là ý của null-safe/Elvis operator.

### Ví dụ
~~~java
// Trước (SpEL cũ)
#{userOptional != null ? userOptional.get().name : 'unknown'}

// Sau (Spring Framework 7)
#{userOptional?.name ?: 'unknown'}
~~~

> Senior tip: cải tiến này làm code SpEL ngắn gọn, an toàn hơn (tránh NoSuchElementException khi gọi .get() trên Optional.empty()), và nhất quán với cách Kotlin xử lý nullable types.`
},
{
  id: 'qz-api-096',
  topic: 'api', level: 'senior',
  q: `Client gọi {{GET /api/v1/orders/42}} qua gateway (Nginx hoặc Envoy đóng vai trò cổng trung gian đứng trước các pod Spring Boot). Đúng lúc rolling deploy (cập nhật lần lượt từng máy chủ), một pod bị tắt giữa chừng khi đang xử lý request. Gateway ghi log "upstream prematurely closed connection" (kết nối tới máy chủ phía sau bị đóng sớm) và client nhận {{502 Bad Gateway}}. Kết luận nào đúng nhất về mã 502 này?`,
  options: [
    'Ứng dụng đã xử lý xong và tự trả 502 kèm body ProblemDetail để báo lỗi nghiệp vụ của đơn hàng',
    '502 có nghĩa là gateway không còn upstream lành mạnh nào nên không chọn được máy chủ, giống hệt trường hợp 503',
    '502 do gateway sinh ra khi kết nối tới upstream bị đóng đột ngột, bị reset, hoặc upstream trả response không hợp lệ, trước khi gateway nhận đủ response hoàn chỉnh',
    '502 nghĩa là request của client sai cú pháp (ví dụ sai URL) nên gateway từ chối ngay trước khi chuyển xuống ứng dụng'
  ],
  answer: 2,
  explain: `**Đáp án đúng: 502 do gateway sinh ra khi upstream đóng kết nối đột ngột hoặc trả response hỏng, trước khi gateway kịp nhận đủ response.**

### Tóm tắt
**Gateway** (cổng trung gian) là máy đứng ở cửa ra vào hệ thống, nhận request từ client rồi chuyển tiếp xuống các máy chủ ứng dụng ở phía sau, giống lễ tân nhận thư rồi chuyển vào các phòng ban. Các máy phía sau đó gọi là **upstream** (phía thượng nguồn, nơi phát sinh dữ liệu thật). Khi upstream chết giữa chừng, gateway không cầm được lá thư trả lời hoàn chỉnh, nên tự nó viết giấy báo lỗi **502 Bad Gateway**.

### Chuyện gì xảy ra từng bước
1. Client gửi {{GET /orders/42}}.
2. Gateway chọn một pod Spring Boot và chuyển request xuống.
3. Đúng lúc đó pod bị tắt do deploy (đang nhận tín hiệu tắt máy), kết nối bị đóng khi response mới đi được nửa chừng.
4. Gateway chỉ thấy kết nối đứt, không có status line và body hoàn chỉnh hợp lệ để chuyển lại cho client.
5. Gateway tự sinh **502** và ghi log kiểu "upstream prematurely closed connection" hoặc "upstream reset".

Đó không phải mã do code nghiệp vụ của bạn chủ động trả. Ứng dụng Spring tự ném ngoại lệ thì thường trả **500 Internal Server Error**, và gateway chuyển nguyên 500 đó lên trên, không tự đổi thành 502.

### Vì sao các phương án còn lại sai
- **Ứng dụng tự trả 502 kèm ProblemDetail báo lỗi nghiệp vụ**: sai trong tình huống này. Lỗi nghiệp vụ (số dư không đủ, email trùng) có body và mã do ứng dụng quyết định (thường 409/422), còn ở đây app đang chết giữa chừng, không kịp viết body nào cả. Đừng thấy chữ "Bad Gateway" ở body mà kết luận nghiệp vụ hỏng.
- **Không còn upstream lành mạnh nên 502**: đó là việc của **503 Service Unavailable**: gateway nhìn vào kho upstream và thấy không còn máy nào khoẻ (hoặc mọi máy đều quá tải), nên không gửi request đi được. 502 khác ở chỗ gateway **đã gửi đi rồi**, nhưng phía nhận trả lời hỏng hoặc đứt giữa chừng.
- **Client sai cú pháp nên 502**: request hỏng cú pháp ở cửa gateway thường bị trả **400**, gateway không cần gọi xuống app. Còn 502 là lỗi ở đoạn gateway đi xuống phía sau.

### Phân biệt nhanh bốn mã hay nhầm
| Mã | Ai sinh ra | Nghĩa là |
|---|---|---|
| 500 | Ứng dụng phía sau | App nhận request, chạy code và nổ lỗi nội bộ |
| 502 | Gateway | Gateway chuyển tiếp xuống nhưng upstream đóng kết nối đột ngột hoặc trả response không hợp lệ |
| 503 | Gateway hoặc app quá tải | Chưa có upstream lành mạnh để gửi, hoặc upstream báo đang quá tải tạm thời |
| 504 | Gateway | Gateway chờ đủ lâu mà upstream không trả xong response trong thời hạn cho phép |

### Client nên xử lý thế nào
Với request đọc an toàn như GET, client có thể thử lại sau một khoảng chờ tăng dần (backoff). Với request ghi (POST tạo đơn, trừ tiền), phải cẩn thận hơn: pod chết sau khi đã ghi xuống database nhưng trước khi trả response thì client sẽ thấy 502 hoặc mất kết nối, mà đơn thực tế đã được tạo. Thử lại mù quáng có thể tạo đơn thứ hai. Cách an toàn là đối chiếu trạng thái trước (ví dụ GET lại theo mã tham chiếu client tự sinh), rồi mới quyết định gửi lại.

> Senior tip: deploy gây 502 hàng loạt thường do thiếu tắt máy êm ái (graceful shutdown): đặt {{server.shutdown=graceful}} cho Spring Boot, cho pod thời gian rút khỏi vòng cân bằng rồi mới tắt hẳn (preStop hook). Giám sát nên tách riêng tỷ lệ 502/503/504 của gateway theo từng upstream, vì ba mã này chỉ đúng một nơi hỏng cụ thể chứ không phải lúc nào cũng là "server sập".`
},
{
  id: 'qz-api-097',
  topic: 'api', level: 'senior',
  q: `Đối tác tải lên file CSV 180 MB gồm khoảng 2 triệu dòng để nhập dữ liệu sản phẩm. Phần kiểm tra định dạng file xong trong khoảng 2 giây, nhưng việc nhập hết vào database cần khoảng 8 phút. Gateway có timeout 30 giây. Cách phản hồi nào phù hợp nhất lúc nhận file?`,
  options: [
    'Trả ngay 202 Accepted kèm {{Location: /imports/imp-2026-001}}; client lần lượt gọi {{GET /imports/imp-2026-001}} (nhận 200 kèm status QUEUED/RUNNING/SUCCEEDED/FAILED) cho tới khi có kết quả',
    'Giữ kết nối mở khoảng 8 phút, nhập xong hết rồi mới trả 201 Created kèm Location của file kết quả',
    'Tăng timeout của gateway lên 600 giây và giữ nguyên luồng xử lý đồng bộ cũ, không cần cơ chế job chạy nền nào',
    'Trả 200 OK ngay với body {{"status": "DONE"}} để client khỏi phải chờ, worker sẽ tự nhập dữ liệu ở nền sau đó'
  ],
  answer: 0,
  explain: `**Đáp án đúng: trả 202 ngay kèm Location của job, client poll (hỏi thăm lặp lại) trạng thái job bằng GET cho tới khi xong.**

### Tóm tắt
**Job bất đồng bộ** (việc làm nền) giống vào quán ăn gọi món chờ 8 phút: nhân viên quầy không giữ bạn đứng đó 8 phút, họ ghi phiếu, đưa bạn số phiếu, xong bếp làm lúc nào thì gọi số. **202 Accepted** chính là số phiếu đó: "tôi đã nhận việc, đang xếp hàng làm, chưa xong đâu".

### Luồng đúng từng bước
1. Server kiểm tra nhanh định dạng file và dung lượng trong khoảng 2 giây, thấy hợp lệ thì ghi một bản ghi job với trạng thái QUEUED (đang chờ trong hàng đợi) và đẩy việc vào hàng đợi.
2. Server trả **202 Accepted** kèm {{Location: /imports/imp-2026-001}} trỏ tới trang trạng thái của riêng job này.
3. Worker chạy nền đọc 2 triệu dòng, nhập vào database trong khoảng 8 phút, cập nhật trạng thái RUNNING rồi SUCCEEDED, hoặc FAILED kèm lý do nếu gặp dòng lỗi không cứu được.
4. Client gọi {{GET /imports/imp-2026-001}} cách vài giây một lần (nên giãn dần: 2 giây, 5 giây, 10 giây) để đọc trạng thái. Đây là GET đọc trạng thái nên gọi lặp lại bao nhiêu lần cũng không tạo thêm job mới.

Một điểm dễ nhầm: khi job chạy thất bại, response của GET vẫn là **200 OK** vì chính việc đọc trạng thái đã thành công, còn kết quả thất bại nằm trong body (status FAILED, kèm link tải file báo lỗi từng dòng). Đừng biến mỗi lần poll thất bại thành 500, nếu không client không phân biệt được "trang trạng thái hỏng" với "việc nhập hỏng".

### Vì sao các phương án còn lại sai
- **Giữ kết nối 8 phút rồi trả 201**: gateway timeout 30 giây sẽ cắt kết nối trước, client thấy 504 dù worker vẫn chạy tiếp thành một việc mồ côi không ai theo dõi. Ngoài ra giữ một kết nối và một luồng xử lý mở suốt 8 phút cho từng đối tác tải file sẽ đốt tài nguyên gateway và server một cách vô ích.
- **Tăng timeout gateway lên 600 giây**: gỡ được triệu chứng ở một chỗ nhưng giữ nguyên bệnh: client, proxy trung gian, load balancer khác vẫn có thể cắt kết nối sớm hơn. Server vẫn phải treo một luồng xử lý cho một việc dài, và client không có cách nào biết tiến trình đang tới đâu.
- **Trả 200 DONE ngay khi chưa làm**: nói dối trạng thái. 200 báo việc đã hoàn tất thành công, client sẽ đi đọc sản phẩm ngay trong khi database chưa có dòng nào. Khi worker thất bại thật, client cũng không còn kênh nào để biết.

### 202 không phải lời cam kết thành công
**202** chỉ hứa "đã nhận vào hàng đợi xử lý", không hứa kết quả cuối cùng. Job vẫn có thể FAILED vì file chứa dòng sai dữ liệu mà khâu kiểm tra nhanh lúc nhận chưa đọc tới. Vì vậy hợp đồng API cần nói rõ các trạng thái, client poll tới khi gặp trạng thái cuối (SUCCEEDED hoặc FAILED), và server cân nhắc thêm webhook (server gọi lại client khi xong) cho đối tác lớn để khỏi poll tốn request.

> Senior tip: với tác vụ dài, hãy ghi trạng thái job xuống database thay vì chỉ để trong bộ nhớ của một pod, để khi pod đó khởi động lại thì job và lịch sử xử lý vẫn còn tra được. Đồng thời đặt hạn cho hàng đợi (job chờ quá lâu thì đánh dấu FAILED kèm lý do) để client không poll một việc đã chết từ đời nào.`
},
{
  id: 'qz-api-098',
  topic: 'api', level: 'mid',
  multi: true,
  q: 'Phát biểu nào đúng về tính idempotent (gọi lặp lại vẫn ra một hiệu ứng như gọi một lần) của DELETE so với các method khác? (Chọn 2)',
  options: [
    'DELETE là idempotent về hiệu ứng dự định: gọi lặp lại vẫn để resource ở trạng thái "không tồn tại", dù lần hai có thể trả 404 thay vì 204',
    'DELETE là safe method giống hệt GET, vì cả hai đều không được thay đổi trạng thái của hệ thống',
    'Muốn DELETE idempotent, server bắt buộc phải trả 204 giống hệt ở mọi lần gọi kể cả lần hai, không được trả 404',
    'Client bị timeout khi DELETE mà chưa rõ server đã xoá hay chưa, retry DELETE là an toàn về trạng thái đích rồi kiểm tra lại bằng GET',
    'Lần hai trả 404 chứng tỏ DELETE không idempotent, vì response khác hẳn lần một thì hiệu ứng cũng khác'
  ],
  answer: [0, 3],
  explain: `**Đáp án đúng: DELETE idempotent theo hiệu ứng đích "không còn tồn tại", kể cả khi mã trạng thái lần hai khác lần một; và retry DELETE sau timeout là an toàn.**

### Tóm tắt
**Idempotent** hãy hiểu như bấm nút gọi thang máy: bấm một lần thang đến, bấm thêm ba lần nữa thang vẫn chỉ đến một lần đó, không có chuyện thang đến bốn lần. Với DELETE, "một hiệu ứng" là resource biến mất khỏi hệ thống. Gọi xoá lần một: nó biến mất. Gọi xoá lần hai, ba: nó vẫn không tồn tại. Đích cuối giống nhau nên idempotent, bất kể server có trả lời khác chữ một chút.

### Vì sao hai phát biểu đúng
- **Hiệu ứng đích giống nhau dù mã khác nhau**: lần một xoá trúng resource đang tồn tại nên server thường trả **204 No Content** (xoá xong, không có gì trả lại). Lần hai resource đã không còn, nhiều API trả **404 Not Found** vì không tìm thấy gì để xoá nữa. Response khác nhau nhưng trạng thái cuối của hệ thống giống hệt nhau: không còn resource đó. Định nghĩa idempotent xét **hiệu ứng lên trạng thái dữ liệu**, không xét việc hai response phải giống hệt từng byte. Kể cả bản ghi nhật ký kiểm toán có thêm dòng mới mỗi lần gọi (thời điểm gọi lần hai muộn hơn) cũng không làm mất tính idempotent về nghiệp vụ.
- **Retry sau timeout là an toàn**: mạng ngắt đúng lúc server vừa xoá xong nhưng response chưa về tới client, client không biết đã xoá hay chưa. Gửi lại DELETE lần hai vẫn dẫn tới cùng một đích "không tồn tại", nên an toàn về mặt trạng thái. Sau đó client GET lại để xác nhận (nhận 404 là an tâm).

Ví dụ đời thực: người dùng xoá mục yêu thích trên điện thoại (thiết bị A), đồng thời một thiết bị khác cũng xoá mục đó. Lần xoá thứ hai nhận 404. Đó là ứng xử bình thường, không phải lỗi hệ thống, và giao diện nên âm thầm coi mục đã mất là đã đạt mục đích xoá.

### Vì sao ba phát biểu còn lại sai
- **DELETE safe giống GET**: sai. **Safe** (an toàn không gây thay đổi) là tính chất chỉ đọc như GET, HEAD. DELETE làm thay đổi trạng thái thật (xoá dữ liệu) nên không safe. Idempotent và safe là hai khái niệm khác nhau: DELETE idempotent nhưng không safe, GET vừa safe vừa idempotent.
- **Bắt buộc trả 204 giống hệt mọi lần**: sai, RFC không yêu cầu response giống hệt. Trả 404 ở lần hai là thực tiễn phổ biến và được chấp nhận, miễn là hiệu ứng đích không đổi.
- **404 lần hai chứng tỏ không idempotent**: sai vì nhầm response với hiệu ứng. Muốn phán xét idempotent phải hỏi "gọi lặp lại có làm thay đổi thêm trạng thái nghiệp vụ không", không phải "mã HTTP và body có giống hệt không".

### Đối chiếu nhanh với PUT, PATCH, POST
- **PUT** (thay toàn bộ bằng nội dung gửi lên): gửi cùng một body nhiều lần, resource vẫn ở đúng trạng thái đó nên idempotent.
- **PATCH**: tuỳ định dạng. Gửi một phần kiểu đặt giá trị cụ thể ("đặt tên thành Nam") lặp lại vẫn ra một kết quả, nhưng thao tác kiểu "tăng số lượng thêm 5" lặp lại sẽ tăng hoài nên không idempotent.
- **POST tạo đơn hàng**: mỗi lần gọi là một đơn mới, gửi hai lần có hai đơn nên mặc định không idempotent.

> Senior tip: khi viết test cho DELETE, hãy test cả kịch bản gọi hai lần liên tiếp và ghi rõ trong hợp đồng API lần hai trả 404 hay 204, để đội frontend không phải đoán mò và không báo lỗi giả mỗi khi người dùng xoá trùng trên hai thiết bị.`
},
{
  id: 'qz-api-099',
  topic: 'api', level: 'senior',
  q: `Hai biên tập viên cùng sửa một bài viết qua API. Cả hai đều đọc bài lúc 10:00:00 GMT và nhận header {{Last-Modified: 10:00:00 GMT}}. Người A sửa lúc 10:00:00.800 và server cập nhật bài, nhưng do định dạng ngày HTTP chỉ hiển thị tới giây nên {{Last-Modified}} vẫn là 10:00:00. Người B gửi PATCH lúc 10:00:00.900 kèm điều kiện {{If-Unmodified-Since: 10:00:00 GMT}} ("chỉ cho sửa nếu bài chưa bị đổi sau mốc này"). Điều gì thực tế xảy ra và vì sao?`,
  options: [
    'Server chắc chắn trả 412 Precondition Failed vì bài viết đã thay đổi sau lần đọc của người B, bất kể hai người sửa gần nhau thế nào',
    'Không chắc chắn: Last-Modified và If-Unmodified-Since chỉ chính xác tới giây, nên lần sửa của A trông như chưa đổi so với mốc của B và server cho B ghi đè lên thay đổi của A',
    'Nguyên nhân gốc chắc chắn là lệch múi giờ GMT với giờ Việt Nam 7 tiếng khiến hai mốc thời gian bị so sánh sai lệch hoàn toàn',
    'Người B quên gửi header điều kiện nên server mặc định bỏ qua kiểm tra và cho ghi trực tiếp'
  ],
  answer: 1,
  explain: `**Đáp án đúng: điều kiện theo thời gian tới giây có thể bị "qua mặt" khi hai lần sửa nằm trong cùng một giây, dẫn tới ghi đè mất dữ liệu của người khác.**

### Tóm tắt
**Last-Modified** (được sửa lần cuối lúc...) trong HTTP là một mốc thời gian kiểu đồng hồ treo tường chỉ nhảy theo giây: 10:00:00 rồi 10:00:01. Hai sự kiện sửa bài ở mốc .200 và .800 trong cùng giây 10:00:00 đều hiện thành một con số 10:00:00 giống hệt nhau.

### Dòng thời gian từng bước
1. 10:00:00.200: A và B cùng đọc bài, đều nhận mốc sửa cuối là 10:00:00 (vì lần sửa trước đó nằm trong giây này).
2. 10:00:00.800: A gửi PATCH kèm {{If-Unmodified-Since: 10:00:00}}, mốc khớp nên được sửa. Bài được cập nhật, nhưng mốc hiển thị vẫn là 10:00:00 vì còn trong cùng giây.
3. 10:00:00.900: B gửi PATCH kèm cùng điều kiện {{If-Unmodified-Since: 10:00:00}}. Server so sánh mốc điều kiện với mốc hiện tại: 10:00:00 bằng 10:00:00 nên tưởng bài chưa đổi, cho B ghi tiếp. Kết quả: thay đổi của A bị B ghi đè mất mát (lost update), dù cả hai đều "làm đúng thủ tục".

Đây là lỗi kinh điển của điều kiện theo thời gian: công cụ đo chỉ có độ phân giải một giây, mà thao tác của con người và máy tính hoàn toàn có thể chen nhau trong một giây.

### Vì sao các phương án còn lại sai
- **Chắc chắn trả 412**: chỉ đúng khi lần sửa chen ngang cách lần đọc ít nhất một giây trọn vẹn (ví dụ A sửa lúc 10:00:01 trở đi, mốc hiện tại nhảy lên 10:00:01, điều kiện của B sai và server trả **412 Precondition Failed**). Trong cùng một giây như tình huống này, server không phân biệt được nên không thể chắc chắn chặn.
- **Chắc chắn do lệch múi giờ GMT**: các mốc trong đề đều đã ghi rõ GMT, tức là giờ chuẩn quốc tế dựa trên giờ Greenwich, và server trừ một mốc đúng chuẩn thì so sánh mốc tuyệt đối vẫn đúng bất kể người đọc ở Việt Nam hay Anh. Lệch múi giờ chỉ thành lỗi nếu lập trình viên tự parse chuỗi ngày như giờ địa phương, nhưng đó không phải cơ chế gây lỗi ở đây: cùng một giây bị cắt ngắn mới là thủ phạm.
- **B quên gửi header**: ngược với đề bài, B gửi đầy đủ {{If-Unmodified-Since}}. Bài học ở đây là gửi đúng thủ tục theo thời gian vẫn chưa đủ an toàn.

### Cách sửa đúng
Với thao tác ghi cần chống ghi đè, dùng **ETag mạnh** đi kèm {{If-Match}} thay vì mốc thời gian. ETag ở đây nên sinh từ một cột phiên bản (version) tăng dần mỗi lần sửa trong database: A sửa xong version nhảy từ 7 lên 8 ngay lập tức dù hai lần sửa cách nhau mili giây. B gửi {{If-Match: "8"}} trong khi mình chỉ biết "7" thì sai điều kiện và nhận 412 rõ ràng, không phụ thuộc độ phân giải đồng hồ. Mốc thời gian chỉ nên dùng để tiết kiệm băng thông khi đọc (If-Modified-Since), không nên làm chốt chặn cho việc ghi.

> Senior tip: nếu hệ thống cũ đang dùng If-Unmodified-Since cho ghi, hãy chuyển dần sang ETag mạnh lấy từ cột version của JPA ({{@Version}}). Đừng cố vá bằng cách hạ độ phân giải phụ: vấn đề không phải "đồng hồ quay nhanh lên" mà là thời gian về bản chất có thể trùng và có thể bị lệch giữa các máy chủ.`
},
{
  id: 'qz-api-100',
  topic: 'api', level: 'lead',
  multi: true,
  q: 'API danh sách thông báo dùng cursor pagination (phân trang bằng dấu mốc giá trị, không dùng số trang). Phát biểu nào đúng về cursor trong thực tế vận hành? (Chọn 2)',
  options: [
    'Cursor thực chất mã hoá số trang và offset (ví dụ trang 7, bỏ qua 120 dòng), nên đổi limit giữa các trang sẽ làm lệch toàn bộ các trang sau',
    'Đổi limit giữa các trang (20 rồi 50) không làm sai cursor, vì cursor neo theo giá trị khoá sắp xếp của phần tử cuối trang trước chứ không phụ thuộc kích thước trang',
    'Server nên lấy userId nằm trong cursor do client tự gửi lên làm điều kiện lọc dữ liệu, vì cursor do client giữ thì đáng tin cậy như token đăng nhập',
    'Client dùng lại cùng một cursor hai lần liên tiếp thì lần hai tự động nhảy sang trang kế tiếp, không bao giờ quay lại đúng trang cũ',
    'Timestamp trong cursor phải giữ độ chính xác nguyên gốc của cột trong database; cắt xuống tới giây khi mã hoá có thể làm sót hoặc trùng các dòng ở đúng ranh giới'
  ],
  answer: [1, 4],
  explain: `**Đáp án đúng: đổi limit giữa chừng không phá cursor vì cursor neo theo giá trị; và độ chính xác của timestamp trong cursor phải khớp cột gốc nếu không sẽ sót/trùng ở ranh giới.**

### Tóm tắt
**Cursor** (dấu mốc) hãy hình dung như kẹp sách đánh dấu theo **nội dung trang trước**, không đánh dấu "trang số x". Server chỉ cần ghi nhớ phần tử cuối cùng đã trao (thời điểm tạo và mã định danh của nó), trang sau là "mọi phần tử đứng sau dấu mốc đó theo thứ tự sắp xếp". Vì neo theo giá trị phần tử chứ không theo số lượng đã lấy, nhiều tính chất tự nhiên đi kèm.

### Vì sao hai phát biểu đúng
- **Đổi limit không phá cursor**: limit chỉ là "mỗi lần lấy bao nhiêu phần tử sau dấu mốc". Trang một lấy 20 phần tử, dấu mốc dừng ở phần tử thứ 20. Trang hai đổi limit thành 50 nghĩa là lấy 50 phần tử đứng sau dấu mốc đó. Tập phần tử không đổi, chỉ độ dài mỗi mẻ lưới khác nhau, giống đổi cỡ rổ khi đãi gạo vẫn đãi tiếp từ đúng chỗ cũ.
- **Độ chính xác timestamp phải nguyên gốc**: cột thời gian trong PostgreSQL lưu tới vi giây (phần lẻ triệu của giây). Giả sử hai thông báo có lúc tạo 10:00:00.123456 và 10:00:00.654321. Nếu cursor chỉ giữ tới giây "10:00:00" rồi server truy vấn theo điều kiện thời điểm nhỏ hơn mốc đó, toàn bộ các dòng còn lại trong giây 10:00:00 sẽ bị bỏ sót hẳn. Ngược lại, nếu cắt ngắn rồi so sánh kèm mã định danh không nhất quán, các dòng ở ranh giới có thể xuất hiện ở cả hai trang (trùng). Nguyên tắc: cursor phải chứa đúng giá trị cần thiết để tái tạo ranh giới giữa hai trang một cách duy nhất, gồm cả cột sắp xếp đầy đủ độ chính xác và mã định danh làm nút phân định khi hai dòng trùng thời điểm.

Ví dụ số liệu: một đợt ghi log dồn dập tạo 5.000 thông báo trong cùng một giây. Cắt timestamp xuống giây khiến dấu mốc của hàng nghìn dòng đầu tiên đều giống nhau, ranh giới trang sau bị mờ và hệ thống hoặc mất hàng loạt hoặc lặp hàng loạt.

### Vì sao ba phát biểu còn lại sai
- **Cursor mã hoá số trang/offset nên đổi limit là lệch**: đó là bản chất của phân trang theo vị trí (offset), không phải cursor. Cursor nhị phân theo giá trị nên không có khái niệm trang 7.
- **Tin userId trong cursor như token**: cực kỳ nguy hiểm. Cursor là chuỗi client tự cầm và có thể sửa (đã mã hoá base64 thì bất kỳ ai giải mã được nội dung bên trong nếu không ký). Nếu server lấy danh tính hay điều kiện lọc quyền từ cursor, client sửa userId thành của người khác là đọc trộm được dữ liệu người khác. Danh tính luôn phải suy ra từ token đăng nhập đã được xác thực; cursor phải được coi là dữ liệu không tin được, lý tưởng nhất là có chữ ký (HMAC) để phát hiện bị sửa.
- **Dùng lại cursor là nhảy trang**: GET theo cùng một cursor về bản chất là đọc lại cùng một cửa sổ dữ liệu đứng sau dấu mốc đó (trừ khi dữ liệu bị xoá/sửa ở giữa). Dùng lại hai lần cho cùng một kết quả, không tự động tiến trang. Tiến trang là việc client lấy dấu mốc mới từ response rồi mới gửi tiếp.

> Senior tip: thiết kế cursor như một vật bất biến có phiên bản: bên trong gồm giá trị khoá sắp xếp đầy đủ độ chính xác, mã định danh phần tử cuối, và có thể cả phiên bản định dạng để sau này đổi cấu trúc mà không phá các dấu mốc cũ đang lưu trong ứng dụng di động của người dùng.`
},
{
  id: 'qz-api-101',
  topic: 'api', level: 'senior',
  q: `Team thống nhất quy ước: cú pháp sai trả 400, còn ngữ nghĩa sai (các trường đọc riêng lẻ đều hợp lệ nhưng kết hợp lại vô lý hoặc vi phạm quy tắc nghiệp vụ) trả 422. Client gửi {{POST /trips}} với departDate là 2026-12-20, returnDate là 2026-12-18 (về trước khi đi) và passengers là 12 trong khi xe tối đa 8 người. Các chú thích từng trường (@NotNull, @Min) đều đạt. Handler hiện tại nối hai thông điệp lỗi thành một chuỗi trong detail của ProblemDetail nên frontend gắn lỗi sai ô và mất một lỗi. Cách trả lỗi nào đúng nhất trong tình huống này?`,
  options: [
    '400 Bad Request với detail nối chuỗi "returnDate trước departDate; passengers vượt quá 8", vì mọi lỗi kiểm tra đầu vào đều gom về 400 cho gọn',
    '200 OK kèm body chứa danh sách lỗi để frontend tự hiển thị, không tạo chuyến nào cả nhưng vẫn coi như request thành công',
    'Ném IllegalStateException từ service để Spring trả 500 kèm stack trace, frontend đọc stack trace để biết lỗi nào',
    '422 với ProblemDetail có type trỏ tới lỗi kiểm chứng và extension errors gồm hai mục gắn đúng trường returnDate và passengers, kèm mã trạng thái trong body khớp mã trên đường truyền'
  ],
  answer: 3,
  explain: `**Đáp án đúng: 422 ProblemDetail với extension errors liệt kê từng trường sai, để frontend gắn lỗi đúng ô và không mất lỗi nào.**

### Tóm tắt
**ProblemDetail** (RFC 9457) là khuôn lỗi chuẩn gồm các trường type (loại lỗi), title (nhãn ngắn cho người đọc), status (mã HTTP), detail (mô tả lần hỏng cụ thể này), instance (định danh lần xảy ra). Ngoài năm trường chuẩn, API được thêm **extension member** (trường mở rộng), ví dụ trường {{errors}} là danh sách máy đọc được: trường nào sai, mã lỗi gì, thông điệp gì.

### Vì sao tình huống này là lỗi chéo trường
Từng trường đứng riêng đều đạt: departDate có giá trị, returnDate có giá trị, passengers không âm. Cái sai nằm ở **quan hệ giữa các trường** (ngày về trước ngày đi) và ở **quy tắc nghiệp vụ cần dữ liệu ngoài request** (sức chứa 8 so với yêu cầu 12). Kiểm tra từng trường bằng chú thích đơn lẻ không bắt được lớp này, đây là phần việc của tầng nghiệp vụ (service), và service có trách nhiệm **thu thập mọi lỗi rồi trả một lần**, không phải gặp lỗi đầu tiên là dừng.

### Mẫu response đúng
~~~json
{
  "type": "https://api.example.vn/problems/validation-failed",
  "title": "Dữ liệu không hợp lệ",
  "status": 422,
  "detail": "2 trường chưa hợp lệ",
  "instance": "/trips",
  "errors": [
    {"field": "returnDate", "code": "RETURN_BEFORE_DEPART", "message": "Ngày về phải sau ngày đi"},
    {"field": "passengers", "code": "EXCEEDS_CAPACITY", "message": "Xe tối đa 8 người"}
  ]
}
~~~

Frontend chỉ cần duyệt mảng errors, lấy field để tô đỏ đúng ô nhập liệu, lấy code để chọn câu chữ dịch sẵn. Mã status trong body (422) phải trùng với mã trên đường truyền HTTP, nếu không log của gateway đếm theo mã đường truyền còn client đếm theo body sẽ lệch nhau và giám sát báo động sai.

Về kỹ thuật Spring (Boot 3, Spring 6): trong {{@ControllerAdvice}} có thể tạo {{ProblemDetail.forStatus(422)}}, đặt type bằng URI riêng của team, rồi gắn extension qua {{setProperty("errors", danhSachLoi)}}. Trả trực tiếp đối tượng ProblemDetail đó thì Spring sẽ lấy mã HTTP từ trường status của chính nó, một nguồn sự thật duy nhất.

### Vì sao các phương án còn lại sai
- **400 nối chuỗi detail**: phá cả quy ước của team (đây là lỗi ngữ nghĩa nên 422) lẫn cấu trúc máy đọc được. Chuỗi văn xuôi không cho frontend biết lỗi dính vào ô nào, và khi thêm lỗi thứ ba thì câu chữ nối dài vô hạn không phân tách được.
- **200 OK kèm danh sách lỗi**: khẳng định request thành công trong khi chuyến xe không hề được tạo. Mọi hệ thống giám sát, retry tự động và client đều hiểu 200 là đã xong, nên lỗi thật sẽ bị nuốt mất.
- **500 kèm stack trace**: 500 là lỗi của server (code hỏng, database sập), còn ở đây server đang khoẻ và đang từ chối một request vô lý của client. Đưa stack trace ra ngoài còn lộ cấu trúc nội bộ cho bên ngoài, và mỗi request sai nghiệp vụ lại kích một báo động 500 giả.

> Senior tip: khi thiết kế error cho validation nghiệp vụ, hãy ổn định ba thứ: mã type theo miền (ví dụ /problems/booking/...), code từng lỗi trong mảng errors, và thứ tự lỗi nhất quán (theo thứ tự field trong form). Frontend dựa vào đó để gắn lỗi và dịch ngôn ngữ, nên đổi code lỗi là một thay đổi phá vỡ hợp đồng không kém đổi tên trường dữ liệu.`
},
{
  id: 'qz-api-102',
  topic: 'api', level: 'mid',
  q: `Endpoint công khai {{GET /api/v1/products}} (danh sách sản phẩm giống nhau với mọi người) trả {{Cache-Control: public, max-age=300}}: bản sao ở CDN (mạng lưới máy chủ trung chuyển bản sao gần người mua) tươi trong 5 phút. Trong giờ khuyến mãi, máy chủ gốc (origin) sập khoảng 2 phút. Nghiệp vụ chấp nhận cho khách thấy giá cũ thêm tối đa 60 giây **chỉ khi máy chủ gốc đang lỗi**, ngoài ra không được nới lỏng. Header nào đạt đúng yêu cầu?`,
  options: [
    'Cache-Control: public, max-age=300, must-revalidate',
    'Cache-Control: public, max-age=360',
    'Cache-Control: public, max-age=300, stale-if-error=60',
    'Cache-Control: public, max-age=300, stale-while-revalidate=60'
  ],
  answer: 2,
  explain: `**Đáp án đúng: stale-if-error=60 — cho phép dùng bản cũ tối đa 60 giây chỉ khi đi hỏi máy chủ gốc bị lỗi.**

### Tóm tắt
Hãy hình dung siêu thị dán bảng giá (bản sao ở CDN, như các cửa hàng vệ tinh) còn kho tổng là máy chủ gốc giữ giá thật. Bảng giá ghi "đúng trong 5 phút" (max-age=300). Nếu hết 5 phút mà kho tổng đang đóng cửa sửa máy (lỗi), thì quản lý chấp nhận cửa hàng vệ tinh vẫn treo bảng cũ thêm 60 giây, không phải treo vô hạn.

### Vì sao tổ hợp đúng đạt yêu cầu
- {{public}}: cho phép cả CDN dùng chung và trình duyệt lưu bản sao.
- {{max-age=300}}: trong 5 phút đầu, bản sao còn "tươi" (fresh), CDN trả thẳng không cần hỏi kho tổng.
- {{stale-if-error=60}}: **stale** là bản sao đã quá hạn tươi. Chỉ thị này nói: khi bản sao đã stale mà việc hỏi lại máy chủ gốc gặp lỗi (không liên lạc được, hoặc gốc trả lỗi 5xx), CDN được phép trả bản cũ trong cửa sổ thêm 60 giây thay vì trả trang lỗi cho khách. Hết 60 giây đó mà gốc vẫn lỗi thì CDN phải trả lỗi thật, không được treo bảng cũ mãi.

Ví dụ: gốc sập 2 phút trong giờ khuyến mãi. Khách vẫn xem được danh mục với giá chậm tối đa vài chục giây đầu và mua được hàng, thay vì màn hình trắng. Sau khi gốc sống lại, lần hỏi thăm kế tiếp sẽ làm tươi bản sao ngay.

### Vì sao các phương án còn lại sai
- **must-revalidate**: ngược yêu cầu. Chỉ thị này cấm dùng bản stale khi chưa hỏi lại gốc thành công; gốc sập thì CDN không được trả bản cũ mà phải báo lỗi (thường 504). Hợp với dữ liệu không được phép sai lệch như số dư tài khoản, không hợp với danh mục khuyến mãi.
- **max-age=360**: chỉ là nới thời gian tươi từ 5 lên 6 phút trong mọi tình huống. Kể cả khi kho tổng đang khoẻ, khách vẫn thấy giá cũ tới phút thứ 6 mới đi hỏi lại. Nó không gắn việc dùng bản cũ với điều kiện "gốc đang lỗi" như yêu cầu.
- **stale-while-revalidate=60**: cho phép CDN trả bản stale **ngay lập tức** khi vừa quá hạn, đồng thời đi hỏi lại gốc ở nền, kể cả khi gốc đang khoẻ. Khách sẽ quen thấy dữ liệu trễ một nhịp trong 60 giây đầu sau mỗi lần hết hạn, phá yêu cầu "chỉ dùng bản cũ khi gốc lỗi".

> Senior tip: khi dùng stale-if-error, hãy bật thống kê "số lần trả stale do lỗi gốc" riêng ở CDN. Nếu con số này tăng vọt trong giờ bình thường, đó là dấu hiệu gốc đang chập chờn chứ không phải tính năng đang phát huy tác dụng.`
},
{
  id: 'qz-api-103',
  topic: 'api', level: 'senior',
  q: `Endpoint công khai {{GET /api/v1/products}} trả response giống hệt cho mọi người và server đặt {{Cache-Control: max-age=60}}. Ứng dụng di động luôn gửi kèm {{Authorization: Bearer ...}} (kể cả khách chưa đăng nhập vẫn gửi token thiết bị). Vận hành thấy tỷ lệ trúng cache (cache hit) ở CDN gần như 0%, mọi request đều về máy chủ gốc dù catalog không cá nhân hoá. Nguyên nhân chuẩn HTTP nào giải thích hiện tượng này?`,
  options: [
    'Cache dùng chung (shared cache như CDN) không được lưu response của request có Authorization, trừ khi response ghi tường minh public, s-maxage hoặc must-revalidate; chỉ mình max-age là chưa đủ điều kiện',
    'Trình duyệt di động không gửi kèm Authorization nên CDN không phân biệt được request nào có token, cần ép ứng dụng gửi lại đúng định dạng',
    'max-age chỉ có hiệu lực khi đặt ở header của request do client gửi lên, đặt ở response từ server thì CDN bỏ qua',
    'Cần thêm {{Vary: Authorization}} để CDN tách bản cache riêng theo từng token, khi đó mọi token đều trúng cache của chính mình'
  ],
  answer: 0,
  explain: `**Đáp án đúng: luật lưu trữ của shared cache với request có Authorization khiến max-age một mình không đủ để CDN nhận lưu response.**

### Tóm tắt
**Shared cache** (bộ nhớ đệm dùng chung) như CDN phục vụ một bản sao cho hàng nghìn người lạ, khác với bộ nhớ đệm riêng trong trình duyệt của từng người. Vì dùng chung, chuẩn HTTP (RFC 9111) đặt một chốt an toàn: nếu request có mang {{Authorization}} (thẻ chứng minh danh tính), cache dùng chung **mặc định không được lưu** response, vì rất có thể response đó chứa dữ liệu riêng của người gửi (số dư, đơn hàng của tôi) và lưu lại sẽ rò sang người sau.

### Chuỗi sự việc từng bước
1. App di động gửi {{GET /products}} kèm {{Authorization}} trong mọi request.
2. Server trả catalog kèm {{Cache-Control: max-age=60}}.
3. CDN đọc luật lưu trữ: request có Authorization, response chỉ có max-age, không có chữ nào cho phép lưu đối với cache dùng chung, nên CDN từ chối lưu và chuyển thẳng về gốc.
4. Hệ quả: hit rate gần 0%, gốc chịu toàn bộ tải, đúng như vận hành đang thấy. Đây không phải lỗi CDN.

Ba chữ được phép mở khoá việc lưu đối với request có Authorization là: {{public}} (response được phép cho mọi người thấy), {{s-maxage=...}} (thời gian tươi riêng cho cache dùng chung), hoặc {{must-revalidate}}. Có một trong ba thì CDN mới nhận lưu.

### Vì sao các phương án còn lại sai
- **Trình duyệt không gửi Authorization**: ngược sự thật trong đề bài, app có gửi kèm token trong mọi request. Vấn đề không nằm ở phía gửi mà ở luật phía nhận lưu.
- **max-age phải đặt ở request**: sai vai trò. {{max-age}} trong response nói với cache "bản sao này tươi trong bấy lâu". Đặt ở request là chỉ thị khác mà client thỉnh thoảng dùng để ép hỏi lại, không liên quan tới việc CDN có được phép lưu hay không.
- **Vary theo Authorization**: **Vary** khai báo "response thay đổi theo header này, hãy tách khoá cache theo nó". Tách theo từng token nghĩa là mỗi người một ngăn tủ riêng, không ai dùng chung được của ai, hit rate vẫn gần 0% (thậm chí tốn dung lượng hơn). Hơn nữa Vary không gỡ được luật cấm lưu phía trên.

### Cách sửa có trách nhiệm
Catalog thật sự giống nhau cho mọi người và không chứa dữ liệu cá nhân thì đặt {{Cache-Control: public, max-age=300}} (hoặc s-maxage riêng cho CDN nếu muốn trình duyệt tươi ngắn hơn). Nhưng phải xác minh trước: nếu response có giá riêng theo người, thông báo theo tài khoản, thì tuyệt đối không được gắn public, mà phải để {{private}} hoặc không cho cache dùng chung lưu. Muốn chắc ăn, tách endpoint công khai thật sự (không cần token) khỏi endpoint cá nhân cần đăng nhập, thay vì một endpoint gánh cả hai loại khách.

> Senior tip: khi gặp tỷ lệ cache hit thấp bất thường, hãy đọc lại cả request lẫn response bằng một lần gọi thử (curl) thay vì chỉ nhìn cấu hình CDN. Sự kết hợp "request có Authorization + response thiếu public/s-maxage" là hai dòng header nằm ở hai phía nhưng cùng gây ra một triệu chứng, rất dễ bỏ sót nếu mỗi đội chỉ nhìn phần của mình.`
},
{
  id: 'qz-api-104',
  topic: 'api', level: 'lead',
  q: `Service A (checkout) gọi service B (pricing) qua gRPC với khoảng 1.000 request/giây. Khi B quá tải, B trả nhanh mã UNAVAILABLE. Client của A đang cấu hình retry tự động 3 lần ngay lập tức không giãn cách. Sau vài phút, B sập hẳn. Lỗi nào trong thiết kế retry đã góp phần làm trầm trọng sự cố, và cách sửa nào đúng?`,
  options: [
    'Tăng số lần retry tự động lên 5 và bỏ giãn cách để nhanh chóng lấy được kết quả cho mọi request đang chờ',
    'Giảm retry có giãn cách tăng dần kèm ngẫu nhiên (backoff + jitter), chỉ retry với lỗi tạm thời trên các RPC đọc được (idempotent), và không retry khi thời gian còn lại của deadline không đủ cho một vòng thử mới',
    'Bỏ deadline ở phía client để mỗi lần thử có toàn quyền chờ B bao lâu cũng được, khi đó B sẽ có thêm thời gian tự hồi phục',
    'Chuyển toàn bộ sang REST/JSON vì giao thức REST tự nó miễn nhiễm với hiện tượng khuếch đại tải do retry gây ra'
  ],
  answer: 1,
  explain: `**Đáp án đúng: retry tự động quá đà khuếch đại tải lên một hệ thống đang ốm — phải giới hạn retry, giãn cách ngẫu nhiên, chỉ retry lỗi tạm thời cho thao tác an toàn lặp lại, và tôn trọng deadline còn lại.**

### Tóm tắt
**Retry storm** (bão thử lại) giống cảnh cả toà nhà cùng lúc ấn nút thang máy hỏng: mỗi người ấn thêm tạo thêm tiếng bíp và việc cho hệ thống vốn đã quá tải, càng ấn càng tắc. Ở đây mỗi request gốc từ A bị thử tới 4 lần (gọi đầu cộng retry 3 lần), nên 1.000 request/giây của A biến thành tới 4.000 lần đập vào B đúng lúc B đang đuối.

### Ba lớp phòng thủ cần có
1. **Giới hạn số lần và giãn cách**: retry tối đa 1 đến 2 lần, mỗi lần chờ lâu dần theo hàm mũ (ví dụ 100ms, 200ms, 400ms) cộng thêm một đoạn ngẫu nhiên nhỏ (jitter) để hàng nghìn client không cùng thử lại đúng một giây. Khi B quá tải, phần lớn retry sẽ chạm vào lúc B đã rảnh hơn một chút thay vì dồn cục.
2. **Chỉ retry đúng trường hợp**: chỉ retry các mã lỗi tạm thời (gRPC UNAVAILABLE, RESOURCE_EXHAUSTED) và chỉ trên các RPC có tính idempotent (gọi lặp lại cho cùng một hiệu ứng, kiểu đọc giá). RPC trừ tiền không idempotent mà retry mù có thể thu tiền hai lần khi B đã xử lý xong nhưng response bị mất trên đường về.
3. **Tôn trọng deadline còn lại**: **deadline** là hạn chót tuyệt đối của cả cuộc gọi (ví dụ phải xong trong 2 giây kể từ đầu). Trước mỗi lần retry, client phải kiểm tra thời gian còn lại có đủ cho một vòng thử mới cộng thời gian chờ hay không; không đủ thì dừng ngay và trả lỗi cho người gọi, nhường tài nguyên cho request còn lành.

Trong cấu hình retry của gRPC (service config), {{maxAttempts}} tính **tổng số lần thử kể cả lần đầu**, nên đặt 3 nghĩa là gọi đầu cộng tối đa 2 lần retry. Cần khai báo tường minh các mã được retry (retryableStatusCodes) và khoảng chờ (initialBackoff, maxBackoff), không để mặc định của thư viện tự quyết.

### Vì sao các phương án còn lại sai
- **Tăng retry lên 5, bỏ giãn cách**: nhân tải lên gấp 6 lần, chính là cơ chế gây bão. Hệ thống đang ốm sẽ bị dìm chết hẳn bởi chính các lần thử lại của khách hàng.
- **Bỏ deadline**: deadline là cái phanh giữ cho một cuộc gọi chậm không treo vô hạn và nuốt hết luồng xử lý của A. Bỏ deadline khi B chậm chỉ làm A tắc theo, và khi B chết thì hàng nghìn luồng của A treo chờ không lối thoát.
- **REST/JSON miễn nhiễm**: sai hoàn toàn. Khuếch đại tải do retry là hệ quả của chính sách thử lại phía client, áp dụng cho mọi giao thức. Đổi từ gRPC sang REST mà giữ nguyên retry 3 lần không giãn cách thì bão vẫn y nguyên, chỉ khác định dạng gói tin.

> Senior tip: ngoài giới hạn từng client, hãy đặt ngân sách retry (retry budget): tổng số lần retry trong một cửa sổ thời gian không vượt quá một tỷ lệ nhỏ so với tổng số request thành công. Khi hệ thống đã vào vùng tỷ lệ lỗi cao, client tự động thắt chặt retry để phần lớn request mới hoặc đi thẳng một lần duy nhất hoặc bị từ chối nhanh, giữ lại tài nguyên ít ỏi cho giai đoạn hồi phục.`
},
{
  id: 'qz-api-105',
  topic: 'api', level: 'senior',
  q: `Một request {{POST /orders}} đồng thời mắc bốn vấn đề: Content-Type là text/plain trong khi API chỉ nhận JSON, body JSON bị thiếu dấu đóng ngoặc nên vỡ cú pháp, trường quantity bằng -3, và email của tài khoản trùng với người đã đăng ký. HTTP chỉ cho phép một mã trạng thái trên đường truyền. Theo thứ tự kiểm tra từ ngoài vào trong hợp lý nhất, server nên phát hiện và trả mã nào trước?`,
  options: [
    '409 Conflict trước, vì xung đột với dữ liệu hiện tại là vấn đề quan trọng nhất cần báo cho client sửa ngay',
    '422 Unprocessable Content trước, vì mọi trường trong body đều phải hợp lệ trước khi xét tới loại nội dung hay cú pháp của request',
    'Một ProblemDetail gộp cả bốn mã trạng thái trong body để client tự chọn mã nào sẽ xử lý',
    '415 Unsupported Media Type trước (sai loại nội dung), rồi 400 (cú pháp JSON vỡ), rồi 422 (quantity âm không hợp lý), và chỉ khi dữ liệu đã hợp lệ mới tới 409 (email trùng với trạng thái hiện tại)'
  ],
  answer: 3,
  explain: `**Đáp án đúng: kiểm tra từ ngoài vào trong — 415 loại nội dung, 400 cú pháp, 422 ngữ nghĩa, cuối cùng mới 409 xung đột trạng thái.**

### Tóm tắt
Hãy hình dung hàng kiểm tra ở cửa khẩu có bốn trạm nối tiếp. Trạm một xem hàng thuộc loại gì (đúng giấy tờ loại hàng không: đây là JSON hay thứ khác). Trạm hai mở gói ra xem bì có vỡ nát không (đọc được thành dữ liệu không). Trạm ba đọc nội dung bên trong và nhận xét hợp lý hay không (số lượng âm là vô lý). Trạm bốn mới đối chiếu sổ sách hiện tại (email này đã có người dùng chưa). Không qua được trạm trước thì trạm sau không có gì để làm.

### Từng lớp và vì sao không thể đảo thứ tự
- **415 Unsupported Media Type**: Content-Type là text/plain trong khi API chỉ nhận application/json. Server chưa biết phải dùng bộ giải mã nào để đọc body, nên mọi đánh giá sâu hơn đều bất khả thi. Trong Spring, khai báo {{consumes = "application/json"}} trên mapping sẽ tự sinh 415 cho trường hợp này trước khi vào code của bạn.
- **400 Bad Request**: body đã đúng loại JSON nhưng thiếu dấu đóng ngoặc, bộ giải mã JSON ném lỗi đọc (HttpMessageNotReadableException trong Spring). Lúc này chưa tạo ra được đối tượng trường nào để kiểm tra, nên câu chuyện dừng ở cú pháp.
- **422 Unprocessable Content**: JSON đọc ngon lành, quantity bằng -3 cũng là một số tử tế về mặt cú pháp, nhưng đặt hàng âm là vô lý về ngữ nghĩa. Đây là lớp kiểm chứng trường và quy tắc nghiệp vụ (theo quy ước của đề bài và của nhiều API, loại mã này dành cho ngữ nghĩa sai).
- **409 Conflict**: chỉ khi dữ liệu vào đã hợp lệ về hình thức và ý nghĩa, server mới đối chiếu với trạng thái hiện tại trong database và phát hiện email đã bị chiếm. Xung đột trạng thái đứng cuối vì nó cần một request đã sạch hoàn toàn mới có ý nghĩa để so khớp.

Thứ tự 422 trước 409 là quy ước thiết kế hợp lý (làm sạch đầu vào trước khi chạm database) và cần ghi rõ trong tài liệu API, chứ không phải luật của RFC cho mọi trường hợp độc lập. Nhưng hai lớp đầu là bất khả đảo: không thể đánh giá ngữ nghĩa của một body chưa đọc được, và không thể đọc một body sai loại nội dung.

### Vì sao các phương án còn lại sai
- **409 trước**: để báo email trùng, server phải đọc và hiểu được email từ một body hiện đang sai loại nội dung lẫn vỡ cú pháp. Không có dữ liệu sạch thì không có gì để đối chiếu với database.
- **422 trước**: cũng vấp cùng lý do. Muốn nói quantity âm thì trước hết phải giải mã được quantity, mà body hiện tại chưa qua nổi khâu loại nội dung và cú pháp.
- **Gộp bốn mã trong một ProblemDetail**: HTTP chỉ có một mã trạng thái trên đường truyền, và client, gateway, hệ thống giám sát đều phân nhánh xử lý theo mã đó. Nhét bốn mã vào body là tự tạo một giao thức riêng mà không công cụ chuẩn nào đọc được, đồng thời phá vỡ quy tắc "request chưa qua trạm một thì chưa được bàn tới sổ sách ở trạm bốn".

> Senior tip: khi viết test hợp đồng cho API, hãy viết riêng một test cho mỗi lớp kiểm tra (sai Content-Type, JSON vỡ, trường âm, email trùng) để khoá chặt thứ tự này. Nếu sau này refactor đổi thứ tự vô tình, test sẽ báo ngay thay vì để frontend nhận phải mã lỗi khác với những gì tài liệu đã hứa.`
},
{
  id: 'qz-spring-993',
  topic: 'spring',
  level: 'senior',
  q: `Method {{placeOrder()}} có {{@Transactional}}: nó lưu một {{Order}} mới qua repository rồi gọi {{auditService.log(orderId)}}. {{AuditService.log()}} có {{@Transactional(propagation = Propagation.REQUIRES_NEW)}} và bên trong truy vấn lại đơn hàng bằng {{orderRepo.findById(orderId)}} để ghi vào nhật ký kiểm toán trường {{orderExists}}. Log ghi nhận {{orderExists = false}} ổn định mọi lần, dù đơn hàng được tạo thành công sau đó. Vì sao?`,
  options: [
    '{{REQUIRES_NEW}} mở một transaction vật lý mới trên một connection riêng, chỉ nhìn thấy dữ liệu đã commit trước khi nó bắt đầu; đơn hàng của transaction ngoài chưa commit nên {{findById}} không thấy',
    'Khi {{REQUIRES_NEW}} bắt đầu, Spring commit luôn transaction ngoài trước rồi mới chạy method trong, nên đơn hàng đáng lẽ phải thấy — kết quả {{false}} do lỗi cache của audit',
    'Transaction trong dùng chung connection của transaction ngoài vì cùng một thread Java, nên nó thấy ngay mọi thay đổi chưa commit của thread đó',
    '{{findById}} trong transaction mới trả về entity đã có sẵn trong persistence context của transaction ngoài, nên giá trị trả về là bản chụp cũ trước khi đơn được lưu'
  ],
  answer: 0,
  explain: `**Đáp án đúng: REQUIRES_NEW chạy trên transaction và connection riêng, nên không thấy thay đổi chưa commit của transaction ngoài.**

### Tóm tắt
**Transaction** (giao dịch) là một đơn vị công việc gồm nhiều lệnh được xác nhận cùng lúc (commit) hoặc hủy hết (rollback). **Connection** là một kết nối vật lý tới database mà transaction giữ trong suốt quá trình. {{REQUIRES_NEW}} nghĩa là: tạm ngưng (suspend) transaction hiện có, mở một transaction vật lý hoàn toàn mới với connection riêng, chạy xong thì commit/rollback độc lập, rồi mới gắn lại transaction cũ. Hai transaction giống hai người cùng viết lên một cuốn sổ kế toán còn khóa: mỗi người chỉ đọc được những gì người khác đã khóa sổ (commit) xong.

### Từng bước chuyện gì xảy ra
1. {{placeOrder()}} mở transaction ngoài, gọi {{repo.save(order)}}. Lệnh INSERT có thể đã được gửi xuống database (flush) nhưng dòng đơn hàng vẫn là **chưa commit** trong cuốn sổ của transaction ngoài.
2. Audit được gọi với {{REQUIRES_NEW}}: Spring gỡ transaction ngoài khỏi thread hiện tại (nhưng không đóng connection của nó), lấy một connection **thứ hai** từ pool và mở transaction trong.
3. Trong transaction trong, {{findById}} thực hiện SELECT trên connection thứ hai. Với mức cách ly mặc định READ COMMITTED của PostgreSQL/MySQL, transaction này chỉ thấy dữ liệu đã commit tại thời điểm câu SELECT chạy. Dòng đơn hàng chưa commit ở connection một nên vô hình, kết quả là rỗng và {{orderExists = false}}.
4. Audit commit riêng, transaction ngoài được gắn lại và commit sau cùng. Từ lúc đó trở đi mọi người mới thấy đơn hàng.

### Vì sao các phương án còn lại sai
- **Spring commit transaction ngoài trước**: sai. Suspend nghĩa là **giữ nguyên trạng thái đang mở** để chạy tiếp sau này, không phải kết thúc sớm. Nếu commit sớm, phần việc còn lại của {{placeOrder()}} sau lời gọi audit sẽ nằm ngoài transaction, phá vỡ tính nguyên tử (atomicity — tất cả cùng thành công hoặc cùng hủy) mà người viết code tưởng mình đang có.
- **Cùng thread nên cùng connection**: sai về cơ chế. Transaction của Spring gắn với thread qua một kho chứa theo thread, nhưng khi suspend/resume, Spring thay đổi nội dung kho đó: transaction trong lấy connection khác gắn vào thread, xong lại hoán trả connection cũ. Cùng thread thật, nhưng connection và transaction vật lý đã khác.
- **Dùng chung persistence context (bộ nhớ đệm cấp một của JPA)**: sai. Mỗi transaction vật lý có một EntityManager riêng. EntityManager của audit chưa từng nạp đơn hàng này, nên nó phải xuống database SELECT thật — và không thấy gì vì chưa commit, chứ không phải đọc bản chụp cũ.

> Senior tip: đừng để transaction trong tra cứu dữ liệu mà transaction ngoài vừa tạo trong cùng một luồng nghiệp vụ. Nếu audit cần dữ liệu đó, hãy truyền thẳng các giá trị cần ghi nhật ký (id, tổng tiền, trạng thái) làm tham số như đề bài đang làm với {{orderId}}, hoặc ghi audit ở pha AFTER_COMMIT khi transaction ngoài đã commit xong. Cũng lưu ý {{REQUIRES_NEW}} giữ đồng thời hai connection, pool nhỏ dưới tải cao có thể tự tắc do mọi thread đều giữ một connection và chờ connection thứ hai.`
},
{
  id: 'qz-spring-994',
  topic: 'spring',
  level: 'senior',
  q: 'Ứng dụng Spring Boot 3 dùng cấu hình proxy mặc định ({{spring.aop.proxy-target-class=true}}). Class {{CheckoutService}} không phải final, nhưng method {{public final void process()}} của nó có {{@Transactional}} và được {{CheckoutController}} gọi qua bean inject như bình thường. Giữa chừng {{process()}} ném {{RuntimeException}} sau khi đã gọi repository lưu một dòng. Dòng đó vẫn nằm trong database. Kết luận nào đúng?',
  options: [
    'Transaction vẫn hoạt động vì method được gọi từ controller qua proxy; chữ {{final}} trên method chỉ ảnh hưởng tới lời gọi nội bộ bằng {{this}}',
    'Spring tự bỏ cờ {{final}} khi tạo proxy bằng CGLIB nên method vẫn được bọc bởi interceptor transaction như mọi method public khác',
    'CGLIB tạo subclass không override được method {{final}} nên interceptor không áp lên {{process()}}; method chạy không có transaction dù được gọi từ bên ngoài, và lời gọi repository tự commit riêng',
    'Lỗi nằm ở chỗ {{CheckoutService}} không implements interface nào; thêm interface cho bean là Spring sẽ dùng JDK proxy và tự xử lý được method {{final}}'
  ],
  answer: 2,
  explain: `**Đáp án đúng: proxy CGLIB không override được method final nên @Transactional trên đó bị bỏ qua âm thầm, kể cả khi gọi từ bên ngoài qua proxy.**

### Tóm tắt
**Proxy** (đối tượng đại diện) là một lớp bọc quanh bean thật: mọi lời gọi từ ngoài đi vào qua proxy trước, ở đó Spring chèn logic transaction, rồi mới chuyển xuống object gốc. Với cấu hình mặc định của Spring Boot từ bản 2.0, proxy được tạo bằng **CGLIB** — thư viện sinh ra một **subclass** (lớp con) của bean và ghi đè (override) từng method để chèn logic. Mà theo luật của Java, lớp con không thể ghi đè method đã khai báo {{final}}.

### Chuyện gì xảy ra từng bước
1. Khi khởi động, Spring tạo proxy cho {{CheckoutService}}: nó là subclass, chứa bản ghi đè của các method không final, còn {{process()}} final thì không cách nào ghi đè được.
2. Controller nhận bean đã bọc proxy và gọi {{process()}}. Vì lời gọi không chạm vào bản ghi đè nào, interceptor transaction không có cơ may chạy: không mở transaction, không đánh dấu rollback.
3. Bên trong {{process()}}, lời gọi repository vẫn tự mở và commit transaction riêng của chính nó (repository của Spring Data vốn có transaction quanh từng method). Dòng đầu được lưu và commit ngay tại đó.
4. {{RuntimeException}} nổ ra sau đó: không có transaction bao ngoài nào để hủy dòng đầu. Mọi thứ xảy ra âm thầm: không lỗi khởi động, không cảnh báo, chỉ mất tính nguyên tử.

### Vì sao các phương án còn lại sai
- **Gọi từ controller qua proxy là có transaction**: chỉ đúng cho những method proxy ghi đè được. Qua proxy hay không chỉ là điều kiện cần; điều kiện thứ hai là method phải override được. Method {{final}} thiếu điều kiện thứ hai nên vẫn vô hiệu, và nó vô hiệu **ngay cả khi gọi từ bean khác** chứ không riêng lời gọi {{this}}.
- **Spring bỏ cờ final**: sai. Không cơ chế runtime nào của Java cho phép lớp con ghi đè method final; Spring cũng không cố. Nó chỉ bỏ qua một cách lặng im, đúng kiểu lỗi nguy hiểm nhất vì ứng dụng vẫn chạy, chỉ mất bảo vệ.
- **Thiếu interface nên lỗi, thêm interface là xong**: gây nhầm lẫn hai cơ chế proxy. JDK dynamic proxy chỉ đi qua interface và gọi method trên object gốc bằng reflection, nên method final ở tầng cài đặt thật ra vẫn bọc được. Nhưng ở đây cấu hình mặc định là proxy theo class (CGLIB) nên lỗi là do final, không phải do thiếu interface; và đổi cấu hình proxy toàn cục chỉ để cứu một method là thuốc quá nặng tay.

> Senior tip: quy ước an toàn trong review code là method gắn {{@Transactional}} (cũng như {{@Async}}, {{@Cacheable}}) phải **public và không final**, còn class chứa nó không final. Khi gặp hiện tượng "nửa dữ liệu được lưu, nửa bị lỗi mà không rollback", hãy kiểm tra lần lượt ba cửa tử của proxy: method có public không, có final không, và lời gọi có đi qua proxy (tức không phải {{this}} tự gọi) không.`
},
{
  id: 'qz-spring-995',
  topic: 'spring',
  level: 'senior',
  multi: true,
  q: 'Một method nghiệp vụ khai báo {{@Transactional(rollbackFor = Exception.class, noRollbackFor = RuntimeException.class)}} và khai báo ném ra {{IOException}} (checked exception). Phát biểu nào đúng về quyết định commit/rollback của Spring? (Chọn 2)',
  options: [
    'Method ném {{IllegalArgumentException}}: rule {{noRollbackFor}} khớp ở độ sâu 1 (một bậc kế thừa lên {{RuntimeException}}), rule {{rollbackFor = Exception}} khớp ở độ sâu 2, rule khớp gần nhất thắng nên transaction COMMIT rồi exception vẫn ném ra cho caller',
    'Method ném {{IOException}}: chỉ {{rollbackFor = Exception}} khớp nên transaction ROLLBACK, và chính exception đó vẫn tiếp tục ném ra ngoài — rollback không nuốt exception',
    '{{RuntimeException}} luôn gây rollback trong mọi cấu hình vì đó là quy tắc mặc định của Spring, {{noRollbackFor}} chỉ là gợi ý cho trình biên dịch',
    '{{noRollbackFor = RuntimeException.class}} khiến mọi {{RuntimeException}} bị nuốt ngay trong method, caller không bao giờ nhận được exception',
    'Method ném {{IllegalStateException}} thì hai rule khớp ở độ sâu bằng nhau nên Spring chọn ROLLBACK theo mặc định an toàn'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: rule khớp ở độ sâu nhỏ nhất (gần nhất trong cây kế thừa) quyết định; noRollbackFor chỉ đổi quyết định commit/rollback chứ không nuốt exception.**

### Tóm tắt
Hãy hình dung cây gia phả của exception: {{IllegalArgumentException}} nằm một bậc dưới {{RuntimeException}}, hai bậc dưới {{Exception}}. Khi một exception nổ ra, Spring đo khoảng cách từ lớp exception thật lên từng rule đã khai báo — gọi là **độ sâu khớp** (số bậc kế thừa phải leo). Rule có độ sâu nhỏ nhất thắng: nó là "họ hàng gần nhất" nên mô tả đúng bản chất của exception này nhất. Quy tắc mặc định của Spring (rollback với {{RuntimeException}} và {{Error}}, commit với checked exception) chỉ áp dụng khi người dùng không khai báo rule nào; một khi đã khai báo {{rollbackFor}}/{{noRollbackFor}}, danh sách rule tự viết thay thế ý nghĩa mặc định đó cho các trường hợp nó khớp.

### Vì sao hai phát biểu đúng
- **IllegalArgumentException → commit**: leo lên cây, gặp {{RuntimeException}} sau 1 bậc (khớp với {{noRollbackFor}}) nhưng phải leo 2 bậc mới tới {{Exception}} (khớp với {{rollbackFor}}). Gần nhất là noRollback nên Spring commit transaction rồi mới để exception bay ra ngoài cho caller xử lý tiếp. Dữ liệu đã ghi **được giữ lại** dù method kết thúc bằng lỗi — đúng ý nghĩa của noRollbackFor khi dùng cho lỗi nghiệp vụ mà vẫn muốn lưu vết.
- **IOException → rollback**: IOException là checked exception, leo lên chỉ gặp {{Exception}} ở độ sâu 1, và đó là một rule rollback nên transaction bị hủy. Lưu ý quan trọng: rollback chỉ hủy thay đổi dữ liệu, nó không "xử lý" exception. Sau khi rollback xong, interceptor ném lại chính IOException đó ra ngoài, caller vẫn phải bắt hoặc khai báo như thường.

### Vì sao ba phát biểu còn lại sai
- **RuntimeException luôn rollback**: sai khi đã khai báo rule ghi đè. Mặc định chỉ là điểm khởi đầu lúc chưa cấu hình gì; {{noRollbackFor = RuntimeException.class}} nói rõ ngược lại cho toàn bộ nhánh RuntimeException không có rule gần hơn nào phủ định.
- **noRollbackFor nuốt exception**: sai cả hai tầng. Thứ nhất, interceptor quyết định commit xong vẫn ném lại exception; thứ hai, tự thân annotation không có cơ chế bắt và giấu ngoại lệ. Muốn caller không thấy lỗi thì phải tự try/catch trong code, đó là chuyện khác hẳn.
- **IllegalStateException hòa độ sâu**: sai số học. {{IllegalStateException}} leo 1 bậc tới {{RuntimeException}} và 2 bậc tới {{Exception}} — không hòa, noRollbackFor thắng và transaction commit. Hòa độ sâu chỉ xảy ra khi hai rule trỏ đúng cùng một lớp ancestor, trường hợp này không có.

> Senior tip: khi kết hợp hai thuộc tính này, hãy viết ra giấy cây kế thừa của mọi exception method có thể ném và đối chiếu độ sâu trước khi tin vào trực giác "rollbackFor toàn diện thì chắc chắn rollback hết". Đặc biệt cẩn thận với noRollbackFor các lớp cha quá rộng như RuntimeException: nó âm thầm biến mọi lỗi lập trình (NullPointerException, IllegalStateException) thành commit, khiến dữ liệu dở dang được giữ lại thay vì bị hủy.`
},
{
  id: 'qz-spring-996',
  topic: 'spring',
  level: 'senior',
  q: 'Trong cùng một bean {{OrderService}}, method public {{placeOrder()}} có {{@Transactional}} và gọi {{this.writeAudit()}} ở giữa thân method. {{writeAudit()}} là method public có {{@Transactional(propagation = Propagation.REQUIRES_NEW)}} — ý định của người viết là dòng nhật ký kiểm toán phải được commit độc lập kể cả khi đơn hàng thất bại. Sau đó {{placeOrder()}} ném {{RuntimeException}}. Dòng kiểm toán cũng biến mất. Nguyên nhân đúng là gì?',
  options: [
    '{{REQUIRES_NEW}} chỉ tạm ngưng transaction hiện có khi lời gọi đến từ một bean khác; còn khi cùng bean thì Spring tự tạo transaction mới độc lập nên dòng kiểm toán đáng lẽ vẫn còn — lỗi nằm ở chỗ khác',
    'Dòng kiểm toán bị rollback vì thuộc tính {{REQUIRES_NEW}} luôn hủy transaction con khi transaction cha rollback, đó là ngữ nghĩa chuẩn của propagation này',
    'Ứng dụng thiếu {{@EnableTransactionManagement}} nên propagation tùy chỉnh không được áp dụng; bật annotation đó lên là {{REQUIRES_NEW}} phát huy tác dụng',
    'Lời gọi {{this.writeAudit()}} bỏ qua proxy nên annotation {{REQUIRES_NEW}} không được đọc; {{writeAudit()}} chỉ là method thường chạy trong transaction của {{placeOrder()}}, và rollback của transaction đó hủy luôn cả dòng kiểm toán'
  ],
  answer: 3,
  explain: `**Đáp án đúng: tự gọi bằng this bỏ qua proxy nên propagation bị bỏ qua hoàn toàn; writeAudit chạy nhờ transaction của placeOrder và chết cùng nó.**

### Tóm tắt
Nhắc lại cơ chế cốt lõi: Spring quản lý transaction bằng **proxy** bọc quanh bean. Chỉ khi lời gọi đi từ bên ngoài vào qua proxy thì interceptor mới đọc annotation và áp dụng propagation. Lệnh gọi {{this.writeAudit()}} là object gốc tự gọi mình — không qua lớp bọc nào cả — nên với Spring, {{writeAudit()}} lúc này chỉ là một method Java bình thường, mọi annotation quanh nó đều bị bỏ qua. Đây là lỗi tự gọi (self-invocation) kinh điển.

### Chuỗi sự việc cụ thể
1. Controller gọi {{placeOrder()}} qua proxy: interceptor mở transaction ngoài (propagation REQUIRED mặc định).
2. Trong thân method, {{this.writeAudit()}} được gọi trực tiếp trên object gốc. Không có ai đọc chữ {{REQUIRES_NEW}} kia, không có suspend, không có transaction vật lý thứ hai.
3. {{writeAudit()}} ghi dòng kiểm toán vào **cùng** transaction ngoài, trên cùng connection.
4. {{placeOrder()}} ném RuntimeException: interceptor của transaction ngoài rollback. Dòng kiểm toán nằm trong cùng đơn vị rollback đó nên biến mất theo, trái hẳn ý định "lưu vết độc lập".

Nếu {{writeAudit()}} nằm ở bean khác và được gọi qua bean đó, đúng ngữ nghĩa REQUIRES_NEW sẽ xảy ra: transaction ngoài bị tạm ngưng, transaction mới commit dòng kiểm toán ngay, transaction ngoài rollback sau đó cũng không chạm được vào nó.

### Vì sao các phương án còn lại sai
- **Cùng bean vẫn tự tạo transaction mới**: sai, đó chính là điều không xảy ra. Không có phép màu nào nhận diện ý định; proxy không được chạm vào lời gọi thì không có interceptor nào tồn tại để mở transaction thứ hai.
- **REQUIRES_NEW hủy theo cha**: ngược ngữ nghĩa. Điểm của REQUIRES_NEW là **độc lập**: commit riêng ngay khi method con kết thúc, rollback của cha không lan sang. Phương án này mô tả propagation thông thường bị tham gia (joined) vào transaction cha — đúng là tình trạng thực tế ở đây, nhưng nguyên nhân là do self-invocation chứ không phải do bản chất của REQUIRES_NEW.
- **Thiếu EnableTransactionManagement**: sai thực tế. Spring Boot tự bật quản lý transaction qua auto-configuration khi có PlatformTransactionManager (ví dụ của JPA), bằng chứng là {{placeOrder()}} mở transaction bình thường khi được controller gọi. Thiếu annotation đó thì cả transaction ngoài cũng không có, chứ không riêng trường hợp REQUIRES_NEW.

> Senior tip: cách sửa sạch nhất là chuyển {{writeAudit()}} sang bean riêng (ví dụ {{AuditService}}) rồi inject và gọi qua bean đó — khi ấy REQUIRES_NEW mới phát huy tác dụng và code cũng dễ test hơn. Hai lối tắt khác là tự inject chính bean vào chính nó qua proxy (thường kèm {{@Lazy}}) hoặc dùng TransactionTemplate tự quản lý biên transaction, nhưng cả hai đều là cơ chế vòng vèo mà người đọc code sau này dễ không hiểu; tách bean vẫn là lựa chọn dễ bảo trì nhất.`
},
{
  id: 'qz-spring-997',
  topic: 'spring',
  level: 'mid',
  q: 'Class {{ImportService}} không có {{@Transactional}} ở method public {{importPair()}} nào cả. Bên trong, {{importPair()}} gọi {{this.saveBoth()}}; {{saveBoth()}} là method {{private}} với {{@Transactional}}. Thân {{saveBoth()}} lưu dòng A bằng repository, rồi lưu dòng B nhưng dòng B vi phạm ràng buộc khóa ngoại nên nổ lỗi. Kết quả quan sát được trên database là: dòng A đã nằm trong bảng, dòng B thì không. Cách giải thích nào đúng?',
  options: [
    'Có transaction bao cả hai lần lưu vì {{saveBoth()}} được gọi từ method public cùng bean nên proxy vẫn bao được toàn bộ',
    'Không hề có transaction bao cả hai: annotation trên method private bị proxy bỏ qua, nên mỗi lời gọi repository tự chạy trong transaction riêng của nó và commit ngay khi method repository kết thúc — dòng A đã commit trước khi dòng B kịp lỗi',
    'Cả hai dòng đều bị rollback vì CGLIB vẫn intercept được method private khi lời gọi xuất phát từ chính bean đó',
    'Vì không có transaction nào tồn tại nên cả hai lần lưu đều treo chờ tới cuối {{importPair()}} và cùng biến mất khi lỗi nổ ra'
  ],
  answer: 1,
  explain: `**Đáp án đúng: @Transactional trên method private không tạo transaction bao ngoài, nên từng lời gọi repository tự commit riêng — mất tính nguyên tử một cách lặng im.**

### Tóm tắt
Proxy chỉ can thiệp được vào những method nó ghi đè (override) được khi tạo subclass: method phải không phải private và không final, và lời gọi phải đi từ bên ngoài vào qua proxy. Method {{private}} nằm ngoài tầm với này hoàn toàn. Hệ quả tinh tế nằm ở chỗ khác: thân {{saveBoth()}} vẫn chạy, và bên trong nó, **chính các lời gọi repository vẫn có transaction riêng**. Repository của Spring Data tự mang annotation transaction quanh từng method, tự mở và tự commit mỗi lần được gọi.

### Dòng thời gian lỗi
1. {{importPair()}} chạy mà không có transaction nào bao quanh (không annotation, không proxy nào mở).
2. Gọi {{this.saveBoth()}}: đây là tự gọi trong cùng bean, annotation trên method private lại càng không có cơ may được đọc. Không transaction mới nào được mở.
3. {{repo.save(A)}}: repository tự mở transaction của nó, lưu A, commit ngay khi method kết thúc. Từ giây này A đã nằm chắc trong database, không một rollback muộn nào chạm được nữa.
4. {{repo.save(B)}} nổ lỗi khóa ngoại: transaction riêng của lần lưu B bị hủy, nhưng A đã commit từ bước 3. Kết quả là dữ liệu nửa vời — đúng hiện tượng quan sát được.

### Vì sao các phương án còn lại sai
- **Proxy bao cả hai vì cùng bean**: sai hai lần. Method private không ghi đè được nên proxy không bọc nổi, và lời gọi {{this}} vốn đã bỏ qua proxy. Ý định "gom hai lần lưu vào một transaction" không được bất kỳ cơ chế nào thực thi.
- **CGLIB vẫn intercept private**: sai. Subclass không thể ghi đè method private của lớp cha theo luật Java, nên không có bản ghi đè nào để chèn interceptor. Spring bỏ qua trường hợp này lặng im, không ném lỗi lúc khởi động, nên code tưởng có bảo vệ mà thực ra không.
- **Không transaction nào nên cả hai biến mất**: sai ở tầng repository. Thiếu transaction bao ngoài **không** đồng nghĩa "không có transaction nào cả" — mỗi lời gọi repository vẫn là một đơn vị commit độc lập. Chính sự độc lập từng phần này tạo ra dữ liệu nửa vời, nguy hiểm hơn cả việc mất hết vì khó phát hiện.

> Senior tip: cách sửa là đặt {{@Transactional}} lên method public ở ranh giới thật sự cần nguyên tử — tức lên chính {{importPair()}} — hoặc tách logic lưu cặp sang bean khác có method public transactional và gọi qua bean đó, hoặc tự quản lý bằng TransactionTemplate. Lưu ý một cái bẫy: chỉ đổi {{private}} thành {{public}} cho {{saveBoth()}} mà vẫn gọi bằng {{this}} trong cùng bean thì vẫn vô hiệu, vì lời gọi tự gọi bỏ qua proxy như thường.`
},
{
  id: 'qz-spring-998',
  topic: 'spring',
  level: 'senior',
  q: 'Method {{createOrder()}} có {{@Transactional}}: nó lưu đơn hàng rồi publish sự kiện {{OrderCreated}} ngay trong thân method. Listener {{onOrderCreated()}} được đánh dấu cả {{@Async}} lẫn {{@EventListener}}: nó mở một method async khác, đếm số đơn bằng repository và cảnh báo nếu kết quả bằng 0. Cảnh báo nổ ra ngắt quãng, nhất là khi publisher còn làm thêm vài bước chậm trước khi method kết thúc. Nguyên nhân nào giải thích đúng và cách sửa nào đúng?',
  options: [
    'Listener async tự thừa hưởng transaction và connection của publisher nên nó luôn thấy đơn hàng; số 0 đến từ bộ nhớ đệm chưa kịp làm mới',
    'Mặc định {{@EventListener}} chỉ chạy sau khi transaction commit, nên cảnh báo chỉ xuất hiện khi publisher thực sự rollback — cần kiểm tra lại logic rollback của publisher',
    'Listener chạy trên thread và connection riêng ngay khi event được publish, trong lúc transaction của publisher có thể chưa commit, nên nó không thấy đơn hàng chưa commit; sửa bằng {{@TransactionalEventListener(phase = AFTER_COMMIT)}} kết hợp {{@Async}} trên listener',
    'Đặt isolation của publisher lên {{SERIALIZABLE}} sẽ khiến listener chờ tới khi commit xong rồi mới đọc được dữ liệu, hết cảnh báo giả'
  ],
  answer: 2,
  explain: `**Đáp án đúng: listener bất đồng bộ chạy ngay trên thread riêng trước khi transaction của publisher commit nên không thấy dữ liệu chưa commit; pha AFTER_COMMIT mới là thời điểm đọc an toàn.**

### Tóm tắt
**Thread** là một luồng thực thi chạy song song trong cùng tiến trình; mỗi thread có ngăn xếp riêng. **Transaction** của Spring gắn với thread hiện tại qua một kho chứa theo thread: thread nào mở transaction thì thread đó sở hữu connection của nó, thread khác không tự nhiên có. Annotation {{@Async}} đẩy việc sang một thread khác của executor. Hậu quả: listener async không hề "ở trong" transaction của publisher, nó chạy trên connection riêng, và nếu nó đọc database vào lúc publisher chưa commit thì theo nguyên lý cơ bản của mọi mức cách ly, nó **không được phép** nhìn thấy dữ liệu chưa commit của người khác.

### Vì sao cảnh báo nổ ra ngắt quãng
Luồng sự kiện là một cuộc đua không bảo đảm thắng thua: publisher lưu đơn, publish event, rồi còn vài bước chậm nữa mới kết thúc method và commit. Listener async được executor nhặt lên gần như ngay lập tức và đếm số đơn trên connection riêng — lúc đó transaction của publisher vẫn đang mở, đơn hàng vô hình với nó, kết quả bằng 0 và cảnh báo giả nổ ra. Lần nào publisher commit nhanh hơn tốc độ listener khởi động thì lần đó đếm đúng, nên lỗi lúc có lúc không — dấu hiệu kinh điển của race condition (lỗi tranh chấp theo thứ tự thời gian). Tệ hơn, nếu publisher rollback ở bước sau, listener async vẫn đã chạy xong với dữ liệu có thể không bao giờ tồn tại.

### Vì sao các phương án còn lại sai
- **Thừa hưởng transaction của publisher**: sai. Transaction không tự truyền sang thread khác, và việc truyền nó đi cũng là ý tưởng sai vì một transaction vật lý chỉ thuộc về một connection và một thread tại một thời điểm. Đây không phải vấn đề bộ nhớ đệm: đối tượng count bằng 0 đến từ việc SELECT thật sự không thấy dòng nào.
- **Mặc định EventListener chạy sau commit**: sai với {{@EventListener}} thường, loại này kích hoạt ngay tại điểm publish, đồng bộ trong cùng lời gọi. Chỉ {{@TransactionalEventListener}} mới là người gác cổng theo pha của transaction, và pha đó phải được khai báo tường minh.
- **SERIALIZABLE sẽ ép listener chờ**: sai cơ chế. Mức cách ly điều khiển việc transaction này nhìn thấy thay đổi của transaction kia **đã commit**, nó không tạo ra hàng đợi đồng bộ giữa hai thread lạ. Listener vẫn đọc ở thời điểm chưa commit và vẫn không thấy gì; SERIALIZABLE chỉ làm tăng xung đột và khả năng bị hủy transaction, không chữa được lỗi thứ tự này.

Cách sửa đúng là gắn sự kiện với pha của transaction: {{@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)}} — Spring chỉ giao việc cho listener sau khi transaction của publisher commit thành công, và nếu publisher rollback thì listener không được gọi. Kết hợp thêm {{@Async}} trên cùng listener vẫn hợp lệ: việc giao được hoãn tới sau commit rồi mới đẩy sang executor, nên phần đọc dữ liệu luôn diễn ra trên dữ liệu đã bền vững.

> Senior tip: bất cứ listener nào đọc lại database cần coi câu hỏi "dữ liệu này đã commit chưa" là câu hỏi đầu tiên khi thiết kế. Nếu nghiệp vụ chỉ cần thông tin trong event, hãy đóng gói sẵn vào event lúc publish thay vì đọc lại; còn nếu bắt buộc đọc lại thì AFTER_COMMIT là chốt chặn đúng, và đừng quên rằng listener async chạy nền vẫn phải có timeout và xử lý lỗi riêng vì không còn caller nào chờ nó để báo lỗi.`
},
{
  id: 'qz-spring-999',
  topic: 'spring',
  level: 'senior',
  q: 'Class {{PriceService}} được đánh dấu {{@Service}} (scope mặc định). Nó có một field {{private BigDecimal currentRate;}}. Method {{quote(...)}} gán {{currentRate}} từ dữ liệu của khách hàng hiện tại, làm vài phép tính qua nhiều dòng, rồi dùng {{currentRate}} để ra giá cuối. Dưới tải kiểm chứng, một số báo giá thỉnh thoảng được tính bằng tỷ giá của khách hàng khác. Nguyên nhân và cách sửa đúng là gì? (Chọn đáp án đúng nhất)',
  options: [
    'Bean {{@Service}} được Spring tạo một instance mới cho mỗi HTTP request nên field bị dùng chung là lỗi của dữ liệu đầu vào, cần kiểm tra lại nguồn tỷ giá',
    '{{@Service}} mặc định là singleton: một instance duy nhất dùng chung cho mọi thread request, nên request này ghi đè {{currentRate}} của request khác đang tính dở; sửa bằng cách giữ tỷ giá trong biến cục bộ của method (hoặc truyền qua tham số/đối tượng kết quả), không giữ trong field của bean',
    'Chỉ cần thêm cờ {{volatile}} cho field {{currentRate}} là đủ vì volatile bảo đảm mỗi thread luôn đọc giá trị mới nhất của chính nó',
    'Đổi {{PriceService}} sang scope {{prototype}} là đủ, vì khi đó controller singleton sẽ tự nhiên nhận một instance mới cho từng request'
  ],
  answer: 1,
  explain: `**Đáp án đúng: singleton dùng chung mọi thread khiến field mutable bị ghi đè chéo giữa các request song song; trạng thái theo lần gọi phải nằm ở biến cục bộ.**

### Tóm tắt
**Singleton** trong Spring nghĩa là toàn bộ ứng dụng chỉ có **một** instance của bean đó, tạo ra lúc khởi động và dùng chung cho mọi request, mọi thread xử lý request đồng thời. **Field** là biến thuộc về instance: một instance chỉ có một ô nhớ cho mỗi field, nên hai thread cùng ghi vào cùng một field là hai người cùng viết lên một ô duy nhất. Biến **cục bộ** (local variable) thì nằm trên ngăn xếp riêng của từng lần gọi method theo từng thread, nên mỗi request có ô nhớ riêng của mình — đó là nơi trạng thái theo lần gọi phải ở.

### Lỗi xảy ra thế nào
1. Request của khách A vào thread 1: gán {{currentRate}} bằng tỷ giá của A, bắt đầu tính toán nhiều dòng.
2. Request của khách B vào thread 2 cùng lúc, chen giữa các dòng tính của A: gán {{currentRate}} bằng tỷ giá của B vào đúng ô đó.
3. Thread 1 quay lại đọc {{currentRate}} để tính giá cuối: nhận tỷ giá của B. Báo giá của A sai mà không có exception nào, vì mọi dòng code riêng lẻ đều "đúng".
4. Càng nhiều tải song song, khả năng chen ngang càng cao — khớp với triệu chứng "chỉ thỉnh thoảng mới sai dưới tải kiểm chứng".

Đây là race condition (tranh chấp dữ liệu theo thời gian) thuần túy: thứ tự các dòng lệnh của hai thread xen kẽ nhau không kiểm soát được.

### Vì sao các phương án còn lại sai
- **Singleton tạo mới mỗi request**: ngược định nghĩa. Nếu đúng như vậy thì field không thể bị dùng chung và lỗi không thể xảy ra; chính việc một instance phục vụ mọi request mới là nguyên nhân. Phạm vi mặc định của bean Spring là singleton, khác hẳn vòng đời request của web.
- **Thêm volatile là đủ**: sai tầng vấn đề. {{volatile}} chỉ bảo đảm giá trị mới nhất được nhìn thấy và thứ tự ghi đọc không bị trình tối ưu sắp xếp lại; nó không biến chuỗi "gán rồi tính rồi đọc" thành một thao tác nguyên tử, cũng không cho mỗi thread một ô nhớ riêng. Hai thread vẫn ghi đè nhau, chỉ là ghi đè nhìn thấy nhau rõ hơn.
- **Đổi sang prototype là đủ**: sai vì cách inject. Controller cũng là singleton, nó nhận đúng một instance {{PriceService}} lúc khởi động và giữ instance đó mãi; dù bean khai prototype, instance đã inject vào controller vẫn là **một** object dùng chung cho mọi request. Prototype chỉ phát huy tác dụng khi mỗi lần dùng đều lấy bean mới qua provider hoặc lookup method, là một thiết kế vòng vèo hơn hẳn việc bỏ field thừa.

Cách sửa đúng là xóa trường trạng thái khỏi bean: tính tỷ giá vào biến cục bộ trong thân {{quote()}}, truyền nó xuống các method phụ qua tham số, và trả về trong đối tượng kết quả. Bean chỉ nên giữ các dependency bất biến (repository, client) trong field — đó là lý do quy ước "service là singleton, do đó phải không giữ state thay đổi theo request" luôn được nhắc khi review.

> Senior tip: khi thấy lỗi "sai số liệu dưới tải nhưng chạy tay thì đúng", hãy nghi ngờ trạng thái đặt trong field của singleton trước khi nghi ngờ database hay cache. Nếu trạng thái thật sự cần sống qua nhiều lời gọi method của nhiều bean cộng tác trong cùng một request, lựa chọn đúng là bean request-scope được inject qua scoped proxy (và tuyệt đối không chạm vào nó từ thread async, vì request context là dữ liệu theo thread), còn trong đa số trường hợp biến cục bộ là đủ và nhanh nhất.`
},
{
  id: 'qz-spring-052',
  topic: 'spring',
  level: 'senior',
  multi: true,
  q: 'Một starter tự viết có auto-configuration khai báo: {{@Bean @ConditionalOnMissingBean(PaymentGateway.class) PaymentGateway defaultGateway()}} cho cổng mặc định. Ứng dụng của người dùng khai báo trong {{@Configuration}} của họ: {{@Bean @Scope("prototype") PaymentGateway stripeGateway()}}. Phát biểu nào đúng? (Chọn 2)',
  options: [
    '{{defaultGateway()}} không được tạo: điều kiện kiểm tra bean definition của kiểu {{PaymentGateway}} đã đăng ký trong context khi auto-configuration được xử lý (sau user configuration), và bean prototype vẫn có definition từ lúc khởi động dù instance của nó chưa được tạo',
    'Nếu bỏ {{@ConditionalOnMissingBean}} khỏi {{defaultGateway()}} thì sẽ có hai bean {{PaymentGateway}} cùng tồn tại, và một điểm inject đơn lẻ kiểu {{PaymentGateway}} sẽ lỗi mơ hồ nếu không có {{@Primary}} hoặc {{@Qualifier}} đi kèm',
    'Điều kiện chỉ kích hoạt vào lúc instance prototype đầu tiên được tạo, nên ứng dụng dùng prototype sẽ luôn nhận thêm {{defaultGateway}} làm bean dự phòng singleton',
    'Bean prototype chưa có bean definition cho tới lần gọi {{getBean}} đầu tiên, nên điều kiện không nhìn thấy {{stripeGateway()}} và luôn tạo thêm cổng mặc định',
    'Điều kiện được đánh giá lại mỗi lần có ai đó gọi bean, để quyết định lần này trả cổng mặc định hay cổng của người dùng'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: điều kiện nhìn vào bean definition đã đăng ký (không phải instance), nên prototype của người dùng vẫn khiến auto-config lùi lại; bỏ điều kiện sẽ sinh hai bean cùng kiểu.**

### Tóm tắt
Cần phân biệt hai khái niệm hay bị trộn lẫn. **Bean definition** (định nghĩa bean) là một bản ghi mô tả "tồn tại một bean kiểu này, hãy tạo nó theo cách này khi cần", được đăng ký ngay lúc ứng dụng khởi động. **Instance** là object thật được tạo ra khi bean được lấy lần đầu hoặc khi một bean singleton phụ thuộc nó được tạo. Bean **prototype** chỉ khác ở nửa sau: object thật được tạo mới mỗi lần lấy, còn definition thì vẫn có mặt từ đầu như mọi bean. Thứ tự xử lý mặc định của Spring Boot là: configuration của người dùng được phân tích và đăng ký definition trước, các auto-configuration được xử lý **sau** — đó là lý do cơ chế "lùi lại khi người dùng đã tự khai báo" hoạt động được.

### Vì sao hai phát biểu đúng
- **defaultGateway bị bỏ qua với prototype của người dùng**: khi tới lượt auto-configuration, {{@ConditionalOnMissingBean(PaymentGateway.class)}} kiểm tra trong context đã có definition nào thuộc kiểu PaymentGateway chưa. Definition của {{stripeGateway()}} có sẵn từ lúc khởi động (dù scope prototype khiến instance chưa được tạo cho tới lần dùng đầu), điều kiện thấy nó và quyết định không đăng ký cổng mặc định. Scope chỉ trì hoãn thời điểm tạo object, không trì hoãn thời điểm đăng ký định nghĩa.
- **Bỏ điều kiện thì hai bean cùng kiểu**: đúng hệ quả tất yếu. Một bean của starter cộng một bean của người dùng, cùng thuộc kiểu PaymentGateway. Nơi nào inject đơn lẻ theo kiểu sẽ gặp hai ứng viên và Spring báo lỗi mơ hồ (NoUniqueBeanDefinitionException) trừ khi đánh dấu một bean là {{@Primary}} (ưu tiên mặc định) hoặc chỉ định rõ bằng {{@Qualifier}}. Đây cũng là lý do mọi starter tử tế đều gắn điều kiện này cho bean mặc định của mình.

### Vì sao ba phát biểu còn lại sai
- **Kích hoạt lúc tạo instance prototype đầu**: sai thời điểm. Điều kiện được đánh giá **một lần duy nhất** trong lúc phân tích cấu hình và đăng ký definition, rất lâu trước bất kỳ lần lấy bean nào trong runtime. Nó không "chờ" tới khi prototype được tạo.
- **Prototype chưa có definition**: sai về cơ chế. Thiếu definition mới là chuyện làm application context không biết tới bean đó; prototype vẫn đăng ký definition đầy đủ lúc khởi động, phần bị hoãn là việc gọi constructor và method {{@Bean}} để sinh object.
- **Đánh giá lại mỗi lần lấy bean**: sai cả tầng. Sau khởi động, tập hợp bean đã cố định; mỗi lần lấy bean chỉ là tra cứu và tạo instance theo scope, không chạy lại bất kỳ điều kiện cấu hình nào. Nếu điều kiện chạy lại theo thời gian thực, thứ tự khởi động và hành vi lùi lại của Boot đã không thể dự đoán nổi.

> Senior tip: khi viết starter của riêng mình, hãy đặt {{@ConditionalOnMissingBean}} theo **kiểu** cho mọi bean mặc định, đặt điều kiện lên cả lớp cấu hình tự động bằng các điều kiện kèm theo như {{@ConditionalOnClass}} trên thư viện nền, và nhớ thứ tự chuẩn "người dùng trước, auto-config sau" là nền tảng của toàn bộ cơ chế ghi đè. Nếu một ngày bean mặc định của starter bỗng xuất hiện cạnh bean của người dùng, hãy kiểm tra definition chứ đừng kiểm tra instance: treo {{@Scope("prototype")}} lên bean người dùng không thay đổi quyết định lùi lại chút nào.`
},
{
  id: 'qz-spring-092',
  topic: 'spring',
  level: 'senior',
  multi: true,
  q: 'Ứng dụng có hai bean cùng kiểu {{Cache}}: một gắn {{@Profile("dev")}}, một gắn {{@Profile("prod")}}, và một service inject duy nhất một {{Cache}}. DevOps gặp hai sự cố khởi động khác nhau tùy cách đặt biến môi trường profile. Phát biểu nào đúng? (Chọn 2)',
  options: [
    'Khi active đồng thời cả {{dev}} và {{prod}} (ví dụ {{spring.profiles.active=dev,prod}}), cả hai bean cùng được tạo và điểm inject đơn lẻ sẽ lỗi mơ hồ vì có hai ứng viên cùng kiểu, trừ khi có {{@Primary}} hoặc {{@Qualifier}}',
    'Khi không active profile nào và cũng không có bean {{Cache}} mặc định không gắn profile, ứng dụng khởi động thất bại vì không tìm thấy bean {{Cache}} để inject',
    'Profile đứng sau cùng trong danh sách active thắng và bean của profile trước tự bị loại bỏ như một thuộc tính bị ghi đè',
    '{{@Profile("!prod")}} nghĩa là bean chỉ được tạo khi profile {{prod}} đang active',
    'Các bean gắn profile khác nhau luôn loại trừ lẫn nhau theo thiết kế nên không bao giờ cùng tồn tại trong một context'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: các profile đang active được cộng dồn — active cả hai thì cả hai bean cùng sống, active không cái nào thì không bean nào được tạo.**

### Tóm tắt
**Profile** (hồ sơ môi trường) là một nhãn cho biết ứng dụng đang chạy trong môi trường nào (dev, prod, test...). Bean gắn {{@Profile("dev")}} chỉ được đăng ký khi nhãn dev nằm trong tập hợp các nhãn đang active. Điểm cốt lõi hay bị hiểu sai: tập hợp này là một **danh sách cộng dồn**, không phải một lựa chọn độc nhất kiểu "chọn một trong nhiều". Active càng nhiều nhãn thì càng nhiều bean vượt qua cổng kiểm tra profile.

### Vì sao hai phát biểu đúng
- **Active cả dev lẫn prod**: cả hai bean Cache đều qua được cổng profile của mình và cùng được đăng ký trong context. Điểm inject đơn lẻ theo kiểu Cache lúc này có hai ứng viên ngang quyền, Spring không tự chọn được và khởi động thất bại với lỗi mơ hồ (NoUniqueBean thuộc họ lỗi không có ứng viên duy nhất). Đây là sự cố thật thường gặp khi biến môi trường bị nối hai giá trị từ hai nguồn cấu hình khác nhau, ví dụ một tầng đặt mặc định và một tầng ghi đè nửa vời.
- **Không active profile nào**: không bean Cache nào qua cổng cả, context khởi động thiếu dependency bắt buộc và fail ngay với lỗi không tìm thấy bean đủ điều kiện (NoSuchBean / UnsatisfiedDependency). Fail-fast lúc khởi động như vậy thực ra là tin tốt: thà chết ngay ở khâu dựng context còn hơn chạy nửa vời tới lúc có traffic mới lộ.

### Vì sao ba phát biểu còn lại sai
- **Profile sau thắng và loại profile trước**: sai vì nhầm với cơ chế ghi đè thuộc tính. Việc "giá trị sau ghi đè giá trị trước" chỉ áp dụng cho **cùng một property** được định nghĩa ở nhiều nơi (file cấu hình theo profile, biến môi trường...). Còn bean theo profile là chuyện đăng ký hay không đăng ký: hai nhãn cùng active thì hai bean cùng được đăng ký, không ai loại ai.
- **Dấu ! nghĩa là chỉ tạo khi prod active**: ngược nghĩa. Dấu chấm than là phủ định: {{@Profile("!prod")}} nghĩa là bean được tạo khi prod **không** active (kể cả khi không có profile nào active), thường dùng cho bean mặc định chạy trong mọi môi trường trừ prod.
- **Profile khác nhau luôn loại trừ nhau**: sai, không có cơ chế loại trừ tự động nào. Tính loại trừ chỉ là ảo giác thông thường vì ta hay active đúng một profile tại một thời điểm. hễ active hai nhãn, hai bean cùng tồn tại như mô tả ở phát biểu đầu.

> Senior tip: trong CI và lúc đóng gói container, hãy in ra danh sách profile active thực tế ngay đầu log khởi động (ví dụ một dòng log từ ApplicationReadyEvent) — phần lớn sự cố kiểu này kết thúc bằng phát hiện biến môi trường chứa hai giá trị lạ. Nếu một bean cần tồn tại ở mọi môi trường, đừng gắn profile cho nó; nếu cần một phương án dự phòng khi không có profile nào, hãy khai báo bean mặc định không gắn profile kèm {{@Primary}} thay vì trông chờ vào may rủi của biến môi trường.`
},
{
  id: 'qz-spring-093',
  topic: 'spring',
  level: 'senior',
  multi: true,
  q: 'Để tiện debug, một ứng dụng Spring Boot 3 đặt {{management.endpoints.web.exposure.include=*}} lên production và chỉ dựa vào việc các endpoint này "khó đoán đường dẫn" cùng một lớp bảo mật mỏng ở gateway. Sau rà soát bảo mật, những rủi ro nào là có thật? (Chọn 2)',
  options: [
    'Endpoint {{heapdump}} trả ảnh chụp toàn bộ bộ nhớ heap của JVM: dữ liệu nhạy cảm đang nằm trong bộ nhớ (token vừa xử lý, mật khẩu, dữ liệu khách hàng) có thể bị đọc ra, và file thường rất lớn gây tốn băng thông',
    'Endpoint {{env}} luôn in mọi property dạng văn bản gốc, kể cả mật khẩu database, nên một lần gọi là lộ toàn bộ bí mật cấu hình',
    'Vì đã include dấu sao nên ai cũng gửi được {{POST /actuator/shutdown}} và tắt ứng dụng ngay lập tức',
    '{{env}} và {{threaddump}} vẫn lộ thông tin nội bộ hữu ích cho kẻ tấn công (đường dẫn cấu hình, tên property không thuộc nhóm nhạy cảm, trạng thái và ngăn xếp của các thread) dù một số giá trị nhạy cảm đã được che đi',
    'Việc chuyển Actuator sang một cổng quản trị riêng (ví dụ {{management.server.port=9001}}) tự nó đã xác thực mọi request tới các endpoint này'
  ],
  answer: [0, 3],
  explain: `**Đáp án đúng: heapdump có thể lộ dữ liệu trong bộ nhớ, và env/threaddump lộ thông tin nội bộ — cổng riêng hay dấu sao không tự tạo ra bảo vệ nào.**

### Tóm tắt
**Actuator** là bộ công cụ chẩn đoán vận hành nhúng sẵn trong Spring Boot: health (tình trạng), env (các thuộc tính cấu hình), threaddump (trạng thái các thread), heapdump (ảnh chụp bộ nhớ heap), metrics... Theo mặc định Boot 3 chỉ phơi bày endpoint health ra HTTP; mọi endpoint còn lại tồn tại nhưng không được mở qua web cho tới khi khai báo trong {{management.endpoints.web.exposure.include}}. Nghĩa là kèm dấu sao là chủ động mở toang toàn bộ bề mặt chẩn đoán cho bất kỳ ai chạm được tới HTTP của ứng dụng, và ở mặc định này các endpoint **không tự yêu cầu đăng nhập** — lớp xác thực phải do người dùng tự cấu hình (Spring Security hoặc kiểm soát mạng).

### Vì sao hai phát biểu đúng
- **heapdump là rủi ro dữ liệu thật**: heap là vùng nhớ chứa mọi object đang sống của JVM tại thời điểm chụp. Token truy cập vừa xử lý xong, mật khẩu người dùng vừa được băm rồi giải phóng, dữ liệu khách hàng đang nằm trong các biến tạm — tất cả đều có thể còn nguyên trong ảnh chụp cho tới khi rác được thu hồi. Kẻ tấn công tải một file heapdump về là có trong tay một bản sao bộ nhớ của tiến trình, tra cứu được gần như mọi bí mật ngắn hạn. Kèm theo đó, file thường có dung lượng hàng trăm MB tới hàng GB, một lần tải là một đợt nghẽn băng thông và đĩa tự gây ra.
- **env và threaddump lộ thông tin dù đã che một phần**: Boot có che các giá trị thuộc nhóm nhạy cảm (khóa chứa các từ như password, secret, key...) bằng một chuỗi ********, nhưng phần còn lại vẫn đầy thông tin giá trị cho trinh sát: địa chỉ và schema database, đường dẫn file cấu hình, tên biến môi trường, phiên bản thư viện. Threaddump cho biết ứng dụng có những thread nào, đang kẹt ở đâu trong code, tên các thành phần nội bộ — đủ để đối thủ lập bản đồ tấn công tiếp theo. Che một vài giá trị không biến thông tin nội bộ thành vô hại.

### Vì sao ba phát biểu còn lại sai
- **env in mọi bí mật dạng gốc**: sai mức độ. Các giá trị của khóa nhạy cảm biết trước được che mặc định, nên phát biểu "mật khẩu database luôn lộ nguyên văn" là quá tay; rủi ro thật của env là thông tin cấu hình còn lại như phát biểu đúng ở trên. (Lưu ý cấu hình che này có thể bị nới lỏng nếu ai đó tự đặt lại danh sách khóa nhạy cảm quá hẹp — lý do không nên dựa vào nó làm tường bảo vệ.)
- **Ai cũng tắt được bằng shutdown**: sai vì endpoint shutdown **không được bật mặc định**; nó cần một thuộc tính bật riêng {{management.endpoint.shutdown.enabled=true}}. Include dấu sao chỉ mở những endpoint đã enabled; thiếu cờ bật đó thì POST tới shutdown tối đa nhận lỗi không khả dụng.
- **Cổng riêng tự xác thực**: sai bản chất. Đổi sang cổng quản trị riêng chỉ giảm bề mặt có thể chạm tới từ bên ngoài (ví dụ không qua gateway công cộng) chứ không thêm bất kỳ cơ chế đăng nhập nào. Ai chạm được tới cổng đó — pod lân cận bị chiếm, đường SSRF, cấu hình mạng mở nhầm — vẫn gọi các endpoint không bị chặn như thường.

> Senior tip: cấu hình production an toàn là chỉ mở đúng những gì hệ thống giám sát cần ({health} cùng các nhóm probe liveness/readiness), đặt Spring Security chặn các đường dẫn actuator bằng matcher chuyên dụng của Boot và yêu cầu quyền quản trị, đồng thời để cổng quản trị không lộ ra ngoài mạng nội bộ tin cậy. Nguyên tắc vàng: dấu sao trong exposure.include trên production giống việc treo chìa khóa cửa phòng server ngay bên ngoài cánh cửa — tiện debug bao nhiêu, rủi ro bấy nhiêu, và heapdump là thứ nguy hiểm nhất trong số đó vì nó sao chép cả bộ nhớ chứa bí mật của tiến trình.`
},
{
  id: 'qz-testing-071',
  topic: 'testing', level: 'senior',
  q: `Class {{OrderService}} xử lý thanh toán bằng cách tự tạo đối tượng trong thân method: {{new PaymentClient().charge(amount)}}. Bạn chưa được sửa code production (đang chờ refactor sang inject dependency), nhưng vẫn muốn test {{OrderService}} với client giả mà không gọi cổng thanh toán thật. Cách nào làm được ngay trong test?`,
  options: [
    'Khai báo {{@Mock PaymentClient client;}} trong test class; khi {{OrderService}} tự {{new PaymentClient()}}, nó sẽ tự nhận được mock này',
    'Dùng {{Mockito.mockConstruction(PaymentClient.class, ...)}} trong khối try-with-resources: mọi lệnh {{new PaymentClient()}} tạo ra **trong khối** sẽ nhận mock đã cấu hình, và mock tự hết hiệu lực khi đóng khối',
    'Dùng {{Mockito.mockStatic(PaymentClient.class)}} để chặn cả constructor lẫn method của class',
    'Không có cách nào ở tầng test; bắt buộc phải sửa production code sang inject {{PaymentClient}} thì mới test được'
  ],
  answer: 1,
  explain: `**Đáp án đúng: mockConstruction chặn các lệnh new được tạo trong phạm vi khối try-with-resources.**

### Vì sao đúng
{{@Mock}} chỉ thay thế đối tượng được **tiêm vào** từ bên ngoài. Ở đây {{OrderService}} tự gọi {{new PaymentClient()}} — Mockito không có "điểm tiêm" nào để chen vào, nên mock khai báo trong test class không bao giờ được dùng tới.

{{Mockito.mockConstruction(Class, initializer)}} (có từ Mockito 3.5, dùng phổ biến ở Mockito 5) giải quyết đúng điểm này: trong thời gian khối try-with-resources còn mở, Mockito chặn **constructor** của class đó ở tầng bytecode. Mọi lệnh {{new PaymentClient(...)}} chạy trong khối đều không tạo object thật mà trả về mock do bạn cấu hình:

~~~java
try (MockedConstruction<PaymentClient> mocked =
        Mockito.mockConstruction(PaymentClient.class, (mock, context) -> {
            when(mock.charge(anyInt())).thenReturn(true);
        })) {
    boolean ok = orderService.thanhToan(500000); // bên trong tự new PaymentClient()
    assertTrue(ok);
} // đóng khối: các lệnh new sau khối này trở lại hành vi thật
~~~

Initializer còn nhận {{context}} chứa đối số constructor thực tế ({{context.arguments()}}) nếu cần stub theo từng cách tạo.

### Vì sao các phương án còn lại sai
- **{{@Mock}} tự thay thế lệnh new**: sai — mock chỉ đứng ở vị trí được inject (constructor/field do container hoặc test gán). Lệnh {{new}} nằm trong tay code production, test không chạm tới được.
- **{{mockStatic}} chặn constructor**: sai — {{mockStatic}} mock các **method static**, không can thiệp vào việc tạo instance bằng {{new}}.
- **Bắt buộc sửa production**: sai như khẳng định tuyệt đối — {{mockConstruction}} tồn tại chính cho trường hợp legacy chưa refactor được. Nhưng nó là biện pháp tạm: code "tự new" vẫn khó test, khó thay thế khi chạy thật, nên hướng lâu dài vẫn là inject dependency qua constructor.

### Lưu ý thực tế
Mock chỉ có hiệu lực **trong khối** và với object được tạo **sau khi** mockConstruction khởi tạo. Đóng khối (hoặc để try-with-resources tự đóng) là bắt buộc, nếu quên sẽ rò rỉ mock sang các test sau. Đây là công cụ "chụp X-quang" cho code legacy, không phải thiết kế khuyến nghị.

> Senior tip: khi phỏng vấn được hỏi "test class tự new dependency thì làm sao", cấu trúc trả lời tốt là: (1) nêu mockConstruction dùng được ngay, (2) nói rõ giới hạn phạm vi khối, (3) kết luận refactor sang constructor injection mới là gốc rễ.`
},
{
  id: 'qz-testing-072',
  topic: 'testing', level: 'mid',
  q: `Một {{@ParameterizedTest}} có 3 invocation: hai invocation chạy nội bộ, một invocation {{external=true}} cần gọi API thật của đối tác và cần token trong biến môi trường {{PARTNER_TOKEN}}. Trên máy CI thường không có token này. Bạn muốn invocation đó **không làm đỏ suite** khi thiếu token, nhưng các invocation còn lại vẫn chạy bình thường. Cách đúng trong JUnit 5 là gì?`,
  options: [
    'Dùng {{assertTrue(token != null)}} ở đầu test: thiếu token thì test fail rõ ràng, suite đỏ để nhắc bổ sung token',
    'Gắn {{@DisabledIfEnvironmentVariable(named = "PARTNER_TOKEN", matches = ".*")}} lên cả method: thiếu token thì toàn bộ parameterized test bị tắt, kể cả các invocation nội bộ',
    'Dùng {{Assumptions.assumeTrue(!external || token != null);}} ở đầu mỗi invocation: invocation thiếu điều kiện bị **abort** riêng lẻ, các invocation khác vẫn chạy và suite không đỏ',
    'Bọc lời gọi API trong try/catch, nuốt mọi exception rồi return thầm lặng: invocation tự "xanh" dù không kiểm tra được gì'
  ],
  answer: 2,
  explain: `**Đáp án đúng: Assumptions.assumeTrue abort từng invocation riêng lẻ thay vì fail toàn bộ.**

### Vì sao đúng
JUnit 5 có hai khái niệm kết quả khác nhau mà nhiều người nhầm lẫn:

- **Failed (đỏ)**: test chạy và phát hiện sai — đây là tín hiệu thật sự cần xử lý.
- **Aborted (hủy giữa chừng)**: điều kiện tiên quyết để test có ý nghĩa đã không thỏa, nên test **dừng tại đó mà không kết luận đúng/sai**. {{Assumptions.assumeTrue(...)}} khi điều kiện sai sẽ ném {{TestAbortedException}} và JUnit ghi invocation đó là aborted, không phải failed.

Với {{@ParameterizedTest}}, mỗi bộ tham số là một invocation độc lập. Đặt {{assumeTrue}} ở đầu method với điều kiện theo tham số ({{external}}) nghĩa là: chỉ invocation cần API thật mới bị abort khi thiếu token; hai invocation nội bộ vẫn chạy trọn vẹn. Suite tổng thể không đỏ vì abort không bị tính là lỗi.

~~~java
@ParameterizedTest
@MethodSource("cases")
void kiemTra(boolean external, String muc) {
    Assumptions.assumeTrue(!external || System.getenv("PARTNER_TOKEN") != null);
    // ... phần còn lại của test
}
~~~

### Vì sao các phương án còn lại sai
- **{{assertTrue}}**: thiếu token sẽ **fail** — suite đỏ trên CI dù code không sai, đội ngũ quen dần với việc "đỏ giả" và bỏ qua cả đỏ thật. Assertion chỉ dùng khi điều kiện là **yêu cầu nghiệp vụ bắt buộc** của test.
- **{{@DisabledIfEnvironmentVariable}}**: annotation này quyết định ở tầng method/class trước khi biết tham số từng invocation. Tắt cả method nghĩa là mất luôn hai invocation nội bộ — đúng ra chúng vẫn kiểm tra được logic trên CI.
- **try/catch nuốt exception**: invocation "xanh" giả tạo — không phân biệt được "không chạy được vì thiếu token" với "chạy và pass thật", đồng thời nuốt cả lỗi thật của API client (timeout, sai định dạng) khiến bug bị che.

> Senior tip: quy tắc chọn: điều kiện là **hạ tầng bên ngoài thiếu** (token, mạng, file mẫu) không có thì dùng assumption (aborted); điều kiện là **điều code phải đảm bảo** thì dùng assertion (failed). Khi xem báo cáo CI, đếm aborted tăng bất thường cũng là tín hiệu cần xử lý, đừng để aborted bị lãng quên vĩnh viễn.`
},
{
  id: 'qz-testing-073',
  topic: 'testing', level: 'lead',
  multi: true,
  q: `Bạn bật chạy song song trong JUnit 5 bằng cấu hình {{junit.jupiter.execution.parallel.enabled=true}} để rút ngắn thời gian CI. Hai test class {{OrderWriteTest}} và {{StockWriteTest}} cùng ghi vào một database dùng chung và cùng assert trên bảng đơn hàng. Phát biểu nào **đúng**? (Chọn 2)`,
  options: [
    'Gắn {{@ResourceLock(value = "orders-db", mode = ResourceAccessMode.READ_WRITE)}} lên cả hai class (hoặc các method xung đột) sẽ ép hai phía **chạy tuần tự với nhau**, trong khi vẫn song song với các test không dùng khóa này',
    'Chỉ cần gắn khóa lên một trong hai class là đủ; class còn lại không khai báo khóa sẽ tự động né lịch chạy của class kia',
    'Mode {{READ}} (mặc định của {{@ResourceLock}}) cho phép nhiều test cùng đọc tài nguyên dùng chung song song, và chỉ bị một test ghi {{READ_WRITE}} chặn lại',
    '{{@ResourceLock}} tự động tạo schema riêng cho từng test nên dữ liệu không còn xung đột nữa'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: khóa READ_WRITE ép tuần tự hai phía cùng khai báo; mode READ cho phép đọc song song.**

### Vì sao đúng
Chạy song song đánh đổi tốc độ lấy nguy cơ tranh chấp tài nguyên: hai class cùng ghi bảng đơn hàng có thể xen kẽ nhau (một class vừa insert 5 hàng thì class kia đã đọc và assert sai số lượng). {{@ResourceLock}} là cơ chế **khóa lịch trình** của JUnit: các test khai báo cùng một tên tài nguyên (ví dụ {{orders-db}}) sẽ được điều phối theo mode:

- {{READ_WRITE}}: khóa độc chiếm — chỉ một test giữ khóa tại một thời điểm, các test khóa cùng tài nguyên phải xếp hàng tuần tự. Vẫn song song được với những test không dùng khóa này.
- {{READ}} (mặc định): khóa chia sẻ — nhiều test cùng giữ được đồng thời, nhưng một test {{READ_WRITE}} sẽ phải chờ tất cả khóa READ nhả ra.

~~~properties
# junit-platform.properties hoặc system property khi chạy test
junit.jupiter.execution.parallel.enabled=true
~~~
~~~java
@Execution(ExecutionMode.CONCURRENT)
@ResourceLock(value = "orders-db", mode = ResourceAccessMode.READ_WRITE)
class OrderWriteTest { /* ... */ }
~~~

### Vì sao các phương án còn lại sai
- **Chỉ gắn khóa một phía**: khóa là hợp đồng hai chiều. Phía không biết khóa sẽ chạy bất cứ lúc nào, phía có khóa vẫn bị chen ngang — không có cơ chế "né tự động" nào cả. Mọi test đụng tài nguyên chung bắt buộc cùng khai báo một tên khóa.
- **Tự tạo schema riêng**: {{@ResourceLock}} chỉ điều phối **thứ tự chạy**, tuyệt đối không đụng vào dữ liệu. Cả hai class vẫn ghi vào cùng một bảng và vẫn phải tự dọn dữ liệu của mình; khóa chỉ đảm bảo không assert giữa chừng khi đối thủ đang ghi.

### Lưu ý thực tế
Song song hóa không phải lúc nào cũng thắng: nếu phần lớn test cùng khóa một DB bằng READ_WRITE thì chúng vẫn tuần tự như cũ, chỉ thêm độ phức tạp. Lợi lớn nhất đến khi phần lớn test độc lập (unit test thuần) được song song, còn vài test ghi DB xếp hàng riêng. Tắt {{parallel.enabled}} thì khóa không còn tác dụng (mọi thứ vốn đã tuần tự).

> Senior tip: trước khi bật parallel cho toàn suite, hãy rà soát các tài nguyên dùng chung vô hình: cổng cố định, file tạm cùng tên, biến static, một database duy nhất. ResourceLock giải quyết tranh chấp lịch trình, nhưng test vẫn nên tự cách ly dữ liệu của mình (mỗi test tự tạo và xóa hàng riêng) để chạy lặp lại ổn định.`
},
{
  id: 'qz-testing-074',
  topic: 'testing', level: 'senior',
  q: `Service gọi chuỗi lồng nhau {{client.session().user().profile().displayName()}}, trong đó mỗi bước trung gian đều trả về một object khác. Bạn muốn stub ở điểm cuối chuỗi mà không phải tạo mock cho từng bước trung gian. Cách nào trong Mockito làm được điều này?`,
  options: [
    'Khai báo mock với {{@Mock(answer = Answers.RETURNS_DEEP_STUBS)}}: Mockito tự tạo mock con cho từng giá trị trả về trung gian, chỉ cần stub điểm cuối của chuỗi',
    'Bắt buộc viết {{thenAnswer}} tự tạo từng object trung gian bằng tay rồi gắn vào mock cha; deep stubbing không tồn tại trong Mockito',
    'Mock luôn trả về object thật do class đích tự khởi tạo bằng constructor mặc định ở mỗi bước trung gian',
    'Deep stubs chỉ dùng được khi mọi kiểu trả về trung gian đều là interface; class thường thì không stub chuỗi được'
  ],
  answer: 0,
  explain: `**Đáp án đúng: RETURNS_DEEP_STUBS tự sinh mock cho từng bước trung gian của chuỗi.**

### Vì sao đúng
Mặc định, mock Mockito chưa stub trả về "giá trị mặc định" theo kiểu: {{null}} cho object, số 0, danh sách rỗng... Với chuỗi gọi lồng nhau, bước đầu trả {{null}} thì bước hai ném NullPointerException ngay trong test — đó là lý do người mới hay than "mock trả null".

{{Answers.RETURNS_DEEP_STUBS}} đổi hành vi đó: khi một method chưa stub trả về một kiểu **mock được** (interface hoặc class không final), Mockito tự sinh một **mock con** cho lần gọi đó và dùng làm kết quả trả về, thay vì null. Nhờ vậy chuỗi nhiều tầng chạy thông suốt như object thật, và bạn chỉ cần stub điểm cuối:

~~~java
@Mock(answer = Answers.RETURNS_DEEP_STUBS)
PartnerClient client;

@Test
void hienThiTen() {
    when(client.session().user().profile().displayName()).thenReturn("Lan");
    assertEquals("Lan", service.tenHienThi());
}
~~~

Các bước trung gian không cần stub chỉ vì chúng tự trả mock con và điểm cuối bạn đã stub sẵn.

### Vì sao các phương án còn lại sai
- **Bắt buộc thenAnswer tự dựng từng tầng**: sai — viết tay được (gọn là deep stub) nhưng khẳng định "không tồn tại cách tự động" là sai; deep stubbing là tính năng chuẩn của Mockito từ lâu.
- **Trả object thật tự new**: sai — tầng trung gian là **mock con**, method nào trên đó chưa stub vẫn trả mặc định rỗng chứ không chạy code thật. Niềm tin "nó chạy code thật" sẽ làm test xanh giả khi logic thật thay đổi.
- **Chỉ interface**: sai lệch — deep stubs tạo mock cho cả class thường không final; chỉ khi kiểu trả về là final/kiểu nguyên thủy không mock được thì nó quay về giá trị mặc định rỗng tương ứng.

### Đánh đổi cần nói khi phỏng vấn
Deep stub che giấu mức độ coupling: service phụ thuộc một chuỗi 4 tầng object cho thấy API thiết kế rối, và khi cấu trúc chuỗi đổi, stub có thể lặng lẽ trả mặc định thay vì lỗi rõ ràng. Dùng được, nhưng câu trả lời Senior là dùng tiết kiệm và hướng tới làm phẳng API (DTO trả sẵn tên hiển thị) ở tầng thiết kế.

> Senior tip: nếu chuỗi lồng nhau xuất hiện dày đặc trong test, đó là mùi thiết kế (smell): dependency đang bị "lê" qua nhiều tầng. Ưu tiên refactor phía production (trả DTO đã phẳng) hơn là nhân bản deep stub khắp test suite.`
},
{
  id: 'qz-testing-075',
  topic: 'testing', level: 'mid',
  q: `Đoạn test dưới đây dùng AssertJ dạng soft assertions và không dùng extension quản lý nào của JUnit. Cả hai giá trị thực tế đều **sai** so với kỳ vọng. Khi chạy test, kết quả là gì?
~~~java
SoftAssertions softly = new SoftAssertions();
softly.assertThat(order.getTotal()).isEqualTo(1000);   // thực tế là 900
softly.assertThat(order.getStatus()).isEqualTo("PAID"); // thực tế là "PENDING"
// (hết test, không còn dòng nào khác)
~~~`,
  options: [
    'Test fail ngay tại dòng assert đầu tiên, giống assertThat thường',
    'Test fail ở cuối test vì framework tự kích hoạt kiểm tra soft assertions',
    'Test không biên dịch được vì thiếu lời gọi bắt buộc để tổng hợp lỗi',
    'Test PASS: lỗi chỉ được ghi lại trong bộ nhớ, không ai ném ra cho đến khi bạn gọi {{softly.assertAll();}}'
  ],
  answer: 3,
  explain: `**Đáp án đúng: test pass giả — soft assertions chỉ ghi lỗi, phải tự gọi assertAll() mới ném lỗi.**

### Vì sao đúng
AssertJ có hai phong cách:

- **Assert thường** {{assertThat(x).isEqualTo(y)}}: sai thì **ném AssertionError ngay lập tức**, test dừng tại dòng đó.
- **Soft assertions**: mọi kiểm tra đều bị "nuốt" lại — AssertJ ghi nhận lỗi vào danh sách nội bộ thay vì ném. Mục đích là cho phép một test kiểm tra nhiều thuộc tính và báo cáo **tất cả lỗi cùng lúc** ở cuối, thay vì chết ở lỗi đầu tiên (khác JUnit {{assertAll}} ở câu qz-testing-051: JUnit assertAll nhận các Executable và thực thi hết rồi tự ném; còn SoftAssertions của AssertJ là một đối tượng bạn cầm tay và phải tự kết thúc bằng {{assertAll()}}).

Nếu quên {{softly.assertAll();}}, danh sách lỗi nằm yên trong bộ nhớ rồi bị hủy cùng đối tượng khi test kết thúc — không dòng nào ném ra, JUnit kết luận PASS dù cả hai giá trị đều sai. Đây là một trong những bẫy "xanh giả" kinh điển khi mới dùng AssertJ.

~~~java
softly.assertThat(order.getTotal()).isEqualTo(1000);
softly.assertThat(order.getStatus()).isEqualTo("PAID");
softly.assertAll(); // thiếu dòng này = test luôn xanh
~~~

### Vì sao các phương án còn lại sai
- **Fail ngay dòng đầu**: đó là hành vi của assert thường; điểm khác biệt duy nhất của soft là **không** ném ngay.
- **Framework tự kích hoạt cuối test**: chỉ đúng khi dùng extension quản lý của AssertJ ({{@InjectSoftAssertions}} cùng JUnit 5 extension) — extension mới tự gọi assertAll sau test. Ở đây tạo tay bằng {{new SoftAssertions()}} nên không ai tự gọi thay.
- **Lỗi biên dịch**: thiếu {{assertAll()}} hoàn toàn hợp lệ về cú pháp — compiler không biết ý định của bạn, nên bẫy này đặc biệt nguy hiểm vì không có dấu hiệu nào lúc viết code.

> Senior tip: quy ước trong team: hoặc dùng extension quản lý (framework tự assertAll) hoặc đặt {{softly.assertAll();}} ở dòng cuối cùng ngay khi tạo đối tượng, đừng để đến lúc nhớ mới thêm. Khi review test thấy SoftAssertions mà không thấy assertAll trong test đó, gần như chắc chắn đó là test chết.`
},
{
  id: 'qz-testing-076',
  topic: 'testing', level: 'senior',
  multi: true,
  q: `Test tích hợp khởi động một Kafka broker bằng GenericContainer (image {{apache/kafka}}, expose cổng 9092). Test thỉnh thoảng fail trong vài giây đầu với lỗi kết nối bị từ chối, dù {{container.isRunning()}} đã trả true và cổng đã được map ra ngoài. Phát biểu nào **đúng** về wait strategy? (Chọn 2)`,
  options: [
    '{{container.isRunning()}} trả true nghĩa là broker trong container đã sẵn sàng nhận produce/consume',
    'Đặt {{.waitingFor(Wait.forLogMessage(".*\\\\[KafkaServer.*started.*", 1))}} để chờ đúng dòng log broker đã khởi động xong thay vì chờ cổng mở',
    'Cách sửa chuẩn là thêm {{Thread.sleep(5000)}} ngay sau khi start container trong mọi test',
    '{{Wait.forListeningPort()}} (mặc định của GenericContainer) chỉ chứng minh cổng exposed đã nhận kết nối được ở tầng socket, không chứng minh tiến trình bên trong đã sẵn sàng nghiệp vụ'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: chờ theo log sẵn sàng của ứng dụng, và hiểu đúng giới hạn của việc chờ cổng.**

### Vì sao đúng
Testcontainers dùng khái niệm **wait strategy** (chiến lược chờ): quy tắc quyết định khi nào {{start()}} được coi là "xong" và test được phép chạy tiếp. Mặc định với GenericContainer, chiến lược chờ cổng ({{Wait.forListeningPort()}}) chỉ khẳng định: cổng đã được Docker map ra máy host và socket chấp nhận kết nối. Nhưng một broker Kafka vừa khởi động tiến trình vẫn đang format thư mục log, nạp segment, bầu cử controller... — cổng có thể nghe được trong khi broker chưa xử lý được request hợp lệ. Đó là gốc rễ của lỗi "kết nối bị từ chối/không sẵn sàng" chỉ xuất hiện ngắt quãng ở vài giây đầu, nhất là trên CI máy yếu.

{{Wait.forLogMessage}} chờ một dòng log **xác định** do chính ứng dụng ghi khi đã sẵn sàng, ví dụ dòng {{[KafkaServer id=0] started}} của broker:

~~~java
GenericContainer<?> kafka = new GenericContainer<>("apache/kafka:3.8.0")
    .withExposedPorts(9092)
    .waitingFor(Wait.forLogMessage(".*\\\\[KafkaServer.*started.*", 1));
~~~

Chờ theo tín hiệu nghiệp vụ thì nhanh khi máy nhanh và đủ lâu khi máy chậm, thay vì đánh cược bằng một mốc giây cố định.

### Vì sao các phương án còn lại sai
- **isRunning() là đã sẵn sàng**: sai — {{isRunning()}} chỉ hỏi Docker "tiến trình container còn sống không". Tiến trình sống khác với ứng dụng trong container đã qua giai đoạn khởi tạo.
- **Thread.sleep(5000) là sửa chuẩn**: sai — ngủ cố định hoặc là thừa 5 giây ở mọi lần chạy khi máy nhanh, hoặc vẫn thiếu khi CI chậm hơn 5 giây. Nó biến lỗi race thành lỗi đánh cược thời gian, test vẫn flaky ở môi trường khác.

### Lưu ý thực tế
Khi dùng các module chuyên dụng (ví dụ {{KafkaContainer}} của Testcontainers), module đã tự đặt wait strategy phù hợp cho broker; bài toán chờ-log chủ yếu gặp với GenericContainer tự đóng gói image và tự cấu hình {{KAFKA_ADVERTISED_LISTENERS}} thủ công.

> Senior tip: nguyên tắc chung cho mọi container: hỏi "tín hiệu nào chứng minh **ứng dụng** sẵn sàng", không hỏi "cổng đã mở chưa". Với HTTP dùng {{Wait.forHttp(...)}}, với log dùng {{forLogMessage}}, và chỉ khi không có tín hiệu nào khác mới dựa vào cổng.`
},
{
  id: 'qz-testing-077',
  level: 'senior',
  topic: 'testing',
  q: `Một repository được viết thuần SQL bằng {{JdbcTemplate}} và {{NamedParameterJdbcTemplate}}, không có JPA entity nào trong dự án. Bạn muốn viết test slice cho repository này thật nhanh, không nạp JPA, không nạp web layer. Lựa chọn phù hợp nhất là gì?`,
  options: [
    'Dùng {{@DataJpaTest}} vì chỉ slice này mới cung cấp bean {{JdbcTemplate}}',
    'Dùng {{@JdbcTest}}: slice chỉ bật auto-configuration JDBC (DataSource, {{JdbcTemplate}}, giao dịch), rollback mặc định như {{@DataJpaTest}}; khi dùng Testcontainers phải đặt {{@AutoConfigureTestDatabase(replace = Replace.NONE)}}',
    'Dùng {{@JsonTest}} để kiểm tra dữ liệu trả về dạng JSON từ repository',
    'Bắt buộc dùng {{@SpringBootTest}} đầy đủ vì repository JDBC luôn cần toàn bộ context ứng dụng'
  ],
  answer: 1,
  explain: `**Đáp án đúng: @JdbcTest là slice chuyên dụng cho tầng JDBC, cùng cơ chế rollback và Replace với DataJpaTest.**

### Vì sao đúng
Spring Boot cung cấp một **test slice** (lát cắt kiểm thử — chỉ nạp phần cấu hình liên quan đúng tầng đang test) cho từng công nghệ. {{@JdbcTest}} sinh ra cho {{JdbcTemplate}} đúng vai trò mà {{@DataJpaTest}} (câu qz-testing-039) làm với JPA:

- Chỉ bật auto-configuration JDBC: {{DataSourceAutoConfiguration}}, bean {{JdbcTemplate}} / {{NamedParameterJdbcTemplate}} và hạ tầng giao dịch. Không nạp JPA, không web, không service của bạn.
- Mặc định mỗi test chạy trong transaction và **rollback** khi xong, nên dữ liệu test không làm bẩn nhau — giống hệt cách {{@DataJpaTest}} hoạt động.
- Khi cắm Testcontainers làm DataSource, phải khai báo {{@AutoConfigureTestDatabase(replace = Replace.NONE)}} để Spring không thay DataSource của container bằng database nhúng tự sinh — cùng một chốt chặn như với JPA.

Nhờ đúng slice, test chỉ mất thời gian dựng vài bean JDBC thay vì toàn bộ ứng dụng, và lỗi khởi tạo của service/web không liên quan sẽ không làm test đỏ oan.

### Vì sao các phương án còn lại sai
- **{{@DataJpaTest}} mới có JdbcTemplate**: sai — {{@DataJpaTest}} là slice của JPA (entity, repository, EntityManager); kéo nó vào cho code JDBC thuần vừa thừa JPA vừa không đúng trọng tâm cấu hình. {{JdbcTemplate}} có slice riêng là {{@JdbcTest}}.
- **{{@JsonTest}}**: slice cho Jackson (JSON), không nạp DataSource hay JdbcTemplate nào cả — không liên quan repository SQL.
- **Bắt buộc {{@SpringBootTest}}**: sai như khẳng định tuyệt đối — {{@SpringBootTest}} chạy được nhưng nạp toàn bộ context (mọi service, web layer...), chậm và lẫn các lỗi khởi tạo không thuộc phạm vi test repository. Đúng triết lý slice là chỉ nạp đúng tầng cần kiểm.

> Senior tip: khi chọn slice, tự hỏi "test này chạm vào ranh giới công nghệ nào?" — JSON thì {{@JsonTest}}, JPA thì {{@DataJpaTest}}, JDBC thuần thì {{@JdbcTest}}, web thì {{@WebMvcTest}}. Chọn đúng slice là cách rẻ nhất để suite nhanh mà vẫn dùng hạ tầng thật ở đúng tầng đó.`
},
{
  id: 'qz-testing-078',
  topic: 'testing', level: 'lead',
  q: `Báo cáo JaCoCo của dự án báo tổng độ bao phủ dòng (line coverage) đạt 91%, nhưng khi mở riêng package {{com.shop.payment}} thì độ bao phủ nhánh (branch coverage) chỉ 38%: nhiều nhánh xử lý lỗi thanh toán (thẻ bị từ chối, timeout cổng thanh toán, trừ tiền trùng) chưa có test nào chạm tới. Phần lớn các package còn lại là DTO và class Lombok sinh sẵn getter/setter/equals. Đội ngũ đang bàn đặt "cổng chất lượng" (quality gate) trong CI. Cách chỉnh nào đúng nhất?`,
  options: [
    'Nâng ngưỡng line coverage toàn dự án lên 95% và chặn merge nếu không đạt, bất kể package nào',
    'Bỏ mọi ngưỡng độ bao phủ vì metrics gây nhiễu, chỉ dựa vào review tay của đồng đội',
    'Đặt ngưỡng **branch coverage riêng theo package lõi** (payment, pricing...) trên báo cáo JaCoCo từng package, loại trừ code sinh tự động khỏi mẫu số, và giữ line coverage toàn cục chỉ làm chỉ số tham chiếu',
    'Chỉ theo dõi instruction coverage tổng tăng/giảm theo tuần là đủ để kết luận phần lõi đã an toàn'
  ],
  answer: 2,
  explain: `**Đáp án đúng: cổng theo branch coverage từng package lõi, loại code sinh tự động khỏi mẫu số.**

### Vì sao đúng
Con số 91% toàn cục là **trung bình cộng bị đánh lừa** theo hai cách chồng lên nhau:

1. **Line coverage giấu nhánh**: một dòng {{if (status == REJECTED)}} được tính là "đã phủ" chỉ cần chạy qua một lần, kể cả khi nhánh xử lý từ chối tiền chưa bao giờ được thực thi (đây chính là khoảng trống ở câu qz-testing-028). Tiền chỉ mất ở các nhánh lỗi — đúng chỗ branch coverage đo.
2. **Code sinh tự động thổi phồng mẫu số**: DTO và {{@Data}}/{{@Builder}} của Lombok sinh ra lượng lớn bytecode getter/setter/equals/hashCode được tính đã phủ "mặc định", kéo trung bình toàn cục lên cao trong khi package payment mỏng đi không ai thấy.

Cách chỉnh đúng là đổi đơn vị đo: đặt ngưỡng branch coverage **cho từng package nghiệp vụ lõi** (payment, pricing, tính thuế...) dựa trên báo cáo JaCoCo tách theo package, đồng thời cấu hình loại trừ code sinh tự động (class {{*DTO}} thuần dữ liệu, code generated) khỏi phép tính. Khi đó ngưỡng thực sự chặn được tình trạng "tổng xanh, lõi rỗng", và các team không bị ép chạy đua viết test cho getter.

### Vì sao các phương án còn lại sai
- **Nâng line toàn cục lên 95%**: làm trầm trọng động cơ sai — cách nhanh nhất để đạt 95% là viết test gọi getter/equals của DTO cho đủ số, trong khi nhánh lỗi thanh toán vẫn trống. Ngưỡng toàn cục càng cao càng khuyến khích test vô nghĩa.
- **Bỏ mọi ngưỡng**: cực đoan ngược lại — bỏ luôn tín hiệu cảnh báo sớm. Vấn đề không nằm ở việc đo, mà ở việc đo sai đơn vị (toàn cục, theo dòng) thay vì đúng chỗ rủi ro (package lõi, theo nhánh).
- **Chỉ nhìn instruction coverage tổng**: độ bao phủ lệnh (instruction) là hạt thô hơn cả line, bị code sinh tự động chi phối tương tự và vẫn là con số toàn cục trung bình — không nhìn thấy package payment đang rỗng nhánh.

### Lưu ý thực tế
Branch coverage vẫn chưa phải "chất lượng test": test có thể chạy qua nhánh mà assert sai. Với package lõi, bổ sung mutation testing có chọn lọc (như PIT ở câu qz-testing-005) mới đo được assert có bắt được biến đổi logic hay không — nhưng mutation chạy chậm nên đặt cho vài package lõi, không đặt toàn dự án.

> Senior tip: khi được hỏi "dự án cần bao nhiêu coverage", trả lời theo rủi ro thay vì một con số: ngưỡng branch cho các package chạm tiền/dữ liệu quan trọng, loại code sinh tự động khỏi mẫu số, và trình bày bằng ví dụ cụ thể (91% tổng nhưng 38% nhánh ở payment) cho thấy vì sao con số toàn cục không nói lên độ an toàn.`
},
{
  id: 'qz-testing-079',
  topic: 'testing', level: 'mid',
  q: `Một dev đặt {{spring.datasource.url=jdbc:tc:postgresql:16-alpine:///shop}} trong cấu hình test và không khai báo container nào bằng code Java. Test nổ ngay khi khởi động datasource. Nguyên nhân phổ biến nhất và cách sửa đúng là gì?`,
  options: [
    'Thiếu module JDBC và module container PostgreSQL của Testcontainers trên classpath test: cần thêm {{org.testcontainers:jdbc}} và {{org.testcontainers:postgresql}} (scope test); chưa có chúng thì driver {{jdbc:tc:}} không tồn tại để mở container',
    '{{jdbc:tc:}} tự tải toàn bộ dependency cần thiết về classpath ngay trong lần chạy đầu tiên nên không phải khai báo gì thêm',
    '{{jdbc:tc:}} chỉ hỗ trợ database nhúng H2, PostgreSQL không dùng được cú pháp này',
    'Phải khai báo thêm một field {{@Container PostgreSQLContainer}} thì {{spring.datasource.url}} dạng {{jdbc:tc:}} mới có container để trỏ tới'
  ],
  answer: 0,
  explain: `**Đáp án đúng: jdbc:tc cần module jdbc và module database tương ứng trên classpath; starter-test không chứa sẵn.**

### Vì sao đúng
{{jdbc:tc:postgresql:16-alpine:///shop}} là cú pháp **JDBC URL của Testcontainers** (JDBC support): thay vì bạn tự viết code mở container, driver JDBC đặc biệt này nhận URL, tự khởi động một container PostgreSQL từ image chỉ định, rewrite URL thành kết nối thật kiểu {{jdbc:postgresql://localhost:<cổng-ngẫu-nhiên>/shop}} rồi trả connection cho ứng dụng. Phần sau dấu {{:///}} là tên database, tương tự cấu trúc URL Postgres thông thường.

Để driver đó tồn tại, classpath test phải có hai module:

- {{org.testcontainers:jdbc}}: chứa driver {{jdbc:tc:}} và cơ chế rewrite URL.
- {{org.testcontainers:postgresql}}: chứa định nghĩa container PostgreSQL mà driver khởi tạo theo image được ghi trong URL.

Chỉ có {{spring-boot-starter-test}} thì chưa có hai module này (module theo từng loại database luôn phải khai báo riêng), nên datasource khởi động thất bại trước cả khi có container nào được mở — lỗi thường là không tìm thấy driver/URL không được hiểu.

### Vì sao các phương án còn lại sai
- **Tự tải dependency lúc chạy**: sai — JVM không có cơ chế tự chèn thêm thư viện vào classpath khi chạy test; thiếu jar là thiếu, không có lần chạy đầu tiên nào tự bổ sung.
- **Chỉ hỗ trợ H2**: sai — H2 nhúng chạy trong tiến trình chứ không cần container; chính jdbc:tc sinh ra để mở container **PostgreSQL/MySQL/Oracle...** thật theo image trong URL, mỗi loại database cần module container tương ứng.
- **Phải khai báo {{@Container}} kèm theo**: sai mục đích — ưu điểm của jdbc:tc là container được quản lý hoàn toàn qua URL, không cần field Java nào.{{@Container}} + {{@ServiceConnection}} (câu qz-testing-065) là cách viết code tường minh thay thế, hai cách dùng riêng lẻ chứ không phải bổ sung cho nhau.

### Lưu ý thực tế
Mỗi URL jdbc:tc khác nhau thường mở container riêng, nên jdbc:tc hợp cho ít test cần DB thật; dự án nhiều test class thường chuyển sang {{@ServiceConnection}} với container dùng chung để khỏi mở lại DB liên tục. Trong các slice như {{@DataJpaTest}} muốn giữ DataSource của container/jdbc:tc thì vẫn nhớ chốt {{@AutoConfigureTestDatabase(replace = Replace.NONE)}} như câu qz-testing-039.

> Senior tip: khi gặp lỗi khởi động datasource với jdbc:tc, kiểm tra theo thứ tự: (1) đã có module jdbc chưa, (2) đã có module đúng loại database chưa, (3) image trong URL có tồn tại không. Ba câu hỏi này phủ gần hết nguyên nhân thay vì mò trong stack trace.`
},
{
  id: 'qz-testing-080',
  topic: 'testing', level: 'senior',
  q: `Trong buổi review, một đồng đội bảo: "Test {{@DataJpaTest}} dùng PostgreSQL của Testcontainers này là unit test, vì nó chỉ kiểm đúng một repository và không hề gọi qua HTTP." Test có cài đặt Flyway và chạy khoảng 1,8 giây mỗi test. Nhận định đúng là gì?`,
  options: [
    'Đúng là unit test, vì tiêu chí phân loại là số class được kiểm tra trong một test',
    'Đúng là unit test, vì không đi qua HTTP/controller thì test vẫn nằm trong một tiến trình',
    'Đó là test đầu-cuối (end-to-end) vì có dùng Docker trong quá trình chạy',
    'Đó là integration test: nó chạm tới một tiến trình ngoài (PostgreSQL thật trong container qua JDBC) và khởi tạo hạ tầng thật; phân loại theo ranh giới tiến trình, không theo số class hay việc có HTTP hay không'
  ],
  answer: 3,
  explain: `**Đáp án đúng: DataJpaTest với Testcontainers là integration test vì vượt ranh giới tiến trình.**

### Vì sao đúng
Định nghĩa thực dụng của {{unit test}} trong test pyramid: test chạy **trong cùng một tiến trình**, không chạm I/O ra bên ngoài, chỉ dùng dữ liệu trong bộ nhớ — nhờ vậy chạy trong vài mili giây, xác định và debug dễ. {{@DataJpaTest}} cộng Testcontainers phá vỡ cả hai điều kiện đó: mỗi test mở kết nối JDBC qua socket tới một **PostgreSQL thật đang chạy trong container riêng** (một tiến trình khác, thậm chí một máy ảo khác), lại còn chạy Flyway để dựng schema. Con số 1,8 giây mỗi test tự nó đã tố cáo: 200 test như vậy tốn khoảng 6 phút (200 × 1,8 giây = 360 giây) — không một unit test thuần nào có chi phí đó.

Hệ quả thực tế của việc phân loại đúng tầng: test này thuộc **tầng integration** của kim tự tháp — giữ số lượng ít hơn unit test, tập trung vào những gì chỉ DB thật mới chứng minh được (như câu qz-testing-001 về khác biệt PostgreSQL thật với H2), và được xếp vào giai đoạn integration trong CI thay vì chặn vòng lặp phản hồi nhanh của developer.

### Vì sao các phương án còn lại sai
- **Theo số class được kiểm**: sai tiêu chí — một test kiểm tra một class nhưng cần cả database thật vẫn là integration; ngược lại một test kiểm tra nhiều class thuần túy trong bộ nhớ vẫn là unit. Kim tự tháp phân loại theo **chi phí và ranh giới cách ly**, không đếm class.
- **Không HTTP là cùng tiến trình**: sai — ranh giới tiến trình nằm ở JDBC/socket tới container, không nằm ở HTTP. Controller chỉ là một ranh giới tiềm năng trong nhiều ranh giới (DB, broker, HTTP client...); vượt bất kỳ ranh giới nào ra tiến trình ngoài đều là integration.
- **End-to-end vì có Docker**: sai — end-to-end là đi từ ranh giới ngoài nhất của hệ thống (qua API/UI) xuyên suốt mọi tầng tới dữ liệu. Test này dừng ở tầng persistence và kiểm tra trực tiếp repository, thuộc integration chứ không phải đầu-cuối.

> Senior tip: khi bị hỏi "test này là unit hay integration", trả lời bằng ranh giới tiến trình: "có gọi ra một tiến trình ngoài Chương trình đang chạy (DB, broker, service khác) không?" Có là integration, không là unit. Cách phân loại này cũng quyết định tốc độ kỳ vọng và vị trí của test trong pipeline CI.`
},
);



