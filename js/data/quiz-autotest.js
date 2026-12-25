/* Multiple-choice bank: automation test. Format: AGENTS.md mục 4 */
(window.QUIZ = window.QUIZ || []).push(
{
  id: 'qz-autotest-001',
  topic: 'autotest', level: 'mid',
  q: 'Trong Playwright, Locator {{getByRole}} khác {{locator}} thường ở điểm nào?',
  options: [
    'Locator chỉ trả về phần tử đầu tiên trong DOM và không tự chờ khi UI còn tải',
    'Locator là mô tả lazy, tự retry action cho đến khi điều kiện thoả hoặc timeout',
    'Locator chỉ nhận CSS selector, không hỗ trợ role, text hay test-id',
    'Locator không thể truyền vào assertion, phải dùng elementHandle'
  ],
  answer: 1,
  explain: `**Đáp án đúng: Locator lazy + auto-retry.** Locator không query DOM ngay; nó lưu "cách tìm" và Playwright tự chờ phần tử sẵn sàng trước khi click/fill/assert.

### Vì sao các phương án còn lại sai
- **Chỉ trả về phần tử đầu tiên và không tự chờ**: đó là hành vi của {{querySelector}} một lần, không phải Locator; action/assertion của Playwright tự chờ đến khi phần tử sẵn sàng.
- **Chỉ nhận CSS selector**: Playwright Locator hỗ trợ role, text, test-id, XPath và CSS, nên cách này rất hẹp so với nhu cầu thực tế.
- **Không truyền vào assertion**: {{expect(locator)}} là cách chuẩn để assert; Locator được thiết kế để dùng với assertion thay vì phải chuyển qua elementHandle.`
},
{
  id: 'qz-autotest-002',
  topic: 'autotest', level: 'senior',
  q: 'Auto-wait của Playwright chờ những điều kiện nào trước khi thực hiện click? (Chọn 3)',
  multi: true,
  options: [
    'Phần tử attached vào DOM',
    'Phần tử visible và stable (không animation)',
    'Phần tử có text mong muốn',
    'Phần tử enabled và không bị che bởi overlay'
  ],
  answer: [0, 1, 3],
  explain: `**Đáp án đúng: attached + visible/stable + enabled/không bị che.** Playwright click auto-wait kiểm tra attached, visible, stable, enabled, nhận events (không bị overlay). Text cụ thể không phải điều kiện auto-wait.

### Vì sao các phương án còn lại sai
- **Có text mong muốn**: Playwright không chờ text cụ thể; đó là assertion của bạn.`
},
{
  id: 'qz-autotest-003',
  topic: 'autotest', level: 'mid',
  q: 'Page Object Model (POM) giúp gì nhiều nhất trong test automation?',
  options: [
    'Tăng tốc chạy test bằng cách bỏ toàn bộ cơ chế retry và tự động hoá',
    'Tách locator và hành động theo màn hình, giảm trùng lặp và dễ bảo trì khi UI đổi',
    'Thay thế hoàn toàn framework test runner như JUnit hoặc TestNG bằng POM',
    'Tự động sinh test case và dữ liệu từ giao diện người dùng qua codegen'
  ],
  answer: 1,
  explain: `**Đáp án đúng: tách locator/hành động theo màn hình.** POM đóng gói selector và interaction trong class; khi UI đổi chỉ sửa một chỗ.

### Vì sao các phương án còn lại sai
- **Tăng tốc bằng cách bỏ retry**: retry là cơ chế framework, POM không liên quan; bỏ retry thường làm test flaky hơn.
- **Thay thế hoàn toàn test runner**: POM là pattern tổ chức code, JUnit/TestNG vẫn là engine chạy test.
- **Tự động sinh test và dữ liệu**: đó là codegen/recorder hoặc thư viện giả lập dữ liệu, không phải POM.`
},
{
  id: 'qz-autotest-004',
  topic: 'autotest', level: 'mid',
  q: 'Trong JUnit 5, annotation nào dùng để chạy method trước mỗi test?',
  options: ['@BeforeAll', '@BeforeEach', '@AfterEach', '@Test'],
  answer: 1,
  explain: `**Đáp án đúng: @BeforeEach.** Chạy trước từng @Test method; @BeforeAll chạy một lần trước tất cả test trong class.

### Vì sao các phương án còn lại sai
- **@BeforeAll**: một lần cho cả class, thường init tài nguyên nặng.
- **@AfterEach**: chạy sau mỗi test.
- **@Test**: đánh dấu test method, không phải setup.`
},
{
  id: 'qz-autotest-005',
  topic: 'autotest', level: 'mid',
  q: 'REST Assured thường được dùng để làm gì trong automation?',
  options: [
    'Điều khiển trình duyệt để chạy test E2E',
    'Kiểm thử API REST với cú pháp given/when/then',
    'Quản lý context và cửa sổ của trình duyệt',
    'Tạo báo cáo test theo phong cách Allure'
  ],
  answer: 1,
  explain: `**Đáp án đúng: kiểm thử API REST.** REST Assured cung cấp DSL given().when().then() để assert status, body, header.

### Vì sao các phương án còn lại sai
- **Điều khiển trình duyệt để chạy test E2E**: đó là Playwright/Selenium, chúng làm việc với browser chứ không chỉ HTTP.
- **Quản lý context và cửa sổ của trình duyệt**: thuộc Playwright, không phải REST Assured.
- **Tạo báo cáo theo phong cách Allure**: Allure là công cụ report riêng; REST Assured chỉ gửi và assert request.`
},
{
  id: 'qz-autotest-006',
  topic: 'autotest', level: 'mid',
  q: 'Cucumber-JVM dùng ngôn ngữ Gherkin để làm gì?',
  options: [
    'Viết logic test bằng Java trực tiếp, không qua file .feature',
    'Mô tả hành vi bằng Given/When/Then mà business có thể đọc',
    'Chạy toàn bộ test song song trên nhiều máy để giảm thời gian',
    'Quản lý dependency và build dự án bằng Maven hoặc Gradle'
  ],
  answer: 1,
  explain: `**Đáp án đúng: mô tả hành vi Given/When/Then.** File .feature là spec sống, glue code Java map từng step.

### Vì sao các phương án còn lại sai
- **Viết logic test bằng Java trực tiếp, không qua file .feature**: Gherkin không phải Java; code Java là glue code riêng, không thay thế phần mô tả hành vi.
- **Chạy toàn bộ test song song trên nhiều máy**: do test runner hoặc cấu hình CI, không phải chức năng của Cucumber-JVM.
- **Quản lý dependency và build dự án**: do pom.xml/build tool, Cucumber chỉ đọc file .feature và nối step với code Java.`
},
{
  id: 'qz-autotest-007',
  topic: 'autotest', level: 'senior',
  q: 'Khi test flaky (thỉnh thoảng fail), cách xử lý nào hợp lý nhất? (Chọn 2)',
  multi: true,
  options: [
    'Thêm retry vô điều kiện cho mọi test',
    'Phân tích root cause: timing, shared state, data phụ thuộc',
    'Cô lập test và thêm wait/assertion rõ ràng',
    'Xoá test để CI xanh'
  ],
  answer: [1, 2],
  explain: `**Đáp án đúng: phân tích root cause + cô lập.** Flaky thường do race condition, shared state, dữ liệu không deterministic.

### Vì sao các phương án còn lại sai
- **Retry vô điều kiện**: che giấu lỗi, làm chậm CI.
- **Xoá test**: mất coverage, không giải quyết vấn đề.`
},
{
  id: 'qz-autotest-008',
  topic: 'autotest', level: 'mid',
  q: 'Playwright storageState thường dùng để làm gì?',
  options: [
    'Lưu ảnh chụp màn hình làm baseline cho so sánh giao diện',
    'Lưu file trace để xem timeline và sự kiện network của test',
    'Lưu cookie/localStorage để tái sử dụng session đăng nhập',
    'Lưu toàn bộ traffic HTTP ra file HAR để phân tích khi cần'
  ],
  answer: 2,
  explain: `**Đáp án đúng: lưu trạng thái auth.** storageState lưu cookie/localStorage; test sau load vào context để bỏ qua bước login.

### Vì sao các phương án còn lại sai
- **Lưu ảnh chụp màn hình làm baseline**: dùng toMatchSnapshot, không liên quan tới phiên đăng nhập.
- **Lưu file trace**: dùng tracing.start/stop để ghi timeline, không lưu cookie.
- **Lưu traffic HTTP ra HAR**: dùng recordHar, hữu ích để phân tích mạng chứ không tái sử dụng session.`
},
{
  id: 'qz-autotest-009',
  topic: 'autotest', level: 'mid',
  q: 'Playwright tracing (trace.zip) hữu ích nhất khi nào?',
  options: [
    'Khi cần tăng tốc test bằng cách bỏ qua các bước chờ tự động',
    'Khi cần chạy nhiều test song song trên nhiều máy để giảm thời gian',
    'Khi cần debug test fail bằng timeline, network, console, screenshot',
    'Khi cần sinh mã test tự động từ một phiên làm việc trên giao diện'
  ],
  answer: 2,
  explain: `**Đáp án đúng: debug test fail.** Trace viewer cho xem timeline, DOM snapshot, network, console.

### Vì sao các phương án còn lại sai
- **Tăng tốc bằng cách bỏ qua bước chờ**: tracing thêm overhead, không làm test nhanh hơn.
- **Chạy nhiều test song song**: do worker/sharding, không phải tracing.
- **Sinh mã test tự động**: đó là codegen, không phải trace.`
},
{
  id: 'qz-autotest-010',
  topic: 'autotest', level: 'mid',
  q: 'Sharding trong CI với Playwright/TestNG giúp gì?',
  options: [
    'Tự động sửa lỗi trong test và chấp nhận kết quả mới',
    'Giảm số lượng test trong suite để toàn bộ bài chạy nhanh hơn',
    'Chia suite test thành nhiều phần chạy song song trên nhiều máy',
    'Tạo báo cáo chi tiết cho từng kết quả chạy của suite'
  ],
  answer: 2,
  explain: `**Đáp án đúng: chia suite chạy song song.** Sharding phân bổ test theo shard index/total để giảm tổng thời gian.

### Vì sao các phương án còn lại sai
- **Tự động sửa lỗi trong test**: sharding không sửa logic test, chỉ phân bổ việc chạy.
- **Giảm số lượng test**: không giảm số test, chỉ chia danh sách cho nhiều máy/worker.
- **Tạo báo cáo chi tiết**: Allure/report tool riêng, không phải cơ chế sharding.`
},
{
  id: 'qz-autotest-011',
  topic: 'autotest', level: 'mid',
  q: 'WireMock thường được dùng trong automation để làm gì?',
  options: [
    'Mock HTTP endpoint của dependency bên ngoài',
    'Chạy trình duyệt và thực hiện test E2E',
    'Quản lý migration cho cơ sở dữ liệu',
    'Sinh dữ liệu giả (fake data) cho test case'
  ],
  answer: 0,
  explain: `**Đáp án đúng: mock HTTP endpoint.** WireMock trả response giả lập để test độc lập với service thật.

### Vì sao các phương án còn lại sai
- **Chạy trình duyệt và thực hiện test E2E**: đó là Playwright/Selenium, không phải WireMock.
- **Quản lý migration cho cơ sở dữ liệu**: Flyway/Liquibase lo việc này.
- **Sinh dữ liệu giả cho test case**: thư viện fake data lo việc này, không mô phỏng HTTP.`
},
{
  id: 'qz-autotest-012',
  topic: 'autotest', level: 'mid',
  q: 'Testcontainers trong automation test giúp gì?',
  options: [
    'Khởi động dependency thật (DB, Kafka, Redis) trong container cho test',
    'Chạy toàn bộ test suite trên cloud của nhà cung cấp (dịch vụ đám mây)',
    'Mock toàn bộ request network để test không cần hệ thống thật',
    'Tạo báo cáo test và thống kê kết quả cho từng build (Allure)'
  ],
  answer: 0,
  explain: `**Đáp án đúng: dependency thật trong container.** Testcontainers spin up DB/message broker thật để test integration đáng tin cậy.

### Vì sao các phương án còn lại sai
- **Chạy toàn bộ test suite trên cloud**: không phải mục đích; Testcontainers quản lý container cục bộ.
- **Mock toàn bộ request network**: đó là WireMock/mock server, không khởi động dependency thật.
- **Tạo báo cáo và thống kê**: Allure/report tool riêng, không phải chức năng Testcontainers.`
},
{
  id: 'qz-autotest-013',
  topic: 'autotest', level: 'mid',
  q: 'Appium 2 được dùng để automation loại ứng dụng nào?',
  options: [
    'Ứng dụng desktop trên Windows',
    'API backend phía server',
    'Cơ sở dữ liệu quan hệ (RDBMS)',
    'Mobile native/hybrid/webview'
  ],
  answer: 3,
  explain: `**Đáp án đúng: mobile.** Appium 2 tự động hóa mobile app (iOS/Android) qua WebDriver protocol.

### Vì sao các phương án còn lại sai
- **Ứng dụng desktop trên Windows**: Playwright/Selenium làm việc với desktop/web, không phải Appium.
- **API backend phía server**: REST Assured/Postman dùng để gọi API, không tự động hóa app.
- **Cơ sở dữ liệu quan hệ**: JDBC/test query dùng để đọc dữ liệu, không điều khiển ứng dụng.`
},
{
  id: 'qz-autotest-014',
  topic: 'autotest', level: 'mid',
  q: 'Trong Playwright, getByTestId thường phụ thuộc vào attribute nào?',
  options: ['data-testid', 'data-test-id', 'data-test', 'data-attr'],
  answer: 0,
  explain: `**Đáp án đúng: data-testid.** Mặc định getByTestId tìm thuộc tính data-testid trên phần tử; bạn có thể đổi tên thuộc tính bằng cấu hình testIdAttribute nếu team dùng quy ước khác.

### Vì sao các phương án còn lại sai
- **data-test-id**: đây là quy ước khác, không phải mặc định; muốn dùng phải cấu hình testIdAttribute, nếu không getByTestId sẽ không khớp.
- **data-test**: không phải thuộc tính mặc định của getByTestId; cũng phải cấu hình mới hoạt động.
- **data-attr**: không liên quan tới dữ liệu test; muốn tìm theo thuộc tính này cần locator riêng hoặc thêm data-testid.`
},
{
  id: 'qz-autotest-015',
  topic: 'autotest', level: 'senior',
  multi: true,
  q: 'Những practice nào giúp test automation bền vững trong CI? (Chọn 2)',
  options: [
    'Test độc lập, không phụ thuộc thứ tự',
    'Dùng locator ổn định (role/test-id) thay vì CSS giòn',
    'Chia sẻ state giữa các test để nhanh hơn',
    'Bỏ assertion để tránh fail'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: test độc lập + locator ổn định.** Độc lập giúp chạy song song/shard; locator ổn định giảm flaky.

### Vì sao các phương án còn lại sai
- **Chia sẻ state**: gây coupling và flaky.
- **Bỏ assertion**: mất ý nghĩa test.`
},
{
  id: 'qz-autotest-016',
  topic: 'autotest', level: 'mid',
  q: 'Trong Playwright for Java, mối quan hệ giữa {{Browser}}, {{BrowserContext}} và {{Page}} được mô tả đúng nhất là gì?',
  options: [
    'Mỗi Browser chỉ tạo được một Page duy nhất và mọi Page trong Browser chia sẻ chung cookie/session trong mọi trường hợp',
    'BrowserContext là một tab; mỗi Context chứa nhiều Browser và tất cả chúng dùng chung một session trong cùng Browser',
    'Browser đại diện tiến trình trình duyệt, BrowserContext là phiên cô lập (cookie/storage riêng), Page là một tab trong Context',
    'Page và BrowserContext là cùng một đối tượng, chỉ khác nhau ở tên method gọi trên API, thực ra là hai class khác nhau'
  ],
  answer: 2,
  explain: `**Tóm tắt:** {{Browser}} (trình duyệt) -> {{BrowserContext}} (phiên cô lập) -> {{Page}} (tab). Đây là mô hình giúp test chạy song song mà không dính session.

**Giải thích từng bước:**
- **Browser (cái gì):** đối tượng đại diện một tiến trình trình duyệt (Chromium/Firefox/WebKit) mà Playwright điều khiển. Bạn thường tạo một Browser cho cả suite để tiết kiệm thời gian khởi động.
- **BrowserContext (vì sao cần):** giống một "profile ẩn danh" riêng: có cookie, localStorage, sessionStorage, quyền (permission) riêng. Hai Context trong cùng Browser không nhìn thấy dữ liệu của nhau. Nhờ vậy mỗi test có thể đăng nhập tài khoản khác nhau mà không cần mở trình duyệt mới.
- **Page (hoạt động thế nào):** một tab/trang trong Context. Mọi thao tác như {{page.navigate()}}, {{page.locator()}} đều diễn ra trên Page.

**Ví dụ (Java):**
~~~java
try (Playwright pw = Playwright.create()) {
  Browser browser = pw.chromium().launch();
  // Mỗi test tạo context riêng -> session cô lập
  BrowserContext ctx = browser.newContext();
  Page page = ctx.newPage();
  page.navigate("https://example.com");
}
~~~

**Lỗi hay gặp:** Tái sử dụng cùng một Context cho nhiều test làm cookie/state "rò rỉ" sang test sau, gây flaky (test lúc pass lúc fail). Nên tạo Context mới trong {{@BeforeEach}} và đóng trong {{@AfterEach}}.

> Senior tip: Tạo 1 Browser cho worker, nhưng 1 BrowserContext cho mỗi test. Pattern này cho tốc độ tốt (không launch browser lặp lại) mà vẫn cô lập dữ liệu.

### Vì sao các phương án còn lại sai
- **Mỗi Browser một Page và cookie chung**: Sai cả hai ý. Một Browser tạo được nhiều Context/Page; cookie thuộc Context, không chia sẻ toàn Browser.
- **Context là tab chứa nhiều Browser**: Đảo ngược hoàn toàn thứ bậc; một Context chứa nhiều Page, không phải nhiều Browser.
- **Page và Context cùng đối tượng**: Sai. Chúng là class khác nhau với API khác nhau (Context quản lý storage/route; Page quản lý điều hướng/DOM).`
},
{
  id: 'qz-autotest-017',
  topic: 'autotest', level: 'senior',
  q: 'Bạn muốn chọn nút "Đăng nhập" một cách bền vững (ít gãy khi UI đổi class/CSS). Trong Playwright for Java, locator nào ưu tiên nhất theo khuyến nghị accessibility?',
  options: [
    '{{page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Đăng nhập"))}}',
    'Dùng CSS phức tạp với nhiều class và thứ tự phần tử để cố định nút Đăng nhập',
    'Dùng XPath theo class để tìm button chứa chuỗi login trong thuộc tính class',
    'Dùng CSS theo vị trí để chọn button thứ hai trong cây div bọc ngoài (gãy khi cấu trúc HTML thay đổi)'
  ],
  answer: 0,
  explain: `**Tóm tắt:** Ưu tiên {{getByRole}} (vai trò accessibility) vì nó gắn với ý nghĩa của phần tử, không phụ thuộc chi tiết CSS/DOM dễ thay đổi.

**Giải thích từng bước:**
- **Accessibility role là gì:** Trình duyệt gán "vai trò" cho phần tử (button, link, textbox...) để công cụ hỗ trợ (screen reader - phần mềm đọc màn hình cho người khiếm thị) hiểu. Playwright tận dụng chính thông tin này để tìm phần tử.
- **Vì sao bền vững:** Tên nút "Đăng nhập" và vai trò button thường ổn định theo yêu cầu nghiệp vụ; class CSS {{btn-primary}} hay cấu trúc {{div > div:nth-child(2)}} thay đổi khi designer chỉnh giao diện.
- **Cách hoạt động:** {{getByRole(AriaRole.BUTTON, ...setName("Đăng nhập"))}} tìm phần tử có role button và accessible name khớp "Đăng nhập". Playwright cũng auto-wait phần tử xuất hiện và sẵn sàng.

**Ví dụ (Java):**
~~~java
page.getByRole(AriaRole.BUTTON,
    new Page.GetByRoleOptions().setName("Đăng nhập")).click();
~~~

**Lỗi hay gặp:** Dùng CSS selector dài; khi thêm một {{div}} bọc ngoài, selector gãy hàng loạt. Hoặc text hiển thị có khoảng trắng khác biệt - có thể dùng regex {{Pattern.compile("Đăng nhập")}}.

> Senior tip: Thứ tự ưu tiên locator: getByRole/getByLabel (ngữ nghĩa) > getByTestId (hợp đồng test) > CSS/XPath (phương án cuối). Nếu không có role phù hợp, đề nghị team thêm {{data-testid}} thay vì viết XPath brittle (giòn).

### Vì sao các phương án còn lại sai
- **CSS phức tạp với nhiều class và thứ tự phần tử**: Phụ thuộc tên class; refactor CSS hoặc đổi theme làm test gãy.
- **XPath theo class**: Vẫn bám class và cú pháp dài, khó đọc/bảo trì.
- **CSS theo vị trí trong cây div**: Cực kỳ giòn; thêm/xóa phần tử anh em làm index đổi.`
},
{
  id: 'qz-autotest-018',
  topic: 'autotest', level: 'senior',
  multi: true,
  q: 'Khi dùng {{getByTestId}} trong Playwright for Java, những phát biểu nào đúng? (Chọn 2)',
  options: [
    '{{getByTestId("submit")}} tìm phần tử theo attribute {{id="submit"}} mặc định',
    '{{getByTestId}} là hợp đồng giữa dev và QA: ổn định khi text/CSS đổi, miễn là attribute test id được giữ',
    'Có thể đổi tên attribute mặc định ({{data-testid}}) sang tên khác bằng cấu hình {{setTestIdAttribute}}',
    '{{getByTestId}} tự động dịch text nên dùng tốt cho ứng dụng đa ngôn ngữ'
  ],
  answer: [1, 2],
  explain: `**Tóm tắt:** {{getByTestId}} mặc định tìm {{data-testid}}, là "neo" ổn định do team kiểm soát; có thể đổi attribute qua {{setTestIdAttribute}}.

**Giải thích từng bước:**
- **getByTestId là gì:** Cách định vị phần tử dựa trên một attribute dành riêng cho test (mặc định {{data-testid}}). Ví dụ HTML: {{<button data-testid="submit">Gửi</button>}} -> {{page.getByTestId("submit")}}.
- **Vì sao cần:** Khi UI không có role/label rõ (icon button, canvas...), hoặc text thay đổi theo ngôn ngữ, test id cho một điểm bám ổn định.
- **Đổi attribute mặc định:** Một số codebase dùng {{data-test}}, {{data-qa}}... Playwright cho phép cấu hình toàn cục:
~~~java
playwright.selectors().setTestIdAttribute("data-test");
// sau đó getByTestId("submit") sẽ tìm data-test="submit"
~~~

**Lỗi hay gặp:** Lạm dụng test id cho mọi thứ thay vì dùng getByRole/getByLabel trước - làm mất cơ hội phát hiện vấn đề accessibility. Hoặc dev xóa attribute khi refactor vì "không dùng ở production".

> Senior tip: Dùng test id như phương án thứ hai: ưu tiên role/label. Thống nhất tên attribute trong dự án và thêm rule lint/review để không ai xóa nhầm {{data-testid}}.

### Vì sao các phương án còn lại sai
- **Tìm theo {{id}} mặc định**: Sai. Mặc định là {{data-testid}}. Muốn tìm {{id}} dùng {{page.locator("#submit")}}.
- **Tự dịch text cho đa ngôn ngữ**: Sai. Test id là chuỗi cố định bạn gán, không liên quan i18n/translation.`
},
{
  id: 'qz-autotest-019',
  topic: 'autotest', level: 'senior',
  q: 'Đoạn code Playwright for Java sau gặp vấn đề gì? {{Locator msg = page.locator(".toast"); if (msg.isVisible()) msg.click();}}',
  options: [
    'Thêm một sleep cố định 5 giây trước khi kiểm tra để đảm bảo toast đã kịp hiện trên màn hình dù làm chậm test',
    'Phải dùng getByText thay vì locator với class để tránh lỗi tìm phần tử theo CSS selector và tránh brittle',
    'locator() không trả về đối tượng Locator hợp lệ, nên đoạn code này không thể biên dịch và chạy được',
    '{{isVisible()}} không auto-wait như action/assertion: có thể trả {{false}} ngay cả khi toast sắp hiện (race condition)'
  ],
  answer: 3,
  explain: `**Tóm tắt:** {{isVisible()}} (kiểm tra tức thời) không có cơ chế auto-wait; trong khi UI render bất đồng bộ, bạn dễ gặp race condition (đua thời gian - kiểm tra trước khi phần tử kịp xuất hiện).

**Giải thích từng bước:**
- **Auto-wait là gì:** Với action ({{click}}, {{fill}}) và web-first assertion ({{assertThat(locator).isVisible()}}), Playwright tự lặp kiểm tra cho đến khi điều kiện thỏa hoặc hết timeout. Điều này giúp test ổn định khi mạng/UI chậm.
- **isVisible() khác gì:** {{locator.isVisible()}} trả về kết quả ngay tại thời điểm gọi, không chờ. Nếu toast (thông báo bật lên) render sau 200ms, lệnh {{if}} có thể bỏ lỡ.
- **Cách sửa đúng:**
~~~java
Locator msg = page.locator(".toast");
assertThat(msg).isVisible(); // web-first, tự chờ
msg.click();
~~~
Hoặc nếu toast có thể không xuất hiện: dùng {{waitFor}} với timeout phù hợp và xử lý logic rõ ràng.

**Lỗi hay gặp:** Rải {{Thread.sleep}}/{{waitForTimeout}} khắp nơi để "vá" timing - làm test chậm và vẫn flaky khi môi trường chậm hơn bình thường.

> Senior tip: Quy tắc vàng - dùng action/assertion để chờ, tránh {{isVisible()}}/{{count()}} tức thời trong logic rẽ nhánh trừ khi bạn chủ đích kiểm tra trạng thái hiện tại. Không dùng {{waitForTimeout}} cố định.

### Vì sao các phương án còn lại sai
- **Thêm sleep cố định 5 giây**: Chờ cứng là anti-pattern (cách làm tệ), không giải quyết gốc và làm suite chậm.
- **Phải dùng {{getByText}}**: Không bắt buộc; vấn đề ở đây là cơ chế chờ, không phải loại locator.
- **{{locator()}} không hợp lệ**: Sai. {{page.locator()}} trả về Locator hợp lệ; cú pháp đúng.`
},
{
  id: 'qz-autotest-020',
  topic: 'autotest', level: 'mid',
  q: 'Trong Playwright for Java, điểm khác biệt chính giữa web-first assertion {{assertThat(locator).hasText("OK")}} và kiểm tra thủ công {{locator.textContent().equals("OK")}} là gì?',
  options: [
    '{{assertThat}} chỉ dùng được với {{getByRole}} còn {{textContent}} dùng được cho mọi loại locator, kể cả locator CSS và XPath',
    'Hai cách hoàn toàn tương đương về cơ chế chờ và cách xử lý khi phần tử chưa sẵn sàng để đọc text hiện tại, nên có thể dùng bất kỳ cách nào',
    '{{textContent()}} luôn ném exception nếu phần tử chưa có text hoặc chưa xuất hiện trong DOM nên code dễ lỗi và không tự retry',
    '{{assertThat(locator).hasText(...)}} là web-first assertion: tự retry/đợi đến khi text khớp hoặc timeout; {{textContent()}} lấy giá trị tức thời'
  ],
  answer: 3,
  explain: `**Tóm tắt:** Web-first assertion ({{assertThat(locator)...}}) tự động chờ giá trị khớp; lấy {{textContent()}} rồi so sánh là kiểm tra một lần, dễ fail khi nội dung cập nhật bất đồng bộ.

**Giải thích từng bước:**
- **Web-first assertion là gì:** API {{com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat}} được thiết kế cho UI động. Nó lặp lại việc đọc DOM và so sánh cho đến khi pass hoặc hết timeout (mặc định ~5s).
- **Vì sao cần:** Sau khi bấm "Lưu", label có thể đổi từ "Đang lưu..." sang "OK" sau vài trăm ms. {{assertThat(locator).hasText("OK")}} sẽ chờ; còn {{textContent()}} có thể đọc trúng "Đang lưu...".
- **Ví dụ (Java):**
~~~java
import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;
page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Lưu")).click();
assertThat(page.locator(".status")).hasText("OK"); // tự chờ
~~~

**Lỗi hay gặp:** Lấy {{String t = locator.textContent();}} rồi {{assertEquals("OK", t)}} - biến {{t}} là snapshot cũ, không bao giờ tự cập nhật. Cũng dễ gặp {{null}} nếu gọi quá sớm.

> Senior tip: Với mọi kiểm tra trạng thái UI, dùng {{assertThat(locator)...}} ({{isVisible}}, {{hasText}}, {{hasAttribute}}, {{hasCount}}). Chỉ dùng {{textContent()}} khi bạn cần trích xuất dữ liệu để xử lý logic, và khi đó hãy đảm bảo đã chờ điều kiện ổn định trước.

### Vì sao các phương án còn lại sai
- **{{assertThat}} chỉ dùng với {{getByRole}}**: Sai. Nó nhận bất kỳ {{Locator}} nào, kể cả locator CSS hoặc XPath.
- **Hoàn toàn tương đương**: Sai về cơ chế chờ - đây là điểm khác biệt cốt lõi.
- **{{textContent()}} luôn ném exception**: Không chính xác; nó có thể trả {{null}} hoặc chuỗi rỗng tùy trạng thái, và không có retry.`
},
{
  id: 'qz-autotest-021',
  topic: 'autotest', level: 'mid',
  q: 'Bạn có file {{auth.json}} lưu {{storageState}} sau khi đăng nhập. Cách dùng lại session này trong Playwright for Java để bỏ qua bước login ở test khác là gì?',
  options: [
    '{{browser.newContext(new Browser.NewContextOptions().setStorageStatePath(Paths.get("auth.json")))}}',
    '{{page.navigate("auth.json")}} rồi {{page.reload()}}',
    '{{browser.launch(new BrowserType.LaunchOptions().setStorageState("auth.json"))}}',
    'Copy nội dung {{auth.json}} vào {{localStorage}} bằng {{page.evaluate}} sau mỗi {{click}}'
  ],
  answer: 0,
  explain: `**Tóm tắt:** Truyền {{storageState}} (trạng thái lưu trữ: cookie + localStorage) vào {{BrowserContext}} khi tạo; Context mới sẽ khởi động với session đã đăng nhập.

**Giải thích từng bước:**
- **storageState là gì:** Một file JSON chứa cookie và origin storage mà Playwright xuất ra từ một Context đã đăng nhập. Nó giống việc bạn "mang theo" phiên đăng nhập.
- **Vì sao cần:** Đăng nhập qua UI tốn thời gian và hay flaky; nếu 50 test đều login, suite chậm và dễ fail do trang login. Dùng lại session giúp test tập trung vào chức năng cần kiểm tra.
- **Hoạt động thế nào:**
~~~java
// Lưu (chạy 1 lần, ví dụ global setup)
context.storageState(new BrowserContext.StorageStateOptions()
    .setPath(Paths.get("auth.json")));
// Tái sử dụng
BrowserContext ctx = browser.newContext(
    new Browser.NewContextOptions()
        .setStorageStatePath(Paths.get("auth.json")));
Page page = ctx.newPage();
page.navigate("https://app.example.com/dashboard"); // đã đăng nhập
~~~

**Lỗi hay gặp:** Session hết hạn (token expiry) làm test fail hàng loạt - cần cơ chế refresh {{auth.json}} định kỳ. Hoặc commit {{auth.json}} chứa token thật vào git (lộ bí mật).

> Senior tip: Tạo storageState trong global setup bằng API login (nhanh, ổn định) thay vì login qua UI. Thêm {{auth.json}} vào {{.gitignore}}. Với nhiều vai trò (admin/user), tạo nhiều file state.

### Vì sao các phương án còn lại sai
- **{{page.navigate("auth.json")}}**: Điều hướng trang web, không nạp trạng thái xác thực vào context.
- **{{setStorageState}} trên {{launch}}**: {{LaunchOptions}} không có option này; storageState thuộc {{BrowserContext}}, không thuộc Browser.
- **{{page.evaluate}} chèn localStorage sau mỗi click**: Cách thủ công, dễ sai (thiếu cookie/httpOnly, sai origin/timing) và không thực tế.`
},
{
  id: 'qz-autotest-022',
  topic: 'autotest', level: 'senior',
  q: 'Bạn cần chặn mọi request ảnh (PNG, JPG) để test chạy nhanh hơn. API Playwright for Java nào phù hợp nhất?',
  options: [
    '{{page.waitForRequest("**/*.png")}} chỉ chờ ảnh tải xong, không chặn request',
    '{{browser.newContext().route(...)}} nhưng phải gọi sau {{page.navigate()}} để chặn ảnh',
    'Gọi {{page.route(...)}} cho cả mẫu ảnh PNG và JPG trước khi điều hướng, rồi {{route.abort()}} để chặn',
    '{{page.setExtraHTTPHeaders(...)}} với header {{Accept: text/html}} để chặn ảnh theo pattern và lọc nội dung request theo URL'
  ],
  answer: 2,
  explain: `**Tóm tắt:** {{page.route(urlPattern, handler)}} cho phép chặn, sửa, hoặc giả lập (mock) network request; gọi {{route.abort()}} để hủy request.

**Giải thích từng bước:**
- **Network routing là gì:** Playwright có thể can thiệp vào các request mà trang gửi đi (ảnh, API, script...). Bạn đăng ký một pattern (mẫu URL) và một handler (hàm xử lý).
- **Vì sao cần:** Chặn tài nguyên nặng (ảnh, font, analytics) giúp test nhanh và ổn định hơn khi không cần kiểm tra chúng. Cũng dùng để mock API trả dữ liệu cố định.
- **Hoạt động thế nào:**
~~~java
// Đăng ký TRƯỚC khi điều hướng để không bỏ lỡ request
page.route("**/*.{png,jpg,jpeg}", route -> route.abort());
page.navigate("https://example.com");
~~~
Pattern {{**}} khớp mọi đường dẫn. Handler nhận {{Route}}; bạn có thể {{abort()}}, {{fulfill()}} (trả response giả), hoặc {{resume()}} (cho đi tiếp, có thể sửa header).

**Lỗi hay gặp:** Đăng ký route sau {{navigate()}} - các request ảnh đã gửi đi rồi. Hoặc {{abort()}} nhầm request API quan trọng làm trang lỗi.

> Senior tip: Đăng ký route trước hành động kích hoạt request. Để mock API có chọn lọc, match theo URL/path cụ thể thay vì wildcard rộng. Có thể đặt route ở {{context.route(...)}} để áp dụng cho mọi page trong context.

### Vì sao các phương án còn lại sai
- **{{waitForRequest}}**: Chỉ chờ/lắng nghe request xảy ra, không chặn hay sửa nó.
- **{{context.route}} phải gọi sau {{navigate()}}**: Sai về timing; route phải đăng ký trước khi request phát sinh. (Đặt ở context là hợp lệ, nhưng mô tả thời điểm sai.)
- **{{setExtraHTTPHeaders}} với {{Accept}}**: Chỉ thêm header cho request trang gửi; không chặn request ảnh theo pattern.`
},
{
  id: 'qz-autotest-023',
  topic: 'autotest', level: 'mid',
  q: 'Trang thanh toán nhúng form thẻ trong một {{<iframe>}}. Cách tương tác đúng với ô nhập số thẻ trong Playwright for Java là gì?',
  options: [
    '{{page.locator("#card-number").fill("4111111111111111")}} vì Playwright tự tìm trong mọi iframe',
    '{{page.evaluate("document.querySelector(\'iframe\').contentDocument...")}}',
    'Chuyển hẳn sang {{browser.newPage()}} với URL của iframe',
    '{{page.frameLocator("iframe[name=\'card\']").getByLabel("Card number").fill("4111111111111111")}}'
  ],
  answer: 3,
  explain: `**Tóm tắt:** Dùng {{frameLocator}} để "đi vào" iframe rồi định vị phần tử bên trong; nó vẫn là Locator (lazy, auto-wait) và an toàn hơn truy cập DOM chéo frame.

**Giải thích từng bước:**
- **iframe là gì:** Một trang HTML nhúng bên trong trang khác (inline frame). Nội dung iframe có DOM (cây phần tử) riêng; JavaScript thông thường và locator trên {{page}} không tự động xuyên vào iframe.
- **frameLocator là gì:** API của Playwright tạo một "locator phạm vi iframe". Nó không trả về đối tượng {{Frame}} cứng mà trả về {{FrameLocator}} có thể chain (nối) tiếp {{getByRole/getByLabel/locator}}.
- **Hoạt động thế nào:**
~~~java
page.frameLocator("iframe[name='card']")
    .getByLabel("Card number")
    .fill("4111111111111111");
~~~
Playwright auto-wait iframe xuất hiện và phần tử bên trong sẵn sàng.

**Lỗi hay gặp:** Dùng {{page.frame("name")}} rồi giữ tham chiếu Frame cũ - nếu iframe bị reload/replace, tham chiếu hết hiệu lực (stale). {{frameLocator}} tránh vấn đề này vì nó resolve lại mỗi lần action.

> Senior tip: Ưu tiên {{frameLocator}} (locator semantics, resilient - bền khi frame reload) hơn {{page.frame()}}. Với iframe lồng nhau, chain: {{page.frameLocator("#outer").frameLocator("#inner").getByRole(...)}}.

### Vì sao các phương án còn lại sai
- **{{page.locator}} tự tìm trong mọi iframe**: Sai. Locator trên {{page}} chỉ tìm trong DOM chính (main frame), không tự xuyên iframe.
- **{{page.evaluate}} với {{contentDocument}}**: Thường bị chặn bởi same-origin policy (chính sách cùng nguồn gốc) nếu iframe khác domain, và mất auto-wait của Playwright.
- **{{browser.newPage()}} với URL iframe**: Nhiều iframe (đặc biệt payment) cần context/cookie/script của trang cha; mở URL riêng thường không tái hiện được hành vi thật.`
},
{
  id: 'qz-autotest-024',
  topic: 'autotest', level: 'senior',
  multi: true,
  q: 'Trang có nút "Tải báo cáo" mở tab mới và nút "Xuất CSV" kích hoạt tải file. Cách xử lý đúng trong Playwright for Java là gì? (Chọn 2)',
  options: [
    'Dùng {{page.waitForPopup(() -> page.getByText("Tải báo cáo").click())}} để bắt {{Page}} của tab mới',
    'Gọi {{Thread.sleep(3000)}} sau click rồi tìm tab mới bằng {{browser.contexts().get(0).pages()}}',
    'Dùng {{page.waitForDownload(() -> page.getByText("Xuất CSV").click())}} để nhận đối tượng {{Download}}',
    'Dùng {{page.waitForRequest(...)}} để nhận nội dung file CSV thay cho download'
  ],
  answer: [0, 2],
  explain: `**Tóm tắt:** Bắt sự kiện {{popup}} (tab/cửa sổ mới) bằng {{waitForPopup}} và sự kiện tải file bằng {{waitForDownload}} - cả hai cần đăng ký "chờ" cùng lúc với hành động click để không bỏ lỡ.

**Giải thích từng bước:**
- **Popup là gì:** Khi click mở {{target="_blank"}} hoặc {{window.open}}, trình duyệt tạo tab/Page mới. Playwright phát sự kiện popup trên Page gốc.
- **Download là gì:** Khi server trả header khiến trình duyệt tải file, Playwright phát sự kiện download.
- **Vì sao phải chờ song song với click:** Nếu click xong mới chờ, sự kiện có thể đã bắn ra và bị mất (race condition). Pattern chuẩn là truyền action vào hàm wait:
~~~java
Page popup = page.waitForPopup(() -> {
  page.getByText("Tải báo cáo").click();
});
popup.waitForLoadState();
assertThat(popup).hasTitle("Báo cáo");

Download download = page.waitForDownload(() -> {
  page.getByText("Xuất CSV").click();
});
download.saveAs(Paths.get("report.csv"));
~~~

**Lỗi hay gặp:** Sleep cố định rồi dò danh sách page - chậm và không ổn định. Hoặc quên {{waitForLoadState}} trên popup trước khi assert.

> Senior tip: Luôn dùng pattern {{waitForX(() -> action)}}. Với download, kiểm tra {{download.suggestedFilename()}} và nội dung file lưu ra để assert đúng dữ liệu, không chỉ tin rằng click không lỗi.

### Vì sao các phương án còn lại sai
- **{{Thread.sleep}} rồi dò {{pages()}}**: Chờ cứng, flaky, và code phức tạp không cần thiết khi đã có API sự kiện.
- **{{waitForRequest}} thay cho download**: Bắt được request mạng nhưng không cho bạn đối tượng {{Download}} (tên file gợi ý, luồng lưu file). Với response stream/attachment, xử lý thủ công rất rắc rối.`
},
{
  id: 'qz-autotest-025',
  topic: 'autotest', level: 'senior',
  q: 'Để debug một test Playwright for Java hay fail trên CI (khó tái hiện ở máy local), bạn bật tracing. Cấu hình nào thu thập trace đầy đủ cho việc phân tích sau đó?',
  options: [
    '{{browser.startTracing()}} và {{browser.stopTracing()}} là đủ để thu thập trace, không cần gắn với {{BrowserContext}} hay đặt đường dẫn file ra đĩa',
    'Chỉ cần {{page.screenshot()}} ngay khi test fail để có ảnh chụp màn hình cho việc phân tích sự cố sau này, không cần timeline hay network',
    'Bật {{setHeadless(false)}} để nhìn thấy lỗi trên màn hình thay vì dùng tracing cho các test chạy trên CI, vì CI thường không có display',
    '{{context.tracing().start(...)}} bật screenshots/snapshots/sources, {{context.tracing().stop(...)}} ghi ra trace.zip để mở bằng Trace Viewer'
  ],
  answer: 3,
  explain: `**Tóm tắt:** Tracing (ghi vết) được bật trên {{BrowserContext}}: {{start}} với screenshots/snapshots/sources, {{stop}} kèm đường dẫn {{trace.zip}}; mở bằng Trace Viewer để xem timeline, DOM snapshot, network, console.

**Giải thích từng bước:**
- **Tracing là gì:** Cơ chế ghi lại toàn bộ diễn biến test: từng action, ảnh chụp màn hình, snapshot DOM (trạng thái trang tại thời điểm đó), request/response mạng, log console, và mapping về dòng source code.
- **Vì sao cần:** CI thường chạy headless (không giao diện), khác hệ điều hành/mạng so với máy bạn. Trace cho phép "tua lại" chính xác lúc fail mà không cần chạy lại.
- **Hoạt động thế nào (Java):**
~~~java
context.tracing().start(new Tracing.StartOptions()
    .setScreenshots(true)  // ảnh từng bước
    .setSnapshots(true)    // DOM snapshot (xem lại được)
    .setSources(true));    // gắn dòng code
// ... chạy test ...
context.tracing().stop(new Tracing.StopOptions()
    .setPath(Paths.get("trace.zip")));
~~~
Mở file: {{mvn exec:java -e -D exec.mainClass=com.microsoft.playwright.CLI -D exec.args="show-trace trace.zip"}} (hoặc CLI tương ứng).

**Lỗi hay gặp:** Chỉ {{start}} mà quên {{stop}} khi test fail - cần đặt {{stop}} trong {{finally/@AfterEach}}. Hoặc luôn bật tracing cho mọi test (tốn I/O, chậm); thực tế hay bật "on-first-retry" hoặc khi fail.

> Senior tip: Trong CI, lưu {{trace.zip}} như build artifact chỉ khi test fail/retry. Kết hợp với {{setScreenshots}} và video nếu cần, nhưng trace thường đủ và giàu thông tin nhất.

### Vì sao các phương án còn lại sai
- **{{browser.startTracing()}} là đủ**: API tracing chính xác nằm trên {{context.tracing()}} (chuẩn Playwright Java). Đồng thời phải {{stop}} ra file mới phân tích được.
- **Chỉ {{page.screenshot()}} khi fail**: Chỉ có 1 ảnh tại thời điểm fail, thiếu timeline/network/DOM history - khó tìm nguyên nhân gốc.
- **Bật headed thay vì tracing**: CI thường không có display; và nhìn lúc chạy không giúp "tua lại" failure đã xảy ra.`
},
{
  id: 'qz-autotest-026',
  topic: 'autotest', level: 'mid',
  q: 'Suite Playwright có 200 test, chạy trên CI mất 40 phút. Bạn muốn chia đều cho 4 máy chạy song song. Cơ chế nào mô tả đúng cách sharding (chia mảnh) của Playwright?',
  options: [
    'Mỗi máy chạy với tham số dạng {{--shard=1/4}}, {{--shard=2/4}}... để nhận một phần test không trùng nhau',
    'Chạy cùng lệnh trên cả 4 máy; Playwright tự khóa file để tránh hai máy chạy cùng một test',
    'Copy 50 file test vào 4 repository khác nhau bằng tay rồi chạy riêng từng repository',
    'Sharding chỉ hoạt động với {{BrowserContext}} trong cùng một tiến trình, không dùng cho nhiều máy'
  ],
  answer: 0,
  explain: `**Tóm tắt:** Sharding chia danh sách test thành N mảnh; mỗi máy/tiến trình chạy một mảnh qua {{--shard=current/total}} (CLI) để giảm tổng thời gian (wall time).

**Giải thích từng bước:**
- **Sharding là gì:** Kỹ thuật phân mảnh (splitting) tập test. Ví dụ 200 test, {{1/4}} lấy khoảng 50 test đầu theo thứ tự xác định, {{2/4}} lấy 50 tiếp theo... Các mảnh không giao nhau.
- **Vì sao cần:** Một máy chạy tuần tự 40 phút; 4 máy shard song song có thể còn ~10 phút (cộng thêm chút overhead). CI pipeline phản hồi nhanh hơn.
- **Hoạt động thế nào:** Trong Playwright Test (Node) dùng {{--shard=1/4}}. Với Playwright for Java, sharding thường thực hiện ở tầng runner/build (ví dụ Maven Surefire chia theo module/fork, hoặc CI matrix gán shard index) hoặc dùng công cụ điều phối; nguyên tắc cốt lõi là mỗi worker nhận tập con không trùng.
~~~bash
# minh họa ý tưởng (CLI Playwright Test)
npx playwright test --shard=1/4
npx playwright test --shard=2/4
~~~

**Lỗi hay gặp:** Test phụ thuộc thứ tự hoặc chia sẻ dữ liệu - shard nào chạy trước/sau cũng được thì mới an toàn. Hoặc gộp report từ nhiều shard sai cách làm mất kết quả.

> Senior tip: Sharding chỉ hiệu quả khi test độc lập. Kết hợp sharding (nhiều máy) với parallel/workers (nhiều luồng trên một máy) nhưng chú ý tài nguyên CPU/RAM. Cân bằng mảnh nếu thời gian test lệch nhau (shard theo thời gian chạy lịch sử).

### Vì sao các phương án còn lại sai
- **Chạy cùng lệnh, tự khóa file**: Playwright không tự phân phối test qua nhiều máy độc lập bằng file lock như vậy.
- **Copy file test vào từng repository**: Thủ công, dễ sai/trùng/thiếu và không bảo trì được.
- **Chỉ trong cùng tiến trình**: Sai. Mục đích chính của sharding là scale ra nhiều máy/agent CI; trong một tiến trình người ta dùng workers/threads.`
},
{
  id: 'qz-autotest-027',
  topic: 'autotest', level: 'senior',
  q: 'Bạn muốn gọi trực tiếp REST API (ví dụ lấy token, tạo dữ liệu test) trong Playwright for Java mà không mở trình duyệt. Đối tượng nào phù hợp?',
  options: [
    '{{page.locator("body").evaluate(...)}} để gửi fetch từ bên trong trang, nhưng cần Page đang mở',
    '{{Browser.newPage()}} rồi điều hướng tới endpoint API để gọi request bằng trình duyệt',
    'Dùng {{java.net.HttpClient}} riêng và không thể chia sẻ cookie với browser context, phải tự quản lý',
    '{{playwright.request().newContext()}} hoặc {{context.request()}} để dùng {{APIRequestContext}}'
  ],
  answer: 3,
  explain: `**Tóm tắt:** {{APIRequestContext}} là client HTTP tích hợp của Playwright; có thể tạo độc lập ({{playwright.request()}}) hoặc gắn với {{BrowserContext}} ({{context.request()}}) để chia sẻ cookie/storage.

**Giải thích từng bước:**
- **APIRequestContext là gì:** Một đối tượng gửi HTTP request (GET/POST/PUT...) có sẵn trong Playwright, hỗ trợ baseURL, header mặc định, và parse response.
- **Vì sao cần:** Nhiều bước chuẩn bị dữ liệu (seed data) hoặc xác minh (verify) làm qua API nhanh và ổn định hơn UI. Ví dụ: tạo đơn hàng qua API, rồi mở UI kiểm tra hiển thị.
- **Hoạt động thế nào (Java):**
~~~java
APIRequestContext api = playwright.request().newContext(
    new APIRequest.NewContextOptions()
        .setBaseURL("https://api.example.com"));
APIResponse res = api.post("/login",
    RequestOptions.create().setData(Map.of("u","a","p","b")));
assertEquals(200, res.status());
// Hoặc dùng context.request() để tự mang cookie của phiên browser
APIResponse me = context.request().get("/api/me");
~~~

**Lỗi hay gặp:** Quên {{dispose()}} {{APIRequestContext}} tạo độc lập. Hoặc cần gọi API với cùng session trình duyệt nhưng lại dùng {{playwright.request()}} (không chia sẻ cookie) thay vì {{context.request()}}.

> Senior tip: Dùng API để setup/teardown dữ liệu, dùng UI để kiểm tra hành vi người dùng. Kiểm tra {{res.ok()}} và log {{res.text()}} khi fail để debug nhanh. Cẩn thận: API chạy ngoài UI vẫn có thể tạo dữ liệu "bẩn" nếu teardown hỏng.

### Vì sao các phương án còn lại sai
- **{{page.evaluate}} gửi fetch**: Cần có Page đang mở, chịu ràng buộc CORS/origin của trang, và không phù hợp khi bạn muốn bỏ qua UI.
- **{{newPage()}} điều hướng tới endpoint**: Trình duyệt sẽ hiển thị/handle response như tài liệu, không phải cách gọi API có kiểm soát method/header/body.
- **Chỉ {{HttpClient}} và không thể chia sẻ cookie**: {{HttpClient}} dùng được nhưng bạn phải tự quản lý cookie/header. Playwright cung cấp {{APIRequestContext}} tích hợp; và nếu dùng {{context.request()}} thì chia sẻ cookie với browser context được.`
},
{
  id: 'qz-autotest-028',
  topic: 'autotest', level: 'senior',
  q: 'Test đăng nhập thành công bằng Playwright for Java. Sau đó test khác cần trạng thái đã đăng nhập. Cách tổ chức nào hợp lý để vừa nhanh vừa tránh lộ bí mật?',
  options: [
    'Đăng nhập UI trong {{@BeforeAll}} và dùng chung một {{Page}} cho mọi test trên mọi môi trường để tiết kiệm thời gian khởi tạo suite',
    'Hard-code username/password trong mã test và commit lên git cho tiện khi nhiều thành viên cùng chạy pipeline trên nhiều máy',
    'Thực hiện đăng nhập một lần (ưu tiên qua API), lưu {{storageState}} ra file tạm không commit, rồi tạo {{BrowserContext}} mới từ file đó cho các test',
    'Tắt xác thực trên môi trường test để khỏi cần đăng nhập và chạy test nhanh hơn, nhất là trên CI với nhiều job song song và nhiều người dùng'
  ],
  answer: 2,
  explain: `**Tóm tắt:** Tách bước xác thực thành setup tạo {{storageState}} (trạng thái phiên), tái sử dụng cho mỗi test qua {{BrowserContext}} riêng; giữ bí mật ngoài git.

**Giải thích từng bước:**
- **Vấn đề cần giải:** Login UI lặp lại -> chậm/flaky. Dùng chung session -> test dính nhau. Hard-code credential -> rò rỉ bí mật.
- **Giải pháp cân bằng:**
  1. Global setup: gọi API login (hoặc UI một lần) để lấy session.
  2. {{context.storageState(...setPath("playwright/.auth/user.json"))}}.
  3. Mỗi test: {{browser.newContext(newContextOptions().setStorageStatePath(...))}} -> cô lập nhưng đã đăng nhập.
- **Bảo mật:** Đọc credential từ biến môi trường/secret manager CI; thêm file state vào {{.gitignore}} (chứa token phiên).
~~~java
String user = System.getenv("TEST_USER");
String pass = System.getenv("TEST_PASS"); // không hard-code
~~~

**Lỗi hay gặp:** Chia sẻ một {{Page}}/{{Context}} giữa test -> state rò rỉ. Hoặc token trong {{storageState}} hết hạn giữa chừng làm cả batch fail.

> Senior tip: Mỗi worker/role có file state riêng. Kiểm tra hết hạn: nếu vào trang bị redirect về login, regenerate state. Không bao giờ commit token/cookie hay mật khẩu.

### Vì sao các phương án còn lại sai
- **{{@BeforeAll}} dùng chung một {{Page}}**: Chia sẻ state giữa test, phá tính cô lập; một test làm bẩn session ảnh hưởng test khác.
- **Hard-code và commit**: Lộ thông tin đăng nhập trong lịch sử git - rủi ro bảo mật nghiêm trọng.
- **Tắt xác thực trên môi trường test**: Làm test không còn phản ánh hành vi thật; bỏ sót lỗi phân quyền/auth.`
},
{
  id: 'qz-autotest-029',
  topic: 'autotest', level: 'senior',
  multi: true,
  q: 'Trong Playwright for Java, những phát biểu nào đúng về {{BrowserContext}}? (Chọn 2)',
  options: [
    'Cookie/localStorage của một {{BrowserContext}} không tự động chia sẻ sang {{BrowserContext}} khác cùng {{Browser}}',
    '{{BrowserContext}} không thể cấu hình viewport hay locale; chỉ cấu hình được ở {{Page}}',
    'Có thể đăng ký {{context.route(...)}} để áp dụng chặn/mock network cho mọi {{Page}} tạo từ context đó',
    'Mỗi {{BrowserContext}} bắt buộc phải chạy trên một tiến trình {{Browser}} riêng'
  ],
  answer: [0, 2],
  explain: `**Tóm tắt:** {{BrowserContext}} là đơn vị cô lập (cookie/storage/permission) và là nơi đặt cấu hình/route áp dụng cho các Page bên trong; nhiều Context có thể chung một Browser.

**Giải thích từng bước:**
- **Cô lập:** Context giống profile tách biệt. Đây là nền tảng để chạy test song song đáng tin cậy mà không phải launch nhiều trình duyệt nặng.
- **Cấu hình ở Context:** Khi {{newContext}}, bạn có thể đặt {{setViewportSize}}, {{setLocale}}, {{setTimezoneId}}, {{setPermissions}}, {{setStorageStatePath}}, {{setRecordVideoDir}}... Các Page tạo sau kế thừa cấu hình này.
- **Route ở Context:** {{context.route(pattern, handler)}} bắt mọi request từ mọi Page trong Context - tiện khi muốn mock/chặn nhất quán.
~~~java
BrowserContext ctx = browser.newContext(
    new Browser.NewContextOptions().setLocale("vi-VN"));
ctx.route("**/analytics/**", Route::abort);
Page p1 = ctx.newPage();
Page p2 = ctx.newPage(); // cùng locale, cùng rule route
~~~

**Lỗi hay gặp:** Nghĩ phải mở nhiều Browser để cô lập - tốn tài nguyên. Hoặc đặt route chỉ trên một Page rồi quên Page khác vẫn gọi API thật.

> Senior tip: Đặt cấu hình chung (locale, auth, route mock) ở Context; dùng Page cho hành vi từng tab. Đóng Context sau test để giải phóng bộ nhớ/video/trace.

### Vì sao các phương án còn lại sai
- **Không cấu hình viewport/locale ở Context**: Sai. {{NewContextOptions}} hỗ trợ viewport, locale, timezone, geolocation, permissions, v.v.
- **Mỗi Context bắt buộc một Browser riêng**: Sai. Một Browser host được nhiều Context; đó chính là lợi ích hiệu năng của mô hình Playwright.`
},
{
  id: 'qz-autotest-030',
  topic: 'autotest', level: 'mid',
  q: 'Bạn gọi API tạo đơn hàng bằng {{context.request().post(...)}} và muốn xác minh response. Cách kiểm tra đúng với {{APIResponse}} trong Playwright for Java là gì?',
  options: [
    'Dùng {{assertThat(page).hasURL(...)}} vì APIResponse tự cập nhật trang và hiển thị kết quả cho dễ debug trên trình duyệt',
    'Kiểm tra {{response.ok()}}/{{response.status()}}, đọc {{response.text()}} hoặc {{response.json()}} để xác minh HTTP 2xx và nội dung',
    '{{APIResponse}} không có body; phải gọi lại bằng {{HttpURLConnection}} để đọc nội dung trả về từ server và parse JSON',
    'Chỉ cần {{response != null}} là request thành công, không cần kiểm tra status code hay nội dung trả về từ server'
  ],
  answer: 1,
  explain: `**Tóm tắt:** {{APIResponse}} cung cấp status, header, body ({{text()}}, {{body()}}, {{json()}}); dùng {{response.ok()}} hoặc {{response.status()}} để xác minh HTTP 2xx.

**Giải thích từng bước:**
- **APIResponse là gì:** Kết quả trả về từ {{APIRequestContext}} ({{get/post/...}}). Nó chứa mã trạng thái HTTP (status code), header và nội dung body.
- **Cách kiểm tra:**
~~~java
APIResponse res = context.request().post("/api/orders",
    RequestOptions.create()
        .setHeader("Content-Type", "application/json")
        .setData("{\"sku\":\"A1\"}"));
assertTrue(res.ok());              // HTTP 2xx
assertEquals(201, res.status());   // chính xác hơn nếu cần
String body = res.text();          // body dạng chuỗi
System.out.println(res.headers()); // debug header
~~~
- **json():** Trả về object đã parse (kiểu tùy binding); tiện khi assert trường cụ thể.

**Lỗi hay gặp:** Chỉ nhìn {{response != null}} - request có thể trả 400/500 vẫn cho object response. Hoặc đọc body hai lần theo cách không hỗ trợ; nên lưu {{text()}} vào biến nếu cần dùng lại.

> Senior tip: Assert cả status và các trường quan trọng trong body (id, state). Khi fail, log {{res.status()}} + {{res.text()}} để CI artifact giúp debug. Dispose {{APIRequestContext}} tạo thủ công bằng {{playwright.request().newContext()}}.

### Vì sao các phương án còn lại sai
- **{{assertThat(page).hasURL(...)}}**: API call bằng {{request()}} không điều hướng Page; URL trang không đổi.
- **Không có body, phải dùng {{HttpURLConnection}}**: Sai. {{APIResponse}} có {{text()}}, {{body()}}, {{json()}}.
- **{{response != null}} là thành công**: Null-check không phản ánh HTTP status; 4xx/5xx vẫn trả response.`
},
{
  id: 'qz-autotest-031',
  topic: 'autotest', level: 'mid',
  q: 'Trong JUnit 5, tại sao annotation {{ @BeforeAll }} mặc định yêu cầu method phải là static?',
  options: [
    'Để có thể gọi method trước khi khởi tạo instance của class test cho mỗi phương thức',
    'Vì JUnit 5 mặc định tạo một instance mới của class test cho mỗi phương thức {{ @Test }}',
    'Để đảm bảo thread safety khi chạy test song song trên nhiều luồng và tránh xung đột dữ liệu',
    'Để tăng tốc độ thực thi của suite test khi có nhiều phương thức và nhiều class'
  ],
  answer: 1,
  explain: `**Tóm tắt:** JUnit 5 mặc định áp dụng {{ @TestInstance(Lifecycle.PER_METHOD) }}, nghĩa là mỗi phương thức test được chạy trên một instance (đối tượng) class mới, nên {{ @BeforeAll }} (chạy một lần duy nhất trước toàn bộ test) không thể gọi các method instance được.
  
### Vì sao các phương án còn lại sai
- **Gọi không cần instance**: Đây là kết quả, không phải lý do thiết kế.
- **Thread safety**: Không liên quan trực tiếp; {{ @TestInstance(Lifecycle.PER_CLASS) }} cho phép {{ @BeforeAll }} là non-static.
- **Tăng tốc**: Không ảnh hưởng.`
},
{
  id: 'qz-autotest-032',
  topic: 'autotest', level: 'mid',
  q: 'Trong JUnit 5, làm thế nào để chạy một test method nhiều lần với các đầu vào khác nhau?',
  options: [
    'Dùng {{ @RepeatedTest }} để chạy nhiều lần với các đầu vào khác nhau cho từng lần',
    'Dùng {{ @ParameterizedTest }} cùng với các nguồn dữ liệu như {{ @ValueSource }}',
    'Dùng vòng lặp for bên trong phương thức {{ @Test }} để thử nhiều bộ dữ liệu',
    'Tự gọi phương thức test nhiều lần trong một method khác để phân tích kết quả'
  ],
  answer: 1,
  explain: `**Tóm tắt:** {{ @ParameterizedTest }} là giải pháp chuẩn để chạy test với danh sách dữ liệu, giúp báo cáo chi tiết cho từng trường hợp.
  
### Vì sao các phương án còn lại sai
- **@RepeatedTest**: Chạy cùng một test nhiều lần (không thay đổi input).
- **Vòng lặp trong @Test**: Làm JUnit coi cả lần chạy là một test duy nhất; nếu lỗi ở lần giữa thì các lần sau không được kiểm tra, báo cáo khó đọc.
- **Tự gọi method**: Không dùng được các cơ chế lifecycle của JUnit.`
},
{
  id: 'qz-autotest-033',
  topic: 'autotest', level: 'mid',
  q: 'Annotation {{ @Nested }} trong JUnit 5 dùng để làm gì?',
  options: [
    'Chạy các test con song song với nhau để giảm thời gian thực thi của suite',
    'Tổ chức test theo nhóm logic, cho phép định nghĩa lifecycle riêng cho nhóm đó',
    'Bỏ qua các test không cần thiết trong nhóm này theo điều kiện tại runtime',
    'Tự động sinh test case và dữ liệu cho từng nhóm test con bằng codegen'
  ],
  answer: 1,
  explain: `**Tóm tắt:** {{ @Nested }} dùng để nhóm các test liên quan vào một class con bên trong class test, giúp code gọn và quản lý lifecycle (setup/teardown) riêng cho nhóm đó.
  
### Vì sao các phương án còn lại sai
- **Chạy các test con song song**: Liên quan đến config {{ junit-platform.properties }}.
- **Bỏ qua test**: Dùng {{ @Disabled }}.
- **Sinh test**: Không liên quan.`
},
{
  id: 'qz-autotest-034',
  topic: 'autotest', level: 'mid',
  q: 'Trong Mockito 5, "Strict Stubs" mang lại lợi ích gì?',
  options: [
    'Cho phép dùng lại stub đã khai báo cho nhiều test mà không bị cảnh báo',
    'Ném lỗi nếu stub không được dùng hoặc có lỗi tham số, giúp test an toàn hơn',
    'Tăng tốc độ chạy test đáng kể nhờ kiểm soát chặt chẽ các stub',
    'Cho phép mock các class final mà không cần thêm thư viện khi dùng Strict Stubs'
  ],
  answer: 1,
  explain: `**Tóm tắt:** Strict Stubs là tính năng giúp phát hiện stub dư thừa hoặc bị lỗi tham số (mismatch), giúp test không bị pass giả (false positive).
  
### Vì sao các phương án còn lại sai
- **Dùng lại stub**: Đây là hành vi lỏng lẻo (loose) mà Strict Stubs ngăn chặn.
- **Tăng tốc**: Không ảnh hưởng đến tốc độ.
- **Class final**: Tính năng riêng của Mockito, không phải Strict Stubs.`
},
{
  id: 'qz-autotest-035',
  topic: 'autotest', level: 'mid',
  multi: true,
  q: 'Những phát biểu nào đúng về {{ ArgumentCaptor }} trong Mockito? (Chọn 2)',
  options: [
    'Dùng để chặn đối tượng tham số truyền vào method mock để assert sau đó',
    'Dùng để ép buộc method trả về giá trị nhất định',
    'Hữu ích khi đối tượng tham số phức tạp không thể dùng {{ eq() }} đơn giản',
    'Chỉ dùng được với method trả về {{ void }}'
  ],
  answer: [0, 2],
  explain: `**Tóm tắt:** {{ ArgumentCaptor }} "bắt" các đối tượng được truyền vào method trong test để bạn có thể kiểm tra chi tiết các thuộc tính bên trong đối tượng đó.
  
### Vì sao các phương án còn lại sai
- **Ép trả về giá trị**: Đó là {{ when().thenReturn() }}.
- **Chỉ void**: Dùng được cho cả method trả về giá trị.`
},
{
  id: 'qz-autotest-036',
  topic: 'autotest', level: 'mid',
  q: 'Sự khác biệt cơ bản giữa {{ @Mock }} và {{ @Spy }} trong Mockito là gì?',
  options: [
    'Hai annotation hoàn toàn tương đương, không có khác biệt nào về hành vi',
    '{{ @Mock }} tạo object rỗng, còn {{ @Spy }} bao bọc object thật và gọi method thật trừ khi bị stub',
    '{{ @Spy }} không thể stub method nào cả; mọi method đều chạy thật và không thể ghi nhận call',
    '{{ @Mock }} chậm hơn {{ @Spy }} vì phải tạo thêm proxy và ghi log cho mọi call'
  ],
  answer: 1,
  explain: `**Tóm tắt:** {{ @Mock }} hoàn toàn là object "giả" (trả về giá trị mặc định của kiểu dữ liệu), còn {{ @Spy }} là "bản sao" của object thật, giữ nguyên hành vi thật trừ khi bạn stub nó.
  
### Vì sao các phương án còn lại sai
- **Hai annotation tương đương**: Sai. Mock là proxy hoàn toàn không biết object thật; Spy giữ object thật và chỉ can thiệp khi stub, nên hành vi mặc định khác nhau.
- **Spy không stub được**: Sai hoàn toàn; Spy có thể stub method và vẫn gọi method thật khi chưa stub.
- **@Mock chậm hơn**: Không đúng; chi phí khác biệt nằm ở thiết kế (mock tạo proxy, spy wrap object), không phải mock luôn chậm hơn spy trong mọi trường hợp.`
},
{
  id: 'qz-autotest-037',
  topic: 'autotest', level: 'mid',
  q: 'Trong Spring Boot 3.1+, cách nào để kết nối Testcontainers với ứng dụng nhanh và tự động nhất?',
  options: [
    'Dùng {{ @ServiceConnection }}',
    'Cấu hình thủ công trong {{ application-test.yml }}',
    'Viết custom {{ ApplicationContextInitializer }}',
    'Dùng {{ @SpringBootTest(properties = "...") }}'
  ],
  answer: 0,
  explain: `**Tóm tắt:** {{ @ServiceConnection }} tự động cấu hình các thuộc tính kết nối của Spring Boot (như URL, username, pass) trỏ vào container mà không cần viết code cấu hình tay.
  
### Vì sao các phương án còn lại sai
- **Cấu hình tay**: Cũ, tốn công và dễ lỗi khi container đổi port.
- **Custom initializer**: Cũ, phức tạp.
- **properties**: Cần biết chính xác port/địa chỉ container, khó dùng với container port ngẫu nhiên.`
},
{
  id: 'qz-autotest-038',
  topic: 'autotest', level: 'mid',
  q: 'Cách tốt nhất để sử dụng một Testcontainer duy nhất cho cả bộ test suite là gì?',
  options: [
    'Mỗi test method khởi tạo container riêng, dù chỉ một fixture nhỏ cho một test',
    'Sử dụng static field trong class test cơ sở hoặc Singleton pattern để container chỉ khởi động một lần',
    'Không dùng container mà thay bằng H2, vì H2 không giống DB thật khi test migrate',
    'Khởi tạo trong {{ @BeforeAll }} nhưng field non-static (không PER_CLASS), nên mỗi test vẫn tạo container mới'
  ],
  answer: 1,
  explain: `**Tóm tắt:** Dùng static field (thường kèm Singleton pattern) đảm bảo container khởi động một lần duy nhất cho toàn bộ class test (hoặc suite), tiết kiệm thời gian.
  
### Vì sao các phương án còn lại sai
- **Mỗi test method khởi tạo container riêng**: Rất chậm và tốn tài nguyên; mỗi lần test cần khởi động Docker/DB, làm suite lâu hơn nhiều lần.
- **H2 không phải container thật**: H2 in-memory không giống PostgreSQL/MySQL về dialect, loại trừ, stored procedure, nên test có thể pass mà production lỗi khi migrate.
- **@BeforeAll không static**: @BeforeAll phải static (trừ khi dùng @TestInstance(PER_CLASS)); field non-static mà không PER_CLASS là lỗi biên dịch, không phải mỗi test tạo container. Nếu dùng PER_CLASS thì chỉ một instance/class, vẫn chia sẻ được container.
> Senior tip: Dùng static container (ví dụ @Container trên static field) hoặc @Testcontainers cho class; với suite lớn, chia container theo nhóm class để cân bằng giữa tái sử dụng và cô lập.`
},
{
  id: 'qz-autotest-039',
  topic: 'autotest', level: 'senior',
  multi: true,
  q: 'Những ưu điểm nào của Testcontainers so với H2 trong integration test? (Chọn 2)',
  options: [
    'Giống môi trường production (DB thật)',
    'Khởi động nhanh hơn H2',
    'Hỗ trợ đầy đủ các tính năng DB thực (stored procedure, type đặc biệt)',
    'Tiêu thụ ít RAM hơn'
  ],
  answer: [0, 2],
  explain: `**Tóm tắt:** Testcontainers dùng Docker để chạy DB thật, loại bỏ khác biệt giữa môi trường test và prod (ví dụ: syntax PostgreSQL, Oracle mà H2 không hỗ trợ).
  
### Vì sao các phương án còn lại sai
- **Khởi động nhanh hơn**: H2 (in-memory) nhanh hơn Docker container.
- **Ít RAM hơn**: Container tốn RAM hơn nhiều.`
},
{
  id: 'qz-autotest-040',
  topic: 'autotest', level: 'mid',
  q: 'Sự khác biệt chính giữa {{ @DataJpaTest }} và {{ @SpringBootTest }} là gì?',
  options: [
    'Ngược lại, {{ @DataJpaTest }} nạp toàn bộ ứng dụng còn {{ @SpringBootTest }} chỉ khởi động slice tầng dữ liệu',
    '{{ @DataJpaTest }} chỉ load component JPA và dùng DB in-memory, {{ @SpringBootTest }} load toàn bộ context ứng dụng',
    '{{ @DataJpaTest }} thường chậm hơn {{ @SpringBootTest }} vì nạp thêm nhiều bean của cả ứng dụng',
    'Hai annotation hoàn toàn giống nhau về cấu hình, chỉ khác tên hiển thị trong báo cáo test'
  ],
  answer: 1,
  explain: `**Tóm tắt:** {{ @DataJpaTest }} là "slice test" tập trung cho tầng dữ liệu (nhanh, gọn), còn {{ @SpringBootTest }} khởi động toàn bộ ứng dụng (chậm, nhưng toàn diện).
  
### Vì sao các phương án còn lại sai
- **Đảo ngược hai annotation**: Sai. @DataJpaTest là slice JPA, không phải toàn ứng dụng; @SpringBootTest mới là full application context.
- **DataJpaTest chậm hơn**: Sai ngược. Slice chỉ nạp Repository/EntityManager và DB trong memory, ít bean hơn nên thường nhanh hơn nhiều so với full boot.
- **Hai annotation giống nhau**: Sai. Chúng khác nhau rõ về phạm vi context, DB (in-memory mặc định) và tốc độ, nên lựa chọn phụ thuộc bạn muốn test tầng dữ liệu thuần hay luồng ứng dụng đầy đủ.
> Senior tip: Mặc định dùng @DataJpaTest cho repository/JPA; khi cần Security, filter, bean toàn cục hoặc luồng HTTP đầy đủ thì mới dùng @SpringBootTest (có thể kèm @AutoConfigureMockMvc).`
},
{
  id: 'qz-autotest-041',
  topic: 'autotest', level: 'mid',
  q: '{{ @DataJpaTest }} tự động cấu hình thành phần nào?',
  options: [
    'Chỉ các Repository và EntityManager, dùng DB in-memory thay vì DB thật',
    'Tất cả Controller và Service cùng với toàn bộ bộ nhớ đệm ứng dụng',
    'Chỉ các cấu hình Security, còn tầng web và DAO vẫn phải khai báo bằng tay',
    'Không cấu hình gì cả, phải tự viết DataSource và EntityManagerFactory'
  ],
  answer: 0,
  explain: `**Tóm tắt:** {{ @DataJpaTest }} tập trung vào JPA, tự load @Repository, @Entity, EntityManager và tự cấu hình DB in-memory (như H2) để test nhanh.
  
### Vì sao các phương án còn lại sai
- **Controller/Service**: Thường bị bỏ qua trừ khi bạn thêm @Import hoặc dùng @WebMvcTest/@SpringBootTest; @DataJpaTest không mặc định nạp toàn bộ controller/service.
- **Security**: Cần cấu hình riêng (ví dụ @Import security config hoặc dùng test khác); @DataJpaTest không tự nạp toàn bộ cấu hình Security.
- **Không cấu hình gì cả**: Sai. @DataJpaTest tự cấu hình DataSource, EntityManagerFactory, transaction và DB trong memory; bạn vẫn có thể override bằng @TestPropertySource/@AutoConfigureTestDatabase.
> Senior tip: Dùng @DataJpaTest cho repository/JPA; khi cần HTTP/Security/full bean thì dùng @SpringBootTest hoặc kết hợp slice + @Import để giữ tốc độ.`
},
{
  id: 'qz-autotest-042',
  topic: 'autotest', level: 'mid',
  q: 'Đỉnh của "Test Pyramid" (Kim tự tháp kiểm thử) thường là loại test nào?',
  options: [
    'Unit Test',
    'Integration Test',
    'E2E Test (UI)',
    'Contract Test'
  ],
  answer: 2,
  explain: `**Tóm tắt:** Kim tự tháp test đặt Unit Test ở đáy (nhiều, nhanh), Integration ở giữa, và E2E Test ở đỉnh (ít, chậm). Đỉnh là E2E UI vì nó kiểm tra luồng người dùng thật qua cả hệ thống, nhưng chi phí cao nhất.

### Vì sao các phương án còn lại sai
- **Unit Test**: nằm ở đáy, không phải đỉnh. Unit test kiểm tra một hàm/class riêng, nhanh và cô lập, nhưng không phát hiện lỗi nối nhiều thành phần.
- **Integration Test**: thường nằm giữa kim tự tháp (hoặc một lớp riêng), kiểm tra vài thành phần nối nhau (DB, API). Nó quan trọng nhưng vẫn nhẹ hơn E2E UI và không là đỉnh theo mô hình phổ biến.
- **Contract Test**: kiểm tra hợp đồng API giữa Consumer và Provider, thường chạy song song/CI; nó không chạy toàn bộ luồng UI nên không đứng ở đỉnh kim tự tháp.

> Senior tip: Đỉnh kim tự tháp không có nghĩa là phải có nhiều E2E; mục tiêu là ít E2E nhưng giỏi, tập trung vào luồng nghiệp vụ quan trọng.`
},
{
  id: 'qz-autotest-043',
  topic: 'autotest', level: 'senior',
  multi: true,
  q: 'Trong chiến lược Test Pyramid, lý do chính để hạn chế E2E test là gì? (Chọn 2)',
  options: [
    'Chạy rất chậm',
    'Dễ bị giòn (brittle - dễ fail do UI thay đổi)',
    'Không phát hiện được lỗi logic',
    'Tốn ít tài nguyên'
  ],
  answer: [0, 1],
  explain: `**Tóm tắt:** E2E test chạy trên browser/hệ thống thật, chậm và phụ thuộc nhiều yếu tố (mạng, UI, dữ liệu), nên nó kém ổn định và tốn kém. Vì vậy chiến lược Test Pyramid hạn chế số lượng E2E, ưu tiên test ở tầng thấp hơn.

### Vì sao các phương án còn lại sai
- **Không phát hiện được lỗi logic**: Sai. E2E có thể phát hiện lỗi luồng nghiệp vụ end-to-end (ví dụ đăng nhập → thêm giỏ hàng → thanh toán), vượt được khả năng của unit test. Vấn đề không phải "không phát hiện", mà là chi phí/độ ổn định.
- **Tốn ít tài nguyên**: Sai ngược. E2E thường tốn nhiều tài nguyên hơn: khởi động browser, mạng, dữ liệu, thời gian chờ; đó chính là lý do hạn chế số lượng.
- **Chạy rất chậm và dễ bị giòn do UI thay đổi**: hai lý do chính để giảm E2E, không phải để bỏ hẳn.

> Senior tip: Hạn chế E2E không có nghĩa là không test luồng quan trọng; hãy chọn vài luồng critical cho E2E và đẩy phần còn lại xuống integration/unit.`
},
{
  id: 'qz-autotest-044',
  topic: 'autotest', level: 'mid',
  q: 'Tại sao dùng {{ System.currentTimeMillis() }} trực tiếp trong code lại gây khó khăn khi test?',
  options: [
    'Vì nó trả về {{ int }} thay vì {{ long }}, nên mọi phép tính thời gian sẽ bị cắt mất phần phụ',
    'Vì nó phụ thuộc thời gian thực của máy, khiến test không ổn định (flaky) với logic thời gian',
    'Vì nó gây lỗi biên dịch khi gọi trong class test, nên không thể dùng ở bất kỳ đâu',
    'Vì nó không thể được sử dụng trong class test, phải thay bằng một thư viện time khác'
  ],
  answer: 1,
  explain: `**Tóm tắt:** System.currentTimeMillis() trả thời gian hiện tại của hệ thống, mà bạn không kiểm soát. Logic test so sánh/tham chiếu thời gian sẽ thay đổi theo phút/giây chạy, nên lúc pass lúc fail (flaky). Cách đúng là inject Clock (Java 8+) hoặc dùng một lớp thời gian có thể thay thế trong test.

### Vì sao các phương án còn lại sai
- **Trả về int thay vì long**: Sai. System.currentTimeMillis() trả về long (mili-giây kể từ epoch), không phải int. Đây là khái niệm sai về kiểu trả về, không phải nguyên nhân khó test.
- **Gây lỗi biên dịch**: Sai. Gọi này hợp lệ và biên dịch được; vấn đề là hành vi time-dependent, không phải lỗi cú pháp/kiểu.
- **Không thể dùng trong class test**: Sai. Bạn vẫn có thể gọi nó trong test, nhưng nếu logic production phụ thuộc nó thì test sẽ không ổn định; nên tách thời gian ra (Clock) để mock.
> Senior tip: Trong code production, nhận Clock qua constructor (hoặc dùng LocalDateTime.now(Clock)) thay vì gọi static trực tiếp, để test có thể truyền Clock cố định.`
},
{
  id: 'qz-autotest-045',
  topic: 'autotest', level: 'senior',
  multi: true,
  q: 'Những yếu tố nào thường gây ra test flaky? (Chọn 2)',
  options: [
    'Shared state (DB, biến static) bị các test khác làm bẩn',
    'Race condition trong test',
    'Test chạy quá nhanh',
    'Code không có lỗi'
  ],
  answer: [0, 1],
  explain: `**Tóm tắt:** Test flaky là test pass/fail không xác định trên cùng code. Hai nguyên nhân phổ biến: shared state bị các test khác làm bẩn (DB, static, file, port) và race condition khi code/test không chờ đủ hoặc đồng bộ chưa đúng.

### Vì sao các phương án còn lại sai
- **Test chạy quá nhanh**: Không phải nguyên nhân trực tiếp. Test chạy nhanh có thể phơi lộ race condition hơn, nhưng "quá nhanh" tự nó không làm test flaky; nguyên nhân là không đồng bộ/shared state.
- **Code không có lỗi**: Sai. Flakiness thường đến từ môi trường, thời gian, thứ tự chạy, tài nguyên dùng chung — không phụ thuộc vào việc code production có lỗi logic hay không.
- **Hai yếu tố đúng:** Shared state (DB/static) và race condition khi thiếu đồng bộ/chờ đúng là hai lý do chính gây flaky.
> Senior tip: Xử lý flaky theo thứ tự: cô lập state, chờ điều kiện thay vì sleep, tránh phụ thuộc thứ tự; nếu vẫn flaky, log timing/state để điều tra.`
},
{
  id: 'qz-autotest-046',
  topic: 'autotest', level: 'mid',
  q: 'Mục đích chính của "Contract Test" trong microservices là gì?',
  options: [
    'Thay thế hoàn toàn E2E test cho mọi luồng nghiệp vụ quan trọng của hệ thống',
    'Đảm bảo Provider và Consumer hiểu và tuân thủ đúng định dạng API mà không cần chạy cả hệ thống',
    'Tăng tốc độ khởi động ứng dụng khi deploy lên production, giúp pipeline nhanh hơn',
    'Tự động sinh tài liệu API đầy đủ cho mọi endpoint từ code, thay vì viết tay'
  ],
  answer: 1,
  explain: `**Tóm tắt:** Contract test (Spring Cloud Contract, Pact) kiểm tra sự tương thích định dạng API giữa service gọi (Consumer) và service cung cấp (Provider) một cách cô lập, giúp phát hiện sớm thay đổi phá vỡ hợp đồng.

### Vì sao các phương án còn lại sai
- **Thay thế hoàn toàn E2E**: Sai. Contract test đảm bảo format/hợp đồng, nhưng không thay thế E2E cho luồng người dùng thật nhiều service; chúng bổ sung cho nhau.
- **Tăng tốc độ khởi động**: Sai. Mục đích không phải startup time; nó kiểm tra contract, bất kể app khởi động nhanh hay chậm.
- **Tự động sinh tài liệu API**: Sai/chỉ là tác dụng phụ. Contract có thể sinh doc hoặc schema, nhưng không phải mục đích chính và không thay thế toàn bộ tài liệu/test tích hợp.
> Senior tip: Dùng Pact/Spring Cloud Contract với consumer-driven contract; mỗi side có test riêng, provider kiểm tra contract thật, consumer dùng mock/message theo contract.`
},
{
  id: 'qz-autotest-047',
  topic: 'autotest', level: 'senior',
  multi: true,
  q: 'Quy trình Contract Test thường gồm các bước nào? (Chọn 2)',
  options: [
    'Consumer tạo ra contract (file định nghĩa)',
    'Provider kiểm tra (verify) code thật chống lại contract đó',
    'Chạy toàn bộ hệ thống lên và gọi E2E',
    'Dùng tay test thủ công'
  ],
  answer: [0, 1],
  explain: `**Tóm tắt:** Quy trình contract test đi theo hai phía: Consumer tạo contract (mô tả mong muốn về request/response), rồi Provider kiểm tra code thật của mình chống lại contract đó để chắc không phá vỡ hợp đồng. Contract thường được version và publish để provider/consumer dùng chung.

### Vì sao các phương án còn lại sai
- **Chạy toàn bộ hệ thống lên và gọi E2E**: Sai. Đó là E2E, không phải contract test; contract test cố gắng kiểm tra đúng phần tương tác giữa hai service, không cần cả hệ thống chạy.
- **Dùng tay test thủ công**: Sai. Contract test tự động hóa việc so sánh code thực với contract; test thủ công không scale và không kiểm tra tự động mỗi thay đổi.
- **Hai bước đúng:** Consumer tạo contract, Provider verify code thật — đây là cốt lõi của quy trình.
> Senior tip: Nếu provider đổi contract mà consumer không biết, contract test phải fail; hãy chạy contract test trên cả hai phía trong CI và version rõ ràng.`
},
{
  id: 'qz-autotest-048',
  topic: 'autotest', level: 'mid',
  q: 'Sự khác biệt giữa "Mock" và "Stub" là gì?',
  options: [
    'Hai khái niệm hoàn toàn giống nhau, chỉ khác tên gọi trong tài liệu',
    'Stub trả về dữ liệu cứng (giả lập), Mock kiểm tra hành vi và số lần gọi',
    'Mock dùng để trả về dữ liệu cứng, còn Stub dùng để kiểm tra hành vi và số lần gọi',
    'Mock chỉ dùng trong integration test, còn unit test phải dùng Stub'
  ],
  answer: 1,
  explain: `**Tóm tắt:** Stub là object giả trả về dữ liệu/phản hồi cố định để đưa test vào một trạng thái (hợp tác - cooperation). Mock là object giả không chỉ trả dữ liệu mà còn ghi nhận các tương tác để xác minh (verification): gọi bao nhiêu lần, với tham số gì, theo thứ tự nào.

### Vì sao các phương án còn lại sai
- **Hai khái niệm giống nhau**: Sai. Cả hai đều là test double nhưng mục đích khác: stub tập trung dữ liệu, mock tập trung tương tác/verification.
- **Mock trả dữ liệu, Stub kiểm tra hành vi**: Sai ngược. Đây là cách hiểu đảo; mock mới là thứ thường được verify, stub chỉ cần trả đủ dữ liệu.
- **Mock chỉ dùng trong integration test**: Sai. Mock dùng phổ biến trong unit test để cô lập class đang test; integration test có thể dùng stub/test double tuỳ mục đích.
> Senior tip: Chọn double theo câu hỏi: "tôi cần dữ liệu nào?" → stub; "tôi cần chắc method này được gọi thế nào?" → mock.`
},
{
  id: 'qz-autotest-049',
  topic: 'autotest', level: 'mid',
  q: 'Phát biểu nào đúng nhất về "Test Coverage"?',
  options: [
    'Coverage 100% nghĩa là mọi dòng code đều được chạy, nên test hoàn hảo',
    'Coverage cao là tốt, nhưng không đảm bảo chất lượng test (bỏ sót assertion)',
    'Coverage thấp là tốt vì test nhanh hơn và ít flaky hơn',
    'Chỉ cần quan tâm line coverage, vì branch coverage và assertion không quan trọng'
  ],
  answer: 1,
  explain: `**Tóm tắt:** Coverage (test coverage) đo tỷ lệ code/câu lệnh/nhánh được test thực thi. Coverage cao là dấu hiệu tốt nhưng không đảm bảo chất lượng: bạn có thể chạy hết code mà assertion yếu, bỏ sót điều kiện biên, hoặc không test nghiệp vụ quan trọng.

### Vì sao các phương án còn lại sai
- **Coverage 100% nghĩa là test hoàn hảo**: Sai. 100% chỉ nghĩa là những dòng/nhánh đó được chạy; nó không biết assertion có đúng không, có test input biên không, hay yêu cầu nghiệp vụ đã được hiểu đúng.
- **Coverage thấp là tốt**: Sai. Coverage thấp thường nghĩa là nhiều code/chế độ hoạt động chưa được kiểm tra, tăng rủi ro bug lọt vào production.
- **Chỉ cần quan tâm line coverage**: Sai. Line coverage có thể bỏ sót nhánh (branch) và điều kiện; branch/method coverage và chất lượng assertion cũng quan trọng.
> Senior tip: Dùng coverage như chỉ báo để tìm vùng chưa test, không phải bằng chứng chất lượng; kết hợp với review test, case biên và một số metric nhánh.`
},
{
  id: 'qz-autotest-050',
  topic: 'autotest', level: 'mid',
  q: 'Tại sao cần cleanup dữ liệu sau mỗi test (ví dụ xoá DB)?',
  options: [
    'Để làm DB trống rỗng trước mỗi test, dù test có fixture riêng hay không',
    'Để đảm bảo tính cô lập (test này không làm bẩn môi trường của test sau, bất kể thứ tự chạy)',
    'Để tăng tốc độ test bằng cách bỏ qua bước kiểm tra dữ liệu và reset cache',
    'Để kiểm tra DB có xoá được dữ liệu cũ hay không, một tính năng nghiệp vụ khác'
  ],
  answer: 1,
  explain: `**Tóm tắt:** Cleanup (dọn dữ liệu/state sau mỗi test) nhằm bảo đảm tính cô lập: test này không để lại rác làm ảnh hưởng test sau, nên kết quả không phụ thuộc thứ tự chạy. Đôi khi cleanup cũng giúp debug, nhưng mục tiêu cốt lõi là isolation.

### Vì sao các phương án còn lại sai
- **Để làm DB trống rỗng**: Không phải mục tiêu trừu tượng. DB sạch có thể là cách để cô lập, nhưng không phải mọi test cần DB rỗng (một số test chấp nhận dữ liệu fixture). Mục tiêu là test không bị ảnh hưởng bởi state của test khác.
- **Để tăng tốc độ test**: Sai ngược. Cleanup (xoá/recreate schema, reset sequence) thường làm test chậm hơn; lợi ích là độ ổn định, không phải tốc độ.
- **Để kiểm tra DB có xoá được không**: Sai. Đó là một test nghiệp vụ riêng về chức năng xoá, không phải lý do của cleanup giữa các test.
> Senior tip: Ưu tiên cô lập theo cách rẻ nhất: transaction rollback cho test DB, schema/file tạm có tên duy nhất, cleanup sau mỗi test; tránh phụ thuộc thứ tự.`
},
{
  id: 'qz-autotest-051',
  topic: 'autotest', level: 'mid',
  q: 'Trong Selenium, khác biệt cốt lõi giữa implicit wait (chờ ngầm) và explicit wait (chờ tường minh) là gì?',
  options: [
    'Implicit wait chờ một điều kiện cụ thể, còn explicit wait áp dụng cho MỌI lệnh tìm phần tử và mọi trường hợp',
    'Hai cơ chế giống hệt nhau về bản chất, chỉ khác tên gọi giữa Selenium 3 và Selenium 4, không ảnh hưởng hành vi',
    'Implicit wait khai báo một lần và áp dụng cho MỌI lệnh tìm phần tử; explicit wait chờ MỘT điều kiện cụ thể trên phần tử',
    'Implicit wait thay thế được explicit wait hoàn toàn vì nó áp dụng cho mọi lệnh tìm phần tử và mọi điều kiện'
  ],
  answer: 2,
  explain: `**Tóm tắt:** Implicit wait (chờ ngầm) khai báo một lần qua {{driver.manage().timeouts().implicitlyWait(Duration.ofSeconds(10))}} rồi áp dụng cho mọi lệnh {{findElement}}; nó chỉ chờ phần tử XUẤT HIỆN. Explicit wait (chờ tường minh) dùng {{WebDriverWait}} cộng {{ExpectedConditions}} để chờ một điều kiện cụ thể (click được, visible, có text...).

**Giải thích từng bước:**
- **Implicit wait hoạt động thế nào:** Bạn đặt một khoảng thời gian tối đa; mỗi lần gọi {{findElement}} mà phần tử chưa có, Selenium lặp dò (poll) cho tới khi thấy hoặc hết giờ thì ném {{NoSuchElementException}}. Nó chỉ giải quyết bài toán "phần tử đã có trong DOM chưa", KHÔNG xử lý được "phần tử đã enable chưa", "đã hết animation chưa".
- **Explicit wait hoạt động thế nào:** Bạn chỉ định rõ điều kiện cần chờ và áp dụng cho một phần tử/điều kiện riêng:
~~~java
WebDriverWait wait = new WebDriverWait(driver, Duration.ofSeconds(10));
wait.until(ExpectedConditions.elementToBeClickable(By.id("send")));
driver.findElement(By.id("send")).click();
~~~
- **Vì sao không nên trộn hai cái:** Khi vừa đặt implicit wait vừa dùng explicit wait, thời gian chờ thực tế có thể cộng dồn và khó đoán (WebDriverWait bị ảnh hưởng bởi implicit timeout), gây test chậm bất thường mà không rõ lý do. Khuyến nghị thực tế: đặt implicit wait = 0 và dùng explicit wait có kiểm soát.

**Lỗi hay gặp:** Dùng {{Thread.sleep(5000)}} (chờ cứng) thay cho explicit wait - vừa chậm vừa vẫn flaky khi môi trường chậm hơn 5 giây.

> Senior tip: Trong dự án thật, chuẩn hóa chỉ dùng explicit wait (hoặc web-first assertion của Playwright). Implicit wait để mặc định 0 vì nó khó kiểm soát khi kết hợp nhiều loại chờ.

### Vì sao các phương án còn lại sai
- **Đảo ngược vai trò**: Sai. Implicit mới là cái áp dụng cho mọi findElement; explicit mới là cái theo điều kiện cụ thể.
- **Giống hệt nhau, chỉ khác tên**: Sai bản chất; chúng là hai cơ chế khác nhau cả về phạm vi lẫn khả năng.
- **Implicit thay thế hoàn toàn explicit**: Sai. Implicit không chờ được các điều kiện như clickable/visible/text.`
},
{
  id: 'qz-autotest-052',
  topic: 'autotest', level: 'mid',
  q: 'Bạn cần click nút "Gửi" nhưng nút chỉ enable sau khi nhập xong (mất khoảng 1 giây). Trong Selenium 4, cách chờ đúng và ổn định nhất là gì?',
  options: [
    'wait.until(ExpectedConditions.elementToBeClickable(btn)); rồi btn.click() (với WebDriverWait có timeout)',
    'Thread.sleep(2000) rồi btn.click(), chờ cố định 2 giây dù nút có thể sẵn sàng sau 100ms hoặc cần 5 giây',
    'btn.click() trực tiếp vì Selenium mặc định tự retry cho đến khi thành công, kể cả khi nút chưa enable',
    'Đặt driver.manage().timeouts().implicitlyWait(...) vì implicit wait xử lý được điều kiện enable'
  ],
  answer: 0,
  explain: `**Tóm tắt:** Dùng {{WebDriverWait}} với {{ExpectedConditions.elementToBeClickable}}: nó chờ nút vừa visible vừa enabled (và nhận được click) trước khi trả về phần tử an toàn để click.

**Giải thích từng bước:**
- **elementToBeClickable là gì:** Một điều kiện chờ của Selenium, chỉ thỏa khi phần tử có trên DOM, hiển thị (visible) và đang bấm được (enabled). Đây đúng nhu cầu "nút chưa sẵn sàng thì đừng click".
- **Vì sao click không tự retry:** {{element.click()}} trong Selenium KHÔNG tự lặp lại; nếu phần tử chưa enabled tại đúng thời điểm gọi, nó ném {{ElementNotInteractableException}} ngay. Trách nhiệm chờ thuộc về bạn.
- **Ví dụ (Java):**
~~~java
WebDriverWait wait = new WebDriverWait(driver, Duration.ofSeconds(10));
WebElement btn = wait.until(
    ExpectedConditions.elementToBeClickable(By.id("send")));
btn.click();
~~~

**Lỗi hay gặp:** Click bằng locator cũ (WebElement đã tìm trước đó) sau khi DOM đổi - dễ gặp {{StaleElementReferenceException}}; nên để {{until}} trả về phần tử mới nhất rồi mới click.

> Senior tip: Chọn đúng ExpectedCondition theo tình huống: clickable (click), visibilityOf (đọc/điền), presenceOfElementLocated (chỉ cần có trong DOM). Đặt timeout hợp lý theo SLA trang, không quá dài để fail nhanh.

### Vì sao các phương án còn lại sai
- **Thread.sleep(2000)**: Chờ cứng (fixed wait) - chậm cố định, và vẫn flaky nếu thao tác mất hơn 2 giây trên máy CI chậm.
- **click() trực tiếp tự retry**: Sai. Selenium click không tự chờ điều kiện; ném exception ngay nếu chưa bấm được.
- **Implicit wait xử lý enable**: Sai. Implicit wait chỉ chờ phần tử xuất hiện (presence), không xét trạng thái enable/visible.`
},
{
  id: 'qz-autotest-053',
  topic: 'autotest', level: 'senior',
  q: 'Trong Selenium, {{PageFactory.initElements(driver, pageObject)}} kết hợp annotation {{@FindBy}} làm gì?',
  options: [
    'Tự chuyển mọi locator CSS sang XPath để chạy nhanh hơn và tránh lỗi selector của Selenium',
    'Cho phép chạy nhiều test song song trên cùng một page object mà không cần driver riêng cho từng test',
    'Tự động chụp screenshot toàn trang mỗi khi tìm phần tử, giúp debug lỗi mà không phải code thêm',
    'Tạo proxy cho các WebElement, khởi tạo phần tử theo kiểu lazy (lười): chỉ tìm khi phần tử thực sự được dùng'
  ],
  answer: 3,
  explain: `**Tóm tắt:** {{PageFactory.initElements}} quét các field {{@FindBy}} trong page object và tạo proxy; phần tử thật chỉ được định vị khi bạn gọi tới nó (lazy), giúp page object gọn và bền hơn.

**Giải thích từng bước:**
- **Page Object Model (POM) là gì:** Mẫu thiết kế tách "mô tả trang" (locator + hành động) ra khỏi "kịch bản test". Mỗi trang có một class; khi UI đổi, chỉ sửa class đó thay vì hàng chục test.
- **PageFactory làm gì:** Thay vì tự gọi {{driver.findElement}} cho từng field, bạn khai báo locator bằng annotation rồi để PageFactory khởi tạo:
~~~java
public class LoginPage {
    @FindBy(id = "user") private WebElement username;
    @FindBy(id = "pass") private WebElement password;

    public LoginPage(WebDriver driver) {
        PageFactory.initElements(driver, this); // tạo proxy cho các field
    }
    public void login(String u, String p) {
        username.sendKeys(u);
        password.sendKeys(p); // phần tử mới được định vị tại đây
    }
}
~~~
- **Lazy nghĩa là gì:** Proxy không giữ sẵn WebElement đã tìm; mỗi lần bạn gọi method trên field, nó mới đi tìm theo locator. Nhờ vậy nếu trang điều hướng làm phần tử cũ hỏng, lần dùng sau vẫn tìm lại được (giảm lỗi so với giữ WebElement đã tìm sẵn một lần).

**Lỗi hay gặp:** Khởi tạo page object một lần trong {{@BeforeAll}} rồi tái dùng cho nhiều test với driver đã đổi - locator/proxy gắn với driver cũ sẽ hỏng. Nên tạo page object mới sau mỗi lần điều hướng.

> Senior tip: POM + PageFactory giúp giảm trùng lặp, nhưng đừng biến page object thành "ông thần" chứa mọi logic nghiệp vụ. Page object chỉ nên bọc tương tác trang; assertion và luồng nghiệp vụ để trong test (hoặc một lớp service riêng).

### Vì sao các phương án còn lại sai
- **Chuyển CSS sang XPath**: Không có chức năng này; PageFactory chỉ khởi tạo WebElement theo locator bạn khai báo.
- **Chạy song song**: Liên quan đến cấu hình test runner (JUnit/TestNG), không phải PageFactory.
- **Tự chụp screenshot**: Đó là việc của thư viện report/Allure hoặc code của bạn, không phải PageFactory.`
},
{
  id: 'qz-autotest-054',
  topic: 'autotest', level: 'mid',
  q: 'Bạn gọi POST /users bằng RestAssured và cần lấy trường {{id}} trong response JSON để dùng cho request kế tiếp. Cách viết đúng là gì?',
  options: [
    'int id = response.getId(); vì RestAssured tự map response thành object User',
    'int id = given().when().post("/users").then().extract().path("id");',
    'Không thể lấy được giá trị từ response, bắt buộc dùng RestTemplate',
    'int id = given().when().post("/users").body();'
  ],
  answer: 1,
  explain: `**Tóm tắt:** Dùng chuỗi {{given().when().post(...).then().extract().path("id")}}: {{extract()}} lấy về đối tượng {{Response}}, còn {{path("id")}} đọc giá trị theo đường dẫn JSON (JSON path) rồi gán vào biến.

**Giải thích từng bước:**
- **given / when / then là gì:** DSL (ngôn ngữ miền hẹp - cú pháp riêng dễ đọc) của RestAssured. {{given()}} thiết lập input (body, header, query), {{when()}} mô tả hành động HTTP, {{then()}} mô tả mong đợi (assert) và có thể lấy dữ liệu ra.
- **extract().path() làm gì:** {{then().extract()}} trả về {{Response}} để bạn không assert mà chỉ lấy dữ liệu; {{path("id")}} duyệt JSON theo khóa và trả về giá trị (RestAssured suy ra kiểu, ở đây Integer nên gán vào int được). Với JSON lồng nhau dùng {{path("data.user.id")}}.
- **Ví dụ (Java):**
~~~java
int id = given()
        .contentType(ContentType.JSON)
        .body("{\"name\":\"An\"}")
    .when()
        .post("/users")
    .then()
        .statusCode(201)
        .extract().path("id");   // lấy id để tái sử dụng
~~~

**Lỗi hay gặp:** Gọi {{path()}} mà không có {{extract()}} (sai chuỗi), hoặc giả định RestAssured tự populate một POJO - nó không làm điều đó nếu bạn không dùng thư viện mapping như Jackson.

> Senior tip: Tách bước "tạo dữ liệu" (qua API) khỏi bước "kiểm tra UI". Dùng API để seed/test và {{extract().path()}} để lấy id; đây là cách nhanh và ổn định hơn thao tác UI.

### Vì sao các phương án còn lại sai
- **response.getId() tự map User**: Sai. RestAssured không tự sinh object theo model của bạn; bạn phải dùng {{extract().as(User.class)}} (qua Jackson) nếu muốn object.
- **Không lấy được, phải RestTemplate**: Sai. {{extract().path()}} là cách chuẩn, tích hợp sẵn.
- **given().when().post(...).body()**: {{body()}} trên {{RequestSpecification}} là để gửi body request, không phải đọc response; đọc response dùng {{extract().body()/path()}}.`
},
{
  id: 'qz-autotest-055',
  topic: 'autotest', level: 'senior',
  multi: true,
  q: 'Trong Allure (công cụ báo cáo test), những cách nào giúp báo cáo dễ đọc và dễ chẩn đoán hơn? (Chọn 2)',
  options: [
    'Dùng {{@Step}} để gom các hành động thành cây bước (step) có thể mở/đóng trong báo cáo',
    'Dùng {{@Attachment}} để đính kèm screenshot, log hoặc JSON vào kết quả test',
    'Ghi mọi thông tin ra {{System.out.println}} vì Allure tự thu thập thành bước',
    'Tắt hết assertion để báo cáo luôn xanh, dễ nhìn'
  ],
  answer: [0, 1],
  explain: `**Tóm tắt:** {{@Step}} tổ chức test thành các bước nghiệp vụ có cấu trúc, còn {{@Attachment}} gắn bằng chứng (ảnh, log, payload) vào đúng test - hai thứ này giúp người đọc báo cáo hiểu ngay chuyện gì đã xảy ra.

**Giải thích từng bước:**
- **@Step là gì:** Đánh dấu một method là một "bước" trong luồng. Allure dựng cây bước lồng nhau, mỗi bước có trạng thái pass/fail và thời gian - nhìn vào là biết khâu nào hỏng.
~~~java
@Step("Đăng nhập user {user}")
void login(String user) { /* ... */ }

@Attachment(value = "Response", type = "application/json")
String attach(String json) { return json; }
~~~
- **@Attachment là gì:** Đính kèm dữ liệu (screenshot khi fail, response API, log) vào test; khi đọc báo cáo không cần chạy lại vẫn thấy bối cảnh.
- **Vì sao có giá trị:** Báo cáo thô kiểu "1 test failed" rất khó điều tra; Allure biến nó thành tài liệu có cấu trúc, nhất là khi CI chạy hàng trăm test.

**Lỗi hay gặp:** Đặt tên step chung chung ("bước 1", "thao tác") - mất tác dụng; nên đặt tên nghiệp vụ rõ ràng ("Thanh toán bằng thẻ thành công").

> Senior tip: Đính screenshot tự động khi fail (dùng listener/TestWatcher trong JUnit 5) và đính trace/log quan trọng. Báo cáo tốt rút ngắn thời gian điều tra fail từ hàng chục phút xuống vài phút.

### Vì sao các phương án còn lại sai
- **System.out.println thay @Step**: Allure không tự biến log stdout thành bước có cấu trúc; bạn phải dùng API của nó (@Step/@Attachment) để có cây bước và đính kèm.
- **Tắt assertion để xanh**: Che giấu lỗi - phản tác dụng; báo cáo xanh nhưng phần mềm vẫn sai.`
},
{
  id: 'qz-autotest-056',
  topic: 'autotest', level: 'senior',
  multi: true,
  q: 'Khi tích hợp test automation vào CI (GitHub Actions, GitLab CI...), practice nào giúp pipeline ổn định và đáng tin cậy hơn? (Chọn 2)',
  options: [
    'Chạy test trong môi trường/container sạch, cô lập và cùng cấu hình mỗi lần để tránh "chỉ fail trên máy tôi"',
    'Tự động retry vô hạn mọi test fail để pipeline luôn xanh',
    'Cache dependency (Maven/Gradle) và lưu lại báo cáo/artifact để debug, tránh build lại từ đầu mỗi lần',
    'Chạy toàn bộ E2E cho mọi commit nhỏ, kể cả đổi một dòng chữ'
  ],
  answer: [0, 2],
  explain: `**Tóm tắt:** Hai practice đúng là (1) môi trường cô lập, tái lập được, và (2) cache phụ thuộc cùng lưu artifact để debug - chúng làm kết quả CI nhất quán và nhanh hơn.

**Giải thích từng bước:**
- **Môi trường cô lập:** Nếu mỗi lần chạy dùng cùng container/image, cùng biến môi trường, cùng dữ liệu seed, thì fail là do code chứ không do "máy khác". Đây là nền tảng để loại bỏ flaky do môi trường.
- **Cache + artifact:** Cache {{~/.m2}} (Maven) hay {{~/.gradle}} giúp không tải lại thư viện mỗi lần; lưu lại báo cáo (Allure/HTML), screenshot, log làm build artifact để điều tra khi fail mà không cần chạy lại.
- **Ví dụ (ý tưởng CI):**
~~~yaml
steps:
  - run: mvn -B verify         # chạy test
  - uses: actions/upload-artifact@v4
    if: failure()              # chỉ lưu khi fail cho đỡ tốn
    with: { name: test-reports, path: target/ }
~~~

**Lỗi hay gặp:** Chạy E2E nặng cho mọi commit nhỏ làm pipeline chậm hàng chục phút; nên phân tầng: unit/integration cho mọi commit, E2E cho PR/định kỳ. Hoặc retry vô hạn che giấu bug thật.

> Senior tip: Retry chỉ áp dụng có kiểm soát cho flake đã biết (ví dụ 1 lần) kèm cảnh báo, không phải "retry tới khi xanh". Theo dõi tỷ lệ flaky theo thời gian; CI xanh nhờ retry liên tục là dấu hiệu hệ thống test đang mất niềm tin.

### Vì sao các phương án còn lại sai
- **Retry vô hạn cho mọi test fail**: Che giấu lỗi thật, làm pipeline chậm và người ta mất tin vào màu xanh.
- **Chạy toàn bộ E2E cho mọi commit nhỏ**: Rất chậm và tốn tài nguyên; vi phạm nguyên tắc kim tự tháp test (đẩy test nhanh/nhiều xuống dưới).`
},
{
  id: 'qz-autotest-057',
  topic: 'autotest', level: 'mid',
  q: 'Bạn bật chạy test song song trong JUnit 5 ({{junit.jupiter.execution.parallel.enabled=true}}). Rủi ro lớn nhất cần phòng là gì?',
  options: [
    'JUnit 5 không hỗ trợ chạy nhiều thread nên cấu hình parallel mà vô nghĩa, chờ gì',
    'Test sẽ luôn chạy nhanh hơn trên máy nhiều core nên không cần lo lắng gì thêm về resource',
    'State dùng chung static/biến toàn cục bị nhiều test truy cập đồng thời gây kết quả sai, không xác định',
    'Chạy song song làm toàn bộ assertion trong từng test bị bỏ qua, nên test luôn pass'
  ],
  answer: 2,
  explain: `**Tóm tắt:** Khi chạy song song, nhiều test chạy cùng lúc trên các thread khác nhau; nếu chúng chia sẻ state (static field, DB chung, file chung) mà không đồng bộ, kết quả sẽ phụ thuộc thứ tự chạy và trở nên flaky.

**Giải thích từng bước:**
- **Song song hoạt động thế nào:** JUnit 5 có thể chạy các class/method trên nhiều thread. Mặc định mỗi test method dùng một instance mới ({{PER_METHOD}}), nên field instance thường an toàn - nhưng {{static}} field và tài nguyên ngoài (DB, port, file tạm) thì KHÔNG tự cô lập.
- **Vì sao nguy hiểm:** Ví dụ hai test cùng ghi vào một bảng rồi cùng đếm số dòng - test A thấy cả dữ liệu của test B, assertion sai. Hoặc hai test cùng chiếm một port cố định.
- **Cách phòng (thực tế):**
  - Tránh {{static}} mutable; nếu buộc dùng, đồng bộ hoặc dùng ThreadLocal.
  - Cô lập dữ liệu: mỗi test một schema/transaction rollback, hoặc dùng Testcontainers với DB riêng.
  - Cấu hình độ song song (parallelism) vừa với tài nguyên CPU/RAM.
~~~java
// junit-platform.properties
junit.jupiter.execution.parallel.enabled=true
junit.jupiter.execution.parallel.mode.default=concurrent
~~~

**Lỗi hay gặp:** Bật song song cho cả suite cũ vốn thiết kế tuần tự, phụ thuộc thứ tự - bùng nổ flaky không rõ nguyên nhân.

> Senior tip: Trước khi bật parallel, làm cho từng test độc lập (không phụ thuộc thứ tự, không share mutable state). Test có I/O nặng hoặc dùng chung tài nguyên nên đánh dấu chạy riêng (resource lock) thay vì cho tất cả đại trà.

### Vì sao các phương án còn lại sai
- **JUnit 5 không hỗ trợ**: Sai. JUnit 5 hỗ trợ parallel execution chính thức qua cấu hình.
- **Luôn nhanh hơn, không cần lo**: Sai. Nhanh hơn nhưng phải trả giá bằng yêu cầu thread-safety; bỏ qua sẽ sinh lỗi.
- **Song song làm mất assertion**: Sai. Assertion vẫn chạy bình thường; vấn đề nằm ở state dùng chung.`
},
{
  id: 'qz-autotest-058',
  topic: 'autotest', level: 'mid',
  q: 'Test Selenium giữ một WebElement nút "Lưu"; sau khi bấm và danh sách tải lại, gọi {{element.click()}} bị {{StaleElementReferenceException}}. Nguyên nhân và cách xử lý đúng là gì?',
  options: [
    'Do biến element bị null vì DOM chưa render xong; chỉ cần kiểm tra null trước khi click là đủ, không cần tìm lại phần tử',
    'Phần tử đã bị tách khỏi DOM (DOM dựng lại) nên tham chiếu cũ hết hiệu lực; cần tìm lại hoặc dùng refreshed/stalenessOf',
    'Do driver bị đóng giữa chuỗi thao tác; mở lại driver mới là hết lỗi và các test sau tiếp tục bình thường, không còn stale',
    'Do thiếu implicit wait cho thao tác click, nên Selenium chờ đủ lâu rồi mới ném lỗi stale element thay vì lỗi khác'
  ],
  answer: 1,
  explain: `**Tóm tắt:** {{StaleElementReferenceException}} xảy ra khi WebElement bạn giữ trỏ tới một nút đã bị trình duyệt thay thế/dựng lại trong DOM; tham chiếu cũ không còn hợp lệ, phải định vị lại.

**Giải thích từng bước:**
- **"Stale" (cũ/thay) nghĩa là gì:** Khi bạn {{findElement}} lần đầu, Selenium trả về một con trỏ tới đúng phần tử đó trong DOM. Nếu trang render lại (AJAX cập nhật, điều hướng, đóng/mở modal), DOM tạo phần tử mới và phần tử cũ bị "detach" (tách rời) - con trỏ cũ trỏ vào hư không.
- **Vì sao xảy ra:** Rất phổ biến với ứng dụng đơn trang (SPA) - React/Angular thay thế node khi state đổi. Test giữ WebElement qua nhiều bước dễ dính.
- **Cách sửa đúng:**
~~~java
// Cách 1: tìm lại ngay trước khi dùng
By saveBtn = By.id("save");
wait.until(ExpectedConditions.elementToBeClickable(saveBtn)).click();

// Cách 2: chờ cho tới khi phần tử cũ "tỉnh lại" (refreshed)
wait.until(ExpectedConditions.refreshed(
    ExpectedConditions.stalenessOf(oldElement)));
~~~
- **Nguyên tắc:** Đừng giữ WebElement qua các thao tác có thể làm reload DOM; dùng {{By}} locator và tìm lại, hoặc dùng framework tự retry (Playwright locator giải quyết gốc vấn đề này).

**Lỗi hay gặp:** Bọc {{try/catch}} rồi bỏ qua exception để "test khỏi đỏ" - chỉ giấu bug; hoặc chèn {{Thread.sleep}} để né timing thay vì định vị lại đúng cách.

> Senior tip: Với ứng dụng động, ưu tiên locator khai báo theo {{By}} và để framework tự resolve mỗi lần dùng. Nếu buộc giữ WebElement (ví dụ thao tác trong danh sách lớn), hãy thao tác trọn trong một "lượt" không có render lại xen giữa.

### Vì sao các phương án còn lại sai
- **Biến null, kiểm tra null**: Sai bản chất; phần tử không null, nó chỉ trỏ tới node đã bị thay.
- **Driver bị đóng**: Nếu driver đóng sẽ là {{NoSuchSessionException}}/ WebDriverException khác, không phải stale element.
- **Thiếu implicit wait**: Stale element không liên quan thời gian chờ; phần tử đã từng tồn tại nhưng bị thay.`
},
{
  id: 'qz-autotest-059',
  topic: 'autotest', level: 'mid',
  q: 'Bạn muốn chạy bộ test Selenium trên nhiều máy và nhiều trình duyệt khác nhau song song (một máy Chrome, một máy Firefox). Phát biểu nào đúng?',
  options: [
    'Selenium chỉ chạy được một trình duyệt trên một máy, không thể phân tán test ra nhiều máy hoặc nhiều trình duyệt khác nhau',
    'Phải viết lại toàn bộ test bằng Playwright mới chạy song song được, vì Selenium Grid không hỗ trợ chạy trên nhiều máy',
    'Selenium Grid chỉ dùng để chụp screenshot và ghi log, hoàn toàn không liên quan đến việc chạy test phân tán trên nhiều máy',
    'Dùng Selenium Grid: hub điều phối, các node (mỗi máy/trình duyệt) thực thi; test dùng {{RemoteWebDriver}} tới hub kèm capability'
  ],
  answer: 3,
  explain: `**Tóm tắt:** Selenium Grid phân tán việc chạy test: hub (trung tâm) nhận yêu cầu, node (các máy có trình duyệt) thực thi; client dùng {{RemoteWebDriver}} chỉ tới URL hub và khai báo browser/OS qua capabilities.

**Giải thích từng bước:**
- **Vì sao cần Grid:** Một bộ test lớn chạy tuần tự trên một máy rất lâu; Grid chia tải ra nhiều máy/trình duyệt (ma trận) để chạy song song và kiểm thử đa nền tảng.
- **Kiến trúc:** Hub giữ danh sách node và điều phối phiên; mỗi node đăng ký capability nó có (ví dụ browserName=chrome, platform=WINDOWS). Client xin một phiên khớp capability, Grid cấp cho node phù hợp.
- **Ví dụ (Java):**
~~~java
ChromeOptions opts = new ChromeOptions();
WebDriver driver = new RemoteWebDriver(
    new URL("http://grid-hub:4444/wd/hub"), opts);
// driver thực thi trên node từ xa, code test không đổi nhiều
~~~
- **Lưu ý Selenium 4:** Grid có kiến trúc mới (Router, Distributor, Session Map, Event Bus) nhưng khái niệm hub/node và RemoteWebDriver vẫn là cách dùng phổ biến để nói về phân tán.

**Lỗi hay gặp:** Quên rằng test trên Grid chậm hơn do độ trễ mạng; screenshot/trace hữu ích để chẩn đoán. Hoặc thiết kế test phụ thuộc máy local (đường dẫn file cứng, port cố định) sẽ hỏng trên node khác.

> Senior tip: Với CI, kết hợp containerize node theo trình duyệt cần test và chạy song song theo ma trận (browser x OS). Test phải độc lập máy: không giả định localhost, không hardcode đường dẫn tuyệt đối.

### Vì sao các phương án còn lại sai
- **Chỉ một trình duyệt, không phân tán**: Sai; Grid sinh ra chính để phân tán đa trình duyệt/đa máy.
- **Phải viết lại bằng Playwright**: Sai. Playwright có cơ chế riêng để song song, nhưng Selenium hoàn toàn phân tán được bằng Grid.
- **Grid chỉ chụp screenshot**: Sai; Grid điều phối việc chạy test trên nhiều node, không phải công cụ chụp ảnh.`
},
{
  id: 'qz-autotest-060',
  topic: 'autotest', level: 'senior',
  multi: true,
  q: 'Trong RestAssured, những phát biểu nào đúng? (Chọn 2)',
  options: [
    '{{matchesJsonSchema(...)}} dùng để xác minh body response khớp một JSON Schema cho trước',
    'RestAssured chỉ gọi được HTTP GET, không gọi được POST/PUT/DELETE',
    'Có thể dùng Hamcrest matcher như {{equalTo}}/{{hasItem}} trong {{then().body(...)}} để assert nội dung',
    'RestAssured là công cụ chạy test giao diện browser E2E'
  ],
  answer: [0, 2],
  explain: `**Tóm tắt:** RestAssured hỗ trợ xác minh cấu trúc bằng {{matchesJsonSchema}} (đối chiếu JSON Schema) và assert giá trị bằng Hamcrest matcher trong {{then().body(...)}} - rất mạnh cho kiểm thử API.

**Giải thích từng bước:**
- **matchesJsonSchema là gì:** JSON Schema là "khuôn mẫu" mô tả cấu trúc và kiểu dữ liệu mà response phải theo. {{then().body(matchesJsonSchema(...))}} kiểm tra toàn bộ response có đúng khuôn không - hữu ích khi bạn cần đảm bảo contract ổn định.
- **Hamcrest matcher là gì:** Bộ "mô tả điều kiện" như {{equalTo(5)}}, {{hasItem("A")}}, {{greaterThan(0)}}; ghép vào {{body("data[0].id", equalTo(5))}} để assert một trường, hoặc {{body("tags", hasItem("vip"))}} cho mảng.
- **Ví dụ (Java):**
~~~java
given().when().get("/users/1")
    .then().statusCode(200)
        .body("id", equalTo(1))
        .body("roles", hasItem("ADMIN"))
        .body(matchesJsonSchema(new ClassPathResource("user-schema.json")));
~~~
- **Vì sao mạnh:** Kiểm tra cả status, từng trường lẫn cấu trúc tổng thể chỉ bằng DSL dễ đọc, thay vì tự parse JSON thủ công.

**Lỗi hay gặp:** Dùng JsonPath sai cú pháp ({{data[0].id}} vs {{data.id}}) làm matcher chạy trên giá trị null; nên in response ra log khi assert fail để dò.

> Senior tip: Dùng JSON Schema validation cho các API contract quan trọng để bắt sớm thay đổi phá vỡ client; kết hợp Hamcrest cho từng trường nghiệp vụ. Tách file schema ra resources để tái dùng.

### Vì sao các phương án còn lại sai
- **Chỉ GET, không POST/PUT**: Sai. RestAssured hỗ trợ đủ method ({{get/post/put/patch/delete}}).
- **Là công cụ chạy browser E2E**: Sai. Đó là Selenium/Playwright; RestAssured chuyên kiểm thử API REST.`
},
{
  id: 'qz-autotest-061',
  topic: 'autotest', level: 'senior',
  q: 'Khi viết test Selenium bền vững, phát biểu nào KHÔNG đúng về cách chọn locator?',
  options: [
    'Ưu tiên {{By.id}} hoặc {{By.name}} vì giá trị này thường ổn định và tìm nhanh',
    'Dùng {{By.linkText}} hay {{By.partialLinkText}} cho liên kết khi text ổn định',
    'Dùng XPath tuyệt đối bắt đầu bằng {{/html/body/...}} để chỉ chính xác vị trí phần tử',
    'Tránh locator theo chỉ số như {{button[2]}} hay full XPath, vì thêm/xóa thẻ cha sẽ làm gãy'
  ],
  answer: 2,
  explain: `**Đáp án đúng: KHÔNG dùng XPath tuyệt đối.** XPath tuyệt đối gắn chặt cấu trúc trang, nên dễ gãy; ưu tiên id/name/linkText và tránh chỉ số.

**Giải thích từng bước:**
- **Locator là gì:** cách Selenium tìm phần tử trên trang (bằng id, tên, class, XPath, CSS…). Chọn locator ổn định giúp test không gãy mỗi lần UI thay đổi nhỏ.
- **XPath tuyệt đối** ({{/html/body/div[1]/div[2]/button}}) mô tả đường dẫn từ gốc trang xuống phần tử. Nếu designer thêm một {{div}} hay đổi thứ tự thành phần, đường dẫn sai và test fail.
- **{{By.id}}/{{By.name}}** thường do developer kiểm soát và đổi ít hơn, nên bền hơn.
- **Ví dụ (Java):**
~~~java
WebElement btn = driver.findElement(By.id("saveBtn"));
btn.click();
~~~
- **Lỗi hay gặp:** copy XPath từ DevTools (công cụ lập trình của trình duyệt) rồi paste vào test. XPath mà DevTools sinh ra thường là tuyệt đối và cực kỳ gièn gãy — không nên dùng trực tiếp.

> Senior tip: Nếu trang chưa có attribute ổn định, đề nghị team thêm {{data-testid}} (thuộc tính dành cho test) và dùng {{By.cssSelector("[data-testid='save']")}} hoặc Playwright {{getByTestId}}. Không bao giờ copy XPath đầy đủ từ trình duyệt vào code test.

### Vì sao các phương án còn lại sai
- **Ưu tiên {{By.id}}/{{By.name}}**: Đây là phát biểu đúng, nên không chọn vì câu hỏi hỏi cái KHÔNG đúng.
- **{{By.linkText}}/{{By.partialLinkText}}**: Đúng cho liên kết khi đoạn text ổn định.
- **Tránh chỉ số/full XPath**: Đúng, đây là practice tốt nên không chọn.`
},
{
  id: 'qz-autotest-062',
  topic: 'autotest', level: 'senior',
  q: 'Trong Selenium, bạn cần chờ một điều kiện với tần suất kiểm tra tuỳ chỉnh và muốn bỏ qua một loại exception cụ thể trong khi chờ. Lớp nào phù hợp nhất?',
  options: [
    'Implicit wait, vì áp dụng cho mọi findElement và tự bỏ qua NoSuchElementException',
    'Thread.sleep, vì dừng chính xác theo milliseconds bạn chỉ định',
    'WebDriverWait, vì là lớp duy nhất có khả năng chờ điều kiện trong Selenium 4',
    'FluentWait, cho phép thiết lập khoảng polling, timeout và các exception cần bỏ qua trong khi chờ'
  ],
  answer: 3,
  explain: `**Đáp án đúng: FluentWait.** FluentWait cho cấu hình chi tiết: khoảng thời gian chờ tối đa, tần suất kiểm tra lại (polling) và danh sách exception bỏ qua trong khi chờ.

**Giải thích từng bước:**
- **FluentWait là gì:** lớp chờ linh hoạt của Selenium. Bạn đặt timeout (thời gian chờ tối đa), pollingEvery (xem xét lại mỗi bao nhiêu ms) và ignoring (bỏ qua exception nào, ví dụ {{NoSuchElementException}}) cho đến khi điều kiện thỏa mãn.
- **WebDriverWait** là dạng phổ biến của FluentWait với polling mặc định, ít cấu hình hơn.
- **Ví dụ (Java):**
~~~java
Wait<WebDriver> wait = new FluentWait<>(driver)
    .withTimeout(Duration.ofSeconds(10))
    .pollingEvery(Duration.ofMillis(200))
    .ignoring(NoSuchElementException.class);
WebElement el = wait.until(d -> d.findElement(By.id("save")));
~~~
- **Lỗi hay gặp:** dùng {{Thread.sleep(5000)}} (chờ cứng) — chậm cố định và vẫn fail nếu phần tử xuất hiện sau 5 giây trên máy chậm.
- **Khi nào dùng:** FluentWait hữu ích khi phần tử xuất hiện theo nhịp bất thường (ví dụ SPA render từng bursts); tình huống thường dùng thì WebDriverWait đã đủ.

> Senior tip: Mức độ chi tiết của FluentWait cao nên code dài hơn; dùng khi bạn thực sự cần điều chỉnh polling hoặc bỏ qua exception. Còn lại WebDriverWait đã đáp ứng đa số tình huống chờ điều kiện.

### Vì sao các phương án còn lại sai
- **Implicit wait**: áp dụng cho mọi tìm phần tử nhưng không cho cấu hình polling hay bỏ qua exception tùy ý; chỉ chờ phần tử xuất hiện, không chờ điều kiện phức tạp.
- **Thread.sleep**: chờ cứng, không kiểm tra điều kiện, dễ flaky và làm suite chậm.
- **WebDriverWait là lớp duy nhất**: sai. FluentWait cũng có trong Selenium và WebDriverWait xây dựng dựa trên cơ chế tương tự.`
},
{
  id: 'qz-autotest-063',
  topic: 'autotest', level: 'senior',
  q: 'Bạn có nhiều page object (Đăng nhập, Trang chủ, Hóa đơn) cùng chứa phần tử header (menu, logo, nút Đăng xuất). Thiết kế Page Object hợp lý là gì?',
  options: [
    'Copy-paste code header vào mỗi page object để mỗi class tự-contained và không cần liên kết giữa các class',
    'Tạo một class BasePage chứa các phần tử/thao tác chung của header, các page object kế thừa BasePage',
    'Gọi thao tác header trực tiếp trong test class mà không qua page object, khiến test phụ thuộc chi tiết locator',
    'Tạo một page object siêu lớn chứa toàn bộ trang web và mọi hành vi, dùng chung cho mọi test'
  ],
  answer: 1,
  explain: `**Đáp án đúng: BasePage chứa thành phần chung, các page object kế thừa.** Giúp tái sử dụng code header, khi header đổi chỉ sửa một chỗ.

**Giải thích từng bước:**
- **Page Object Model (POM) là gì:** mẫu thiết kế tách "mô tả trang" (locator + thao tác) ra khỏi kịch bản test. Mỗi trang có một class; UI đổi thì chỉ sửa class đó.
- **BasePage là gì:** class cha chứa thành phần xuất hiện trên hầu hết mọi trang (header, footer, menu chính, nút đăng xuất). Các page class cụ thể (InvoicePage, LoginPage) kế thừa BasePage.
- **Ví dụ (Java):**
~~~java
public class BasePage {
    protected WebDriver driver;
    @FindBy(id = "logout") protected WebElement logoutBtn;
    public BasePage(WebDriver d) {
        driver = d;
        PageFactory.initElements(d, this);
    }
    public void logout() { logoutBtn.click(); }
}
public class InvoicePage extends BasePage {
    public InvoicePage(WebDriver d) { super(d); }
    // thêm locator/action riêng của trang hóa đơn
}
~~~
- **Lỗi hay gặp:** tạo một "god page" khổng lồ chứa cả website — khó đọc, khó bảo trì; hoặc copy-paste code header vào mấy chục class — sửa header thì phải đi sửa hết.
- **Khi không dùng BasePage:** nếu thành phần chỉ xuất hiện trên một hai trang, không cần ép lên BasePage.

> Senior tip: BasePage chỉ chứa thành phần thực sự dùng trên đa số trang; tránh kế thừa quá sâu (hơn 2 cấp) làm code khó theo dõi.

### Vì sao các phương án còn lại sai
- **Copy-paste header**: trùng lặp code, khi đổi header phải sửa nhiều chỗ, dễ bỏ sót.
- **Gọi header trực tiếp trong test**: phá vỡ POM, test phụ thuộc chi tiết locator header, gãy ngay khi header đổi.
- **Page object siêu lớn**: chứa toàn bộ site trong một class, khó quản lý và dễ xung đột khi nhiều người sửa cùng lúc.`
},
{
  id: 'qz-autotest-064',
  topic: 'autotest', level: 'senior',
  q: 'Bạn cần gọi API upload file (multipart/form-data) bằng RestAssured. Cách gửi file dưới đây là đúng?',
  options: [
    'given().body(new File("report.pdf")).when().post("/upload") — body nhận byte/File nhưng không kèm tên trường form',
    'RestAssured không hỗ trợ upload file, phải dùng Apache HttpClient thủ công cho mọi request và mất DSL',
    'given().multiPart("file", "report.pdf", new File("report.pdf")).when().post("/upload") — đúng, gửi multipart kèm tên trường',
    'given().param("file", "report.pdf").when().post("/upload") — param chỉ gửi giá trị văn bản, không kèm nội dung file'
  ],
  answer: 2,
  explain: `**Đáp án đúng: dùng multiPart()** để gửi file dưới dạng multipart/form-data, đúng với cách trình duyệt và server form thường nhận file.

**Giải thích từng bước:**
- **multipart/form-data là gì:** định dạng gửi dữ liệu kèm file nhị phân qua HTTP, thường dùng cho form upload file trên web.
- **multiPart(name, fileName, file)** của RestAssured gán tên trường (ví dụ "file"), tên file và đối tượng File, rồi đặt Content-Type phù hợp.
- **Ví dụ (Java):**
~~~java
given()
    .multiPart("file", "report.pdf", new File("report.pdf"))
    .contentType(ContentType.MULTIPART)
.when()
    .post("/api/upload")
.then()
    .statusCode(200);
~~~
- **Lỗi hay gặp:** dùng {{body(new File(...))}} gửi nhị phân thô (loại application/octet-stream), không phải form multipart; server dạng form sẽ không đọc được trường file.
- **Sau khi upload:** dùng {{extract().path()}} để lấy URL hoặc id file mà server trả về cho bước kiểm tra sau.

> Senior tip: Kiểm tra server yêu cầu tên trường gì (ví dụ "file" hay "attachment") và content type nào; sai tên trường là lý do phổ biến khiến upload thành công về mặt HTTP nhưng server bỏ qua file.

### Vì sao các phương án còn lại sai
- **body(new File(...))**: gửi nhị phân thô, không gắn tên trường form, server form không nhận dạng được file.
- **RestAssured không hỗ trợ upload**: sai. RestAssured có {{multiPart}} và {{multiPartConfig}} cho upload file.
- **param("file", ...)**: gửi tham số văn bản (query param hoặc form field text), không kèm nội dung nhị phân của file.`
},
{
  id: 'qz-autotest-065',
  topic: 'autotest', level: 'senior',
  multi: true,
  q: 'Trong RestAssured, về cách truyền tham số vào URL API, phát biểu nào đúng? (Chọn 2)',
  options: [
    'queryParam("page", 2) thêm tham số vào chuỗi truy vấn sau dấu ?, ví dụ /users?page=2',
    'queryParam và pathParam là hoàn toàn giống nhau, chỉ khác tên gọi',
    'pathParam chỉ dùng được với method GET, không dùng được POST',
    'pathParam("id", 100) thay thế chỗ đánh dấu {id} trong đường dẫn, ví dụ /users/{id}'
  ],
  answer: [0, 3],
  explain: `**Đáp án đúng: queryParam cho chuỗi truy vấn (?key=value), pathParam thay placeholder {id} trong đường dẫn.** Hai thứ khác về mục đích và vị trí trên URL.

**Giải thích từng bước:**
- **Path param** dùng để định danh tài nguyên trong đường dẫn, ví dụ {{/users/100}}. RestAssured dùng cặp ngoặc nhọn làm chỗ đánh dấu trong đường dẫn, rồi gọi {{pathParam("id", 100)}} để thay thế giá trị vào.
- **Query param** dùng để lọc, sắp xếp, phân trang, xuất hiện sau dấu {{?}}, ví dụ {{/users?page=2&size=10}}.
- **Ví dụ (Java):**
~~~java
given().pathParam("id", 100).when().get("/users/{id}")
given().queryParam("page", 2).queryParam("size", 10).when().get("/users")
~~~
- **Lỗi hay gặp:** nhầm vị trí (đặt id vào query param thay vì path param) khiến server trả 404 không tìm thấy tài nguyên.
- **Khi nào dùng:** path param cho định danh (mã đơn hàng, mã user); query param cho lọc/tùy chọn (trang, kích thước trang, trạng thái).

> Senior tip: Path param nên dùng cho giá trị định danh tài nguyên, query param cho các điều kiện lọc. URL ngắn gọn và server dễ định tuyến route.

### Vì sao các phương án còn lại sai
- **queryParam và pathParam giống nhau**: sai. Chúng đặt ở vị trí khác nhau trên URL và nghĩa khác (định danh so với điều kiện lọc).
- **pathParam chỉ dùng GET**: sai. Dùng được với mọi method HTTP (GET, POST, PUT, DELETE…).`
},
{
  id: 'qz-autotest-066',
  topic: 'autotest', level: 'mid',
  q: 'Trong CI (GitHub Actions, GitLab CI…), bạn muốn chạy test trên Chrome và Firefox cùng lúc để giảm thời gian phản hồi. Practice phù hợp là gì?',
  options: [
    'Chạy lần lượt toàn bộ suite trên Chrome rồi mới Firefox trên cùng một máy',
    'Dùng ma trận (matrix) để cùng lúc chạy nhiều job, mỗi job một trình duyệt',
    'Chỉ chạy test trên Chrome vì đủ để đảm bảo chất lượng',
    'Gộp hai trình duyệt vào một test method để chạy cùng lúc'
  ],
  answer: 1,
  explain: `**Đáp án đúng: dùng ma trận (matrix) của CI** để chia suite thành nhiều job độc lập chạy song song, mỗi job một trình duyệt (hoặc hệ điều hành), từ đó giảm tổng thời gian chờ.

**Giải thích từng bước:**
- **Ma trận CI là gì:** cấu hình sinh ra nhiều job song song, mỗi job kết hợp một giá trị (ví dụ browser = chrome, firefox). Các job chạy trên runner riêng biệt, không ảnh hưởng lẫn nhau.
- **Vì sao giúp:** 200 test chạy 40 phút trên một máy; chia thành 2 job (Chrome/Firefox) chạy cùng lúc có thể còn khoảng 20 phút (cộng overhead nhỏ), giúp phản hồi PR nhanh hơn.
- **Ví dụ (ý tưởng YAML):**
~~~yaml
strategy:
  matrix:
    browser: [chrome, firefox]
~~~
- **Lỗi hay gặp:** chạy tuần tự trên cùng một máy làm pipeline gấp đôi thời gian; hoặc gộp hai trình duyệt vào một test method — không thể vì một WebDriver instance chỉ điều khiển một trình duyệt tại một thời điểm.
- **Trade-off:** ma trận tốn nhiều runner (máy ảo) hơn, cần cân bằng chi phí và tốc độ phản hồi.

> Senior tip: Kết hợp ma trận (nhiều máy/trình duyệt) với sharding (chia suite) nếu bộ test lớn. Lưu ý test phải độc lập, không chia sẻ port/file cố định giữa các job.

### Vì sao các phương án còn lại sai
- **Chạy lần lượt trên cùng máy**: đúng về khả thi nhưng chậm gấp đôi, không giải quyết mục tiêu giảm thời gian.
- **Chỉ chạy Chrome**: bỏ sót lỗi riêng của Firefox (ví dụ CSS, sự kiện trình duyệt khác biệt).
- **Gộp hai trình duyệt vào một test method**: không thể; một instance WebDriver chỉ điều khiển được một trình duyệt.`
},
{
  id: 'qz-autotest-067',
  topic: 'autotest', level: 'senior',
  multi: true,
  q: 'Hai test A và B pass khi chạy riêng, nhưng fail khi chạy A trước B. Nguyên nhân có thể là gì? (Chọn 2)',
  options: [
    'Test A để lại dữ liệu trong DB/state dùng chung, làm bỏng điều kiện ban đầu của test B',
    'Test chạy chậm hơn bình thường',
    'Hai test dùng cùng một tài nguyên cố định (ví dụ port 8080, file output cùng tên)',
    'Máy chạy test có RAM dư'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: test phụ thuộc thứ tự do shared state** (trạng thái dùng chung) — dữ liệu còn dư từ test 1 hoặc tài nguyên cố định bị giữ, làm test 2 fail.

**Giải thích từng bước:**
- **Shared state là gì:** nhiều test chia sẻ cùng một nguồn (cơ sở dữ liệu, biến static, file, port…). Test 1 ghi vào DB, test 2 đọc DB mong đợi trống → test 2 fail do dữ liệu dư của test 1.
- **Tài nguyên cố định:** hai test cùng bind cổng 8080 hoặc ghi file output cùng tên; cái chạy sau sẽ lỗi (port đã dùng, file bị ghi đè).
- **Vì sao chỉ fail khi chạy test 1 trước test 2:** khi chạy riêng, mỗi test ban đầu khởi tạo môi trường sạch; khi chạy loạt, trạng thái từ test trước "rò rỉ" sang test sau.
- **Lỗi hay gặp:** sửa bằng cách ép thứ tự chạy (bắt buộc test 1 trước test 2) — chỉ che giấu vấn đề, không khắc phục gốc; khi chạy song song thì lỗi bùng nổ bất ngờ.

> Senior tip: Mỗi test phải tự tạo và dọn dẹp dữ liệu của mình (rollback transaction, DB riêng, file tạm có tên duy nhất), không giả định thứ tự chạy. CI chạy song song càng dễ trùng loại lỗi này, nên kiểm tra độc lập ngay từ đầu.

### Vì sao các phương án còn lại sai
- **Test chạy chậm hơn**: không phải nguyên nhân làm fail logic; chậm vẫn có thể pass.
- **Máy có RAM dư**: tài nguyên dư không gây fail test; thiếu RAM mới gây vấn đề (và không liên quan thứ tự chạy test 1 trước test 2).`
},
{
  id: 'qz-autotest-068',
  topic: 'autotest', level: 'lead',
  multi: true,
  q: 'Trong Allure report, annotation và phân loại nào giúp team ưu tiên xử lý lỗi? (Chọn 2)',
  options: [
    '@Step dùng để gán mức độ nghiêm trọng cho lỗi',
    '@Severity(SeverityLevel.BLOCKER) đánh dấu test cực kỳ quan trọng, fail thì cần xử lý ngay',
    'Allure chỉ hỗ trợ đánh severity cho test pass, không dùng cho fail',
    'Allure nhóm test theo epic/feature/story, giúp xem lỗi tập trung ở module nào'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: @Severity đánh mức độ quan trọng; epic/feature/story nhóm test theo module để đội thấy lỗi tập trung ở đâu.**

**Giải thích từng bước:**
- **@Severity là gì:** annotation của Allure đánh mức độ nghiêm trọng của test (BLOCKER, CRITICAL, NORMAL, MINOR, TRIVIAL). Test BLOCKER fail thì người phụ trách cần xử lý ngay vì ảnh hưởng chức năng cốt lõi.
- **epic/feature/story:** phân cấp nhóm test. Epic = sản phẩm/tính năng lớn (ví dụ "Thanh toán"), Feature = tính năng con (ví dụ "Thẻ tín dụng"), Story = câu người dùng cụ thể. Allure hiển thị theo cây phân cấp này, giúp thấy module nào bị lỗi nhiều.
- **Ví dụ (Java):**
~~~java
@Severity(SeverityLevel.BLOCKER)
@Epic("Thanh toán")
@Feature("Thẻ tín dụng")
@Test
void testPayByCard() { ... }
~~~
- **Lỗi hay gặp:** đánh mọi test BLOCKER thì mất ý nghĩa phân biệt ưu tiên; khi mọi thứ đều khẩn cấp, thứ gì cũng chờ.
- **Khi dùng severity:** kết hợp với tần suất fail; BLOCKER fail trên CI nên dừng pipeline ngay để sửa trước khi merge.

> Senior tip: severity giúp xếp hạng sự cố, epic/feature/story giúp định vị module. Hai thứ cùng dùng thì báo cáo Allure trở thành công cụ hỗ trợ quyết định cho đội phát hành.

### Vì sao các phương án còn lại sai
- **@Step gán mức độ nghiêm trọng**: sai. @Step gom các hành động thành bước có cấu trúc trong báo cáo, không phải severity.
- **Allure chỉ severity cho test pass**: sai. Severity gắn với test bất kể kết quả pass hay fail, dùng để phân loại tầm quan trọng.`
},
{
  id: 'qz-autotest-069',
  topic: 'autotest', level: 'mid',
  q: 'Bạn chạy test Selenium trên CI (không có màn hình) bằng chế độ headless. Phát biểu nào đúng về Chrome headless mới (--headless=new)?',
  options: [
    'Headless không cần ChromeDriver vì không mở cửa sổ, chỉ cần trình duyệt cài sẵn trên máy CI',
    'Test headless luôn nhanh hơn headful (có màn hình) và không bao giờ flaky, kể cả trên máy CI chậm',
    'Headless mới chạy giống trình duyệt thực tế hơn headless cũ, hỗ trợ nhiều tính năng web hơn',
    'Headless mới không thể chụp screenshot, nên phải chạy headful khi cần kiểm tra hình ảnh'
  ],
  answer: 2,
  explain: `**Đáp án đúng: Chrome headless mới (--headless=new) chạy gần như trình duyệt thật**, hỗ trợ nhiều tính năng web hơn headless cũ.

**Giải thích từng bước:**
- **Headless là gì:** chạy trình duyệt không có cửa sổ giao diện, phù hợp CI vì tiết kiệm tài nguyên và không cần display.
- **Headless cũ (--headless)** có một số hạn chế (ví dụ không hiển thị đúng một số CSS, quyền truy cập, hành trình JS khác biệt so với trình duyệt thật).
- **Headless mới (--headless=new)** dùng engine trình duyệt thực tế hơn, hành vi gần giống khi người dùng mở Chrome bình thường.
- **Ví dụ (Java):**
~~~java
ChromeOptions opts = new ChromeOptions();
opts.addArguments("--headless=new");
WebDriver driver = new ChromeDriver(opts);
~~~
- **Lỗi hay gặp:** giả định headless hoàn toàn giống có màn hình — một số dialog, quyền hạn, hoặc tải file hành xử khác biệt; cần chạy headful định kỳ trên một máy để phát hiện lỗi chỉ xuất hiện khi có giao diện.

> Senior tip: Chạy headless trên CI để nhanh và tiết kiệm; định kỳ chạy headful (có màn hình) để phát hiện sai lệch hành vi giữa hai chế độ.

### Vì sao các phương án còn lại sai
- **Headless không cần ChromeDriver**: sai. Vẫn cần ChromeDriver để điều khiển Chrome, dù không có cửa sổ.
- **Luôn nhanh hơn và không flaky**: sai. Headless thường nhanh hơn nhưng vẫn flaky do mạng, trạng thái dùng chung, thời gian render.
- **Không thể chụp screenshot**: sai. ChromeDriver vẫn hỗ trợ chụp ảnh màn hình ở chế độ headless.`
},
{
  id: 'qz-autotest-070',
  topic: 'autotest', level: 'mid',
  q: 'Trong Selenium, test mở một tab mới sau khi nhấn "Xem chi tiết". Cách chuyển điều khiển của driver sang tab mới là gì?',
  options: [
    'driver.close() rồi mở tab mới bằng driver.get("url"), không chuyển điều khiển sang tab đã mở',
    'Selenium tự chuyển sang tab mới khi tab đó mở, không cần code thêm, kể cả khi có nhiều tab cùng lúc',
    'Dùng driver.switchTo().defaultContent() để vào tab mới, thay vì switchTo().window(handle)',
    'driver.switchTo().window(windowHandle) với windowHandle của tab mới, lấy được từ driver.getWindowHandles()'
  ],
  answer: 3,
  explain: `**Đáp án đúng: dùng getWindowHandles() lấy tập handles của tất cả tab, loại handle tab cũ, rồi switchTo().window(handle của tab mới).**

**Giải thích từng bước:**
- **Window handle là gì:** chuỗi định danh duy nhất của mỗi tab/cửa sổ trình duyệt. Selenium mặc định điều khiển tab đầu tiên; khi có tab mới, bạn phải chuyển thủ công.
- **getWindowHandles()** trả về tập tất cả handle hiện có. So sánh với handle tab đã lưu trước khi nhấn, phần còn lại là tab mới.
- **Ví dụ (Java):**
~~~java
String main = driver.getWindowHandle();
driver.findElement(By.linkText("Xem chi tiết")).click();
for (String handle : driver.getWindowHandles()) {
    if (!handle.equals(main)) {
        driver.switchTo().window(handle);
        break;
    }
}
~~~
- **Lỗi hay gặp:** dùng {{switchTo().defaultContent()}} — đó là lệnh thoát khung iframe, không liên quan đến tab; hoặc giả định driver tự chuyển sang tab mới (thực ra không).
- **Sau khi xong:** close() tab mới rồi switch() lại tab chính để các test sau không bị ảnh hưởng.

> Senior tip: Mỗi tab có handle riêng; sau khi chuyển, hãy kiểm tra URL hoặc tiêu đề để xác nhận đang ở tab mong muốn trước khi assert.

### Vì sao các phương án còn lại sai
- **driver.close() rồi get()**: đóng tab hiện tại rồi mở URL mới — không phải chuyển điều khiển sang tab đã mở.
- **Selenium tự chuyển tab**: sai. Driver vẫn ở tab cũ cho tới khi gọi switchTo().window.
- **switchTo().defaultContent()**: dùng để thoát iframe (khung nhúng trong trang), không phải để chuyển tab.`
},
{
  id: 'qz-autotest-071',
  topic: 'autotest', level: 'mid',
  q: 'Bạn muốn test E2E Playwright for Java tự động fail nếu trang phát sinh lỗi JavaScript (uncaught exception). Cách làm đúng là gì?',
  options: [
    'Bật {{page.setDefaultTimeout(30000)}} để chờ lỗi JavaScript xuất hiện và tự thử lại cho đến khi thấy',
    '{{page.onPageError(err -> errors.add(err))}} để thu thập lỗi, rồi {{assertTrue(errors.isEmpty())}} sau khi thao tác',
    '{{page.onConsoleMessage}} không tồn tại nên không thể bắt lỗi JS, chỉ có {{page.onPageError}}',
    'Dùng {{page.waitForTimeout(1000)}} rồi kiểm tra {{page.title()}}, giả định trang đã ổn định sau 1 giây'
  ],
  answer: 1,
  explain: `**Tóm tắt:** Playwright phát sự kiện {{pageerror}} khi trang ném ra một JS exception không bắt (uncaught). Bạn đăng ký listener TRƯỚC khi điều hướng, gom lỗi vào một list, rồi assert list rỗng ở cuối test.

**Giải thích từng bước:**
- **Page error là gì:** Khi code JavaScript của trang lỗi (ví dụ gọi hàm không tồn tại, truy cập thuộc tính của {{null}}), trình duyệt bắn một "uncaught exception". Người dùng thường không thấy, nhưng đó là dấu hiệu trang hỏng ngầm.
- **Vì sao cần bắt:** Test E2E có thể vẫn "pass" vì UI render được, trong khi console đang ngập lỗi. Bắt {{pageerror}} giúp phát hiện lỗi mà mắt thường bỏ qua.
- **Hoạt động thế nào (Java):**
~~~java
import java.util.*;
import static org.junit.jupiter.api.Assertions.assertTrue;

List<Error> errors = new ArrayList<>();
page.onPageError(errors::add);      // đăng ký TRƯỚC khi tải trang
page.navigate("https://app.example.com/checkout");
page.getByRole(AriaRole.BUTTON,
    new Page.GetByRoleOptions().setName("Đặt hàng")).click();
assertTrue(errors.isEmpty(), "Có lỗi JS: " + errors);
~~~
- **Bổ sung console error:** Ngoài {{pageerror}}, có thể bắt {{page.onConsoleMessage(msg -> ...)}} và lọc {{msg.type() == ConsoleMessage.Type.ERROR}} để bắt cả lỗi log ở mức error.

**Lỗi hay gặp:** Đăng ký listener SAU khi trang đã tải xong - các lỗi lúc khởi động đã bắn ra và bị bỏ lỡ. Hoặc chỉ bắt mà quên assert, khiến test không fail.

> Senior tip: Gom lỗi JS và assert rỗng ở bước cuối là "safety net" rẻ tiền nhưng bắt được rất nhiều lỗi front-end lọt qua. Kết hợp với {{onConsoleMessage}} lọc type error để phủ rộng hơn.

### Vì sao các phương án còn lại sai
- **{{setDefaultTimeout(30000)}}**: Chỉ chỉnh thời gian chờ tối đa cho action, không liên quan việc bắt lỗi JS.
- **{{onConsoleMessage}} không tồn tại**: Sai. API này có thật; và {{pageerror}} mới là sự kiện dành riêng cho uncaught exception.
- **{{waitForTimeout}} rồi kiểm tra {{title()}}**: Chờ cứng và kiểm tra tiêu đề không phát hiện được lỗi JS.`
},
{
  id: 'qz-autotest-072',
  topic: 'autotest', level: 'senior',
  q: 'Sau khi bấm "Gửi", server xử lý bất đồng bộ và trạng thái đơn hàng chuyển sang "DONE" sau khoảng 2 giây. Bạn muốn chờ điều kiện này (không gắn với một locator cụ thể) trong Playwright for Java. API nào phù hợp?',
  options: [
    'Sử dụng {{page.waitForTimeout(2000)}} rồi kiểm tra một lần - chờ cứng 2 giây, test fail nếu máy chậm hơn 2 giây.',
    'Vòng lặp for lặp gọi API trạng thái đơn hàng, mỗi lần chờ 50ms, kiểm tra 100 lần tổng - có thể bỏ lỡ nếu timeout ngắn.',
    'Viết vòng lặp poll gọi API getOrderStatus mỗi 500ms, tối đa 20 lần (khoảng 10 giây), rồi assert kết quả đúng - là pattern khuyên dùng nhất.',
    'Sử dụng {{page.waitForLoadState()}} để chờ tất cả request mạng xong, sau đó kiểm tra trạng thái đơn hàng - nhưng không chờ xong một request nghiệp vụ cụ thể.',
  ],
  answer: 2,
  explain: `**Tóm tắt:** Playwright Java không có API poll built-in như {{expect.poll}} (có ở Node.js); với điều kiện async ngoài locator, bạn tự viết vòng lặp poll gọi API và assert khi đạt giá trị, trong một timeout cho trước.

**Giải thích từng bước:**
- **Vì sao cần:** Web-first assertion {{assertThat(locator)...}} chỉ áp cho phần tử UI. Khi điều kiện cần chờ là dữ liệu từ API hoặc trạng thái backend (ví dụ đơn hàng chuyển sang {{"DONE"}}), Playwright Java không có lệnh chờ sẵn cho điều kiện đó.
- **Cách làm đúng (Java):**
~~~java
import static org.junit.jupiter.api.Assertions.assertTrue;

boolean done = false;
for (int i = 0; i < 20 && !done; i++) {   // thử mỗi 500ms, tối đa khoảng 10 giây
  done = "DONE".equals(api.getOrderStatus(id));
  if (!done) Thread.sleep(500);
}
assertTrue(done, "Đơn hàng không chuyển thành DONE");
~~~
- **Không dùng:** {{page.waitForTimeout(2000)}} rồi kiểm tra một lần — chờ cứng, fail oan nếu máy chậm hơn 2 giây; {{isVisible()}} không auto-wait và không dùng cho điều kiện API; {{waitForLoadState()}} chỉ chờ tải trang, không theo dõi trạng thái business.

**Lỗi hay gặp:** Vòng lặp poll vô hạn hoặc thiếu timeout làm test treo; luôn giới hạn thời gian và assert kết quả cuối cùng.

> Senior tip: Nếu dự án đã dùng Awaitility, hãy dùng {{await().until(() -> "DONE".equals(api.getOrderStatus(id)))}}; với Playwright thuần, vòng lặp poll có timeout như trên là cách trực tiếp nhất.

### Vì sao các phương án còn lại sai
  - **waitForTimeout**: Chờ cứng, không đảm bảo trạng thái đã đổi; CI chậm hơn là fail.
  - **isVisible() trong vòng lặp for**: {{isVisible()}} không auto-wait và điều kiện ở đây không phải là hiển thị; vòng lặp tự viết dễ sai và không có timeout chuẩn.
  - **waitForLoadState() chờ mọi async xong**: Load state chỉ phản ánh tải trang/tài nguyên, không theo dõi một request nghiệp vụ cụ thể hay trạng thái backend.`
},
{
  id: 'qz-autotest-073',
  topic: 'autotest', level: 'senior',
  multi: true,
  q: 'Trong Selenium 4, lớp {{Actions}} hỗ trợ những nhóm thao tác nào? (Chọn 2)',
  options: [
    'Thao tác chuột nâng cao như hover (di chuột lên phần tử) bằng {{moveToElement}}',
    'Kéo thả (drag and drop) bằng {{dragAndDrop}}',
    'Tự động chờ phần tử visible giống {{WebDriverWait}}',
    'Đọc và trả về text của phần tử'
  ],
  answer: [0, 1],
  explain: `**Tóm tắt:** {{Actions}} mô phỏng các tương tác chuột/bàn phím nâng cao mà {{element.click()}} đơn thuần không làm được: hover, click giữ chuột, kéo thả, phím tổ hợp. Nó KHÔNG có cơ chế chờ và KHÔNG đọc dữ liệu phần tử.

**Giải thích từng bước:**
- **Actions là gì:** Một "bộ mô phỏng hành vi người dùng" - nó tổng hợp chuỗi thao tác (di chuột, nhấn, thả) rồi thực thi bằng {{perform()}} hoặc {{build().perform()}}.
- **Hover (moveToElement):** Di con trỏ lên phần tử để hiện tooltip/menu; {{click()}} không làm được việc này.
- **Kéo thả (dragAndDrop):** Nắm phần tử nguồn, di tới đích, thả ra - dùng cho kanban, sắp xếp danh sách.
- **Ví dụ (Java):**
~~~java
Actions actions = new Actions(driver);
actions.moveToElement(driver.findElement(By.id("menu")))
       .click(driver.findElement(By.id("item")));
actions.perform();

new Actions(driver)
    .dragAndDrop(from, to)   // kéo thả
    .perform();
~~~
- **Lưu ý:** Actions không tự chờ phần tử xuất hiện; nếu phần tử chưa sẵn sàng vẫn lỗi như thường. Bạn vẫn cần WebDriverWait trước đó.

**Lỗi hay gặp:** Gọi {{build()}} mà quên {{perform()}} (thao tác không chạy). Hoặc kỳ vọng Actions tự retry - nó không có cơ chế đó.

> Senior tip: Với hover/kéo thả hãy dùng Actions; với click/điền thông thường thì dùng thẳng WebElement để code gọn. Actions tỏa sáng (phát huy) ở tương tác phức tạp chuột/bàn phím.

### Vì sao các phương án còn lại sai
- **Tự chờ visible giống WebDriverWait**: Sai. Actions chỉ thực thi thao tác, không có timeout/polling; việc chờ thuộc WebDriverWait.
- **Đọc text phần tử**: Sai. Đọc nội dung dùng {{element.getText()}}; Actions không trả về dữ liệu.`
},
{
  id: 'qz-autotest-074',
  topic: 'autotest', level: 'mid',
  q: 'Trang có dropdown HTML {{<select id="city">}} với các {{<option>}}. Trong Selenium, cách chọn option "Hà Nội" đúng là gì?',
  options: [
    '{{driver.findElement(By.id("city")).click()}} là tự chọn được option trong dropdown',
    'new {{Select}}(driver.findElement(By.id("city"))).selectByVisibleText("Hà Nội")',
    'Phải dùng {{Actions.moveToElement}} để hover rồi click chọn option',
    '{{Select}} chỉ dùng cho {{input type=text}} chứ không dùng cho select'
  ],
  answer: 1,
  explain: `**Tóm tắt:** Với phần tử {{<select>}}, Selenium cung cấp lớp {{Select}}: bọc phần tử đó rồi gọi {{selectByVisibleText}} (theo chữ hiển thị), {{selectByValue}} (theo giá trị attribute value) hoặc {{selectByIndex}} (theo thứ tự).

**Giải thích từng bước:**
- **Select là gì:** Lớp tiện ích (org.openqa.selenium.support.ui.Select) giúp thao tác dropdown HTML mà không phải tự mò từng {{<option>}}.
- **Ba cách chọn:**
  - {{selectByVisibleText("Hà Nội")}} - theo đúng chữ người dùng thấy.
  - {{selectByValue("HN")}} - theo attribute value của option (ổn định hơn nếu text đổi).
  - {{selectByIndex(0)}} - theo vị trí (giòn, tránh dùng).
- **Ví dụ (Java):**
~~~java
Select city = new Select(driver.findElement(By.id("city")));
city.selectByVisibleText("Hà Nội");
// hoặc ổn định hơn khi text có thể đổi:
city.selectByValue("HN");
~~~
- **Vì sao không click tay:** {{click()}} chỉ mở dropdown, không chọn; bạn còn phải tìm {{<option>}} rồi click - nhiều bước và dễ sai.

**Lỗi hay gặp:** Dùng {{selectByVisibleText}} với text có khoảng trắng thừa hoặc khác dấu - không khớp thì ném {{NoSuchElementException}}. Khi đó nên dùng {{selectByValue}} với giá trị do dev kiểm soát.

> Senior tip: Ưu tiên {{selectByValue}} (bám value ổn định) hơn {{selectByVisibleText}} (bám text dễ đổi theo ngôn ngữ). Với dropdown tự render (không phải {{<select>}} gốc), phải dùng cách khác vì {{Select}} không áp dụng.

### Vì sao các phương án còn lại sai
- **{{click()}} tự chọn option**: Sai. Click chỉ mở danh sách, không chọn giá trị.
- **Dùng Actions.moveToElement**: Không phải cách chuẩn; dropdown {{<select>}} có lớp {{Select}} chuyên dụng.
- **Select chỉ cho input text**: Sai. {{Select}} chỉ dùng cho {{<select>}}; input text dùng {{sendKeys}}.`
},
{
  id: 'qz-autotest-075',
  topic: 'autotest', level: 'senior',
  q: 'Trong Playwright for Java, ô nhập email có {{<label for="email">Email</label>}} gắn với {{<input id="email">}}. Locator nào bền vững và đúng ngữ nghĩa accessibility nhất?',
  options: [
    '{{page.getByTestId("email")}} dù trang không có data-testid',
    '{{page.locator("#email")}}',
    '{{page.locator("input")}}',
    '{{page.getByLabel("Email")}}'
  ],
  answer: 3,
  explain: `**Tóm tắt:** {{getByLabel}} tìm control theo text của {{<label>}} gắn với nó - bám vào ngữ nghĩa form (ý nghĩa của ô nhập) nên bền khi class/CSS đổi, đồng thời phản ánh đúng accessibility.

**Giải thích từng bước:**
- **Label (nhãn) là gì:** Văn bản mô tả một ô nhập, gắn qua {{for}} khớp {{id}} của input (hoặc bọc input bên trong label). Đây là cách trình bày chuẩn để screen reader đọc đúng tên ô.
- **getByLabel hoạt động thế nào:** Nó tìm phần tử control (input/textarea/select) có nhãn khớp "Email", bất kể id/class là gì. Khi designer đổi CSS, test vẫn chạy.
- **Ví dụ (Java):**
~~~java
page.getByLabel("Email").fill("a@example.com");
~~~
- **So sánh nhanh:** {{getByLabel}} ưu tiên cao ngang {{getByRole}} vì gắn với ý nghĩa; {{locator("#email")}} tuy chạy được nhưng bám id (dễ đổi), kém ngữ nghĩa hơn.

**Lỗi hay gặp:** Trang quên gắn {{for}}/{{id}} hoặc không bọc label - {{getByLabel}} không tìm ra; khi đó nên đề nghị team sửa markup cho đúng accessibility thay vì chuyển sang CSS giòn.

> Senior tip: Thứ tự ưu tiên locator: getByRole/getByLabel (ngữ nghĩa) > getByTestId (hợp đồng test) > CSS/id (phương án cuối). Form nên dùng getByLabel để vừa bền vừa kiểm tra luôn tính accessible.

### Vì sao các phương án còn lại sai
- **{{locator("#email")}}**: Chạy được nhưng bám id - đổi id là gãy; kém bền và không kiểm tra ngữ nghĩa nhãn.
- **{{locator("input")}}**: Quá chung, khớp mọi ô input trên trang; không xác định đúng ô email.
- **{{getByTestId("email")}} khi không có data-testid**: Không tìm thấy phần tử vì attribute đó không tồn tại.`
},
{
  id: 'qz-autotest-076',
  topic: 'autotest', level: 'senior',
  multi: true,
  q: 'Bạn cần test tính năng "chi nhánh gần bạn" dùng geolocation của trình duyệt. Những phát biểu nào đúng về {{context.grantPermissions}} trong Playwright for Java? (Chọn 2)',
  options: [
    'Có thể cấp quyền {{geolocation}} cho context rồi set toạ độ qua {{setGeolocation}}',
    'Quyền cấp cho một {{BrowserContext}} áp dụng cho mọi {{Page}} trong context đó',
    '{{grantPermissions}} chỉ áp dụng cho tab hiện tại, không chia sẻ giữa các Page',
    'Phải mở Chrome có giao diện (headed) mới dùng được geolocation trong test'
  ],
  answer: [0, 1],
  explain: `**Tóm tắt:** {{context.grantPermissions(...)}} cấp quyền trình duyệt (geolocation, notification, camera...) cho cả {{BrowserContext}}; kết hợp {{setGeolocation}} để giả lập toạ độ. Quyền thuộc context nên mọi Page bên trong đều dùng được, kể cả khi chạy headless.

**Giải thích từng bước:**
- **Permission (quyền) là gì:** Trình duyệt hỏi người dùng trước khi cho web dùng vị trí, camera, thông báo. Trong test không có người bấm "Cho phép", nên bạn phải cấp quyền bằng code.
- **Vì sao ở Context:** Context là phiên cô lập; cấp quyền ở đây giúp mọi tab trong cùng phiên đều có quyền, tránh phải cấp lặp cho từng Page.
- **Hoạt động thế nào (Java):**
~~~java
BrowserContext ctx = browser.newContext();
ctx.grantPermissions(java.util.Set.of("geolocation"));
ctx.setGeolocation(21.0278, 105.8342); // toạ độ Hà Nội
Page page = ctx.newPage();
page.navigate("https://app.example.com/branches");
~~~
- **Headless vẫn được:** Geolocation là dữ liệu giả lập do bạn set, không cần màn hình thật; headless vẫn hoạt động.

**Lỗi hay gặp:** Cấp quyền cho Page thay vì Context rồi mở tab mới bị thiếu quyền. Hoặc quên {{setGeolocation}} nên trang nhận vị trí mặc định (thường là rỗng) và tính năng không kích hoạt.

> Senior tip: Đóng gói việc cấp quyền + set toạ độ vào một helper tạo context để tái dùng cho mọi test cần định vị. Với nhiều locale/vị trí, tạo nhiều context cấu hình khác nhau.

### Vì sao các phương án còn lại sai
- **Chỉ áp dụng cho tab hiện tại, không chia sẻ**: Sai. Quyền thuộc {{BrowserContext}}, mọi Page trong context đều hưởng.
- **Phải mở headed mới dùng được**: Sai. Geolocation là giả lập qua {{setGeolocation}}, chạy tốt cả headless.`
},
{
  id: 'qz-autotest-077',
  topic: 'autotest', level: 'mid',
  q: 'Bạn cần gọi API được bảo vệ bằng OAuth2 Bearer token bằng RestAssured. Cách gắn token đúng là gì?',
  options: [
    'given().body(token).when().get("/orders")',
    'given().queryParam("token", token).when().get("/orders")',
    'given().auth().oauth2(token).when().get("/orders")',
    'RestAssured không hỗ trợ OAuth2'
  ],
  answer: 2,
  explain: `**Tóm tắt:** {{given().auth().oauth2(token)}} tự động thêm header {{Authorization: Bearer <token>}} cho request, đúng chuẩn OAuth2 resource request.

**Giải thích từng bước:**
- **OAuth2 Bearer token là gì:** Sau khi đăng nhập, client nhận một chuỗi token; mỗi lần gọi API phải kèm header {{Authorization: Bearer <token>}} để server xác thực. Đây là cách phổ biến cho API hiện đại.
- **auth().oauth2(token) làm gì:** RestAssured sinh giúp bạn header chuẩn, khỏi phải tự ghép chuỗi "Bearer " + token (dễ sai).
- **Ví dụ (Java):**
~~~java
given()
    .auth().oauth2(token)          // thêm Authorization: Bearer ...
    .when()
    .get("/orders")
    .then()
    .statusCode(200);
~~~
- **Các kiểu auth khác có sẵn:** {{.auth().basic(user, pass)}} (Basic), {{.auth().preemptive()}}... nhưng với Bearer thì dùng {{oauth2}}.

**Lỗi hay gặp:** Tự ghép header bằng {{.header("Authorization", "Bearer " + token)}} - vẫn chạy nhưng {{auth().oauth2}} gọn và ít lỗi hơn. Hoặc quên token nên nhận 401.

> Senior tip: Lấy token một lần trong {{@BeforeAll}}/setup rồi tái sử dụng; nếu token hết hạn giữa chừng, làm cơ chế refresh để tránh cả loạt test fail 401.

### Vì sao các phương án còn lại sai
- **{{.body(token)}}**: {{body()}} là nội dung request (payload), không phải header xác thực; server không nhận token từ body theo chuẩn Bearer.
- **{{.queryParam("token", token)}}**: Đưa token lên URL - sai chuẩn và lộ token trong log/URL; không thay được header Authorization.
- **RestAssured không hỗ trợ OAuth2**: Sai. {{auth().oauth2(...)}} là API chính thức.`
},
{
  id: 'qz-autotest-078',
  topic: 'autotest', level: 'senior',
  q: 'Trong Testcontainers, thành phần nào chịu trách nhiệm dọn dẹp (xóa) các container sau khi JVM test thoát, kể cả khi test crash?',
  options: [
    'JUnit 5 {{@AfterEach}} chạy cleanup sau mỗi test method nếu JVM còn sống',
    'Docker daemon tự xóa mọi container đang chạy mỗi phút một lần',
    'Ryuk (resource reaper) — container phụ do Testcontainers khởi động để theo dõi và xóa container test',
    'Testcontainers không dọn dẹp gì, lập trình viên phải tự xóa container tay'
  ],
  answer: 2,
  explain: `**Tóm tắt:** Testcontainers khởi động một container phụ tên Ryuk làm "resource reaper" (kẻ dọn dẹp): nó theo dõi kết nối từ JVM test và xóa mọi container test khi JVM thoát - kể cả khi thoát bất thường.

**Giải thích từng bước:**
- **Vấn đề rò rỉ tài nguyên:** Nếu test tạo container DB/Kafka mà không xóa, mỗi lần chạy để lại container "mồ côi" ngốn RAM/CPU; lâu dài máy CI hết tài nguyên.
- **Ryuk hoạt động thế nào:** Khi Testcontainers bắt đầu, nó dựng container Ryuk. Ryuk giữ kết nối tới JVM; khi kết nối đứt (test xong hoặc crash), Ryuk tự xóa các container do phiên đó tạo. Đây là "vòng đời tự hủy" an toàn.
- **Vì sao không dựa @AfterEach:** Nếu JVM bị kill (CI timeout, OOM), {{@AfterEach}} không kịp chạy; Ryuk vẫn dọn vì nó canh theo kết nối, không theo lệnh gọi.
- **Tùy chọn:** Có thể tắt Ryuk bằng biến môi trường {{TESTCONTAINERS_RYUK_DISABLED=true}} (thường không nên, dễ rò rỉ), hoặc bật reuse để tái dùng container giữa các lần chạy.

**Lỗi hay gặp:** Tắt Ryuk rồi quên dọn tay - container tích tụ làm CI ì ạch. Hoặc dùng container với cờ {{--rm}} thủ công mà không hiểu Testcontainers đã có cơ chế riêng.

> Senior tip: Để Ryuk mặc định bật; chỉ tắt khi bạn thực sự kiểm soát vòng đời container. Trên CI, Ryuk giúp đảm bảo không rò rỉ container sau hàng trăm lần build.

### Vì sao các phương án còn lại sai
- **JUnit 5 {{@AfterEach}}**: Không chạy được nếu JVM chết đột ngột; Testcontainers không dựa vào nó để dọn.
- **Docker daemon tự xóa mỗi phút**: Sai. Docker không tự xóa container đang chạy; nếu không có reaper, container ở lại.
- **Không dọn dẹp, phải xóa tay**: Sai. Ryuk chính là cơ chế dọn tự động mặc định.`
},
{
  id: 'qz-autotest-079',
  topic: 'autotest', level: 'senior',
  multi: true,
  q: 'Về chạy song song trong Playwright Test: nhiều {{workers}} trên một máy so với {{sharding}} chia nhiều máy. Những phát biểu nào đúng? (Chọn 2)',
  options: [
    '{{workers}} là số tiến trình song song TRÊN MỘT máy; {{sharding}} chia bộ test ra NHIỀU máy/agent CI',
    'Tăng {{workers}} luôn luôn làm test nhanh hơn mà không cần quan tâm CPU/RAM',
    'Test phải độc lập (không chia sẻ state) thì mới chạy song song an toàn',
    '{{fullyParallel}} chỉ hoạt động khi có sharding'
  ],
  answer: [0, 2],
  explain: `**Tóm tắt:** {{workers}} là mức song song trong một máy (nhiều tiến trình), còn {{sharding}} là chia suite trên nhiều máy. Muốn song song đúng, test phải độc lập; còn {{fullyParallel}} là cờ riêng, không phụ thuộc sharding.

**Giải thích từng bước:**
- **Workers (công nhân):** Mỗi worker là một tiến trình chạy một phần test. Tăng workers tận dụng nhiều lõi CPU nhưng bị chặn bởi tài nguyên máy (RAM, số core). Quá nhiều workers gây tranh chấp tài nguyên, chậm đi hoặc OOM.
- **Sharding (chia mảnh):** Chia danh sách test thành N phần không giao nhau, mỗi máy CI chạy một phần ({{--shard=1/4}}...). Mục tiêu là scale ra nhiều máy để giảm tổng thời gian.
- **Điều kiện tiên quyết - độc lập:** Nếu test chia sẻ state (DB chung, file cố định, phụ thuộc thứ tự), chạy song song sẽ cho kết quả sai/flaky. Đây là yêu cầu bắt buộc cho cả workers lẫn sharding.
- **fullyParallel:** Cờ trong Playwright Test cho phép chạy song song các test trong cùng một file (mặc định test trong một file chạy tuần tự). Nó độc lập với sharding - không cần sharding vẫn dùng được.

**Lỗi hay gặp:** Đặt workers quá cao trên máy yếu làm OOM; hoặc bật song song cho suite cũ phụ thuộc thứ tự - bùng nổ flaky.

> Senior tip: Chỉnh workers vừa với CPU/RAM của runner; kết hợp sharding khi suite quá lớn. Trước hết làm mọi test độc lập, rồi mới bật song song.

### Vì sao các phương án còn lại sai
- **Tăng workers luôn nhanh hơn, không cần quan tâm tài nguyên**: Sai. Vượt quá CPU/RAM gây tranh chấp, chậm hơn hoặc crash.
- **{{fullyParallel}} chỉ chạy khi có sharding**: Sai. Hai cơ chế độc lập; fullyParallel là cờ cấu hình riêng của Playwright Test.`
},
{
  id: 'qz-autotest-080',
  topic: 'autotest', level: 'mid',
  q: 'Trang có ô upload {{<input type="file" id="cv">}}. Trong Playwright for Java, cách nạp file vào ô này đúng là gì?',
  options: [
    '{{page.locator("#cv").fill("cv.pdf")}}',
    '{{page.locator("#cv").click()}} rồi gõ đường dẫn bằng bàn phím',
    '{{page.locator("#cv").sendKeys("cv.pdf")}}',
    '{{page.locator("#cv").setInputFiles(Paths.get("cv.pdf"))}}'
  ],
  answer: 3,
  explain: `**Tóm tắt:** Với {{<input type="file">}}, dùng {{setInputFiles(...)}} để nạp trực tiếp file; đây là API chuyên dụng, không cần mở hộp thoại chọn file của hệ điều hành.

**Giải thích từng bước:**
- **Input type=file là gì:** Ô cho phép chọn file từ máy; khi bấm thường mở hộp thoại OS. Trong test tự động, ta không muốn thao tác hộp thoại đó.
- **setInputFiles làm gì:** Gán thẳng đường dẫn file vào input mà không cần UI hộp thoại; Playwright mô phỏng việc chọn file tức thì.
- **Hoạt động thế nào (Java):**
~~~java
page.locator("#cv").setInputFiles(Paths.get("src/test/resources/cv.pdf"));
// sau đó bấm nút upload nếu cần
page.getByRole(AriaRole.BUTTON,
    new Page.GetByRoleOptions().setName("Gửi CV")).click();
~~~
- **Có thể nạp nhiều file:** {{setInputFiles(Path...)}} với input {{multiple}}.

**Lỗi hay gặp:** Dùng {{fill()}} hay {{sendKeys()}} cho ô file - không hoạt động (trình duyệt chặn gõ trực tiếp vào input file vì lý do bảo mật). Hoặc đường dẫn sai/thiếu file - ném lỗi ngay.

> Senior tip: Đặt file test trong {{src/test/resources}} và nạp bằng đường dẫn tương đối ổn định; tránh đường dẫn tuyệt đối của máy local (hỏng khi chạy CI).

### Vì sao các phương án còn lại sai
- **{{fill("cv.pdf")}}**: {{fill}} dùng cho input text/textarea; không nạp được file.
- **{{click()}} rồi gõ đường dẫn**: Hộp thoại chọn file là OS-native, Playwright không tự gõ vào đó; đây không phải cách làm.
- **{{sendKeys("cv.pdf")}}**: Trình duyệt chặn nhập trực tiếp vào input file; phải dùng {{setInputFiles}}.`
},
{
  id: 'qz-autotest-081',
  topic: 'autotest', level: 'mid',
  q: 'Trong Playwright for Java, để chờ một request API cụ thể hoàn thành trước khi tiếp tục test, API nào phù hợp nhất?',
  options: [
    '{{page.waitForRequest("**/api/orders")}}',
    '{{page.waitForResponse("**/api/orders")}}',
    '{{Thread.sleep(2000)}}',
    '{{page.waitForLoadState()}}'
  ],
  answer: 1,
  explain: `**Tóm tắt:** Dùng {{page.waitForResponse(pattern)}} để chờ response của request đã phát ra; {{waitForRequest}} chỉ chờ request gửi đi (chưa có kết quả).
  
### Vì sao các phương án còn lại sai
  - **waitForRequest**: Chờ request được gửi, không chờ server xử lý xong.
  - **Thread.sleep**: Chờ cứng, flaky và chậm.
  - **waitForLoadState**: Chờ trạng thái tải trang, không liên quan đến một API cụ thể.`
},
{
  id: 'qz-autotest-082',
  topic: 'autotest', level: 'senior',
  multi: true,
  q: 'Những cách nào giúp giảm flaky test trong Playwright? (Chọn 2)',
  options: [
    'Dùng locator theo role/text thay vì CSS giòn',
    'Thêm {{Thread.sleep}} cố định ở mọi bước',
    'Dùng web-first assertion {{assertThat}} thay vì kiểm tra tức thời',
    'Chia sẻ state giữa các test để nhanh hơn'
  ],
  answer: [0, 2],
  explain: `**Tóm tắt:** Locator ổn định và web-first assertion tự retry giúp test ít phụ thuộc timing.
  
### Vì sao các phương án còn lại sai
  - **Thread.sleep cố định**: Làm chậm và vẫn flaky khi môi trường chậm hơn.
  - **Chia sẻ state**: Gây coupling và flaky giữa các test.`
},
{
  id: 'qz-autotest-083',
  topic: 'autotest', level: 'mid',
  q: 'Trong Playwright, {{page.waitForLoadState("networkidle")}} thường dùng khi nào?',
  options: [
    'Chờ trang không còn request mạng trong khoảng 500ms liên tục, hữu ích sau navigation nặng',
    'Chờ một phần tử cụ thể xuất hiện hoặc đạt trạng thái mong muốn trên trang',
    'Chờ file tải về hoàn tất trước khi tiếp tục kiểm tra',
    'Chờ popup hoặc tab mới mở ra từ thao tác click'
  ],
  answer: 0,
  explain: `**Tóm tắt:** {{networkidle}} chờ cho đến khi không còn request mạng trong ~500ms, hữu ích sau navigation nặng.

### Vì sao đáp án đúng
  - **Chờ trang không còn request mạng trong khoảng 500ms liên tục**: {{networkidle}} chờ đến khi không còn request mạng trong ~500ms, phù hợp sau navigation nặng hoặc SPA load dữ liệu; không phải chờ phần tử hay file.

### Vì sao các phương án còn lại sai
  - **Chờ một phần tử cụ thể xuất hiện**: Dùng locator/web-first assertion như {{assertThat(locator).isVisible()}}.
  - **Chờ file tải về hoàn tất**: Dùng {{waitForDownload}} để nhận sự kiện download.
  - **Chờ popup hoặc tab mới mở**: Dùng {{waitForPopup}} để bắt sự kiện popup.`
},
{
  id: 'qz-autotest-084',
  topic: 'autotest', level: 'mid',
  q: 'Để chụp screenshot khi test fail trong Playwright for Java, cách nào hợp lý?',
  options: [
    'Gọi {{page.screenshot()}} trong cleanup khi test fail để lưu minh chứng tức thời',
    'Chỉ cần bật headed mode là đủ để xem lỗi khi chạy',
    'Dùng {{Thread.sleep}} rồi chụp ảnh sau khi chờ cứng',
    'Không cần screenshot vì đã có trace đầy đủ'
  ],
  answer: 0,
  explain: `**Tóm tắt:** Chụp screenshot trong cleanup khi fail giúp debug nhanh; trace đầy đủ hơn nhưng screenshot là minh chứng tức thời.

### Vì sao đáp án đúng
  - **Gọi {{page.screenshot()}} trong cleanup khi test fail**: Chụp ảnh trạng thái UI tại thời điểm fail, hữu ích cho báo cáo và debug nhanh; nên đặt trong cleanup có điều kiện fail.

### Vì sao các phương án còn lại sai
  - **Chỉ cần bật headed mode**: CI thường chạy headless, không khả thi để quan sát.
  - **Dùng {{Thread.sleep}} rồi chụp**: Chờ cứng không giải quyết timing và vẫn có thể chụp sai thời điểm.
  - **Không cần screenshot vì đã có trace**: Trace tốt nhưng screenshot vẫn hữu ích cho báo cáo nhanh và chia sẻ.`
},
{
  id: 'qz-autotest-085',
  topic: 'autotest', level: 'mid',
  q: 'Trong Playwright, {{locator.press("Enter")}} thường dùng để làm gì?',
  options: [
    'Gửi phím Enter vào phần tử đang focus để submit form hoặc điều hướng',
    'Chụp screenshot trạng thái hiện tại của phần tử',
    'Điều hướng trang tới URL được chỉ định',
    'Tạo browser context mới để cô lập session'
  ],
  answer: 0,
  explain: `**Tóm tắt:** {{press}} mô phỏng nhấn phím trên phần tử (Enter/Tab/...), thường dùng submit form hoặc điều hướng keyboard.

### Vì sao đáp án đúng
  - **Gửi phím Enter vào phần tử đang focus**: {{press}} mô phỏng nhấn phím trên phần tử, thường dùng submit form hoặc điều hướng bàn phím.

### Vì sao các phương án còn lại sai
  - **Chụp screenshot**: Dùng {{screenshot}}.
  - **Điều hướng trang**: Dùng {{navigate}}.
  - **Tạo browser context mới**: Dùng {{newContext}}.`
},
{
  id: 'qz-autotest-086',
  topic: 'autotest', level: 'senior',
  multi: true,
  q: 'Những lợi ích nào của Page Object Model (POM) trong automation? (Chọn 2)',
  options: [
    'Tập trung locator và hành động theo màn hình',
    'Giảm trùng lặp code',
    'Tự động chạy song song',
    'Tự sinh test case'
  ],
  answer: [0, 1],
  explain: `**Tóm tắt:** POM đóng gói locator/hành động, giảm trùng lặp và dễ bảo trì khi UI đổi.
  
### Vì sao các phương án còn lại sai
  - **Tự chạy song song**: Do runner/config.
  - **Tự sinh test**: Đó là codegen/recorder.`
},
{
  id: 'qz-autotest-087',
  topic: 'autotest', level: 'mid',
  q: 'Khi test cần upload file trong Playwright for Java, API nào dùng đúng?',
  options: [
    '{{page.locator("#file").setInputFiles(Paths.get("a.pdf"))}}',
    '{{page.locator("#file").fill("a.pdf")}}',
    '{{page.locator("#file").type("a.pdf")}}',
    '{{page.locator("#file").click()}} rồi gõ đường dẫn'
  ],
  answer: 0,
  explain: `**Tóm tắt:** {{setInputFiles}} gán file trực tiếp vào input file; {{fill/type}} không hoạt động với input file.
  
### Vì sao các phương án còn lại sai
  - **fill/type**: Dùng cho input text, không nạp được file.
  - **click rồi gõ**: Hộp thoại OS-native, Playwright không tự gõ.`
},
{
  id: 'qz-autotest-088',
  topic: 'autotest', level: 'mid',
  q: 'Trong Playwright, {{page.frameLocator("iframe").getByRole(...)}} dùng để làm gì?',
  options: [
    'Đi vào iframe và định vị phần tử bên trong an toàn hơn truy cập DOM chéo frame',
    'Chụp screenshot của nội dung bên trong iframe',
    'Chặn hoặc sửa request mạng phát sinh trong iframe',
    'Tạo browser context mới để cô lập iframe'
  ],
  answer: 0,
  explain: `**Tóm tắt:** {{frameLocator}} tạo locator phạm vi iframe, cho phép chain locator bên trong; an toàn hơn truy cập DOM chéo frame.

### Vì sao đáp án đúng
  - **Đi vào iframe và định vị phần tử bên trong**: {{frameLocator}} tạo locator phạm vi iframe, cho phép chain locator bên trong an toàn hơn truy cập DOM chéo frame.

### Vì sao các phương án còn lại sai
  - **Chụp screenshot của iframe**: Dùng {{screenshot}}.
  - **Chặn hoặc sửa request mạng**: Dùng {{route}}.
  - **Tạo browser context mới**: Dùng {{newContext}}.`
},
{
  id: 'qz-autotest-089',
  topic: 'autotest', level: 'mid',
  q: 'Để mock API trả dữ liệu cố định trong Playwright, API nào phù hợp?',
  options: [
    '{{page.route("**/api/users", route -> route.fulfill(...))}} để trả response giả lập',
    '{{page.waitForRequest("**/api/users")}} chỉ chờ request được gửi đi',
    '{{page.waitForResponse("**/api/users")}} chỉ chờ response về',
    '{{page.setExtraHTTPHeaders(...)}} chỉ thêm header vào request'
  ],
  answer: 0,
  explain: `**Tóm tắt:** {{route}} với {{fulfill}} trả response giả lập; {{waitForRequest/Response}} chỉ chờ, không mock.

### Vì sao đáp án đúng
  - **{{page.route}} với {{fulfill}}**: Chặn request matching pattern và trả response giả lập do bạn định nghĩa, phù hợp mock API.

### Vì sao các phương án còn lại sai
  - **{{waitForRequest}}**: Chỉ lắng nghe sự kiện request được gửi, không chặn/sửa.
  - **{{waitForResponse}}**: Chỉ lắng nghe sự kiện response về, không mock body.
  - **{{setExtraHTTPHeaders}}**: Chỉ thêm header vào request, không mock dữ liệu.`
},
{
  id: 'qz-autotest-090',
  topic: 'autotest', level: 'senior',
  multi: true,
  q: 'Những practice nào giúp test automation bền vững trong CI? (Chọn 2)',
  options: [
    'Test độc lập, không phụ thuộc thứ tự',
    'Dùng locator ổn định (role/test-id)',
    'Chia sẻ state giữa các test',
    'Bỏ assertion để tránh fail'
  ],
  answer: [0, 1],
  explain: `**Tóm tắt:** Test độc lập và locator ổn định giảm flaky và cho phép chạy song song/shard.
  
### Vì sao các phương án còn lại sai
  - **Chia sẻ state**: Gây coupling và flaky.
  - **Bỏ assertion**: Mất ý nghĩa test.`
},
{
  id: 'qz-autotest-091',
  topic: 'autotest', level: 'mid',
  q: 'Trang hiển thị bảng khách hàng; mỗi hàng có cùng nút "Sửa" (class btn-edit). Bạn cần click nút "Sửa" của hàng chứa mã "KH-1001". Cách định vị bền vững nhất trong Playwright for Java là gì?',
  options: [
    '{{page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Sửa")).click();}}',
    '{{page.locator("tr:has-text(\'KH-1001\')").getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Sửa")).click();}}',
    '{{page.locator("button.btn-edit").click();}}',
    '{{page.locator("//html/body/table/tbody/tr[3]/td[5]/button").click();}}'
  ],
  answer: 1,
  explain: `**Tóm tắt:** Dùng scoped locator (gom phạm vi): định vị hàng chứa mã rồi chọn nút "Sửa" trong chính hàng đó; tránh click nhầm nút của hàng khác và tránh locator dễ gãy (CSS class, XPath tuyệt đối).

**Giải thích từng bước:**
- **Scoped locator (lọc trong phạm vi) là gì:** Kết hai lần gọi locator(); lần đầu trả về nhóm phần tử (mỗi hàng trong bảng), lần tiếp theo tìm trong nhóm đó. Playwright tìm lazy (không query ngay) và tự chờ (auto-wait) tại mỗi bước.
- **Vì sao cần:** Trang có nhiều nút cùng tên "Sửa"; nếu không gom phạm vi, click sẽ lại nút đầu tiên tìm được -> sửa nhầm khách hàng.
- **Ví dụ (Java):**
~~~java
page.locator("tr:has-text('KH-1001')")
    .getByRole(AriaRole.BUTTON,
        new Page.GetByRoleOptions().setName("Sửa"))
    .click();
~~~
- **Lỗi hay gặp:** Dùng CSS class (.btn-edit) do framework UI sinh ra có thể đổi khi nâng cấp thư viện; copy XPath tuyệt đối từ DevTools gãy ngay khi thêm cột hay đổi thứ tự thành phần.

> Senior tip: Ưu tiên role + text trong phạm vi cụ thể (tr, card). Nếu bảng không có text ổn định, đề nghị team thêm data-testid trên nút và dùng getByTestId trong phạm vi hàng.

### Vì sao các phương án còn lại sai
- **getByRole("Sửa") toàn trang**: Click nút đầu tiên tìm được, không kiểm soát hàng KH-1001.
- **locator("button.btn-edit")**: Class CSS là chi tiết triển khai, dễ đổi; nữa chỉ khớp phần tử đầu nếu không lọc thêm.
- **XPath tuyệt đối từ /html/body**: Gắn chặt cấu trúc; thêm cột hay đổi thứ tự thành phần là test gãy.`
},
{
  id: 'qz-autotest-092',
  topic: 'autotest', level: 'senior',
  q: 'Sau bấm "Lưu", toast thông báo hiện rồi biến mất. Test cần chờ cho biến mất trước khi assert kết quả. Trong Selenium 4, điều chờ nào đúng?',
  options: [
    '{{implicitlyWait (chờ ngầm) - chỉ chờ phần tử xuất hiện}}',
    '{{presenceOfElementLocated(By.id("toast")) - chờ có trong DOM; phần tử ẩn vẫn trong DOM, test pass quá sớm, sai ý}}',
    '{{visibilityOfElementLocated(By.id("toast")) - chờ đến khi hiển thị, ngược ý muốn}}',
    '{{invisibilityOfElementLocated(By.id("toast")) - chờ đến khi không hiển thị hoặc đã tách khỏi DOM}}'
  ],
  answer: 3,
  explain: `**Tóm tắt:** Dùng invisibilityOfElementLocated: chờ đến khi toast không còn hiển thị hoặc đã tách khỏi DOM, sau đó mới assert kết quả.

**Giải thích từng bước:**
- **Implicit wait (chờ ngầm) là gì:** Khai báo một lần qua {{driver.manage().timeouts().implicitlyWait(...)}} và áp dụng cho mọi lệnh {{findElement}}; nó chỉ chờ phần tử xuất hiện trong DOM, không biết khái niệm "biến mất".
- **presenceOfElementLocated:** Chờ phần tử có trong DOM. Nếu toast được ẩn đi (display: none) nhưng vẫn ở trong DOM, điều kiện này đã thỏa ngay lập tức khi gọi -> test pass quá sớm, sai ý cần chờ.
- **visibilityOfElementLocated:** Dùng để chờ đến khi phần tử hiển thị, là hướng ngược với yêu cầu chờ biến mất.
- **invisibilityOfElementLocated (Java):**
~~~java
WebDriverWait wait = new WebDriverWait(driver, Duration.ofSeconds(10));
wait.until(ExpectedConditions.invisibilityOfElementLocated(By.id("toast")));
// sau đó assert kết quả
~~~
- **Lỗi hay gặp:** Dùng {{Thread.sleep(2000)}} (chờ cứng) hoặc chờ presence khi cần chờ biến mất; test oan bị fail khi máy CI chậm hơn mong đợi.

> Senior tip: Chọn điều chờ phù hợp với yêu cầu: clickable (nút), visible (đọc/điền), presence (cần ở trong DOM), invisibility (cần ẩn hoặc mất). Tránh trộn {{implicitlyWait}} với {{WebDriverWait}} vì thời gian chờ có thể cộng dồn và khó dự đoán.

### Vì sao các phương án còn lại sai
- **implicitlyWait:** Chỉ chờ xuất hiện, không thể phân biệt "đã ẩn khỏi màn hình".
- **presenceOfElementLocated:** Phần tử ẩn vẫn ở trong DOM => điều kiện đã thỏa, test không đúng được.
- **visibilityOfElementLocated:** Dùng cho đến khi hiển thị, ngược yêu cầu cần chờ biến mất.`
},
{
  id: 'qz-autotest-093',
  topic: 'autotest', level: 'senior',
  q: 'Thiết kế Page Object Model (POM), method login() của LoginPage sau khi đăng nhập thành công nên trả về gì?',
  options: [
    '{{DashboardPage - trang đích, đóng gói luồng "đăng nhập rồi ở trang chủ"}}',
    '{{void - test tự theo dõi trang hiện tại}}',
    '{{WebDriver - trả về driver không mang ý nghĩa nghiệp vụ}}',
    '{{boolean - chỉ biết thành công/thất bại, không biết đang ở trang nào}}'
  ],
  answer: 0,
  explain: `**Tóm tắt:** Trả về DashboardPage (trang đích) để đóng gói luồng "đăng nhập xong ở trang chủ"; test viết gọn như câu chuyện, giảm trùng lặp khởi tạo trang đích.

**Giải thích từng bước:**
- **Page Object Model (POM) là gì:** Mẫu thiết kế tách locator và thao tác trang vào class riêng; test dùng class này thay vì viết locator rải khắp.
- **Phương thức trả về trang đích:** Sau khi đăng nhập thành công, ứng dụng chuyển sang DashboardPage; method login() khởi tạo và trả về DashboardPage, test viết: {{new LoginPage(driver).login(u, p).taoDonHang(...)}}.
- **Ví dụ (Java):**
~~~java
public class LoginPage {
    private final WebDriver driver;
    public LoginPage(WebDriver driver) {
        this.driver = driver;
        PageFactory.initElements(driver, this);
    }
    public DashboardPage login(String u, String p) {
        username.sendKeys(u);
        password.sendKeys(p);
        loginBtn.click();
        return new DashboardPage(driver);
    }
}
~~~
- **Lỗi hay gặp:** Dùng {{void}} buộc test phải viết {{new DashboardPage(driver)}} thủ công sau mỗi lần đăng nhập, trùng lặp và dễ quên {{PageFactory.initElements}}.

> Senior tip: Chỉ trả về trang đích nếu luồng chắc chắn (đăng nhập thành công -> dashboard). Nếu có thể thất bại (sai mật khẩu ở lại trang login), hãy trả về {{LoginPage}} hoặc dùng kết quả kiểm tra rõ ràng.

### Vì sao các phương án còn lại sai
- **void:** Test phải quản lý trang đích tay, dễ bị sai sót và trùng lặp code.
- **WebDriver:** Trả về driver không mang thông tin nghiệp vụ, test vẫn phải khởi tạo trang đích tự thân.
- **boolean:** Chỉ biết có thành công hay không, không biết đang ở trang nào để thực hiện bước kế tiếp.`
},
{
  id: 'qz-autotest-094',
  topic: 'autotest', level: 'mid',
  q: 'Có 20 test gọi cùng API, đều cần baseURL, header Content-Type: application/json và auth token. Cách giảm trùng lặp nhất trong RestAssured là gì?',
  options: [
    '{{Viết lại toàn bộ given()... trong mỗi test}}',
    '{{Gán RestAssured.baseURI trong @BeforeEach (chỉ xử lý URL; header/token còn phải viết lại, biến static toàn cục không an toàn khi chạy song song)}}',
    '{{Xây dựng RequestSpecification một lần qua new RequestSpecBuilder().setBaseUri(...).addHeader(...).build(), rồi given().spec(spec) trong mỗi test}}',
    '{{Tạo một class RestAssured riêng chứa mọi thứ (không có class như vậy trong thư viện)}}'
  ],
  answer: 2,
  explain: `**Tóm tắt:** Xây dựng RequestSpecification một lần để gom cấu hình chuẩn (baseURL, header, auth), mỗi test chỉ dùng {{given().spec(spec)}} và phần riêng (endpoint, body, assert).

**Giải thích từng bước:**
- **RequestSpecification là gì:** Đối tượng chứa cấu hình yêu cầu HTTP được dùng lại (URL cơ sở, header mặc định, auth, query param).
- **RequestSpecBuilder:** Dùng để xây dựng RequestSpecification dễ đọc, sau đó {{build()}}.
- **Ví dụ (Java):**
~~~java
RequestSpecification spec = new RequestSpecBuilder()
    .setBaseUri("https://api.example.com")
    .addHeader("Content-Type", "application/json")
    .addHeader("Authorization", "Bearer " + token)
    .build();

given().spec(spec)
    .when().post("/orders")
    .then().statusCode(201);
~~~
- RestAssured cũng có {{ResponseSpecification}} để chuẩn hóa assert (statusCode, contentType).
- **Lỗi hay gặp:** Gán {{RestAssured.baseURI}} static trong {{@BeforeEach}} chỉ giải quyết URL, còn header/token lại phải viết lại; khi chạy song song, biến static toàn cục dễ bị ghi đè lẫn nhau.

> Senior tip: Gom spec theo môi trường (dev/staging/prod) và nạp từ biến môi trường; token lấy từ setup một lần, không hard-code.

### Vì sao các phương án còn lại sai
- **Viết lại mỗi test:** Trùng lặp code, đổi baseURL thì phải sửa nhiều chỗ.
- **@BeforeEach baseURI:** Không bao gồm header/token; static toàn cục không an toàn song song.
- **Class RestAssured riêng:** Không tồn tại trong thư viện.`
},
{
  id: 'qz-autotest-095',
  topic: 'autotest', level: 'senior',
  multi: true,
  q: 'Bật chạy test JUnit 5 song song trên nhiều luồng. Practice nào bắt buộc để tránh fail ngẫu nhiên? (Chọn 2)',
  options: [
    '{{Mỗi test tự sinh dữ liệu duy nhất (email có UUID/dấu thời gian) và dọn dẹp dữ liệu sau xong}}',
    '{{Lưu ID user vào biến static để mọi test dùng chung (nhanh hơn)}}',
    '{{Tránh trạng thái dùng chung (static field, DB/file cố định) hoặc khóa tài nguyên khi bắt buộc dùng chung}}',
    '{{Chạy tất cả test trên cùng một transaction DB}}'
  ],
  answer: [0, 2],
  explain: `**Tóm tắt:** Chạy song song an toàn yêu cầu mỗi test tự quản lý dữ liệu và không chạm đến trạng thái dùng chung; ngược lại là nguồn flaky.

**Giải thích từng bước:**
- **Chạy song song (parallel execution):** Nhiều test chạy cùng lúc trên các luồng khác (JUnit 5 cấu hình {{junit.jupiter.execution.parallel.enabled = true}}).
- **Vì sao cần dữ liệu duy nhất:** Hai test cùng tạo user email "a@example.com" => test sau bị lỗi khóa duy nhất/unique constraint.
- **Vì sao tránh trạng thái dùng chung:** Biến static, DB chung, file output cùng tên bị nhiều luồng ghi đè => kết quả phụ thuộc thứ tự chạy.
- **Ví dụ (Java):**
~~~java
String email = "user-" + UUID.randomUUID() + "@example.com";
// test tự xóa user sau khi xong (@AfterEach hoặc try-with-resources)
~~~
- **Lỗi hay gặp:** Ép thứ tự chạy (@Order) hoặc retry vô hạn chỉ che giấu lỗi; khi chạy song song lỗi bùng nổ khó chẩn đoán.

> Senior tip: Nếu bắt buộc dùng tài nguyên cố định (một port, một file), dùng {{ResourceLock}} hoặc {{Execution(SAME_THREAD)}} cho các test đó; phần còn lại chạy song song thoải mái.

### Vì sao các phương án còn lại sai
- **Biến static ID dùng chung:** Nhiều test ghi đè/lấy nhầm ID => assertion sai.
- **Cùng transaction DB:** Transaction thuộc một kết nối/một luồng, không chia sẻ được giữa các test chạy song song; nếu dùng chung kết nối sẽ xung đột.`
},
{
  id: 'qz-autotest-096',
  topic: 'autotest', level: 'mid',
  q: 'Test tạo user bằng email ngẫu nhiên đôi khi pass đôi khi fail do email đã tồn tại trong cơ sở dữ liệu. Cách khắc phục gốc là gì?',
  options: [
    '{{Chen Thread.sleep trước khi tạo user (không giải quyết được việc trùng dữ liệu)}}',
    '{{Sinh email cố định + duy nhất mỗi lần chạy (ví dụ user-20261223-abc123@example.com), không dùng random không kiểm soát; dọn dẹp sau test}}',
    '{{Chỉ chạy vào lúc đêm (không thực tế)}}',
    '{{Bỏ assertion kiểm tra email (che giấu lỗi)}}'
  ],
  answer: 1,
  explain: `**Tóm tắt:** Email ngẫu nhiên có thể trùng một email đã có trong DB => test đôi khi pass, đôi khi fail. Cách gốc là sinh dữ liệu cố định, duy nhất mỗi lần chạy và dọn dẹp sau test.

**Giải thích từng bước:**
- **Test flaky (bất ổn định) là gì:** Test cùng bộ code nhưng kết quả không xác định, do thời gian, dữ liệu hoặc trường hợp may ra.
- **Email ngẫu nhiên không kiểm soát:** Có thể trùng email của một user đã tạo trong lần chạy trước => request POST bị lỗi 409/400, test fail oan.
- **Cách dùng:** Sinh email gồm tiền tố + mã duy nhất (UUID hoặc dấu thời gian), ví dụ {{user-20261223-abc123@example.com}}; sau test xong xóa dữ liệu đã tạo.
- **Ví dụ (Java):**
~~~java
String email = "user-" + UUID.randomUUID() + "@example.com";
~~~
- **Lỗi hay gặp:** Chen {{Thread.sleep}} không giải quyết việc trùng dữ liệu; bỏ assertion thì test mất nghĩa.

> Senior tip: Dùng dữ liệu dự đoán được (deterministic) và duy nhất mỗi lần chạy; nếu cần dùng cùng một dữ liệu, khởi tạo trong test như hàm {{@BeforeEach}} và xóa trong {{@AfterEach}}.

### Vì sao các phương án còn lại sai
- **Thread.sleep:** Chờ cứng, không liên quan đến trùng email.
- **Chỉ chạy vào lúc đêm:** Không thực tế và không giải quyết gốc nguyên nhân.
- **Bỏ assertion:** Che giấu lỗi, phản tác dụng.`
},
{
  id: 'qz-autotest-097',
  topic: 'autotest', level: 'senior',
  multi: true,
  q: 'Báo cáo Allure có tính năng nào giúp phát hiện test "hay fail thỉnh thoảng" qua nhiều lần build và hiểu môi trường khi fail? (Chọn 2)',
  options: [
    '{{@Retry là annotation built-in của Allure để đánh dấu flaky}}',
    '{{environment.properties ghi lại trình duyệt, phiên bản, URL môi trường, JDK để so sánh khi fail}}',
    '{{Allure chỉ hiển thị build mới nhất và xóa lịch sử}}',
    '{{Biểu đồ lịch sử (history/trend) cho từng test qua nhiều lần build, thấy test nào hay fail thỉnh thoảng}}'
  ],
  answer: [1, 3],
  explain: `**Tóm tắt:** environment.properties ghi thông tin môi trường để so sánh; biểu đồ lịch sử thống kê kết quả qua các build để bắt test flaky.

**Giải thích từng bước:**
- **environment.properties là gì:** File cấu hình Allure (trình duyệt, phiên bản, môi trường, URL) hiển thị trên báo cáo, giúp biết fail do môi trường hay do code.
- **Ví dụ file:**
~~~text
browser=Chrome
browser.version=120
environment=staging
url=https://staging.example.com
~~~
- **Biểu đồ lịch sử (trend/history):** Allure lưu kết quả từng build; biểu đồ thống kê tỷ lệ pass/fail theo thời gian, từ đó phát hiện test hay fail thỉnh thoảng.
- **Lỗi hay gặp:** Chưa cấu hình thư mục {{allure.results}} / không lưu {{allure.results}} làm artifact CI => mất lịch sử. Hoặc đánh mọi test flaky là "vừa qua" không sửa.

> Senior tip: Lưu {{allure.results}} từ mọi job CI làm artifact, gộp rồi sinh báo cáo; theo dõi hàng tuần, test flaky trên 5% cần sửa ưu tiên cao.

### Vì sao các phương án còn lại sai
- **@Retry của Allure:** Không có annotation này; retry cấu hình ở JUnit 5 / surefire.
- **Chỉ hiển thị build mới nhất:** Allure giữ nhiều lần build nếu bạn không xóa thư mục kết quả cũ.`
},
{
  id: 'qz-autotest-098',
  topic: 'autotest', level: 'mid',
  q: 'Chạy test dùng Testcontainers (CSDL trong container) trên GitLab CI / GitHub Actions. Điều kiện bắt buộc là gì?',
  options: [
    '{{Chỉ thêm dependency Testcontainers vào pom.xml là đủ}}',
    '{{Testcontainers tự cài đặt Docker trên CI}}',
    '{{Chỉ chạy được khi có màn hình (headed)}}',
    '{{CI runner phải có Docker (gắn /var/run/docker.sock hoặc dùng Docker-in-Docker) để Testcontainers khởi động container CSDL}}'
  ],
  answer: 3,
  explain: `**Tóm tắt:** Testcontainers điều khiển Docker API để khởi động container, nên môi trường CI phải cung cấp Docker.

**Giải thích từng bước:**
- **Testcontainers là gì:** Thư viện Java khởi động container Docker (PostgreSQL, Kafka, Redis...) cho integration test, rồi dọn dẹp sau xong.
- **Docker-in-Docker / socket:** Container test gọi Docker API của máy chủ; runner CI cần Docker daemon (gắn socket hoặc chạy Docker-in-Docker).
- **Ví dụ (GitLab CI):**
~~~yaml
services:
  - docker:dind
variables:
  DOCKER_HOST: tcp://docker:2375
~~~
- **Lỗi hay gặp:** Quên biến {{DOCKER_HOST}} hoặc không gắn socket => Testcontainers lỗi kết nối Docker; chạy được local vì máy bạn có Docker Desktop.

> Senior tip: Trên GitHub Actions dùng action setup-buildx/docker-build-push hoặc container job có Docker; tránh chạy Testcontainers ở job không có Docker.

### Vì sao các phương án còn lại sai
- **Chỉ dependency pom.xml:** Thư viện chỉ là client Docker; không có Docker thì không khởi động được container.
- **Tự cài đặt Docker:** Testcontainers không cài đặt Docker cho bạn.
- **Màn hình:** Testcontainers không cần giao diện.`
},
{
  id: 'qz-autotest-099',
  topic: 'autotest', level: 'senior',
  q: 'Chia test thành nhiều shard chạy song song trên CI, mỗi shard sinh thư mục allure-results riêng. Trước khi sinh báo cáo Allure tổng hợp cần làm gì?',
  options: [
    '{{Chỉ mở thư mục allure-results của shard cuối (bỏ sót kết quả các shard khác)}}',
    '{{Gộp (merge) toàn bộ thư mục allure-results từ các shard vào một thư mục, rồi sinh báo cáo từ thư mục gộp}}',
    '{{Xóa toàn bộ, chỉ báo cáo shard đầu}}',
    '{{Chạy lại tất cả test trên một máy để có một thư mục}}'
  ],
  answer: 1,
  explain: `**Tóm tắt:** Mỗi shard ghi kết quả vào thư mục riêng; báo cáo Allure cần đọc toàn bộ kết quả từ mọi shard để phản ánh đúng suite.

**Giải thích từng bước:**
- **Shard (chia mảnh):** Chia suite thành mảnh không trùng nhau, mỗi máy CI chạy một mảnh để giảm thời gian.
- **allure-results:** Thư mục chứa file JSON kết quả từng test; Allure đọc thư mục này để sinh HTML.
- **Gộp:** Copy hoặc nối tất cả file JSON từ các shard vào một thư mục chung, rồi chạy {{allure serve}} / {{allure generate}} trên thư mục đó.
- **Lỗi hay gặp:** Chỉ gửi một shard => báo cáo thiếu phần lớn test, đội tưởng test pass thực ra chưa chạy.

> Senior tip: Lưu mọi {{allure.results}} làm artifact CI, job cuối gộp và publish báo cáo; kèm upload artifact riêng khi fail để debug.

### Vì sao các phương án còn lại sai
- **Chỉ shard cuối:** Báo cáo không đầy đủ.
- **Xóa/chỉ shard đầu:** Mất kết quả.
- **Chạy lại một máy:** Mất lợi ích song song, chậm.`
},
{
  id: 'qz-autotest-100',
  topic: 'autotest', level: 'senior',
  multi: true,
  q: 'Gọi API đặt hàng, phản hồi có header Set-Cookie chứa session id. Cách lấy và dùng lại cookie cho request kế tiếp trong RestAssured? (Chọn 2)',
  options: [
    '{{extract().cookie("SESSION") lấy giá trị cookie ra biến}}',
    '{{given().cookie("SESSION", giaTri) gửi cookie trong request sau}}',
    '{{Cookie chỉ có thể dùng bằng Apache HttpClient}}',
    '{{Phải sao chép tay header Set-Cookie vào header Cookie của request sau}}'
  ],
  answer: [0, 1],
  explain: `**Tóm tắt:** RestAssured trích xuất cookie bằng {{extract().cookie()}} và gửi cookie trong request kế tiếp bằng {{given().cookie()}}.

**Giải thích từng bước:**
- **Cookie (session) là gì:** Máy chủ gửi header Set-Cookie sau khi xác thực; client gửi lại header Cookie ở request sau để xác nhận người dùng.
- **extract().cookie("SESSION"):** Đọc giá trị cookie từ phản hồi trước.
- **given().cookie(...):** Đặt header Cookie cho request mới; RestAssured định dạng chuẩn.
- **Ví dụ (Java):**
~~~java
String sessionId = given()
    .when().post("/login")
    .then().extract().cookie("SESSION");

given().cookie("SESSION", sessionId)
    .when().get("/orders")
    .then().statusCode(200);
~~~
- **Lỗi hay gặp:** Lấy cookie nhưng quên gửi => nhận 401 Unauthorized; hoặc sao chép tay chuỗi Set-Cookie (chứa thuộc tính Path, Expires) vào header Cookie => định dạng sai.

> Senior tip: Nếu session hết hạn giữa chừng, cần cơ chế refresh token; không hard-code session id trong code.

### Vì sao các phương án còn lại sai
- **Chỉ Apache HttpClient:** RestAssured đã hỗ trợ cookie natively.
- **Sao chép tay Set-Cookie:** header Set-Cookie chứa metadata (path, expires) không phải toàn bộ hợp lệ để đưa vào header Cookie; dễ sai và khó bảo trì.`
}

,
{
  id: 'qz-autotest-101',
  topic: 'autotest', level: 'mid',
  q: 'Trong Playwright for Java, khi nào nên dùng {{page.waitForLoadState(...)}}?',
  options: [
    'Để chờ một phần tử cụ thể xuất hiện và click được',
    'Để chờ trạng thái tải của trang (load/domcontentloaded/networkidle) sau điều hướng',
    'Để chờ tất cả animation kết thúc trước khi click',
    'Để chờ một request API cụ thể hoàn thành'
  ],
  answer: 1,
  explain: `**Tóm tắt:** {{waitForLoadState}} chờ trạng thái tải tổng quát của trang, không chờ phần tử hay request cụ thể.
### Vì sao các phương án còn lại sai
- **Chờ phần tử cụ thể**: dùng {{assertThat(locator).isVisible()}} hoặc action.
- **Chờ animation**: không có API này; dùng locator stable/auto-wait.
- **Chờ request cụ thể**: dùng {{waitForResponse}}.`
},
{
  id: 'qz-autotest-102',
  topic: 'autotest', level: 'senior',
  multi: true,
  q: 'Những practice nào giúp test E2E Playwright ổn định hơn khi chạy trên CI? (Chọn 2)',
  options: [
    'Dùng locator theo role/label thay vì CSS giòn',
    'Sleep cố định 5 giây sau mỗi click để "chắc chắn"',
    'Chạy test độc lập, không phụ thuộc thứ tự',
    'Dùng chung một BrowserContext cho mọi test để nhanh hơn'
  ],
  answer: [0, 2],
  explain: `**Tóm tắt:** Locator ngữ nghĩa và test độc lập là hai trụ cột của E2E bền vững.
### Vì sao các phương án còn lại sai
- **Sleep cố định**: chậm và vẫn flaky.
- **Chung BrowserContext**: state rò rỉ giữa test.`
},
{
  id: 'qz-autotest-103',
  topic: 'autotest', level: 'mid',
  q: 'Trong JUnit 5, annotation nào đánh dấu method chạy một lần sau toàn bộ test trong class?',
  options: ['@AfterEach', '@AfterAll', '@BeforeEach', '@Test'],
  answer: 1,
  explain: `**Tóm tắt:** {{@AfterAll}} chạy một lần sau tất cả test; thường dùng dọn tài nguyên nặng. {{@AfterEach}} chạy sau mỗi test.
### Vì sao các phương án còn lại sai
- **@AfterEach**: sau mỗi test.
- **@BeforeEach**: trước mỗi test.
- **@Test**: đánh dấu test method.`
},
{
  id: 'qz-autotest-104',
  topic: 'autotest', level: 'mid',
  q: 'Trong Mockito, {{verify(mock, times(2)).save(any())}} kiểm tra điều gì?',
  options: [
    'Method save được gọi đúng 2 lần với bất kỳ tham số',
    'Method save trả về giá trị 2',
    'Method save chỉ được gọi tối đa 2 lần',
    'Method save không được gọi'
  ],
  answer: 0,
  explain: `**Tóm tắt:** {{verify}} kiểm tra tương tác; {{times(2)}} yêu cầu đúng 2 lần; {{any()}} khớp mọi tham số.
### Vì sao các phương án còn lại sai
- **Trả về 2**: đó là {{thenReturn}}.
- **Tối đa 2**: dùng {{atMost(2)}}.
- **Không được gọi**: dùng {{never()}}.`
},
{
  id: 'qz-autotest-105',
  topic: 'autotest', level: 'senior',
  q: 'Trong Selenium, {{ExpectedConditions.stalenessOf(element)}} hữu ích khi nào?',
  options: [
    'Khi cần chờ phần tử xuất hiện trong DOM',
    'Khi cần chờ phần tử cũ bị thay thế/remove khỏi DOM',
    'Khi cần chờ phần tử enable',
    'Khi cần chờ text cụ thể'
  ],
  answer: 1,
  explain: `**Tóm tắt:** {{stalenessOf}} chờ cho đến khi WebElement đã giữ không còn gắn vào DOM (bị render lại).
### Vì sao các phương án còn lại sai
- **Xuất hiện**: {{presenceOfElementLocated}}.
- **Enable**: {{elementToBeClickable}}.
- **Text cụ thể**: {{textToBe}}.`
},
{
  id: 'qz-autotest-106',
  topic: 'autotest', level: 'mid',
  q: 'RestAssured {{given().relaxedHTTPSValidation()}} dùng để làm gì?',
  options: [
    'Bỏ qua kiểm tra chứng chỉ HTTPS (chỉ dùng môi trường test)',
    'Tự động retry request khi fail',
    'Tăng timeout lên vô hạn',
    'Mã hóa body request'
  ],
  answer: 0,
  explain: `**Tóm tắt:** {{relaxedHTTPSValidation}} tắt kiểm tra SSL certificate, tiện cho môi trường test với cert tự ký.
### Vì sao các phương án còn lại sai
- **Retry**: không có.
- **Timeout vô hạn**: không có.
- **Mã hóa body**: không liên quan.`
},
{
  id: 'qz-autotest-107',
  topic: 'autotest', level: 'senior',
  multi: true,
  q: 'Những cách nào giúp giảm flaky test trong automation? (Chọn 2)',
  options: [
    'Dùng wait điều kiện thay vì sleep cố định',
    'Cô lập dữ liệu/state cho mỗi test',
    'Bỏ assertion để test luôn pass',
    'Chia sẻ DB giữa các test để nhanh hơn'
  ],
  answer: [0, 1],
  explain: `**Tóm tắt:** Chờ điều kiện + cô lập state là hai cách chính giảm flaky.
### Vì sao các phương án còn lại sai
- **Bỏ assertion**: mất ý nghĩa test.
- **Chia sẻ DB**: gây coupling/flaky.`
},
{
  id: 'qz-autotest-108',
  topic: 'autotest', level: 'mid',
  q: 'Trong Allure, {{@Attachment}} thường dùng để làm gì?',
  options: [
    'Đính kèm bằng chứng (screenshot, log, JSON) vào kết quả test',
    'Nhóm test theo module',
    'Đánh mức độ nghiêm trọng',
    'Tạo step mới trong báo cáo'
  ],
  answer: 0,
  explain: `**Tóm tắt:** {{@Attachment}} gắn file/bằng chứng vào test để debug.
### Vì sao các phương án còn lại sai
- **Nhóm module**: {{@Epic}}/{{@Feature}}.
- **Mức độ nghiêm trọng**: {{@Severity}}.
- **Tạo step**: {{@Step}}.`
},
{
  id: 'qz-autotest-109',
  topic: 'autotest', level: 'mid',
  q: 'Trong CI, "sharding" khác "parallel" ở điểm nào?',
  options: [
    'Sharding chia suite ra nhiều máy/tiến trình; parallel chạy nhiều thread trong cùng tiến trình',
    'Hai khái niệm hoàn toàn giống nhau',
    'Parallel chỉ dùng cho unit test, sharding chỉ cho E2E',
    'Sharding nhanh hơn vì không cần đồng bộ'
  ],
  answer: 0,
  explain: `**Tóm tắt:** Sharding phân mảnh across machines; parallel là threads trong cùng process.
### Vì sao các phương án còn lại sai
- **Giống nhau**: sai.
- **Chỉ dùng cho loại test cụ thể**: sai.
- **Không cần đồng bộ**: sai.`
},
{
  id: 'qz-autotest-110',
  topic: 'autotest', level: 'senior',
  q: 'Trong Playwright for Java, {{page.onConsoleMessage}} thường dùng để làm gì?',
  options: [
    'Thu thập log console (info/warn/error) của trang để debug hoặc assert',
    'Chặn request mạng',
    'Chờ phần tử xuất hiện',
    'Chụp screenshot tự động'
  ],
  answer: 0,
  explain: `**Tóm tắt:** {{onConsoleMessage}} lắng nghe console.log/warn/error của trang.
### Vì sao các phương án còn lại sai
- **Chặn request**: {{page.route}}.
- **Chờ phần tử**: locator/assertion.
- **Chụp screenshot**: {{page.screenshot}}.`
}

);
