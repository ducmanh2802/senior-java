// Màn chơi thật (AGENTS.md mục 19): steps cho track spring. Chỉ THÊM object vào push(...); id step-spring-NNN tăng dần.
(window.LESSON_STEPS = window.LESSON_STEPS || []).push(
{
  id: 'step-spring-001',
  lesson: 'lesson-spring-001',
  heading: 'Singleton và đồ thị phụ thuộc',
  type: 'predict',
  prompt: 'Đoán output của chương trình mô phỏng hai bean cùng nhận một dependency do container tạo sẵn.',
  code: 'class Repo { static int created; Repo() { created++; } }\nclass Service {\n  final Repo repo;\n  Service(Repo repo) { this.repo = repo; }\n}\npublic class Main {\n  public static void main(String[] args) {\n    Repo repo = new Repo();\n    Service s1 = new Service(repo);\n    Service s2 = new Service(repo);\n    System.out.println(Repo.created + " " + (s1.repo == s2.repo));\n  }\n}',
  options: ['1 true', '2 true', '1 false', '2 false'],
  answer: 0,
  explain: '**Vì sao:** chương trình chỉ gọi {{new Repo()}} một lần rồi truyền cùng tham chiếu {{repo}} vào cả hai {{Service}}. Vì vậy bộ đếm {{Repo.created}} bằng 1, và phép so sánh tham chiếu {{s1.repo == s2.repo}} cho true. Đây chính là điều container làm với bean singleton: tạo một lần, lưu vào registry, rồi đưa đúng instance đó cho mọi nơi cần inject.\n\nPhương án "2 true" sai vì {{Repo}} chỉ được khởi tạo một lần; "1 false" và "2 false" sai vì cả hai service nhận cùng một tham chiếu chứ không phải hai object {{Repo}} khác nhau. Nếu mỗi lần tạo service lại {{new Repo()}} thì mới có hai instance khác nhau.'
},
{
  id: 'step-spring-002',
  lesson: 'lesson-spring-001',
  heading: 'Cơ chế từng bước',
  type: 'order',
  prompt: 'Sắp xếp lại các bước khi container khởi động và tạo bean {{OrderService}} phụ thuộc {{OrderRepository}}.',
  lines: [
    'Đọc metadata từ component scan và ghi bean definition; chưa tạo instance nào',
    'Chọn constructor dùng để inject; với một constructor thì không cần @Autowired',
    'Tìm bean khớp kiểu OrderRepository cho tham số constructor',
    'Tạo OrderRepository trước, rồi gọi new OrderService(repo)',
    'Lưu instance OrderService vào registry của ApplicationContext',
    'Các lần inject sau nhận đúng instance đã lưu trong registry'
  ],
  explain: 'Thứ tự đúng đi từ khai báo tới tạo instance rồi tới tái sử dụng: đọc bean definition → chọn constructor → resolve dependency → tạo dependency trước rồi tạo bean phụ thuộc → lưu vào registry → trả lại cùng instance cho lần sau. Không thể tạo {{OrderService}} trước {{OrderRepository}} vì constructor cần tham số kiểu {{OrderRepository}}; và chưa có definition thì container không biết phải tạo class nào.'
},
{
  id: 'step-spring-003',
  lesson: 'lesson-spring-001',
  heading: 'DI và constructor injection',
  type: 'blank',
  prompt: 'Điền đoạn code để tự thực hiện constructor injection: truyền dependency từ ngoài vào thay vì để service tự new.',
  code: 'interface OrderRepository {}\nclass JdbcOrderRepository implements OrderRepository {}\nclass OrderService {\n  private final OrderRepository repository;\n  OrderService(OrderRepository repository) { this.repository = repository; }\n}\npublic class Main {\n  public static void main(String[] args) {\n    OrderRepository repo = new JdbcOrderRepository();\n    OrderService svc = ___;\n    System.out.println(svc != null);\n  }\n}',
  blanks: [['new OrderService(repo)']],
  explain: '**Vì sao:** constructor của {{OrderService}} nhận một {{OrderRepository}}, nên phải truyền {{repo}} vào: {{new OrderService(repo)}}. Chương trình in ra true. Đây là DI bằng tay: nơi tạo object quyết định dependency nào được dùng, còn {{OrderService}} không biết và không cần biết implementation cụ thể. Khi dùng Spring, container làm đúng việc này thay bạn: nó tìm bean kiểu {{OrderRepository}} rồi gọi constructor với bean đó.'
},
{
  id: 'step-spring-004',
  lesson: 'lesson-spring-002',
  heading: 'JDK dynamic proxy',
  type: 'predict',
  prompt: 'Đoán output của JDK dynamic proxy bọc một object theo interface {{Greeter}}.',
  code: 'import java.lang.reflect.*;\ninterface Greeter { String hello(String n); }\npublic class Main {\n  public static void main(String[] args) {\n    Greeter target = n -> "hi " + n;\n    Greeter proxy = (Greeter) Proxy.newProxyInstance(\n        Greeter.class.getClassLoader(),\n        new Class<?>[] { Greeter.class },\n        (p, m, a) -> "[" + m.invoke(target, a) + "]");\n    System.out.println(proxy.hello("An"));\n  }\n}',
  options: ['hi An', '[hi An]', 'null', 'Ném ClassCastException'],
  answer: 1,
  explain: '**Vì sao:** {{Proxy.newProxyInstance}} tạo một lớp proxy triển khai interface {{Greeter}}. Khi gọi {{proxy.hello("An")}}, lời gọi không đi thẳng vào {{target}} mà vào {{InvocationHandler}}: handler gọi {{m.invoke(target, a)}} nhận về "hi An", rồi bọc thêm cặp ngoặc vuông thành "[hi An]". Đây là bản chất của proxy: đứng giữa caller và target để chèn hành vi (logging, transaction...).\n\nPhương án "hi An" sai vì bỏ qua phần bọc của handler; "null" sai vì handler trả về chuỗi có nội dung; "Ném ClassCastException" sai vì proxy được tạo với interface {{Greeter.class}} nên cast và gọi method đều hợp lệ.'
},
{
  id: 'step-spring-005',
  lesson: 'lesson-spring-002',
  heading: 'Cơ chế từng bước',
  type: 'order',
  prompt: 'Sắp xếp lại các bước Spring bọc một bean bằng AOP proxy và đưa proxy vào sử dụng.',
  lines: [
    'Spring tạo target OrderService thật bằng constructor injection',
    'Tạo proxy bọc target: JDK proxy qua interface hoặc CGLIB sinh lớp con',
    'Đăng ký proxy vào ApplicationContext thay cho target',
    'Bean khác inject OrderService sẽ nhận tham chiếu tới proxy',
    'Caller gọi method: proxy chạy advice trước rồi mới gọi method trên target'
  ],
  explain: 'Thứ tự đúng: tạo target → tạo proxy bọc target → đăng ký proxy làm bean → bean khác nhận proxy qua injection → khi gọi method thì lời gọi đi vào proxy, advice chạy, proxy mới chuyển tiếp sang target. Điểm mấu chốt là context và bean khác chỉ giữ proxy, không giữ target thật. Vì vậy lời gọi từ bean khác qua proxy mới kích hoạt được advice; lời gọi nội bộ {{this.other()}} bên trong target thì không đi qua proxy.'
},
{
  id: 'step-spring-006',
  lesson: 'lesson-spring-002',
  heading: 'JDK dynamic proxy',
  type: 'tapline',
  prompt: 'Chương trình biên dịch được nhưng ném lỗi khi chạy. Tìm dòng gây lỗi.',
  code: 'import java.lang.reflect.*;\ninterface Greeter { String hello(String n); }\npublic class Main {\n  public static void main(String[] args) {\n    Greeter target = n -> "hi " + n;\n    Greeter proxy = (Greeter) Proxy.newProxyInstance(\n        Main.class.getClassLoader(), new Class<?>[] {}, (p, m, a) -> m.invoke(target, a));\n    System.out.println(proxy.hello("An"));\n  }\n}',
  bad: [6],
  explain: '**Dòng 6 là dòng sai:** mảng interface truyền vào {{Proxy.newProxyInstance}} đang rỗng ({{new Class<?>[] {}}}). JDK dynamic proxy chỉ tạo được lớp triển khai các interface có trong mảng; mảng rỗng nghĩa là proxy không triển khai {{Greeter}}, nên cast {{(Greeter)}} ném {{ClassCastException}} ngay tại dòng 6 (lớp proxy tên kiểu {{jdk.proxy1.$Proxy0}} không phải là {{Greeter}}). Sửa thành {{new Class<?>[] { Greeter.class }}} thì proxy triển khai đúng interface, chương trình in "hi An". Đây cũng là lý do Spring dùng JDK proxy chỉ khi bean có interface; bean không có interface phải dùng CGLIB sinh lớp con.'
},
{
  id: 'step-spring-007',
  lesson: 'lesson-spring-003',
  heading: 'Lỗi hay gặp trên production',
  type: 'predict',
  prompt: 'Đoán output mô phỏng transaction T1 bị inner REQUIRED đánh dấu rollback-only, còn outer bắt và nuốt exception.',
  code: 'class Tx {\n  boolean rollbackOnly = false;\n  void commit() {\n    if (rollbackOnly) { System.out.println("UnexpectedRollbackException"); return; }\n    System.out.println("commit");\n  }\n}\npublic class Main {\n  public static void main(String[] args) {\n    Tx t1 = new Tx();\n    try {\n      t1.rollbackOnly = true;\n      throw new RuntimeException("inner");\n    } catch (RuntimeException e) {\n    }\n    t1.commit();\n  }\n}',
  options: ['commit', 'Rollback xong im lặng', 'UnexpectedRollbackException', 'IllegalStateException'],
  answer: 2,
  explain: '**Vì sao:** khi inner REQUIRED ném {{RuntimeException}}, interceptor của inner đánh dấu transaction T1 là rollback-only. Outer bắt exception và không ném tiếp, nhưng cờ rollback-only vẫn còn. Lúc outer gọi commit, interceptor thấy cờ này nên rollback toàn bộ T1 và ném {{UnexpectedRollbackException}} — chương trình in đúng chuỗi đó.\n\nPhương án "commit" sai vì bắt exception trong code outer không xóa được cờ rollback-only; "Rollback xong im lặng" sai vì Spring không im lặng mà báo lỗi cho caller biết dữ liệu đã bị rollback; "IllegalStateException" sai vì exception chuẩn được ném là {{UnexpectedRollbackException}}. Cách sửa đúng là không nuốt exception từ inner REQUIRED, hoặc dùng {{REQUIRES_NEW}} nếu muốn inner độc lập.'
},
{
  id: 'step-spring-008',
  lesson: 'lesson-spring-003',
  heading: 'Cơ chế từng bước',
  type: 'order',
  prompt: 'Sắp xếp lại các bước khi một method {{@Transactional}} được gọi qua proxy.',
  lines: [
    'Proxy chặn lời gọi; TransactionInterceptor đọc propagation, rollbackFor từ annotation',
    'getTransaction() dùng lại transaction đang có nếu REQUIRED, hoặc tạo mới',
    'Interceptor gọi target method; code nghiệp vụ chạy trên object thật',
    'Method trả về bình thường: interceptor gọi commit (JPA flush đẩy SQL xuống DB)',
    'Method ném exception: interceptor so rule để quyết định rollback hay commit',
    'Trả connection về pool; nếu có transaction bị suspend thì resume lại'
  ],
  explain: 'Thứ tự đúng là: chặn lời gọi và đọc metadata → lấy hoặc tạo transaction theo propagation → chạy target method → kết thúc bằng commit hoặc quyết định rollback theo exception → dọn dẹp connection và resume transaction ngoài. Commit/rollback phải xảy ra sau khi target chạy xong vì chỉ lúc đó mới biết method thành công hay ném exception. Với JPA, commit còn là lúc flush thật sự ghi SQL xuống DB, nên lỗi constraint có thể xuất hiện ở bước commit chứ không phải lúc {{save()}}.'
},
{
  id: 'step-spring-009',
  lesson: 'lesson-spring-003',
  heading: 'Transaction boundary',
  type: 'blank',
  prompt: 'Điền giá trị autoCommit mà transaction manager đặt cho Connection khi mở transaction.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    boolean autoCommit = true;\n    autoCommit = ___;\n    System.out.println(autoCommit);\n  }\n}',
  blanks: [['false']],
  explain: '**Vì sao:** mặc định JDBC Connection có {{autoCommit = true}}, tức mỗi câu lệnh tự commit ngay. Khi mở transaction, transaction manager lấy connection từ pool và đặt {{autoCommit = false}} để gom nhiều lệnh SQL thành một đơn vị; đến cuối method nó gọi {{commit()}} hoặc {{rollback()}}, rồi trả connection về pool (và reset lại trạng thái). Nếu để {{true}} thì lệnh đầu tiên đã commit ngay và rollback không thể hủy các lệnh trước đó. Chương trình in false.'
},
{
  id: 'step-spring-010',
  lesson: 'lesson-spring-004',
  heading: 'Cơ chế từng bước',
  type: 'order',
  prompt: 'Sắp xếp đúng thứ tự vòng đời khởi tạo của một singleton bean.',
  lines: [
    'Gọi constructor tạo instance (constructor injection xảy ra ở đây)',
    'Inject dependency vào field hoặc setter có @Autowired',
    'Gọi Aware callback như BeanNameAware, ApplicationContextAware',
    'BeanPostProcessor postProcessBeforeInitialization chạy @PostConstruct',
    'Gọi InitializingBean.afterPropertiesSet rồi init-method khai báo ở @Bean',
    'BeanPostProcessor postProcessAfterInitialization bọc bean bằng AOP proxy',
    'Bean sẵn sàng; proxy được đăng ký và inject cho bean khác'
  ],
  explain: 'Thứ tự đúng: constructor → inject field/setter → Aware → postProcessBeforeInitialization (@PostConstruct) → InitializingBean/init-method → postProcessAfterInitialization (bọc proxy) → sẵn sàng. Hai điểm dễ nhầm: {{@PostConstruct}} chạy trước khi proxy được bọc, nên gọi method {{@Transactional}} từ trong {{@PostConstruct}} là self-call trên target chưa có proxy và transaction không mở; còn destroy khi tắt app chạy ngược lại: {{@PreDestroy}} → {{DisposableBean.destroy()}} → destroy-method.'
},
{
  id: 'step-spring-011',
  lesson: 'lesson-spring-004',
  heading: 'Thứ tự và dependency',
  type: 'predict',
  prompt: 'Đoán output mô phỏng thứ tự tạo và hủy bean khi A phụ thuộc B (B phải có trước, khi tắt thì A hủy trước).',
  code: 'class Bean {\n  Bean(String name, StringBuilder log) { log.append("init:").append(name).append(" "); }\n  void destroy(String name, StringBuilder log) { log.append("destroy:").append(name).append(" "); }\n}\npublic class Main {\n  public static void main(String[] args) {\n    StringBuilder log = new StringBuilder();\n    Bean b = new Bean("B", log);\n    Bean a = new Bean("A", log);\n    a.destroy("A", log);\n    b.destroy("B", log);\n    System.out.println(log.toString().trim());\n  }\n}',
  options: ['init:A init:B destroy:A destroy:B', 'init:B init:A destroy:B destroy:A', 'init:B init:A', 'init:B init:A destroy:A destroy:B'],
  answer: 3,
  explain: '**Vì sao:** vì A phụ thuộc B nên B được tạo trước, sau đó mới tạo A: log có {{init:B init:A}}. Khi tắt context, Spring hủy theo thứ tự ngược đồ thị phụ thuộc để consumer (A) giải phóng trước khi dependency (B) bị đóng: {{destroy:A destroy:B}}. Kết quả là "init:B init:A destroy:A destroy:B".\n\nPhương án "init:A init:B destroy:A destroy:B" sai vì tạo A trước B trong khi A cần B; "init:B init:A destroy:B destroy:A" sai vì hủy dependency B trước khi A dùng xong; "init:B init:A" thiếu phần destroy. Quy tắc nhớ: khởi tạo đi xuôi theo phụ thuộc, hủy đi ngược lại.'
},
{
  id: 'step-spring-012',
  lesson: 'lesson-spring-004',
  heading: 'Lifecycle cơ bản',
  type: 'blank',
  prompt: 'Điền tên annotation đánh dấu callback chạy sau khi dependency được inject và trước khi bean sẵn sàng.',
  code: '@Service\nclass Cache {\n  private final OrderRepository repo;\n  Cache(OrderRepository repo) { this.repo = repo; }\n\n  @___\n  void warmUp() { System.out.println(repo.count()); }\n}',
  blanks: [['PostConstruct', '@PostConstruct']],
  explain: '**Vì sao:** {{@PostConstruct}} (thuộc {{jakarta.annotation}} với Spring Boot 3) được {{CommonAnnotationBeanPostProcessor}} gọi ở bước {{postProcessBeforeInitialization}}, sau khi constructor và field/setter injection xong nhưng trước khi bean được bọc AOP proxy. Nhờ vậy {{warmUp()}} dùng được {{repo}} đã inject. Đừng làm việc nặng trong callback này vì nó chặn quá trình khởi động; và đừng gọi method {{@Transactional}} từ đây vì lúc đó chưa có proxy. Cặp tương ứng khi hủy là {{@PreDestroy}}.'
},
{
  id: 'step-spring-013',
  lesson: 'lesson-spring-004',
  heading: 'Pitfall production',
  type: 'tapline',
  prompt: 'Code khởi động một luồng nền trong constructor. Tìm dòng gây rò rỉ khi khởi tạo thất bại.',
  code: 'import java.util.concurrent.*;\nclass CacheLoader {\n  final ExecutorService pool = Executors.newSingleThreadExecutor();\n  CacheLoader() {\n    pool.submit(() -> System.out.println("warming cache"));\n    throw new IllegalStateException("thiếu cấu hình");\n  }\n}\npublic class Main {\n  public static void main(String[] args) {\n    try { new CacheLoader(); } catch (IllegalStateException e) { System.out.println("startup failed"); }\n  }\n}',
  bad: [5],
  explain: '**Dòng 5 là dòng sai:** nó bắt đầu task trên {{ExecutorService}} ngay trong constructor. Khi dòng 6 ném exception, Spring đánh dấu tạo bean thất bại nên bean không được đăng ký hoàn chỉnh và {{@PreDestroy}}/destroy-method không được gọi; executor đã tạo ở dòng 3 không còn ai giữ để shutdown, thread non-daemon của nó sống mãi, làm rò tài nguyên (và có thể giữ JVM không thoát). Cách sửa: không mở thread/connection trong constructor; chỉ khởi động sau khi kiểm tra cấu hình xong, hoặc bọc khởi tạo trong try/catch và shutdown nếu lỗi, hoặc để Spring quản lý executor bean để nó tự hủy khi context đóng.'
},
{
  id: 'step-spring-014',
  lesson: 'lesson-spring-005',
  heading: 'Cơ chế từng bước',
  type: 'predict',
  prompt: 'Đoán output mô phỏng thứ tự convert JSON → validate → gọi controller của Spring MVC.',
  code: 'public class Main {\n  static String post(String body) {\n    if (body == null) return "convert-400";\n    if (body.isBlank()) return "validate-400";\n    return "controller";\n  }\n  public static void main(String[] args) {\n    System.out.println(post("{email:\\"a@b.c\\"}") + " " + post("") + " " + post(null));\n  }\n}',
  options: ['controller validate-400 convert-400', 'validate-400 controller convert-400', 'convert-400 validate-400 controller', 'controller convert-400 validate-400'],
  answer: 0,
  explain: '**Vì sao:** lời gọi thứ nhất có body JSON hợp lệ nên qua convert và validate, đi tới controller → in "controller". Lời gọi thứ hai body là chuỗi rỗng (không phải null) nên convert thành công nhưng validate kiểu {{@NotBlank}} thất bại → "validate-400". Lời gọi thứ ba body null, tức không đọc được JSON → lỗi convert trước khi validate → "convert-400". Kết quả: "controller validate-400 convert-400".\n\nBa phương án còn lại đều đảo thứ tự: validate không bao giờ chạy khi convert lỗi, và controller chỉ được gọi khi mọi tham số đã convert và validate xong. Trong Spring, lỗi convert là {{HttpMessageNotReadableException}} còn lỗi validate là {{MethodArgumentNotValidException}}, cả hai đều map ra 400.'
},
{
  id: 'step-spring-015',
  lesson: 'lesson-spring-005',
  heading: 'Request flow',
  type: 'order',
  prompt: 'Sắp xếp lại luồng xử lý một request POST /users đi qua Spring MVC.',
  lines: [
    'Tomcat nhận HTTP request và chạy qua Filter chain (ví dụ Spring Security)',
    'DispatcherServlet.doDispatch() nhận request',
    'HandlerMapping tìm handler method khớp URL và HTTP method',
    'HandlerAdapter convert JSON thành DTO bằng HttpMessageConverter',
    'Bean Validation kiểm tra @Valid; vi phạm thì trả 400 và không gọi controller',
    'Controller chạy nghiệp vụ và trả về object',
    'Return value handler serialize object thành JSON response'
  ],
  explain: 'Thứ tự đúng: Filter (ngoài Spring MVC) → DispatcherServlet → HandlerMapping → HandlerAdapter convert tham số → validate → controller → return value handler serialize kết quả. Filter chạy trước DispatcherServlet nên có thể chặn sớm 401/403; HandlerMapping và HandlerAdapter tách riêng để mỗi phần mở rộng được độc lập (thêm converter, thêm argument resolver) mà không sửa DispatcherServlet. Controller chỉ chạy khi toàn bộ tham số resolve và validate thành công.'
},
{
  id: 'step-spring-016',
  lesson: 'lesson-spring-005',
  heading: 'ProblemDetail',
  type: 'blank',
  prompt: 'Điền method để thêm thuộc tính mở rộng vào ProblemDetail theo RFC 9457.',
  code: '@RestControllerAdvice\nclass ApiErrors {\n  @ExceptionHandler(EmailTakenException.class)\n  ProblemDetail handle(EmailTakenException e) {\n    ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, "Email đã được dùng");\n    pd.___("type", URI.create("https://api.example.com/errors/email-taken"));\n    return pd;\n  }\n}',
  blanks: [['setProperty']],
  explain: '**Vì sao:** {{ProblemDetail.setProperty(key, value)}} thêm property mở rộng vào body lỗi. Phần lõi gồm {{type}}, {{title}}, {{status}}, {{detail}}, {{instance}}, còn property thêm (như {{type}} tuỳ chỉnh ở đây) giúp client phân loại lỗi ổn định; response có content type {{application/problem+json}}. Thực tế nên giữ {{type}} là URI cố định, viết {{detail}} thân thiện và không bao giờ nhét message thô của exception (có thể lộ SQL hoặc tên class nội bộ). {{status}} 409 Conflict phù hợp khi email đã tồn tại — kể cả khi phát hiện qua DB unique constraint.'
},
{
  id: 'step-spring-017',
  lesson: 'lesson-spring-006',
  heading: 'Migration versioned và repeatable',
  type: 'predict',
  prompt: 'Đoán output của đoạn code phân loại và sắp xếp file migration theo đúng quy tắc Flyway.',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    List<String> files = List.of("V1__create_user.sql", "R__daily_view.sql", "V2__add_email.sql", "R__refresh_view.sql");\n    List<String> versioned = new ArrayList<>();\n    List<String> repeatable = new ArrayList<>();\n    for (String f : files) {\n      if (f.matches("^V\\\\d+__.*\\\\.sql$")) versioned.add(f);\n      else repeatable.add(f);\n    }\n    Collections.sort(versioned);\n    Collections.sort(repeatable);\n    System.out.println(versioned.get(1) + " | " + repeatable.get(0));\n  }\n}',
  options: ['V2__add_email.sql | R__refresh_view.sql', 'V2__add_email.sql | R__daily_view.sql', 'V1__create_user.sql | R__daily_view.sql', 'V1__create_user.sql | R__refresh_view.sql'],
  answer: 1,
  explain: '**Vì sao:** regex {{^V\\d+__.*\\.sql$}} khớp các file bắt đầu bằng V + số + hai dấu gạch dưới, nên {{V1__create_user.sql}} và {{V2__add_email.sql}} vào danh sách versioned; hai file {{R__...}} vào repeatable. Sắp xếp chuỗi tăng dần cho versioned: phần tử index 1 (phần tử thứ hai) là {{V2__add_email.sql}}. Repeatable sắp theo tên file: {{R__daily_view.sql}} đứng trước {{R__refresh_view.sql}} nên index 0 là {{R__daily_view.sql}}. Kết quả: "V2__add_email.sql | R__daily_view.sql".\n\nCác phương án khác sai do lấy nhầm vị trí trong mảng hoặc sắp repeatable không theo thứ tự chữ cái. Lưu ý với Flyway thật, version còn phải so theo số (V10 sau V2) chứ không chỉ so chuỗi; ở đây các số đều một chữ số nên hai cách cho cùng kết quả.'
},
{
  id: 'step-spring-018',
  lesson: 'lesson-spring-006',
  heading: 'Cơ chế từng bước',
  type: 'order',
  prompt: 'Sắp xếp lại các bước của MigrationRunner.applyAll() khi áp danh sách migration hỗn hợp.',
  lines: [
    'Phân loại đầu vào thành versioned (V + số + __) và repeatable (R__)',
    'Sắp versioned theo số phiên bản tăng dần, repeatable theo tên file',
    'Tra schema history theo version: nếu có và checksum khác thì ném IllegalStateException',
    'Nếu version đã có và checksum khớp thì bỏ qua (idempotent)',
    'Nếu version nhỏ hơn maxApplied và allowOutOfOrder=false thì ném lỗi out of order',
    'Ghi bản ghi mới vào schema history với success=true, timestamp từ clock',
    'Với repeatable: checksum đổi thì ghi bản ghi mới và chạy lại, không đổi thì bỏ qua',
    'Kết thúc: schema history phản ánh mọi migration đã áp dụng'
  ],
  explain: 'Thứ tự đúng: phân loại → sắp xếp → với từng versioned kiểm tra lịch sử (checksum mismatch chặn trước, checksum khớp thì bỏ qua) → kiểm tra out-of-order → ghi bản ghi mới → xử lý repeatable theo checksum → hoàn tất. Phải kiểm checksum trước khi quyết định skip để không bỏ qua file đã bị sửa lén; phải kiểm out-of-order trước khi ghi để chặn migration chèn số cũ; và mọi bản ghi dùng {{clock}} để test xác định. Các bước phân loại/sắp xếp đảm bảo thứ tự bất biến dù filesystem trả file theo thứ tự nào.'
},
{
  id: 'step-spring-019',
  lesson: 'lesson-spring-006',
  heading: 'Checksum và schema history',
  type: 'blank',
  prompt: 'Điền method so sánh checksum đã lưu với checksum hiện tại của file migration.',
  code: 'public class Main {\n  static String checksum(String sql) {\n    return Integer.toHexString(sql.hashCode());\n  }\n  public static void main(String[] args) {\n    String applied = checksum("CREATE TABLE users(id INT)");\n    String edited = checksum("CREATE TABLE users(id INT, email VARCHAR(255))");\n    if (!applied.___(edited)) {\n      System.out.println("checksum mismatch");\n    }\n  }\n}',
  blanks: [['equals']],
  explain: '**Vì sao:** checksum là dấu vân tay của nội dung file migration, lưu trong bảng schema history. Khi nội dung file đã chạy bị sửa, checksum hiện tại khác checksum đã ghi nên {{applied.equals(edited)}} trả về false; điều kiện {{!...}} đúng và chương trình in "checksum mismatch". Runner thật ném {{IllegalStateException}} để chặn khởi động và buộc developer tạo migration mới thay vì sửa file cũ. Hàm băm ở đây chỉ là minh hoạ; Flyway tính checksum trên toàn bộ nội dung file (kể cả comment), nên đổi một ký tự cũng đổi checksum.'
},
{
  id: 'step-spring-020',
  lesson: 'lesson-spring-007',
  heading: 'Pitfall production',
  type: 'predict',
  prompt: 'Đoán output khi một mapper tự nối chuỗi JSON có escape dấu nháy kép trong giá trị.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    String raw = "he said \\"hi\\"";\n    String json = "{\\"msg\\":\\"" + raw.replace("\\"", "\\\\\\"") + "\\"}";\n    System.out.println(json);\n  }\n}',
  options: ['{"msg":"he said "hi""}', '{"msg":"he said hi"}', '{"msg":"he said \\"hi\\""}', 'Ném lỗi khi biên dịch vì chuỗi chứa dấu nháy kép'],
  answer: 2,
  explain: '**Vì sao:** chuỗi gốc chứa hai dấu nháy kép quanh chữ hi. {{raw.replace("\"", "\\\"")}} thay mỗi dấu nháy kép bằng dấu nháy kép đã escape (có backslash đằng trước), nên JSON hợp lệ in ra là {{"msg":"he said \"hi\""}} (trong output có backslash trước dấu nháy).\n\nPhương án đầu sai vì để nháy kép thô giữa chuỗi JSON làm JSON vỡ — đúng lỗi JSON injection khi giá trị đến từ người dùng; phương án thứ hai sai vì bỏ mất dấu nháy gốc trong nội dung; phương án cuối sai vì Java cho phép escape {{"\\""}} ngay trong string literal nên code biên dịch bình thường. Trong production hãy để Jackson serialize thay vì tự nối chuỗi; còn nếu tự viết mapper thì phải escape nháy kép, backslash và ký tự điều khiển như xuống dòng, tab.'
},
{
  id: 'step-spring-021',
  lesson: 'lesson-spring-007',
  heading: 'Quy tắc của mapper trong bài tập',
  type: 'order',
  prompt: 'Sắp xếp đúng thứ tự quyết định một field có được đưa vào JSON hay không.',
  lines: [
    'Có @JsonIgnore: bỏ qua hẳn, không serialize kể cả khi có annotation khác',
    'Không bị @JsonIgnore và có @JsonProperty: dùng tên JSON khai trong annotation',
    'Không annotation nhưng field là public: dùng tên field làm tên JSON',
    'Private, không getter và không annotation: chế độ thường bỏ qua im lặng',
    'Ở chế độ strict của mapper bài tập: ném exception thay vì bỏ im lặng'
  ],
  explain: 'Thứ tự ưu tiên: {{@JsonIgnore}} luôn thắng → {{@JsonProperty}} quyết định tên → field public được nhận → private không getter/annotation bị bỏ qua im lặng → chế độ strict biến trường hợp bỏ qua im lặng thành exception. Đặt {{@JsonIgnore}} đầu tiên vì an toàn hơn: lỡ quên annotation ở field nhạy cảm (mật khẩu, số CCCD) vẫn không bị lộ ra JSON. Chế độ strict buộc developer quyết định rõ ràng cho từng field thay vì để dữ liệu biến mất khỏi API mà không ai biết.'
},
{
  id: 'step-spring-022',
  lesson: 'lesson-spring-007',
  heading: 'Reflection và annotation runtime',
  type: 'blank',
  prompt: 'Điền policy để annotation đọc được bằng reflection lúc runtime.',
  code: 'import java.lang.annotation.*;\n@Retention(RetentionPolicy.___)\n@interface JsonField {}',
  blanks: [['RUNTIME']],
  explain: '**Vì sao:** {{@Retention}} quyết định annotation sống tới đâu. Mặc định là {{RetentionPolicy.CLASS}}: thông tin có trong file .class nhưng reflection lúc runtime không thấy, nên mapper gọi {{getAnnotation(JsonField.class)}} sẽ nhận null. {{RetentionPolicy.RUNTIME}} giữ annotation trong bytecode và JVM cho đọc qua reflection, nên mapper mới phát hiện được field nào có {{@JsonField}}. Ngoài ra {{@Target(ElementType.FIELD)}} giới hạn annotation chỉ gắn được lên field — gắn nhầm chỗ sẽ là lỗi biên dịch.'
},
{
  id: 'step-spring-023',
  lesson: 'lesson-spring-008',
  heading: '@Conditional: bộ lọc chạy lúc đăng ký definition',
  type: 'predict',
  prompt: 'Đoán output mô phỏng relaxed binding: ba cách viết cùng một property cho kết quả chuẩn hóa giống nhau.',
  code: 'public class Main {\n  static String normalize(String key) {\n    return key.replace("-", "").replace("_", "").toLowerCase();\n  }\n  public static void main(String[] args) {\n    System.out.println(normalize("ID_STRATEGY") + " " + normalize("id-strategy").equals(normalize("idStrategy")));\n  }\n}',
  options: ['ID_STRATEGY false', 'idstrategy false', 'ID_STRATEGY true', 'idstrategy true'],
  answer: 3,
  explain: '**Vì sao:** Spring đọc property qua relaxed binding: {{id-strategy}} trong application.yml, {{idStrategy}} trong code và biến môi trường {{ID_STRATEGY}} đều trỏ về cùng một thuộc tính. Hàm chuẩn hóa bỏ dấu gạch ngang, gạch dưới và chuyển chữ thường nên cả ba thành {{idstrategy}}; phép so sánh trả true. Kết quả in "idstrategy true".\n\nBa phương án còn lại sai vì giữ nguyên chữ hoa (chuỗi sau {{toLowerCase()}} không thể còn chữ hoa) hoặc trả false dù hai chuẩn hóa bằng nhau. Lưu ý điều kiện {{@Conditional}} đọc property chỉ một lần lúc khởi động: đổi cấu hình rồi hot-reload không làm bean xuất hiện hay biến mất, phải khởi động lại context.'
},
{
  id: 'step-spring-024',
  lesson: 'lesson-spring-008',
  heading: 'Thứ tự đăng ký: vì sao bean của bạn thắng',
  type: 'order',
  prompt: 'Sắp xếp lại thứ tự đăng ký định nghĩa bean lúc Spring Boot khởi động.',
  lines: [
    'Component scan xử lý @Service, @Configuration và @Bean của bạn trước',
    'Bean definition của bạn được đăng ký vào BeanFactory',
    'AutoConfigurationImportSelector đọc file AutoConfiguration.imports',
    'Đánh giá @ConditionalOnClass cho từng lớp auto-configuration',
    'Các auto-config còn lại đăng ký bean definition mặc định',
    'Điều kiện @ConditionalOnMissingBean thấy bean của bạn đã có nên fail và bỏ bean mặc định',
    'Container tạo instance từ các bean definition còn lại'
  ],
  explain: 'Thứ tự đúng: cấu hình của bạn được xử lý ở pha user configuration trước, rồi Boot mới nạp auto-configuration. Nhờ vậy lúc {{@ConditionalOnMissingBean}} chạy, definition của bạn đã nằm trong BeanFactory, điều kiện "missing" thất bại và bean mặc định không được đăng ký. Mọi điều kiện chỉ đánh giá trên definition (chưa tạo instance) và chỉ chạy một lần lúc khởi động. Hệ quả: không cần {{@Primary}} hay bật cho phép ghi đè bean để thắng bean mặc định — chỉ cần khai báo bean đúng kiểu (kể cả subclass của kiểu đó).'
},
{
  id: 'step-spring-025',
  lesson: 'lesson-spring-008',
  heading: 'Bẫy production',
  type: 'tapline',
  prompt: 'Cấu hình trong application.yml có dòng app.mail.enabled: true. Tìm dòng khiến bean Mailer không bao giờ được tạo mà app vẫn khởi động bình thường.',
  code: '@Configuration\nclass MailConfig {\n  @Bean\n  @ConditionalOnProperty(name = "app.mail.enable", havingValue = "true")\n  Mailer mailer() {\n    return new SmtpMailer();\n  }\n}',
  bad: [4],
  explain: '**Dòng 4 là dòng sai:** tên property ghi thiếu chữ d — {{app.mail.enable}} thay vì {{app.mail.enabled}}. Property không tồn tại nên {{@ConditionalOnProperty}} không khớp, bean {{mailer}} không được đăng ký; app vẫn khởi động OK và lỗi chỉ lộ ra khi có request cần {{Mailer}}. Đây là bẫy kinh điển vì sai chính tả property làm bean biến mất trong im lặng. Cách phòng: bind cấu hình bằng {{@ConfigurationProperties}} kèm {{@Validated}} để thiếu hoặc sai tên là fail ngay lúc khởi động, thay vì đọc property rời rạc bằng {{@ConditionalOnProperty}} hay {{@Value}} ở nhiều nơi. Ngoài ra nhớ điều kiện chỉ đánh giá một lần lúc khởi động.'
},
{
  id: 'step-spring-026',
  lesson: 'lesson-spring-008',
  heading: 'Ví dụ: auto-configuration của một starter nội bộ',
  type: 'blank',
  prompt: 'Điền annotation ở Boot 3 để khai báo một lớp auto-configuration thay cho @Configuration(proxyBeanMethods = false).',
  code: '___\n@ConditionalOnClass(MailerClient.class)\npublic class MailerAutoConfiguration {\n  @Bean\n  @ConditionalOnMissingBean\n  Mailer mailer() {\n    return new SmtpMailer();\n  }\n}',
  blanks: [['@AutoConfiguration', 'AutoConfiguration']],
  explain: '**Vì sao:** từ Spring Boot 3, lớp auto-configuration dùng {{@AutoConfiguration}} — bản chất là {{@Configuration(proxyBeanMethods = false)}} kèm các thuộc tính {{before}}/{{after}} để chốt thứ tự so với auto-config khác. Riêng annotation này chưa đủ: tên lớp phải được liệt kê trong file {{META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports}} (trước Boot 2.7 là key EnableAutoConfiguration trong {{spring.factories}}) thì Boot mới nạp. {{@ConditionalOnClass}} bỏ qua cả lớp khi jar {{MailerClient}} không có trên classpath; {{@ConditionalOnMissingBean}} nhường cho bean {{Mailer}} người dùng tự khai báo.'
},
{
  id: 'step-spring-027',
  lesson: 'lesson-spring-009',
  heading: 'Event, publisher, listener là gì',
  type: 'predict',
  prompt: 'Đoán output: publisher gọi publishEvent trong transaction, listener AFTER_COMMIT chạy sau commit.',
  code: 'public class Main { public static void main(String[] args) { System.out.println("publish -> commit -> listener"); } }',
  options: ['publish -> listener -> commit', 'publish -> commit -> listener', 'listener -> publish -> commit', 'publish -> commit'],
  answer: 1,
  explain: 'Listener AFTER_COMMIT chỉ chạy sau khi transaction commit thành công. Nếu commit thất bại (rollback) thì listener không chạy.'
},
{
  id: 'step-spring-028',
  lesson: 'lesson-spring-010',
  heading: 'Có ba object, nhưng bạn chỉ cầm một',
  type: 'order',
  prompt: 'Sắp xếp các bước proxy bọc bean và inject.',
  lines: ['Tạo target bean thật','Tạo proxy bọc target','Đăng ký proxy vào context','Bean khác inject proxy','Caller gọi method qua proxy'],
  explain: 'Caller chỉ giữ proxy, nên advice mới kích hoạt. Self-call this.method() không đi qua proxy.'
},
{
  id: 'step-spring-029',
  lesson: 'lesson-spring-011',
  heading: 'Vòng constructor: bài toán không có lời giải',
  type: 'blank',
  prompt: 'Điền annotation cho phép inject bean dù có vòng phụ thuộc.',
  code: '@Configuration public class Cfg { @Bean @___ ServiceA a(ServiceB b) { return new ServiceA(b); } }',
  blanks: [['Lazy']],
  explain: '@Lazy làm proxy placeholder, phá vòng constructor. Nhưng che giấu thiết kế xấu; nên refactor.'
},
{
  id: 'step-spring-030',
  lesson: 'lesson-spring-012',
  heading: '401 và 403 khác nhau ở điểm nào',
  type: 'predict',
  prompt: 'Đoán HTTP status: chưa đăng nhập vs đã đăng nhập nhưng thiếu quyền.',
  code: 'public class Main { public static void main(String[] args) { System.out.println("401 va 403"); } }',
  options: ['401 và 401', '401 và 403', '403 và 401', '404 và 403'],
  answer: 1,
  explain: '401 = chưa xác thực. 403 = đã xác thực nhưng thiếu quyền.'
},
{
  id: 'step-spring-031',
  lesson: 'lesson-spring-013',
  heading: 'Cache key và TTL',
  type: 'tapline',
  prompt: 'Tìm dòng làm cache key luôn cùng một giá trị.',
  code: '@Cacheable(value="users", key="#root.methodName") public User find(Long id) { return repo.findById(id); }',
  bad: [1],
  explain: 'Key dùng methodName nên mọi id trả về cùng entry. Nên dùng key="#id".'
},
{
  id: 'step-spring-032',
  lesson: 'lesson-spring-014',
  heading: 'Self-invocation: proxy chỉ có một cửa vào',
  type: 'predict',
  prompt: 'Method @Transactional gọi method @Transactional khác trong cùng class. Transaction thứ hai có mở không?',
  code: 'public class Main { public static void main(String[] args) { System.out.println("khong"); } }',
  options: ['mở transaction mới', 'không mở transaction mới', 'ném exception', 'commit ngay'],
  answer: 1,
  explain: 'Self-invocation không đi qua proxy, @Transactional bị bỏ qua.'
},
{
  id: 'step-spring-033',
  lesson: 'lesson-spring-015',
  heading: 'BeanFactoryPostProcessor khác gì BeanPostProcessor',
  type: 'blank',
  prompt: 'Điền interface chạy sớm, sửa bean definition trước khi tạo instance.',
  code: 'class MyBfpp implements ___ { }',
  blanks: [['BeanFactoryPostProcessor']],
  explain: 'BeanFactoryPostProcessor chạy ở pha definition. BeanPostProcessor chạy khi tạo instance.'
},
{
  id: 'step-spring-034',
  lesson: 'lesson-spring-016',
  heading: '@Conditional: điều kiện boolean chạy một lần',
  type: 'predict',
  prompt: 'Thay đổi property sau khi app chạy, bean @ConditionalOnProperty có xuất hiện không?',
  code: 'public class Main { public static void main(String[] args) { System.out.println("khong"); } }',
  options: ['có, hot-reload', 'không', 'ném exception', 'tùy cấu hình'],
  answer: 1,
  explain: 'Điều kiện @Conditional chỉ đánh giá một lần lúc khởi động.'
},

