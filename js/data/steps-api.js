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
}
);
