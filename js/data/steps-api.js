// Màn chơi thật (AGENTS.md mục 19): steps cho track api. Chỉ THÊM object vào push(...); id step-api-NNN tăng dần.
(window.LESSON_STEPS = window.LESSON_STEPS || []).push(
{
  id: 'step-api-001',
  lesson: 'lesson-api-001',
  heading: 'Một HTTP message gồm hai phần',
  type: 'order',
  prompt: 'Sắp xếp các phần của một HTTP/1.1 request theo đúng thứ tự xuất hiện trên dây.',
  lines: [
    'Dòng đầu (request line): POST /payments HTTP/1.1',
    'Các header: Host, Content-Type, Content-Length (mỗi header một dòng)',
    'Một dòng trống CRLF CRLF đánh dấu hết phần đầu',
    'Body JSON nằm sau dòng trống',
    'Đọc đủ đúng Content-Length byte của body'
  ],
  explain: '**Thứ tự đúng:** request line mở đầu để biết method, path và phiên bản HTTP; tiếp đến là các header mỗi header một dòng; một dòng trống CRLF CRLF là ranh giới duy nhất giữa phần đầu và body; mọi byte sau dòng trống thuộc body; header Content-Length cho biết body dài đúng bao nhiêu byte để server biết khi nào request kết thúc.\n\nVì sao thứ tự khác sai:\n- Đặt **body trước header** sai vì parser đọc phần đầu theo từng dòng tới khi gặp dòng trống mới chuyển sang body.\n- Đặt **dòng trống trước header** sẽ khiến parser tưởng phần đầu kết thúc ngay và coi các header còn lại là body.\n- Đặt **đọc Content-Length** trước khi tới dòng trống/body là vô nghĩa: phải biết ranh giới và header trước thì mới biết cần đọc bao nhiêu byte body.'
},
{
  id: 'step-api-002',
  lesson: 'lesson-api-001',
  heading: 'Header định hình cách dữ liệu được hiểu',
  type: 'predict',
  prompt: 'Một request đến server có đồng thời cả hai header Content-Length: 10 và Transfer-Encoding: chunked. Theo RFC 9112 và khuyến nghị an toàn trên production, server nên làm gì?',
  options: [
    'Từ chối bằng 400 vì dấu hiệu request smuggling; nếu vẫn xử lý thì Transfer-Encoding được ưu tiên, Content-Length bị bỏ qua và phải đóng kết nối sau response',
    'Tin Content-Length, bỏ qua Transfer-Encoding rồi đọc bình thường',
    'Gộp hai giá trị lại thành độ dài body bằng tổng của chúng',
    'Chuyển request sang HTTP/2 rồi xử lý tiếp'
  ],
  answer: 0,
  explain: '**Đáp án đúng: từ chối bằng 400.** RFC 9112 quy định khi có cả hai header thì Transfer-Encoding được ưu tiên và Content-Length bị bỏ qua, nhưng đồng thời cảnh báo đây là dấu hiệu **request smuggling**: proxy phía trước có thể hiểu độ dài theo Content-Length còn backend hiểu theo chunked, khiến phần dư trở thành request thứ hai do kẻ tấn công cài vào. Vì vậy cách an toàn nhất trên production là trả 400 ngay; nếu vẫn xử lý thì phải đóng kết nối sau response.\n\nVì sao phương án khác sai:\n- **Tin Content-Length** ngược với thứ tự ưu tiên của RFC 9112 và mở đúng cửa cho smuggling.\n- **Cộng hai giá trị** không có cơ sở nào trong chuẩn; độ dài body không phải tổng của hai con số khác đơn vị (một là byte, một là cơ chế chunked).\n- **Chuyển sang HTTP/2** không sửa được việc parser phía sau đã nhận một message HTTP/1.1 mơ hồ; HTTP/2 cũng cấm gửi cả Content-Length và Transfer-Encoding.'
},
{
  id: 'step-api-003',
  lesson: 'lesson-api-001',
  heading: 'Một HTTP message gồm hai phần',
  type: 'blank',
  prompt: 'Điền tên header còn thiếu để server đọc body JSON đúng độ dài.',
  code: 'POST /payments HTTP/1.1\nHost: api.bank.vn\nContent-Type: application/json\n___: 29\n\n{"amount":100000,"ccy":"VND"}',
  blanks: [['Content-Length', 'content-length']],
  explain: '**Đáp án: Content-Length.** Body nằm sau **dòng trống** (CRLF CRLF) và dài đúng 29 byte; header {{Content-Length}} cho server biết cần đọc bao nhiêu byte để lấy trọn body. Tên header không phân biệt hoa thường nên {{content-length}} cũng hợp lệ.\n\nLưu ý: không trim body và không đếm ký tự thay vì byte, vì body là dữ liệu nhị phân với HTTP; nếu không biết trước độ dài thì dùng {{Transfer-Encoding: chunked}} chứ đừng gửi cả hai header.'
},
{
  id: 'step-api-004',
  lesson: 'lesson-api-002',
  heading: 'Resource là danh từ, hành động là method',
  type: 'predict',
  prompt: 'API ngân hàng cần thêm một giao dịch cho tài khoản 42. Thiết kế URL nào đúng tinh thần REST nhất?',
  options: [
    'POST /createTransaction?accountId=42',
    'GET /deleteTransaction?id=42',
    'POST /transactions/create/account/42',
    'POST /accounts/42/transactions'
  ],
  answer: 3,
  explain: '**Đáp án đúng: POST /accounts/42/transactions.** Tài nguyên là danh từ số nhiều ({{transactions}}), hành động là method HTTP ({{POST}} để tạo mới), và quan hệ sở hữu tài khoản → giao dịch được thể hiện bằng đường dẫn lồng một cấp {{/accounts/42/transactions}}.\n\nVì sao phương án khác sai:\n- **POST /createTransaction?accountId=42** nhét động từ {{createTransaction}} vào URL và đẩy quan hệ sang query string.\n- **GET /deleteTransaction?id=42** dùng GET cho thao tác xoá có side effect; proxy và crawler được phép gọi lại GET, hậu quả rất đắt.\n- **POST /transactions/create/account/42** biến động từ thành segment và đảo ngược quan hệ, khó đoán và khó cache.'
},
{
  id: 'step-api-005',
  lesson: 'lesson-api-002',
  heading: 'Validation: báo đủ, báo đúng chỗ',
  type: 'order',
  prompt: 'Sắp xếp luồng một request sai dữ liệu đi qua validate tới khi client nhận lỗi.',
  lines: [
    'Request JSON body tới controller method có @Valid',
    'Bean Validation kiểm tra mọi field và gom tất cả lỗi vào BindingResult',
    'Spring ném MethodArgumentNotValidException chứa danh sách field lỗi',
    '@RestControllerAdvice bắt exception và map sang 400 hoặc 422 kèm mảng errors',
    'Client đọc code và pointer của từng lỗi để sửa form một lần'
  ],
  explain: '**Thứ tự đúng:** @Valid kích hoạt Bean Validation trên @RequestBody; validator gom toàn bộ lỗi field (không dừng ở lỗi đầu tiên); Spring ném {{MethodArgumentNotValidException}} chứa {{BindingResult}}; bộ xử lý lỗi tập trung map sang response Problem Details; client dùng {{code}} và {{pointer}} để chỉ đúng chỗ cần sửa.\n\nVì sao thứ tự khác sai:\n- Đặt **client sửa form** trước khi server trả lỗi là không thể vì client chưa có thông tin.\n- Đặt **advice bắt exception** trước khi exception được ném là sai thứ tự xử lý.\n- Đặt **Bean Validation** sau khi đã ném exception là vô lý: exception chính là kết quả của bước validate.'
},
{
  id: 'step-api-006',
  lesson: 'lesson-api-002',
  heading: 'Validation: báo đủ, báo đúng chỗ',
  type: 'tapline',
  prompt: 'Controller dưới đây nhận request nhưng Bean Validation không chạy. Chạm dòng gốc rễ (thiếu gì ở dòng đó).',
  code: '@RestController\nclass TransferController {\n    @PostMapping("/transfers")\n    TransferResponse transfer(@RequestBody TransferRequest req) {\n        return service.execute(req);\n    }\n}',
  bad: [4],
  explain: '**Dòng 4 là gốc rễ.** Thiếu {{@Valid}} trước {{@RequestBody}} nên Spring chỉ deserialize JSON rồi giao thẳng object cho method; các ràng buộc như {{@NotNull}}, {{@Positive}} trên {{TransferRequest}} không hề được kiểm tra. Sửa thành {{@Valid @RequestBody TransferRequest req}} để Bean Validation chạy và ném {{MethodArgumentNotValidException}} khi dữ liệu sai.\n\nCác dòng khác không phải nguyên nhân: {{@RestController}}, {{@PostMapping}} và lời gọi service đều đúng. Với Spring Framework 6.1+, ràng buộc trên {{@PathVariable}}/{{@RequestParam}} còn có thể ném {{HandlerMethodValidationException}} nên cần xử lý thêm trong advice.'
},
{
  id: 'step-api-007',
  lesson: 'lesson-api-003',
  heading: 'Xử lý request song song',
  type: 'predict',
  prompt: 'Hai request cùng Idempotency-Key đến hai instance khác nhau trong cùng vài ms. Mỗi instance dùng ConcurrentHashMap riêng với code kiểm tra containsKey rồi mới chạy nghiệp vụ và put key. Hậu quả đúng nhất là gì?',
  options: [
    'ConcurrentHashMap thread-safe nên chỉ đúng một request chạy nghiệp vụ',
    'ConcurrentHashMap ném ConcurrentModificationException nên một request nhận 500',
    'Cả hai instance đều thấy key chưa có, cùng chạy nghiệp vụ, có thể trừ tiền hai lần',
    'Database tự chặn request thứ hai nên request đó nhận 409'
  ],
  answer: 2,
  explain: '**Đáp án đúng: cả hai cùng chạy nghiệp vụ.** Thứ nhất, mỗi instance có map riêng nên instance B không hề thấy key mà instance A đã ghi. Thứ hai, {{containsKey}} rồi mới {{put}} là hai thao tác tách rời: hai thread cùng key có thể cùng thấy chưa có và cùng vượt qua cổng kiểm tra. Kết quả là hai lần gọi payment gateway, trừ tiền hai lần.\n\nVì sao phương án khác sai:\n- **ConcurrentHashMap thread-safe nên chỉ một request chạy** hiểu sai khái niệm atomic: map an toàn khi từng thao tác đơn lẻ, không biến chuỗi check-then-act thành nguyên tử.\n- **ConcurrentModificationException** chỉ xảy ra khi sửa collection trong lúc đang duyệt bằng iterator, không phải ở {{containsKey}}/{{put}} của ConcurrentHashMap.\n- **Database tự chặn** chỉ đúng khi bạn thật sự có unique constraint trên (scope, key) và dùng insert để giành key; ở đây code chưa hề đụng tới DB trước khi chạy nghiệp vụ.'
},
{
  id: 'step-api-008',
  lesson: 'lesson-api-003',
  heading: 'Xử lý request song song',
  type: 'tapline',
  prompt: 'Đoạn code chống trùng trong một JVM nhưng hai request cùng key đến song song vẫn có thể chạy nghiệp vụ hai lần. Chạm dòng gốc rễ (đánh số từ 1).',
  code: 'void handle(String key, Runnable business) {\n    if (seen.containsKey(key)) return;\n    business.run();\n    seen.put(key, true);\n}',
  bad: [3],
  explain: '**Dòng 3 là gốc rễ.** {{business.run()}} chạy khi key **chưa** được ghi nhận; giữa lúc kiểm tra ở dòng 2 và lúc ghi ở dòng 4, một thread khác cũng lọt qua dòng 2 và chạy nghiệp vụ lần nữa. Cách đúng là giành key nguyên tử trước khi chạy, ví dụ {{seen.putIfAbsent(key, true) == null}} hoặc {{seen.computeIfAbsent(key, k -> startBusiness())}}, và tốt nhất là unique insert ở DB để đúng cả khi nhiều instance.\n\nCác dòng khác không phải gốc rễ: dòng 2 kiểm tra đúng cú pháp, dòng 4 ghi key đúng nhưng đã quá muộn; {{ConcurrentHashMap}} chỉ bảo vệ từng thao tác, không khóa cả chuỗi đọc-tính-ghi.'
},
{
  id: 'step-api-009',
  lesson: 'lesson-api-003',
  heading: 'Xử lý request song song',
  type: 'blank',
  prompt: 'Điền từ khoá PostgreSQL để hai instance cùng INSERT một key: kẻ thua không lỗi mà bị bỏ qua, sau đó đọc kết quả của kẻ thắng.',
  code: 'INSERT INTO idempotency_keys (scope, key, request_hash, status)\nVALUES (?, ?, ?, ?)\n___ CONFLICT (scope, key) DO NOTHING;',
  blanks: [['ON', 'on']],
  explain: '**Đáp án: ON.** Trên PostgreSQL 15+, {{INSERT ... ON CONFLICT (scope, key) DO NOTHING}} dựa vào unique index {{(scope, key)}}: instance thắng insert được 1 dòng, instance thua nhận 0 dòng thay vì ném lỗi trùng key. Code kiểm tra số dòng bị ảnh hưởng: nếu 0 thì đọc bản ghi đã có (hoặc trả 409 nếu trạng thái còn {{IN_PROGRESS}}), nếu 1 thì mới chạy nghiệp vụ.\n\nKhông dùng check-then-act kiểu SELECT trước rồi INSERT sau vì hai instance có thể cùng SELECT thấy chưa có; unique constraint mới là thứ đảm bảo chỉ một request thắng.'
},
{
  id: 'step-api-010',
  lesson: 'lesson-api-004',
  heading: 'Luồng đúng ở phía client (ví dụ số)',
  type: 'order',
  prompt: 'Sắp xếp luồng client xử lý một lần thanh toán bị timeout.',
  lines: [
    'Người dùng bấm Thanh toán 500.000đ, client sinh UUID K1 một lần và lưu trên màn hình',
    'Gửi POST /payments kèm Idempotency-Key: K1 và cùng body {"amount":500000}',
    'Mạng timeout, client không biết server đã xử lý hay chưa',
    'Retry gửi lại đúng cùng K1 và cùng body, không sinh key mới',
    'Nhận 201 kèm kết quả cũ, hiển thị giao dịch và không bấm lại'
  ],
  explain: '**Thứ tự đúng:** key được sinh ở tầng nghiệp vụ một lần khi người dùng bấm nút; request đầu mang key và body; timeout chỉ có nghĩa là chưa biết kết quả chứ không chắc thất bại; retry phải giữ nguyên key và body để server nhận ra request trùng; server trả lại status và body đã lưu, client hiển thị kết quả như thành công bình thường.\n\nVì sao thứ tự khác sai:\n- Đặt **retry** trước khi gửi request đầu là vô nghĩa.\n- Sinh key mới ở bước retry hoặc đổi body sẽ biến retry thành thao tác mới và có thể trừ tiền lần hai.\n- Hiển thị kết quả trước khi server trả lời là không thể; còn nhận 201 rồi bấm lại sẽ tạo thao tác mới.'
},
{
  id: 'step-api-011',
  lesson: 'lesson-api-004',
  heading: 'Những điều client KHÔNG được làm',
  type: 'predict',
  prompt: 'HTTP client có interceptor tự retry, nhưng mỗi lần retry lại gọi UUID.randomUUID() sinh Idempotency-Key mới. Response lần đầu bị mất trên đường về. Hậu quả là gì?',
  options: [
    'Server nhận ra trùng key và trả lại kết quả cũ',
    'Server coi mỗi lần gửi là một thao tác mới nên có thể trừ tiền hai lần',
    'Client nhận 422 vì key UUID không hợp lệ',
    'Không có hậu quả vì POST vẫn bất biến theo lần lặp'
  ],
  answer: 1,
  explain: '**Đáp án đúng: server coi là thao tác mới và có thể trừ tiền hai lần.** Idempotency-Key đại diện cho một thao tác logic; nếu mỗi lần gửi lại sinh key mới thì server không có cách nào nhận ra đây là cùng một giao dịch. Response lần đầu mất không có nghĩa là server chưa xử lý, nên retry với key mới tạo giao dịch thứ hai.\n\nVì sao phương án khác sai:\n- **Server nhận ra trùng key** chỉ xảy ra khi gửi lại **cùng** key.\n- **422 vì UUID không hợp lệ** sai: UUID là định dạng hợp lệ phổ biến; 422 ở đây dùng cho trường hợp cùng key nhưng body khác.\n- **POST bất biến theo lần lặp** sai bản chất: POST không idempotent, đó chính là lý do cần idempotency key.'
},
{
  id: 'step-api-012',
  lesson: 'lesson-api-004',
  heading: 'Những điều client KHÔNG được làm',
  type: 'tapline',
  prompt: 'Hàm retry thanh toán dưới đây vi phạm quy tắc giữ nguyên Idempotency-Key. Chạm dòng gốc rễ (đánh số từ 1).',
  code: 'Response pay(String key, String body) {\n    for (int i = 0; i < 3; i++) {\n        Response r = http.post("/payments", body, "Idempotency-Key", UUID.randomUUID().toString());\n        if (r.status() != 503) return r;\n    }\n    throw new IllegalStateException("retry het");\n}',
  bad: [3],
  explain: '**Dòng 3 là gốc rễ.** Mỗi vòng lặp lại gọi {{UUID.randomUUID()}} thay vì dùng tham số {{key}} truyền vào, nên lần retry gửi một key hoàn toàn mới và server hiểu là thao tác mới. Sửa thành dùng đúng {{key}} ở mọi vòng lặp: {{http.post("/payments", body, "Idempotency-Key", key)}}.\n\nCác dòng khác không phải gốc rễ: vòng lặp có giới hạn 3 lần và chỉ retry khi 503 là hợp lý (tuy nên chờ theo Retry-After kèm backoff + jitter). Tham số {{key}} đã có sẵn nhưng bị bỏ không dùng — đó là dấu hiệu bug.'
},
{
  id: 'step-api-013',
  lesson: 'lesson-api-005',
  heading: 'Cái gì: phân trang là gì',
  type: 'predict',
  prompt: 'API trả trang cuối với nextCursor: null (hoặc không có field nextCursor). Client nên làm gì?',
  options: [
    'Dừng tải thêm vì không còn trang sau',
    'Gọi lại trang đầu vì cursor null nghĩa là request lỗi',
    'Tăng limit gấp đôi rồi gọi lại cùng cursor',
    'Chuyển sang offset=0 để tải tiếp từ đầu'
  ],
  answer: 0,
  explain: '**Đáp án đúng: dừng tải thêm.** {{nextCursor: null}} (hoặc thiếu field) là tín hiệu chuẩn cho biết đã hết dữ liệu; client phải dừng để tránh vòng lặp vô hạn gọi lại mãi.\n\nVì sao phương án khác sai:\n- **Gọi lại trang đầu** tạo vòng lặp vô hạn và tải trùng dữ liệu.\n- **Tăng limit rồi gọi lại cùng cursor** không làm xuất hiện thêm bản ghi và có thể vượt giới hạn tối đa server cho phép.\n- **Chuyển sang offset=0** bắt đầu lại từ đầu, tải trùng toàn bộ danh sách thay vì dừng.'
},
{
  id: 'step-api-014',
  lesson: 'lesson-api-005',
  heading: 'Ví dụ cụ thể (Java thuần, mô phỏng)',
  type: 'predict',
  prompt: 'Đoạn code mã hoá cursor kiểu Base64 URL-safe không padding từ chuỗi createdAt|id rồi giải mã lại. Đoán kết quả in ra.',
  code: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    String c = Base64.getUrlEncoder().withoutPadding()\n        .encodeToString("1000|42".getBytes());\n    String d = new String(Base64.getUrlDecoder().decode(c));\n    String[] p = d.split("[|]");\n    System.out.println(c + " -> " + p[0] + " " + p[1]);\n  }\n}',
  options: [
    'MTAwMHw0Mg -> 1042 42',
    'MTAwMHw0Mg -> 1000 42',
    'MTAwMCB8IDQy -> 1000 42',
    'MTAwMHw0Mg -> 1000|42'
  ],
  answer: 1,
  explain: '**Đáp án đúng: MTAwMHw0Mg -> 1000 42.** Base64 của chuỗi {{1000|42}} là {{MTAwMHw0Mg}}; giải mã ra lại đúng {{1000|42}}; tách theo dấu {{|}} được {{1000}} và {{42}}, in ra cách nhau một dấu cách nên thành {{1000 42}}.\n\nVì sao phương án khác sai:\n- **1042 42** ghép sai hai phần của cursor.\n- **MTAwMCB8IDQy** là Base64 của chuỗi có thêm khoảng trắng quanh dấu {{|}}, không phải của {{1000|42}}.\n- **1000|42** giữ nguyên dấu gạch đứng vì hiểu sai {{split}}: code đã tách chuỗi thành hai phần rồi in riêng từng phần.'
},
{
  id: 'step-api-015',
  lesson: 'lesson-api-005',
  heading: 'Lỗi hay gặp',
  type: 'tapline',
  prompt: 'Cursor kiểu (createdAt, id) nhưng dữ liệu có nhiều bản ghi cùng createdAt; trang sau bị sót bản ghi. Chạm dòng gốc rễ (đánh số từ 1).',
  code: 'List<Item> nextPage(List<Item> sorted, long ct, long ci) {\n    List<Item> out = new ArrayList<>();\n    for (Item it : sorted) {\n        if (it.createdAt < ct) out.add(it);\n    }\n    return out;\n}',
  bad: [4],
  explain: '**Dòng 4 là gốc rễ.** Điều kiện chỉ so {{it.createdAt < ct}} nên bỏ qua mọi bản ghi có {{createdAt == ct}} nhưng {{id < ci}} — đúng nhóm bản ghi đồng hạng thời gian bị sót khi sang trang. Phải là {{(it.createdAt < ct) || (it.createdAt == ct && it.id < ci)}}, và truy vấn SQL cũng cần ORDER BY {{createdAt DESC, id DESC}} cùng index tương ứng.\n\nCác dòng khác không phải nguyên nhân: khai báo danh sách, vòng lặp và return đều đúng; lỗi nằm ở điều kiện so sánh thiếu tie-breaker.'
},
{
  id: 'step-api-016',
  lesson: 'lesson-api-006',
  heading: 'Vì sao cần chặn, và chặn ở đâu',
  type: 'predict',
  prompt: 'Bạn cần bảo vệ DB và connection pool khỏi một client gọi dồn dập. Rate limit nên đặt ở đâu?',
  options: [
    'Trong tầng service, sau khi đã query DB xong',
    'Chỉ ở client, client tự dừng khi thấy chậm',
    'Trong DB trigger trước khi insert',
    'Ở gateway/API edge hoặc filter sớm trước auth và nghiệp vụ, không forward request bị chặn vào service'
  ],
  answer: 3,
  explain: '**Đáp án đúng: đặt ở gateway/API edge hoặc filter sớm.** Rate limit phải chặn trước khi request chiếm thread, connection pool hay chạm DB; nếu đã vào tới service rồi mới từ chối thì tài nguyên đã bị tiêu tốn và hệ thống vẫn có thể gục. Trên production nên chặn càng sớm càng tốt, trước cả bước giải JWT/auth nếu có thể.\n\nVì sao phương án khác sai:\n- **Sau khi query DB xong** là quá muộn: DB và pool đã hứng trọn cú đánh.\n- **Chỉ ở client** không bảo vệ được gì vì client buggy hoặc kẻ tấn công sẽ không tự dừng.\n- **DB trigger** chỉ chạy sau khi kết nối DB và statement đã tới nơi, không bảo vệ được pool hay CPU ứng dụng.'
},
{
  id: 'step-api-017',
  lesson: 'lesson-api-006',
  heading: 'Các thuật toán đếm request',
  type: 'predict',
  prompt: 'Đoạn code ước lượng số request trong cửa sổ trượt 60 giây (limit 100) khi ô trước có 100 request, ô hiện tại đã trôi 6 giây và có thêm 15 request. Đoán kết quả in ra.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    int limit = 100, prev = 100, curr = 15;\n    double elapsed = 6;\n    double weight = (60 - elapsed) / 60.0;\n    double estimate = prev * weight + curr;\n    System.out.println(estimate + " " + (estimate < limit ? "allow" : "reject"));\n  }\n}',
  options: [
    '95.0 reject',
    '105.0 allow',
    '105.0 reject',
    '15.0 reject'
  ],
  answer: 2,
  explain: '**Đáp án đúng: 105.0 reject.** weight = (60 - 6) / 60 = 0.9; estimate = 100 * 0.9 + 15 = 105.0. Vì 105.0 không nhỏ hơn limit 100 nên kết quả là reject — đây chính là cách sliding window counter chặn burst dồn ở đầu ô mới nhờ vết của ô trước.\n\nVì sao phương án khác sai:\n- **95.0 reject** tính sai weight hoặc bỏ mất phần curr; 100 * 0.9 + 15 không bằng 95.\n- **105.0 allow** đúng con số nhưng sai điều kiện: 105 không nhỏ hơn 100 nên phải reject.\n- **15.0 reject** bỏ hoàn toàn phần đóng góp của ô trước.'
},
{
  id: 'step-api-018',
  lesson: 'lesson-api-006',
  heading: 'Các thuật toán đếm request',
  type: 'order',
  prompt: 'Sắp xếp các bước xử lý một request trong token bucket có capacity và refillRate.',
  lines: [
    'Lấy thời điểm now của request',
    'Nạp bù tokens = min(capacity, tokens + (now - lastRefill) * refillRate)',
    'Nếu tokens < 1 thì từ chối 429 kèm Retry-After tính từ số token còn thiếu',
    'Trừ 1 token, cập nhật lastRefill = now và cho request đi tiếp'
  ],
  explain: '**Thứ tự đúng:** phải biết now để tính thời gian đã trôi; nạp bù token theo thời gian trôi qua và chặn trần capacity; chỉ sau khi cập nhật mới biết có đủ token hay không; nếu đủ thì trừ token và ghi lại lastRefill để lần sau tính từ mốc mới.\n\nVì sao thứ tự khác sai:\n- Kiểm tra **tokens < 1** trước khi nạp bù sẽ từ chối oan request đến sau thời gian im lặng.\n- Trừ token trước khi nạp bù có thể để tokens âm hoặc bỏ qua token vừa được nạp.\n- Cập nhật **lastRefill** trước khi tính nạp bù sẽ làm mất khoảng thời gian đã trôi.'
},
{
  id: 'step-api-019',
  lesson: 'lesson-api-006',
  heading: 'Lỗi hay gặp',
  type: 'tapline',
  prompt: 'Vòng retry dưới đây retry mọi response lỗi. Chạm dòng gốc rễ khiến client retry cả 400/401/403/422 vô ích (đánh số từ 1).',
  code: 'for (int attempt = 0; attempt < 5; attempt++) {\n    Response r = http.send(req);\n    if (r.status() >= 400) {\n        sleep(500);\n        continue;\n    }\n    return r;\n}',
  bad: [3],
  explain: '**Dòng 3 là gốc rễ.** Điều kiện {{r.status() >= 400}} gom cả lỗi vĩnh viễn (400, 401, 403, 422) vào nhóm retry; retry chỉ có ích với lỗi **tạm thời** như 429, 503 hoặc timeout mạng. Retry 400/403/422 vừa làm chậm người dùng vừa che mất bug thật. Sửa thành chỉ retry {{429 || 503}} (và timeout), kèm chờ theo Retry-After nếu có, backoff + jitter và kiểm tra request có idempotent không.\n\nCác dòng khác không phải gốc rễ: vòng lặp có giới hạn 5 lần và trả response khi không rơi vào nhánh retry là ổn; thiếu chờ theo header là vấn đề phụ so với việc retry sai loại lỗi.'
},
{
  id: 'step-api-020',
  lesson: 'lesson-api-007',
  heading: 'Vì sao "thêm một field cho có" lại có thể làm sập app',
  type: 'tapline',
  prompt: 'Client dùng Jackson dưới đây. Server chỉ thêm một field optional mới vào response đã làm client fail. Chạm dòng gốc rễ (đánh số từ 1).',
  code: 'ObjectMapper mapper = new ObjectMapper();\nmapper.configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, true);\nmapper.enable(DeserializationFeature.READ_UNKNOWN_ENUM_VALUES_USING_DEFAULT_VALUE);\nAccountView a = mapper.readValue(json, AccountView.class);',
  bad: [2],
  explain: '**Dòng 2 là gốc rễ.** Bật {{FAIL_ON_UNKNOWN_PROPERTIES = true}} khiến Jackson ném {{UnrecognizedPropertyException}} ngay khi gặp field lạ trong JSON; server thêm bất kỳ field mới nào là toàn bộ client cũ parse lỗi. Jackson mặc định đã tắt cờ này; cách đúng là bỏ dòng 2 hoặc đặt false, và thêm {{@JsonIgnoreProperties(ignoreUnknown = true)}} trên DTO.\n\nDòng 3 lại là cách làm **đúng**: {{READ_UNKNOWN_ENUM_VALUES_USING_DEFAULT_VALUE}} kết hợp {{@JsonEnumDefaultValue}} giúp enum lạ rơi về giá trị mặc định thay vì ném lỗi. Các dòng khác chỉ tạo mapper và đọc JSON bình thường.'
},
{
  id: 'step-api-021',
  lesson: 'lesson-api-007',
  heading: 'Chiến lược expand → migrate → contract (đổi mà không phá)',
  type: 'order',
  prompt: 'Sắp xếp các bước triển khai đổi field amount (int) sang amountMinor (int64) không làm hỏng client cũ.',
  lines: [
    'EXPAND: thêm field mới amountMinor song song field cũ amount, cả hai cùng tồn tại',
    'Client cũ tiếp tục đọc amount; client mới chuyển sang đọc amountMinor',
    'MIGRATE: log API key nào còn đọc field cũ, gửi Deprecation/Sunset, đợi traffic field cũ về gần 0',
    'CONTRACT: xoá field cũ và tắt version cũ sau ngày Sunset, trả 410 cho client còn gọi'
  ],
  explain: '**Thứ tự đúng:** mở rộng trước bằng cách thêm cái mới song song để không ai bị phá; để client tự di cư theo nhịp của họ; đo lường traffic field cũ và đặt lịch Deprecation/Sunset để dọn dần; chỉ khi traffic đã về gần 0 và qua ngày Sunset mới rút field cũ và trả 410.\n\nVì sao thứ tự khác sai:\n- Xoá field cũ trước khi thêm field mới làm client cũ nhận null hoặc lỗi parse ngay lập tức.\n- Đặt **CONTRACT** trước **MIGRATE** là tắt khi còn khách hàng đang dùng.\n- Bỏ bước đo lường thì không biết khi nào an toàn để xoá.'
},
{
  id: 'step-api-022',
  lesson: 'lesson-api-007',
  heading: 'Kiểm chứng tự động thay vì tin nhau',
  type: 'predict',
  prompt: 'Một PR xoá field amount khỏi response. Cơ chế nào chặn được thay đổi phá vỡ này ngay trong CI trước khi merge?',
  options: [
    'Đọc changelog thủ công trong buổi review hằng tuần',
    'Diff OpenAPI trong CI kết hợp contract test của consumer; build fail khi có breaking change',
    'Tăng hạn mức rate limit của API trước khi merge',
    'Bật FAIL_ON_UNKNOWN_PROPERTIES trên server'
  ],
  answer: 1,
  explain: '**Đáp án đúng: diff OpenAPI + contract test trong CI.** So sánh schema sinh từ code với bản của nhánh main để phát hiện field bị xoá/đổi kiểu, và chạy bộ kỳ vọng của consumer (Pact, Spring Cloud Contract) để chứng minh client vẫn khớp — breaking change làm build đỏ nên không merge được.\n\nVì sao phương án khác sai:\n- **Đọc changelog thủ công** phụ thuộc trí nhớ con người, không chặn được gì tự động.\n- **Tăng rate limit** chẳng liên quan tới tương thích schema.\n- **Bật FAIL_ON_UNKNOWN_PROPERTIES trên server** là cấu hình phía server khi deserialize request, không kiểm tra response có phá vỡ client hay không; bật nó còn dễ làm server từ chối request của client mới.'
},
{
  id: 'step-api-023',
  lesson: 'lesson-api-008',
  heading: '5) Bản mô phỏng trong bài tập đơn giản hoá ở đâu',
  type: 'tapline',
  prompt: 'Test token bucket dưới đây chạy chậm và có thể flaky. Chạm dòng gốc rễ khi bài tập muốn dùng đồng hồ giả truyền nowMillis (đánh số từ 1).',
  code: 'void testRefill() throws Exception {\n    TokenBucket b = new TokenBucket(10, 1, System.nanoTime());\n    b.tryConsume();\n    Thread.sleep(1000);\n    assertTrue(b.tryConsume());\n}',
  bad: [4],
  explain: '**Dòng 4 là gốc rễ.** {{Thread.sleep(1000)}} bắt test phải chờ thời gian thật, phụ thuộc lịch hệ điều hành và có thể flaky khi máy chậm hoặc đồng hồ nhảy. Bài tập yêu cầu truyền {{nowMillis}} vào từng lần gọi (đồng hồ giả) để test xác định và chạy tức thời: ví dụ gọi lấy token tại t = 0, rồi gọi lại với now = 1000 để thấy token đã nạp. Đồng hồ giả cũng giúp tái hiện đúng kịch bản mà không cần sleep.\n\nDòng 2 dùng {{System.nanoTime()}} cũng là thời gian thật nên nên đổi sang mốc giả cố định; tuy nhiên dòng gây chậm/flaky trực tiếp là lời gọi sleep ở dòng 4.'
},
{
  id: 'step-api-024',
  lesson: 'lesson-api-008',
  heading: 'Lỗi hay gặp',
  type: 'predict',
  prompt: 'Token bucket dưới đây quên chặn trần capacity. Hệ thống im lặng 100 giây với refillRate = 10 token/giây, sau đó request ập tới. Đoán kết quả tokens in ra.',
  code: 'public class Main {\n  static double tokens = 0;\n  static double refillRate = 10;\n  static void refill(long seconds) { tokens = tokens + seconds * refillRate; }\n  public static void main(String[] args) {\n    refill(100);\n    System.out.println((int) tokens);\n  }\n}',
  options: [
    '1000',
    '100',
    '10',
    '0'
  ],
  answer: 0,
  explain: '**Đáp án đúng: 1000.** Cứ mỗi giây nạp 10 token, im lặng 100 giây nên tokens = 100 * 10 = 1000. Vì code không có {{Math.min(capacity, tokens)}}, lọ token phình vô hạn trong lúc im lặng và đến lúc có traffic thì cho qua một cơn burst khổng lồ 1000 request — phá vỡ mục đích bảo vệ hệ thống.\n\nVì sao phương án khác sai:\n- **100** là con số hợp lý nếu có chặn trần capacity = 100, nhưng code ví dụ không hề có capacity.\n- **10** là tốc độ nạp mỗi giây, không phải tổng sau 100 giây.\n- **0** sai vì phép cộng 100 * 10 rõ ràng khác 0.'
},
{
  id: 'step-api-025',
  lesson: 'lesson-api-008',
  heading: '4) So sánh nhanh',
  type: 'blank',
  prompt: 'Điền tên tham số còn thiếu trong công thức tính thời gian chờ của token bucket: thiếu bao nhiêu token chia tốc độ nạp mỗi giây.',
  code: 'long retryAfterMillis(double missingTokens, double refillPerSecond) {\n    return (long) Math.ceil(missingTokens / ___ * 1000);\n}',
  blanks: [['refillPerSecond']],
  explain: '**Đáp án: refillPerSecond.** Số token còn thiếu chia tốc độ nạp token mỗi giây cho ra số giây phải chờ; nhân 1000 đổi sang mili giây và {{Math.ceil}} làm tròn lên để không hẹn client quay lại sớm khi token chưa kịp nạp. Đây chính là giá trị đưa vào header {{Retry-After}} của response 429.\n\nVới sliding window counter, thời gian chờ chỉ là ước lượng theo phần cửa sổ còn phải chờ; token bucket cho giá trị chính xác hơn vì biết đúng tốc độ nạp. Luôn kiểm tra {{refillPerSecond > 0}} để tránh chia cho 0.'
},
{
  id: 'step-api-026',
  lesson: 'lesson-api-009',
  heading: '1) Cơ chế thật: ETag sinh ra và dùng thế nào',
  type: 'blank',
  prompt: 'Điền tên header điều kiện mà client gửi khi muốn server trả 304 nếu bản cache của nó vẫn còn đúng.',
  code: 'if (etag.equals(request.getHeader("___"))) {\n    return ResponseEntity.status(304).build();\n}',
  blanks: [['If-None-Match', 'if-none-match', 'IF-NONE-MATCH']],
  explain: '**Đáp án: If-None-Match.** Khi client đã có bản cache, nó gửi kèm GET một header điều kiện {{If-None-Match: "v7"}}. Server đọc {{ETag}} hiện tại của tài nguyên: nếu giá trị khớp (theo so khớp weak theo RFC 9110, tức cùng nội dung về ngữ nghĩa) thì trả **304 Not Modified** — không có body, chỉ vài header như {{ETag}}, {{Cache-Control}} để cache cập nhật metadata; nếu khác thì trả 200 OK kèm body mới và {{ETag}} mới. Đây là cơ chế cache tái sử dụng: client chỉ tải lại khi nội dung thật sự đổi, tiết kiệm băng thông và latency.\n\nVì sao các đáp án khác sai: **If-Match** là điều kiện cho ghi (PUT/PATCH), dùng để chống lost update, không phải cho GET cache; **Transfer-Encoding: chunked** mô tả cách truyền body, không phải điều kiện phiên bản; **Cache-Control** chỉ nói cache được sống bao lâu, không so khớp phiên bản. Tên header không phân biệt hoa thường nên if-none-match cũng đúng, nhưng giá trị ETag vẫn phải so đúng định dạng (thường có nháy kép).\n\nSenior tip: 304 không có body nhưng vẫn phải kèm {{ETag}} và header cache đúng, nếu không cache có thể giữ metadata cũ và vô hiệu hóa lợi ích.'
},
{
  id: 'step-api-027',
  lesson: 'lesson-api-009',
  heading: '2) Tên class/cấu hình thật (Java/Spring) và cách chúng hoạt động',
  type: 'predict',
  prompt: 'Server trả header ETag: v5 (không có nháy kép) cho client. Theo HTTP/RFC 9110 và cách so khớp If-Match, kết luận nào đúng?',
  options: [
    'v5 khớp "v5" vì so khớp bỏ nháy kép',
    'ETag không có nháy kép không đúng cú pháp; so khớp If-Match theo opaque tag nguyên văn nên không khớp và thường trả 412',
    'Spring tự bọc nháy kép nên client không bao giờ thấy lỗi này',
    'Weak ETag được coi là strong khi client dùng If-Match'
  ],
  answer: 2,
  explain: '**Đáp án: ETag không có nháy kép không đúng cú pháp; so khớp If-Match theo opaque tag nguyên văn nên không khớp và thường trả 412.** {{ETag}} (entity tag) là "dấu vân tay" phiên bản tài nguyên, nhưng theo RFC 9110 nó phải là một **opaque tag** nằm trong hai dấu nháy kép, ví dụ {{ETag: "v5"}}. Giá trị trong nháy kép mới là phần opaque mà client/server so sánh; {{If-Match}} dùng **strong comparison** so từng ký tự, nên nháy kép không phải chi tiết thẩm mỹ mà là phần của giá trị.\n\nVì sao các đáp án khác sai: **không bỏ nháy kép khi so** thì v5 và "v5" là hai chuỗi khác nhau; **Spring không thể sửa quy tắc HTTP** — framework có thể bọc nháy kép khi ghi header trong một số trường hợp, nhưng đó là quyết định của code/framework, không phải đảm bảo cho mọi client/proxy; **weak ETag** (W/"v5") chỉ tương đương ngữ nghĩa và If-Match yêu cầu so mạnh, nên weak không được dùng cho If-Match.\n\nVề thực tế: nhiều server vẫn ghi ETag không nháy kép hoặc client so chuỗi sai, và điều này gây 412 oan hoặc 304 sai; cách đúng là sinh ETag có nháy kép (hoặc để framework làm) và so theo RFC, không tự cắt/nối chuỗi. Nếu header vào là không hợp lệ, gateway có thể trả 400 thay vì 412 — điểm cốt lõi vẫn là không có cơ sở để khớp.'
},
{
  id: 'step-api-028',
  lesson: 'lesson-api-009',
  heading: '4) Bản mô phỏng đơn giản hoá ở đâu',
  type: 'tapline',
  prompt: 'Mock chặn lost update nhưng response 412 không kèm ETag hiện tại, nên client không biết bản nào để GET lại. Chạm dòng gốc rễ (đánh số từ 1).',
  code: 'Response put(String id, String ifMatch, byte[] body) {\n    Entry cur = store.get(id);\n    if (cur == null) return Response.notFound();\n    if (!cur.version.equals(ifMatch)) return Response.preconditionFailed();\n    cur.version = next(cur.version);\n    cur.body = body;\n    return Response.ok(cur.version);\n}',
  bad: [4],
  explain: '**Dòng 4 là gốc rễ.** Khi {{If-Match}} không khớp, server trả 412 nhưng kèm theo {{ETag}} hiện tại (ví dụ {{ETag: "v6"}}) để client biết phiên bản nào đang là bản mới nhất: nó có thể GET lại một lần, merge/giữ thay đổi, rồi PUT lại với {{If-Match: "v6"}}. Nếu không kèm ETag, client buộc phải GET thêm một request chỉ để biết version, và có thể so sánh sai nếu nó chỉ nhớ version cũ.\n\nVì sao dòng khác không phải gốc rễ: dòng 2 đọc bản ghi hiện tại (đúng), dòng 3 trả 404 khi tài nguyên không tồn tại (hành vi của bản mô phỏng; bài chưa mô phỏng trường hợp If-Match trên tài nguyên không tồn tại, nơi RFC có thể ưu tiên 412), dòng 5-6 tăng version và lưu body sau khi đã kiểm tra, dòng 7 trả 200 kèm version mới. Cách sửa: {{return Response.preconditionFailed(cur.version);}} hoặc set header {{ETag}} lên version hiện tại trước khi trả 412; cũng nên trả 428 khi endpoint bắt buộc If-Match nhưng client không gửi.'
},
{
  id: 'step-api-029',
  lesson: 'lesson-api-010',
  heading: '1. Mạng chỉ hứa "ít nhất một lần"',
  type: 'predict',
  prompt: 'Không có idempotency key: client timeout sau khi server đã commit rồi retry. Điều gì đúng?',
  options: [
    'Server đã commit thì DB tự chặn retry, nên không thể trừ tiền hai lần',
    'Retry luôn an toàn vì timeout chứng tỏ nghiệp vụ thất bại',
    'Mạng chỉ đảm bảo at-least-once, nên retry có thể tạo giao dịch thứ hai; client không phân biệt được "đã xử lý nhưng mất response" với "chưa tới"',
    'Exactly-once có sẵn ở tầng HTTP, nên không cần idempotency key'
  ],
  answer: 3,
  explain: '**Đáp án: mạng chỉ đảm bảo at-least-once, nên retry có thể tạo giao dịch thứ hai; client không phân biệt được "đã xử lý nhưng mất response" với "chưa tới".** Một request đi qua nhiều chặng (client → load balancer → gateway → service → DB), mỗi chặng có timeout riêng. Nếu DB commit ở giây 3 nhưng gateway timeout ở giây 2 và đóng kết nối, client nhận lỗi trong khi dữ liệu **đã** được ghi. Client không có cách nào biết, nên retry là hợp lý; mà không có key, mỗi retry là một giao dịch mới. Ví dụ: 4 lần thử × 100.000đ = 400.000đ bị trừ; có key thì chỉ 1 giao dịch, 3 lần còn lại nhận lại kết quả cũ.\n\nVì sao các đáp án khác sai: **DB không tự chặn** trừ khi có unique constraint/upsert trên một khoá nghiệp vụ; code thường chỉ INSERT mới. **Timeout không chứng tỏ thất bại** — nó chỉ chứng tỏ client không biết kết quả. **Exactly-once không có ở tầng mạng** trong hệ thống có lỗi: bên gửi không phân biệt được request đã tới mà response mất với request chưa tới; phải đẩy sang tầng nghiệp vụ với idempotency key (effectively-once), hoặc dùng outbox/đối soát.'
},
{
  id: 'step-api-030',
  lesson: 'lesson-api-010',
  heading: '6. Production: DB hay Redis?',
  type: 'tapline',
  prompt: 'Hai request cùng key đến song song: code đọc rồi INSERT mà không có unique constraint/ON CONFLICT. Chạm các dòng gốc rễ (đánh số từ 1).',
  code: 'Optional<KeyRow> existing = repo.findByIdempotencyKey(key);\nif (existing.isEmpty()) {\n    repo.insert(key, charge());\n}',
  bad: [2, 3],
  explain: '**Dòng 2 và dòng 3 là gốc rễ.** Đây là kiểu **check-then-act** (kiểm tra rồi ghi) ở tầng DB: dòng 2 SELECT để xem key đã có chưa, dòng 3 INSERT nếu chưa. Hai transaction có thể cùng chạy dòng 2 khi bản ghi chưa tồn tại, rồi cùng tới dòng 3; nếu không có ràng buộc nguyên tử, cả hai INSERT thành công và nghiệp vụ chạy hai lần. Cách đúng: luôn INSERT trước với unique index trên (scope, key) và dùng **INSERT ... ON CONFLICT (scope, key) DO NOTHING** (PostgreSQL) rồi kiểm tra số dòng bị ảnh hưởng — 0 dòng nghĩa là kẻ thua, nó đọc kết quả của kẻ thắng (hoặc trả 409 nếu trạng thái còn IN_PROGRESS); 1 dòng nghĩa là mình thắng và được chạy nghiệp vụ. Hoặc dùng INSERT ... ON CONFLICT DO UPDATE ... RETURNING để lấy dòng về trong một câu.\n\nVì sao dòng khác không phải gốc rễ: dòng 1 và dòng 4 chỉ là khung code; lỗi không nằm ở kiểu trả về mà ở chỗ kiểm tra và ghi là hai thao tác tách rời, không nguyên tử giữa hai transaction. Ngoài ra code đang gọi {{charge()}} bên trong INSERT, thứ tự đúng là claim key trước rồi mới chạy nghiệp vụ và lưu kết quả; nếu chỉ thêm unique constraint mà vẫn giữ SELECT rồi INSERT, INSERT vẫn có thể ném lỗi trùng (500) — phải xử lý conflict, không chỉ thêm constraint.'
},
{
  id: 'step-api-031',
  lesson: 'lesson-api-010',
  heading: '5. TTL và bộ nhớ',
  type: 'blank',
  prompt: 'Điền con số MB ước tính cho 50.000 entry, mỗi entry giữ khoảng 400 byte.',
  code: 'long bytes = 50_000L * 400L;\nlong approxMb = bytes / 1000_000;   // ≈ ___ MB',
  blanks: [['20']],
  explain: '**Đáp án: 20.** Ước lượng: 50.000 entry × 400 byte = 20.000.000 byte; chia 1.000.000 (byte → MB thập phân) được 20 MB (dùng 1024 × 1024 sẽ là ~19 MB). Mỗi entry gồm key (~40 byte), fingerprint SHA-256 (32 byte), status + body (vài trăm byte) và overhead object/hash bin; 400 byte là con số nhân khẩu cho body nhỏ. Con số này chỉ là ước lượng: body lớn hơn hoặc nhiều entry thì storage tăng tuyến tính.\n\nVì sao phải kiểm soát: nếu không TTL/LRU, map phình vô hạn theo số request đã từng dùng (memory leak), có thể OOM; entry DONE có thể xoá theo expires_at, hoặc dùng Caffeine expireAfterWrite/Redis EX. Entry IN_PROGRESS cũng phải có stale timeout để không treo vô hạn. Cẩn thận: đừng giữ cả body trong memory nếu body lớn — lưu body ở DB/object storage và chỉ giữ metadata trong cache, hoặc giới hạn kích thước body.\n\nSenior tip: khi bàn về TTL, tách hai mốc: DONE dài hơn cửa sổ retry, IN_PROGRESS ngắn (stale) để thu hồi instance chết; và đo memory theo entry thật (kể cả overhead) chứ không chỉ body.'
},
{
  id: 'step-api-032',
  lesson: 'lesson-api-011',
  heading: '3. Trạng thái và công thức',
  type: 'predict',
  prompt: 'capacity = 10, refillPerSecond = 2, lọ rỗng (0 token) tại t = 0, không có request nào. Tại t = 3 giây, số token là bao nhiêu?',
  options: [
    '6',
    '10',
    '12',
    '16'
  ],
  answer: 0,
  explain: '**Đáp án: 6.** Công thức: tokens(t) = min(capacity, tokens(t0) + (t - t0) / 1000.0 × refillPerSecond). Tại t=0 có 0 token; sau 3 giây nạp 3 × 2 = 6 token; min(10, 6) = 6, chưa chạm trần nên không bị clamp.\n\nVì sao các đáp án khác sai: **10** là giá trị nếu lọ đã đầy (hoặc nếu đã có 10 token ban đầu), không phải 0 + 6; **12** là 0 + 6 rồi không lấy min với capacity — đây là lỗi quen thuộc khi bỏ clamp, và 12 vượt capacity 10 thì không thể xảy ra; **16** sai cả phép nhân lẫn clamp (3 × 2 = 6, không phải 16). Lưu ý token có thể là số thực (0.5 token khi thời gian trôi nửa giây), nên dùng double; chỉ khi đủ cost mới cho qua, và nhánh từ chối nên vẫn lưu phần token lẻ để không mất quota.'
},
{
  id: 'step-api-033',
  lesson: 'lesson-api-011',
  heading: '4. tryAcquire và Retry-After',
  type: 'tapline',
  prompt: 'Bucket có đúng 1 token, cost = 1, request đến đúng lúc đủ token; request vẫn bị 429. Chạm dòng gốc rễ (đánh số từ 1).',
  code: 'boolean tryAcquire(double now, double cost) {\n    double available = Math.min(capacity, tokens + (now - lastMillis) / 1000.0 * refillPerSecond);\n    if (available > cost) {\n        tokens = available - cost;\n        lastMillis = now;\n        return true;\n    }\n    tokens = available;\n    lastMillis = now;\n    return false;\n}',
  bad: [3],
  explain: '**Dòng 3 là gốc rễ.** Điều kiện dùng lớn hơn thay vì lớn hơn hoặc bằng: khi available == cost (đúng 1 token, cost 1), {{1 > 1}} là false nên nhánh từ chối chạy, trả false → 429 dù bucket đã đủ token. Và nhánh từ chối vẫn gán {{tokens = available}} (1) nên không mất token, nhưng client bị từ chối oan và phải chờ đủ 1 token mới lần sau (nếu không có token lẻ thì gần như không ai dùng được token cuối). Sửa thành {{if (available >= cost)}}.\n\nVì sao dòng khác không phải gốc rễ: dòng 2 tính available đúng, đã có {{Math.min(capacity, ...)}} để không phình token vô hạn; dòng 4-6 trừ cost và cập nhật lastMillis khi đủ; dòng 8-9 lưu token lẻ và mốc thời gian khi từ chối, đúng thiết kế để không mất phần lẻ. Lưu ý khi cost > capacity thì sẽ luôn từ chối, và Retry-After nên là giá trị "request quá lớn" thay vì một mốc vô vọng; đó là vấn đề khác, không phải dòng 3.'
},
{
  id: 'step-api-034',
  lesson: 'lesson-api-011',
  heading: '7. Đồng hồ: đừng dùng currentTimeMillis',
  type: 'blank',
  prompt: 'Điền phương thức giờ nên dùng cho token bucket cục bộ, vì mốc thời gian phải đơn điệu và không bị đồng hồ hệ điều hành nhảy.',
  code: 'class TokenBucket {\n    long lastMillis;\n\n    long now() {\n        return System.___();\n    }\n}',
  blanks: [['nanoTime']],
  explain: '**Đáp án: nanoTime.** {{System.nanoTime()}} trả mốc thời gian **đơn điệu** (monotonic): nó chỉ tăng (trong cùng một JVM/process), phù hợp để đo khoảng thời gian trôi qua cho token bucket. Origin (mốc gốc) không quan trọng, có thể là lúc khởi động JVM, nên không dùng để hiện thời điểm trên hệ thống.\n\nVì sao không dùng currentTimeMillis: đó là **giờ tường** (wall clock), có thể nhảy khi NTP đồng bộ, người dùng chỉnh giờ hoặc chuyển giờ mùa xuân. Nếu giờ nhảy lùi, {{now - lastMillis}} âm và bucket không nạp token (hoặc tính sai); nếu nhảy tới 1 giờ, bucket được nạp một lượng lớn token và burst lọt qua. Ví dụ: lastMillis cũ, giờ nhảy lùi 1 giờ → elapsed âm, tokens không tăng dù thật tế đã trôi; ngược lại nhảy tới → +3600 × refill token.\n\nKhi hệ thống phân tán, mỗi instance có đồng hồ riêng; nên dùng thời gian chung (Redis TIME hoặc gateway) thay vì nanoTime của từng JVM. nanoTime cũng không so sánh được giữa các JVM/restart, nhưng với bucket trong một JVM sống lâu thì phù hợp. Senior tip: test nên truyền {{nowMillis}} vào thay vì gọi đồng hồ, để kết quả deterministic.'
},
{
  id: 'step-api-035',
  lesson: 'lesson-api-012',
  heading: 'Hợp đồng',
  type: 'predict',
  prompt: 'Cùng Idempotency-Key nhưng body khác (fingerprint khác). Server nên trả gì?',
  options: [
    '201 và tạo giao dịch mới, vì key không trùng body',
    '422 IDEMPOTENCY_KEY_REUSED, không chạy nghiệp vụ',
    '409 REQUEST_IN_PROGRESS',
    '404 vì key không tồn tại với body này'
  ],
  answer: 1,
  explain: '**Đáp án: 422 IDEMPOTENCY_KEY_REUSED.** Idempotency key đại diện cho **một thao tác logic**, không phải cho một body. Server lưu fingerprint (thường SHA-256 của raw body) cùng key; khi key đã tồn tại nhưng fingerprint khác, đó là dấu hiệu client tái sử dụng key cho giao dịch khác (bug hoặc tấn công). Server phải từ chối **không chạy nghiệp vụ**, trả 422 (bài dùng mã này; một số API dùng 409/400, nhưng phải nhất quán và tài liệu hóa).\n\nVì sao các đáp án khác sai: **201 + giao dịch mới** là kịch bản trừ tiền hai lần — chính cái idempotency key phải chặn; **409** là cho key **đang chạy** (IN_PROGRESS), không phải body khác; **404** sai vì key đã tồn tại, chỉ là body không khớp. Thứ tự kiểm tra nên là: key chưa có → chạy; key có + body khớp + DONE → replay; key có + body khớp + IN_PROGRESS → 409; key có + body khác → 422. Cần so raw body byte-identical, không so sau khi parse/định dạng lại, vì key phải nhận ra đúng request retry.'
},
{
  id: 'step-api-036',
  lesson: 'lesson-api-012',
  heading: 'Chi tiết cơ chế',
  type: 'order',
  prompt: 'Sắp xếp luồng server xử lý một Idempotency-Key mới và lần gửi lại cùng key.',
  lines: [
    'Client sinh UUID một lần cho một thao tác logic và gửi kèm header Idempotency-Key',
    'Server INSERT (scope, key) với trạng thái IN_PROGRESS nhờ unique index',
    'Insert thua: đọc trạng thái key; nếu DONE và body khớp → replay status và body đã lưu',
    'Insert thắng: chạy nghiệp vụ (gọi gateway bên ngoài) rồi lưu DONE kèm status và body',
    'Client gửi lại khi đã xong nhận đúng kết quả gốc, không chạy nghiệp vụ lần hai'
  ],
  explain: '**Thứ tự đúng:** key phải được **giữ (claim)** trước khi chạy nghiệp vụ, nếu không hai request cùng key đều chạy. INSERT với unique index (scope, key) là thao tác nguyên tử: người thắng insert được IN_PROGRESS, người thua không insert. Người thua đọc trạng thái: nếu DONE và body khớp thì replay status/body đã lưu; nếu body khác thì từ chối không chạy (422). Người thắng chạy nghiệp vụ (gọi gateway ngoài) rồi lưu DONE kèm status và body; nếu crash giữa chừng, job đối soát xử lý key treo (hoặc stale timeout cho phép giành lại).\n\nVì sao thứ tự khác sai: chạy nghiệp vụ **trước** khi claim key thì hai request đều chạy → trùng; replay **mà không so fingerprint** thì key dùng lại cho body khác trả nhầm kết quả; chỉ lưu status nhưng không lưu body thì client không render lại được đúng response gốc; lưu DONE rồi mới claim thì kẻ thua có thể thấy DONE giả. Cùng transaction/outbox hoặc unique index là điều kiện để "claim" và "kết quả" không rơi vào hai khoang không nhất quán.'
},
{
  id: 'step-api-037',
  lesson: 'lesson-api-013',
  heading: 'Nhiều client độc lập',
  type: 'predict',
  prompt: 'Mọi client dùng chung một bucket (capacity 100, refill 10/s) thay vì bucket riêng theo clientId. Điều gì sai?',
  options: [
    'Client A dùng hết token thì client B cũng bị 429, dù quota riêng của B còn nhiều',
    'Client B luôn được ưu tiên hơn A',
    'Không có gì sai, vì token bucket vẫn đúng cho từng request',
    'Bucket chung tự động chia token theo tỉ lệ số request'
  ],
  answer: 0,
  explain: '**Đáp án: client A dùng hết token thì client B cũng bị 429.** Token bucket phải có trạng thái **riêng cho mỗi client** (keyed by clientId/API key/tenant), vì hạn mức là của từng người, không của tổng. Bucket chung biến "quota của A" thành "quota của tất cả": A spam 100 request burst hết token, B request tiếp theo bị 429 dù B chưa dùng gì. Đây là mô hình **noisy neighbour** (hàng xóm ồn ào) — một chiếm hết tài nguyên, người khác mất quyền truy cập.\n\nVì sao các đáp án khác sai: **ưu tiên B** không phải hành vi của bucket chung; bucket không có khái niệm ưu tiên, chỉ đếm token. **Không có gì sai** sai vì hạn mức bị hiểu sai: cái được giới hạn là request, nhưng phải giới hạn theo chủ thể. **Chia token theo tỉ lệ request** không tồn tại trong token bucket; bucket là một con số token, không chia dynamic. Thực tế: ConcurrentHashMap<clientId, Bucket>, mỗi bucket có synchronized/atomic cập nhật; nhớ xoá bucket không dùng (TTL/LRU) để không phình memory, và với nhiều instance phải dùng Redis/gateway vì map trong JVM không chung.'
},
{
  id: 'step-api-038',
  lesson: 'lesson-api-013',
  heading: 'Pitfall thực tế',
  type: 'tapline',
  prompt: 'Khi bị 429, response không kèm Retry-After (và header quota còn lại); hàng nghìn client retry ngay lập tức tạo retry storm. Chạm dòng gốc rễ (đánh số từ 1).',
  code: 'ResponseEntity tooMany(long retryAfterSeconds) {\n    return ResponseEntity.status(429).build();\n}',
  bad: [2],
  explain: '**Dòng 2 là gốc rễ.** Với 429, client cần biết chờ bao lâu; header {{Retry-After}} có thể là số giây hoặc HTTP-date. Thiếu header này, client thường retry ngay (hoặc đoán backoff), nên hàng nghìn client cùng gửi lại một lúc — **retry storm**: tải backend tăng thay vì giảm, có thể khiến hệ thống sập tiếp. Bài đưa ví dụ: tenant quota 100 req/s burst 200, khi 300 request trong 1 giây thì 200 pass, 100 bị 429 kèm Retry-After: 1; sau 1 giây refill 100 token.\n\nSửa: trả kèm {{Retry-After}} (tính từ token còn thiếu / refillPerSecond, làm tròn lên) và tốt nhất kèm {{X-RateLimit-Limit}}, {{X-RateLimit-Remaining}}, {{X-RateLimit-Reset}} để client tự điều chỉnh. Vì sao dòng khác không phải gốc rễ: dòng 1 khai báo method, dòng 3 build response — lỗi nằm ở chỗ không set header trên response. Ngoài Retry-After, 503 cũng nên kèm header chờ; và server phải có backoff/jitter phía client, không chỉ dựa vào 429.'
},
{
  id: 'step-api-039',
  lesson: 'lesson-api-014',
  heading: 'Offset pagination và vấn đề',
  type: 'tapline',
  prompt: 'Trang sau lệch khi có nhiều bản ghi cùng createdAt: DB trả ngẫu nhiên các bản ghi đồng hạng giữa các lần query, gây lặp hoặc bỏ sót. Chạm dòng gốc rễ (đánh số từ 1).',
  code: 'List<Order> page(int offset, int limit) {\n    return repo.query("SELECT * FROM orders ORDER BY created_at DESC LIMIT " + limit + " OFFSET " + offset);\n}',
  bad: [2],
  explain: '**Dòng 2 là gốc rễ.** {{ORDER BY created_at DESC}} chưa phải thứ tự **duy nhất**: nhiều đơn có thể có cùng createdAt (insert cùng millisecond). Khi có đồng hạng, DB có thể trả chúng theo thứ tự khác nhau giữa các lần query (ví dụ khác index plan, khác trang, khác thời điểm), nên trang 2 có thể chứa bản ghi đã thấy ở trang 1 hoặc bỏ sót bản ghi cùng mốc. Cách đúng: thêm tie-breaker duy nhất — {{ORDER BY created_at DESC, id DESC}} — và với phân trang thật nên dùng **cursor/keyset**: {{WHERE (created_at, id) < (cursorCreatedAt, cursorId) ORDER BY created_at DESC, id DESC LIMIT pageSize}}, thay vì OFFSET. Nếu vẫn dùng offset, phải đảm bảo sắp xếp đầy đủ duy nhất và chấp nhận chi phí OFFSET lớn ở trang sâu.\n\nVì sao dòng khác không phải gốc rễ: dòng 1 khai báo method, dòng 3 thực hiện query — vấn đề nằm ở phần ORDER BY trong chuỗi SQL, không ở kiểu trả về hay cách gọi repo. Ghi chú: ghép SQL bằng chuỗi là practice kém riêng (dễ lựa chọn tham số/SQL injection); bài này tập trung vào thứ tự sắp xếp, nhưng code production nên dùng tham số bind.'
},
{
  id: 'step-api-040',
  lesson: 'lesson-api-014',
  heading: 'Mã hoá cursor',
  type: 'blank',
  prompt: 'Điền số phần tử mà cursor dạng "id|createdAt" phải có; sai số phần tử là cursor hỏng hoặc đã sửa → 400.',
  code: 'String[] parts = new String(Base64.getUrlDecoder().decode(cursor)).split("[|]");\nif (parts.length != ___) return badRequest("cursor");\nlong id = Long.parseLong(parts[0]);\nlong createdAt = Long.parseLong(parts[1]);',
  blanks: [['2']],
  explain: '**Đáp án: 2.** Cursor là Base64 URL-safe của chuỗi "id|createdAt" (ví dụ "42|1000"), nên sau decode và split theo "|" phải có đúng 2 phần: id và createdAt. Nếu {{parts.length}} khác 2 — cursor rỗng, bị cắt, thêm dấu "|", hoặc không phải Base64 hợp lệ — thì đó là request hỏng hoặc đã sửa cursor; server trả 400 Bad Request chứ không cố parse tiếp.\n\nVì sao không bỏ check: Base64 decode có thể thành công nhưng ra chuỗi sai định dạng; {{Long.parseLong}} trên phần tử rỗng/không số sẽ ném NumberFormatException → 500 nếu không bắt, làm lộ lỗi internals và có thể bị lạm dụng. Nên validate cả độ dài, độ rộng hợp lý (id, createdAt không âm, không quá lớn) và parse trong try/catch, trả 400. Base64 chỉ là **mã hoá** (encoding), không phải mã hoá bí mật: client vẫn đọc được id/createdAt; nếu cần chống sửa, thêm chữ ký HMAC (bài nói thường không cần cho read-only pagination), và luôn giới hạn range/định dạng trước khi dùng giá trị để query.\n\nSenior tip: cursor là **opaque** với client — đừng cho client dựng lại cursor từ id; và khi đổi format cursor (thêm version/prefix) thì phải biết phiên bản cũ để migrate hoặc trả 400 rõ ràng.'
},
{
  id: 'step-api-041',
  lesson: 'lesson-api-014',
  heading: 'Ổn định khi có bản ghi mới',
  type: 'predict',
  prompt: 'Đang xem trang 2 (cursor sau bản ghi cuối trang 2). Giữa lúc đó có đơn mới được chèn với createdAt mới nhất, đứng đầu danh sách. Trang 3 lấy từ cursor của trang 2 sẽ thế nào?',
  options: [
    'Không chứa đơn mới đó; trang 3 bắt đầu sau cursor và không lặp/bỏ sót bản ghi cũ',
    'Chứa đơn mới ở đầu trang 3 vì đơn mới hơn cursor',
    'Trang 3 lặp lại toàn bộ trang 2 vì OFFSET bị lệch',
    'Hết dữ liệu ngay vì cursor bị ghi đè'
  ],
  answer: 2,
  explain: '**Đáp án: không chứa đơn mới đó; trang 3 bắt đầu sau cursor và không lặp/bỏ sót bản ghi cũ.** Cursor là **giá trị** của bản ghi cuối trang 2 (createdAt, id), không phải vị trí/offset. Danh sách sắp giảm dần: đơn mới có createdAt mới nhất nằm **trước** cursor (điều hướng DESC), nên nó thuộc các trang đã qua, không xuất hiện lại ở trang 3. Trang 3 query các bản ghi có (createdAt, id) nhỏ hơn mốc cursor, nên bản ghi cũ sau cursor vẫn trả đúng, không lặp.\n\nVì sao các đáp án khác sai: **2** sai vì đơn mới đứng trước cursor, không phải sau; **3** là mô hình OFFSET — khi có bản ghi chen trước, OFFSET đếm lại từ đầu và trang bị lệch/lặp; **4** sai vì cursor là giá trị tĩnh, không bị ghi đè bởi insert mới; insert mới chỉ làm danh sách phía trước dài hơn, không ảnh hưởng mốc đã chốt.\n\nCảnh báo: nếu bản ghi **cũ** được cập nhật createdAt của nó cho mới hơn (hoặc sort key thay đổi), nó có thể chuyển sang trang trước và không hiện lại ở trang đang xem — vì vậy sort key nên bất biến với nghiệp vụ (ví dụ dùng createdAt lúc tạo, không phải ngày cập nhật). Xoá bản ghi không làm hỏng cursor vì cursor dựa trên giá trị, không phải vị trí.'
},
{
  id: 'step-api-042',
  lesson: 'lesson-api-015',
  heading: 'Clock giả: tại sao không dùng System.currentTimeMillis',
  type: 'order',
  prompt: 'TokenBucket gọi System.currentTimeMillis() bên trong tryAcquire để biết thời điểm hiện tại. Test muốn kiểm tra mốc nạp token chính xác nên phải Thread.sleep chờ refill. Sắp xếp các bước để sửa thành test deterministic với Clock giả.',
  lines: [
    'TokenBucket gọi System.currentTimeMillis() ngay trong tryAcquire để lấy thời điểm hiện tại',
    'Test dùng Thread.sleep(1000) chờ xô nạp token, nên test chậm và kết quả phụ thuộc máy',
    'Đổi TokenBucket nhận Clock từ ngoài constructor, có now() và advance(ms), thay vì gọi đồng hồ trực tiếp',
    'Test tạo FakeClock với mốc now nội bộ và gọi advance(ms) để đẩy thời gian đúng mốc cần kiểm tra',
    'Cùng FakeClock và cùng thứ tự advance thì kết quả tryAcquire luôn như nhau, test chạy trong mili-giây'
  ],
  explain: '**Thứ tự đúng:** (1) bucket gọi đồng hồ hệ thống ngay trong tryAcquire — đó là gốc của vấn đề; (2) test buộc phải Thread.sleep chờ refill vì không kiểm soát được thời gian, nên test chậm và flaky; (3) sửa bằng cách đưa Clock vào constructor (now() và advance(ms)), tách đồng hồ khỏi logic; (4) test tạo FakeClock với mốc now nội bộ và advance(ms) để đặt mốc chính xác; (5) cùng mốc và cùng thứ tự advance thì kết quả cố định, test chạy trong mili-giây.\n\nVì sao thứ tự khác sai: nếu giữ System.currentTimeMillis bên trong bucket thì advance trên FakeClock không có tác dụng, test vẫn flaky; nếu tạo FakeClock nhưng không truyền vào bucket thì test vẫn phải sleep; nếu đặt advance trước khi consume thì mốc nạp tính từ thời điểm sai; nếu để test sleep trước khi inject Clock thì vẫn dùng đồng hồ thật. Nguyên tắc: đồng hồ là dependency, không phải global; test can thiệp bằng advance, không bằng thời gian thực.'
},
{
  id: 'step-api-043',
  lesson: 'lesson-api-015',
  heading: 'Giới hạn bộ nhớ: TTL và LRU',
  type: 'blank',
  prompt: 'Điền số mili-giây TTL mặc định để xoá bucket của client không còn được dùng (10 phút), tránh map phình vô hạn.',
  code: 'Map<String, TokenBucket> buckets = new ConcurrentHashMap<>();\nvoid evictIdle(long nowMs) {\n    buckets.entrySet().removeIf(e -> nowMs - e.getValue().lastUsedMs > ___);\n}',
  blanks: [['600000']],
  explain: '**Đáp án: 600000** (10 phút x 60 giây x 1000 mili-giây). Bucket của từng client chỉ cần sống khi còn được dùng; nếu không có TTL/LRU, map phình theo số client đã từng gọi (kể cả client spam rồi thoát), gây memory leak. TTL xoá theo thời gian từ lần dùng cuối (lastUsedMs); LRU xoá theo ít dùng nhất khi cháy capacity. Caffeine với expireAfterAccess/expireAfterWrite tự dọn, hoặc job định kỳ; production thường dùng Redis với TTL tự động.\n\nVì sao 600000: đủ dài để client nghỉ ngắn không bị mất bucket, ngắn đủ để client rời đi không giữ memory; giá trị phụ thuộc tần suất truy cập và memory budget, không phải hằng số tuyệt đối. Lỗi hay gặp: xoá bucket ngay khi request xong (client nghỉ 1 giây bị giới hạn lại), không cập nhật lastUsedMs (TTL tính từ lúc tạo), hoặc dùng TTL quá ngắn với client có request thưa. Ngoài ra cần giới hạn số bucket (LRU/maximum) nếu số client rất lớn, và đừng để một client tạo map key không kiểm soát nếu clientId do người dùng tự gửi.'
},
{
  id: 'step-api-044',
  lesson: 'lesson-api-015',
  heading: 'Header trả về (chuẩn hoá cho client biết trạng thái)',
  type: 'predict',
  prompt: 'Server muốn trả 429 kèm thông tin hạn mức cho client biết trạng thái và phải chờ bao lâu. Cặp header nào phù hợp?',
  options: [
    'X-RateLimit-Limit, X-RateLimit-Remaining và X-RateLimit-Reset để cho biết dung lượng, token còn lại và mốc reset; Retry-After (số giây hoặc HTTP-date) khi bị chặn',
    'Chỉ Retry-After; các header X-RateLimit-* không cần vì client phải tự đoán',
    'X-RateLimit-Remaining là số request đã dùng trong kỳ, nên client biết còn bao nhiêu',
    'Không cần header nào vì mã 429 đã đủ thông tin cho client'
  ],
  answer: 0,
  explain: '**Đáp án: 0.** X-RateLimit-Limit là dung lượng (capacity) của gói/khách, X-RateLimit-Remaining là token còn lại sau request (không phải đã dùng), X-RateLimit-Reset là mốc/giây tới khi xô đầy lại (theo quy ước; bài dùng epoch seconds hoặc Retry-After giây). Retry-After là header bắt buộc khi 429, giá trị là số giây (delta-seconds) hoặc HTTP-date; nếu code tính bằng mili-giây thì phải chia 1000 và làm tròn lên trước khi đặt header.\n\nVì sao các đáp án khác sai: **1** thiếu thông tin trạng thái nên client không thể tự điều tiết trước khi bị 429; **2** sai vì Remaining là còn lại, đã dùng là Limit - Remaining (hoặc header riêng); **3** sai vì 429 chỉ nói bị chặn, không nói chờ bao lâu, dẫn tới retry ngay và retry storm. Header này giúp client tự điều tiết trước khi chạm hạn mức, và làm rõ hành vi khi nhiều instance: nếu limit tính cục bộ mỗi instance thì các header phải phản ánh hạn mức thật (Redis/gateway), không phải con số cục bộ.'
},
{
  id: 'step-api-045',
  lesson: 'lesson-api-016',
  heading: 'Mã hoá cursor: Base64 của "createdAt|id"',
  type: 'order',
  prompt: 'Trang 1 trả 20 bản ghi; server cần tạo nextCursor từ bản ghi cuối trang, client gửi lại ở trang 2, server phải giải mã và validate trước khi query. Sắp xếp đúng thứ tự.',
  lines: [
    'Tạo chuỗi raw từ bản ghi cuối trang: createdAt nối "|" nối id',
    'Encode Base64 URL-safe, không padding, để cursor an toàn khi đưa vào URL/header',
    'Gửi cursor opaque kèm trang cho client; client chỉ truyền y nguyên ở trang sau, không tự dựng hay parse',
    'Client gửi lại cursor; server Base64-decode rồi split theo "|" để lấy (createdAt, id)',
    'Validate: null hoặc rỗng là trang đầu; sai format, split không đúng 2 phần hoặc parse long lỗi thì trả 400'
  ],
  explain: '**Thứ tự đúng:** raw phải được tạo từ bản ghi cuối trang trước khi encode; Base64 URL-safe không padding để không có +/ và = vướng URL/header; gửi cursor opaque cho client, client chỉ truyền y nguyên và không tự dựng; server decode/split/validate trước khi query.\n\nVì sao thứ tự khác sai: encode trước khi có raw thì không có dữ liệu; validate trước decode thì không có chuỗi để kiểm tra; gửi cursor cho client trước khi có lastItem thì cursor rỗng/hỏng; bỏ validate thì Base64 sai có thể decode ra chuỗi lỗi, Long.parseLong ném NumberFormatException -> 500, và client sửa cursor để dò dữ liệu. Lưu ý Base64 chỉ là encoding, không phải mã hoá bí mật: client vẫn đọc được createdAt/id; nếu cần chống sửa thì thêm HMAC (bài khác). Cursor phải là điểm ranh giới của bản ghi cuối trang, không phải bản ghi đầu.'
},
{
  id: 'step-api-046',
  lesson: 'lesson-api-016',
  heading: 'Lỗi hay gặp',
  type: 'tapline',
  prompt: 'Code trả nextCursor cho mọi trang, kể cả trang chưa đầy; trang cuối khiến client gọi tiếp vô hạn. Chạm dòng gốc rễ (đánh số từ 1).',
  code: 'List<Item> page(List<Item> sorted, String cursor, int size) {\n    List<Item> out = new ArrayList<>();\n    for (Item it : sorted) {\n        if (after(it, cursor)) {\n            out.add(it);\n            if (out.size() == size) break;\n        }\n    }\n    String next = encodeLast(out);\n    return new PageResult(out, next);\n}',
  bad: [9],
  explain: '**Dòng 9 là gốc rễ:** {{String next = encodeLast(out);}} chạy cho mọi trang. Phải là {{out.size() == size ? encodeLast(out) : null}} (và prev tương ứng: null ở trang đầu). Nếu trang chưa đầy mà vẫn trả nextCursor, client coi là còn trang, gửi lại cursor của bản ghi cuối vừa xem; server trả trang kế (có thể rỗng hoặc chỉ vài bản) và client có thể lặp hoặc lặp lại bản ghi, làm chậm và gây trùng.\n\nCác dòng khác đúng: after() đóng điều kiện keyset, break khi đủ size, return gói kết quả. Cách sửa: gán next/prev theo điều kiện {{out.size() == size}}, kiểm tra cả hai chiều; next null ở trang cuối, prev null ở trang đầu; UI dừng khi null. Test cần có trang vừa đủ size, trang thiếu 1 phần tử và trang cuối cùng để bắt lỗi này.'
},
{
  id: 'step-api-047',
  lesson: 'lesson-api-016',
  heading: 'Yêu cầu index',
  type: 'predict',
  prompt: 'Query dùng WHERE (createdAt, id) < (t, i) ORDER BY createdAt DESC, id DESC LIMIT 20. Vì sao cần index kép trên (created_at, id) thay vì chỉ index trên created_at?',
  options: [
    'Index trên created_at là đủ vì LIMIT 20 chỉ cần lấy 20 dòng',
    'Không cần index vì chỉ 20 dòng được trả về',
    'Index kép cho DB đi thẳng theo thứ tự sắp xếp và so mốc cặp (createdAt, id), không sort toàn bộ; index chỉ trên created_at không định vị được phần tử đồng hạng và vẫn phải sort/skip',
    'Phải tạo hai index riêng cho created_at và id rồi ghép, thay vì một index kép'
  ],
  answer: 2,
  explain: '**Đáp án: 2.** Index kép (created_at DESC, id DESC) khớp cả ORDER BY và điều kiện range trên cặp; DB quét index theo thứ tự, dừng sau 20 dòng, không sort. Index chỉ trên created_at: khi nhiều bản ghi cùng createdAt, thứ tự giữa chúng không do index quyết định (cần sort hoặc đọc thêm), và không có điều kiện id để nhảy chính xác; DB có thể phải sort/skip. Hai index riêng không ghép được thành một quét theo thứ tự cặp hiệu quả.\n\nVì sao các đáp án khác sai: **0** sai vì LIMIT không bỏ qua công việc tìm/định vị và sort; **1** sai vì 20 dòng vẫn phải tìm đúng vị trí, không index thì full scan + sort; **3** sai vì index riêng không cung cấp thứ tự tổ hợp, DB có thể merge sort nhưng không hiệu quả bằng một index khớp. Index trên cặp cũng giúp cursor tránh kiểu OFFSET: DB đi thẳng tới mốc thay vì quét bỏ. Nếu query có điều kiện lọc khác (ví dụ tenant), cần cân nhắc index bắt đầu bằng cột lọc rồi mới tới (createdAt, id).'
},
{
  id: 'step-api-048',
  lesson: 'lesson-api-017',
  heading: 'Đồng hồ giả: tại sao không dùng đồng hồ hệ thống',
  type: 'tapline',
  prompt: 'Test dùng Thread.sleep(1000) để chờ token bucket nạp 1 token thay vì advance(1000) trên đồng hồ giả; chạm dòng gốc rễ (đánh số từ 1).',
  code: 'class TokenBucketTest {\n    @Test\n    void refillIsDeterministic() {\n        FakeClock clock = new FakeClock(0);\n        TokenBucket bucket = new TokenBucket(5, 1, clock);\n        bucket.tryConsume(0);\n        bucket.tryConsume(0);\n        Thread.sleep(1000);          // chờ xô nạp 1 token\n        assertEquals(4, bucket.tokens());\n    }\n}',
  bad: [8],
  explain: '**Dòng 8 là gốc rễ:** {{Thread.sleep(1000)}} chờ đồng hồ thật. Test chậm thêm khoảng 1 giây, kết quả phụ thuộc scheduler/CI (nếu refill diễn ra sớm/muộn hơn nửa giây thì assertion flaky), và nó không kiểm tra logic advance. Đúng là gọi {{clock.advance(1000)}} trên FakeClock đã truyền vào bucket, rồi assert 4 (5 - 2 đã tiêu + 1 nạp).\n\nCác dòng khác đúng: constructor nhận clock; hai consume đầu để lại 3 token; assert sau khi nạp. Nếu TokenBucket vẫn gọi System.currentTimeMillis bên trong, advance không có tác dụng -> phải inject clock xuyên suốt; đừng dùng Thread.sleep trong unit test cho logic thời gian. Cũng nên test biên 0ms/1000ms và refill vượt capacity để bắt lỗi clamp.'
},
{
  id: 'step-api-049',
  lesson: 'lesson-api-017',
  heading: 'Header trả về',
  type: 'blank',
  prompt: 'Điền tên header bắt buộc khi phản hồi 429 để client biết phải đợi bao lâu (tên header không phân biệt hoa thường).',
  code: 'headers.put("X-RateLimit-Limit", String.valueOf(bucket.capacity));\nheaders.put("X-RateLimit-Remaining", String.valueOf(bucket.tokensAfter));\nheaders.put("X-RateLimit-Reset", String.valueOf(bucket.retryAfterMillis(now)));\nheaders.put(___, String.valueOf(retryAfterMillis));',
  blanks: [['Retry-After', 'retry-after']],
  explain: '**Đáp án: Retry-After** (tên header không phân biệt hoa/thường, nên retry-after cũng chấp nhận). 429 là "đang bận/quá hạn mức"; Retry-After nói chờ bao lâu: theo HTTP là delta-seconds hoặc HTTP-date. Nếu server tính bằng mili-giây (ví dụ retryAfterMillis) thì phải chia 1000 và làm tròn lên trước khi đặt header, tránh client đợi thiếu.\n\nVì sao cần: thiếu header này, client thường retry ngay hoặc đoán backoff, tạo retry storm và làm tải backend tăng thay vì giảm. X-RateLimit-* là thông tin trạng thái hạn mức (dung lượng, còn lại, mốc reset), hữu ích để client tự điều tiết trước khi 429; Retry-After là hướng dẫn chờ riêng khi bị từ chối. Option 1 sai vì thiếu trạng thái; option 2 sai vì Remaining là còn lại, không phải đã dùng; option 3 sai vì 429 không nói thời gian chờ.'
},
{
  id: 'step-api-050',
  lesson: 'lesson-api-017',
  heading: 'Ví dụ đời thực',
  type: 'predict',
  prompt: 'Tenant Free có capacity 10 và refill 1 token/giây, xô đầy. Trong 1 giây client gửi 50 request. Kết quả đúng theo bài học là gì?',
  options: [
    '50 request đều pass vì xô nạp liên tục trong 1 giây',
    'Tất cả 50 request bị 429 vì capacity 10 nhỏ hơn 50',
    '10 request pass, 40 request bị treo chờ đến khi xô đủ 50 token',
    '10 request đầu pass nhờ burst; 40 request sau nhận 429 kèm Retry-After 1000 (1 giây); sau 1 giây xô nạp 1 token nên request tiếp theo pass'
  ],
  answer: 3,
  explain: '**Đáp án: 3.** Token bucket cho burst tới capacity (10) và nạp 1 token/giây; sau 10 request xô cạn, 40 request sau bị 429 kèm Retry-After 1000 (1 giây); sau 1 giây nạp 1 token nên request tiếp theo pass. Không queue/giữ request: rate limit từ chối ngay, nếu Thread.sleep trong request thread sẽ chiếm thread Tomcat (200 thread x 1 giây có thể nghẽn toàn bộ).\n\nVì sao các đáp án khác sai: **0** sai vì refill 1 token/giây không đủ cho 50 trong 1 giây và capacity chặn tích lũy; **1** sai vì burst chỉ 10, không phải tất cả; **2** sai vì rate limit từ chối kèm Retry-After chứ không giữ request chờ đủ 50 token. Đây là lý do phải trả Retry-After đúng và client phải tôn trọng nó, thay vì tự retry ngay.'
},
{
  id: 'step-api-051',
  lesson: 'lesson-api-018',
  heading: 'Hoạt động hai chiều',
  type: 'order',
  prompt: 'Danh sách đã sort giảm dần theo (createdAt, id). Cài phân trang hai chiều: trang tiếp lấy bản ghi cũ hơn mốc, trang trước lấy bản ghi mới hơn, và đặt next/prev cursor chỉ khi trang đầy. Sắp xếp các bước đúng.',
  lines: [
    'Sắp xếp giảm dần theo (createdAt DESC, id DESC) để thứ tự ổn định khi nhiều bản ghi cùng createdAt',
    'Trang tiếp (forward): chọn bản ghi có (createdAt, id) nhỏ hơn mốc cursor, LIMIT size',
    'Trang trước (backward): chọn bản ghi có (createdAt, id) lớn hơn mốc cursor, LIMIT size',
    'nextCursor/prevCursor chỉ đặt khi trang đầy (out.size() == size), bằng mã hoá bản ghi cuối trang; nếu không thì null',
    'Trang đầu trả prevCursor null và trang cuối trả nextCursor null để client dừng đúng chỗ'
  ],
  explain: '**Thứ tự đúng:** sắp xếp ổn định trước để tie-breaker (id) có ý nghĩa; trang tiếp dùng điều kiện nhỏ hơn mốc (bỏ qua bản ghi tại mốc vì nó đã thuộc trang trước); trang trước dùng điều kiện lớn hơn mốc (bỏ qua bản ghi tại mốc vì nó đã thuộc trang sau); chỉ đặt cursor khi trang đầy để tránh lặp vô hạn; null ở hai biên để client dừng.\n\nVì sao thứ tự khác sai: dùng < cho cả hai hướng thì trang trước rỗng; dùng > cho trang tiếp thì lặp/skip; gán cursor luôn thì trang cuối vẫn trả nextCursor và client lặp; thiếu tie-breaker id thì nhiều bản ghi cùng createdAt bị lặp/bỏ sót; dùng offset thì lệch khi có bản ghi chen giữa. Lưu ý bản ghi tại mốc thuộc trang đã xem, nên cả hai hướng bỏ qua nó; cursor mới là bản ghi cuối trang vừa trả (ngược lại mốc cũ), nên lần bấm tiếp không lặp.'
},
{
  id: 'step-api-052',
  lesson: 'lesson-api-018',
  heading: 'Cài CursorPager trong Java thuần',
  type: 'tapline',
  prompt: 'Code gán nextCursor cho mọi trang kể cả trang chưa đầy, nên client lặp vô hạn; chạm dòng gốc rễ (đánh số từ 1).',
  code: 'static PageResult page(List<Item> sorted, String cursor, boolean forward, int size) {\n    List<Item> out = new ArrayList<>();\n    for (Item it : sorted) {\n        if (matches(it, cursor, forward)) {\n            out.add(it);\n            if (out.size() == size) break;\n        }\n    }\n    String next = encodeLast(out);\n    String prev = cursor;\n    return new PageResult(out, next, prev);\n}',
  bad: [9],
  explain: '**Dòng 9 là gốc rễ:** {{String next = encodeLast(out);}} không kiểm tra trang đầy. Phải là {{out.size() == size ? encodeLast(out) : null}}; {{prev}} cũng phải điều kiện: forward thì {{prev = cursor}} (mốc cũ là biên lùi), backward thì {{prev = out.size() == size ? encodeLast(out) : null}}. Nếu next luôn có giá trị, client gọi tiếp với cursor trỏ bản ghi cuối vừa trả; server trả trang kế (có thể rỗng/ngắn) và client có thể lặp/tốn request, không dừng đúng.\n\nCác dòng khác đúng: matches() chọn hướng, break khi đủ size, return gói kết quả. Cách sửa: gán next/prev theo {{out.size() == size}}, đảm bảo null ở trang đầu/cuối; test case trang vừa đủ size, trang thiếu 1 phần tử và trang cuối. Ngoài ra đừng để next trỏ sang bản ghi đã xem; cursor là ranh giới, và nên kiểm tra cả forward/backward để không dùng điều kiện < cho cả hai hướng.'
},
{
  id: 'step-api-053',
  lesson: 'lesson-api-018',
  heading: 'Lỗi hay gặp',
  type: 'predict',
  prompt: 'Trang đầu trả prevCursor = null. Client vẫn hiển thị nút "Trang trước" và gọi API với prevCursor = null. Cách đúng là gì?',
  options: [
    'Gửi prevCursor rỗng để server tự suy ra trang đầu',
    'Ẩn/disable nút Trang trước ở trang đầu; prevCursor null là biên (không có trang trước), không phải lỗi, và request với null nên được coi là trang đầu',
    'Server phải trả 500 vì prevCursor null',
    'Client tự nhảy sang trang cuối để bù cho việc không có trang trước'
  ],
  answer: 1,
  explain: '**Đáp án: 1.** prevCursor null nghĩa là không có trang trước (đã ở trang đầu/đầu danh sách); UI nên ẩn hoặc disable nút, API nên coi null là trang đầu chứ không phải lỗi. Gửi prevCursor rỗng cũng có thể được chấp nhận nếu server parse rỗng như trang đầu, nhưng không cần thiết; 500 sai vì null là hợp lệ; nhảy sang trang cuối sai và có thể bỏ sót.\n\nĐồng nhất với nextCursor null ở trang cuối: client dừng khi null, không gọi thêm. Lỗi hay gặp là xử lý null như lỗi mạng hoặc gọi API với cursor rỗng rồi hiểu lầm là lỗi server; nên ghi rõ contract trong tài liệu (null = không có trang kia) và test cả hai biên. Nếu trang đầu vẫn có dữ liệu, prevCursor null không có nghĩa danh sách rỗng.'
},
{
  id: 'step-api-054',
  lesson: 'lesson-api-019',
  heading: 'Nhiều khách độc lập',
  type: 'order',
  prompt: 'Rate limiter phải cho mỗi clientId một bucket riêng và khách không ảnh hưởng nhau. Sắp xếp các bước đúng.',
  lines: [
    'Lưu bảng ConcurrentHashMap<String, List<TokenBucket>> từ clientId (API key/tenant) tới các bucket của khách đó',
    'Với clientId mới, tạo danh sách bucket theo chính sách gói và đưa vào bảng bằng computeIfAbsent để chỉ một bucket được tạo',
    'Với mỗi bucket của khách, nạp token theo thời gian và thử consume 1 token (hoặc cost)',
    'Chỉ cho qua khi tất cả bucket của khách đều consume được; nếu một bucket từ chối thì dừng và hoàn tiền bucket đã tiêu',
    'Khách khác dùng bucket của mình, nên spam của khách A không làm khách B bị 429; bucket không dùng được dọn theo TTL/LRU'
  ],
  explain: '**Thứ tự đúng:** khoá theo clientId để mỗi khách một tập bucket; tạo bucket một lần nguyên tử bằng computeIfAbsent; consume từng bucket và nạp token theo thời gian; chỉ qua khi tất cả đủ, từ chối thì hoàn tiền các bucket đã tiêu (giới hạn capacity); dọn bucket không dùng để không phình memory.\n\nVì sao thứ tự khác sai: dùng một bucket chung thì khách A spam làm khách B bị 429 (noisy neighbour); tạo bucket mỗi request mà không map thì map phình/race; kiểm tra tất cả trước khi consume thì không có trạng thái để hoàn tiền và có read/write race; không clamp refund thì tạo token từ không; không dọn thì memory leak. Lưu ý computeIfAbsent atomic theo key nhưng cập nhật bên trong bucket vẫn cần synchronized/atomic; với nhiều instance phải đặt bucket ở Redis/gateway (Lua script) chứ không phải map trong JVM.'
},
{
  id: 'step-api-055',
  lesson: 'lesson-api-019',
  heading: 'Ví dụ đời thực',
  type: 'predict',
  prompt: 'Hệ thống có 10 gateway instance, mỗi instance tự giới hạn 100 request/phút cho một partner. Partner gửi 150 request liên tiếp. Kết quả đúng là gì?',
  options: [
    'Hạn mức thực tế khoảng 1000/phút (10 instance x 100), nên 150 request có thể pass ở burst tùy capacity; hạn mức cục bộ không bảo vệ đúng cam kết',
    'Đúng 100/phút vì tất cả instance cộng lại và chia đều',
    'Mọi request bị 429 vì mỗi instance chỉ 100',
    'Partner bị khóa vĩnh viễn sau 150 request'
  ],
  answer: 0,
  explain: '**Đáp án: 0.** Mỗi instance có bộ đếm riêng 100/phút, nên tổng cục bộ khoảng 1000/phút; 150 request liên tiếp có thể pass nếu phân tán qua instance và đủ capacity, nhưng rate trung bình vẫn bị giới hạn bởi mỗi instance. Hạn mức cục bộ không bảo vệ cam kết đa instance và thay đổi khi autoscaling.\n\nVì sao các đáp án khác sai: **1** sai vì không có tổng hợp/chia đều; mỗi instance vẫn 100/phút, partner có thể gửi quá 100 cho một instance; **2** sai vì mỗi instance bucket riêng, không phải tất cả 429; **3** sai vì 429 kèm Retry-After, không phải khóa vĩnh viễn. Cách đúng: bucket chung ở Redis + Lua script đọc-tính-ghi nguyên tử (hoặc API gateway) theo client/tenant, và trả 429 + Retry-After để client backoff. Đây cũng là ví dụ noisy neighbor: một client chiếm tài nguyên ở một instance không được lan sang instance khác nếu có bộ đếm chung.'
},
{
  id: 'step-api-056',
  lesson: 'lesson-api-020',
  heading: 'CursorPager: phan trang truoc va sau',
  type: 'predict',
  prompt: 'Trang 2 được lấy bằng cursor trỏ sau bản ghi B. Trang 1 là trang trước và chứa B. Nếu client bấm "Trang trước" từ trang 2 với cùng cursor, trang trước có lặp lại B không?',
  options: [
    'Có, vì cursor dùng chung cho cả hai hướng nên B xuất hiện ở cả hai trang',
    'Trang trước rỗng vì B là bản ghi mới nhất',
    'Không lặp B: cursor là ranh giới, trang trước lấy bản ghi mới hơn mốc (và mốc B đã thuộc trang 1), nên B chỉ ở trang 1',
    'Phải dùng offset để trùng B'
  ],
  answer: 2,
  explain: '**Đáp án: 2.** Cursor là ranh giới, không phải membership. Trang 2 lấy bằng cursor sau B (forward dùng (createdAt,id) < B), nên B không thuộc trang 2 và đã thuộc trang 1. Bấm "Trang trước" với cùng cursor dùng điều kiện > B, cũng bỏ B, nên trang trước không lặp B; muốn thấy B thì quay lại trang 1. Hai hướng dùng cùng mốc nhưng điều kiện đối nhau, không phải cùng bộ kết quả.\n\nVì sao các đáp án khác sai: **0** sai vì cùng cursor không có nghĩa cùng bộ bản ghi; **1** sai vì trang trước có bản ghi mới hơn mốc (và B thuộc trang 1, không phải trang trước); **3** sai vì không cần offset, và offset lại dễ lệch khi có bản ghi chen. Cần test cả forward sau cursor và backward sau cùng cursor để đảm bảo bản ghi ranh giới chỉ xuất hiện một lần.'
},
{
  id: 'step-api-057',
  lesson: 'lesson-api-020',
  heading: 'CursorCodec: ma hoa va ky HMAC',
  type: 'blank',
  prompt: 'Điền số phần tử sau khi split theo "|" để đủ id, createdAt và chữ ký HMAC.',
  code: 'String raw = new String(Base64.getUrlDecoder().decode(cursor), StandardCharsets.UTF_8);\nString[] parts = raw.split("[|]", -1);\nif (parts.length != ___) throw new IllegalArgumentException("dang sai");\nlong id = Long.parseLong(parts[0]);\nlong createdAt = Long.parseLong(parts[1]);\nString sig = parts[2];',
  blanks: [['3']],
  explain: '**Đáp án: 3.** Cursor dạng "id|createdAt|signature": sau Base64 decode và split theo "|" phải có đúng 3 phần: id, createdAt, chữ ký HMAC-SHA256 (base64url). Nếu parts.length != 3 -> cursor hỏng/sai định dạng/bị cắt -> 400 (hoặc 403 nếu đã ký), không parse tiếp. split("[|]", -1) giữ phần tử rỗng ở cuối để phát hiện signature thiếu.\n\nSau đó parse id/createdAt, tính lại HMAC trên "id|createdAt" và so sánh constant-time (MessageDigest.isEqual); không khớp -> từ chối. Base64 không phải mã hoá bí mật: client đọc được id/createdAt; HMAC mới chống sửa. Lỗi hay gặp: split không có -1 (mất phần rỗng), so sánh chuỗi thường (timing), verify sau khi dùng giá trị, hoặc chỉ encode không ký. Cũng nên validate id/createdAt không âm và giới hạn trước khi query.'
},
{
  id: 'step-api-058',
  lesson: 'lesson-api-020',
  heading: 'Tra loi mau khi phong vien',
  type: 'order',
  prompt: 'Chuẩn bị câu trả lời phỏng vấn 60-90 giây về cursor phân trang. Sắp xếp các điểm nên nêu theo đúng thứ tự tự nhiên (cơ chế -> triển khai -> bảo mật -> hợp đồng API -> trade-off).',
  lines: [
    'Nêu ngay: cursor bám theo giá trị (createdAt, id) thay vì OFFSET, nên không trùng/sót khi có bản ghi mới',
    'Nêu index kép (created_at DESC, id DESC) để DB nhảy thẳng tới mốc, không sort toàn bộ bảng',
    'Nêu cursor là Base64 URL-safe và có thể ký HMAC nếu client cần chống sửa; Base64 không phải mã hoá bí mật',
    'Nêu nextCursor/prevCursor chỉ đặt khi trang đầy và null ở biên, để client dừng đúng chỗ',
    'Nêu trade-off: không nhảy tới trang N tuỳ ý; offset chỉ cho màn hình admin với dữ liệu nhỏ/ít biến động'
  ],
  explain: '**Thứ tự đúng:** mở bằng cơ chế (cursor là giá trị, không phải vị trí) vì đây là câu trả lời cốt lõi; sau đó triển khai (index khớp ORDER BY/range) để giải thích tốc độ; bảo mật (Base64 chỉ encoding, HMAC nếu cần) để không nói sai Base64 là mã hoá; hợp đồng API (next/prev null ở biên) để nói cách client dùng; cuối là trade-off (không nhảy trang, offset cho admin) để thể hiện cân nhắc.\n\nVì sao thứ tự khác sai: bắt đầu bằng trade-off thì mất ý định chính và nghe như né câu hỏi; nêu HMAC trước khi giải thích cursor/value thì người nghe chưa hiểu vì sao cần ký; chỉ nói "dùng cursor" mà không có index thì không giải thích được tại sao nhanh; không nhắc null biên thì dễ bị hỏi về vòng lặp vô hạn. Nêu được bốn ý là giá trị mốc, index, mã hoá/ký và null biên là đủ nền tảng; mở bằng **Tóm tắt:** và kết bằng một ví dụ đời thực nếu còn thời gian.'
},
);