{
  id: 'step-spring-035',
  lesson: 'lesson-spring-017',
  heading: 'NESTED: savepoint trong cùng connection',
  type: 'predict',
  prompt: 'NESTED rollback inner có rollback luôn outer không?',
  code: 'public class Main { public static void main(String[] args) { System.out.println("khong, chi cuon ve savepoint"); } }',
  options: ['có, rollback toàn bộ', 'không, chỉ cuộn về savepoint', 'ném exception', 'tùy DB'],
  answer: 1,
  explain: 'NESTED đặt savepoint trên cùng connection; inner rollback chỉ cuộn về savepoint, phần việc trước savepoint của outer vẫn còn. Outer commit sau đó vẫn commit phần còn lại.'
},
{
  id: 'step-spring-036',
  lesson: 'lesson-spring-017',
  heading: 'REQUIRES_NEW: suspend và connection thứ hai',
  type: 'order',
  prompt: 'Sắp xếp cơ chế REQUIRES_NEW từ lúc gọi tới lúc resume.',
  lines: [
    'Suspend transaction ngoài, giữ connection của nó',
    'doBegin lấy connection thứ hai, setAutoCommit(false)',
    'Inner commit/rollback độc lập',
    'Resume resource đã suspend, trả connection về pool'
  ],
  explain: 'REQUIRES_NEW suspend outer giữ connection rồi mở connection mới; inner commit độc lập; cuối cùng resume outer và trả connection.'
},

