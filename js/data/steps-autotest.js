/* Màn chơi thật track autotest. Format: AGENTS.md mục 19. */
(window.LESSON_STEPS = window.LESSON_STEPS || []).push(
{
  id: 'step-autotest-001',
  lesson: 'lesson-autotest-001',
  heading: 'Manual test và automation test là gì',
  type: 'predict',
  prompt: 'Một ca test mới được thêm vào suite, suite chạy xong trong 2 giây và báo PASS. Câu nào sau đây đúng nhất?',
  options: [
    'PASS chứng minh bug không tồn tại trong hệ thống, không cần ai kiểm tra lại',
    'PASS chỉ chứng minh đúng ca đó ra đúng mong đợi; bug ở ca khác, logic chưa được test hay vấn đề chỉ thấy khi người dùng dùng vẫn có thể còn',
    'Manual test không bao giờ PASS vì người test luôn mắc lỗi',
    'Automation tự tìm bug nên PASS là đủ, không cần thiết kế ca nào khác'
  ],
  answer: 1,
  explain: 'Đáp án 1 là đúng. PASS của automation chỉ có nghĩa là mọi assert trong ca đó khớp với kết quả mong đợi; nó không chứng minh ca chưa được viết không có bug, không chứng minh logic ở các nhánh khác đúng, và không thay thế exploratory/manual cho việc thấy trải nghiệm hoặc lỗi chỉ xuất hiện với người thật. Đáp án 0 sai vì PASS chỉ có phạm vi của ca, không phải toàn hệ thống. Đáp án 2 sai vì manual cũng có thể PASS khi đúng ca, và manual không phải lúc nào cũng tốt hơn. Đáp án 3 sai vì automation chỉ kiểm những gì được lập trình; thiếu ca thì bug vẫn nằm đó. Suite PASS là điểm khởi đầu, không phải bằng chứng hoàn tất.'
},
{
  id: 'step-autotest-002',
  lesson: 'lesson-autotest-001',
  heading: 'Kim tự tháp test: tự động hoá tầng nào',
  type: 'order',
  prompt: 'Sắp xếp các dòng sau thành thứ tự đúng của kim tự tháp test, từ đáy lên đỉnh.',
  lines: [
    'Unit test: một hàm hoặc lớp, không chạm DB hay mạng, chạy mỗi commit',
    'API/integration: gọi HTTP thật, kiểm status code và body, nằm giữa',
    'UI E2E: giả lập người dùng click xuyên màn hình, nằm trên đỉnh',
    'Unit test chạy rất nhanh nên chiếm phần lớn suite mỗi commit',
    'UI E2E chạy ít vì chậm, đắt bảo trì và vỡ nhanh khi UI đổi'
  ],
  explain: 'Thứ tự đúng là từ đáy lên đỉnh: unit test (nhanh, cô lập, chi phí thấp, chạy nhiều và mỗi commit), API/integration (gọi HTTP thật, kiểm status/body, phủ nghiệp vụ lõi, nhanh hơn UI), UI E2E (chậm, đắt bảo trì, vỡ khi UI đổi, nên chỉ vài luồng sống còn). Hai dòng sau giải thích vì sao unit chiếm phần lớn suite và UI chỉ chạy ít. Nếu đảo thứ tự (UI trước) thì suite sẽ chậm và vỡ nhiều mà không tăng khả năng phát hiện lỗi logic.'
},
{
  id: 'step-autotest-003',
  lesson: 'lesson-autotest-001',
  heading: 'Vai trò QA và SDET',
  type: 'blank',
  prompt: 'Điền cụm còn thiếu: SDET viết gì cho đội?',
  code: `QA (Quality Assurance) thiết kế ca kiểm thử và đứng phía chất lượng sản phẩm; SDET (Software Development Engineer in Test) là lập trình viên viết ___ cho đội: framework, page object, driver CI, công cụ dữ liệu test, báo cáo.

Hai vai trò có thể chồng nhau ở đội nhỏ, nhưng người sau đóng gói công cụ để nhiều ca chạy lại được.`,
  blanks: [
    ['hạ tầng test', 'test infrastructure', 'hệ thống test']
  ],
  explain: 'Đáp án: hạ tầng test (test infrastructure). SDET là Software Development Engineer in Test — lập trình viên viết công cụ và quy trình để test chạy được lặp lại: framework, page object, driver CI, dữ liệu test, báo cáo. QA thiết kế ca và test khám phá; hai vai trò chồng nhau ở đội nhỏ. Đáp án "test case" sai vì ca kiểm thử là sản phẩm thiết kế của QA, không phải thứ SDET viết cho đội theo cách này; "báo cáo" chỉ là một phần nhỏ.'
},
{
  id: 'step-autotest-004',
  lesson: 'lesson-autotest-002',
  heading: 'DOM: cái cây mà trình duyệt tìm phần tử trong đó',
  type: 'predict',
  prompt: 'Lập luận nào sau đây đúng về DOM và locator?',
  options: [
    'Mỗi thẻ là một node có nhãn và các attribute; locator mô tả node nào thì engine dùng node đó',
    'DOM là chuỗi HTML nguyên văn nên locator chỉ tìm được theo văn bản',
    'Một thẻ có thể xuất hiện nhiều lần trong DOM để lưu các attribute',
    'Locator chỉ khớp node leaf, không khớp thẻ cha'
  ],
  answer: 0,
  explain: 'Đáp án 0 đúng: trình duyệt parse HTML thành DOM là cây node; mỗi thẻ là một node có nhãn (tag) và các attribute (id, class, href...), và locator (selector) mô tả node nào thì engine khớp node đó (hoặc các node đó) rồi trả về. Đáp án 1 sai vì DOM đã là cây dữ liệu, không phải chuỗi HTML; locator không tìm bằng văn bản nguyên. Đáp án 2 sai vì một thẻ là một node; attribute là dữ liệu của node, không phải node phụ. Đáp án 3 sai vì selector khớp cả thẻ cha (ví dụ form) như thẻ con; không có khái niệm "leaf-only".'
},
{
  id: 'step-autotest-005',
  lesson: 'lesson-autotest-002',
  heading: 'Selenium: các loại By và độ bền',
  type: 'tapline',
  prompt: 'Test này bấm nút thêm vào giỏ rồi nhập số lượng. Chạm vào dòng dễ vỡ nhất (locator vỡ khi build hoặc UI đổi).',
  code: `WebElement addToCart = driver.findElement(By.cssSelector("button[aria-label=AddToCart]"));
addToCart.click();
WebElement qty = driver.findElement(By.cssSelector(".css-1x9k2b"));
qty.sendKeys("2");
driver.findElement(By.cssSelector("form button[type=submit]")).click();`,
  bad: [3],
  explain: 'Dòng 3 dùng class .css-1x9k2b do build/framework sinh ra (styled-components, CSS modules...); mỗi lần build hoặc refactor CSS tên class có thể đổi, nên locator vỡ âm thầm. Cách sửa: gắn data-testid cho ô số lượng (ví dụ data-testid=qty) rồi locator [data-testid=qty], hoặc dùng thuộc tính ngữ nghĩa. Dòng 1 dùng aria-label (ngữ nghĩa, ổn hơn text) và dòng 5 dùng button[type=submit] (thuộc tính semantic); cả hai vẫn phụ thuộc markup nhưng ít bị build đổi tên. Lỗi hay gặp khi viết locator là chọn class do công cụ sinh ra vì nó chạy được hôm nay.'
},
{
  id: 'step-autotest-006',
  lesson: 'lesson-autotest-002',
  heading: 'Vì sao locator vỡ: 4 thủ phạm',
  type: 'order',
  prompt: 'Sắp xếp các lựa chọn theo thứ tự ưu tiên locator thực dụng, từ ổn định nhất đến lựa cuối.',
  lines: [
    'Ưu tiên data-testid gắn chủ động cho test',
    'Dùng id ngữ nghĩa hoặc CSS thuộc tính như button[type=submit]',
    'Dùng XPath ngắn có predicate khi không có testid',
    'Text là lựa cuối, phải đồng bộ wording với frontend'
  ],
  explain: 'Thứ tự đúng là từ locator ổn định nhất sang lựa cuối: data-testid do team chủ động gắn cho test, không bị style/refactor làm đổi; id ngữ nghĩa hoặc CSS thuộc tính (button[type=submit]) mô tả hành động/attribute có ý nghĩa; XPath ngắn có predicate khi không có testid và cần đi lên/đi theo cấu trúc; text là lựa cuối vì wording, ngôn ngữ, khoảng trắng đều làm vỡ. Đây là chiến lược thực dụng, không phải quy luật tuyệt đối; đường dẫn tuyệt đối và class build sinh nên bị loại khỏi đầu danh sách.'
},
{
  id: 'step-autotest-007',
  lesson: 'lesson-autotest-003',
  heading: 'Implicit wait: "mỗi lần tìm phần tử được phép nài tới X giây"',
  type: 'predict',
  prompt: 'Đặt implicit wait 5 giây rồi gọi findElements(By.className("row")). Nếu không có row nào trong DOM, điều gì xảy ra?',
  options: [
    'Trả về danh sách rỗng ngay, không chờ',
    'Polling tới hết 5 giây rồi trả về danh sách rỗng, tốn thời gian dù đáp án là "không có"',
    'Ném NoSuchElementException ngay lập tức',
    'Implicit wait chỉ áp cho findElement nên findElements không bị ảnh hưởng'
  ],
  answer: 1,
  explain: 'Đáp án 1 đúng. Implicit wait áp cho mọi lệnh tìm phần tử, kể cả findElements; engine polling tới implicit timeout (5 giây) và nếu không có element nào thì trả về danh sách rỗng sau 5 giây, không ném lỗi. Đáp án 0 sai vì bỏ qua việc polling; đáp án 2 sai vì findElements không ném NoSuchElementException (đó là findElement); đáp án 3 sai vì implicit không chỉ cho findElement. Hệ quả thực tế: một ca tìm "không có gì" có thể chờ trọn 5 giây; vì vậy chờ điều kiện cụ thể bằng explicit/assertion thường rẻ hơn, và implicit = 0 khi đã dùng explicit.'
},
{
  id: 'step-autotest-008',
  lesson: 'lesson-autotest-003',
  heading: 'Explicit wait: chờ đúng điều kiện, ở đúng chỗ',
  type: 'predict',
  prompt: 'WebDriverWait(driver, Duration.ofSeconds(10), Duration.ofMillis(200)) với điều kiện elementToBeClickable. Điều gì xảy ra nếu điều kiện chưa đạt sau 10 giây?',
  options: [
    'Trả về null và test tiếp tục',
    'Ném StaleElementReferenceException',
    'Thử lại vô hạn với khoảng nghỉ 200ms',
    'Ném TimeoutException sau hết trần; các lần polling trước đó nuốt NoSuchElementException vì đó là điều kiện chưa đạt'
  ],
  answer: 3,
  explain: 'Đáp án 3 đúng. WebDriverWait lặp: thử điều kiện, chưa đạt thì sleep pollingEvery (200ms) rồi thử lại, đến hết timeout (10 giây) thì ném TimeoutException. Trong lúc polling, lỗi NoSuchElementException được bỏ qua mặc định vì đó là "chưa đạt điều kiện", không phải lỗi test; vì vậy ca không fail ngay khi node chưa có. Đáp án 0 sai vì wait trả về kết quả điều kiện (WebElement/boolean), không null. Đáp án 1 sai vì stale là lỗi khác, thường phải ignore/retry tường minh. Đáp án 2 sai vì polling có hạn, không vô hạn.'
},
{
  id: 'step-autotest-009',
  lesson: 'lesson-autotest-003',
  heading: 'Playwright: auto-wait mặc định',
  type: 'blank',
  prompt: 'Điền method để chủ động chờ toast xuất hiện, thay vì dùng sleep.',
  code: `page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Them gio hang")).click();
page.locator(".toast-success").___;
expect(page.getByTestId("cart-count")).toHaveText("3");`,
  blanks: [
    ['waitFor()', 'waitFor']
  ],
  explain: 'Đáp án: waitFor (hoặc waitFor()). page.locator(...).waitFor() chủ động chờ locator đạt trạng thái mặc định (visible) thay vì sleep; expect(page.getByTestId(...)).toHaveText("3") là web-first assertion tự retry tới timeout. Đáp án sleep(2000) sai vì là đoán, chậm thừa trên máy nhanh và vẫn flaky trên máy chậm; đáp án click() sai vì click không chờ nội dung/text. Lưu ý: auto-wait của click xử lý actionability của element, nhưng không xử lý race nghiệp vụ (hai request cùng về) nên assertion/retry vẫn cần.'
},
{
  id: 'step-autotest-010',
  lesson: 'lesson-autotest-004',
  heading: 'Page Object Model: một trang một class',
  type: 'predict',
  prompt: 'Mẫu POM fluent dưới đây dùng .typeUser(...).typePassword(...).clickLogin() và clickLogin trả về DashboardPage. Kết quả in ra là gì?',
  code: `class LoginPage {
    private int actions;
    LoginPage typeUser(String u) { actions++; return this; }
    LoginPage typePassword(String p) { actions++; return this; }
    DashboardPage clickLogin() { actions++; return new DashboardPage(); }
}
class DashboardPage { }
public class Main {
    public static void main(String[] args) {
        DashboardPage d = new LoginPage().typeUser("bean").typePassword("secret123").clickLogin();
        System.out.println(d.getClass().getSimpleName());
    }
}`,
  options: [
    'DashboardPage',
    'LoginPage',
    '2',
    'lỗi biên dịch'
  ],
  answer: 0,
  explain: 'Đáp án 0 đúng. typeUser và typePassword trả this (cùng LoginPage) nên chain chạy liền; clickLogin trả DashboardPage mới, nên biến d là DashboardPage và getSimpleName in ra DashboardPage. Đáp án 1 sai vì sau clickLogin không còn là LoginPage; đáp án 2 sai vì không in counters; đáp án 3 sai vì code biên dịch được (đã chạy). Ý nghĩa POM: hàm hành động trả về trang tiếp theo giúp test đọc thành chuỗi nghiệp vụ và kiểm đúng trạng thái; assertion vẫn ở test, không trong page object.'
},
{
  id: 'step-autotest-011',
  lesson: 'lesson-autotest-004',
  heading: 'Bốn quy tắc làm nên POM tốt',
  type: 'tapline',
  prompt: 'Test login thành công và test login sai dùng chung clickLogin(). Chạm vào dòng vi phạm quy tắc POM.',
  code: `public DashboardPage clickLogin() {
    driver.findElement(By.id("login")).click();
    WebDriverWait wait = new WebDriverWait(driver, Duration.ofSeconds(10));
    wait.until(ExpectedConditions.urlContains("/dashboard"));
    assertTrue(driver.findElement(By.id("welcome-user")).isDisplayed());
    return new DashboardPage(driver);
}`,
  bad: [5],
  explain: 'Dòng 5 gọi assertTrue ngay trong clickLogin(). Đó là vi phạm "không assert trong page object": clickLogin cũng dùng cho case login sai, mà ở đó không có welcome-user, nên ca tiêu cực fail ở assertion trong page object với message không nói ý định nghiệp vụ; khi page thay đổi, phải sửa page cho cả hai nhánh. Cách sửa: bỏ assertion, trả DashboardPage (hoặc type cha Page) và để test assert trạng thái mong đợi; wait urlContains vẫn giữ trong page vì đó là điều kiện chuyển trang, không phải kết luận.'
},
{
  id: 'step-autotest-012',
  lesson: 'lesson-autotest-004',
  heading: 'Screenplay: tổ chức theo hành động, không theo trang',
  type: 'order',
  prompt: 'Sắp xếp thành phần pattern Screenplay theo luồng: ai làm gì bằng gì và kết quả được đọc ra sao.',
  lines: [
    'Actor: người dùng/role thực hiện hành động',
    'Ability: quyền và kỹ năng, ví dụ BrowseTheWeb với Page',
    'Task: hành động nghiệp vụ ghép từ nhiều bước, ví dụ LogInAs, AddToCart',
    'Question: đọc kết quả, ví dụ CartTotal'
  ],
  explain: 'Thứ tự đúng là Actor → Ability → Task → Question. Actor là người/role thực hiện; Ability là quyền/kỹ năng cần để thực hiện (ví dụ BrowseTheWeb với Page); Task là hành động nghiệp vụ ghép từ nhiều bước/thao tác trên nhiều trang (LogInAs, AddToCart); Question là cách đọc kết quả (CartTotal) để assertion. Đảo thứ tự (Question trước Actor) không có nghĩa; điểm cốt lõi là tổ chức theo hành động người dùng thay vì theo trang, nên Task nhỏ tái tổ hợp tốt cho luồng dài.'
},
{
  id: 'step-autotest-013',
  lesson: 'lesson-autotest-005',
  heading: 'Vòng đời một class test trong JUnit 5',
  type: 'order',
  prompt: 'Sắp xếp các bước vòng đời một class test theo đúng thứ tự.',
  lines: [
    '@BeforeAll: một lần cho class, chạy trước mọi test',
    '@BeforeEach: chạy trước MỖI test',
    '@Test: thân test',
    '@AfterEach: chạy sau MỖI test, kể cả khi test fail',
    '@AfterAll: một lần cho class, chạy sau mọi test'
  ],
  explain: 'Thứ tự đúng là @BeforeAll → @BeforeEach → @Test → @AfterEach → @AfterAll. @BeforeAll một lần cho class (static mặc định trong PER_METHOD), @BeforeEach trước mỗi test, @Test thân test, @AfterEach sau mỗi test kể cả khi fail (để đóng context/ghi screenshot), @AfterAll một lần sau mọi test. Nếu đảo @AfterEach/@Test thì teardown chạy trước thân test; nếu đặt @BeforeAll sau @BeforeEach thì state chưa sẵn sàng. JUnit 5 mặc định tạo object test mới cho mỗi @Test (PER_METHOD), nên @BeforeAll phải static trừ khi bật @TestInstance(PER_CLASS).'
},
{
  id: 'step-autotest-014',
  lesson: 'lesson-autotest-005',
  heading: 'Test runner làm gì hộ bạn',
  type: 'predict',
  prompt: 'Một test pass khi chạy riêng nhưng fail khi chạy cả suite. Lập luận nào sau đây đúng nhất?',
  options: [
    'Runner chạy test theo thứ tự ngẫu nhiên nên kết quả không bao giờ ổn định',
    'JUnit 5 không cho chạy nhiều test trong cùng một class',
    'State dùng chung (driver tĩnh, field ở class, file dữ liệu) bị test trước đụng vào; test sau nhận trạng thái khác',
    '@AfterAll chạy trước @Test nên teardown làm hỏng test'
  ],
  answer: 2,
  explain: 'Đáp án 2 đúng. Runner tìm test theo annotation, tạo object, chạy vòng đời, bắt exception và in báo cáo; nhưng state dùng chung (static driver/field, database, file, browser context) vẫn có thể bị test trước đụng vào, và thứ tự test không được đảm bảo theo ý muốn, nên test chạy riêng pass nhưng chạy suite fail. Đáp án 0 sai vì runner không chạy ngẫu nhiên để "không bao giờ ổn định". Đáp án 1 sai vì JUnit 5 cho nhiều test trong class. Đáp án 3 sai vì @AfterAll chạy sau mọi test, không phải trước.'
},
{
  id: 'step-autotest-015',
  lesson: 'lesson-autotest-005',
  heading: 'Tag/group: bổ suite từ dòng lệnh',
  type: 'blank',
  prompt: 'Điền lệnh Maven/Surefire để chỉ chạy ca có tag smoke.',
  code: `@Test @Tag("smoke") void loginWorks() { ... }

Chạy smoke trong CI: ___; bỏ ca slow: -DexcludedGroups=slow (Surefire).`,
  blanks: [
    ['mvn -Dgroups=smoke test', 'mvn test -Dgroups=smoke', 'mvn -Dgroups=smoke']
  ],
  explain: 'Đáp án: mvn -Dgroups=smoke test (các biến thể tương đương). Surefire nhận -Dgroups để chọn ca theo tag (JUnit 5 @Tag); -DexcludedGroups=slow để loại ca slow. Một ca có thể mang nhiều tag. TestNG dùng groups/excludedGroups trong testng.xml hoặc -Dgroups. Lỗi hay gặp: chỉ in log ở @BeforeEach mà không assert thì ca vẫn xanh rỗng; và đặt driver/context static khi bật parallel khiến thread dẫm nhau.'
},
{
  id: 'step-autotest-016',
  lesson: 'lesson-autotest-005',
  heading: 'Ba lỗi hay gặp',
  type: 'tapline',
  prompt: 'Suite bật parallel và hai test cùng dùng driver. Chạm vào dòng gây lỗi khi chạy song song.',
  code: `static WebDriver driver;

@BeforeAll
static void open() { driver = new ChromeDriver(); }

@Test
void a() { driver.get("https://shop.example"); }

@Test
void b() { driver.get("https://shop.example"); }`,
  bad: [1],
  explain: 'Dòng 1 khai báo driver static, dùng chung cho mọi test. Khi bật parallel, hai thread cùng gọi driver.get/... trên một driver → lỗi race, timeout, "session not available" hoặc test dẫm dữ liệu. Cách sửa: truyền driver/context qua constructor hoặc dùng field instance (JUnit 5 PER_METHOD tạo object mới), chỉ giữ driver/creation ở @BeforeAll static nếu thật sự cần cấp phát cấp suite; context/page vẫn nên per test. Dòng 3-4 @BeforeAll static cho browser là chấp nhận được cho lifecycle, nhưng không biến driver thành dùng chung an toàn.'
},
{
  id: 'step-autotest-017',
  lesson: 'lesson-autotest-006',
  heading: 'given / when / then: đọc như một câu tiếng Anh',
  type: 'predict',
  prompt: 'Trong chain given().when().post("/books").then().statusCode(201).body("title", equalTo("Effective Java")), nếu assert body fail thì điều gì xảy ra?',
  options: [
    'Các assert sau vẫn chạy và ca tổng hợp tất cả lỗi',
    'REST Assured ném CompileError vì chuỗi JSON sai',
    'AssertionError ném ngay tại assert đó và ca kết thúc fail; các assert sau không chạy',
    'Ca vẫn PASS vì statusCode(201) đúng'
  ],
  answer: 2,
  explain: 'Đáp án 2 đúng. then() là chuỗi assert; khi body("title", equalTo(...)) fail, REST Assured ném AssertionError ngay tại assert đó và ca kết thúc fail; các assert sau (nếu có) không chạy. Đáp án 0 sai vì không tổng hợp lỗi theo mặc định. Đáp án 1 sai vì đây là runtime AssertionError, không phải CompileError (compile là lỗi biên dịch). Đáp án 3 sai vì statusCode(201) đúng không bù cho body sai. Đây là lý do nên assert ít và có chủ đích, kèm schema validation thay vì so nguyên văn body.'
},
{
  id: 'step-autotest-018',
  lesson: 'lesson-autotest-006',
  heading: 'Chain request và dọn dữ liệu test',
  type: 'tapline',
  prompt: 'Test tạo đơn ở ca trước rồi xoá. Chạm vào dòng sai vì id lấy không hợp lệ.',
  code: `String id = "4217";
given().when().delete("/orders/" + id).then().statusCode(204);`,
  bad: [1],
  explain: 'Dòng 1 hard-code id = 4217. Id phải đến từ response của POST (extract().path("id")) vì mỗi môi trường/each run có id khác; hard-code sẽ 404 hoặc xoá nhầm đơn của người khác, và fail khi chạy lại/parallel. Cách sửa: tạo đơn ở đầu ca, extract id, dùng cho DELETE, rồi dọn trong @AfterEach; mỗi ca một resource để không chia sẻ state. Dòng 2 chỉ là request xoá với id biến, đúng nghĩa.'
},
{
  id: 'step-autotest-019',
  lesson: 'lesson-autotest-006',
  heading: 'Chain request và dọn dữ liệu test',
  type: 'order',
  prompt: 'Sắp xếp các bước của một ca test API theo đúng thứ tự.',
  lines: [
    'Tạo dữ liệu riêng cho ca qua API (ví dụ POST /orders)',
    'Extract id từ response của POST để dùng cho các request sau',
    'Chạy hành động test (đọc/sửa/xoá) với dữ liệu vừa tạo',
    'Dọn dữ liệu trong @AfterEach bằng API/SQL, mỗi ca một resource'
  ],
  explain: 'Thứ tự đúng: tạo dữ liệu riêng qua API → extract id từ response → chạy hành động test → dọn trong @AfterEach. Lý do: bước sau phụ thuộc giá trị bước trước, nên phải extract chứ không hard-code; dọn ở @AfterEach để không rác tích âm thầm và không để dữ liệu test lẫn sang ca khác; mỗi ca một resource để chạy song song an toàn. Nếu dọn trước khi test xong hoặc chia sẻ resource, ca có thể pass local mà fail khi parallel.'
},
{
  id: 'step-autotest-020',
  lesson: 'lesson-autotest-006',
  heading: 'Vì sao status 200 là chưa đủ: schema validation',
  type: 'blank',
  prompt: 'Điền schema JSON kiểm tra gì.',
  code: `Schema JSON khai báo ___

Ví dụ: "required": ["id", "title"], "properties": { "id": {"type": "integer"}, "title": {"type": "string"} }

Nếu dev đổi title thành name mà không sửa schema, ca schema fail dù các JsonPath khác vẫn xanh.`,
  blanks: [
    ['các trường bắt buộc và kiểu dữ liệu của chúng', 'các field bắt buộc và kiểu', 'khoá required và type']
  ],
  explain: 'Đáp án: các trường bắt buộc và kiểu dữ liệu của chúng (các biến thể: field bắt buộc và kiểu, required và type). Schema JSON khai báo required và properties/type; matchesJsonSchemaInClasspath kiểm hình dạng đáp án, không so toàn văn. Nếu dev đổi title thành name mà không sửa schema, field bắt buộc mất → ca schema fail, trong khi các JsonPath khác (và cả statusCode 200) có thể vẫn xanh nếu không assert field đó. Đáp án "số lượng field" sai vì schema không chỉ đếm; "màu" không liên quan.'
}
);