{
  id: 'step-spring-037',
  lesson: 'lesson-spring-018',
  heading: '@Around và ProceedingJoinPoint',
  type: 'tapline',
  prompt: 'Dòng nào thừa sau proceed() làm code không chạy tới?',
  code: 'public Object around(ProceedingJoinPoint pjp) throws Throwable {\n  System.out.println("before");\n  return pjp.proceed();\n  System.out.println("unreachable");\n}',
  bad: [4],
  explain: 'Dòng 4 unreachable sau return. proceed() bắt buộc để method gốc thực thi; bỏ proceed thì method gốc không chạy.'
},
{
  id: 'step-spring-038',
  lesson: 'lesson-spring-018',
  heading: 'Proxy thủ công: Interceptor chain (mô phỏng Spring AOP)',
  type: 'blank',
  prompt: 'Điền method để gọi bước tiếp theo trong chain.',
  code: 'return invocation.___();',
  blanks: [['proceed']],
  explain: 'MethodInvocation.proceed() gọi interceptor tiếp theo hoặc method đích. Thiếu lời gọi này chain dừng.'
},
{
  id: 'step-spring-039',
  lesson: 'lesson-spring-019',
  heading: 'N+1 là gì và tại sao xảy ra',
  type: 'predict',
  prompt: 'Load 100 Order, mỗi Order lazy load Customer: số query?',
  code: 'public class Main { public static void main(String[] args) { System.out.println(101); } }',
  options: ['1', '2', '100', '101'],
  answer: 3,
  explain: '1 query cho danh sách Order + 100 query lazy load Customer = 101. Đây là N+1.'
},
{
  id: 'step-spring-040',
  lesson: 'lesson-spring-019',
  heading: 'Fetch join trong @Query',
  type: 'order',
  prompt: 'Sắp xếp cách sửa N+1 bằng fetch join.',
  lines: [
    'Viết @Query với JOIN FETCH',
    'Hibernate sinh một SQL JOIN',
    'Kết quả trả về kèm association đã nạp',
    'Không còn query lazy thêm'
  ],
  explain: 'Fetch join gộp association vào cùng query, Hibernate sinh một SQL JOIN, tránh N+1.'
},
{
  id: 'step-spring-041',
  lesson: 'lesson-spring-020',
  heading: 'Vì sao self-invocation không có transaction',
  type: 'predict',
  prompt: 'Gọi this.innerTransactional() trong cùng bean có transaction không?',
  code: 'public class Main { public static void main(String[] args) { System.out.println("khong"); } }',
  options: ['có', 'không', 'ném exception', 'tùy'],
  answer: 1,
  explain: 'Self-invocation không đi qua proxy, interceptor không chạy nên không có transaction. Phải tách bean khác.'
},
{
  id: 'step-spring-042',
  lesson: 'lesson-spring-020',
  heading: 'Proxy được tạo ở đâu, khi nào',
  type: 'tapline',
  prompt: 'Dòng nào mô tả sai về proxy?',
  code: 'Bean created\nProxy wraps bean at startup\nSelf-call bypasses proxy',
  bad: [1],
  explain: 'Dòng 1 "Bean created" không phải proxy; proxy bọc bean lúc khởi động. Self-call bypass proxy là đúng.'
},
{
  id: 'step-spring-043',
  lesson: 'lesson-spring-021',
  heading: 'Reactive Streams giải quyết bài toán nào',
  type: 'blank',
  prompt: 'Điền interface JDK đại diện Publisher.',
  code: 'class MyPub implements ___ { }',
  blanks: [['Flow.Publisher', 'Publisher']],
  explain: 'JDK java.util.concurrent.Flow.Publisher là publisher chuẩn. Reactor Flux/Mono implement Publisher.'
},
{
  id: 'step-spring-044',
  lesson: 'lesson-spring-021',
  heading: 'Hợp đồng (contract) mà cả hai bên phải tuân',
  type: 'order',
  prompt: 'Sắp xếp hợp đồng backpressure.',
  lines: [
    'Subscriber request(n)',
    'Publisher emit tối đa n phần tử',
    'Khi xong, gọi onComplete',
    'Khi lỗi, gọi onError'
  ],
  explain: 'Backpressure: subscriber request n, publisher emit tối đa n; kết thúc bằng onComplete hoặc onError.'
},
{
  id: 'step-spring-045',
  lesson: 'lesson-spring-022',
  heading: 'Hai quy tắc xác thực ranh giới',
  type: 'predict',
  prompt: 'Module A phụ thuộc trực tiếp class nội bộ của module B là gì?',
  code: 'public class Main { public static void main(String[] args) { System.out.println("vi-pham-ranh-gioi"); } }',
  options: ['đúng', 'không ảnh hưởng', 'vi phạm ranh giới', 'tùy build'],
  answer: 2,
  explain: 'Phụ thuộc vào class nội bộ vi phạm ranh giới module; chỉ nên phụ thuộc API public của module.'
},
{
  id: 'step-spring-046',
  lesson: 'lesson-spring-022',
  heading: 'Spring Modulith làm gì khác',
  type: 'blank',
  prompt: 'Điền annotation khai báo module.',
  code: '___ class OrderModule { }',
  blanks: [['@ApplicationModule', '@Modulith']],
  explain: 'Spring Modulith dùng @ApplicationModule để khai báo module và kiểm tra ranh giới lúc test.'
},
{
  id: 'step-spring-048',
  lesson: 'lesson-spring-023',
  heading: 'BeanPostProcessor: "dao can thiệp" của Spring',
  type: 'blank',
  prompt: 'Điền interface Spring mà class này implement để Spring gọi nó trong vòng đời bean.',
  code: 'class MyPostProcessor implements ___ {\n  public Object postProcessBeforeInitialization(Object bean, String name) { return bean; }\n}',
  blanks: [['BeanPostProcessor']],
  explain: '**Đáp án:** BeanPostProcessor. Đây là interface có hai method: postProcessBeforeInitialization chạy trước @PostConstruct/afterPropertiesSet, postProcessAfterInitialization chạy sau và là chỗ Spring tạo AOP proxy. Spring lấy mọi bean implement interface này và xếp chúng vào chuỗi processor. BeanFactoryPostProcessor là interface khác, tác động lên BeanDefinition trước khi tạo instance; điền sai tên đó thì class không được gọi là BPP và không có postProcessBeforeInitialization/AfterInitialization. InitializingBean là callback của chính bean, không phải processor. Vì vậy chỉ BeanPostProcessor mới làm class này nằm trong chuỗi tạo bean.'
},
{
  id: 'step-spring-049',
  lesson: 'lesson-spring-023',
  heading: 'Pitfall production',
  type: 'tapline',
  prompt: 'Chương trình biên dịch được nhưng nhiều request chạy đồng thời có thể thấy dữ liệu của người dùng này ở người dùng khác. Tìm dòng gây ra.',
  code: 'public class CartService {\n  private User currentUser;\n\n  public void login(User user) { this.currentUser = user; }\n\n  public Cart view() { return currentUser.cart(); }\n}',
  bad: [4],
  explain: '**Dòng 4 là dòng gây ra:** CartService là singleton nên mọi request dùng cùng một instance. Field currentUser là state thay đổi của instance đó; dòng 4 gán user của request B vào field, request A đọc ở dòng 6 sẽ thấy user B → sai giỏ hàng và rò rỉ dữ liệu giữa người dùng. Sửa: bỏ field, làm service stateless và truyền User qua tham số (view(User user)), hoặc dùng scope request cho state theo request. Nếu buộc dùng ThreadLocal phải cleanup trong finally; ưu tiên truyền dữ liệu rõ ràng. Đây là lỗi singleton + mutable state rất hay gặp trên production.'
},
{
  id: 'step-spring-050',
  lesson: 'lesson-spring-024',
  heading: 'Cơ chế từng bước: proxy @Async submit task lên executor',
  type: 'order',
  prompt: 'Sắp xếp lại các bước khi caller gọi một method @Async qua proxy.',
  lines: [
    'Caller có tham chiếu tới proxy bean, không phải target gốc',
    'Proxy thấy method có @Async và tạo Runnable/Callable bọc lời gọi tới target',
    'Proxy lấy Executor đúng tên nếu có, hoặc applicationTaskExecutor mặc định',
    'Proxy submit task lên Executor và trả về ngay cho caller',
    'Thread pool chạy task: target.sendEmail(...) trên thread nền',
    'Exception trong task void được chuyển cho AsyncUncaughtExceptionHandler'
  ],
  explain: 'Thứ tự đúng: caller nhận proxy → proxy chặn và bọc lời gọi thành task → chọn executor → submit và trả về ngay → thread pool chạy target → xử lý exception theo kiểu trả về. Điểm mấu chốt là caller không chờ target và lời gọi đi qua proxy, không phải this.method() trong chính bean. Với void thì exception không ai trong caller bắt nên Spring chuyển cho AsyncUncaughtExceptionHandler; với Future/CompletableFuture thì exception nằm trong future.'
},
{
  id: 'step-spring-051',
  lesson: 'lesson-spring-024',
  heading: 'Executor: chọn pool đúng cho CPU-bound vs IO-bound',
  type: 'predict',
  prompt: 'Chạy 6 task chờ latch trên pool core=2, max=4, queue=2. In ra pool size và queue size trước khi bật latch. Đoán output.',
  code: 'import java.util.concurrent.*;\npublic class P1 {\n  public static void main(String[] args) throws Exception {\n    ThreadPoolExecutor ex = new ThreadPoolExecutor(2, 4, 0, TimeUnit.SECONDS, new ArrayBlockingQueue<>(2));\n    CountDownLatch go = new CountDownLatch(1);\n    for (int i = 0; i < 6; i++) {\n      int n = i;\n      ex.execute(() -> {\n        try { go.await(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }\n      });\n    }\n    System.out.println("pool=" + ex.getPoolSize() + " queue=" + ex.getQueue().size());\n    go.countDown();\n    ex.shutdown();\n    ex.awaitTermination(5, TimeUnit.SECONDS);\n  }\n}',
  options: ['pool=2 queue=2', 'pool=4 queue=0', 'pool=4 queue=2', 'pool=6 queue=0'],
  answer: 2,
  explain: '**Vì sao:** 2 task đầu (0,1) chạy trên 2 thread core; 2 task kế (2,3) vào queue khi queue còn chỗ; 2 task cuối (4,5) đến khi queue đã đầy nên pool mở thêm thread tới max 4 và chạy ngay. Kết quả thật là pool=4 queue=2: hai task 2,3 vẫn đang chờ. Phương án pool=2 queue=2 sai vì queue đầy đã kích hoạt tạo thread vượt core; pool=4 queue=0 sai vì task 2,3 chưa chạy; pool=6 queue=0 sai vì max là 4. Đây là chỗ dễ sai: ThreadPoolExecutor chỉ tạo thread vượt core khi queue đầy, nên queue nhỏ mới làm max có tác dụng.'
},
{
  id: 'step-spring-052',
  lesson: 'lesson-spring-025',
  heading: 'Cơ chế từng bước: BFPP trong vòng đời context',
  type: 'order',
  prompt: 'Sắp xếp lại các bước của ApplicationContext.refresh() liên quan đến BeanFactoryPostProcessor.',
  lines: [
    'ApplicationContext.refresh() gọi invokeBeanFactoryPostProcessors(bf)',
    'Container lấy tất cả BeanFactoryPostProcessor, kể cả đăng ký bằng code',
    'Sắp xếp theo PriorityOrdered rồi Ordered rồi thứ tự đăng ký',
    'Mỗi BFPP gọi postProcessBeanFactory(bf) và có thể sửa BeanDefinition',
    'Sau khi tất cả BFPP xong, bf.freezeConfiguration() đóng băng definition',
    'Container tạo instance singleton, rồi BPP và init callbacks'
  ],
  explain: 'Thứ tự đúng: refresh gọi invokeBeanFactoryPostProcessors → lấy mọi BFPP (kể cả đăng ký thủ công) → sắp xếp theo PriorityOrdered/Ordered/registration order → chạy từng postProcessBeanFactory và sửa definition → freezeConfiguration → instantiate singleton rồi mới tới BPP/init. Điểm then chốt là BFPP chỉ thấy BeanDefinition (chưa có instance) và phải xong trước khi bean factory bị đóng băng; sửa definition sau freeze sẽ ném IllegalStateException.'
},
{
  id: 'step-spring-053',
  lesson: 'lesson-spring-025',
  heading: 'BFPP vs BPP: hai mốc thời gian khác nhau',
  type: 'blank',
  prompt: 'Điền interface mà class này implement để sửa BeanDefinition trước khi tạo instance.',
  code: 'class TenantBFPP implements ___ {\n  @Override\n  public void postProcessBeanFactory(ConfigurableListableBeanFactory bf) { }\n}',
  blanks: [['BeanFactoryPostProcessor']],
  explain: '**Đáp án:** BeanFactoryPostProcessor. Method postProcessBeanFactory(ConfigurableListableBeanFactory) là dấu hiệu nhận diện BFPP; nó chạy trước khi instantiate bean và cho phép thêm/sửa/xoá BeanDefinition. BeanPostProcessor có postProcessBeforeInitialization/AfterInitialization và nhận object bean, nên không khớp interface này. ConfigurationClassPostProcessor và PropertySourcesPlaceholderConfigurer cũng là BFPP. Điền sai interface khiến class không được container gọi trong pha này, logic đăng ký tenant không chạy.'
},
{
  id: 'step-spring-054',
  lesson: 'lesson-spring-025',
  heading: 'Lỗi hay gặp trên production',
  type: 'tapline',
  prompt: 'Ứng dụng Spring ném IllegalStateException: BeanFactory has been frozen lúc khởi động. Tìm dòng gây ra.',
  code: '@Component\nclass ExtraConfig {\n  @PostConstruct\n  void add() {\n    context.getBeanFactory().registerBeanDefinition("extraService", new GenericBeanDefinition());\n  }\n}',
  bad: [5],
  explain: '**Dòng 5 là dòng gây ra:** @PostConstruct của một bean thường chạy sau khi refresh đã gọi freezeConfiguration(), nên bean factory bị đóng băng; registerBeanDefinition lúc này ném IllegalStateException: BeanFactory has been frozen. Sửa: đăng ký BeanDefinition trong một BeanFactoryPostProcessor (chạy trước freeze) hoặc khai báo bean bằng @Bean trong @Configuration; đừng sửa definition từ @PostConstruct/init của bean thường. Code minh hoạ bỏ qua chỗ inject context; bản thật cần @Autowired ApplicationContext hoặc ApplicationContextInitializer.'
},
{
  id: 'step-spring-055',
  lesson: 'lesson-spring-026',
  heading: 'Cơ chế từng bước: @Async composition → virtual thread → structured concurrency',
  type: 'order',
  prompt: 'Sắp xếp lại các bước của luồng composition, virtual thread và structured concurrency trong một use case.',
  lines: [
    'Caller nhận nhiều CompletableFuture từ các method @Async trả CompletableFuture',
    'Dùng allOf/anyOf/thenCompose/thenCombine để chạy song song, chain hoặc chọn kết quả',
    'Khi bật virtual thread, executor per-task nhận task và tạo virtual thread cho mỗi submit',
    'Task IO-bound park khi chờ socket/DB, platform thread chạy task khác',
    'StructuredTaskScope fork các task con trong scope cha',
    'scope.join() chờ tất cả; policy interrupt anh em khi có lỗi; throwIfFailed() ném lỗi tập trung'
  ],
  explain: 'Thứ tự đúng: caller nhận các leaf future từ @Async → dựng composition bằng allOf/anyOf/thenCompose/thenCombine → executor (nếu bật virtual thread) nhận task và tạo virtual thread → task IO-bound park, platform thread không bị chặn → StructuredTaskScope fork task con trong scope cha → join chờ tất cả và policy quyết định interrupt/collect exception. Composition nên ở tầng use case, không lồng @Async; structured concurrency chỉ nên dùng khi quan hệ cha-con cần fail-fast cùng lúc.'
},
{
  id: 'step-spring-056',
  lesson: 'lesson-spring-026',
  heading: 'Virtual Thread cho @Async (Java 21 + Spring Boot 3.2+)',
  type: 'blank',
  prompt: 'Điền giá trị bật virtual thread cho @Async trong Spring Boot 3.2+ chạy Java 21+.',
  code: 'spring:\n  threads:\n    virtual:\n      enabled: ___',
  blanks: [['true', 'True']],
  explain: '**Đáp án chấp nhận:** true (True cũng đúng, YAML coi giá trị boolean không phân biệt hoa thường). Thuộc tính spring.threads.virtual.enabled=true bật virtual thread cho executor/@Async từ Boot 3.2+ trên Java 21+. Khi bật, executor dùng cho @Async trở thành kiểu virtual thread per-task: mỗi submit một virtual thread, không pool/queue, phù hợp IO-bound. Sai tên property hoặc false thì @Async vẫn dùng pool của Boot (mặc định core 8, queue vô hạn nếu không cấu hình), nên task vẫn chạy nhưng không có lợi ích virtual thread. Với CPU-bound, virtual thread không giúp và có thể pinning; vẫn nên dùng fixed platform pool.'
},
{
  id: 'step-spring-057',
  lesson: 'lesson-spring-026',
  heading: 'Lỗi hay gặp trên production',
  type: 'tapline',
  prompt: 'Chạy trên Java 21 với virtual thread, throughput giảm rõ rệt. Tìm dòng có thể gây pinning.',
  code: 'public void report() {\n  synchronized (lock) {\n    httpClient.send(request);\n  }\n}',
  bad: [2],
  explain: '**Dòng 2 là dòng gây ra:** khối synchronized không bị virtual thread nhường khi block bên trong (JDK 21-23), nên virtual thread pin platform thread; httpClient.send(request) block IO ngay trong khối đó, giảm số virtual thread chạy cùng lúc. Sửa: dùng ReentrantLock hoặc đưa gọi IO ra khỏi synchronized; nếu chỉ cần bảo vệ state nhẹ thì giữ synchronized nhưng không block IO. Từ JDK 24 (JEP 491) block trong synchronized không còn pinning, nhưng code target Java 21 vẫn phải tránh. Có thể đo bằng -Djdk.tracePinnedThreads=full.'
},
{
  id: 'step-spring-058',
  lesson: 'lesson-spring-026',
  heading: 'CompletableFuture Composition: chạy song song, chain, chọn cái đầu',
  type: 'predict',
  prompt: 'Đoán output của chuỗi thenApply rồi thenCompose.',
  code: 'import java.util.concurrent.*;\npublic class P2 {\n  public static void main(String[] args) {\n    CompletableFuture<String> f = CompletableFuture.completedFuture("a")\n        .thenApply(s -> s + "b")\n        .thenCompose(s -> CompletableFuture.completedFuture(s + "c"));\n    System.out.println(f.join());\n  }\n}',
  options: ['abc', 'acb', 'a', 'Exception'],
  answer: 0,
  explain: '**Vì sao:** thenApply biến "a" thành "ab"; thenCompose nhận Function trả về một CompletableFuture, nên nó nối tiếp future đó và kết quả cuối là "abc". thenCompose dùng khi bước sau trả về future; nếu dùng thenApply với kiểu trả về future thì kết quả lồng future và join ra future chứ không phải chuỗi. Phương án acb sai vì thứ tự chain giữ đúng trình tự; a sai vì thiếu hai bước; Exception sai vì mọi bước đều completedFuture, không có lỗi.'
},
{
  id: 'step-spring-059',
  lesson: 'lesson-spring-027',
  heading: 'Nhắc lại ngắn gọn về vòng đời',
  type: 'blank',
  prompt: 'Điền interface callback mà Spring gọi sau khi property đã set, trước postProcessAfterInitialization.',
  code: 'class OrderService implements ___ {\n  @Override public void afterPropertiesSet() { /* ... */ }\n}',
  blanks: [['InitializingBean']],
  explain: '**Đáp án:** InitializingBean. Spring gọi afterPropertiesSet() sau @PostConstruct và trước postProcessAfterInitialization (nơi AOP proxy được tạo). Nếu dùng @Bean(initMethod = "...") hoặc @Component(initMethod = "...") thì có thể bỏ interface. Điền BeanPostProcessor là sai: đó là interface processor của container, không phải callback của bean, và class đó không có afterPropertiesSet. InitializingBean thuộc nhóm callback khởi tạo của bean.'
},
{
  id: 'step-spring-060',
  lesson: 'lesson-spring-027',
  heading: 'Thay bean: quyền năng và hai lỗi chết người',
  type: 'tapline',
  prompt: 'Bean được khai báo là interface Greeter, nhưng BPP trả String. Tìm dòng là lỗi.',
  code: 'class GreeterBeanPostProcessor implements BeanPostProcessor {\n  public Object postProcessAfterInitialization(Object bean, String name) {\n    return new String("wrapped");\n  }\n}',
  bad: [3],
  explain: '**Dòng 3 là dòng lỗi:** BPP được kỳ vọng trả object cùng kiểu (hoặc compatible) với bean vì object đó sẽ thay bean gốc trong container. String không implement Greeter, nên bean mất kiểu; mini container kiểm tra type.isInstance và ném lỗi kèm tên bean, còn Spring thật ném lỗi muộn khi inject/cast về Greeter (BeanNotOfRequiredTypeException hoặc ClassCastException). Sửa: trả proxy/decorator implement Greeter, ví dụ JDK dynamic proxy hoặc lambda, giữ nguyên contract; không trả object khác kiểu. Trả null cũng là lỗi nhưng cách xử lý khác: Spring giữ kết quả trước và dừng lượt, mini container từ chối ngay.'
},
{
  id: 'step-spring-061',
  lesson: 'lesson-spring-028',
  heading: 'Vì sao cần tính, không đoán',
  type: 'order',
  prompt: 'Sắp xếp lại quy trình chọn kích thước pool bằng định luật Little.',
  lines: [
    'Đo λ: số việc đến mỗi giây từ metric hoặc log (ví dụ email/giây)',
    'Đo W: thời gian xử lý trung bình một việc, gồm cả thời gian chờ IO',
    'Tính L = λ × W: số thread/việc đang xử lý trung bình',
    'Cộng biên an toàn 20-30% cho đột biến và chọn core/max',
    'Đặt queue hữu hạn theo burst và chọn rejection policy',
    'Đo lại bằng executor.active/queued và điều chỉnh, thay vì tin công thức mù'
  ],
  explain: 'Thứ tự đúng: đo tốc độ đến, đo thời gian xử lý, nhân ra L, cộng biên an toàn, rồi mới cấu hình core/max/queue/policy và cuối cùng đo lại bằng metric. L = λ × W chỉ đúng khi λ và W cùng đơn vị (việc/giây và giây). Nếu đo W thiếu thời gian chờ IO, L sẽ bé hơn thực tế và pool quá nhỏ. Công thức là điểm khởi đầu, không thay thế việc theo dõi executor.active, executor.queued và số rejection trong production.'
},
{
  id: 'step-spring-062',
  lesson: 'lesson-spring-028',
  heading: 'Ví dụ số liệu cụ thể',
  type: 'tapline',
  prompt: 'Ví dụ 83 email/giây, mỗi email mất 2 giây. Code in ra 85 thay vì 166. Tìm dòng sai.',
  code: 'int lambda = 83;\nint w = 2;\nint threads = lambda + w;\nSystem.out.println(threads);',
  bad: [3],
  explain: '**Dòng 3 là dòng sai:** threads phải là lambda × w = 83 × 2 = 166, nhưng code dùng + nên ra 85. Thiếu khoảng một nửa số thread, pool quá nhỏ so với Little, queue phình và độ trễ tăng. Sửa thành lambda * w và cộng biên 20-30% cho đột biến. Dòng 1-2 đúng: λ = 83 việc/giây, W = 2 giây; dòng 4 chỉ in kết quả.'
},
{
  id: 'step-spring-063',
  lesson: 'lesson-spring-028',
  heading: 'Anatomy của ThreadPoolExecutor: core → queue → max → reject',
  type: 'predict',
  prompt: 'Chạy 50 task chờ latch trên pool core=10, max=200, queue=100000. In ra pool size và queue size trước khi bật latch. Đoán output.',
  code: 'import java.util.concurrent.*;\npublic class P3 {\n  public static void main(String[] args) throws Exception {\n    ThreadPoolExecutor ex = new ThreadPoolExecutor(10, 200, 60, TimeUnit.SECONDS, new ArrayBlockingQueue<>(100000));\n    CountDownLatch go = new CountDownLatch(1);\n    for (int i = 0; i < 50; i++) {\n      ex.execute(() -> {\n        try { go.await(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }\n      });\n    }\n    System.out.println("pool=" + ex.getPoolSize() + " queue=" + ex.getQueue().size());\n    go.countDown();\n    ex.shutdown();\n    ex.awaitTermination(5, TimeUnit.SECONDS);\n  }\n}',
  options: ['pool=10 queue=40', 'pool=10 queue=50', 'pool=200 queue=0', 'pool=200 queue=40'],
  answer: 0,
  explain: '**Vì sao:** 10 task chạy trên 10 thread core, 40 task còn lại xếp queue vì queue rộng 100000; pool không mở vượt core cho tới khi queue đầy nên max 200 không dùng. Kết quả thật là pool=10 queue=40. Phương án pool=10 queue=50 sai vì 10 task đã chạy; pool=200 queue=0 sai vì max chỉ mở khi queue đầy; pool=200 queue=40 sai vì không có thread vượt core. Đây là lý do core/max/queue phải cùng thiết kế: queue lớn làm max gần như vô tác dụng.'
},
{
  id: 'step-spring-064',
  lesson: 'lesson-spring-028',
  heading: 'Rejection policy: chọn cách chết có kiểm soát',
  type: 'predict',
  prompt: 'Pool core=1, max=1, queue=1, dùng DiscardOldestPolicy; 3 task chờ latch. In ra danh sách task thực thi sau khi bật latch. Đoán output.',
  code: 'import java.util.*;\nimport java.util.concurrent.*;\npublic class P5 {\n  public static void main(String[] args) throws Exception {\n    ThreadPoolExecutor ex = new ThreadPoolExecutor(1, 1, 0, TimeUnit.SECONDS, new ArrayBlockingQueue<>(1),\n        new ThreadPoolExecutor.DiscardOldestPolicy());\n    CountDownLatch go = new CountDownLatch(1);\n    List<Integer> ran = Collections.synchronizedList(new ArrayList<>());\n    for (int i = 0; i < 3; i++) {\n      int n = i;\n      ex.execute(() -> {\n        ran.add(n);\n        try { go.await(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }\n      });\n    }\n    go.countDown();\n    ex.shutdown();\n    ex.awaitTermination(5, TimeUnit.SECONDS);\n    System.out.println("ran " + ran);\n  }\n}',
  options: ['ran [0, 1]', 'ran [1, 2]', 'ran [0, 1, 2]', 'ran [0, 2]'],
  answer: 3,
  explain: '**Vì sao:** task 0 chạy trên thread core, task 1 vào queue (đầy 1); task 2 đến khi queue đầy nên DiscardOldestPolicy bỏ task cũ nhất (task 1) và đưa task 2 vào queue. Sau khi bật latch chỉ task 0 và task 2 chạy, nên output thật là ran [0, 2]. Phương án [0, 1] sai vì task 1 bị bỏ; [1, 2] sai vì task 0 vẫn chạy; [0, 1, 2] sai vì không có policy nào giữ cả ba khi queue đầy. DiscardOldestPolicy phù hợp khi dữ liệu mới quan trọng hơn dữ liệu cũ; với nghiệp vụ không được mất thì dùng AbortPolicy/CallerRunsPolicy hoặc outbox.'
}
);
