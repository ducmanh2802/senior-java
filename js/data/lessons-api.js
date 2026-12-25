/* Bài học track "api": HTTP & REST nền tảng. Schema & markup: AGENTS.md mục 12. */
(window.LESSONS = window.LESSONS || []).push(
{
  id: 'lesson-api-001',
  track: 'api',
  order: 1,
  title: 'HTTP từ bên trong: method an toàn, status code và header',
  level: 'mid',
  minutes: 25,
  goals: [
    'Đọc được một HTTP message thô và phân biệt phần đầu với body',
    'Phân biệt **safe** với **idempotent** và biết method nào dùng cho việc gì',
    'Chọn đúng status code cho từng tình huống và giải thích được vì sao',
    'Hiểu {{Content-Type}}, {{Cache-Control}}, {{ETag}} ảnh hưởng gì tới client và proxy',
  ],
  body: `### Một HTTP message gồm hai phần
Với HTTP/1.1, mọi request hay response đều là **text có cấu trúc**, truyền trên TCP dưới dạng byte (HTTP/2 và HTTP/3 mã hoá nhị phân nhưng giữ nguyên ý nghĩa: method, status, header, body). Phần đầu (head) gồm **request line** (hoặc status line) và các **header**, mỗi header một dòng dạng {{Tên: giá trị}}; sau đó là **một dòng trống**, rồi tới **body**. Dòng trống chính là ranh giới: mọi thứ sau nó thuộc về body, kể cả khi body rỗng.

~~~flow
title: Một HTTP message gồm những phần nào
dir: TB
m[Request hoặc response] -> l1[Dòng đầu: method, URI hoặc status]
l1 -> hd[Các header: mỗi header một dòng]
hd -> sep[Dòng trống: ranh giới duy nhất]
sep -> bd[Body: dữ liệu nằm sau dòng trống]
bd -> ln{Độ dài body đã biết trước?}
ln -> cl[Content-Length: đúng số byte]: có
ln -> ck[Transfer-Encoding: chunked]: không
~~~
Mọi thứ trước dòng trống là metadata để đọc đường dẫn; mọi thứ sau dòng trống đều là body, kể cả khi body rỗng.

~~~text
POST /accounts/42/transactions HTTP/1.1
Host: api.bank.vn
Content-Type: application/json
Content-Length: 29

{"amount":100000,"ccy":"VND"}
~~~

Bốn điểm dễ sai khi tự đọc message:
- Chuẩn (RFC 9112) quy định kết thúc dòng là {{CRLF}}, tức hai ký tự {{\\r\\n}} (carriage return + line feed). RFC 9112 cho phép bên nhận chấp nhận cả {{LF}} trần ({{\\n}}), và parser thực tế thường làm vậy; khi tự viết, hãy tách phần đầu theo {{CRLF CRLF}}, nếu không thấy mới thử {{LF LF}}.
- **Không được trim body.** Body có thể bắt đầu hoặc kết thúc bằng khoảng trắng, thậm chí chứa dòng trống. Body là dữ liệu nhị phân đối với HTTP; chỉ header mới được chuẩn hoá.
- Tên header **không phân biệt hoa thường** ({{Content-Type}} và {{content-type}} là một); giá trị thì **phân biệt**, trừ khi chuẩn riêng định nghĩa ngược lại. Nên {{X-Trace: Abc}} khác {{X-Trace: abc}}, nhưng type/subtype trong {{Content-Type}} là ngoại lệ: {{application/JSON}} vẫn chỉ đúng một media type. Tên header không được chứa khoảng trắng; giá trị được cắt khoảng trắng hai đầu.
- Header trùng tên: chuẩn chỉ cho phép lặp với header dạng **danh sách** (ví dụ {{Accept}}, {{Cache-Control}}), và khi đó các dòng tương đương một dòng gộp bằng dấu phẩy ({{Accept: a}} + {{Accept: b}} = {{Accept: a, b}}). {{Set-Cookie}} là ngoại lệ: phải giữ riêng từng dòng vì giá trị cookie có thể chứa dấu phẩy. Trong bài tập, quy ước giá trị sau ghi đè giá trị trước cho đơn giản.

Độ dài body do {{Content-Length}} khai báo, hoặc dùng {{Transfer-Encoding: chunked}} khi chưa biết trước. Nếu server nhận **cả hai** header này thì đó là dấu hiệu tấn công **request smuggling** (proxy phía trước hiểu độ dài theo một header, backend hiểu theo header kia, nên phần dư bị coi là request thứ hai do kẻ tấn công cài vào). RFC 9112 quy định: {{Transfer-Encoding}} được ưu tiên và {{Content-Length}} bị bỏ qua; server **được phép** từ chối hẳn (400), và nếu vẫn xử lý thì phải **đóng kết nối** sau response. Cách an toàn nhất trên production là từ chối.

### Method: safe, idempotent và hệ quả
- **Safe** (an toàn): theo ngữ nghĩa, method chỉ **đọc**; client không yêu cầu thay đổi trạng thái server. Vì vậy trình duyệt được prefetch link, crawler được gọi tuỳ ý. (Server vẫn có thể ghi log hay tăng bộ đếm, nhưng client không chịu trách nhiệm cho các tác dụng phụ đó.)
- **Idempotent** (bất biến với lặp): gọi một lần hay nhiều lần với cùng dữ liệu thì **trạng thái cuối** như nhau. Lưu ý: response có thể khác nhau giữa các lần gọi, HTTP không bắt response phải giống nhau.
- **Cacheable**: response có thể được cache. Trên thực tế chỉ GET và HEAD được cache; POST về lý thuyết cacheable khi có header tường minh nhưng gần như không cache nào hỗ trợ.

| Method | Safe | Idempotent | Thường dùng |
|---|---|---|---|
| GET | có | có | đọc tài nguyên; request không cần body |
| HEAD | có | có | như GET nhưng chỉ lấy header |
| OPTIONS | có | có | xem method được phép, CORS preflight |
| PUT | không | có | ghi đè toàn bộ tài nguyên tại một URI |
| DELETE | không | có | xoá tài nguyên |
| POST | không | **không** | tạo mới, hành động không tự nhiên idempotent |
| PATCH | không | thường không | sửa một phần; có thể idempotent nếu phép sửa là gán |

Ví dụ ngân hàng: {{PUT /accounts/42/beneficiary}} với body đầy đủ là idempotent — gửi lại 5 lần vẫn ra cùng một beneficiary. {{POST /payments}} thì không: mỗi lần gửi là một lệnh trừ tiền mới. Vì vậy khi mạng timeout sau {{POST}}, client **không được** tự retry mù; phải dùng idempotency key (bài 3 của track này).

Một chi tiết hay bị hỏi: DELETE idempotent nhưng lần thứ hai có thể trả 404. Trạng thái "tài nguyên không còn" vẫn giữ nguyên, nên method vẫn idempotent; chỉ response khác mà thôi.

### Status code: hợp đồng giữa server và client
Status code không phải trang trí. Client, load balancer, SDK và hệ thống alert đều ra quyết định dựa trên **nhóm** 2xx/4xx/5xx. Trả {{200}} kèm {{"success": false}} là lỗi thiết kế: retry tự động sẽ không chạy, dashboard không thấy lỗi, SDK không bắt được exception.

| Code | Khi nào |
|---|---|
| 200 OK | đọc hoặc cập nhật thành công, có body |
| 201 Created | tạo thành công, kèm {{Location}} trỏ tới tài nguyên mới |
| 202 Accepted | đã nhận việc, xử lý bất đồng bộ, trả về nơi theo dõi |
| 204 No Content | thành công, không có body (DELETE, PUT ghi đè) |
| 304 Not Modified | client gửi {{If-None-Match}} khớp {{ETag}} (hoặc {{If-Modified-Since}}), không có body; client dùng lại bản đã cache |
| 400 Bad Request | message sai cú pháp, JSON hỏng, thiếu header bắt buộc |
| 401 Unauthorized | thiếu hoặc sai thông tin xác thực; kèm {{WWW-Authenticate}} |
| 403 Forbidden | đã xác thực nhưng không có quyền |
| 404 Not Found | không có tài nguyên tại URI đó |
| 405 Method Not Allowed | URI tồn tại nhưng method không hỗ trợ; **bắt buộc** kèm header {{Allow}} |
| 409 Conflict | xung đột trạng thái, ví dụ tạo trùng mã tài khoản |
| 412 Precondition Failed | {{If-Match}} không khớp, chống lost update |
| 422 Unprocessable Content | cú pháp đúng nhưng ngữ nghĩa sai, ví dụ số tiền âm |
| 429 Too Many Requests | vượt rate limit; kèm {{Retry-After}} |
| 500 Internal Server Error | lỗi không lường trước, không lộ chi tiết nội bộ |
| 502 / 503 / 504 | gateway nhận phản hồi hỏng / service quá tải / gateway timeout |

Phân biệt 401 và 403 là câu hỏi kinh điển. 401 nghĩa là "bạn là ai?" chưa trả lời được; 403 nghĩa là "biết bạn là ai rồi, nhưng bạn không được làm việc này". Không dùng 401 cho user đã đăng nhập nhưng thiếu role.

### Header định hình cách dữ liệu được hiểu
- {{Content-Type}} mô tả **định dạng body đang gửi**; {{Accept}} mô tả **định dạng client muốn nhận**. Thiếu {{Content-Type}} thì server phải đoán — đừng để server đoán.
- {{Content-Type: application/json; charset=utf-8}}: RFC 8259 **không** định nghĩa charset cho {{application/json}} vì JSON mặc định đã là UTF-8; ghi thêm {{charset=utf-8}} không phải bắt buộc nhưng vô hại và giúp vài client cũ khỏi đoán sai.
- {{Content-Length}} vs {{Transfer-Encoding: chunked}} đã nói ở trên; không gửi cả hai.
- {{Cache-Control}} quyết định ai được cache và bao lâu. {{public}} cho phép cả proxy dùng chung; {{private}} chỉ cho cache riêng của client (trình duyệt) lưu; {{no-store}} cấm **mọi** cache lưu response (cả RAM lẫn đĩa); {{no-cache}} thì ngược với tên gọi: vẫn được lưu nhưng phải hỏi lại server (revalidate) trước mỗi lần dùng; {{max-age}} tính bằng giây; {{s-maxage}} dành cho proxy dùng chung; {{stale-while-revalidate}} cho phép trả bản cũ trong lúc làm mới.
- {{ETag}} là dấu vân tay của phiên bản tài nguyên. Client gửi lại trong {{If-None-Match}} để nhận 304 (tiết kiệm băng thông), hoặc trong {{If-Match}} để chống ghi đè (nhận 412 nếu đã có người sửa trước).
- {{Vary}} cho cache biết response thay đổi theo header nào; thiếu {{Vary: Accept-Encoding}} có thể khiến proxy trả bản gzip cho client không hỗ trợ.

Với dữ liệu ngân hàng như số dư hay lịch sử giao dịch, mặc định nên là {{Cache-Control: no-store}} (nhiều team ghi thêm {{private}} cho chắc với cache cũ) và chỉ mở cache cho dữ liệu tham chiếu ít đổi (danh mục chi nhánh, tỉ giá có TTL ngắn). Một cấu hình cache sai ở đây không chỉ làm chậm; nó còn có thể để lộ dữ liệu của người này cho người khác qua proxy dùng chung.

### Liên hệ phỏng vấn
Interviewer thường đi từ "phân biệt PUT và POST" tới "vì sao DELETE idempotent mà vẫn trả 404", rồi hỏi tình huống thật: mobile retry sau timeout, CDN cache nhầm response có Authorization, gateway trả 504 trong khi backend vẫn đang xử lý. Trả lời tốt là gắn mỗi khái niệm với một quyết định vận hành: có được retry không, cache ở đâu, client phân biệt lỗi tạm thời với lỗi vĩnh viễn thế nào.`,
  exercises: [
    {
      title: 'Tự viết parser cho HTTP request thô',
      prompt: `Cho một HTTP request dưới dạng chuỗi thô. Hãy viết {{HttpParser.parse(raw)}} trả về {{HttpRequest}} gồm:
- {{method}}: token đầu tiên của request line, giữ nguyên như đã gửi.
- {{path}}: request target (phần thứ hai), **giữ cả query string**, ví dụ {{/accounts?limit=20}}.
- {{headers}}: map với **tên header viết thường**, giá trị đã trim khoảng trắng hai đầu. Header trùng tên thì giá trị sau thắng. Bỏ qua dòng header không có dấu hai chấm.
- {{body}}: toàn bộ phần sau dòng trống đầu tiên, **không trim**. Không có dòng trống thì body là chuỗi rỗng.

Chấp nhận cả kết thúc dòng {{CRLF}} và {{LF}}. Chỉ cần xử lý request hợp lệ; không cần validate {{Content-Length}}.`,
      starter: `record HttpRequest(String method, String path, Map<String, String> headers, String body) {}

class HttpParser {
    static HttpRequest parse(String raw) {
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
        check("parses request line and body", () -> {
            String raw = "POST /accounts/42/transactions HTTP/1.1\\r\\n"
                + "Host: api.bank.vn\\r\\n"
                + "Content-Type: application/json\\r\\n"
                + "Content-Length: 18\\r\\n"
                + "\\r\\n"
                + "amount=100&ccy=VND";
            HttpRequest r = HttpParser.parse(raw);
            eq("POST", r.method());
            eq("/accounts/42/transactions", r.path());
            eq("amount=100&ccy=VND", r.body());
        });
        check("header names are case-insensitive", () -> {
            String raw = "GET /health HTTP/1.1\\r\\nContent-Type: application/json\\r\\nX-Trace:  abc:def  \\r\\n\\r\\n";
            HttpRequest r = HttpParser.parse(raw);
            eq("application/json", r.headers().get("content-type"));
            eq("abc:def", r.headers().get("x-trace"));
            eq("", r.body());
        });
        check("accepts LF only and keeps query", () -> {
            String raw = "GET /accounts?limit=20&page=2 HTTP/1.1\\nHost: localhost\\n\\n";
            HttpRequest r = HttpParser.parse(raw);
            eq("GET", r.method());
            eq("/accounts?limit=20&page=2", r.path());
            eq("localhost", r.headers().get("host"));
            eq("", r.body());
        });
        check("body is not trimmed and keeps blank lines", () -> {
            String raw = "PUT /notes/1 HTTP/1.1\\r\\n\\r\\n  line1\\r\\n\\r\\nline3  ";
            HttpRequest r = HttpParser.parse(raw);
            eq("  line1\\r\\n\\r\\nline3  ", r.body());
        });
        check("duplicate header: last one wins", () -> {
            String raw = "GET /x HTTP/1.1\\r\\nX-Env: dev\\r\\nX-Env: prod\\r\\n\\r\\n";
            eq("prod", HttpParser.parse(raw).headers().get("x-env"));
        });
        check("request without body separator", () -> {
            HttpRequest r = HttpParser.parse("GET /ping HTTP/1.1\\r\\nHost: a");
            eq("GET", r.method());
            eq("/ping", r.path());
            eq("a", r.headers().get("host"));
            eq("", r.body());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record HttpRequest(String method, String path, Map<String, String> headers, String body) {}

class HttpParser {
    static HttpRequest parse(String raw) {
        int sep = raw.indexOf("\\r\\n\\r\\n");
        int sepLen = 4;
        if (sep < 0) {                       // client chi gui LF
            sep = raw.indexOf("\\n\\n");
            sepLen = 2;
        }
        String head = sep < 0 ? raw : raw.substring(0, sep);
        String body = sep < 0 ? "" : raw.substring(sep + sepLen);

        String[] lines = head.replace("\\r\\n", "\\n").split("\\n", -1);
        String[] start = lines[0].trim().split(" ", 3);
        Map<String, String> headers = new LinkedHashMap<>();
        for (int i = 1; i < lines.length; i++) {
            String line = lines[i];
            int colon = line.indexOf(':');
            if (colon <= 0) continue;        // dong rong hoac header hong
            String name = line.substring(0, colon).trim().toLowerCase(Locale.ROOT);
            headers.put(name, line.substring(colon + 1).trim());
        }
        return new HttpRequest(start[0], start[1], headers, body);
    }
}`,
      hints: [
        'Tìm dòng trống đầu tiên bằng {{indexOf}} của bốn ký tự {{CRLF CRLF}}; không thấy thì thử hai ký tự {{LF LF}}.',
        'Phần đầu tách theo dòng, dòng 0 là request line (tách theo dấu cách, giới hạn 3 phần), các dòng sau tách tại dấu hai chấm **đầu tiên**.',
        'Đừng gọi {{trim()}} trên body; chỉ trim tên và giá trị header.',
      ],
      explain: `Điểm mấu chốt là **ranh giới head/body** và **không đụng vào body**. Nếu dùng {{split(":")}} không giới hạn, giá trị {{abc:def}} sẽ bị cắt sai; phải dùng {{indexOf(':')}} hoặc {{split(":", 2)}}. Thứ tự tìm separator rất quan trọng: chuỗi {{"\\r\\n\\r\\n"}} **không** chứa {{"\\n\\n"}} (giữa hai ký tự {{\\n}} có một {{\\r}}). Nên nếu tìm {{"\\n\\n"}} trước trên request CRLF, bạn hoặc không thấy ranh giới thật, hoặc tệ hơn là khớp nhầm một {{"\\n\\n"}} nằm sâu trong body và cắt sai cả message.

Lỗi hay gặp khác: dùng {{trim()}} cho cả message làm mất khoảng trắng đầu/cuối của body; không đưa tên header về chữ thường nên tra {{"content-type"}} không thấy khi client gửi {{Content-Type}}; và tách request line bằng {{split(" ")}} không giới hạn rồi lấy sai phần tử. Lưu ý {{String.split}} mặc định bỏ các chuỗi rỗng ở cuối mảng; truyền {{-1}} nếu cần giữ. Trong production, parser thật còn phải giới hạn kích thước header (chống tấn công gửi header khổng lồ làm cạn bộ nhớ), từ chối {{obs-fold}} (giá trị header kéo sang dòng sau bằng cách thụt đầu dòng, đã bị RFC 9112 loại bỏ), và xử lý đúng {{Content-Length}} / {{Transfer-Encoding}} như phần lý thuyết.`,
    },
  ],
check: [
    {
      q: 'Method nào **idempotent nhưng không safe**? (Chọn 1)',
      options: ['GET', 'PUT', 'POST', 'HEAD'],
      answer: 1,
      explain: `**PUT đúng**: PUT ghi đè tài nguyên nên gửi lặp vẫn ra cùng trạng thái (idempotent), nhưng nó **thay đổi** dữ liệu nên không safe. **GET** và **HEAD** sai vì chúng vừa safe vừa idempotent (câu hỏi cần method không safe). **POST** sai vì nó không safe và cũng không idempotent — đây là lý do cần idempotency key cho thanh toán.`,
    },
    {
      q: 'Client đã đăng nhập hợp lệ nhưng tài khoản không có role chuyển tiền. Server nên trả gì? (Chọn 1)',
      options: ['401 Unauthorized', '403 Forbidden', '404 Not Found', '422 Unprocessable Content'],
      answer: 1,
      explain: `401 dành cho trường hợp chưa xác thực được danh tính (thiếu/sai token). Đã biết là ai nhưng thiếu quyền thì là 403. 404 chỉ nên dùng khi muốn **che giấu** việc tài nguyên có tồn tại hay không (RFC 9110 cho phép); ở đây đó là một chức năng (chuyển tiền) mà user biết là có, nên 404 gây hiểu nhầm. 422 là lỗi ngữ nghĩa của body, không phải lỗi phân quyền.`,
    },
    {
      q: 'Xoá tài nguyên thành công và không cần trả body. Status code phù hợp nhất? (Chọn 1)',
      options: ['200 OK', '201 Created', '202 Accepted', '204 No Content'],
      answer: 3,
      explain: `204 nghĩa là thành công và **không có body**, đúng cho DELETE. 200 cũng hợp lệ nếu trả body mô tả kết quả, nhưng ở đây không cần. 201 dành cho tạo mới; 202 dành cho xử lý bất đồng bộ.`,
    },
    {
      q: 'API trả số dư tài khoản. {{Cache-Control}} nào an toàn nhất? (Chọn 1)',
      options: ['public, max-age=60', 'private, max-age=60', 'no-store', 's-maxage=3600'],
      answer: 2,
      explain: `Số dư là dữ liệu nhạy cảm, không nên lưu ở bất kỳ cache nào (kể cả cache riêng của trình duyệt trên máy dùng chung), nên {{no-store}}. {{public}} cho phép proxy dùng chung cache và có thể lộ dữ liệu; {{s-maxage}} cũng là cache dùng chung; {{private, max-age=60}} chặn proxy dùng chung nhưng vẫn cho trình duyệt lưu 60 giây, nên người dùng sau trên cùng máy có thể thấy số dư cũ của người trước.`,
    },
  ],
  related: ['api-001', 'api-002', 'api-009'],
  tags: ['HTTP', 'idempotency', 'status code', 'cache', 'parser'],
},
{
  id: 'lesson-api-002',
  track: 'api',
  order: 2,
  title: 'Thiết kế REST resource, validation và lỗi chuẩn Problem Details',
  level: 'mid',
  minutes: 30,
  goals: [
    'Đặt tên resource và chọn method/status code đúng cho API tài khoản',
    'Phân biệt 404 với 405 và luôn trả header {{Allow}} khi cần',
    'Tách lỗi cú pháp (400) khỏi lỗi ngữ nghĩa (422) và trả nhiều lỗi cùng lúc',
    'Viết error response theo RFC 9457 để client xử lý bằng máy, không phải parse chuỗi',
  ],
  body: `### Resource là danh từ, hành động là method
REST không phải "đặt tên URL cho đẹp". Ý tưởng cốt lõi: **tài nguyên là danh từ**, còn **method HTTP là động từ**. Vì vậy {{POST /accounts/42/transactions}} đúng hơn {{POST /createTransaction?accountId=42}}; {{DELETE /accounts/42/beneficiaries/7}} đúng hơn {{GET /deleteBeneficiary?id=7}}.

Vài quy ước giúp API dễ đoán:
- Dùng **số nhiều** cho collection: {{/accounts}}, {{/accounts/42/transactions}}. Đừng trộn {{/account}} với {{/accounts}}.
- **Nested** thể hiện quan hệ sở hữu, nhưng chỉ nên sâu 1–2 cấp: {{/accounts/42/transactions}} tốt; {{/customers/1/accounts/42/transactions/9/entries}} quá sâu, khó cache và khó phân quyền.
- Tài nguyên có thể truy cập độc lập thì đưa lên top-level: {{/transactions?accountId=42}} thay vì bắt client nhớ đường dẫn lồng.
- ID là **opaque** với client: đừng để client suy luận ID tuần tự rồi gọi từng số; cân nhắc UUID/ULID cho API công khai.
- Dùng **kebab-case** cho path ({{/beneficiary-accounts}}), camelCase cho field JSON nếu đó là quy ước của team, nhưng phải nhất quán.
- Filter/sort/pagination là query parameter, không phải segment mới: {{GET /transactions?status=POSTED&sort=-createdAt&limit=50&cursor=...}}.

### Bảng method và status cho một resource
| Thao tác | Request | Thành công |
|---|---|---|
| Liệt kê | {{GET /accounts}} | 200 + danh sách + metadata phân trang |
| Đọc một | {{GET /accounts/42}} | 200, hoặc 404 nếu không có |
| Tạo | {{POST /accounts}} | 201 + {{Location: /accounts/43}} |
| Ghi đè | {{PUT /accounts/42}} | 200 hoặc 204; 201 nếu PUT tạo mới tài nguyên tại URI đó |
| Sửa một phần | {{PATCH /accounts/42}} | 200 với tài nguyên sau khi sửa |
| Xoá | {{DELETE /accounts/42}} | 204, hoặc 202 nếu xoá bất đồng bộ |

Không dùng GET cho thao tác có side effect (gửi email, trừ tiền) chỉ vì "tiện gọi bằng trình duyệt". Proxy và crawler được phép gọi lại GET; hậu quả có thể rất đắt.

### 404, 405 và những lỗi hay bị gộp

~~~flow
title: Chọn mã lỗi theo từng tầng kiểm tra
dir: TB
r[Request tới API] -> rt{Route có tồn tại không?}
rt -> e404((404 Not Found)): không
rt -> md{Method được phép trên route?}: có
md -> e405((405 kèm header Allow)): không
md -> va{Dữ liệu qua được validate?}: có
va -> e422((400 cú pháp, 422 nghiệp vụ)): không
va -> ok((Xử lý và trả 2xx)): có
~~~
Đi từ ngoài vào trong: sai đường dẫn là 404, sai method là 405, còn dữ liệu sai quy tắc mới tới 400 hoặc 422.

- **404**: không có tài nguyên tại URI này. Nếu path khớp route nhưng thiếu dữ liệu (account 42 không tồn tại), vẫn là 404.
- **405**: path **tồn tại**, nhưng method không được hỗ trợ. Bắt buộc kèm header {{Allow: GET, PUT}} để client biết đường sửa. Đây là điểm rất hay bị làm ẩu: trả 404 cho mọi thứ khiến client tưởng sai URL.
- **409**: request đúng cú pháp, đúng quyền, nhưng xung đột với trạng thái hiện tại — tạo trùng số tài khoản, chuyển tiền khi tài khoản đang bị phong toả. Client có thể thử lại sau khi đổi dữ liệu.
- **410**: tài nguyên từng tồn tại và đã bị xoá vĩnh viễn; khác 404 ở chỗ nó nói "đừng tìm nữa".
- **412**: precondition ({{If-Match}}) không khớp; dùng cho optimistic concurrency.
- **422**: body đúng cú pháp nhưng vi phạm quy tắc nghiệp vụ: {{amount}} âm, ngày hiệu lực trong quá khứ, chuyển khoản vượt hạn mức.

Ranh giới 400 và 422 không tuyệt đối: nhiều team gộp cả hai vào 400. Điều quan trọng là **thống nhất trong toàn API** và ghi rõ trong tài liệu; đừng lúc thì 400, lúc thì 422 cho cùng một loại lỗi.

### Validation: báo đủ, báo đúng chỗ
Validation nên chạy **trước** khi chạm database và trước khi thực hiện side effect. Với Spring Boot 3, {{@Valid}} trên {{@RequestBody}} kích hoạt Bean Validation; lỗi ném ra {{MethodArgumentNotValidException}} chứa **toàn bộ** field lỗi (qua {{getBindingResult().getFieldErrors()}}). Spring mặc định trả **400** cho exception này; muốn dùng 422 cho lỗi nghiệp vụ thì tự map trong {{@RestControllerAdvice}}. (Từ Spring Framework 6.1, ràng buộc đặt trực tiếp trên {{@PathVariable}}/{{@RequestParam}} có thể ném {{HandlerMethodValidationException}} — cũng cần xử lý.) Đừng bắt exception rồi trả một chuỗi chung "Dữ liệu không hợp lệ" — client không biết sửa field nào.

Nguyên tắc:
- Trả **tất cả** lỗi của các field trong một response, không dừng ở lỗi đầu tiên. Người dùng sửa form một lần tốt hơn sửa năm lần.
- Chỉ rõ **vị trí**: {{/amount}}, hoặc {{/beneficiaries/0/accountNumber}} nếu lỗi nằm trong mảng.
- Mã lỗi **ổn định** cho máy: {{INSUFFICIENT_FUNDS}}, {{ACCOUNT_FROZEN}}. Đừng để client so sánh chuỗi tiếng Việt.
- Không trả stack trace, tên bảng, câu SQL hay thông tin nội bộ. Log đầy đủ ở server kèm traceId, trả cho client traceId đó.
- Cẩn thận khi chính việc "tài nguyên có tồn tại" là thông tin nhạy cảm: user A gọi {{GET /accounts/99}} của user B mà nhận 403 thì A biết tài khoản 99 **có tồn tại**. RFC 9110 cho phép trả **404** thay cho 403 để che giấu điều này, và nhiều hệ thống ngân hàng làm vậy.

### RFC 9457 Problem Details
RFC 9457 (kế thừa RFC 7807) định nghĩa một body lỗi chung, content type {{application/problem+json}}:

~~~json
{
  "type": "https://api.bank.vn/problems/insufficient-funds",
  "title": "Insufficient funds",
  "status": 422,
  "detail": "Số dư khả dụng 50.000 VND, cần 100.000 VND.",
  "instance": "/transfers/8f3c",
  "code": "INSUFFICIENT_FUNDS",
  "traceId": "b7d1c9e2",
  "errors": [
    { "pointer": "/amount", "code": "TOO_LARGE", "message": "Vượt hạn mức 500 triệu/ngày" }
  ]
}
~~~

- {{type}} là URI định danh **loại** lỗi, không bắt buộc phải mở được (nhưng RFC khuyến nghị nếu mở được thì phải là tài liệu cho người đọc, nên hãy host tài liệu thật). Không có {{type}} thì mặc định là {{about:blank}}, nghĩa là "không có gì thêm ngoài ý nghĩa của status code".
- {{title}} là tóm tắt ngắn của **loại** lỗi, giống nhau giữa các lần xảy ra (chỉ khác khi dịch sang ngôn ngữ khác); {{detail}} mô tả **lần** xảy ra này cho con người đọc, có thể chứa số liệu cụ thể.
- {{status}} chỉ mang tính thông tin và phải khớp status code thật của response; đừng để 200 ở HTTP nhưng 422 trong body.
- {{instance}} là URI định danh lần xảy ra cụ thể (ví dụ đường dẫn chứa request id), để đối chiếu với log.
- Các field mở rộng như {{code}}, {{errors}}, {{traceId}} được phép; client dựa vào {{code}} và {{pointer}} chứ đừng parse {{detail}}.
- Với lỗi 5xx, body càng ít càng tốt: mã lỗi chung + traceId. Không đưa thông điệp exception thật ra ngoài.

Trong Spring Boot 3 (Spring Framework 6), {{ProblemDetail}} và {{ErrorResponseException}} có sẵn; bật {{spring.mvc.problemdetails.enabled=true}} để các lỗi Spring MVC mặc định (405, 415, lỗi validate…) cũng trả {{application/problem+json}}. Muốn thêm {{code}}/{{errors}} thì viết {{@RestControllerAdvice}} (thường kế thừa {{ResponseEntityExceptionHandler}}) và gọi {{problem.setProperty("code", "INSUFFICIENT_FUNDS")}}.

### Liên hệ phỏng vấn
Câu hỏi thực tế không dừng ở "REST là gì" mà là: vì sao chọn 404 hay 403 khi user không có quyền xem tài khoản người khác, làm sao client phân biệt lỗi tạm thời để retry, và làm sao giữ error contract ổn định khi backend đổi framework. Trả lời bằng hợp đồng: status code + mã lỗi ổn định + Problem Details, kèm ví dụ client chỉ cần đọc {{code}} là xử lý được.`,
  exercises: [
    {
      title: 'Router nhỏ: path pattern, 404 và 405',
      prompt: `Viết {{Router}} để mô phỏng phần routing của một REST API:
- {{add(method, pattern, handler)}}: đăng ký route. {{pattern}} có thể chứa biến dạng /accounts/{id}/transactions/{txId}.
- {{dispatch(method, path)}}: tìm route khớp **method và path**, gọi handler với map tham số đường dẫn và trả kết quả của handler.
- Không khớp path nào → trả chuỗi {{404}}. Path khớp nhưng không có method đó → trả {{405}}.
- {{allowed(path)}} trả tập method được phép tại path đó (dùng để dựng header {{Allow}}).

Quy ước: bỏ query string (mọi thứ sau {{?}}) và bỏ dấu {{/}} cuối (trừ path gốc {{/}}). Segment literal phải khớp chính xác; biến {{...}} khớp đúng một segment không rỗng. Nếu nhiều route cùng khớp, route có **nhiều segment literal hơn** thắng, nên {{/accounts/me}} thắng /accounts/{id} dù đăng ký sau.`,
      starter: `class Router {
    void add(String method, String pattern, Function<Map<String, String>, String> handler) {
        throw new UnsupportedOperationException("TODO");
    }

    String dispatch(String method, String path) {
        throw new UnsupportedOperationException("TODO");
    }

    Set<String> allowed(String path) {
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
        check("matches a literal route", () -> {
            Router r = new Router();
            r.add("GET", "/health", p -> "ok");
            eq("ok", r.dispatch("GET", "/health"));
        });
        check("extracts path variables", () -> {
            Router r = new Router();
            r.add("GET", "/accounts/{id}/transactions/{txId}",
                  p -> p.get("id") + "/" + p.get("txId"));
            eq("42/9", r.dispatch("GET", "/accounts/42/transactions/9"));
        });
        check("unknown path is 404", () -> {
            Router r = new Router();
            r.add("GET", "/accounts/{id}", p -> "get");
            eq("404", r.dispatch("GET", "/customers/42"));
        });
        check("known path wrong method is 405 with Allow", () -> {
            Router r = new Router();
            r.add("GET", "/accounts/{id}", p -> "get");
            r.add("PUT", "/accounts/{id}", p -> "put");
            eq("405", r.dispatch("DELETE", "/accounts/1"));
            eq(Set.of("GET", "PUT"), r.allowed("/accounts/1"));
        });
        check("literal segment beats a variable", () -> {
            Router r = new Router();
            r.add("GET", "/accounts/{id}", p -> "var");
            r.add("GET", "/accounts/me", p -> "me");
            eq("me", r.dispatch("GET", "/accounts/me"));
            eq("var", r.dispatch("GET", "/accounts/7"));
        });
        check("ignores query and trailing slash", () -> {
            Router r = new Router();
            r.add("GET", "/accounts/{id}", p -> "id=" + p.get("id"));
            eq("id=42", r.dispatch("GET", "/accounts/42/?limit=5"));
        });
        check("segment count must match", () -> {
            Router r = new Router();
            r.add("GET", "/accounts/{id}", p -> "get");
            eq("404", r.dispatch("GET", "/accounts/42/transactions"));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class Router {
    private static final class Route {
        final String method;
        final String[] segments;
        final Function<Map<String, String>, String> handler;

        Route(String method, String pattern, Function<Map<String, String>, String> handler) {
            this.method = method.toUpperCase(Locale.ROOT);
            this.segments = segments(pattern);
            this.handler = handler;
        }
    }

    private final List<Route> routes = new ArrayList<>();

    void add(String method, String pattern, Function<Map<String, String>, String> handler) {
        routes.add(new Route(method, pattern, handler));
    }

    String dispatch(String method, String path) {
        String[] parts = segments(stripQuery(path));
        Route best = null;
        Map<String, String> bestParams = null;
        int bestScore = -1;
        for (Route r : routes) {
            if (!r.method.equalsIgnoreCase(method)) continue;
            Map<String, String> params = match(r.segments, parts);
            if (params == null) continue;
            int score = literalCount(r.segments);   // nhieu literal hon = cu the hon
            if (score > bestScore) {
                best = r; bestScore = score; bestParams = params;
            }
        }
        if (best == null) return allowed(path).isEmpty() ? "404" : "405";
        return best.handler.apply(bestParams);
    }

    Set<String> allowed(String path) {
        String[] parts = segments(stripQuery(path));
        Set<String> out = new TreeSet<>();
        for (Route r : routes) {
            if (match(r.segments, parts) != null) out.add(r.method);
        }
        return out;
    }

    private static int literalCount(String[] segs) {
        int n = 0;
        for (String s : segs) if (!s.startsWith("{")) n++;
        return n;
    }

    private static Map<String, String> match(String[] pattern, String[] path) {
        if (pattern.length != path.length) return null;
        Map<String, String> params = new LinkedHashMap<>();
        for (int i = 0; i < pattern.length; i++) {
            String p = pattern[i];
            if (p.startsWith("{") && p.endsWith("}")) {
                if (path[i].isEmpty()) return null;
                params.put(p.substring(1, p.length() - 1), path[i]);
            } else if (!p.equals(path[i])) {
                return null;
            }
        }
        return params;
    }

    private static String stripQuery(String path) {
        int q = path.indexOf('?');
        return q < 0 ? path : path.substring(0, q);
    }

    private static String[] segments(String path) {
        String p = path;
        while (p.length() > 1 && p.endsWith("/")) p = p.substring(0, p.length() - 1);
        if (p.equals("/") || p.isEmpty()) return new String[0];
        if (p.startsWith("/")) p = p.substring(1);
        return p.split("/", -1);
    }
}`,
      hints: [
        'Chuẩn hoá path trước khi so: cắt query tại {{?}} và bỏ {{/}} cuối. Chia pattern và path thành mảng segment cùng độ dài rồi so từng vị trí.',
        'Segment dạng {{...}} là biến, bỏ dấu ngoặc để lấy tên và đưa vào {{LinkedHashMap}}. Không để biến khớp chuỗi rỗng.',
        'Để 405 đúng, phải kiểm tra path **bất kể method** trước: nếu có route khớp path thì trả 405, ngược lại 404. Tính điểm cụ thể bằng số segment literal.',
      ],
      explain: `Luồng đúng là: tách path thành segment, duyệt mọi route, mỗi route trả về hoặc null (không khớp) hoặc map tham số. Khi không route nào khớp **với method**, kiểm tra lại chỉ theo path để phân biệt 404 và 405 — đây là chỗ nhiều bạn trả 404 cho cả hai.

Ưu tiên route literal bằng {{literalCount}} mô phỏng hành vi của Spring MVC (so sánh độ cụ thể của {{PathPattern}}) và nhiều router dạng cây như Go chi: {{/accounts/me}} phải thắng /accounts/{id} vì nếu không, route tĩnh không bao giờ chạy được. Lưu ý không phải router nào cũng vậy: Express (Node.js) khớp theo **thứ tự đăng ký**, nên ở đó phải khai báo /accounts/me trước. Trong production còn nhiều thứ khác: regex constraint ({{id}} phải là số), wildcard, method OPTIONS tự sinh, và header {{Allow}} tính từ {{allowed()}}.

Lỗi hay gặp: so path bằng {{startsWith}} nên {{/accounts/42x}} khớp {{/accounts/42}}; quên bỏ query nên {{?limit=5}} làm hỏng segment cuối; và trả 405 mà không có {{Allow}} — client không biết cách sửa request.`,
    },
  ],
  check: [
    {
      q: 'Tạo tài khoản thành công. Response nào đúng nhất?',
      options: ['200 OK kèm body tài khoản', '201 Created kèm header Location', '202 Accepted kèm job id', '204 No Content'],
      answer: 1,
      explain: `**201 + Location đúng**: 201 nói rằng một tài nguyên **mới** đã được tạo; {{Location}} chỉ cho client URI của nó. **200** không sai về mặt kỹ thuật nhưng mất thông tin "mới được tạo". **202** sai vì nó dành cho việc mới được nhận và sẽ xử lý bất đồng bộ, trong khi ở đây tài khoản đã tạo xong. **204** sai vì nó báo không có body và thường dùng cho update/delete, không nói gì về tài nguyên mới.`,
    },
    {
      q: 'Path {{/accounts/42}} tồn tại nhưng chỉ hỗ trợ GET và PUT. Client gọi DELETE. Trả gì?',
      options: ['400 Bad Request', '404 Not Found', '405 Method Not Allowed + Allow: GET, PUT', '409 Conflict'],
      answer: 2,
      explain: `Path tồn tại nên không phải 404. Method không được hỗ trợ nên là 405, và chuẩn yêu cầu gửi kèm {{Allow}} để client biết method hợp lệ. 400 là lỗi cú pháp request; 409 là xung đột trạng thái nghiệp vụ.`,
    },
    {
      q: 'JSON đúng cú pháp nhưng {{amount}} là số âm. Trả 422 hay 400?',
      options: ['400 vì request sai', '422 vì cú pháp đúng nhưng ngữ nghĩa sai', '409 vì xung đột', '500 vì server không xử lý được'],
      answer: 1,
      explain: `**422 đúng** theo quy ước của bài: body parse được nhưng vi phạm quy tắc nghiệp vụ. **400** dành cho JSON hỏng hoặc sai kiểu dữ liệu; nhiều API (và mặc định của Spring) gộp cả lỗi validate vào 400 — chấp nhận được nếu nhất quán toàn API, nhưng phương án này nói "request sai" một cách chung chung. **409** sai vì không có xung đột với trạng thái tài nguyên trên server. **500** sai vì lỗi nằm ở dữ liệu client gửi, không phải lỗi server; trả 5xx còn khiến client retry vô ích và làm nhiễu alert.`,
    },
    {
      q: 'Field nào **không nên** xuất hiện trong Problem Details trả cho client production?',
      options: ['type', 'title', 'instance', 'stack_trace'],
      answer: 3,
      explain: `{{type}}, {{title}}, {{instance}} là các field chuẩn của RFC 9457 và an toàn. Stack trace lộ cấu trúc code, đường dẫn file, phiên bản thư viện — là món quà cho kẻ tấn công. Log stack trace ở server, chỉ trả traceId để đối chiếu.`,
    },
  ],
  related: ['api-003', 'api-006', 'api-018'],
  tags: ['REST', 'routing', 'Problem Details', 'validation', 'status code'],
},
{
  id: 'lesson-api-003',
  track: 'api',
  order: 3,
  title: 'Idempotency key cho POST: chống trừ tiền hai lần',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích được vì sao POST thanh toán cần idempotency key dù client đã retry đúng cách',
    'Thiết kế hợp đồng key: phạm vi, TTL, fingerprint body, response lưu lại',
    'Xử lý được hai request cùng key chạy song song mà không thực thi nghiệp vụ hai lần',
    'Biết lưu key ở đâu (DB vs Redis) và các pitfall khiến giải pháp vẫn trừ tiền hai lần',
  ],
  body: `### Vấn đề: timeout không có nghĩa là request thất bại
Client gửi {{POST /payments}} để trừ 100.000 VND. Server đã ghi giao dịch vào database, nhưng response bị mất trên đường về (mạng mobile chập chờn, load balancer restart, client timeout sau 30 giây). Client **không biết** giao dịch đã xảy ra hay chưa. Nếu nó retry, tiền có thể bị trừ hai lần; nếu không retry, có thể khách đã trả mà đơn hàng không được ghi nhận.

~~~seq
title: Retry cùng key không trừ tiền hai lần
actors: Client | API | Database
Client -> API: POST /payments, key K, trừ 100.000
API -> Database: Chưa có K, ghi trạng thái xử lý
API -> Database: Chạy nghiệp vụ, lưu kết quả theo K
API --> Client: Response mất trên đường về
Client -> API: Gửi lại cùng key K và body cũ
API -> Database: Đã có kết quả của K, dừng lại
API --> Client: Trả nguyên status và body đã lưu
~~~
Client giữ nguyên một key cho mọi lần retry của cùng một thao tác; sinh key mới mỗi lần gửi thì server không nhận ra trùng.

Đây là bài toán **exactly-once** kinh điển. Ở tầng mạng, ta chỉ có **at-least-once** (có thể gửi trùng) hoặc **at-most-once** (có thể mất). Cách duy nhất để đạt hiệu ứng "exactly once" là at-least-once **cộng với** server có khả năng nhận ra request trùng — chính là **idempotency key**.

Key là một token do **client** sinh ra, đại diện cho **một thao tác logic**, không phải cho một lần gửi. Client tạo UUID một lần khi người dùng bấm "Thanh toán", rồi gửi cùng key đó cho mọi lần retry của cùng thao tác. Nếu client sinh key mới mỗi lần retry thì server không có cách nào phân biệt retry với giao dịch mới.

### Hợp đồng tối thiểu
Header thường dùng: {{Idempotency-Key: 9f1c2e7a-...}}.

| Tình huống | Server làm gì |
|---|---|
| Key mới | Chạy nghiệp vụ, lưu kết quả (status + body) gắn với key |
| Key cũ, body giống hệt | **Không chạy lại**; trả nguyên status và body đã lưu |
| Key cũ, body khác | Từ chối, **không** chạy nghiệp vụ. Bản nháp chuẩn IETF {{Idempotency-Key}} đề xuất 422; Stripe trả lỗi loại {{idempotency_error}} |
| Key cũ, request đầu còn đang chạy | Trả 409 Conflict "request in progress" (theo bản nháp IETF) hoặc chờ ngắn rồi trả kết quả |
| Key thiếu ở endpoint bắt buộc | 400, kèm mô tả header cần gửi |
| Key hết TTL | Coi như key mới; vì vậy TTL phải dài hơn cửa sổ retry của client |

Phạm vi key rất quan trọng: key phải unique trong phạm vi **(merchant/tenant, endpoint, key)**. Nếu chỉ unique toàn hệ thống, hai merchant tình cờ dùng cùng UUID sẽ đụng nhau; nếu không gắn endpoint, cùng key dùng cho hai API khác nhau sẽ trả nhầm kết quả. TTL thường 24 giờ (Stripe giữ key ít nhất 24 giờ); nếu client có thể retry trong 72 giờ (ví dụ job đối soát chạy lại các lệnh treo) thì TTL phải dài hơn 72 giờ.

Body fingerprint nên là **hash của raw body** (SHA-256) cho đơn giản: client retry phải gửi **byte-identical body**, format lại JSON giữa các lần retry là lỗi của client. Cách thứ hai là canonicalize (sắp xếp key JSON, chuẩn hoá số và unicode) rồi hash — gần với cách Stripe so sánh **tham số** thay vì từng byte — để chấp nhận request khác byte nhưng cùng ngữ nghĩa; bù lại bạn phải định nghĩa canonicalization thật kỹ và ghi rõ trong tài liệu, nếu không hai request "giống nhau về ngữ nghĩa" sẽ bị coi là khác. Chọn một trong hai và nhất quán toàn API.

### Lưu ở đâu
Có hai lựa chọn chính:

**Database (khuyến nghị cho thanh toán).** Bảng {{idempotency_keys(key, scope, request_hash, status, response_body, created_at, expires_at)}} với unique index trên {{(scope, key)}}. Ưu điểm: bền qua restart, audit được, và có thể ghi key **cùng transaction** với nghiệp vụ — hoặc dùng unique constraint để đảm bảo chỉ một request thắng. Nhược điểm: mỗi request thêm một round trip DB; cần job dọn key hết hạn.

**Redis.** {{SET key value NX EX 86400}} để giành quyền xử lý, sau đó lưu kết quả. Nhanh, TTL tự động, phù hợp API throughput cao. Nhược điểm: Redis mất dữ liệu (nếu không bật persistence đúng cách) có thể khiến key biến mất và request retry bị chạy lại; cần cấu hình replica/backup phù hợp. Nhiều hệ thống dùng Redis để chặn trùng tức thời và DB để lưu kết quả bền.

Điểm tinh tế: nếu bạn lưu key ở DB **sau khi** gọi payment gateway, vẫn có cửa sổ crash giữa hai bước. Cách chắc hơn là mô hình **state machine**: ghi key với trạng thái {{IN_PROGRESS}} trước, gọi gateway, rồi cập nhật {{DONE}} + response. Khi request trùng đến lúc đang {{IN_PROGRESS}}, trả 409 hoặc chờ; khi crash, job đối soát xử lý các key treo. Với gateway bên ngoài, chính gateway cũng cần nhận idempotency key của bạn để chống trừ tiền hai lần ở phía họ.

### Xử lý request song song
Hai request cùng key đến cách nhau vài mili giây là chuyện bình thường khi client bắn song song hoặc load balancer retry. Nếu code là "check map rồi mới put", cả hai đều thấy key chưa có và cùng chạy nghiệp vụ — đúng lỗi ta muốn tránh.

Ba cách đúng:
1. **In-memory**: {{ConcurrentHashMap.computeIfAbsent}} đảm bảo hàm tính chỉ chạy một lần cho mỗi key trong một JVM. Chỉ dùng khi một instance; nhiều instance thì vô nghĩa.
2. **Database**: insert key với unique constraint; request thua bị DB từ chối (Spring dịch thành {{DuplicateKeyException}}; trên PostgreSQL có thể dùng {{INSERT ... ON CONFLICT DO NOTHING}} rồi xem số dòng được insert) và đọc kết quả của request thắng (poll ngắn nếu còn {{IN_PROGRESS}}).
3. **Distributed lock**: Redis {{SET NX}} hoặc lock theo key; nhớ TTL cho lock để không treo khi instance chết.

Lưu ý {{ConcurrentHashMap.computeIfAbsent}} giữ lock của bin (một ô trong bảng băm) trong lúc chạy hàm, nên nếu nghiệp vụ chậm (gọi gateway 2 giây) các key khác rơi cùng bin cũng bị block; và hàm bên trong tuyệt đối không được sửa chính map đó. Với nghiệp vụ dài, dùng {{FutureTask}} đặt vào map trước rồi mới chạy, hoặc lock theo key ở tầng ngoài.

### Pitfall thực tế
- **Sinh key mỗi lần retry**: lỗi phổ biến nhất, đặc biệt khi dùng HTTP client tự retry. Key phải được tạo ở tầng nghiệp vụ, không phải trong interceptor retry.
- **Không lưu response**: request trùng trả 200 rỗng thay vì body gốc, client tưởng giao dịch mới. Phải lưu cả status code và body.
- **Chỉ lưu key, không kiểm tra body**: client dùng lại key cho giao dịch khác và nhận kết quả cũ — sai tiền, sai đơn.
- **TTL quá ngắn**: client retry sau 2 giờ nhưng key hết hạn sau 30 phút → trừ tiền lần hai.
- **Side effect ngoài transaction**: gửi email/SMS trong lúc xử lý; retry trả kết quả cũ nhưng email đã gửi hai lần nếu bạn không dedupe theo key.
- **Trả 500 khi nghiệp vụ đã thành công nhưng lưu key lỗi**: lần retry sẽ chạy lại. Thứ tự ghi key và ghi nghiệp vụ phải nằm trong cùng transaction hoặc có state machine + đối soát.
- **Log key ở mức INFO kèm toàn bộ body**: key không phải bí mật xác thực nhưng body chứa dữ liệu cá nhân; che PII khi log.

Idempotency key không biến API thành exactly-once một cách thần kỳ. Nó biến "có thể trùng" thành "trùng được phát hiện và trả kết quả cũ", miễn là key sống đủ lâu, được lưu bền, và việc kiểm tra key nằm cùng biên transaction với nghiệp vụ.

### Liên hệ phỏng vấn
Interviewer senior sẽ hỏi ngay: "Nếu hai request cùng key đến cùng lúc thì sao?", "Key lưu Redis mất thì sao?", "TTL bao lâu và vì sao?", "Làm sao chắc nghiệp vụ và key cùng thành công hoặc cùng thất bại?". Trả lời được bốn câu này là bạn đã chạm đúng phần khó: không phải thêm một header, mà là thiết kế **state machine + unique constraint + đối soát** quanh một thao tác không được phép lặp.`,
  exercises: [
    {
      title: 'Idempotency store trong bộ nhớ',
      prompt: `Viết {{IdempotencyStore}} mô phỏng tầng chống trùng của một API thanh toán:
- {{execute(key, body, action)}}: nếu key chưa có, chạy {{action}}, lưu kết quả và trả về. Nếu key đã có **cùng body**, trả lại kết quả đã lưu mà **không chạy action**. Nếu key đã có nhưng **body khác**, trả {{Stored(422, "IDEMPOTENCY_KEY_REUSED")}} và cũng không chạy action.
- Key null hoặc rỗng/toàn khoảng trắng → ném {{IllegalArgumentException}}.
- Phải an toàn khi nhiều thread gọi cùng key cùng lúc: action chỉ được chạy **đúng một lần**, mọi thread nhận cùng kết quả.

{{Stored}} là record có sẵn: {{status}} và {{body}} của response.`,
      starter: `record Stored(int status, String body) {}

class IdempotencyStore {
    Stored execute(String key, String body, Supplier<Stored> action) {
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
    static void expectThrows(Class<? extends Throwable> type, Runnable r) {
        try { r.run(); }
        catch (Throwable t) {
            if (type.isInstance(t)) return;
            throw new AssertionError("wrong exception: " + t);
        }
        throw new AssertionError("expected " + type.getSimpleName());
    }
    public static void main(String[] args) {
        check("first call runs the action", () -> {
            IdempotencyStore s = new IdempotencyStore();
            AtomicInteger runs = new AtomicInteger();
            Stored r = s.execute("k1", "a=1", () -> {
                runs.incrementAndGet();
                return new Stored(201, "created");
            });
            eq(201, r.status());
            eq("created", r.body());
            eq(1, runs.get());
        });
        check("same key and body replays the result", () -> {
            IdempotencyStore s = new IdempotencyStore();
            AtomicInteger runs = new AtomicInteger();
            Stored first = s.execute("k1", "a=1", () -> {
                runs.incrementAndGet();
                return new Stored(201, "first");
            });
            Stored second = s.execute("k1", "a=1", () -> {
                runs.incrementAndGet();
                return new Stored(500, "must not run");
            });
            eq(201, first.status());
            eq(201, second.status());
            eq("first", second.body());
            eq(1, runs.get());
        });
        check("same key with a different body is rejected", () -> {
            IdempotencyStore s = new IdempotencyStore();
            AtomicInteger runs = new AtomicInteger();
            s.execute("k1", "a=1", () -> {
                runs.incrementAndGet();
                return new Stored(201, "first");
            });
            Stored conflict = s.execute("k1", "a=2", () -> {
                runs.incrementAndGet();
                return new Stored(201, "wrong");
            });
            eq(422, conflict.status());
            eq(1, runs.get());
            eq("first", s.execute("k1", "a=1", () -> {
                runs.incrementAndGet();
                return new Stored(500, "must not run");
            }).body());
        });
        check("different keys are independent", () -> {
            IdempotencyStore s = new IdempotencyStore();
            AtomicInteger runs = new AtomicInteger();
            Stored a = s.execute("k1", "a=1", () -> {
                runs.incrementAndGet();
                return new Stored(201, "one");
            });
            Stored b = s.execute("k2", "a=1", () -> {
                runs.incrementAndGet();
                return new Stored(201, "two");
            });
            eq("one", a.body());
            eq("two", b.body());
            eq(2, runs.get());
        });
        check("blank key is rejected", () -> {
            IdempotencyStore s = new IdempotencyStore();
            expectThrows(IllegalArgumentException.class,
                () -> s.execute("  ", "a=1", () -> new Stored(201, "x")));
        });
        check("concurrent retries run the action once", () -> {
            IdempotencyStore s = new IdempotencyStore();
            AtomicInteger runs = new AtomicInteger();
            int n = 8;
            ExecutorService pool = Executors.newFixedThreadPool(n);
            CountDownLatch start = new CountDownLatch(1);
            List<Future<Stored>> futures = new ArrayList<>();
            try {
                for (int i = 0; i < n; i++) {
                    futures.add(pool.submit(() -> {
                        start.await();
                        return s.execute("pay-1", "amount=100", () -> {
                            runs.incrementAndGet();
                            try { Thread.sleep(30); } catch (InterruptedException e) {
                                Thread.currentThread().interrupt();
                            }
                            return new Stored(201, "charged");
                        });
                    }));
                }
                start.countDown();
                for (Future<Stored> f : futures) {
                    Stored r = f.get(5, TimeUnit.SECONDS);
                    eq(201, r.status());
                    eq("charged", r.body());
                }
            } catch (Exception e) {
                throw new AssertionError(e);
            } finally {
                pool.shutdownNow();
            }
            eq(1, runs.get());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record Stored(int status, String body) {}

class IdempotencyStore {
    private record Entry(String fingerprint, Stored result) {}

    private final Map<String, Entry> cache = new ConcurrentHashMap<>();

    Stored execute(String key, String body, Supplier<Stored> action) {
        if (key == null || key.isBlank()) {
            throw new IllegalArgumentException("idempotency key is required");
        }
        // computeIfAbsent chạy mapping function dùng MỘT lần cho mỗi key,
        // ke ca khi nhieu thread goi cung luc.
        Entry entry = cache.computeIfAbsent(key, k -> new Entry(body, action.get()));
        if (!entry.fingerprint.equals(body)) {
            return new Stored(422, "IDEMPOTENCY_KEY_REUSED");
        }
        return entry.result;
    }
}`,
      hints: [
        'Dùng {{ConcurrentHashMap.computeIfAbsent(key, ...)}} để gộp "kiểm tra tồn tại" và "ghi kết quả" thành một thao tác nguyên tử; đừng viết {{if (map.containsKey(...))}} rồi {{map.put(...)}}.',
        'Lưu cả **body fingerprint** lẫn {{Stored}} để phân biệt request lặp hợp lệ với việc tái sử dụng key cho giao dịch khác.',
        'Kiểm tra key rỗng **trước** khi chạm map, và ném {{IllegalArgumentException}} đúng như hợp đồng.',
      ],
      explain: `Điều quan trọng nhất là tính nguyên tử. Cách sai kinh điển:
~~~java
if (!cache.containsKey(key)) { cache.put(key, run(action)); }
~~~
Hai thread cùng lúc đều thấy {{containsKey}} là false, cả hai cùng chạy {{action}} — trừ tiền hai lần. {{computeIfAbsent}} chỉ chạy mapping function một lần cho mỗi key và các thread khác chờ, nên hành vi đúng.

Sau khi lấy entry, phải so fingerprint **trước khi** trả kết quả. Nếu key có nhưng body khác, trả 422 và tuyệt đối không chạy action. Test "same key and body replays" còn kiểm tra action lần hai không được gọi — nếu bạn chỉ trả cached mà vẫn chạy action thì test đếm {{runs}} sẽ bắt được.

Khác biệt với production: {{computeIfAbsent}} giữ lock bin trong suốt thời gian chạy action. Nghiệp vụ thanh toán gọi gateway có thể mất vài giây, làm block các key khác cùng bin; khi đó dùng {{Map<String, FutureTask>}} hoặc lock theo key. Và bộ nhớ trong bài này chỉ đúng cho một JVM; nhiều instance phải dùng DB unique index hoặc Redis {{SET NX}} như phần lý thuyết.`,
    },
  ],
  check: [
    {
      q: 'Client timeout sau khi gửi POST thanh toán, không rõ server đã xử lý chưa. Retry đúng cách là gì?',
      options: [
        'Gửi lại POST với body mới',
        'Gửi lại POST với cùng Idempotency-Key và cùng body',
        'Đổi sang PUT để idempotent',
        'Không retry, coi như thất bại',
      ],
      answer: 1,
      explain: `Idempotency key đại diện cho **một thao tác logic**, nên retry phải giữ nguyên key và body để server nhận ra và trả kết quả cũ. Gửi body mới là giao dịch mới; PUT yêu cầu server ghi đè tại một URI cố định nên không hợp để tạo payment — nếu mỗi lần PUT lại sinh ID mới thì chính server đã vi phạm hợp đồng idempotent của PUT. Bỏ qua retry có thể khiến khách đã bị trừ tiền mà đơn không ghi nhận.`,
    },
    {
      q: 'Cùng key nhưng body khác body của lần đầu. Server nên trả gì?',
      options: ['200 với kết quả cũ', '422 (hoặc 409) vì key bị tái sử dụng sai', '400 vì JSON sai', '412 Precondition Failed'],
      answer: 1,
      explain: `Key đã gắn với một thao tác khác nên không thể trả kết quả cũ (sai tiền) cũng không thể chạy mới (phá hợp đồng idempotent). Bản nháp chuẩn IETF {{Idempotency-Key}} đề xuất 422; một số API dùng 409 hoặc 400 (Stripe trả lỗi loại {{idempotency_error}}); điểm cốt lõi là **từ chối**, không thực thi. **200 với kết quả cũ** sai vì client sẽ tưởng giao dịch mới (khác số tiền) đã thành công. **400 vì JSON sai** sai vì JSON hoàn toàn hợp lệ, vấn đề nằm ở việc dùng lại key. **412** dành cho precondition như {{If-Match}}, không phải lỗi tái sử dụng key.`,
    },
    {
      q: 'Hệ thống chạy nhiều instance sau load balancer, cần idempotency bền qua restart và có audit. Nên lưu key ở đâu?',
      options: [
        'HashMap trong mỗi instance',
        'Chỉ Redis, không cần DB',
        'Bảng DB với unique index trên (scope, key), kèm trạng thái và response',
        'File log trên từng server',
      ],
      answer: 2,
      explain: `DB cho tính bền, audit và unique constraint đảm bảo chỉ một request thắng kể cả khi chạy nhiều instance. HashMap chỉ đúng trong một JVM và mất khi restart. Redis nhanh nhưng có thể mất dữ liệu nếu cấu hình không đúng, không phù hợp làm nguồn sự thật duy nhất cho tiền. File log không cho phép kiểm tra nguyên tử và rất khó truy vấn.`,
    },
    {
      q: 'TTL của idempotency key nên chọn thế nào?',
      options: [
        '1 phút để tiết kiệm bộ nhớ',
        'Dài hơn cửa sổ retry tối đa của client, ví dụ 24 giờ',
        'Không bao giờ hết hạn',
        'Bằng timeout của HTTP request, khoảng 30 giây',
      ],
      answer: 1,
      explain: `Key phải sống ít nhất bằng khoảng thời gian client còn có thể retry; nếu ngắn hơn, retry sẽ bị coi là thao tác mới và trừ tiền lần hai. 24 giờ là mức phổ biến; hệ thống có retry dài (webhook 72 giờ) phải để TTL dài hơn. Không hết hạn thì bảng phình vô hạn; 30 giây hoặc 1 phút quá ngắn so với retry thực tế.`,
    },
  ],
  related: ['api-015', 'api-011', 'api-002'],
  tags: ['idempotency', 'payment', 'concurrency', 'REST', 'retry'],
},

{
  id: 'lesson-api-004',
  track: 'api',
  order: 4,
  title: 'Idempotency-Key ở phía client: khi nào retry và giải mã 422/409',
  level: 'senior',
  minutes: 35,
  goals: [
    'Sinh Idempotency-Key một lần cho một thao tác logic và giữ nguyên key trên mọi lần retry',
    'Giải thích được phản hồi từ server: kết quả cũ (200/201), 422 (key dùng sai), 409 (đang xử lý), client làm gì ở mỗi trường hợp',
    'Không tự sinh key mới trong interceptor retry; không retry POST nếu thiếu Idempotency-Key',
    'Kết hợp Idempotency-Key với Retry-After + backoff + jitter, chỉ retry lỗi tạm thời (429, 503, timeout)',
  ],
  body: `### Cái gì: Idempotency-Key là "tên thao tác", không phải "tên lần gửi"
**Tóm tắt:** {{Idempotency-Key}} là một chuỗi do **client** sinh (thường là UUID), gắn vào header của mỗi request POST tạo tài nguyên/thanh toán. Server dùng key đó để nhận ra "thao tác này đã chạy rồi" và trả lại kết quả cũ thay vì chạy nghiệp vụ lần hai.

**Thuật ngữ lần đầu gặp:**
- **Thao tác logic**: công việc người dùng thực hiện một lần, ví dụ bấm nút "Thanh toán 500.000đ". Một thao tác = **một key**, sinh ra **một lần**.
- **Lần gửi (attempt)**: mỗi lần client gửi một request qua mạng. Một thao tác có thể gây ra nhiều lần gửi do retry.
- **Idempotent (bất biến theo lần lặp)**: gọi một hay nhiều lần với cùng đầu vào, kết quả cuối trên server giống nhau. {{GET}}, {{PUT}}, {{DELETE}} idempotent; {{POST}} (tạo mới/thanh toán) **không**.
- **Retry (thử lại)**: client gửi lại request khi nghi ngờ thất bại (timeout, mất mạng, phản hồi không về).
- **Idempotency-Key**: header client gửi để server nhận request trùng.

### Tại sao cần: hai lần gửi, không nhất định là hai lần thất bại
Khách bấm "Thanh toán 500.000đ":
1. Client sinh key {{K1}}, gửi {{POST /payments}} kèm {{Idempotency-Key: K1}} và body {{"amount":500000}}.
2. Server đã trừ tiền và ghi DB, nhưng response bị mất trên đường về (mạng di động chập chờn, gateway khởi động lại).
3. Client thấy timeout, không biết tiền đã bị trừ hay chưa. SDK tự động retry: gửi **lại** request.
4. Nếu client sinh key **mới** ({{K2}}) cho lần gửi thứ hai → server không nhận ra đây là cùng một thao tác → trừ tiền lần 2. Khách mất 1.000.000đ.
5. Nếu client gửi lại **cùng K1 và cùng body** → server nhận ra trùng, trả lại kết quả cũ, không trừ thêm.

Idempotency-Key biến một lần retry thành câu hỏi: "hãy cho tôi kết quả của lần đầu".

### Luồng đúng ở phía client (ví dụ số)
1. Người dùng bấm "Thanh toán 500.000đ" → client sinh UUID {{K1}} một lần, lưu tạm trên màn hình.
2. Gửi {{POST /payments}} + header {{Idempotency-Key: K1}} + body {{"amount":500000}}.
3. Mạng timeout → client không biết server đã xử lý chưa.
4. Retry: gửi **lại cùng K1 và cùng body**. Không được sinh key mới.
5. Server phản hồi:
   - {{200}}/{{201}} kèm kết quả cũ → hiển thị kết quả, **không bấm lại**.
   - {{409}} REQUEST_IN_PROGRESS → lần trước vẫn đang chạy, client đợi theo header {{Retry-After}} rồi gửi lại cùng key.
   - {{422}} IDEMPOTENCY_KEY_REUSED → cùng key nhưng body khác (ví dụ số tiền bị đổi giữa các lần retry) → từ chối, báo lỗi rõ ràng cho người dùng, không tự reset key.

~~~flow
title: Client retry cùng key và xử lý 3 phản hồi
dir: TB
to((Timeout, chưa biết kết quả)) -> retry[Gửi lại cùng K1 và body y nguyên]
retry -> srv{Server phản hồi K1 ra sao?}
srv -> done[Đã xong, trả 200/201 kèm kết quả cũ]: xong
srv -> prog[Đang chạy, trả 409 kèm Retry-After]: đang chạy
prog -> wait[Chờ Retry-After rồi gửi lại cùng K1]: chờ
wait -> srv: thử lại
srv -> diff[Body khác, trả 422, không tự reset key]: khác body
~~~
Ý chính: timeout không có nghĩa là thất bại; luôn retry bằng cùng key, rồi hành động theo phản hồi của server.

### Bảng phản hồi và cách client xử lý

| Phản hồi | Nghĩa | Client làm gì |
|---|---|---|
| 200/201 + body đã lưu | Lần trước đã xử lý xong | Hiển thị kết quả, không bấm lại |
| 409 REQUEST_IN_PROGRESS | Lần trước vẫn đang chạy | Đợi theo {{Retry-After}}, gửi lại cùng key |
| 422 IDEMPOTENCY_KEY_REUSED | Key dùng lại cho request khác (bug phía client) | Báo lỗi, yêu cầu xem lại, không tự reset key |
| 429 + {{Retry-After}} | Gửi quá nhanh | Chờ theo {{Retry-After}} rồi retry nếu request idempotent |

### Những điều client KHÔNG được làm

- **Sinh key mới mỗi lần retry**: lỗi phổ biến nhất, đặc biệt khi HTTP client tự retry trong interceptor. Key phải được tạo ở tầng nghiệp vụ, gắn liền với thao tác, không phải ở tầng gửi request.
- **Giữ key nhưng đổi body giữa các lần retry**: cùng key với body khác là key bị dùng nhầm → 422, từ chối. Không được tự ý sửa số tiền rồi gửi lại cùng key.
- **Retry POST không có Idempotency-Key**: POST không idempotent, retry mù có thể tạo giao dịch thứ hai. GET là idempotent và safe nên không cần key.
- **Nhận 409 rồi bấm lại ngay lập tức liên tục**: tạo **retry storm** (hàng nghìn client cùng gửi lại một lúc, làm quá tải nặng hơn). Phải chờ theo {{Retry-After}} và có giới hạn số lần thử.

### Về phía server (tóm tắt, chi tiết xem bài 3 và bài 10 của track này)
Server lưu bộ ba (phạm vi, key, vân tay body) kèm trạng thái và kết quả. Khi key trùng:
- Cùng body + đã có kết quả → trả lại kết quả cũ, không chạy lại.
- Cùng body + đang xử lý → 409.
- Khác body → 422, không chạy.
Phạm vi key phải chứa **tenant/endpoint** để hai khách hàng tình cờ UUID trùng key không đụng nhau.

### Liên hệ phỏng vấn
Câu hay hỏi: "Mạng timeout sau POST thanh toán, client làm sao biết tiền đã trừ hay chưa?" Trả lời: không dựa vào "có lỗi" hay "không có lỗi", mà dùng {{Idempotency-Key}} và giải mã phản hồi: {{201}} = đã xử lý xong, hiển thị mã giao dịch; {{409}} = vẫn đang xử lý, đợi theo {{Retry-After}} rồi hỏi lại; {{422}} = key bị dùng nhầm, báo lỗi. Nhấn mạnh: key đại diện cho **một thao tác người dùng**, sinh một lần, giữ nguyên trên mọi lần retry; retry chỉ áp dụng cho lỗi tạm thời (429, 503, timeout) kèm backoff + jitter.

> **Senior tip:** Interceptor retry tự động của HTTP client là kẻ thù của idempotency nếu nó tự sinh key mới hoặc thay đổi body. Hãy tắt retry tự động ở tầng mạng, xử lý retry ở tầng nghiệp vụ với key cố định, và ghi log mỗi key kèm traceId để đối soát khi khách hàng phàn nàn bị trừ hai lần.`,
  exercises: [
    {
      title: 'IdempotencyStore: execute chỉ chạy nghiệp vụ 1 lần kể cả khi 2 thread cùng key',
      prompt: `Viết {{class IdempotencyStore}} với method:
{{Response execute(String key, String requestHash, Supplier<Response> work)}}

Quy tắc:
- Key **mới**: chạy {{work.get()}} đúng 1 lần, lưu (key, requestHash, response), trả response.
- Key **trùng, cùng** {{requestHash}}, đã có response: trả lại response cũ, **không** chạy {{work}}.
- Key **trùng, khác** {{requestHash}}: trả {{new Response(422, "key reused with different body")}}.
- Key **trùng**, request đầu **đang xử lý** (chưa có response): trả {{new Response(409, "request in progress")}}.

Class {{Response}} đã cho: {{final int status; final String body;}} và constructor {{Response(int status, String body)}}.
Yêu cầu an toàn đa luồng: nếu 2 thread gọi {{execute}} **cùng lúc** với cùng key mới, {{work}} chỉ được chạy **đúng 1 lần**.`,
      starter: `class Response {
    final int status;
    final String body;
    Response(int status, String body) { this.status = status; this.body = body; }
}

class IdempotencyStore {
    // TODO: lưu trạng thái theo key, an toàn đa luồng

    Response execute(String key, String requestHash, java.util.function.Supplier<Response> work) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.concurrent.*; import java.util.concurrent.atomic.*; import java.util.function.*;
public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    static boolean eq(Response r, int st, String body) {
        return r != null && r.status == st && body.equals(r.body);
    }
    public static void main(String[] args) throws Exception {
        // 1. key mới chạy work và trả response
        IdempotencyStore s1 = new IdempotencyStore();
        AtomicInteger calls = new AtomicInteger(0);
        Response r1 = s1.execute("k1", "hA", () -> { calls.incrementAndGet(); return new Response(201, "ok"); });
        check("new key runs work", eq(r1, 201, "ok") && calls.get() == 1, "status/body/calls=" + (r1==null?"null":r1.status+","+r1.body) + "/" + calls.get());

        // 2. retry cùng key + cùng hash trả response cũ, không chạy work
        Response r2 = s1.execute("k1", "hA", () -> { calls.incrementAndGet(); return new Response(201, "again"); });
        check("same key+hash returns cached", eq(r2, 201, "ok") && calls.get() == 1, "calls=" + calls.get() + " body=" + (r2==null?"null":r2.body));

        // 3. cùng key nhưng hash khác -> 422
        Response r3 = s1.execute("k1", "hB", () -> { calls.incrementAndGet(); return new Response(201, "x"); });
        check("same key different hash -> 422", eq(r3, 422, "key reused with different body") && calls.get() == 1, "got " + (r3==null?"null":r3.status+","+r3.body));

        // 4. key khác chạy độc lập
        Response r4 = s1.execute("k2", "hA", () -> { calls.incrementAndGet(); return new Response(200, "two"); });
        check("different key independent", eq(r4, 200, "two") && calls.get() == 2, "calls=" + calls.get());

        // 5. request đang xử lý -> 409
        IdempotencyStore s2 = new IdempotencyStore();
        CountDownLatch started = new CountDownLatch(1);
        CountDownLatch release = new CountDownLatch(1);
        Thread t = new Thread(() -> s2.execute("slow", "hs", () -> {
            started.countDown();
            try { release.await(2, TimeUnit.SECONDS); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            return new Response(201, "done");
        }));
        t.start();
        started.await(2, TimeUnit.SECONDS);
        Response r5 = s2.execute("slow", "hs", () -> new Response(201, "nope"));
        release.countDown();
        t.join(2000);
        check("in progress -> 409", eq(r5, 409, "request in progress"), "got " + (r5==null?"null":r5.status+","+r5.body));

        // 6. 2 thread cùng key mới: work chỉ chạy 1 lần
        IdempotencyStore s3 = new IdempotencyStore();
        AtomicInteger workCalls = new AtomicInteger(0);
        CountDownLatch go = new CountDownLatch(1);
        CountDownLatch both = new CountDownLatch(2);
        Callable<Response> task = () -> {
            go.await(2, TimeUnit.SECONDS);
            Response r = s3.execute("race", "hr", () -> { workCalls.incrementAndGet(); return new Response(201, "race-ok"); });
            both.countDown();
            return r;
        };
        ExecutorService ex = Executors.newFixedThreadPool(2);
        Future<Response> f1 = ex.submit(task); Future<Response> f2 = ex.submit(task);
        go.countDown();
        both.await(3, TimeUnit.SECONDS);
        Response a = f1.get(2, TimeUnit.SECONDS); Response b = f2.get(2, TimeUnit.SECONDS);
        ex.shutdownNow();
        boolean bothOk = (eq(a, 201, "race-ok") || eq(a, 409, "request in progress"))
                      && (eq(b, 201, "race-ok") || eq(b, 409, "request in progress"));
        check("2 threads same key: work once", workCalls.get() == 1 && bothOk, "workCalls=" + workCalls.get() + " a=" + (a==null?"n":a.status) + " b=" + (b==null?"n":b.status));

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class Response {
    final int status;
    final String body;
    Response(int status, String body) { this.status = status; this.body = body; }
}

class IdempotencyStore {
    enum State { IN_PROGRESS, DONE }
    static final class Entry {
        final State state; final String hash; final Response resp;
        Entry(State s, String h, Response r) { state = s; hash = h; resp = r; }
    }
    private final java.util.concurrent.ConcurrentHashMap<String, Entry> map = new java.util.concurrent.ConcurrentHashMap<>();

    Response execute(String key, String requestHash, java.util.function.Supplier<Response> work) {
        Entry first = map.putIfAbsent(key, new Entry(State.IN_PROGRESS, requestHash, null));
        if (first == null) {
            try {
                Response r = work.get();
                map.put(key, new Entry(State.DONE, requestHash, r));
                return r;
            } catch (RuntimeException e) {
                map.remove(key);
                throw e;
            }
        }
        if (!java.util.Objects.equals(first.hash, requestHash)) {
            return new Response(422, "key reused with different body");
        }
        if (first.state == State.IN_PROGRESS) {
            return new Response(409, "request in progress");
        }
        return first.resp;
    }
}`,
      hints: [
        'Dùng {{ConcurrentHashMap}} và {{putIfAbsent}} để claim key một cách atomic: chỉ thread nhận về {{null}} (mình là người đặt đầu tiên) mới được chạy {{work}}.',
        'Lưu một Entry gồm {{state}} (IN_PROGRESS/DONE), {{hash}}, và {{resp}}. Với entry đã có: so hash trước, rồi xét state.',
      ],
      explain: `Điểm mấu chốt là **atomic claim**: {{putIfAbsent}} vừa kiểm tra vừa đặt trong một bước, nên dù 2 thread cùng vào, chỉ 1 thread nhận {{null}} và chạy {{work.get()}}. Thread kia thấy entry {{IN_PROGRESS}} và trả 409 (hoặc, nếu chạy sau khi DONE, trả response cũ).

Nếu dùng {{if (!map.containsKey(k)) map.put(k, ...)}} (check-then-act tách rời), cả hai thread có thể cùng vượt qua {{if}} rồi cùng chạy nghiệp vụ: đây chính là race condition gây trừ tiền 2 lần.

Khi {{work}} ném lỗi, ta {{remove(key)}} để lần retry sau có thể thử lại thật sự (nếu giữ IN_PROGRESS mãi, mọi retry sẽ bị 409 vĩnh viễn). Trong production, phần "claim" thường là câu {{INSERT}} với unique key ở DB để atomic ngay cả khi chạy nhiều instance server.`,
    },
  ],
  check: [
    {
      q: 'Khách bấm "Thanh toán", mạng timeout, client muốn retry. Điều kiện **bắt buộc** để không trừ tiền hai lần?',
      options: [
        'Sinh Idempotency-Key mới cho lần gửi mới',
        'Gửi lại cùng Idempotency-Key và cùng body',
        'Thay POST bằng PUT',
        'Không retry, báo lỗi ngay',
      ],
      answer: 1,
      explain: `**Cùng key và cùng body đúng**: key đại diện cho một thao tác logic, không phải một lần gửi; gửi lại cùng key+body cho server nhận ra trùng và trả kết quả cũ. **Sinh key mới** làm server hiểu đây là giao dịch mới → trừ tiền lần hai. **Thay POST bằng PUT** không hợp: PUT ghi đè tại URI cố định, không dùng để tạo thanh toán. **Không retry** có thể để khách đã bị trừ mà đơn hàng không ghi nhận.`,
    },
    {
      q: 'Server trả 422 khi client retry cùng Idempotency-Key. Nguyên nhân phổ biến nhất?',
      options: [
        'Mất mạng nên phải gửi lại',
        'Body thay đổi giữa các lần retry (ví dụ số tiền khác)',
        'Quên gửi header Accept',
        'Server quá tải',
      ],
      answer: 1,
      explain: `**Body thay đổi đúng**: cùng key nhưng body khác nghĩa là key được dùng nhầm cho một thao tác khác (ví dụ đổi số tiền giữa các lần retry) → server từ chối 422, không chạy. **Mất mạng** là lý do retry, không phải lý do nhận 422. **Quên Accept** không liên quan đến idempotency key. **Server quá tải** trả 429/503, không phải 422.`,
    },
    {
      q: 'Server trả 409 REQUEST_IN_PROGRESS khi client retry. Client nên làm gì?',
      options: [
        'Bấm lại ngay lập tức liên tục',
        'Đợi theo header Retry-After, rồi gửi lại cùng key',
        'Trả lỗi cho người dùng ngay',
        'Tăng số lần retry trong SDK',
      ],
      answer: 1,
      explain: `**Đợi theo Retry-After rồi gửi lại cùng key đúng**: 409 cho biết lần trước vẫn đang chạy, client không được bỏ qua hay bấm lại liên tục (tạo retry storm). **Trả lỗi ngay** bỏ lỡ giao dịch đang xử lý thành công. **Tăng số lần retry** không giải quyết được yêu cầu chờ.`,
    },
    {
      q: 'GET /accounts/42 có cần gửi Idempotency-Key không?',
      options: [
        'Cần, mọi request đều phải có key',
        'Không cần — GET đã idempotent và safe',
        'Chỉ cần khi dữ liệu lớn',
        'Cần chỉ khi gọi qua gateway',
      ],
      answer: 1,
      explain: `**Không cần đúng**: GET chỉ đọc, không thay đổi trạng thái server (safe) và gọi lại nhiều lần kết quả giống nhau (idempotent), nên không cần key. Key chỉ cần cho POST (tạo/thanh toán) — method không idempotent mà client có thể retry. Kích thước dữ liệu hay có gateway hay không không thay đổi quy tắc này.`,
    },
  ],
  related: ['api-015', 'api-011', 'api-002'],
  tags: ['idempotency', 'payment', 'concurrency', 'REST', 'retry'],
},

{
  id: 'lesson-api-005',
  track: 'api',
  order: 5,
  title: 'Phân trang API: cursor (keyset) vs offset/limit',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích được vì sao OFFSET lớn chậm và vì sao offset gây trùng/sót bản ghi khi dữ liệu bị chèn/xoá giữa các trang',
    'Hiểu cơ chế cursor (keyset pagination): mã hoá vị trí (createdAt, id), truy vấn "sau mốc này", sort ổn định',
    'Cài được CursorPager trong Java thuần trả items + nextCursor (Base64 của "createdAt|id") không trùng không sót khi có chèn thêm',
  ],
  body: `### Cái gì: phân trang là gì
**Tóm tắt:** Phân trang (pagination) chia một danh sách lớn thành nhiều trang nhỏ để API không trả hàng triệu bản ghi một lúc. Hai cách phổ biến: **offset/limit** ("bỏ qua N bản ghi đầu") và **cursor/keyset** ("lấy các bản ghi sau mốc X").

**Thuật ngữ lần đầu gặp:**
- **Offset**: số bản ghi cần bỏ qua tính từ đầu. Ví dụ đời thường: đọc sách từ trang 101 nghĩa là bỏ qua 100 trang đầu.
- **Cursor (con trỏ vị trí)**: một mốc đánh dấu "tôi đang ở đây". Ví dụ đời thường: cái kẹp sách đánh dấu trang bạn đọc dở, dù ai có rút thêm trang ở trước thì kẹp vẫn chỉ đúng chỗ bạn dở.
- **Keyset pagination**: dùng giá trị của (các) cột đã sắp xếp làm cursor, thay vì đếm vị trí. "Keyset" = tập khoá định vị.
- **Ổn định (stable sort)**: thứ tự sắp xếp không đổi khi có phần tử bằng nhau; thường đạt bằng cách thêm một cột duy nhất (như {{id}}) làm tiêu chí phụ.
- **Base64**: cách mã hoá dữ liệu nhị phân/chuỗi thành chuỗi ký tự an toàn để đặt trong URL; không phải mã hoá bí mật.

### Vì sao cần: offset chậm và sai khi dữ liệu thay đổi
**Offset chậm ở trang sâu:** {{SELECT * FROM orders ORDER BY created_at DESC LIMIT 20 OFFSET 100000}} buộc DB vẫn phải duyệt và bỏ qua 100.000 dòng đầu rồi mới lấy 20 dòng. Trang càng sâu càng chậm (O(offset + limit)).

**Offset trùng/sót khi có chèn/xoá:** Bạn đang xem trang 1 (bản ghi A, B). Trước khi bạn sang trang 2 (OFFSET 2), có bản ghi mới X được chèn lên đầu. Danh sách giờ là X, A, B. Trang 2 với OFFSET 2 sẽ trả B lần nữa (trùng), còn nếu có bản ghi bị xoá bạn có thể bị sót. Đây là lỗi rất hay gặp ở feed/thông báo realtime.

| | Offset/limit | Cursor/keyset |
|---|---|---|
| Cú pháp | {{?page=5001}} hoặc {{?offset=100000&limit=20}} | {{?cursor=abc&limit=20}} |
| Trang sâu | Chậm (quét bỏ offset dòng) | Nhanh đều (đi thẳng tới mốc nhờ index) |
| Chèn/xoá giữa chừng | Dễ trùng/sót | Không trùng, không sót (bám theo mốc) |
| Nhảy tới trang N tuỳ ý | Được | Không trực tiếp (chỉ đi tiếp/lùi) |
| Triển khai | Đơn giản | Cần sort ổn định + mã hoá cursor |

### Hoạt động thế nào: cursor mã hoá (createdAt, id)
Chọn cột sắp xếp có thứ tự ổn định, ví dụ {{(createdAt DESC, id DESC)}} (id làm tiêu chí phụ để phá vỡ trường hợp cùng thời gian). Trang đầu:
- Query: lấy 20 bản ghi mới nhất (không cần WHERE theo cursor).
- {{nextCursor}} = Base64 của "{{createdAt}}|{{id}}" của **bản ghi cuối** trang.

Trang sau, client gửi lại {{cursor}}:
- Giải mã ra {{(t, i)}}.
- Query: {{WHERE (createdAt < t) OR (createdAt = t AND id < i) ORDER BY createdAt DESC, id DESC LIMIT 20}}.
- DB dùng index trên {{(createdAt, id)}} để nhảy thẳng tới mốc, không quét bỏ.

Vì ta bám theo giá trị mốc chứ không đếm vị trí, một bản ghi mới chèn "phía trên" (mới hơn mốc) không làm đổi tập bản ghi "sau mốc". Không trùng, không sót.

### Ví dụ cụ thể (Java thuần, mô phỏng)
~~~java
import java.util.*;

class Item {
    final long createdAt; final long id; final String name;
    Item(long createdAt, long id, String name){ this.createdAt=createdAt; this.id=id; this.name=name; }
}

class PageResult { final List<Item> items; final String nextCursor;
    PageResult(List<Item> items, String nextCursor){ this.items=items; this.nextCursor=nextCursor; } }

class CursorPager {
    static PageResult page(List<Item> sortedData, String cursor, int size) {
        long ct = Long.MAX_VALUE, ci = Long.MAX_VALUE;          // trang đầu: không chặn
        if (cursor != null && !cursor.isEmpty()) {
            String dec = new String(Base64.getUrlDecoder().decode(cursor));
            String[] p = dec.split("[|]");                     // "createdAt|id"
            ct = Long.parseLong(p[0]); ci = Long.parseLong(p[1]);
        }
        List<Item> out = new ArrayList<>();
        for (Item it : sortedData) {                              // sortedData: DESC (createdAt,id)
            boolean after = (it.createdAt < ct) || (it.createdAt == ct && it.id < ci);
            if (after) { out.add(it); if (out.size() == size) break; }
        }
        String next = null;
        if (out.size() == size) {
            Item last = out.get(out.size() - 1);
            next = Base64.getUrlEncoder().withoutPadding()
                    .encodeToString((last.createdAt + "|" + last.id).getBytes());
        }
        return new PageResult(out, next);
    }
}
~~~

**Minh hoạ không trùng/sót:** trang 1 trả [A, B], cursor trỏ sau B. Có bản ghi X mới chèn lên đầu danh sách. Trang 2 hỏi "sau B" → vẫn trả [C, D], không lặp A/B và không sót C/D, dù X chen ngang.

~~~flow
title: Chèn X giữa hai trang, offset trùng còn cursor không
dir: TB
p1[Trang 1 là A, B, cursor sau B] -> x[Bản ghi X chèn lên đầu danh sách]
x -> off[Trang 2 bằng OFFSET 2]
off -> dup((Lấy lại B, bị trùng))
x -> cur[Trang 2 hỏi các bản ghi sau mốc B]
cur -> ok((Lấy C, D, không trùng không sót))
~~~
Ý chính: offset đếm vị trí nên bị lệch khi chèn; cursor bám mốc B nên trang sau vẫn đúng.

### Lỗi hay gặp
- **Sort không ổn định**: chỉ {{ORDER BY createdAt}} mà nhiều bản ghi cùng {{createdAt}} → thứ tự giữa chúng không xác định, cursor có thể bỏ sót/lặp. Luôn thêm cột duy nhất ({{id}}) làm tie-breaker.
- **Cursor lộ thông tin nội bộ nhạy cảm**: cursor chỉ là vị trí, nhưng đừng nhét dữ liệu bí mật; có thể ký (HMAC) nếu sợ client sửa cursor để dò dữ liệu.
- **Dùng offset cho feed vô hạn**: feed thêm liên tục + người dùng cuộn sâu → vừa chậm vừa trùng. Feed/notification gần như luôn nên dùng cursor.
- **Quên index (createdAt, id)**: không có index thì truy vấn cursor vẫn quét bảng, mất lợi thế tốc độ.

### Liên hệ phỏng vấn
Câu hay hỏi: "Thiết kế API phân trang cho feed 10 triệu bản ghi?" Trả lời: (1) dùng cursor (keyset) trên {{(createdAt, id)}} để tránh quét offset và tránh trùng/sót khi có bài mới; (2) cursor là Base64 (tuỳ chọn ký HMAC) của mốc cuối trang; (3) index kép {{(createdAt DESC, id DESC)}}; (4) so sánh offset chỉ phù hợp màn hình admin cần nhảy trang và dữ liệu ít biến động. Nêu được ví dụ "chèn bản ghi mới giữa hai lần tải trang" là cộng điểm thực tế.

> **Senior tip:** Trả {{nextCursor: null}} (hoặc bỏ field) ở trang cuối để client biết dừng, tránh vòng lặp vô hạn. Với dữ liệu cho phép "nhảy trang" (bảng quản trị), có thể dùng offset nhưng vẫn nên đặt trần offset tối đa; với API public/volume lớn, cursor gần như luôn là lựa chọn đúng.`,
  exercises: [
    {
      title: 'CursorPager.page: phân trang cursor không trùng không sót',
      prompt: `Viết {{class CursorPager}} với method:
{{static PageResult page(List<Item> sortedData, String cursor, int size)}}

- {{Item}} có {{final long createdAt; final long id; final String name;}} và constructor {{Item(long createdAt, long id, String name)}}.
- {{PageResult}} có {{final List<Item> items; final String nextCursor;}} và constructor {{PageResult(List<Item> items, String nextCursor)}}.
- {{sortedData}} đã sắp xếp **giảm dần** theo {{(createdAt, id)}} (mới nhất trước). Danh sách này có thể được thêm phần tử mới ở đầu giữa các lần gọi {{page}} (mô phỏng dữ liệu mới chèn vào).
- {{cursor == null}} hoặc rỗng: trả trang đầu tiên (tối đa {{size}} phần tử đầu danh sách).
- Ngược lại: giải mã cursor (Base64 của chuỗi {{"createdAt|id"}}) và trả tối đa {{size}} phần tử **đứng sau** mốc đó theo đúng thứ tự giảm dần.
- {{nextCursor}} là Base64 của {{"createdAt|id"}} của **phần tử cuối** trong {{items}} trả về; nếu không còn phần tử phía sau thì {{nextCursor = null}}.
- Yêu cầu: khi có phần tử mới chèn vào đầu {{sortedData}} giữa trang 1 và trang 2, việc dùng {{nextCursor}} của trang 1 vẫn cho kết quả **không trùng, không sót** so với tập phần tử cũ.`,
      starter: `import java.util.*;

class Item {
    final long createdAt;
    final long id;
    final String name;
    Item(long createdAt, long id, String name) { this.createdAt = createdAt; this.id = id; this.name = name; }
}

class PageResult {
    final List<Item> items;
    final String nextCursor;
    PageResult(List<Item> items, String nextCursor) { this.items = items; this.nextCursor = nextCursor; }
}

class CursorPager {
    static PageResult page(List<Item> sortedData, String cursor, int size) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.*;
public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    static String ids(List<Item> items) {
        StringBuilder b = new StringBuilder();
        for (Item it : items) { if (b.length() > 0) b.append(','); b.append(it.id); }
        return b.toString();
    }
    static List<Item> base() {
        List<Item> a = new ArrayList<>();
        a.add(new Item(100, 5, "E")); a.add(new Item(90, 4, "D"));
        a.add(new Item(80, 3, "C")); a.add(new Item(70, 2, "B")); a.add(new Item(60, 1, "A"));
        return a; // DESC by (createdAt,id)
    }
    public static void main(String[] args) {
        // 1. trang đầu
        PageResult p1 = CursorPager.page(base(), null, 2);
        check("first page items", "5,4".equals(ids(p1.items)), "ids=" + ids(p1.items));
        check("first page has next", p1.nextCursor != null && !p1.nextCursor.isEmpty(), "next=" + p1.nextCursor);

        // 2. trang hai dùng cursor trang một
        PageResult p2 = CursorPager.page(base(), p1.nextCursor, 2);
        check("second page items", "3,2".equals(ids(p2.items)), "ids=" + ids(p2.items));

        // 3. trang cuối nextCursor null
        PageResult p3 = CursorPager.page(base(), p2.nextCursor, 2);
        check("last page items", "1".equals(ids(p3.items)), "ids=" + ids(p3.items));
        check("last page next null", p3.nextCursor == null, "next=" + p3.nextCursor);

        // 4. chèn bản ghi mới ở đầu giữa trang 1 và trang 2: không trùng, không sót
        List<Item> changed = base();
        changed.add(0, new Item(110, 6, "F")); // phần tử mới nhất, chen đầu
        PageResult p2b = CursorPager.page(changed, p1.nextCursor, 2); // dùng cursor cũ (trỏ sau id=4)
        check("insert at head: no dup/gap", "3,2".equals(ids(p2b.items)), "ids=" + ids(p2b.items));

        // 5. size >= tổng số phần tử: trả hết, next null
        PageResult all = CursorPager.page(base(), null, 10);
        check("all items one page", "5,4,3,2,1".equals(ids(all.items)) && all.nextCursor == null, "ids=" + ids(all.items) + " next=" + all.nextCursor);

        // 6. tie-breaker theo id khi createdAt bằng nhau
        List<Item> tie = new ArrayList<>();
        tie.add(new Item(100, 9, "X")); tie.add(new Item(100, 8, "Y")); tie.add(new Item(100, 7, "Z"));
        PageResult t1 = CursorPager.page(tie, null, 1);
        PageResult t2 = CursorPager.page(tie, t1.nextCursor, 2);
        check("stable with tie-breaker", "9".equals(ids(t1.items)) && "8,7".equals(ids(t2.items)), "t1=" + ids(t1.items) + " t2=" + ids(t2.items));

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

class Item {
    final long createdAt;
    final long id;
    final String name;
    Item(long createdAt, long id, String name) { this.createdAt = createdAt; this.id = id; this.name = name; }
}

class PageResult {
    final List<Item> items;
    final String nextCursor;
    PageResult(List<Item> items, String nextCursor) { this.items = items; this.nextCursor = nextCursor; }
}

class CursorPager {
    static PageResult page(List<Item> sortedData, String cursor, int size) {
        long ct = Long.MAX_VALUE, ci = Long.MAX_VALUE;
        if (cursor != null && !cursor.isEmpty()) {
            String dec = new String(Base64.getUrlDecoder().decode(cursor));
            String[] p = dec.split("[|]");
            ct = Long.parseLong(p[0]);
            ci = Long.parseLong(p[1]);
        }
        List<Item> out = new ArrayList<>();
        for (Item it : sortedData) {
            boolean after = (it.createdAt < ct) || (it.createdAt == ct && it.id < ci);
            if (after) {
                out.add(it);
                if (out.size() == size) break;
            }
        }
        String next = null;
        if (out.size() == size) {
            Item last = out.get(out.size() - 1);
            next = Base64.getUrlEncoder().withoutPadding().encodeToString((last.createdAt + "|" + last.id).getBytes());
        }
        return new PageResult(out, next);
    }
}`,
      hints: [
        'Giải mã cursor: {{new String(Base64.getUrlDecoder().decode(cursor))}} cho chuỗi {{"createdAt|id"}}, rồi {{split("\\\\|")}} (trong Java string cần escape dấu | cho regex, và trong template literal cần thêm một lớp \\).',
        'Phần tử "đứng sau" mốc (ct, ci) theo thứ tự giảm dần (createdAt, id) khi {{createdAt < ct || (createdAt == ct && id < ci)}}. Trang đầu thì coi mốc là vô cực để lấy từ đầu.',
        'Chỉ đặt {{nextCursor}} khi trang đầy ({{items.size() == size}}); trang cuối trả {{null}}.',
      ],
      explain: `Cursor là "cái kẹp sách": ta so sánh giá trị (createdAt, id) thay vì đếm vị trí. Khi có phần tử mới chèn vào đầu danh sách, các phần tử cũ vẫn giữ nguyên giá trị (createdAt, id), nên điều kiện "sau mốc" vẫn chọn đúng tập phần tử kế tiếp: không trùng, không sót.

Hai điểm dễ sai: (1) quên tie-breaker {{id}} khi {{createdAt}} bằng nhau khiến phần tử cùng mốc bị lặp/bỏ sót; (2) luôn trả {{nextCursor}} kể cả trang cuối làm client lặp vô hạn. Kiểm tra {{out.size() == size}} là cách đơn giản (chấp nhận một lần gọi thừa ở biên); cách chặt hơn là lấy thêm 1 phần tử để biết còn hay không.

Ở API thật, thay vì duyệt list trong bộ nhớ, ta đưa điều kiện "sau mốc" vào câu SQL với index {{(createdAt DESC, id DESC)}} để DB nhảy thẳng tới mốc.`,
    },
  ],
  check: [
    {
      q: 'Vì sao {{SELECT ... LIMIT 20 OFFSET 100000}} thường chậm hơn nhiều so với truy vấn dùng cursor ở trang tương đương?',
      options: [
        'Vì LIMIT không hoạt động khi có OFFSET',
        'Vì DB vẫn phải duyệt/bỏ qua 100000 dòng trước khi lấy 20 dòng, trong khi cursor dùng mốc + index để đi thẳng tới vị trí',
        'Vì cursor không cần ORDER BY',
        'Vì OFFSET bắt buộc trả về toàn bộ bảng',
      ],
      answer: 1,
      explain: `Offset không "nhảy cóc": DB phải thực hiện công việc tạo ra 100000 dòng đầu rồi loại bỏ. Cursor/keyset đặt điều kiện {{WHERE (createdAt, id) < (t, i)}} khớp index, nên chỉ đọc vùng cần thiết. Trang càng sâu, offset càng chậm tuyến tính; cursor gần như đều.`,
    },
    {
      q: 'Người dùng đang xem trang 1 (offset) của feed. Trước khi họ tải trang 2, một bài viết mới được đăng lên đầu feed. Hệ quả thường gặp là gì?',
      options: [
        'Trang 2 trả đúng như cũ, không ảnh hưởng',
        'Trang 2 có thể lặp lại một mục đã thấy ở trang 1 và/hoặc bỏ sót một mục (do các phần tử bị đẩy dịch)',
        'Server tự động chuyển sang cursor',
        'Trang 1 bị xoá khỏi DB',
      ],
      answer: 1,
      explain: `Offset đếm theo vị trí: chèn 1 phần tử lên đầu làm mọi phần tử cũ dịch xuống 1 bậc. Trang 2 (bỏ qua N) giờ bỏ qua cả phần tử mới, nên phần tử cuối trang 1 cũ rơi vào trang 2 (trùng) và chuỗi bị lệch. Cursor bám theo giá trị mốc nên không bị hiệu ứng này.`,
    },
    {
      q: 'Khi thiết kế cursor cho danh sách sắp xếp theo {{createdAt DESC}}, vì sao nên thêm {{id}} làm tiêu chí phụ (ORDER BY createdAt DESC, id DESC)?',
      options: [
        'Để truy vấn trông phức tạp hơn',
        'Để sort ổn định khi nhiều bản ghi cùng createdAt, tránh bỏ sót/lặp phần tử có cùng mốc thời gian',
        'Vì Base64 chỉ mã hoá được số nguyên',
        'Vì index không hoạt động trên cột thời gian',
      ],
      answer: 1,
      explain: `Nếu chỉ sort theo {{createdAt}} và nhiều bản ghi cùng giá trị, thứ tự tương đối giữa chúng không xác định giữa các truy vấn; cursor đặt tại một mốc thời gian đó có thể bỏ sót hoặc lặp các bản ghi "đồng hạng". Thêm {{id}} (duy nhất) làm tie-breaker tạo thứ tự toàn phần, ổn định, và cursor {{(createdAt, id)}} định vị chính xác.`,
    },
    {
      q: 'Khi nào offset/limit vẫn là lựa chọn chấp nhận được so với cursor?',
      options: [
        'Khi làm feed mạng xã hội vô hạn cho hàng triệu người dùng',
        'Khi cần "nhảy tới trang 50" trong màn hình quản trị, tập dữ liệu nhỏ/ít biến động và trang sâu hiếm',
        'Khi dữ liệu thay đổi liên tục từng giây',
        'Offset luôn tốt hơn cursor trong mọi trường hợp',
      ],
      answer: 1,
      explain: `Offset cho phép nhảy trang tuỳ ý và triển khai đơn giản, phù hợp màn hình admin nội bộ với dữ liệu tương đối ổn định, ít bản ghi, không cuộn sâu vô hạn. Với feed realtime, API public volume lớn, hoặc dữ liệu biến động, cursor tránh được cả vấn đề hiệu năng trang sâu lẫn trùng/sót khi chèn/xoá.`,
    },
  ],
  related: ['api-001', 'api-014', 'api-015'],
  tags: ['pagination', 'cursor', 'keyset', 'offset', 'REST', 'performance'],
},
{
  id: 'lesson-api-006',
  track: 'api',
  order: 6,
  title: '429 Too Many Requests: Retry-After, RateLimit-* và client tôn trọng giới hạn',
  level: 'senior',
  minutes: 40,
  goals: [
    'Giải thích được 429 khác 403 và khác 503 ở đâu, và vì sao client cần {{Retry-After}} thay vì tự đoán',
    'Đọc và viết đúng các header {{Retry-After}}, {{RateLimit-Limit}}, {{RateLimit-Remaining}}, {{RateLimit-Reset}}',
    'Viết client retry đúng: backoff tăng dần + jitter xác định, tôn trọng Retry-After, không retry POST thiếu {{Idempotency-Key}}',
    'Chọn được thuật toán rate limit (fixed window, sliding window, token bucket) và nơi đặt bộ đếm khi chạy nhiều instance',
  ],
  body: `### Cái gì: 429 là lời từ chối "có hẹn giờ quay lại"
**Tóm tắt:** {{429 Too Many Requests}} nghĩa là request hoàn toàn hợp lệ (đúng token, đúng cú pháp) nhưng client đang gọi **quá nhanh** nên server tạm từ chối. Nó khác {{401}}/{{403}} (vấn đề danh tính/quyền, retry vô ích) và khác {{503}} (server quá tải hoặc đang bảo trì, không phải do client). Điểm làm 429 hữu ích: header {{Retry-After}} — server nói luôn **bao lâu nữa thì quay lại**, client không phải đoán.

Thuật ngữ xuất hiện lần đầu, đọc chậm vì mọi ví dụ dưới đây dùng lại:
- **Rate limit (giới hạn tốc độ)**: trần số request một client được gửi trong một đơn vị thời gian, ví dụ 100 request/phút cho mỗi API key. Giống đèn tín hiệu cho phép tối đa 600 xe mỗi giờ qua một ngã tư.
- **Quota (hạn mức theo kỳ)**: tổng lượng được dùng trong kỳ dài hơn, ví dụ 1 triệu request/tháng. Rate limit bảo vệ CPU và pool kết nối; quota bảo vệ năng lực vận hành và hoá đơn.
- **Throttle (bóp lưu lượng)**: làm client chậm lại thay vì chặn hẳn, ví dụ xếp hàng đợi hoặc cắt băng thông.
- **Backoff (lùi)**: nghỉ mỗi lúc một lâu hơn giữa các lần thử lại: 100ms, 200ms, 400ms…
- **Jitter (nhiễu ngẫu nhiên)**: cộng thêm một phần ngẫu nhiên vào thời gian nghỉ. Hình dung 5.000 client cùng nhận 429 lúc 10:00:00 và cùng hẹn retry đúng 10 giây sau — nếu không có jitter, cả 5.000 request ập tới trong cùng một giây và làm hệ thống vừa hồi phục gục lần nữa. Jitter dàn trải chúng ra nhiều giây khác nhau.
- **Retry storm (bão thử lại)**: chính hiện tượng vừa mô tả.
- **Retry budget (ngân sách retry)**: trần tỷ lệ request được phép là retry, ví dụ "không quá 20% request trong 10 giây gần nhất". Vượt ngân sách thì coi như lỗi thật, dừng retry và **báo động** thay vì tiếp tục tự đào hố.
- **Idempotent**: gọi một hay nhiều lần với cùng dữ liệu thì trạng thái cuối như nhau (GET, PUT, DELETE). POST thì không, nên retry POST mù có thể trừ tiền hai lần.

### Vì sao cần chặn, và chặn ở đâu
Mỗi request đều chiếm tài nguyên hữu hạn: một thread (Java 21 có thể dùng **virtual thread** — luồng siêu nhẹ do JVM tự quản, tạo hàng triệu cái không tốn RAM như thread hệ điều hành), một slot trong **connection pool** (nhóm kết nối DB được mở sẵn để dùng lại, vì mở kết nối DB mới tốn vài chục ms), vài KB RAM. Không có giới hạn, một client buggy (vòng lặp gọi API không dừng) hoặc một cú sốc traffic (flash sale) sẽ chiếm hết mọi thứ và **tất cả** khách hàng cùng chết — đây là hiệu ứng "một con hư làm hỏng cả đàn".

Chặn phải đặt **trước** tầng nghiệp vụ: tầng gateway/API edge, hoặc một filter/interceptor sớm trong ứng dụng. Nếu request đã vào tới service rồi mới bị từ chối thì DB và pool kết nối đã hứng trọn cú đánh, tức là ta chặn để… bảo vệ cảm giác của lập trình viên chứ không phải bảo vệ hệ thống.

### Các thuật toán đếm request
| Thuật toán | Cách hoạt động | Ưu | Nhược |
|---|---|---|---|
| **Fixed window** (cửa sổ cố định) | Đếm trong ô "phút hiện tại", vượt trần thì chặn, quay số 0 vào đầu phút sau | 1 bộ đếm, cực rẻ | Cho phép lách kiểu burst kép: 100 request lúc 10:00:59 + 100 request lúc 10:01:01 = 200 request trong 2 giây nhưng không lần nào vượt "100/phút" |
| **Sliding window log** (nhật ký cửa sổ trượt) | Lưu timestamp **từng** request, đếm số phần tử trong 60 giây gần nhất | Chính xác tuyệt đối | Tốn nhớ theo số request |
| **Sliding window counter** | Đếm theo cửa sổ hiện tại + tỉ lệ phần đã trôi qua của cửa sổ trước | Rẻ, xấp xỉ đúng | Chỉ là ước lượng |
| **Token bucket** (lọ token) | Lọ sức chứa B, được nạp r token/giây. Mỗi request lấy 1 token; lọ cạn thì 429. Hết tốc lực rồi vẫn "burst" được B request liên tiếp | Cho phép burst tự nhiên, chỉ cần 2 số (tokens, lastRefill) để mô tả **một client**, nên mới chạy được ở **API edge** (tầng cửa ngõ, nơi request đầu tiên chạm hệ thống bạn — thường là gateway) | Tính đúng hơn fixed window một chút; cần xử lý đồng bộ khi nhiều thread cùng lấy token |

Token bucket là lựa chọn phổ biến nhất cho API công khai vì nó mô tả đúng ý "trung bình 100/phút, vẫn được burst ngắn trong giới hạn".

~~~java
// Mot lo token thu thuan JDK: suc chua 100 token, nap day 100 token moi 60 giay.
class TokenBucket {
    private static final double CAPACITY = 100;
    private static final long REFILL_NANOS = 60_000_000_000L;   // 60 giay
    private double tokens = CAPACITY;
    private long last = System.nanoTime();

    synchronized boolean tryConsume() {
        long now = System.nanoTime();
        tokens = Math.min(CAPACITY, tokens + (now - last) / (double) REFILL_NANOS * CAPACITY);
        last = now;
        if (tokens < 1) return false;
        tokens -= 1;
        return true;
    }

    // Còn bao nhiêu giây thì có lại đủ 1 token? Đây chính là giá trị cho Retry-After.
    synchronized long retryAfterSeconds() {
        double missing = Math.max(0, 1 - tokens);
        return (long) Math.ceil(missing / CAPACITY * 60);
    }
}
~~~

### Header phía server: hai nhóm, đừng nhầm
**Nhóm 1 — {{Retry-After}}** (đi kèm 429 và 503; RFC 9110 định nghĩa nó cho 503 và 3xx, các hãng API dùng cả cho 429). Chỉ có **hai** định dạng:
- Số giây: {{Retry-After: 12}} — "đợi 12 giây". Dễ nhất cho client.
- HTTP-date: {{Retry-After: Wed, 21 Oct 2026 07:28:00 GMT}} — "đợi tới thời điểm này". **Phụ thuộc đồng hồ hai bên**: lệch giờ là lệch thời gian chờ, nên ưu tiên dạng số giây.

**Nhóm 2 — {{RateLimit-*}}** cho client biết **còn bao nhiêu** để tự điều tiết trước khi bị chặn:
- {{RateLimit-Limit}}: hạn mức của cửa sổ (100).
- {{RateLimit-Remaining}}: còn lại bao nhiêu request trong cửa sổ.
- {{RateLimit-Reset}}: **số giây nữa** cửa sổ hồi tokens (bản draft IETF cũ định nghĩa là epoch timestamp; bản draft mới dùng số giây — vì vậy khi đọc API của đối tác, phải tra tài liệu của họ chứ đừng đoán).

Bản draft IETF hiện hành gộp thành một header kiểu structured field, ví dụ {{RateLimit: "account";r=49;t=12}}, cho phép nhiều hạn mức cùng lúc (theo tài khoản, theo IP). Trên thực tế phần lớn API vẫn trả ba header rời, và SDK nào cũng đọc được cả hai nếu bạn viết client tử tế.

Nguyên tắc vàng: **{{RateLimit-Remaining}} là thông tin, {{Retry-After}} là lệnh.** Server vẫn có quyền trả 429 sớm hơn (đang scale-down), nên client chỉ được tin tuyệt đối vào Retry-After.

### Luồng đầy đủ khi có nhiều tầng
~~~seq
title: Client tôn trọng 429 + Retry-After
actors: App | Gateway | Redis | Service
App -> Gateway: GET /orders (ke kem API key)
Gateway -> Redis: tryConsume key=ratelimit:acct42
Redis --> Gateway: OK, con 48 token
Gateway -> Service: forward request
Service --> Gateway: 200 OK, danh sach lenh
Gateway --> App: 200 + RateLimit-Remaining: 47
App -> Gateway: request thu 101 trong cung phut
Gateway -> Redis: tryConsume
Redis --> Gateway: EMPTY, lọ da can
note Gateway: khong forward; sinh 429 tai edge
Gateway --> App: 429 + Retry-After: 12
note App: cho 12s + jitter, chi retry vi GET
App -> Gateway: GET /orders sau 12 giay
Gateway --> App: 200 OK
~~~

Vì sao bộ đếm phải ở **Redis** (Redis = kho lưu giá trị trong RAM, truy cập bằng tên khoá, dùng chung cho mọi instance) mà không ở biến trong JVM? Vì ứng dụng chạy 6 instance sau load balancer: mỗi instance giữ bộ đếm riêng thì hạn mức thực tế thành 600/phút dù bạn công bố 100/phút. Đây là lỗi kinh điển khi scale-out. Đổi lại, mỗi request thêm một round-trip Redis (vài ms), nên người ta thường đếm **cục bộ + tổng** (mỗi instance giữ hạn mức nháp, định kỳ báo về Redis để trừ dần) hoặc dùng Redis với lệnh nguyên tử {{EVAL}} một lượt.

### Client đúng cách: viết một lần, mọi SDK dùng chung
~~~java
Response send(Request req) {
    int attempt = 0;
    while (true) {
        attempt++;
        Response r = http.execute(req);
        boolean retryable = (r.status() == 429 || r.status() == 503);
        boolean safe = !req.method().equals("POST") || req.header("Idempotency-Key") != null;
        if (!retryable || !safe || attempt >= MAX_ATTEMPTS) return r;
        sleep(backoff(r, attempt));        // chi cho phep ngat giua chung khi caller het tong thoi gian cho
    }
}

long backoff(Response r, int attempt) {
    String ra = r.header("Retry-After");
    if (ra != null) return retryAfterMillis(ra);          // 1) server noi gì thì nghe cái đó
    long d = Math.min(MAX_DELAY, BASE_DELAY << (attempt - 1));  // 2) exponential: 100, 200, 400...
    return d / 2 + random.nextLong(d / 2 + 1);            // 3) "equal jitter": [d/2, d]
}
~~~
Bốn quyết định thiết kế cần nói được khi phỏng vấn:
1. **Nghe {{Retry-After}} trước**, chỉ tự tính khi server không nói. Server biết lọ token của bạn bao giờ hồi phục, client thì không.
2. **Backoff luỹ thừa** (mỗi lần thử nhân đôi) để dàn tải, **chặn trần** (cap) ở ví dụ 10–30 giây để không chờ tới hết deadline người dùng.
3. **Jitter** để hàng nghìn client không retry cùng một instant. Hai biến thể hay nhắc: *full jitter* ({{random(0, d)}}) và *equal jitter* ({{d/2 + random(0, d/2)}} — vẫn đảm bảo nghỉ đủ lâu, ít dồn hơn).
4. **Không retry request không idempotent.** POST không có {{Idempotency-Key}} thì 429 là "hãy gọi lại sau khi tạo key mới", không phải "gửi lại y như cũ". Nếu bắt buộc retry POST, phải gửi lại **cùng một** key (bài 3 và 4 của track này).

Ngoài ra cần một **tổng deadline**: 5 lần retry với backoff có thể tiêu tốn hơn 30 giây, trong khi người dùng đã rời màn hình từ giây thứ 3. SDK tốt luôn nhận {{timeout}} từ caller và huỷ giữa chừng khi hết thời gian.

### Lỗi hay gặp
- **Trả 429 mà không có {{Retry-After}}**: client buộc phải đoán, đa số đoán "ngay lập tức" → tự sinh ra retry storm.
- **Đếm theo IP** với khách hàng đi qua proxy công ty: 200 nhân viên dùng chung một IP, cả công ty bị chặn vì một người. Phải đếm theo API key/user, IP chỉ là lớp phụ.
- **Mỗi instance một hạn mức** như đã nói ở trên.
- **Retry sập nguồn lỗi**: retry chỉ dành cho lỗi **tạm thời** (429, 503, timeout mạng). Retry khi nhận {{400}}/{{401}}/{{403}}/{{422}} chỉ làm chậm người dùng và che mất bug thật.
- **Quên ngân sách retry và cảnh báo**: nếu 429 kéo dài thì đó là sự cố, không phải thứ để SDK âm thầm xử lý. Đếm số lần retry và đẩy lên metrics.
- **Để retry phá deadline của caller** hoặc retry mãi không dừng (thiếu {{maxAttempts}}) — vòng lặp vô hạn khi server lỗi dai dẳng.
- **Bỏ sót cảnh báo ở client**: 429 nên được log với nhãn riêng; nếu gộp chung vào "lỗi mạng" thì sáng hôm sau không ai biết mình đã bị đối tác chặn.

### Liên hệ phỏng vấn
Câu điển hình: "API công khai của bạn chạy 8 instance sau load balancer, đối tác phàn nàn bị 429 oan. Điều tra và sửa thế nào?" Cấu trúc trả lời ăn điểm:
1. **Xác định chỗ đếm**: 8 instance mỗi cái một bộ đếm trong JVM → hạn mức thực tế gấp 8 và không ổn định theo định tuyến; chuyển bộ đếm ra Redis (lệnh nguyên tử) hoặc xuống API gateway.
2. **Kiểm tra đơn vị tính**: đếm theo IP hay theo API key? Sau NAT công ty thì IP là đơn vị sai.
3. **Chất lượng response**: 429 có {{Retry-After}} và {{RateLimit-Remaining}} chưa; có {{Request-Id}} để đối chiếu log hai bên không.
4. **Phía client**: SDK có backoff + jitter, có maxAttempts, có tôn trọng tính idempotent không.
5. **Chính sách**: hạn mức theo khách hàng (tier), theo endpoint ({{POST /payments}} đắt hơn {{GET /health}}), và cần cả **công cụ tự phục vụ** để khách thấy mức dùng của họ.

Điểm cộng: nói được rằng rate limit là một phần của **graceful degradation** (hệ thống chủ động hy sinh một phần dịch vụ để phần còn lại sống) — chặn đúng đối tượng để 99% khách hàng tốt vẫn chạy, thay vì để hệ thống chết chung.

> **Senior tip:** Ba chi tiết phân biệt người từng vận hành API công khai. (1) Luôn trả {{Retry-After}} cho 429 **và** 503, kể cả khi bạn chỉ ước lượng "1 giây" — con số sai vẫn tốt hơn không có gì. (2) Trả 429 **càng sớm càng tốt**: ở edge, trước khi giải JWT và trước khi chạm DB; nếu filter rate limit chạy sau filter auth thì kẻ tấn công vẫn làm bạn tốn tài nguyên xác thực. (3) Cân nhắc 429 **trước cả request**: nếu {{RateLimit-Remaining}} = 0 thì chủ động chờ 150ms thay vì gọi và nhận 429 — bạn giảm được một vòng round-trip cho cả hai bên, và đối tác không bị tính là "khách hàng có lỗi".`,
  exercises: [
    {
      title: 'RetryClient: đọc Retry-After, backoff + jitter xác định, không retry POST thiếu Idempotency-Key',
      prompt: `Viết {{class RetryClient}} gọi một server giả theo đúng hợp đồng dưới đây. Mọi thứ đều **xác định** (deterministic): có đồng hồ giả, không được dùng {{Thread.sleep}}, không dùng thời gian thực.

Các loại có sẵn (đừng đổi chữ ký):
- {{FakeServer}} — interface có đúng một method, {{Response handle(Request req)}}, server giả trả về một {{Response}} cho mỗi lần được gọi.
- {{record Request(String method, String path, Map<String, String> headers)}} — {{header(name)}} tra cứu **không phân biệt hoa thường**.
- {{record Response(int status, Map<String, String> headers)}} — khoá header trong map này đã là chữ thường; {{header(name)}} lấy theo tên.
- {{class FakeClock}} — {{long now()}}, {{void advance(long deltaMillis)}}.
- {{class RetryPolicy}} — {{int maxAttempts}} (tổng số lần gọi server, tính cả lần đầu, >= 1), {{long baseDelayMs}}, {{long maxDelayMs}} (trần của bước lùi), {{long seed}}.

Chữ ký phải cài: {{Response send(Request req)}}.

Luật xử lý, áp dụng theo thứ tự:
1. Gọi {{server.handle(req)}}. Đếm số lần đã gọi là {{attempt}} (lần đầu là 1).
2. Trả ngay {{resp}} (không chờ) nếu **ít nhất một** điều kiện sau đúng:
   - {{resp.status()}} không phải 429 và không phải 503.
   - {{attempt >= policy.maxAttempts}} (hết ngân sách thử — trả về chính response cuối cùng nhận được).
   - {{req.method()}} là {{POST}} và request **không** có header {{Idempotency-Key}}. Lý do: retry một request không idempotent có thể tạo bản ghi trùng, an toàn còn hơn lịch sự.
3. Ngược lại, tính thời gian chờ {{wait}} rồi gọi {{clock.advance(wait)}} và quay lại bước 1:
   - Nếu {{resp}} có header {{retry-after}} không rỗng thì **dùng nó**, bỏ qua backoff và jitter. {{retry-after}} là số nguyên giây (ví dụ {{"7"}} nghĩa là 7000 ms) **hoặc** một HTTP-date theo RFC 1123 (ví dụ {{"Tue, 14 Nov 2023 22:13:50 GMT"}}); với HTTP-date, {{wait}} = thời điểm đó trừ {{clock.now()}}, tối thiểu 0. Giá trị giây âm được coi là 0.
   - Nếu không có {{retry-after}}: {{d = min(maxDelayMs, baseDelayMs * 2^(attempt-1))}}, sau đó áp jitter nửa-và-nửa: {{wait = d/2 + jitter}} với {{jitter}} nằm trong {{[0, d/2]}}.
   - {{jitter}} phải **xác định**: mỗi lần gọi {{send}}, tạo đúng một {{SplittableRandom}} với seed {{policy.seed ^ (req.method() + " " + req.path()).hashCode()}}, rồi mỗi lần retry lấy {{rnd.nextLong(d / 2 + 1)}}. Cùng một request, cùng seed thì phải ra cùng một dãy thời gian chờ.
4. Response cuối cùng nhận được là kết quả trả về (kể cả khi vẫn là 429).`,
      starter: `import java.time.*;
import java.time.format.DateTimeFormatter;

interface FakeServer {
    Response handle(Request req);
}

record Request(String method, String path, Map<String, String> headers) {
    Request {
        Map<String, String> norm = new LinkedHashMap<>();
        for (Map.Entry<String, String> e : headers.entrySet()) norm.put(e.getKey().toLowerCase(Locale.ROOT), e.getValue());
        headers = norm;
    }
    Request(String method, String path) { this(method, path, Map.of()); }
    String header(String name) { return headers.get(name.toLowerCase(Locale.ROOT)); }
}

record Response(int status, Map<String, String> headers) {
    Response(int status) { this(status, Map.of()); }
    String header(String name) { return headers.get(name); }
}

class FakeClock {
    private long ms;
    FakeClock(long startMillis) { this.ms = startMillis; }
    long now() { return ms; }
    void advance(long deltaMillis) { this.ms += deltaMillis; }
}

class RetryPolicy {
    final int maxAttempts;
    final long baseDelayMs;
    final long maxDelayMs;
    final long seed;
    RetryPolicy(int maxAttempts, long baseDelayMs, long maxDelayMs, long seed) {
        this.maxAttempts = maxAttempts;
        this.baseDelayMs = baseDelayMs;
        this.maxDelayMs = maxDelayMs;
        this.seed = seed;
    }
}

class RetryClient {
    private final FakeServer server;
    private final FakeClock clock;
    private final RetryPolicy policy;

    RetryClient(FakeServer server, FakeClock clock, RetryPolicy policy) {
        this.server = server;
        this.clock = clock;
        this.policy = policy;
    }

    Response send(Request req) {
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
    static void inRange(long lo, long hi, long v) {
        if (v < lo || v > hi) throw new AssertionError("expected in [" + lo + "," + hi + "] got " + v);
    }
    static Map<String, String> h(String... kv) {
        Map<String, String> m = new LinkedHashMap<>();
        for (int i = 0; i < kv.length; i += 2) m.put(kv[i], kv[i + 1]);
        return m;
    }
    static class Recorder {
        final List<Long> at = new ArrayList<>();
        final List<Request> seen = new ArrayList<>();
        int calls() { return at.size(); }
        List<Long> gaps() {
            List<Long> d = new ArrayList<>();
            for (int i = 1; i < at.size(); i++) d.add(at.get(i) - at.get(i - 1));
            return d;
        }
    }
    static FakeServer script(FakeClock clock, Recorder rec, Response... responses) {
        return req -> {
            rec.at.add(clock.now());
            rec.seen.add(req);
            int i = rec.calls() - 1;
            return i < responses.length ? responses[i] : responses[responses.length - 1];
        };
    }
    public static void main(String[] args) {
        check("429 rồi 200: chỉ retry đúng 1 lần, chờ trong khoảng backoff", () -> {
            FakeClock clock = new FakeClock(1_000_000L);
            Recorder rec = new Recorder();
            RetryPolicy p = new RetryPolicy(5, 100, 2000, 7L);
            RetryClient c = new RetryClient(script(clock, rec, new Response(429), new Response(200)), clock, p);
            Response r = c.send(new Request("GET", "/orders"));
            eq(200, Integer.valueOf(r.status()));
            eq(2, Integer.valueOf(rec.calls()));
            List<Long> g = rec.gaps();
            eq(1, Integer.valueOf(g.size()));
            inRange(50, 100, g.get(0));
        });
        check("retry-after giây được tôn trọng tuyệt đối, bất chấp jitter", () -> {
            FakeClock clock = new FakeClock(1_000_000L);
            Recorder rec = new Recorder();
            RetryClient c = new RetryClient(
                script(clock, rec, new Response(429, h("retry-after", "7")), new Response(200)), clock, new RetryPolicy(5, 100, 2000, 7L));
            eq(200, Integer.valueOf(c.send(new Request("GET", "/orders")).status()));
            List<Long> g = rec.gaps();
            eq(1, Integer.valueOf(g.size()));
            eq(7000L, g.get(0).longValue());
        });
        check("retry-after kieu HTTP-date tinh theo dong ho gia", () -> {
            FakeClock clock = new FakeClock(1_700_000_000_000L);
            String when = DateTimeFormatter.RFC_1123_DATE_TIME
                .format(ZonedDateTime.ofInstant(Instant.ofEpochMilli(clock.now() + 30_000L), ZoneOffset.UTC));
            Recorder rec = new Recorder();
            RetryClient c = new RetryClient(
                script(clock, rec, new Response(429, h("retry-after", when)), new Response(200)), clock, new RetryPolicy(5, 100, 2000, 3L));
            eq(200, Integer.valueOf(c.send(new Request("GET", "/orders")).status()));
            eq(30000L, rec.gaps().get(0).longValue());
        });
        check("retry-after am duoc coi la 0", () -> {
            FakeClock clock = new FakeClock(500L);
            Recorder rec = new Recorder();
            RetryClient c = new RetryClient(
                script(clock, rec, new Response(429, h("retry-after", "-5")), new Response(200)), clock, new RetryPolicy(5, 100, 2000, 1L));
            eq(200, Integer.valueOf(c.send(new Request("GET", "/orders")).status()));
            eq(500L, clock.now());
            eq(2, Integer.valueOf(rec.calls()));
        });
        check("POST thieu Idempotency-Key: khong bao gio retry du co retry-after", () -> {
            FakeClock clock = new FakeClock(1_000_000L);
            Recorder rec = new Recorder();
            RetryClient c = new RetryClient(
                script(clock, rec, new Response(429, h("retry-after", "1")), new Response(200)), clock, new RetryPolicy(5, 100, 2000, 2L));
            Response r = c.send(new Request("POST", "/payments"));
            eq(429, Integer.valueOf(r.status()));
            eq(1, Integer.valueOf(rec.calls()));
            eq(1_000_000L, clock.now());
        });
        check("POST co Idempotency-Key: duoc retry, gi nguyen header qua moi lan", () -> {
            FakeClock clock = new FakeClock(0L);
            Recorder rec = new Recorder();
            RetryClient c = new RetryClient(
                script(clock, rec, new Response(503), new Response(503), new Response(201)), clock, new RetryPolicy(3, 20, 500, 5L));
            Response r = c.send(new Request("POST", "/payments", h("idempotency-key", "k-1")));
            eq(201, Integer.valueOf(r.status()));
            eq(3, Integer.valueOf(rec.calls()));
            List<Long> g = rec.gaps();
            eq(2, Integer.valueOf(g.size()));
            inRange(10, 20, g.get(0));
            inRange(20, 40, g.get(1));
            for (Request seen : rec.seen) eq("k-1", seen.header("Idempotency-Key"));
        });
        check("ket ngan o maxAttempts va tra nguyen response cuoi", () -> {
            FakeClock clock = new FakeClock(0L);
            Recorder rec = new Recorder();
            RetryClient c = new RetryClient(
                script(clock, rec, new Response(429, h("retry-after", "3"))), clock, new RetryPolicy(3, 100, 5000, 9L));
            Response r = c.send(new Request("GET", "/orders"));
            eq(429, Integer.valueOf(r.status()));
            eq(3, Integer.valueOf(rec.calls()));
            eq(List.of(3000L, 3000L), rec.gaps());
        });
        check("maxAttempts = 1 nghia la khong retry lan nao", () -> {
            FakeClock clock = new FakeClock(0L);
            Recorder rec = new Recorder();
            RetryClient c = new RetryClient(script(clock, rec, new Response(503)), clock, new RetryPolicy(1, 100, 500, 4L));
            eq(503, Integer.valueOf(c.send(new Request("DELETE", "/orders/9")).status()));
            eq(1, Integer.valueOf(rec.calls()));
            eq(0L, clock.now());
        });
        check("mẫu không retry được (500, 403) trả về ngay lập tức", () -> {
            FakeClock clock = new FakeClock(77L);
            Recorder rec = new Recorder();
            RetryClient c = new RetryClient(script(clock, rec, new Response(500), new Response(200)), clock, new RetryPolicy(4, 100, 900, 8L));
            eq(500, Integer.valueOf(c.send(new Request("GET", "/orders")).status()));
            eq(1, Integer.valueOf(rec.calls()));
            eq(77L, clock.now());
        });
        check("backoff tang day nhung bi chan o maxDelayMs", () -> {
            FakeClock clock = new FakeClock(0L);
            Recorder rec = new Recorder();
            RetryClient c = new RetryClient(script(clock, rec,
                new Response(429), new Response(429), new Response(429), new Response(429), new Response(429), new Response(200)),
                clock, new RetryPolicy(6, 100, 400, 3L));
            eq(200, Integer.valueOf(c.send(new Request("GET", "/orders")).status()));
            List<Long> g = rec.gaps();
            eq(5, Integer.valueOf(g.size()));
            inRange(50, 100, g.get(0));
            inRange(100, 200, g.get(1));
            inRange(200, 400, g.get(2));
            inRange(200, 400, g.get(3));
            inRange(200, 400, g.get(4));
        });
        check("cung seed thi cho cung day thoi gian cho (jitter xac dinh)", () -> {
            long start = 10_000L;
            List<Long> first, second;
            {
                FakeClock clock = new FakeClock(start);
                Recorder rec = new Recorder();
                RetryClient c = new RetryClient(script(clock, rec, new Response(429), new Response(429), new Response(429), new Response(200)),
                    clock, new RetryPolicy(5, 100, 5000, 11L));
                c.send(new Request("GET", "/accounts/7"));
                first = rec.gaps();
            }
            {
                FakeClock clock = new FakeClock(start);
                Recorder rec = new Recorder();
                RetryClient c = new RetryClient(script(clock, rec, new Response(429), new Response(429), new Response(429), new Response(200)),
                    clock, new RetryPolicy(5, 100, 5000, 11L));
                c.send(new Request("GET", "/accounts/7"));
                second = rec.gaps();
            }
            eq(3, Integer.valueOf(first.size()));
            eq(first, second);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.time.*;
import java.time.format.DateTimeFormatter;

interface FakeServer {
    Response handle(Request req);
}

record Request(String method, String path, Map<String, String> headers) {
    Request {
        Map<String, String> norm = new LinkedHashMap<>();
        for (Map.Entry<String, String> e : headers.entrySet()) norm.put(e.getKey().toLowerCase(Locale.ROOT), e.getValue());
        headers = norm;
    }
    Request(String method, String path) { this(method, path, Map.of()); }
    String header(String name) { return headers.get(name.toLowerCase(Locale.ROOT)); }
}

record Response(int status, Map<String, String> headers) {
    Response(int status) { this(status, Map.of()); }
    String header(String name) { return headers.get(name); }
}

class FakeClock {
    private long ms;
    FakeClock(long startMillis) { this.ms = startMillis; }
    long now() { return ms; }
    void advance(long deltaMillis) { this.ms += deltaMillis; }
}

class RetryPolicy {
    final int maxAttempts;
    final long baseDelayMs;
    final long maxDelayMs;
    final long seed;
    RetryPolicy(int maxAttempts, long baseDelayMs, long maxDelayMs, long seed) {
        this.maxAttempts = maxAttempts;
        this.baseDelayMs = baseDelayMs;
        this.maxDelayMs = maxDelayMs;
        this.seed = seed;
    }
}

class RetryClient {
    private final FakeServer server;
    private final FakeClock clock;
    private final RetryPolicy policy;

    RetryClient(FakeServer server, FakeClock clock, RetryPolicy policy) {
        this.server = server;
        this.clock = clock;
        this.policy = policy;
    }

    Response send(Request req) {
        SplittableRandom rnd = new SplittableRandom(policy.seed ^ (req.method() + " " + req.path()).hashCode());
        int attempt = 0;
        while (true) {
            attempt++;
            Response resp = server.handle(req);
            boolean retryable = resp.status() == 429 || resp.status() == 503;
            boolean safeToRepeat = !"POST".equals(req.method()) || req.header("Idempotency-Key") != null;
            if (!retryable || !safeToRepeat || attempt >= policy.maxAttempts) return resp;
            clock.advance(waitMillis(resp, attempt, rnd));
        }
    }

    private long waitMillis(Response resp, int attempt, SplittableRandom rnd) {
        Long serverSaid = retryAfterMillis(resp.header("retry-after"), clock.now());
        if (serverSaid != null) return serverSaid;        // server da biet, khong can doan
        long d = policy.baseDelayMs;
        for (int i = 1; i < attempt; i++) d = Math.min(policy.maxDelayMs, d * 2);
        return d / 2 + rnd.nextLong(d / 2 + 1);           // "equal jitter": nua co dinh, nua ngau nhien
    }

    // trả về null nếu header vắng hoặc không parse được (coi như server không nói gì)
    static Long retryAfterMillis(String value, long nowMillis) {
        if (value == null || value.isBlank()) return null;
        String v = value.trim();
        try {
            return Math.max(0L, Long.parseLong(v) * 1000L);       // dang so giay
        } catch (NumberFormatException notSeconds) {
            // lang xuong thu dang HTTP-date
        }
        try {
            long at = Instant.from(DateTimeFormatter.RFC_1123_DATE_TIME.parse(v)).toEpochMilli();
            return Math.max(0L, at - nowMillis);                  // dang moc thoi gian tuyet doi
        } catch (RuntimeException badDate) {
            return null;
        }
    }
}`,
      hints: [
        'Vòng lặp {{while(true)}} với bộ đếm {{attempt}} tăng ở **đầu** mỗi vòng: gọi server trước, rồi mới quyết định có chờ và quay vòng nữa không.',
        'Chưa {{retry-after}} bằng {{Long.parseLong}}; ném {{NumberFormatException}} thì mới thử {{DateTimeFormatter.RFC_1123_DATE_TIME}} và trừ {{clock.now()}}.',
        'Đừng nhân đôi tràn bộ nhớ: thay vì shift {{baseDelayMs << (attempt-1)}}, lặp {{attempt-1}} lần {{d = Math.min(maxDelayMs, d * 2)}}, hoặc tạo {{SplittableRandom}} một lần duy nhất đầu hàm send.',
      ],
      explain: `Ba điều bài tập này dạy, cũng là ba lỗi phổ biến trong SDK thật.

**Một — thứ tự kiểm tra quyết định tính an toàn.** Điều kiện "POST không có {{Idempotency-Key}}" phải chặn retry **trước khi** chờ. Nếu để sau, client vẫn lịch sự chờ 12 giây rồi mới gửi lại một lệnh chuyển tiền có thể đã thành công ở phía server (request timeout ≠ request thất bại — server có thể đã trừ tiền rồi mới chết ở đường về). Đây chính là lý do {{Idempotency-Key}} tồn tại: nó biến một POST không idempotent thành một POST **có thể phát lại**, và đó cũng là lý do client không được tự sinh key mới cho mỗi lần retry — phải giữ nguyên key, như test {{gi nguyen header qua moi lan}} kiểm tra.

**Hai — {{Retry-After}} là lệnh, backoff là phương án dự phòng.** Server giữ lọ token nên biết chính xác khi nào bạn hồi phục; client chỉ đoán. Vì vậy khi có header thì dùng thẳng, không cộng thêm jitter (test {{retry-after giay}} đòi đúng 7000 ms). Khi phải tự tính, công thức an toàn là {{min(cap, base * 2^(attempt-1))}} rồi cắt về nửa trên + nửa ngẫu nhiên — biến thể *equal jitter*. Nếu dùng {{new Random()}} trần, các test của bạn sẽ chạy không xác định; nếu dùng **cùng một** giá cố định cho mọi request thì tất cả client lại retry cùng một nhịp, đúng cái jitter sinh ra để tránh. Mẹo: seed theo {{policy.seed ^ request.hashCode()}} — xác định theo từng request, khác nhau giữa các request.

**Ba — đồng hồ giả biến logic chờ thành logic kiểm chứng được.** Nếu client gọi {{Thread.sleep}}, test mất 30 giây thật và vẫn không chứng minh được client chờ **đúng bao lâu**. Với {{FakeClock}}, mỗi lần chờ là một {{advance}} và bạn chỉ việc so hiệu thời điểm giữa hai lần gọi server. Đây là khuôn mẫu đáng học: bất kỳ code nào phụ thuộc thời gian (SRS, phiên hết hạn, cache TTL) đều nên nhận đồng hồ qua tham số để test được.

Lỗi hay gặp khi viết bài này: dùng {{<=}} thay {{<}} khiến số lần gọi nhiều hơn {{maxAttempts}}; quên {{attempt >= maxAttempts}} khi {{maxAttempts == 1}} nên vẫn retry; coi mọi header {{retry-after}} là số nên ném exception khi gặp HTTP-date; parse HTTP-date bằng {{Date}} cũ phụ thuộc múi giờ máy chạy test (mốc 1970-01-01T00:00:00Z) thay vì {{Instant}}; và trả về response **đầu tiên** thay vì response cuối khi cạn ngân sách, làm mất {{retry-after}} mới nhất mà client gọi cấp trên cần.`,
    },
  ],
  check: [
    {
      q: 'Server trả {{429}} kèm {{Retry-After: 30}}. Client nên làm gì?',
      options: [
        'Retry ngay lập tức vì 429 là lỗi mạng tạm thời',
        'Chờ 30 giây (có thể cộng jitter) rồi retry, nếu request là idempotent',
        'Dừng hẳn và báo lỗi cho người dùng vì 429 nghĩa là bị cấm vĩnh viễn',
        'Retry ngay nhưng tăng {{RateLimit-Limit}} lên 30',
      ],
      answer: 1,
      explain: '{{Retry-After}} cho biết thời điểm server kỳ vọng bạn quay lại, nên chờ theo nó. Cộng thêm jitter là tốt để dàn tải khi có hàng nghìn client cùng bị chặn. Chờ chỉ áp dụng cho request idempotent. 429 không phải cấm vĩnh viễn (đó là 403 hoặc khoá tài khoản), và {{RateLimit-Limit}} là header **server gửi**, client gửi lên không có ý nghĩa gì.',
    },
    {
      q: 'Vì sao không nên tự retry một {{POST /payments}} nhận về 503?',
      options: [
        'Vì 503 không phải lỗi có thể retry',
        'Vì POST chưa chắc idempotent: retry có thể tạo thêm một giao dịch thứ hai, trừ tiền hai lần',
        'Vì POST luôn nhanh hơn GET nên retry là lãng phí',
        'Vì client không được phép retry bất kỳ method nào',
      ],
      answer: 1,
      explain: '503 là lỗi tạm thời và **có thể** retry, nhưng chỉ với request mà gọi lại không gây tác dụng phụ. POST không idempotent: lệnh có thể đã thành công ở server rồi mới mất trên đường về, retry sẽ tạo bản ghi thứ hai.Lối ra duy nhất là làm cho nó idempotent bằng {{Idempotency-Key}} và gửi lại **cùng key** — khi đó retry là an toàn.',
    },
    {
      q: 'Ứng dụng chạy 8 instance sau load balancer, mỗi instance giữ bộ đếm request trong một biến của JVM. Hệ quả là gì?',
      options: [
        'Không sao, load balancer tự chia đều nên hạn mức vẫn đúng',
        'Hạn mức thực tế thành gấp ~8 lần công bố và phụ thuộc định tuyến, phải chuyển bộ đếm ra Redis hoặc gateway',
        'Hiệu năng giảm vì Redis không được dùng',
        'Chỉ sai khi có hơn 100 client',
      ],
      answer: 1,
      explain: 'Mỗi JVM đếm độc lập nên "100 request/phút" nhân theo số instance; client có session affinity (load balancer luôn đẩy cùng một khách về một instance) còn thấy hạn mức "ảo" khác client bị phân tán. Bộ đếm phải ở nơi **dùng chung** (Redis với lệnh nguyên tử, hoặc tầng gateway). Load balancer chia đều chỉ làm sai số ít hơn, không làm nó đúng.',
    },
    {
      q: 'Hiện tượng "nhiều client cùng nhận 429 rồi cùng retry đúng một giây sau, làm hệ thống vừa hồi phục gục lần nữa" gọi là gì và khắc phục bằng cách nào?',
      options: [
        'Thundering herd — chỉ có thể khắc phục bằng cách tăng hạn mức',
        'Retry storm — dùng backoff luỹ thừa cộng jitter, và đặt retry budget',
        'Split-brain — dùng thêm một Redis replica',
        'Poison pill — xoá message khỏi hàng đợi',
      ],
      answer: 1,
      explain: 'Đây là retry storm (một dạng của thundering herd). Backoff luỹ thừa làm tổng tải giảm theo thời gian, jitter dàn trải các mốc retry thay vì dồn vào một giây, retry budget ngăn việc biến mọi request thành retry. Tăng hạn mức chỉ là chữa cháy, không loại bỏ hiện tượng.',
    },
  ],
  related: ['api-019', 'api-002', 'api-011'],
  tags: ['429', 'Retry-After', 'rate limit', 'backoff', 'jitter', 'retry', 'client'],
},
{
  id: 'lesson-api-007',
  track: 'api',
  order: 7,
  title: 'Tiến hoá API mà không làm hỏng client: breaking change, tolerant reader, versioning, Sunset',
  level: 'senior',
  minutes: 40,
  goals: [
    'Phân loại một thay đổi schema thành an toàn / rủi ro / phá vỡ, và giải thích được vì sao nằm ở nhóm đó',
    'Cấu hình **tolerant reader** trong Jackson để client cũ không crash khi server thêm field hoặc thêm giá trị enum',
    'Chọn cách versioning (URI, header, media type) và biện minh bằng đánh đổi về cache, debug, CORS',
    'Viết lộ trình deprecation đúng: {{Deprecation}}, {{Sunset}}, {{Link}} và đo lường trước khi tắt bản cũ',
  ],
  body: `### Cái gì: API là hợp đồng, không phải hàm nội bộ
**Tóm tắt:** Khi đổi một hàm trong service của bạn, bạn sửa luôn 20 chỗ gọi nó trong cùng một commit. Khi đổi API, bạn không biết ai đang gọi: app mobile phiên bản 2.3 đã phát hành từ năm ngoái và nằm trên máy khách hàng, đối tác đã tích hợp từ hai năm trước, cùng một scripts nội bộ của team khác. Bạn **không thể** sửa phía họ, nên chỉ có ba lựa chọn: đổi theo cách họ chịu được (tương thích ngược), chạy song song hai phiên bản (versioning), hoặc báo trước rồi tắt dần (deprecation + {{Sunset}}).

Thuật ngữ xuất hiện lần đầu:
- **Tương thích ngược (backward compatible)**: phiên bản server mới vẫn phục vụ đúng kỳ vọng của client **cũ**. Ví dụ đời thường: ổ cắm điện mới vẫn cắm được phích cũ.
- **Tương thích tiến (forward compatible)**: client **mới** sống được khi gặp server **cũ** (field nó cần chưa tồn tại). Cả hai chiều này là lý do API nên được thiết kế "thêm dễ, bỏ khó".
- **Breaking change (thay đổi phá vỡ)**: khiến client đang chạy bị lỗi — crash, đọc sai dữ liệu, hoặc nhận response nó không parse được.
- **Non-breaking / additive change**: client cũ bỏ qua được mà không hỏng.
- **Tolerant reader**: cách viết client **chấp nhận cái lạ** — field lạ thì bỏ qua, giá trị enum lạ thì coi như "không biết" thay vì ném exception. Đây là phòng tuyến quan trọng nhất, vì nó biến nhiều thay đổi "phá vỡ" thành "an toàn".
- **Contract (hợp đồng)**: mô tả máy-đọc-được của API (OpenAPI/Swagger, protobuf, AVRO schema). **Contract test** là test tự động chứng minh client và server vẫn khớp nhau.
- **Semantic versioning cho API**: {{v1}}, {{v2}} — chỉ tăng số lớn (major) khi có breaking change.
- **Deprecation**: đánh dấu "still dùng được nhưng đừng dùng nữa". **Sunset**: ngày chính thức ngừng phục vụ.

### Vì sao "thêm một field cho có" lại có thể làm sập app
Vì đa số client sinh mã tự động (generated client) và các parser nghiêm khắc. Jackson của Spring Boot **mặc định đã tắt** việc fail khi gặp field lạ, nhưng nhiều đội bật lại {{FAIL_ON_UNKNOWN_PROPERTIES = true}} để "phát hiện lỗi sớm", hoặc dùng XML/JSON mapper kiểu cũ, hoặc dùng parser ở ngôn ngữ khác: {{System.Text.Json}} của .NET **mặc định ném lỗi** khi JSON có property không tồn tại trong class. Khi đó một field thêm vào = app crash trên toàn bộ người dùng cũ. Bài học: **luôn hỏi đối tác xem reader của họ có dung thứ (tolerant) không trước khi "thêm field cho có"**.

### Bảng phân loại thay đổi
Xét theo hướng: bạn đổi **server**, client cũ vẫn còn sống.

| Thay đổi | Phân loại | Vì sao |
|---|---|---|
| Thêm field **optional** vào response | An toàn (với tolerant reader) | Client cũ không biết tới field thì bỏ qua |
| Thêm field **bắt buộc** vào request body | **Phá vỡ** | Client cũ không gửi field đó, server mới trả 400 |
| Xoá field khỏi response | **Phá vỡ** | Client đang đọc field đó nhận null → NPE hoặc hiển thị trống |
| Xoá field khỏi request (server chấp nhận rồi bỏ qua) | Rủi ro thấp | Client vẫn gửi được, chỉ là dữ liệu bị bỏ qua — nên báo trước |
| Đổi kiểu field: {{int}} → {{String}} | **Phá vỡ** | Parser và ép kiểu (cast) phía client cũ thất bại |
| Nới rộng kiểu số: {{int}} → {{long}} | **Rủi ro** | JSON vẫn là số nên parse được, nhưng client nhét vào biến {{int}} sẽ tràn số khi giá trị lớn hơn 2 tỷ |
| Đổi **ý nghĩa** field: {{status: "PENDING"}} nghĩa mới | **Phá vỡ ngầm** | Không lỗi kỹ thuật nào, client chỉ làm ra quyết định sai. Đây là loại nguy hiểm nhất |
| Thêm giá trị enum vào response ({{status: "REFUNDED"}}) | **Phá vỡ** nếu reader nghiêm khắc | {{switch}} không có nhánh default → ném exception hoặc rơi vào nhánh "impossible" |
| Bỏ một giá trị enum | **Phá vỡ** | Client gặp dữ liệu lịch sử vẫn còn giá trị đó |
| Đổi tên field | **Phá vỡ** | Với client cũ đó là field cũ bị xoá cộng một field vô nghĩa |
| Đổi đơn vị (tiền: VND cent → VND) / đổi múi giờ ngày tháng | **Phá vỡ ngầm** | Như đổi ý nghĩa |
| Thêm {{Link}}/{{Deprecation}} header | An toàn | Header lạ bị bỏ theo chuẩn HTTP |

### Tolerant reader: viết client để lần sau khỏi phải nâng cấp gấp
~~~java
// 1) Bỏ qua field lạ thay vì ném UnrecognizedPropertyException
@JsonIgnoreProperties(ignoreUnknown = true)
class AccountView {
    public String id;
    public Money amount;

    // 2) Enum: khai báo một giá trị mặc định để giá trị mới của server không làm đổ app
    @JsonEnumDefaultValue
    public enum Status { NEW, PAID, VOID, UNKNOWN }
}

ObjectMapper mapper = new ObjectMapper()
    .configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false)
    .enable(DeserializationFeature.READ_UNKNOWN_ENUM_VALUES_USING_DEFAULT_VALUE);
~~~
Ba quy tắc còn lại không nằm trong code cấu hình:
- **Không bao giờ giả định field luôn có mặt**: đọc bằng {{Optional}}, kiểm tra null, và có giá trị mặc định hợp lý.
- **Không dựa vào thứ tự phần tử** của mảng nếu tài liệu không hứa thứ tự; không đếm số field để suy ra phiên bản.
- **Không "mượn" field có sẵn cho mục đích mới** (dùng {{note}} để truyền mã lỗi). Đó là breaking-âm: client cũ hiển thị thứ vô nghĩa mà không ai báo lỗi.

### Versioning: ba cách đặt số phiên bản
| Cách | Ví dụ | Ưu | Nhược |
|---|---|---|---|
| **URI path** | {{GET /v2/accounts/9}} | Rõ ràng, log/dashboard tách theo version được, cache-friendly, dễ route ở gateway | URI là "danh tính" tài nguyên nhưng mang chi tiết triển khai; khó A/B hai version trên cùng một URL |
| **Header tuỳ biến** | {{X-API-Version: 2}} | URI sạch | CORS: header lạ làm phát sinh **preflight** (request OPTIONS trước request thật) cho client trình duyệt; khó debug bằng tay |
| **Media type (content negotiation)** | {{Accept: application/vnd.bank.v2+json}} | "Chuẩn" nhất về mặt REST; một URI, nhiều hình dung | Khó nhìn, khó cache theo biến thể (cần {{Vary}}), tooling ít thân thiện |

Với API công khai, URI path phổ biến vì dễ vận hành và dễ giải thích cho đối tác. Đừng version mọi thứ: nếu thay đổi là additive thì client không cần biết có version mới.

### Báo trước rồi tắt: {{Deprecation}} và {{Sunset}}
- {{Deprecation}} (draft IETF): nói "API này sẽ bị loại". Dạng mới dùng HTTP-date, có cờ hiệu: {{Deprecation: @1735689600}} (epoch seconds dạng @) hoặc {{Deprecation: true}} ở bản cũ.
- {{Sunset}} (RFC 8594): **ngày giờ cụ thể** bản này ngừng phục vụ, dạng HTTP-date: {{Sunset: Tue, 01 Dec 2026 00:00:00 GMT}}.
- {{Link}} để chỉ đường tới tài liệu bản mới: {{Link: <https://docs.bank.vn/migrate-v1-to-v2>; rel="deprecation"}}, và {{rel="alternate"}} trỏ tới chính URL của phiên bản thay thế.
- {{Warning: 299 - "API v1 is deprecated, see docs/..."}}: kiểu cũ, các chuẩn mới đã bỏ {{Warning}}, dùng ba header trên.
- Sau Sunset: trả {{410 Gone}} (mất vĩnh viễn, đừng trả {{404}} vì client sẽ tưởng tài nguyên bị xoá) kèm message chỉ tới bản mới.

Kỹ thuật triển khai thật: mỗi response của v1 đều mang {{Deprecation}}/{{Sunset}} + log **{{User-Agent}}/API key** nào còn gọi v1. Sau đó gửi email đúng chủ key đó, và chỉ tắt khi đường cong traffic về gần 0.

### Chiến lược expand → migrate → contract (đổi mà không phá)
~~~seq
title: Doi ten amount(int) thanh amountMinor(int64) khong gay hong client cu
actors: App cu | App moi | Gateway | Service | DB
note Gateway: giai doan EXPAND, ca hai version song song
App cu -> Gateway: GET /v1/accounts/9
Gateway -> Service: route v1
Service -> DB: doc amount_minor
Service --> Gateway: amount (int) + amountMinor (int64)
Gateway --> App cu: 200, v1 van co field cu
App moi -> Gateway: GET /v2/accounts/9
Gateway -> Service: route v2
Service --> Gateway: chi co amountMinor
Gateway --> App moi: 200
note Service: giai doan MIGRATE, dam du 100% traffic da sang v2
note Service: giai doan CONTRACT, xoa field cu khoi v1 roi tat v1 bang Sunset
~~~
Ba bước đó là toàn bộ bí mật của việc đổi API lớn: **thêm trước** (cả hai cùng tồn tại), **dọn khách hàng** (đo và ép di cư), **bỏ sau**. Ai muốn làm tắt một bước sẽ phải gọi điện xin lỗi.

### Kiểm chứng tự động thay vì tin nhau
- **Chẩn diff OpenAPI trong CI**: sinh file OpenAPI từ code (springdoc), so với bản của {{main}}, chặn nếu có breaking change — fail build ngay khi ai đó xoá field.
- **Contract test / consumer-driven contract** (Pact, Spring Cloud Contract): mỗi client công bố kỳ vọng của mình, server chạy bộ kỳ vọng đó trong CI. Đổi schema mà làm hỏng kỳ vọng thì không merge được.
- **Feature flag + canary**: bật response kiểu mới cho 1% traffic, theo dõi tỷ lệ 4xx/5xx và lỗi parse phía client (từ log client gửi về) trước khi bật hết.
- **Version endpoint ngay trong schema**: nếu client không đọc được {{apiVersion}}/khả năng thì chưa sẵn sàng cho thay đổi nào.

### Lỗi hay gặp
- **"Chỉ là thêm field có gì đâu"** rồi làm sập đối tác dùng reader nghiêm khắc; không hỏi, không đo.
- **Nuôi {{v1}} và {{v2}} vĩnh viễn**: mỗi version là thêm chi phí sửa lỗi, vá bảo mật và chạy test; hai version lệch nhau tính năng là nơi sinh ra bug. Luôn có ngày Sunset và giữ lời.
- **Version trong payload** ({{"apiVersion": 2}} trong body của cùng một URL): gateway không route được, phải giải mã body mới biết phiên bản.
- **Quên {{Vary}}** khi cùng một URL trả nội dung khác nhau theo header version → CDN trả nhầm bản cho khách khác.
- **Đổi ý nghĩa field mà không tăng version** — tệ nhất trong các loại, vì không có tín hiệu nào để client phát hiện.
- **Tắt version theo đồng hồ, không theo dữ liệu**: tắt v1 khi còn 3% traffic từ một khách hàng enterprise trả tiền nhiều nhất.

### Liên hệ phỏng vấn
Câu hay gặp: "Bạn phải đổi kiểu tiền từ {{int}} thành {{String}} cho 50 đối tác, làm thế nào?" Hướng trả lời được chấm cao:
1. **Phân loại**: đây là breaking change (đổi kiểu), không thể làm âm thầm.
2. **Thêm cái mới song song**: field {{amountMinor}} (int64) và {{amountText}} được thêm vào cả v1 — additive, không phá ai.
3. **Contract test + OpenAPI diff trong CI** để mọi thay đổi sau đó được chứng minh tự động.
4. **Di cư có số liệu**: log API key nào còn dùng field cũ, dashboard đếm theo tuần, chủ động liên hệ nhóm còn lại.
5. **{{Deprecation}}/{{Sunset}} trên mọi response của v1**, rồi {{410 Gone}} sau ngày đó.
6. Nói được **tolerant reader** và Jackson {{READ_UNKNOWN_ENUM_VALUES_USING_DEFAULT_VALUE}}: phòng tuyến để lần sau không lặp lại cảnh này.

Điểm cộng cho vai trò Lead/Architect: nêu **chi phí vận hành** của việc nuôi nhiều version và đề xuất giới hạn (tối đa 2 version public, thời gian overlap có trần, tỷ lệ traffic là điều kiện tắt chứ không phải ngày hẹn).

> **Senior tip:** Quy tắc tôi dùng khi review thay đổi schema: *cái gì server thêm thì server chịu, cái gì client cần thì client tự bảo vệ mình*. Nghĩa là: không bao giờ bỏ field/enum value nếu chưa đo, không bao giờ đổi kiểu hay đổi nghĩa tại chỗ, luôn gửi kèm một trường mô tả bằng chuỗi cho giá trị enum ({{statusLabel}} dạng chữ dễ đọc) để khách hàng có thể chuyển sang hiển thị trường đó thay vì {{switch}} trên mã enum. Và một điều ít ai nói: **tài liệu là một phần của hợp đồng** — thêm field mà không cập nhật tài liệu/OpenAPI thì 6 tháng sau chính team bạn sẽ phá vỡ nó vì "không ai biết field này dùng để làm gì".`,
  exercises: [
    {
      title: 'CompatChecker.diff: so sánh 2 schema và xếp loại thay đổi (breaking / risky / safe)',
      prompt: `Viết {{class CompatChecker}} với method tĩnh:

{{static CompatReport diff(Map<String, Field> before, Map<String, Field> after)}}

Các loại có sẵn (đừng đổi chữ ký):
- {{record Field(String type, boolean required, Set<String> values)}} — {{type}} là một trong {{string}}, {{int}}, {{long}}, {{float}}, {{double}}, {{boolean}}, {{enum}}, {{object}}, {{array}}. {{values}} **chỉ có nghĩa** khi {{type}} là {{enum}} (tập giá trị hợp lệ); constructor {{Field(String type, boolean required)}} tạo field không phải enum.
- {{record CompatReport(List<String> breaking, List<String> risky, List<String> safe)}} — ba danh sách nhãn thay đổi, **mỗi danh sách sắp xếp tăng dần theo thứ tự từ điển**.

Quy tắc xếp loại, áp dụng cho từng field:
1. Field có trong {{before}}, mất trong {{after}}: {{breaking}} — nhãn {{"removed:<tên field>"}}.
2. Field mới xuất hiện trong {{after}}: nếu {{required}} thì {{breaking}} — {{"added-required:<tên>"}}; nếu không thì {{safe}} — {{"added-optional:<tên>"}}.
3. Field có ở cả hai mà {{required}} đổi: {{false -> true}} là {{breaking}} {{"now-required:<tên>"}} (bắt buộc cái trước đó tuỳ chọn); {{true -> false}} là {{safe}} {{"now-optional:<tên>"}}.
4. {{type}} đổi:
   - Nếu cặp kiểu nằm trong danh sách nới rộng số học an toàn (bốn cặp: {{int->long}}, {{int->double}}, {{long->double}}, {{float->double}}) thì {{risky}} — {{"widened:<tên>:<kiểu cũ>-><kiểu mới>"}} (client nhét vào biến kiểu cũ sẽ tràn số).
   - Mọi trường hợp đổi kiểu khác là {{breaking}} — {{"retyped:<tên>:<kiểu cũ>-><kiểu mới>"}}.
5. Hai bên **đều là {{enum}}** (kiểu giống nhau): so {{values}}.
   - Mỗi giá trị bị bỏ: {{breaking}} — {{"enum-value-removed:<tên>:<giá trị>"}}.
   - Mỗi giá trị được thêm: {{risky}} — reader nghiêm khắc sẽ fail khi gặp giá trị mới, nhưng tolerant reader thì sống, nên không xếp vào breaking.
   - Khi {{type}} đổi (ví dụ {{enum}} sang {{string}}) thì **chỉ** áp dụng quy tắc 4, không sinh nhãn enum.
6. Một field có thể rơi vào nhiều quy tắc cùng lúc (ví dụ vừa đổi kiểu vừa thành bắt buộc) — emit đủ các nhãn tương ứng.
7. Không có thay đổi nào thì danh sách tương ứng rỗng. Không được phát sinh nhãn thừa.`,
      starter: `record Field(String type, boolean required, Set<String> values) {
    Field(String type, boolean required) { this(type, required, Set.of()); }
}

record CompatReport(List<String> breaking, List<String> risky, List<String> safe) {
}

class CompatChecker {
    static CompatReport diff(Map<String, Field> before, Map<String, Field> after) {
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
    static Set<String> ev(String... v) { return new LinkedHashSet<>(Arrays.asList(v)); }
    static Map<String, Field> s(Object... kv) {
        Map<String, Field> m = new LinkedHashMap<>();
        for (int i = 0; i < kv.length; i += 2) m.put((String) kv[i], (Field) kv[i + 1]);
        return m;
    }
    public static void main(String[] args) {
        check("schema khong doi -> ba danh sach rong", () -> {
            Map<String, Field> a = s("id", new Field("string", true), "note", new Field("string", false));
            CompatReport r = CompatChecker.diff(a, s("id", new Field("string", true), "note", new Field("string", false)));
            eq(List.of(), r.breaking());
            eq(List.of(), r.risky());
            eq(List.of(), r.safe());
        });
        check("thêm field optional là safe, không phải breaking", () -> {
            CompatReport r = CompatChecker.diff(s("id", new Field("string", true)),
                s("id", new Field("string", true), "nickname", new Field("string", false)));
            eq(List.of(), r.breaking());
            eq(List.of(), r.risky());
            eq(List.of("added-optional:nickname"), r.safe());
        });
        check("them field bat buoc pha vo client cu", () -> {
            CompatReport r = CompatChecker.diff(s("id", new Field("string", true)),
                s("id", new Field("string", true), "taxId", new Field("string", true)));
            eq(List.of("added-required:taxId"), r.breaking());
            eq(List.of(), r.safe());
        });
        check("xoa field khoi response la breaking", () -> {
            CompatReport r = CompatChecker.diff(s("id", new Field("string", true), "balance", new Field("long", true)),
                s("id", new Field("string", true)));
            eq(List.of("removed:balance"), r.breaking());
        });
        check("đổi kiểu không tự nhiên là breaking, đổi enum sang string không sinh nhận enum", () -> {
            CompatReport r = CompatChecker.diff(s("amount", new Field("string", true)),
                s("amount", new Field("int", true)));
            eq(List.of("retyped:amount:string->int"), r.breaking());
            eq(List.of(), r.risky());
            CompatReport e = CompatChecker.diff(s("status", new Field("enum", true, ev("NEW", "PAID"))),
                s("status", new Field("string", true, ev("NEW", "PAID"))));
            eq(List.of("retyped:status:enum->string"), e.breaking());
        });
        check("nới rộng kiểu số: vẫn parse được nhưng quy vào nhóm rủi ro", () -> {
            CompatReport r = CompatChecker.diff(
                s("amount", new Field("int", true), "rate", new Field("float", false), "big", new Field("long", false)),
                s("amount", new Field("long", true), "rate", new Field("double", false), "big", new Field("string", false)));
            eq(List.of("retyped:big:long->string"), r.breaking());
            eq(List.of("widened:amount:int->long", "widened:rate:float->double"), r.risky());
            eq(List.of(), r.safe());
        });
        check("optional -> required la pha vo; required -> optional thi an toan", () -> {
            CompatReport r1 = CompatChecker.diff(s("email", new Field("string", false)), s("email", new Field("string", true)));
            eq(List.of("now-required:email"), r1.breaking());
            CompatReport r2 = CompatChecker.diff(s("email", new Field("string", true)), s("email", new Field("string", false)));
            eq(List.of(), r2.breaking());
            eq(List.of("now-optional:email"), r2.safe());
        });
        check("enum: gia tri bi bo la breaking, gia tri them la risky", () -> {
            CompatReport r = CompatChecker.diff(s("status", new Field("enum", true, ev("NEW", "PAID", "VOID"))),
                s("status", new Field("enum", true, ev("NEW", "PAID", "REFUNDED", "DISPUTED"))));
            eq(List.of("enum-value-removed:status:VOID"), r.breaking());
            eq(List.of("enum-value-added:status:DISPUTED", "enum-value-added:status:REFUNDED"), r.risky());
            eq(List.of(), r.safe());
        });
        check("nhiều thay đổi: mỗi danh sách sắp xếp tăng dần và phân loại đúng", () -> {
            Map<String, Field> before = s(
                "id", new Field("string", true),
                "age", new Field("int", false),
                "kind", new Field("enum", true, ev("A", "B")),
                "legacy", new Field("string", true));
            Map<String, Field> after = s(
                "id", new Field("string", true),
                "age", new Field("int", true),
                "kind", new Field("enum", true, ev("A", "B", "C")),
                "channel", new Field("string", false),
                "ownerId", new Field("string", true));
            CompatReport r = CompatChecker.diff(before, after);
            eq(List.of("added-required:ownerId", "now-required:age", "removed:legacy"), r.breaking());
            eq(List.of("enum-value-added:kind:C"), r.risky());
            eq(List.of("added-optional:channel"), r.safe());
        });
        check("một field vừa đổi kiểu vừa thành bắt buộc: emit cả hai nhãn", () -> {
            CompatReport r = CompatChecker.diff(s("count", new Field("int", false)), s("count", new Field("long", true)));
            eq(List.of("now-required:count"), r.breaking());
            eq(List.of("widened:count:int->long"), r.risky());
            eq(List.of(), r.safe());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record Field(String type, boolean required, Set<String> values) {
    Field(String type, boolean required) { this(type, required, Set.of()); }
}

record CompatReport(List<String> breaking, List<String> risky, List<String> safe) {
}

class CompatChecker {
    // Cặp kiểu "đọc được bằng parser cũ, chỉ rủi ro khi giá trị vượt khoảng cũ"
    private static final Set<String> WIDENING = Set.of("int->long", "int->double", "long->double", "float->double");

    static CompatReport diff(Map<String, Field> before, Map<String, Field> after) {
        List<String> breaking = new ArrayList<>();
        List<String> risky = new ArrayList<>();
        List<String> safe = new ArrayList<>();

        for (Map.Entry<String, Field> e : before.entrySet()) {
            String name = e.getKey();
            Field b = e.getValue();
            Field a = after.get(name);
            if (a == null) {
                breaking.add("removed:" + name);
                continue;
            }
            if (!b.type().equals(a.type())) {
                String pair = b.type() + "->" + a.type();
                if (WIDENING.contains(pair)) risky.add("widened:" + name + ":" + pair);
                else breaking.add("retyped:" + name + ":" + pair);
            } else if ("enum".equals(b.type())) {
                for (String v : b.values()) if (!a.values().contains(v)) breaking.add("enum-value-removed:" + name + ":" + v);
                for (String v : a.values()) if (!b.values().contains(v)) risky.add("enum-value-added:" + name + ":" + v);
            }
            if (!b.required() && a.required()) breaking.add("now-required:" + name);
            else if (b.required() && !a.required()) safe.add("now-optional:" + name);
        }
        for (Map.Entry<String, Field> e : after.entrySet()) {
            if (before.containsKey(e.getKey())) continue;
            if (e.getValue().required()) breaking.add("added-required:" + e.getKey());
            else safe.add("added-optional:" + e.getKey());
        }
        Collections.sort(breaking);
        Collections.sort(risky);
        Collections.sort(safe);
        return new CompatReport(breaking, risky, safe);
    }
}`,
      hints: [
        'Duyệt {{before}} để bắt {{removed}}, {{retyped}}, {{widened}}, {{now-required}}, {{now-optional}}, nhãn enum; sau đó duyệt {{after}} và bỏ qua field đã có trong {{before}} để bắt {{added-required}}/{{added-optional}}.',
        'So sánh kiểu bằng {{equals}}, ghép nhãn bằng chuỗi {{"<kiểu cũ>-><kiểu mới>"}} — dùng cùng một biến {{pair}} cho cả {{widened}} lẫn {{retyped}} để không lệch nhãn.',
        'Với enum, chỉ so {{values}} khi {{type}} của hai bên **đều** là "enum". Set không giữ thứ tự, nên sort cả ba danh sách trước khi trả để kết quả xác định.',
      ],
      explain: `Bài này mô phỏng đúng thứ CI phải làm mỗi khi ai đó sửa schema: sinh danh sách thay đổi, **dựa vào danh sách đó để quyết định** có được merge hay không, có phải tăng version hay không.

Ba chỗ dễ sai nhất về mặt **ý nghĩa**, không phải cú pháp:

**Một — "{{enum-value-added}}" là risky chứ không phải safe.** Trực giác nói "thêm giá trị mới thì client cũ có đụng tới đâu". Nhưng client cũ thường có {{switch (status)}} với các nhánh {{NEW}}, {{PAID}}; gặp {{REFUNDED}} nó hoặc ném exception (switch biểu thức không có default), hoặc đi vào nhánh "lẽ ra không thể xảy ra" và gửi tiền hoàn cho bộ phận sai. Đây là lý do Jackson cần {{@JsonEnumDefaultValue}} + {{READ_UNKNOWN_ENUM_VALUES_USING_DEFAULT_VALUE}}, protobuf cần giá trị {{UNKNOWN = 0}}, và AVRO/protobuf được gọi là cơ chế **forward/backward compatible** có điều kiện.

**Hai — nới rộng số học để ở {{risky}}, không phải {{safe}}.** JSON nhét {{1234567890123}} vào một field mà client khai là {{int}} sẽ gây tràn số hoặc lỗi chuyển kiểu ({{InputCoercionException}} của Jackson). Nếu field là số dư tính bằng cent thì nó chỉ vỡ khi khách hàng đủ lớn — nghĩa là test của bạn không thấy, còn phòng kế toán thì thấy. Vậy nên vẫn cho qua nhưng phải gắn cờ để người review quyết định.

**Ba — "đổi ý nghĩa" không nằm trong danh sách vì máy không phát hiện được.** {{status: "PENDING"}} đổi từ "chờ thanh toán" sang "chờ duyệt hồ sơ" là breaking change hoàn toàn mà {{CompatChecker}} nào cũng trả về "không thay đổi". Đấy là lý do quy trình phải có **người review diff schema**, và là lý do tốt nhất để tăng version.

Về kỹ thuật Java: dùng {{Collections.sort}} (so sánh {{String.compareTo}}) để đầu ra xác định — nếu quên, thứ tự duyệt {{Set}}/{{HashMap}} thay đổi giữa các lần chạy và test đỏ lúc có lúc không mà không giải thích được; dùng {{LinkedHashMap}}/{{LinkedHashSet}} khi dựng dữ liệu test cũng giúp đọc lỗi dễ hơn. Điều kiện {{required}} nên kiểm tra **độc lập** với điều kiện kiểu, vì một field có thể vừa đổi kiểu vừa thành bắt buộc (test cuối).

Trong dự án thật, bạn gần như không tự viết cái này: {{oasdiff}}, {{schemastore}}, {{buf breaking --against}} (protobuf), hoặc Apache {{Avro}} {{CompatibilityChecker}} làm việc đó trên toàn bộ OpenAPI/Avro/protobuf schema và fail build khi phát sinh breaking. Nhưng hiểu bảng phân loại ở trên mới là thứ được hỏi trong phỏng vấn.`,
    },
  ],
  check: [
    {
      q: 'Thay đổi nào sau đây là **breaking change** với client cũ?',
      options: [
        'Thêm một field optional vào response',
        'Xoá một field khỏi response mà client đang đọc',
        'Thêm header {{Deprecation}} vào response',
        'Thêm một giá trị mới vào tài liệu mô tả API',
      ],
      answer: 1,
      explain: 'Xoá field khiến client đang đọc nó nhận null hoặc lỗi parse → phá vỡ. Thêm field optional thường an toàn (điều kiện: reader dung thứ), header lạ thì chuẩn HTTP cho phép bỏ qua, tài liệu không ảnh hưởng runtime. Lưu ý thêm **giá trị enum** vào response thì khác — nó nằm ở nhóm rủi ro vì {{switch}} của client cũ có thể không có nhánh default.',
    },
    {
      q: 'Client nên làm gì để "thêm field" thật sự luôn an toàn cho chính nó?',
      options: [
        'Kiểm tra {{Content-Length}} trước khi parse',
        'Tắt fail-on-unknown-field, dùng {{@JsonEnumDefaultValue}} cho enum, và không giả định field luôn tồn tại',
        'Khoá chặt schema và ném lỗi khi gặp bất kỳ key lạ nào',
        'Gửi header {{X-API-Version}} trong mọi request',
      ],
      answer: 1,
      explain: 'Đó chính là **tolerant reader**: bỏ qua field lạ ({{FAIL_ON_UNKNOWN_PROPERTIES = false}}), map giá trị enum lạ về một giá trị mặc định, đọc field như thể nó có thể vắng mặt. Ngược lại, khoá chặt schema và ném lỗi khi gặp key lạ là cách biến mỗi lần server thêm field thành một sự cố.',
    },
    {
      q: 'Vì sao nhiều đội chọn versioning theo URI ({{/v2/...}}) thay vì theo header?',
      options: [
        'Vì header không truyền được dữ liệu',
        'Vì URI dễ nhìn, dễ log, dễ route ở gateway, cache được; header version buộc trình duyệt gửi preflight CORS',
        'Vì URI là bắt buộc theo chuẩn HTTP',
        'Vì version trong URI làm giảm số lượng API',
      ],
      answer: 1,
      explain: 'Version trong URI tự mô tả, tách được traffic theo version trong log và dashboard, cấu hình route/cache đơn giản. Header version ({{X-API-Version}}) giữ URI sạch nhưng với client trình duyệt nó là header tuỳ biến → mỗi request phát sinh thêm một lượt OPTIONS preflight, và debug bằng tay khó hơn.',
    },
    {
      q: 'Header {{Sunset}} dùng để làm gì?',
      options: [
        'Thông báo server sắp tắt vào cuối ngày',
        'Cho biết ngày giờ cụ thể một phiên bản API ngừng được phục vụ',
        'Yêu cầu client xoá cache',
        'Đánh dấu response bị cắt ngắn',
      ],
      answer: 1,
      explain: '{{Sunset}} (RFC 8594) là mốc thời gian tuyệt đối mà sau đó endpoint không còn phục vụ, đi cùng {{Deprecation}} và {{Link}} có {{rel="deprecation"}} để client biết đường di cư. Nó là lời hứa với khách hàng, không phải tín hiệu hạ tầng hay cache.',
    },
  ],
  related: ['api-016', 'api-030', 'api-014'],
  tags: ['API versioning', 'breaking change', 'tolerant reader', 'deprecation', 'Sunset', 'contract test'],
},
{
  id: 'lesson-api-008',
  track: 'api',
  order: 8,
  title: 'Rate limiter phân tán: sliding window counter vs token bucket, burst ở ranh giới',
  level: 'senior',
  minutes: 45,
  goals: [
    'Giải thích được vì sao fixed window bị double-burst ở ranh giới và sliding window counter xấp xỉ khắc phục ra sao',
    'So sánh token bucket và sliding window counter về độ chính xác, chi phí, khả năng chịu burst và nơi dùng phù hợp',
    'Mô tả được cơ chế rate limit phân tán thật (Redis INCR/EXPIRE, Lua script nguyên tử, gateway) và điểm đơn giản hoá trong mô phỏng',
    'Tự cài cả hai thuật toán với đồng hồ giả, xác định retryAfter và chặn burst ở ranh giới cửa sổ',
  ],
  body: `### Tóm tắt
Hai thuật toán rate limit phổ biến nhất là **sliding window counter** (cửa sổ trượt bằng bộ đếm) và **token bucket** (lọ token). Cả hai đều trả lời câu hỏi "request này có được phép đi tiếp không?" nhưng đánh đổi khác nhau: sliding window counter rẻ và dễ hiểu, token bucket cho phép burst tự nhiên và cho biết chính xác khi nào có token lại. Ở cấp senior, bạn phải nói được cả công thức, cả lỗi ở ranh giới cửa sổ, và cả cách triển khai nguyên tử khi hệ thống chạy nhiều instance.

### Nhắc lại các thuật ngữ (giải thích lần đầu trong ngữ cảnh bài này)
- **Rate limiter (bộ giới hạn tốc độ)**: thành phần đứng trước nghiệp vụ, quyết định cho qua hay trả 429. Hình dung như nhân viên soát vé ở cổng: mỗi phút chỉ cho 100 người vào, người thứ 101 phải đợi lượt sau.
- **Cửa sổ thời gian (time window)**: một khoảng thời gian cố định dùng để đếm, ví dụ 60 giây.
- **Burst (bùng nổ ngắn)**: một loạt request dồn tới rất nhanh trong thời gian ngắn. Ứng dụng mobile hay burst khi vừa mở (gọi song song 5 API).
- **Nguyên tử (atomic)**: một thao tác diễn ra trọn vẹn, không bị chen ngang bởi thao tác khác. Nếu "đọc rồi cộng rồi ghi" không nguyên tử, hai thread có thể cùng đọc 99, cùng cộng thành 100 và cùng cho qua, vượt hạn mức.
- **Redis**: kho dữ liệu trong RAM, truy cập theo key, dùng chung cho nhiều instance ứng dụng. Lệnh {{INCR}} tăng số nguyên theo key và trả giá trị mới; {{EXPIRE}} đặt thời gian sống.
- **Lua script trong Redis**: một đoạn mã nhỏ chạy bên trong Redis như một thao tác nguyên tử, dùng khi bạn cần "đọc - tính - ghi" liền mạch (ví dụ token bucket).
- **Phân tán (distributed)**: nhiều instance ứng dụng cùng phục vụ; nếu mỗi instance giữ bộ đếm riêng thì hạn mức thực tế nhân lên theo số instance, nên bộ đếm phải đặt ở nơi dùng chung (Redis) hoặc ở gateway.

### 1) Fixed window và lỗi double-burst ở ranh giới
**Cái gì:** Fixed window chia thời gian thành các ô cố định (00:00-00:59, 01:00-01:59...) và đếm trong ô hiện tại. Hết ô thì đếm lại từ 0.

**Vì sao bị lỗi ở ranh giới:** Hạn mức 100/phút. Ở giây 00:59 có 100 request được cho qua (ô thứ nhất). Sang 01:00 ô mới bắt đầu, thêm 100 request nữa được cho qua. Kết quả: 200 request trong 2 giây quanh ranh giới, dù mỗi ô riêng lẻ đều "đúng" 100/phút. Đây là **boundary burst** (bùng nổ ranh giới) - một lỗi kinh điển.

~~~text
Ô 1 [00:00 -------- 00:59]  100 req (dồn cuối ô)
Ô 2 [01:00 -------- 01:59]  100 req (dồn đầu ô)
                    ^^^
            200 req trong ~2 giây quanh ranh giới
~~~

### 2) Sliding window counter: công thức xấp xỉ
**Cái gì:** Thay vì chỉ nhìn ô hiện tại, ta kết hợp ô hiện tại với **tỉ lệ phần đã trôi qua** của ô trước.

Giả sử cửa sổ 60 giây, đang ở giây thứ {{elapsed}} của ô hiện tại (0 ≤ elapsed < 60), ô trước có {{prevCount}} request, ô hiện tại có {{currCount}} request:
- Tỉ lệ ô trước còn "chồng" lên cửa sổ trượt: {{weight = (60 - elapsed) / 60}}
- Ước lượng số request trong 60 giây gần nhất: {{estimate = prevCount * weight + currCount}}
- Cho qua nếu {{estimate < limit}}.

**Ví dụ số:** limit 100, ô trước 100 request, đang ở giây 6 của ô mới (elapsed=6, weight=0.9), ô mới đã có 15 request. {{estimate = 100*0.9 + 15 = 105}} → từ chối. Nhờ vậy burst dồn ở đầu ô mới bị chặn bởi "vết" của ô trước.

**Vì sao chỉ là xấp xỉ:** Ta giả định request của ô trước phân bố đều trong ô đó. Thực tế chúng có thể dồn cuối ô (chính là boundary burst) - công thức dùng {{prevCount * weight}} sẽ hơi "tha" hoặc hơi "chặt" tuỳ phân bố, nhưng sai số nhỏ và chi phí cực thấp (chỉ 2 bộ đếm + 1 phép nhân).

**Triển khai thật (Redis, đơn giản hoá):** hai key theo mẫu {{rate:ID:prevWindow}} và {{rate:ID:currWindow}} (ID là định danh client, còn prevWindow/currWindow là chỉ số ô trước và ô hiện tại), mỗi key {{INCR}} khi có request và {{EXPIRE}} sau 2 cửa sổ để tự dọn rác. Đọc hai key, áp công thức. Để "đọc + quyết định" nhất quán khi nhiều instance cùng chạy, người ta dùng một Lua script (chạy nguyên tử trong Redis). Ở production lớn, gateway như NGINX, Kong, Envoy thường có sẵn bộ đếm kiểu này.

### 3) Token bucket: lọ token và burst tự nhiên
**Cái gì:** Một "lọ" có sức chứa {{capacity}} token. Lọ được nạp {{refillRate}} token mỗi giây (không vượt capacity). Mỗi request lấy 1 token; lọ cạn thì 429. Token không dùng hết được giữ lại đến tối đa capacity.

**Vì sao cho phép burst tự nhiên:** Nếu hệ thống im 30 giây, lọ đầy; 10 request ập tới cùng lúc thì 10 request đầu lấy được token ngay (burst hợp lệ), request thứ 11 mới phải chờ lọ nạp. Điều này khớp hành vi thật: người dùng không nên bị phạt vì "để dành" quota.

**Trạng thái tối thiểu:** chỉ cần {{tokens}} (số token hiện có, số thực) và {{lastRefillTime}} (mốc lần nạp gần nhất). Khi có request: nạp bù {{(now - lastRefillTime) * refillRate}} (giới hạn bởi capacity), cập nhật mốc, rồi thử trừ 1.

**Tính retryAfter:** nếu thiếu {{missing}} token, thời gian chờ = {{missing / refillRate}}. Đây là giá trị chính xác cho header {{Retry-After}}.

**Triển khai thật (Redis):** token bucket cần cập nhật {{tokens}} và {{lastRefillTime}} cùng lúc theo thời gian hiện tại - tức là "đọc, tính theo now, ghi" phải nguyên tử. Thực tế dùng Lua script trong Redis (hoặc Redis module chuyên dụng) và **truyền {{now}} từ client vào script làm tham số** để mọi instance tính trên cùng một mốc (script Lua trong Redis không nên tự gọi lệnh lấy giờ vì tính không xác định/khó tái lập; truyền thời gian vào giúp logic xác định hơn).

~~~seq
title: Token bucket phan tan bang Redis Lua (don gian hoa)
actors: Client | App Instance A | App Instance B | Redis
Client -> App Instance A: GET /orders (API key K)
App Instance A -> Redis: EVAL token_bucket.lua key=rl:K now=t1
note Redis: nap bu theo (t1-last), tru 1 token, ghi lai - nguyen tu
Redis --> App Instance A: OK, con 9 token
App Instance A --> Client: 200 OK
Client -> App Instance B: GET /orders (API key K, cung luc)
App Instance B -> Redis: EVAL token_bucket.lua key=rl:K now=t1
Redis --> App Instance B: OK, con 8 token (thay A thay doi)
App Instance B --> Client: 200 OK
~~~

### 4) So sánh nhanh
| Tiêu chí | Sliding window counter | Token bucket |
|---|---|---|
| Bộ nhớ mỗi client | 2 bộ đếm + mốc cửa sổ | 2 số (tokens, lastRefill) |
| Burst | Bị "kéo" bởi ô trước (chặn boundary burst khá tốt) | Cho phép burst tự nhiên tới capacity |
| Độ chính xác | Xấp xỉ (giả định phân bố đều trong ô trước) | Chính xác theo thời gian thực |
| retryAfter | Ước lượng (đến hết phần cửa sổ cần chờ) | Chính xác (thiếu bao nhiêu token / tốc độ nạp) |
| Nguyên tử phân tán | 2 key, có thể dùng Lua; đôi khi chấp nhận sai số nhỏ | Cần Lua/script để đọc-tính-ghi liền mạch |
| Hay dùng ở | Gateway cấu hình đơn giản, quota theo phút/giờ | API public, SDK, chỗ cần burst hợp lệ và Retry-After chính xác |

### 5) Bản mô phỏng trong bài tập đơn giản hoá ở đâu
- **Đồng hồ giả (fake clock):** bài tập truyền {{nowMillis}} vào từng lần gọi, không dùng {{System.nanoTime()}} hay {{Thread.sleep()}} để test xác định. Hệ thống thật dùng thời gian thực; hệ thống phân tán còn phải chấp nhận lệch đồng hồ nhỏ giữa các máy (dùng thời gian Redis hoặc chấp nhận sai số).
- **Một tiến trình, một luồng quyết định:** bài tập không cần {{synchronized}}/Lua; mục tiêu là hiểu công thức. Hệ thống thật phải bảo đảm nguyên tử (Lua script, {{synchronized}}, hoặc cổng đơn tuyến).
- **Key duy nhất:** bài tập mô phỏng một limiter; hệ thống thật có một bộ đếm/lọ cho mỗi API key (hoặc IP, hoặc cặp user+endpoint) và có TTL tự dọn key cũ.

### Lỗi hay gặp
- **Dùng fixed window mà tưởng đã an toàn:** boundary burst vẫn vượt gấp đôi hạn mức trong tích tắc.
- **Token bucket không giới hạn capacity:** để {{tokens}} tăng vô hạn khi im lặng → sau đó burst khổng lồ, phá vỡ mục đích bảo vệ.
- **Bộ đếm đặt trong bộ nhớ từng instance:** 8 instance → hạn mức thực tế gấp 8.
- **Quên nguyên tử khi phân tán:** đọc-ghi tách rời gây vượt hạn mức dưới tải cao (race condition).
- **Không trả {{Retry-After}}:** client đoán bừa, dễ tạo retry storm - bão gửi lại (nhiều client cùng retry ngay lập tức, làm quá tải nặng thêm; đã học ở bài 006).

### Liên hệ phỏng vấn
Câu hay gặp: "Thiết kế rate limiter cho API public chạy nhiều instance, 100 request/phút mỗi API key, cho phép burst ngắn." Trả lời có cấu trúc: (1) chọn thuật toán (token bucket vì cho burst hợp lệ + retryAfter chính xác, hoặc sliding window counter nếu chấp nhận xấp xỉ và muốn cực rẻ); (2) đặt bộ đếm ở Redis/gateway, dùng Lua script để nguyên tử; (3) key theo API key, TTL tự dọn; (4) trả 429 kèm {{Retry-After}} và {{RateLimit-*}}; (5) nói rõ đánh đổi (thêm ~1 round-trip Redis mỗi request, lệch đồng hồ nhỏ chấp nhận được). Nhắc được boundary burst của fixed window là điểm cộng lớn.

> Senior tip: Thuật toán chỉ là nửa bài toán. Nửa còn lại là **vận hành**: giới hạn phải phân tầng (theo IP để chặn bot, theo API key để công bằng, theo endpoint vì {{POST /payments}} đắt hơn {{GET /health}}), phải có dashboard cho khách tự xem mức dùng, và phải đo được "bao nhiêu request bị chặn" để phân biệt khách xấu với khách tốt đang bị oan (dấu hiệu hạn mức đặt sai).`,
  exercises: [
    {
      title: 'Cài SlidingWindowCounter và TokenBucket với đồng hồ giả, chặn boundary burst',
      prompt: `Hoàn thiện hai class giới hạn tốc độ, cả hai dùng **đồng hồ giả** (tham số {{nowMillis}}, đơn vị mili-giây, không bao giờ đi lùi giữa các lần gọi trên cùng một instance). Không dùng {{Thread.sleep}}, không dùng {{System.nanoTime()}}, không I/O.

1) {{class SlidingWindowCounter}}
- Constructor: {{SlidingWindowCounter(int limit, long windowMillis)}} với {{limit > 0}}, {{windowMillis > 0}}.
- {{boolean tryAcquire(long nowMillis)}}: trả về {{true}} nếu request được phép (và ghi nhận nó), {{false}} nếu vượt hạn mức.
- {{long retryAfterMillis(long nowMillis)}}: số mili-giây cần chờ (làm tròn **lên** tới mili-giây) để ước lượng có thể được phép; trả 0 nếu hiện tại được phép.
- Thuật toán: chia thời gian thành các ô cố định độ dài {{windowMillis}}. Ô hiện tại có chỉ số {{currIdx = floor(nowMillis / windowMillis)}}, thời gian đã trôi trong ô {{elapsed = nowMillis - currIdx*windowMillis}}. Gọi {{prev}} là số request đã ghi nhận của ô ngay trước ({{currIdx-1}}), {{curr}} là của ô hiện tại. Trọng số ô trước: {{weight = (windowMillis - elapsed) / (double) windowMillis}}. Ước lượng: {{estimate = prev*weight + curr}}.
  - Cho phép (và tăng {{curr}}) khi {{estimate < limit}}. So sánh dùng {{<}} trên giá trị double.
  - {{retryAfterMillis}}: nếu {{estimate < limit}} trả 0. Ngược lại, tìm thời gian chờ tối thiểu {{d >= 0}} (mili-giây) sao cho tại {{t = nowMillis + d}}, ước lượng < {{limit}}; nếu phải sang ô mới thì tính theo trạng thái ô tại {{t}}. Kết quả làm tròn lên ({{ceil}}). Không ghi nhận request.
  - Khi chuyển sang ô mới, ô "hiện tại" cũ trở thành ô "trước"; nếu nhảy qua hơn 1 ô thì ô trước coi như 0.

2) {{class TokenBucket}}
- Constructor: {{TokenBucket(double capacity, double refillPerSecond)}} với {{capacity > 0}}, {{refillPerSecond > 0}}. Bắt đầu **đầy** ({{capacity}} token) tại thời điểm lần gọi đầu tiên.
- {{boolean tryAcquire(long nowMillis)}}: nạp bù token theo thời gian trôi (không vượt {{capacity}}), cập nhật mốc thời gian, rồi nếu có >= 1 token thì trừ 1 và trả {{true}}, ngược lại {{false}}.
- {{long retryAfterMillis(long nowMillis)}}: nếu đủ >= 1 token sau khi nạp bù (tính trên trạng thái giả định, **không** làm thay đổi state) thì 0; ngược lại trả thời gian chờ (làm tròn lên) để có đủ 1 token.

Cả hai class phải hoạt động đúng khi {{nowMillis}} đứng yên (nhiều request cùng một mốc) và khi nhảy xa về phía trước.`,
      starter: `class SlidingWindowCounter {
    private final int limit;
    private final long windowMillis;
    // TODO: them cac truong can thiet (prevCount, currCount, currWindowIndex)

    SlidingWindowCounter(int limit, long windowMillis) {
        this.limit = limit;
        this.windowMillis = windowMillis;
        throw new UnsupportedOperationException("TODO");
    }

    boolean tryAcquire(long nowMillis) {
        throw new UnsupportedOperationException("TODO");
    }

    long retryAfterMillis(long nowMillis) {
        throw new UnsupportedOperationException("TODO");
    }
}

class TokenBucket {
    private final double capacity;
    private final double refillPerSecond;
    // TODO: them cac truong can thiet (tokens, lastMillis, da khoi tao)

    TokenBucket(double capacity, double refillPerSecond) {
        this.capacity = capacity;
        this.refillPerSecond = refillPerSecond;
        throw new UnsupportedOperationException("TODO");
    }

    boolean tryAcquire(long nowMillis) {
        throw new UnsupportedOperationException("TODO");
    }

    long retryAfterMillis(long nowMillis) {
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
    static void inRange(long lo, long hi, long v) {
        if (v < lo || v > hi) throw new AssertionError("expected in [" + lo + "," + hi + "] got " + v);
    }
    public static void main(String[] args) {
        check("sliding: dưới hạn mức và vượt hạn mức trong cùng cửa sổ", () -> {
            SlidingWindowCounter sw = new SlidingWindowCounter(3, 1000);
            eq(true, sw.tryAcquire(0));
            eq(true, sw.tryAcquire(100));
            eq(true, sw.tryAcquire(200));
            eq(false, sw.tryAcquire(300));
            eq(false, sw.tryAcquire(300));
        });
        check("sliding: boundary burst bị chặn bởi cửa sổ trước", () -> {
            SlidingWindowCounter sw = new SlidingWindowCounter(100, 1000);
            for (int i = 0; i < 100; i++) eq(true, sw.tryAcquire(990));
            eq(true, sw.tryAcquire(1006));
            eq(false, sw.tryAcquire(1006));
        });
        check("sliding: cửa sổ trước trôi dần và reset khi sang xa", () -> {
            SlidingWindowCounter sw = new SlidingWindowCounter(10, 1000);
            for (int i = 0; i < 10; i++) sw.tryAcquire(0);
            eq(false, sw.tryAcquire(0));
            // tất cả req nằm ở cửa sổ hiện tại (prev=0, curr=10) nên phải sang qua ranh giới
            // tai 1001ms: prev tro thanh 10, weight gan 0 -> estimate ~9.99 < 10
            inRange(1001, 1100, sw.retryAfterMillis(0));
            // vẫn trong cửa sổ 0: prev=0, curr=10 -> bị chặn
            eq(false, sw.tryAcquire(500));
            SlidingWindowCounter sw2 = new SlidingWindowCounter(2, 1000);
            sw2.tryAcquire(0); sw2.tryAcquire(0);
            eq(false, sw2.tryAcquire(0));
            // sang cua so ke tiep (adjacent): prev van dem day du tai ranh gioi -> co the bi chan
            eq(false, sw2.tryAcquire(1000));
            // nhảy xa hơn 1 cửa sổ: dữ liệu cũ được bỏ, được phép lại
            eq(true, sw2.tryAcquire(2500));
        });
        check("token: day luc dau, burst hop le toi capacity roi can", () -> {
            TokenBucket tb = new TokenBucket(5, 1.0);
            eq(true, tb.tryAcquire(0));
            eq(true, tb.tryAcquire(0));
            eq(true, tb.tryAcquire(0));
            eq(true, tb.tryAcquire(0));
            eq(true, tb.tryAcquire(0));
            eq(false, tb.tryAcquire(0));
            inRange(900, 1100, tb.retryAfterMillis(0));
            eq(true, tb.tryAcquire(1000));
        });
        check("token: nap bu khong vuot capacity, retryAfter chinh xac", () -> {
            TokenBucket tb = new TokenBucket(3, 2.0);
            eq(true, tb.tryAcquire(0)); eq(true, tb.tryAcquire(0)); eq(true, tb.tryAcquire(0));
            eq(false, tb.tryAcquire(0));
            eq(true, tb.tryAcquire(10000)); eq(true, tb.tryAcquire(10000)); eq(true, tb.tryAcquire(10000));
            eq(false, tb.tryAcquire(10000));
            inRange(450, 550, tb.retryAfterMillis(10000));
        });
        check("token: retryAfterMillis khong lam thay doi state", () -> {
            TokenBucket tb = new TokenBucket(2, 1.0);
            eq(true, tb.tryAcquire(0)); eq(true, tb.tryAcquire(0));
            eq(false, tb.tryAcquire(0));
            long r1 = tb.retryAfterMillis(0);
            long r2 = tb.retryAfterMillis(0);
            eq(r1, r2);
            eq(false, tb.tryAcquire(0));
            eq(true, tb.tryAcquire(1000));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class SlidingWindowCounter {
    private final int limit;
    private final long windowMillis;
    private long currWindowIndex = -1;
    private long prevCount = 0;
    private long currCount = 0;

    SlidingWindowCounter(int limit, long windowMillis) {
        this.limit = limit;
        this.windowMillis = windowMillis;
    }

    private void rotate(long nowMillis) {
        long idx = Math.floorDiv(nowMillis, windowMillis);
        if (idx == currWindowIndex) return;
        if (idx == currWindowIndex + 1) {
            prevCount = currCount;
        } else {
            prevCount = 0;
        }
        currCount = 0;
        currWindowIndex = idx;
    }

    private double estimate(long nowMillis) {
        rotate(nowMillis);
        long elapsed = nowMillis - currWindowIndex * windowMillis;
        double weight = (windowMillis - elapsed) / (double) windowMillis;
        return prevCount * weight + currCount;
    }

    boolean tryAcquire(long nowMillis) {
        double est = estimate(nowMillis);
        if (est < limit) {
            currCount++;
            return true;
        }
        return false;
    }

    long retryAfterMillis(long nowMillis) {
        if (estimate(nowMillis) < limit) return 0;
        for (long d = 1; d <= windowMillis * 2; d++) {
            if (estimateAt(nowMillis + d) < limit) return d;
        }
        return windowMillis * 2;
    }

    private double estimateAt(long t) {
        long idx = Math.floorDiv(t, windowMillis);
        long p, c;
        if (idx == currWindowIndex) { p = prevCount; c = currCount; }
        else if (idx == currWindowIndex + 1) { p = currCount; c = 0; }
        else { p = 0; c = 0; }
        long elapsed = t - idx * windowMillis;
        double weight = (windowMillis - elapsed) / (double) windowMillis;
        return p * weight + c;
    }
}

class TokenBucket {
    private final double capacity;
    private final double refillPerSecond;
    private double tokens;
    private long lastMillis;
    private boolean initialized = false;

    TokenBucket(double capacity, double refillPerSecond) {
        this.capacity = capacity;
        this.refillPerSecond = refillPerSecond;
        this.tokens = capacity;
    }

    private void init(long nowMillis) {
        if (!initialized) { lastMillis = nowMillis; initialized = true; }
    }

    private double refilled(long nowMillis) {
        init(nowMillis);
        long delta = nowMillis - lastMillis;
        if (delta <= 0) return tokens;
        double t = tokens + (delta / 1000.0) * refillPerSecond;
        return t > capacity ? capacity : t;
    }

    boolean tryAcquire(long nowMillis) {
        double t = refilled(nowMillis);
        lastMillis = nowMillis;
        if (t >= 1.0) { tokens = t - 1.0; return true; }
        tokens = t;
        return false;
    }

    long retryAfterMillis(long nowMillis) {
        double t = refilled(nowMillis);
        if (t >= 1.0) return 0;
        double missing = 1.0 - t;
        double seconds = missing / refillPerSecond;
        return (long) Math.ceil(seconds * 1000.0);
    }
}`,
      hints: [
        'Sliding window: dùng {{Math.floorDiv(nowMillis, windowMillis)}} để lấy chỉ số ô. Khi {{idx}} nhảy quá 1 ô, đặt {{prevCount = 0}} vì ô liền trước không có dữ liệu.',
        'Token bucket: tách hàm "nạp bù trả về số token giả định" dùng chung cho cả {{tryAcquire}} và {{retryAfterMillis}}; chỉ {{tryAcquire}} mới ghi {{lastMillis}} và {{tokens}}. Khởi tạo {{lastMillis}} ở lần gọi đầu tiên để bucket bắt đầu đầy đúng tại mốc đó.',
        'Boundary burst: tại elapsed=6ms, window=1000ms, prev=100, curr=0, limit=100 thì estimate = 99.4, request đầu được chấp nhận nhưng request thứ hai (curr thành 1) phải bị chặn.',
      ],
      explain: `### Sliding window counter
Điểm mấu chốt là {{rotate/estimate}}: khi sang ô kế tiếp thì đẩy {{currCount}} xuống {{prevCount}}; nếu nhảy xa hơn (im lặng lâu) thì {{prevCount}} phải về 0. Công thức {{prev * (windowMillis - elapsed) / windowMillis + curr}} là nội suy tuyến tính: ô trước càng xa (elapsed lớn, weight nhỏ) thì càng ít ảnh hưởng.

### Token bucket
Tách {{refilled(nowMillis)}} (tính thuần) giúp {{retryAfterMillis}} không làm bẩn trạng thái - lỗi hay gặp là hàm "xem trước" lại cập nhật {{lastMillis}} khiến {{tryAcquire}} sau tính sai. Giới hạn bởi {{capacity}} là bắt buộc: không có nó, sau thời gian im lặng {{tokens}} tăng vô hạn và một burst khổng lồ sẽ lọt qua.

### Vì sao dùng {{nowMillis}} giả
Test phải xác định (deterministic): cùng đầu vào cho cùng kết quả. Truyền đồng hồ giả cho phép dựng chính xác tình huống boundary (990ms rồi 1006ms). Hệ thống thật dùng thời gian thực/Redis và phải chấp nhận lệch đồng hồ nhỏ.`,
    },
  ],
  check: [
    {
      q: 'Vì sao fixed window (100 request/phút) vẫn có thể cho qua 200 request trong khoảng 2 giây? (Chọn 1)',
      options: [
        'Vì bộ đếm bị tràn số nguyên ở ranh giới phút',
        'Vì 100 request dồn cuối ô trước và 100 request dồn đầu ô sau đều hợp lệ trong từng ô riêng lẻ (boundary burst)',
        'Vì fixed window không bao giờ reset bộ đếm',
        'Vì client có thể gửi song song nhiều kết nối',
      ],
      answer: 1,
      explain: 'Fixed window reset bộ đếm theo từng ô cố định độc lập. 100 request hợp lệ lúc 00:59 (ô 1) và 100 request hợp lệ lúc 01:00 (ô 2) cộng lại thành 200 request trong ~2 giây quanh ranh giới. Sliding window counter khắc phục bằng cách nhân tỉ lệ ô trước.',
    },
    {
      q: 'Trong sliding window counter, {{estimate = prevCount * weight + currCount}} đang giả định điều gì? (Chọn 1)',
      options: [
        'Mọi request của ô hiện tại đều đến ở cuối ô',
        'Request của ô trước phân bố đều trong ô đó (nên phần còn chồng lên cửa sổ trượt tỉ lệ với weight)',
        'Mỗi client chỉ gửi đúng 1 request mỗi ô',
        'Đồng hồ các server luôn khớp tuyệt đối',
      ],
      answer: 1,
      explain: 'Công thức ngầm giả định request ô trước rải đều, nên chỉ là xấp xỉ (sai số nhỏ), đổi lại chi phí cực thấp: chỉ 2 bộ đếm.',
    },
    {
      q: 'Ưu điểm nổi bật của token bucket so với sliding window counter là gì? (Chọn 1)',
      options: [
        'Không bao giờ cần lưu trạng thái',
        'Cho phép burst tự nhiên tới capacity (quota "để dành") và tính retryAfter chính xác theo tốc độ nạp',
        'Luôn chính xác tuyệt đối mà không cần thao tác nguyên tử khi phân tán',
        'Không thể bị vượt hạn mức trong mọi trường hợp',
      ],
      answer: 1,
      explain: 'Token bucket giữ lại token chưa dùng (tối đa capacity) nên chấp nhận burst hợp lệ, và retryAfter = token thiếu / tốc độ nạp là chính xác. Khi phân tán nó vẫn cần cập nhật nguyên tử (Lua script).',
    },
    {
      q: 'Khi triển khai rate limiter cho ứng dụng chạy 6 instance, vì sao bộ đếm trong biến JVM là sai? (Chọn 1)',
      options: [
        'Vì JVM không hỗ trợ số nguyên đủ lớn',
        'Vì mỗi instance giữ bộ đếm riêng nên hạn mức thực tế nhân lên và còn phụ thuộc cách load balancer phân phối',
        'Vì biến JVM không thread-safe',
        'Vì chỉ gateway mới đọc được HTTP header',
      ],
      answer: 1,
      explain: 'Trạng thái giới hạn tốc độ phải dùng chung (Redis/gateway). Bộ đếm cục bộ từng instance làm vỡ hạn mức tổng; thao tác cập nhật còn phải nguyên tử để tránh race condition.',
    },
  ],
  related: ['api-014', 'api-036', 'api-038'],
  tags: ['rate limiting', 'sliding window', 'token bucket', 'Redis', 'distributed', '429', 'Retry-After'],
},
{
  id: 'lesson-api-009',
  track: 'api',
  order: 9,
  title: 'ETag + If-Match: conditional GET/PUT và chặn lost update (412/428)',
  level: 'senior',
  minutes: 45,
  goals: [
    'Giải thích được ETag (strong/weak), If-None-Match cho cache 304 và If-Match cho optimistic concurrency 412',
    'Phân biệt 412 Precondition Failed, 428 Precondition Required, 409 Conflict và 404 Not Found trong luồng cập nhật',
    'Mô tả được cơ chế thật (Spring ResponseEntity.eTag/WebRequest.checkNotModified, JPA @Version, header ETag) và điểm đơn giản hoá',
    'Cài ResourceStore xử lý GET/PUT có điều kiện, đảm bảo lost update bị chặn bằng kiểm tra version nguyên tử theo ngữ nghĩa',
  ],
  body: `### Tóm tắt
**ETag** (entity tag) là "dấu vân tay phiên bản" của một tài nguyên HTTP. Kết hợp với header điều kiện, nó giải quyết hai bài toán: (1) {{If-None-Match}} cho phép client dùng lại bản cache và nhận **304 Not Modified** (tiết kiệm băng thông); (2) {{If-Match}} cho phép server từ chối ghi đè khi dữ liệu đã bị người khác sửa, trả **412 Precondition Failed** - đây là **optimistic concurrency control** (điều khiển đồng thời lạc quan: cứ cho sửa, nhưng kiểm tra phiên bản lúc ghi). Bài này giải thích cơ chế thật rồi cho bạn tự mô phỏng một {{ResourceStore}} thuần JDK.

### Thuật ngữ (giải thích lần đầu)
- **Tài nguyên (resource)**: thứ được định danh bởi URL, ví dụ {{/accounts/42}} là tài khoản 42.
- **ETag (Entity Tag)**: chuỗi do server sinh ra, gắn với **nội dung/phiên bản** hiện tại của tài nguyên. Strong ETag: {{"v5"}} (khớp byte-for-byte). Weak ETag: {{W/"v5"}} (tương đương về ngữ nghĩa). ETag phải nằm trong dấu nháy kép theo chuẩn HTTP.
- **Conditional request (request có điều kiện)**: request kèm header "chỉ thực hiện nếu điều kiện về phiên bản đúng", ví dụ {{If-Match: "v5"}}.
- **Lost update (mất cập nhật)**: A đọc bản 5, B đọc bản 5, A ghi bản 6, B ghi đè lên bản 6 bằng dữ liệu tính từ bản 5 → thay đổi của A biến mất. Giống hai người cùng sửa một file rồi người lưu sau đè người lưu trước.
- **Optimistic concurrency (đồng thời lạc quan)**: giả định xung đột hiếm, không khoá khi đọc; chỉ kiểm tra phiên bản khi ghi. Ngược lại là pessimistic (khoá từ lúc đọc).
- **412 Precondition Failed**: điều kiện tiên quyết ({{If-Match}}/{{If-None-Match}} với ngữ nghĩa ghi) không thoả.
- **428 Precondition Required**: server yêu cầu client phải gửi điều kiện (ví dụ bắt buộc {{If-Match}}) nhưng client không gửi.
- **409 Conflict**: xung đột **nghiệp vụ/trạng thái** (trùng mã, đơn đã huỷ không cho sửa) - khác 412 (xung đột **phiên bản**).

### 1) Cơ chế thật: ETag sinh ra và dùng thế nào
**Sinh ETag:** thường là số phiên bản tăng đơn điệu ({{"v7"}}, hoặc giá trị cột {{@Version}}), hoặc hash ổn định của nội dung. **Không** dùng timestamp độ chính xác giây (hai lần sửa trong cùng giây → cùng ETag → mất cập nhật) và **không** dùng {{hashCode()}}/thứ tự field ngẫu nhiên.

**GET có điều kiện (cache):** client gửi {{If-None-Match: "v7"}}. Server so khớp với phiên bản hiện tại: giống → **304 Not Modified**, không có body; khác → **200 OK** kèm body mới và {{ETag}} mới.

**PUT/PATCH có điều kiện (chống lost update):** client gửi {{If-Match: "v7"}}. Server chỉ ghi nếu phiên bản hiện tại đúng là "v7", rồi tăng phiên bản và trả {{ETag}} mới. Nếu đã thành "v8" → **412 Precondition Failed** (kèm {{ETag}} hiện tại). Nếu client quên gửi {{If-Match}} trên endpoint bắt buộc → **428 Precondition Required**.

~~~seq
title: Chống lost update bằng ETag + If-Match
actors: Client A | Client B | API Server | DB
Client A -> API Server: GET /accounts/42
API Server -> DB: doc account 42 (version 5)
API Server --> Client A: 200 + ETag: "v5" + body
Client B -> API Server: GET /accounts/42
API Server --> Client B: 200 + ETag: "v5" + body
Client A -> API Server: PUT /accounts/42 + If-Match: "v5"
API Server -> DB: UPDATE ... WHERE id=42 AND version=5
API Server --> Client A: 200 + ETag: "v6"
Client B -> API Server: PUT /accounts/42 + If-Match: "v5"
API Server -> DB: UPDATE ... WHERE id=42 AND version=5 (0 row)
API Server --> Client B: 412 Precondition Failed + ETag: "v6"
note Client B: GET lai, merge thay doi, PUT voi If-Match: "v6"
~~~

### 2) Tên class/cấu hình thật (Java/Spring) và cách chúng hoạt động
- **JPA {{@Version}}** ({{jakarta.persistence.Version}}): đánh dấu cột phiên bản (thường {{long}} hoặc {{Integer}}). Hibernate tự thêm {{WHERE version = ?}} vào câu UPDATE và tăng version; nếu số dòng ảnh hưởng = 0 thì ném {{OptimisticLockException}}. Đây là chốt chặn ở tầng DB - nguyên tử giữa nhiều instance.
- **{{ResponseEntity.eTag(String)}}** (Spring Web): gắn header {{ETag}} vào response. Ví dụ {{ResponseEntity.ok().eTag("\"" + version + "\"").body(dto)}} (tự thêm dấu nháy kép).
- **{{WebRequest.checkNotModified(String etag)}}**: tiện ích so khớp {{If-None-Match}}; trả {{true}} nếu nên trả 304 (Spring tự xử lý response).
- **{{ShallowEtagHeaderFilter}}** (Spring): tự tính ETag bằng mã băm (hash) của response body và tự trả 304 cho GET. Nó **chỉ tiết kiệm băng thông** (server vẫn chạy controller và serialize đầy đủ) và **không** xử lý {{If-Match}} cho PUT/PATCH để chống lost update - nên với optimistic concurrency khi ghi, phải dùng ETag gắn với version nghiệp vụ/DB.
- **So sánh strong vs weak:** {{If-Match}} dùng **so sánh mạnh** theo RFC 9110; ETag yếu {{W/"5"}} không khớp strong comparison, nên đừng dùng weak ETag cho {{If-Match}}.

### 3) Phân biệt các mã lỗi hay nhầm
| Tình huống | Mã | Lý do |
|---|---|---|
| GET + {{If-None-Match}} khớp phiên bản hiện tại | 304 | Dùng lại cache, không body |
| PUT/PATCH + {{If-Match}} **không** khớp phiên bản hiện tại | 412 | Version lệch, client phải GET lại và merge/retry |
| PUT/PATCH tới endpoint bắt buộc điều kiện nhưng **thiếu** {{If-Match}} | 428 | Server yêu cầu precondition, client bổ sung rồi gọi lại |
| Tài nguyên không tồn tại | 404 | Không có gì để so khớp phiên bản |
| Xung đột nghiệp vụ (đơn đã {{PAID}} không cho huỷ), version vẫn khớp | 409 | Không phải lỗi phiên bản; là quy tắc trạng thái |

### 4) Bản mô phỏng đơn giản hoá ở đâu
Bài tập cài {{ResourceStore}} thuần JDK (lưu trong {{Map}}), không HTTP framework, không DB, không JSON.
- **ETag = version số dạng chuỗi** (ví dụ {{"v1"}}, {{"v2"}}) tăng đơn điệu mỗi lần PUT thành công. Hệ thống thật có thể dùng giá trị {{@Version}} của JPA hoặc hash nội dung.
- **"Nguyên tử" ở mức ngữ nghĩa trong một tiến trình:** logic phải là "kiểm tra version và ghi dựa trên cùng trạng thái hiện tại" (đọc version hiện tại rồi mới quyết định). Hệ thống thật chốt bằng {{WHERE version=?}} ở DB để nguyên tử giữa nhiều instance.
- **Chỉ mô phỏng GET/PUT và các mã 200/304/404/412/428**. Hệ thống thật còn 204, 409 nghiệp vụ, {{If-None-Match: *}}, Vary, cache-control...

### Lỗi hay gặp
- **Bỏ qua {{If-Match}} và luôn ghi đè:** lost update quay lại.
- **Dùng weak ETag cho {{If-Match}}:** strong comparison không khớp → client luôn nhận 412.
- **Sinh ETag từ {{hashCode()}} hoặc timestamp giây:** không ổn định/không đủ độ phân giải.
- **Không trả {{ETag}} sau PUT:** client không có version mới cho lần sửa tiếp theo.
- **Nhầm 412 với 409:** 412 = lệch phiên bản (hãy GET lại), 409 = vi phạm quy tắc nghiệp vụ.
- **So sánh version bằng "đọc rồi if trong Java" trên nhiều instance:** race condition; phải chốt ở DB.

### Liên hệ phỏng vấn
Câu kinh điển: "Hai người cùng sửa hồ sơ khách hàng, làm sao tránh mất dữ liệu?" Trả lời: optimistic concurrency bằng version/ETag. GET trả {{ETag}}; client PUT kèm {{If-Match}}; server từ chối 412 nếu lệch, client GET lại rồi merge. Tầng DB dùng {{@Version}} (JPA) hoặc {{UPDATE ... WHERE id=? AND version=?}} để nguyên tử. Phân biệt rõ 412 (version) với 409 (nghiệp vụ) và 428 (thiếu precondition).

> Senior tip: Với dữ liệu nhạy cảm (số dư, hạn mức), coi **thiếu {{If-Match}} là lỗi** (428) thay vì "cho qua cho tiện". Và luôn trả kèm {{ETag}} hiện tại trong response 412/428 để client không phải đoán mình đang lệch phiên bản nào.`,
  exercises: [
    {
      title: 'ResourceStore: GET/PUT có điều kiện với ETag, chặn lost update',
      prompt: `Cài {{class ResourceStore}} quản lý tài nguyên dạng key-value (key là id chuỗi, value là nội dung chuỗi) kèm **version tăng đơn điệu** cho từng key. Không dùng HTTP framework, không DB, không I/O.

Các loại hỗ trợ (đã khai báo sẵn, dùng lại):
- {{record Resource(String id, String body, String etag)}} — {{etag}} là chuỗi dạng {{"v" + version}} (ví dụ {{"v1"}}).
- {{record StoreResponse(int status, Resource resource)}} — {{resource}} có thể {{null}} với 304/404/412/428.

Yêu cầu method:

1) {{StoreResponse get(String id, String ifNoneMatch)}}
- Nếu {{id}} không tồn tại: trả {{(404, null)}}.
- Nếu {{ifNoneMatch}} khác {{null}} và **bằng đúng** {{etag}} hiện tại: trả {{(304, null)}}.
- Ngược lại: trả {{(200, Resource(id, body, etag))}}.

2) {{StoreResponse put(String id, String body, String ifMatch)}}
- Nếu {{id}} không tồn tại: trả {{(404, null)}} (bài này không xử lý tạo mới).
- Nếu {{ifMatch}} là {{null}}: trả {{(428, Resource(id, bodyHienTai, etagHienTai))}}.
- Nếu {{ifMatch}} **không bằng** {{etag}} hiện tại: trả {{(412, Resource(id, bodyHienTai, etagHienTai))}}.
- Nếu khớp: cập nhật {{body}}, tăng version thêm 1, trả {{(200, Resource(id, bodyMoi, etagMoi))}}.

3) {{void seed(String id, String body)}} — tạo tài nguyên mới với version 1 (etag {{"v1"}}). Nếu id đã tồn tại, đặt lại về v1.

So khớp ETag là so khớp chuỗi **bằng đúng** (strong). Không dùng thời gian thực, không ngủ.`,
      starter: `record Resource(String id, String body, String etag) {}
record StoreResponse(int status, Resource resource) {}

class ResourceStore {
    // TODO: luu trang thai theo id (body + version)

    void seed(String id, String body) {
        throw new UnsupportedOperationException("TODO");
    }

    StoreResponse get(String id, String ifNoneMatch) {
        throw new UnsupportedOperationException("TODO");
    }

    StoreResponse put(String id, String body, String ifMatch) {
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
        check("get tra 200 kem etag, va 304 khi If-None-Match khop", () -> {
            ResourceStore s = new ResourceStore();
            s.seed("acc1", "balance=100");
            StoreResponse r1 = s.get("acc1", null);
            eq(200, r1.status());
            eq("v1", r1.resource().etag());
            eq("balance=100", r1.resource().body());
            StoreResponse r2 = s.get("acc1", "v1");
            eq(304, r2.status());
            eq(null, r2.resource());
            StoreResponse r3 = s.get("acc1", "v0");
            eq(200, r3.status());
            eq("v1", r3.resource().etag());
        });
        check("get/put tren id khong ton tai tra 404", () -> {
            ResourceStore s = new ResourceStore();
            eq(404, s.get("none", null).status());
            eq(404, s.put("none", "x", "v1").status());
        });
        check("put thiếu If-Match trả 428 và không đổi dữ liệu", () -> {
            ResourceStore s = new ResourceStore();
            s.seed("acc2", "A");
            StoreResponse r = s.put("acc2", "B", null);
            eq(428, r.status());
            eq("v1", r.resource().etag());
            eq("A", r.resource().body());
            eq("A", s.get("acc2", null).resource().body());
            eq("v1", s.get("acc2", null).resource().etag());
        });
        check("put với If-Match khớp thì cập nhật và tăng version", () -> {
            ResourceStore s = new ResourceStore();
            s.seed("acc3", "A");
            StoreResponse r = s.put("acc3", "B", "v1");
            eq(200, r.status());
            eq("v2", r.resource().etag());
            eq("B", r.resource().body());
            StoreResponse r2 = s.put("acc3", "C", "v2");
            eq(200, r2.status());
            eq("v3", r2.resource().etag());
        });
        check("lost update bị chặn: put với etag cũ trả 412, dữ liệu giữ nguyên", () -> {
            ResourceStore s = new ResourceStore();
            s.seed("acc4", "balance=100");
            eq("v1", s.get("acc4", null).resource().etag());
            eq("v1", s.get("acc4", null).resource().etag());
            StoreResponse a = s.put("acc4", "balance=80", "v1");
            eq(200, a.status());
            eq("v2", a.resource().etag());
            StoreResponse b = s.put("acc4", "balance=70", "v1");
            eq(412, b.status());
            eq("v2", b.resource().etag());
            eq("balance=80", b.resource().body());
            eq("balance=80", s.get("acc4", null).resource().body());
            eq("v2", s.get("acc4", null).resource().etag());
        });
        check("sau 412, client đọc lại và put với etag mới thì thành công", () -> {
            ResourceStore s = new ResourceStore();
            s.seed("acc5", "v1data");
            eq(200, s.put("acc5", "v2data", "v1").status());
            eq(412, s.put("acc5", "stale", "v1").status());
            StoreResponse fresh = s.get("acc5", null);
            eq("v2", fresh.resource().etag());
            StoreResponse retry = s.put("acc5", "v3data", fresh.resource().etag());
            eq(200, retry.status());
            eq("v3", retry.resource().etag());
            eq("v3data", s.get("acc5", null).resource().body());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record Resource(String id, String body, String etag) {}
record StoreResponse(int status, Resource resource) {}

class ResourceStore {
    private static class Entry {
        String body;
        int version;
        Entry(String body, int version) { this.body = body; this.version = version; }
    }

    private final Map<String, Entry> data = new HashMap<>();

    private String etagOf(Entry e) { return "v" + e.version; }

    void seed(String id, String body) {
        data.put(id, new Entry(body, 1));
    }

    StoreResponse get(String id, String ifNoneMatch) {
        Entry e = data.get(id);
        if (e == null) return new StoreResponse(404, null);
        String etag = etagOf(e);
        if (ifNoneMatch != null && ifNoneMatch.equals(etag)) {
            return new StoreResponse(304, null);
        }
        return new StoreResponse(200, new Resource(id, e.body, etag));
    }

    StoreResponse put(String id, String body, String ifMatch) {
        Entry e = data.get(id);
        if (e == null) return new StoreResponse(404, null);
        String etag = etagOf(e);
        if (ifMatch == null) {
            return new StoreResponse(428, new Resource(id, e.body, etag));
        }
        if (!ifMatch.equals(etag)) {
            return new StoreResponse(412, new Resource(id, e.body, etag));
        }
        e.version += 1;
        e.body = body;
        String newEtag = etagOf(e);
        return new StoreResponse(200, new Resource(id, e.body, newEtag));
    }
}`,
      hints: [
        'Lưu mỗi tài nguyên là (body, version). {{etag}} luôn dẫn xuất từ version ({{"v" + version}}). Tăng version chỉ khi PUT thành công với {{If-Match}} khớp.',
        'PUT: kiểm tra theo thứ tự - 404, thiếu {{If-Match}} (428, kèm trạng thái hiện tại), lệch etag (412, kèm trạng thái hiện tại), rồi mới cập nhật.',
        'GET với {{If-None-Match}} khớp trả 304 và {{resource}} là {{null}}. So khớp bằng {{String.equals}} (strong comparison).',
      ],
      explain: `### Kiểm tra và ghi là một quyết định liền mạch
Trong {{put}}, đọc {{etag}} hiện tại, so với {{ifMatch}}, rồi mới tăng version/đổi body. Nếu tách rời thì giữa hai bước luồng khác có thể chen vào (race condition). Bài tập đơn tiến trình nên tuần tự là đủ; hệ thống thật chốt bằng {{UPDATE ... WHERE id=? AND version=?}} (DB trả 0 row → 412) hoặc JPA {{@Version}}.

### Dẫn xuất ETag từ version
ETag là {{"v" + version}} nên luôn đồng bộ với trạng thái, không thể "quên cập nhật". Tương đương dùng cột {{@Version}} làm nguồn sự thật. Sinh ETag từ timestamp giây hoặc {{hashCode()}} là bẫy.

### 304 vs 412
304 (GET + {{If-None-Match}} khớp) = "bạn đang cầm bản mới nhất, đừng tải lại" (tối ưu băng thông). 412 (PUT + {{If-Match}} lệch) = "bạn đang sửa trên bản cũ, tôi từ chối ghi đè" (bảo toàn dữ liệu). Cùng cơ chế ETag nhưng hai mục tiêu khác nhau.`,
    },
  ],
  check: [
    {
      q: 'Client PUT kèm {{If-Match: "v5"}} nhưng tài nguyên hiện tại là {{v6}}. Server nên trả mã nào? (Chọn 1)',
      options: [
        '409 Conflict',
        '412 Precondition Failed',
        '304 Not Modified',
        '428 Precondition Required',
      ],
      answer: 1,
      explain: '412 Precondition Failed nghĩa là điều kiện phiên bản (If-Match) không thoả - client đang sửa trên bản cũ. 409 dành cho xung đột nghiệp vụ/trạng thái, 304 cho GET có điều kiện khớp, 428 khi thiếu precondition.',
    },
    {
      q: 'Vì sao {{ShallowEtagHeaderFilter}} của Spring KHÔNG thay thế được optimistic concurrency cho PUT/PATCH? (Chọn 1)',
      options: [
        'Vì filter này chỉ hỗ trợ JSON, không hỗ trợ XML',
        'Vì nó tính ETag từ hash body để tiết kiệm băng thông GET/304, nhưng không kiểm tra {{If-Match}} theo version nghiệp vụ khi ghi',
        'Vì filter này tự động khoá database',
        'Vì ETag do filter sinh ra luôn là weak ETag',
      ],
      answer: 1,
      explain: 'ShallowEtagHeaderFilter giúp cache GET (trả 304) nhưng không gắn với version nghiệp vụ/DB và không chặn ghi đè. Optimistic concurrency (điều khiển đồng thời lạc quan) khi ghi cần ETag gắn với {{@Version}}/phiên bản dữ liệu và kiểm tra {{If-Match}} (hoặc {{WHERE version=?}}).',
    },
    {
      q: 'Trường hợp nào nên trả **428 Precondition Required** thay vì chấp nhận cập nhật? (Chọn 1)',
      options: [
        'Khi {{If-Match}} khớp phiên bản hiện tại',
        'Khi endpoint bắt buộc điều kiện phiên bản để tránh lost update nhưng client không gửi {{If-Match}}',
        'Khi tài nguyên không tồn tại',
        'Khi body JSON sai cú pháp',
      ],
      answer: 1,
      explain: '428 báo client phải kèm precondition ({{If-Match}}) rồi gọi lại. Với dữ liệu nhạy cảm, chấp nhận PUT không điều kiện đồng nghĩa chấp nhận rủi ro ghi đè mất dữ liệu.',
    },
    {
      q: 'Cách sinh ETag nào **dễ gây lỗi** cho optimistic concurrency? (Chọn 1)',
      options: [
        'Dùng giá trị cột {{@Version}} tăng đơn điệu của JPA',
        'Dùng hash ổn định của nội dung tài nguyên',
        'Dùng {{updated_at}} chỉ chính xác tới giây, hoặc dùng {{hashCode()}}/thứ tự field không ổn định',
        'Dùng chuỗi phiên bản {{"v" + version}} tăng mỗi lần ghi thành công',
      ],
      answer: 2,
      explain: 'Timestamp độ phân giải giây có thể trùng khi hai lần sửa trong cùng giây (mất cập nhật), còn {{hashCode()}}/thứ tự không ổn định làm ETag đổi vô cớ hoặc không phản ánh phiên bản thật. Version tăng đơn điệu hoặc hash nội dung ổn định mới an toàn.',
    },
  ],
  related: ['api-014', 'api-037', 'api-038'],
  tags: ['ETag', 'If-Match', 'If-None-Match', 'optimistic concurrency', '412', '428', '304', 'lost update'],
},
{
  id: 'lesson-api-010',
  track: 'api',
  order: 10,
  title: 'Idempotency từ gốc: vì sao POST phải idempotent và kho ConcurrentHashMap chống request song song',
  level: 'senior',
  minutes: 40,
  goals: [
    'Giải thích được vì sao mạng chỉ bảo đảm "ít nhất một lần" và vì sao retry POST có thể trừ tiền hai lần',
    'Phân biệt "kiểm tra rồi ghi" (check-then-act) với thao tác nguyên tử, và vì sao ConcurrentHashMap giải quyết được race condition',
    'Cài được idempotency store có state machine IN_PROGRESS/DONE, TTL và trả 409 khi request trùng đến lúc đang xử lý',
    'Chọn nơi lưu key cho production (DB unique index vs Redis) và biết giới hạn của bộ nhớ trong một JVM',
  ],
  body: `### Tóm tắt
POST không idempotent: gửi hai lần có thể tạo hai giao dịch. Nhưng timeout là chuyện bình thường, nên client **buộc** phải retry; muốn retry an toàn thì client gửi kèm một **idempotency key** (khoá chống trùng) đại diện cho *một thao tác*, còn server phải nhận ra request trùng bằng một khoá gồm key + phạm vi + fingerprint body, rồi trả lại kết quả cũ. Phần khó không phải là thêm một header, mà là làm thao tác "kiểm tra rồi ghi" **nguyên tử** khi hai request cùng key đến cùng lúc. Bài này đi từ bảo đảm giao delivery, tới race condition, rồi cài một store bằng ConcurrentHashMap có state machine, TTL và cơ chế giành lại entry treo.

### 1. Mạng chỉ hứa "ít nhất một lần"
**Delivery guarantee (bảo đảm giao delivery)** là mức cam kết của tầng truyền tin: message có thể mất, có thể trùng, hay chắc chắn đến đúng một lần.

- **At-most-once** (nhiều nhất một lần): gửi rồi quên; lỗi thì mất luôn. Ví dụ gửi log qua UDP, mất vài dòng không sao.
- **At-least-once** (ít nhất một lần): gửi lại đến khi nhận ACK; có thể trùng. Đây là mức thực tế của HTTP khi client có retry.
- **Exactly-once** (đúng một lần): ở tầng mạng là **không tồn tại** trong hệ phân tán có lỗi, vì bên gửi không thể phân biệt "request đã tới nhưng response mất" với "request chưa tới". Muốn có hiệu ứng đúng một lần, ta phải đẩy bài toán lên **tầng nghiệp vụ**: cho phép trùng (at-least-once) rồi **phát hiện và bỏ qua** cái trùng. Đó là effectively-once, và idempotency key là công cụ phổ biến nhất.

**Vì sao response mất?** Một request đi qua nhiều chặng, mỗi chặng có timeout riêng:

~~~text
Client --(1)--> Load balancer --(2)--> API gateway --(3)--> Service --(4)--> DB
   |                 |                  |                 |            |
 timeout 30s     timeout 10s        timeout 5s       timeout 2s    commit
~~~

Nếu DB commit ở giây thứ 3 nhưng gateway đã timeout ở giây thứ 2 và đóng kết nối, client nhận lỗi. Dữ liệu **đã** được ghi. Client không có cách nào biết, nên retry là hợp lý — và nếu không có idempotency key, mỗi lần retry là một giao dịch mới.

Ví dụ số: khách bấm "Chuyển 100.000đ". App đặt timeout 30 giây; service mất 31 giây vì DB chậm. App huỷ, hiện "Lỗi, thử lại", người dùng bấm lại 3 lần. Không có key: 4 giao dịch × 100.000đ = 400.000đ bị trừ. Có key: 1 giao dịch, 3 lần còn lại nhận lại đúng kết quả cũ.

### 2. Idempotency key định danh một thao tác, không phải một lần gửi
Key do **client** sinh, một lần cho mỗi lần người dùng thực hiện hành động (mỗi lần bấm "Thanh toán"), rồi gửi kèm **mọi** lần retry của hành động đó. Nếu client sinh key mới mỗi lần retry, server không có cách nào phân biệt retry với giao dịch mới.

Header thường là {{Idempotency-Key: 9f1c2e7a-...}}; bản nháp IETF {{Idempotency-Key}} chuẩn hoá tên header này. Bốn thành phần của một thiết kế đúng:

| Thành phần | Vì sao cần | Ví dụ |
|---|---|---|
| Phạm vi (scope) | Hai tenant hoặc hai endpoint khác nhau không được đụng key | {{tenant=42, POST /payments, key=9f1c...}} |
| Fingerprint body | Cùng key nhưng body khác là lỗi client, phải từ chối | SHA-256 của raw body |
| Kết quả đã lưu | Retry phải nhận lại đúng status và body cũ | status 201, body txn_1 |
| TTL | Key không sống mãi, nhưng phải dài hơn cửa sổ retry | 24 giờ |

Trạng thái server phải xử lý:

| Tình huống | Hành vi |
|---|---|
| Key mới | Chạy nghiệp vụ, lưu kết quả, trả về |
| Key cũ, cùng body, đã xong | Trả lại status + body đã lưu, **không** chạy lại |
| Key cũ, cùng body, đang xử lý | {{409 REQUEST_IN_PROGRESS}} (hoặc chờ có giới hạn) |
| Key cũ, body khác | {{422}} (một số API dùng 409 hoặc 400), **không** chạy |
| Key hết TTL | Coi như key mới |

### 3. "Kiểm tra rồi ghi" là một race condition
**Race condition (đua dữ liệu)** là khi kết quả phụ thuộc vào thứ tự xen kẽ của các thread. Đoạn code sau đúng khi chỉ một request, sai khi hai request cùng key đến cùng lúc:

~~~java
if (!store.containsKey(key)) {
    store.put(key, charge());   // đọc ở dòng trên, ghi ở dòng dưới: hai bước rời nhau
}
~~~

Hai thread cùng key:

| Thời điểm | Thread A | Thread B | Map |
|---|---|---|---|
| t1 | containsKey trả về false | | trống |
| t2 | | containsKey trả về false | trống |
| t3 | charge() trừ 100.000đ | | trống |
| t4 | put(key, kết quả) | charge() trừ 100.000đ | có key |
| t5 | | put(key, kết quả) | có key |

Cả hai đều thấy "chưa có" và đều chạy nghiệp vụ. Đây chính xác là lỗi ta muốn tránh.

**Nguyên tử (atomic)** nghĩa là "không thể chen ngang": thao tác diễn ra trọn vẹn. ConcurrentHashMap cung cấp các thao tác nguyên tử:

- {{putIfAbsent(k, v)}}: chỉ ghi nếu chưa có; trả về giá trị cũ, hoặc null nếu bạn là người ghi đầu tiên.
- {{computeIfAbsent(k, f)}}: tính và ghi trong một thao tác; hàm f chỉ chạy một lần cho mỗi key.
- {{replace(k, old, new)}} và {{remove(k, v)}}: so sánh-rồi-thay (CAS) trên giá trị.

~~~java
Stored result = cache.computeIfAbsent(key, k -> charge());   // chỉ một thread chạy charge()
~~~

Hai lưu ý quan trọng của {{computeIfAbsent}}:

1. Nó **giữ lock của bin** (một ô trong bảng băm) trong lúc chạy hàm. Nếu nghiệp vụ gọi mạng mất 2 giây, các key khác rơi cùng bin cũng bị chặn. Vì vậy với nghiệp vụ dài, hãy đặt vào map một "lời hứa" ({{FutureTask}}) rồi chạy nó **ngoài** lock.
2. Hàm bên trong **không được** sửa chính map đó; từ Java 9, hành vi này bị chặn và ném {{IllegalStateException: Recursive update}}.

### 4. State machine: IN_PROGRESS, DONE và request đến lúc đang xử lý
Nếu chỉ dùng {{computeIfAbsent}}, request thứ hai sẽ **chờ** request thứ nhất chạy xong (vì cùng bin lock), kể cả khi client đã timeout từ lâu. Thực tế, client retry sau 30 giây không nên bị block thêm 30 giây. Mô hình tốt hơn là **state machine** (máy trạng thái) với ba trạng thái:

- {{IN_PROGRESS}}: đã nhận request, đang chạy nghiệp vụ.
- {{DONE}}: đã có kết quả (status + body) để trả lại.
- Thất bại: **không** lưu vào map; xoá entry để lần retry sau được chạy lại.

Luồng xử lý:

~~~seq
title: Idempotency key voi hai request cung key
actors: Client | API | Store | Payment
Client -> API: POST /payments, key=K (lan 1)
API -> Store: putIfAbsent(K, IN_PROGRESS)
note Store: thang: request dau tien chiem quyen
API -> Payment: charge 100k
Client -> API: POST /payments, key=K (lan 2, retry)
API -> Store: thay IN_PROGRESS
API --> Client: 409 REQUEST_IN_PROGRESS
Payment --> API: 201 txn_1
API -> Store: DONE + 201 txn_1
Client -> API: POST /payments, key=K (lan 3)
API -> Store: thay DONE
API --> Client: 201 txn_1 (khong chay lai)
~~~

**Vì sao trả 409?** Vì request thứ hai là bản sao của một request đang chạy, không phải lỗi client. Client nên đợi một chút theo {{Retry-After}} rồi thử lại; nếu vẫn 409 sau vài lần thì báo "đang xử lý". Nếu trả 200 với body rỗng, client sẽ tưởng giao dịch mới thành công và có thể bỏ qua kết quả thật.

**Entry treo (stale)**: nếu instance chết giữa lúc {{IN_PROGRESS}}, entry nằm lại mãi. Cách xử lý là **stale timeout**: quá {{staleMillis}} mà vẫn {{IN_PROGRESS}} thì cho phép request sau **giành lại** entry bằng {{replace(key, oldEntry, newEntry)}}. Vì {{replace}} là CAS, nếu entry đã bị thread cũ cập nhật thì việc giành lại thất bại và ta thử lại. Thread cũ khi xong vẫn cập nhật entry của nó (đã tách khỏi map) nên không làm hỏng dữ liệu của người mới; nhưng kết quả của nó có thể bị bỏ, vì client đó đã timeout từ lâu. Trong production, các entry {{IN_PROGRESS}} quá hạn còn được một job đối soát rà lại với cổng thanh toán.

### 5. TTL và bộ nhớ
Mỗi entry giữ: key (ví dụ 40 byte), fingerprint (32 byte nếu là SHA-256), status + body (vài trăm byte), cộng overhead object/entry của ConcurrentHashMap. Với 50.000 key và body 200 byte, tổng khoảng 50.000 × 400 byte ≈ 20 MB — chấp nhận được, nhưng phải có TTL để không phình vô hạn.

Hai mốc thời gian khác nhau:

- **TTL của entry DONE**: tính từ lúc bắt đầu request. Phải dài hơn cửa sổ retry của client (ví dụ 24 giờ); nếu ngắn hơn, retry sau khi hết TTL bị coi là giao dịch mới và có thể trừ tiền lần hai.
- **Stale timeout của entry IN_PROGRESS**: tính từ lúc bắt đầu, thường ngắn hơn TTL (vài chục giây tới vài phút) để nhận ra instance chết.

Dọn rác: cách đơn giản là một job định kỳ xoá entry quá hạn; cách tốt hơn là dùng cache có TTL sẵn (Caffeine với {{expireAfterWrite}}, hoặc Redis với {{EX}}).

### 6. Production: DB hay Redis?
Bộ nhớ trong một JVM chỉ đúng khi hệ thống có **một** instance. Khi có 6 instance sau load balancer, mỗi instance có map riêng: request retry có thể rơi vào instance khác và không thấy key. Khi đó:

**Database (cho tiền, cần audit).** Bảng {{idempotency_keys(scope, key, request_hash, status, response_body, created_at, expires_at)}} với unique index trên {{(scope, key)}}. Thứ tự đúng là **insert trước** (hoặc insert cùng transaction với nghiệp vụ) và dựa vào unique constraint để chỉ một request thắng; request thua đọc lại kết quả của request thắng. Ưu điểm: bền qua restart, audit được, có thể cùng transaction với nghiệp vụ. Nhược điểm: thêm một round trip DB mỗi request; cần job dọn.

**Redis (throughput cao).** {{SET key value NX EX 86400}}: {{NX}} chỉ set nếu chưa tồn tại (nguyên tử), {{EX}} đặt TTL. Request thắng chạy nghiệp vụ rồi ghi kết quả. Nhược điểm: Redis có thể mất dữ liệu nếu cấu hình không đúng, nên với tiền thường dùng Redis để chặn tức thời và DB làm nguồn sự thật.

**Hybrid.** Redis chặn trùng trong vài giây đầu; DB giữ kết quả và TTL dài.

Điểm cốt lõi: idempotency key không tạo ra exactly-once. Nó biến "có thể trùng" thành "trùng được phát hiện", với điều kiện key sống đủ lâu, được lưu ở nơi dùng chung, và việc kiểm tra key nằm cùng biên với nghiệp vụ.

### 7. Lỗi hay gặp
- **Sinh key mỗi lần retry**: key phải sinh ở tầng nghiệp vụ, không phải trong interceptor retry.
- **Key không có phạm vi**: hai tenant dùng cùng UUID sẽ đọc kết quả của nhau.
- **Không lưu body**: retry trả 200 rỗng, client tưởng giao dịch mới.
- **Chỉ lưu key, không kiểm tra body**: dùng lại key cho giao dịch khác, sai tiền.
- **Kiểm tra rồi ghi tách rời**: race condition ở mục 3.
- **Chạy nghiệp vụ dài trong {{computeIfAbsent}}**: giữ lock bin, chặn key khác; dùng {{FutureTask}} hoặc lock theo key.
- **TTL ngắn hơn cửa sổ retry**: trừ tiền hai lần.
- **Cache cả thất bại**: nếu lưu exception, retry sẽ nhận lại lỗi cũ thay vì được chạy lại.
- **Log cả body**: body có dữ liệu cá nhân; phải che PII.

> Senior tip: Khi được hỏi "làm sao exactly-once?", đừng trả lời "dùng idempotency key" rồi dừng. Hãy nói: ở tầng mạng chỉ có at-least-once; ta đạt effectively-once bằng cách kết hợp retry có kiểm soát (chỉ retry lỗi tạm thời, backoff cộng jitter), idempotency key có TTL dài hơn cửa sổ retry, và một nguồn sự thật chung (DB unique index hoặc Redis SET NX). Nếu hệ thống chỉ có một instance, ConcurrentHashMap là đủ; nhiều instance thì map trong JVM chỉ là mô phỏng để hiểu, không phải giải pháp.

### Liên hệ phỏng vấn
Bốn câu hay được hỏi và hướng trả lời:

1. **"POST timeout thì client nên làm gì?"** Trước tiên đọc lỗi: timeout và 5xx là lỗi tạm thời, 4xx là lỗi vĩnh viễn. Với lỗi tạm thời, retry cùng idempotency key và cùng body, backoff cộng jitter. Với 4xx, sửa request, đừng retry mù.
2. **"Hai request cùng key đến cùng lúc?"** {{putIfAbsent}} hoặc {{computeIfAbsent}} để chỉ một request chạy; request còn lại nhận 409 nếu đang chạy, hoặc kết quả đã lưu nếu đã xong.
3. **"Key lưu ở đâu?"** Một JVM: ConcurrentHashMap (chỉ để học). Nhiều instance: DB unique index cho tiền, Redis SET NX cho throughput cao, kèm TTL.
4. **"TTL bao lâu?"** Dài hơn cửa sổ retry tối đa của client (thường 24 giờ) và dài hơn thời gian xử lý tối đa để tránh chạy lại khi request vẫn đang xử lý; entry treo dùng stale timeout riêng.`,
  exercises: [
    {
      title: 'IdempotencyExecutor: state machine, TTL và chống đua',
      prompt: `Viết {{IdempotencyExecutor}} — tầng chống trùng của một API thanh toán — dùng {{ConcurrentHashMap}} và **đồng hồ truyền vào** (không dùng {{System.currentTimeMillis}}, không {{Thread.sleep}} trong code của bạn).

Constructor: {{IdempotencyExecutor(long ttlMillis, long staleMillis)}}, yêu cầu ttlMillis > 0 và staleMillis > 0 (sai thì ném {{IllegalArgumentException}}).

{{Stored execute(String key, String body, long nowMillis, Supplier<Stored> action)}}:

- {{key}} null hoặc rỗng/toàn khoảng trắng thì ném {{IllegalArgumentException}}.
- Chưa có entry, hoặc entry đã DONE và {{nowMillis >= startedAtMillis + ttlMillis}}: nhận quyền, gọi {{action}} **đúng một lần**, lưu kết quả (fingerprint là {{body}}, null coi như chuỗi rỗng) và trả về. Nếu {{action}} ném {{RuntimeException}}: **xoá** entry rồi ném lại, không cache thất bại.
- Có entry nhưng fingerprint khác: trả {{Stored(422, "IDEMPOTENCY_KEY_REUSED")}} và không gọi {{action}}.
- Cùng fingerprint, đã DONE: trả kết quả đã lưu, không gọi {{action}}.
- Cùng fingerprint, đang IN_PROGRESS và {{nowMillis < startedAtMillis + staleMillis}}: trả {{Stored(409, "REQUEST_IN_PROGRESS")}}, không gọi {{action}}.
- Đang IN_PROGRESS nhưng {{nowMillis >= startedAtMillis + staleMillis}} (request trước bị coi là treo): giành lại entry bằng {{replace(key, oldEntry, newEntry)}}; giành được thì chạy {{action}} và lưu kết quả mới.

Yêu cầu: nhiều thread gọi cùng key cùng lúc chỉ được chạy {{action}} một lần; các thread còn lại nhận 409 hoặc kết quả đã lưu. {{Stored}} là record có sẵn với {{status}} và {{body}}.`,
      starter: `record Stored(int status, String body) {}

class IdempotencyExecutor {
    private final long ttlMillis;
    private final long staleMillis;

    IdempotencyExecutor(long ttlMillis, long staleMillis) {
        this.ttlMillis = ttlMillis;
        this.staleMillis = staleMillis;
    }

    Stored execute(String key, String body, long nowMillis, Supplier<Stored> action) {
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
    static void expectThrows(Class<? extends Throwable> type, Runnable r) {
        try { r.run(); }
        catch (Throwable t) {
            if (type.isInstance(t)) return;
            throw new AssertionError("wrong exception: " + t);
        }
        throw new AssertionError("expected " + type.getSimpleName());
    }
    static IdempotencyExecutor ex() { return new IdempotencyExecutor(1000, 500); }
    public static void main(String[] args) {
        check("first call runs the action and caches it", () -> {
            IdempotencyExecutor s = ex();
            AtomicInteger runs = new AtomicInteger();
            Stored r = s.execute("k1", "a=1", 0, () -> {
                runs.incrementAndGet();
                return new Stored(201, "created");
            });
            eq(201, r.status());
            eq("created", r.body());
            eq(1, runs.get());
        });
        check("replay same key and body returns the cached result", () -> {
            IdempotencyExecutor s = ex();
            AtomicInteger runs = new AtomicInteger();
            Stored first = s.execute("k1", "a=1", 0, () -> {
                runs.incrementAndGet();
                return new Stored(201, "first");
            });
            Stored second = s.execute("k1", "a=1", 10, () -> {
                runs.incrementAndGet();
                return new Stored(500, "must not run");
            });
            eq("first", first.body());
            eq(201, second.status());
            eq("first", second.body());
            eq(1, runs.get());
        });
        check("same key with a different body is rejected with 422", () -> {
            IdempotencyExecutor s = ex();
            AtomicInteger runs = new AtomicInteger();
            s.execute("k1", "a=1", 0, () -> new Stored(201, "first"));
            Stored conflict = s.execute("k1", "a=2", 10, () -> {
                runs.incrementAndGet();
                return new Stored(201, "wrong");
            });
            eq(422, conflict.status());
            eq(0, runs.get());
            eq("first", s.execute("k1", "a=1", 20, () -> new Stored(500, "must not run")).body());
        });
        check("blank or null key is rejected, invalid ttl is rejected", () -> {
            IdempotencyExecutor s = ex();
            expectThrows(IllegalArgumentException.class,
                () -> s.execute("  ", "a=1", 0, () -> new Stored(201, "x")));
            expectThrows(IllegalArgumentException.class,
                () -> s.execute(null, "a=1", 0, () -> new Stored(201, "x")));
            expectThrows(IllegalArgumentException.class, () -> new IdempotencyExecutor(0, 500));
        });
        check("a DONE entry expires after ttl", () -> {
            IdempotencyExecutor s = ex();
            AtomicInteger runs = new AtomicInteger();
            eq("v1", s.execute("k1", "a=1", 0, () -> {
                runs.incrementAndGet();
                return new Stored(201, "v1");
            }).body());
            eq("v1", s.execute("k1", "a=1", 999, () -> {
                runs.incrementAndGet();
                return new Stored(201, "v2");
            }).body());
            eq(1, runs.get());
            eq("v3", s.execute("k1", "a=1", 1000, () -> {
                runs.incrementAndGet();
                return new Stored(201, "v3");
            }).body());
            eq(2, runs.get());
        });
        check("in-progress duplicate gets 409 and runs nothing", () -> {
            IdempotencyExecutor s = new IdempotencyExecutor(10_000, 5_000);
            CountDownLatch started = new CountDownLatch(1);
            CountDownLatch release = new CountDownLatch(1);
            AtomicInteger runs = new AtomicInteger();
            ExecutorService pool = Executors.newSingleThreadExecutor();
            try {
                Future<Stored> f = pool.submit(() -> s.execute("k1", "a=1", 0, () -> {
                    runs.incrementAndGet();
                    started.countDown();
                    try { release.await(5, TimeUnit.SECONDS); }
                    catch (InterruptedException e) { Thread.currentThread().interrupt(); }
                    return new Stored(201, "charged");
                }));
                if (!started.await(5, TimeUnit.SECONDS)) throw new AssertionError("action never started");
                Stored dup = s.execute("k1", "a=1", 100, () -> {
                    runs.incrementAndGet();
                    return new Stored(201, "must not run");
                });
                eq(409, dup.status());
                eq("REQUEST_IN_PROGRESS", dup.body());
                eq(1, runs.get());
                release.countDown();
                eq("charged", f.get(5, TimeUnit.SECONDS).body());
                eq("charged", s.execute("k1", "a=1", 200, () -> new Stored(500, "must not run")).body());
                eq(1, runs.get());
            } catch (Exception e) {
                throw new AssertionError(e);
            } finally {
                release.countDown();
                pool.shutdownNow();
            }
        });
        check("a stale in-progress entry can be taken over", () -> {
            IdempotencyExecutor s = new IdempotencyExecutor(10_000, 1_000);
            CountDownLatch started = new CountDownLatch(1);
            CountDownLatch release = new CountDownLatch(1);
            AtomicInteger first = new AtomicInteger();
            ExecutorService pool = Executors.newSingleThreadExecutor();
            try {
                Future<Stored> f = pool.submit(() -> s.execute("k1", "a=1", 0, () -> {
                    first.incrementAndGet();
                    started.countDown();
                    try { release.await(5, TimeUnit.SECONDS); }
                    catch (InterruptedException e) { Thread.currentThread().interrupt(); }
                    return new Stored(201, "slow");
                }));
                if (!started.await(5, TimeUnit.SECONDS)) throw new AssertionError("action never started");
                eq(409, s.execute("k1", "a=1", 900, () -> new Stored(500, "must not run")).status());
                AtomicInteger second = new AtomicInteger();
                Stored takeover = s.execute("k1", "a=1", 1_000, () -> {
                    second.incrementAndGet();
                    return new Stored(202, "recovered");
                });
                eq(202, takeover.status());
                eq("recovered", takeover.body());
                eq(1, second.get());
                eq(1, first.get());
                release.countDown();
                eq("slow", f.get(5, TimeUnit.SECONDS).body());
                eq("recovered", s.execute("k1", "a=1", 2_000, () -> new Stored(500, "must not run")).body());
                eq(1, second.get());
            } catch (Exception e) {
                throw new AssertionError(e);
            } finally {
                release.countDown();
                pool.shutdownNow();
            }
        });
        check("a failed action is not cached", () -> {
            IdempotencyExecutor s = ex();
            AtomicInteger runs = new AtomicInteger();
            expectThrows(IllegalStateException.class, () -> s.execute("k1", "a=1", 0, () -> {
                runs.incrementAndGet();
                throw new IllegalStateException("gateway down");
            }));
            eq("ok", s.execute("k1", "a=1", 10, () -> {
                runs.incrementAndGet();
                return new Stored(201, "ok");
            }).body());
            eq(2, runs.get());
        });
        check("concurrent same key: one execution, the others get 409", () -> {
            IdempotencyExecutor s = new IdempotencyExecutor(10_000, 5_000);
            int n = 8;
            ExecutorService pool = Executors.newFixedThreadPool(n);
            CountDownLatch start = new CountDownLatch(1);
            CountDownLatch losers = new CountDownLatch(n - 1);
            CountDownLatch release = new CountDownLatch(1);
            AtomicInteger runs = new AtomicInteger();
            List<Future<Stored>> futures = new ArrayList<>();
            try {
                for (int i = 0; i < n; i++) {
                    futures.add(pool.submit(() -> {
                        start.await();
                        Stored r = s.execute("pay-1", "amount=100", 0, () -> {
                            runs.incrementAndGet();
                            try { release.await(5, TimeUnit.SECONDS); }
                            catch (InterruptedException e) { Thread.currentThread().interrupt(); }
                            return new Stored(201, "charged");
                        });
                        if (r.status() == 409) losers.countDown();
                        return r;
                    }));
                }
                start.countDown();
                if (!losers.await(5, TimeUnit.SECONDS)) {
                    throw new AssertionError("expected 7 duplicates with 409, runs=" + runs.get());
                }
                release.countDown();
                int okCount = 0, dupCount = 0;
                for (Future<Stored> f : futures) {
                    Stored r = f.get(5, TimeUnit.SECONDS);
                    if (r.status() == 201) {
                        eq("charged", r.body());
                        okCount++;
                    } else {
                        eq(409, r.status());
                        dupCount++;
                    }
                }
                eq(1, okCount);
                eq(n - 1, dupCount);
                eq(1, runs.get());
                eq("charged", s.execute("pay-1", "amount=100", 100, () -> new Stored(500, "must not run")).body());
                eq(1, runs.get());
            } catch (Exception e) {
                throw new AssertionError(e);
            } finally {
                release.countDown();
                pool.shutdownNow();
            }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `record Stored(int status, String body) {}

class IdempotencyExecutor {
    private static final int IN_PROGRESS = 0;
    private static final int DONE = 1;

    private static final class Entry {
        final String fingerprint;
        final long startedAtMillis;
        final long expiresAtMillis;
        volatile int state = IN_PROGRESS;
        volatile Stored result;

        Entry(String fingerprint, long nowMillis, long ttlMillis) {
            this.fingerprint = fingerprint;
            this.startedAtMillis = nowMillis;
            this.expiresAtMillis = nowMillis + ttlMillis;
        }

        boolean done() { return state == DONE; }
    }

    private final ConcurrentHashMap<String, Entry> entries = new ConcurrentHashMap<>();
    private final long ttlMillis;
    private final long staleMillis;

    IdempotencyExecutor(long ttlMillis, long staleMillis) {
        if (ttlMillis <= 0) throw new IllegalArgumentException("ttlMillis must be > 0");
        if (staleMillis <= 0) throw new IllegalArgumentException("staleMillis must be > 0");
        this.ttlMillis = ttlMillis;
        this.staleMillis = staleMillis;
    }

    Stored execute(String key, String body, long nowMillis, Supplier<Stored> action) {
        if (key == null || key.isBlank()) throw new IllegalArgumentException("idempotency key is required");
        String fingerprint = body == null ? "" : body;
        while (true) {
            Entry entry = entries.get(key);
            if (entry != null && entry.done() && nowMillis >= entry.expiresAtMillis) {
                entries.remove(key, entry);   // CAS: chỉ xoá nếu chưa bị thay
                continue;
            }
            if (entry == null) {
                Entry fresh = new Entry(fingerprint, nowMillis, ttlMillis);
                if (entries.putIfAbsent(key, fresh) == null) {
                    return runAndCache(key, fresh, action);
                }
                continue;
            }
            if (!entry.fingerprint.equals(fingerprint)) {
                return new Stored(422, "IDEMPOTENCY_KEY_REUSED");
            }
            if (entry.done()) return entry.result;
            if (nowMillis >= entry.startedAtMillis + staleMillis) {
                // request trước bị coi là treo: giành lại bằng CAS, không ghi đè entry mới
                Entry fresh = new Entry(fingerprint, nowMillis, ttlMillis);
                if (entries.replace(key, entry, fresh)) {
                    return runAndCache(key, fresh, action);
                }
                continue;
            }
            return new Stored(409, "REQUEST_IN_PROGRESS");
        }
    }

    private Stored runAndCache(String key, Entry entry, Supplier<Stored> action) {
        Stored result;
        try {
            result = action.get();
        } catch (RuntimeException ex) {
            entries.remove(key, entry);   // không cache thất bại: retry được phép chạy lại
            throw ex;
        }
        entry.result = result;
        entry.state = DONE;
        return result;
    }
}`,
      hints: [
        'Dùng {{putIfAbsent(key, new Entry(...))}}: trả về null nghĩa là bạn giành được quyền; khác null nghĩa là đã có người khác giữ entry đó.',
        'Entry chỉ cần {{state}} (IN_PROGRESS hay DONE) và {{result}}. Ghi {{result}} trước rồi mới đặt {{state = DONE}}; cả hai nên là volatile để thread khác đọc thấy giá trị mới.',
        'Khi action ném lỗi, gọi {{entries.remove(key, entry)}} (bản hai tham số chỉ xoá nếu entry chưa bị thay) để retry sau chạy lại. Khi giành lại entry treo, dùng {{entries.replace(key, old, fresh)}}.',
      ],
      explain: `### Vì sao không dùng "kiểm tra rồi ghi"
~~~java
if (!map.containsKey(key)) { map.put(key, run(action)); }
~~~
Hai thread cùng key đều thấy {{containsKey}} là false, cả hai cùng chạy {{action}}: trừ tiền hai lần. {{putIfAbsent}} gộp "kiểm tra" và "ghi" thành một thao tác nguyên tử, nên chỉ một thread thắng.

### Vì sao không chạy action trong computeIfAbsent
{{computeIfAbsent}} giữ lock của bin trong lúc chạy hàm. Một lệnh gọi cổng thanh toán mất 2 giây sẽ chặn mọi key khác cùng bin. Cách đúng là đặt entry {{IN_PROGRESS}} vào map trước, chạy action **ngoài** lock, rồi cập nhật {{DONE}}. Request trùng trong lúc đó nhận 409 thay vì chờ.

### Vì sao có stale timeout
Nếu instance chết khi đang {{IN_PROGRESS}}, entry sẽ nằm đó mãi và mọi retry sau nhận 409 vô hạn. Stale timeout cho phép request sau giành lại bằng {{replace}} (CAS). Nếu entry đã đổi, {{replace}} trả về false và vòng lặp thử lại — không ghi đè kết quả của người khác.

### Vì sao không cache thất bại
Nếu lưu exception, retry sẽ nhận lại đúng lỗi cũ và không bao giờ chạy được. Xoá entry khi action ném lỗi giúp lần retry sau thử lại (và nếu lỗi là vĩnh viễn, client vẫn nhận lỗi qua response của lần gọi đó).

### Bản mô phỏng đơn giản hoá
Bài này chỉ có một JVM, đồng hồ truyền vào để test xác định, và không có job đối soát. Production cần: key có phạm vi tenant cộng endpoint, fingerprint raw body hoặc JSON đã canonicalize, TTL 24 giờ, lưu ở DB unique index (tiền) hoặc Redis SET NX (throughput), và một job rà các entry {{IN_PROGRESS}} quá hạn.`,
    },
  ],
  check: [
    {
      q: 'Client timeout sau POST /payments, retry cùng key và cùng body. Server đã xử lý xong trước đó. Kết quả đúng là gì? (Chọn 1)',
      options: [
        'Trả lại status và body đã lưu, không chạy lại',
        'Chạy lại nghiệp vụ để chắc chắn',
        'Trả 500 vì request bị trùng',
        'Tạo giao dịch mới với ID mới',
      ],
      answer: 0,
      explain: 'Idempotency key đại diện cho một thao tác logic, nên retry phải nhận lại đúng kết quả cũ và không chạy lại nghiệp vụ. Chạy lại là trừ tiền hai lần; 500 khiến client retry tiếp và làm nhiễu alert; tạo ID mới phá vỡ hợp đồng idempotent của key.',
    },
    {
      q: 'Vì sao đoạn {{if (!map.containsKey(k)) map.put(k, charge())}} sai khi hai request cùng key đến cùng lúc? (Chọn 1)',
      options: [
        'Vì HashMap không có containsKey',
        'Vì hai thread có thể cùng thấy key chưa tồn tại rồi cùng chạy charge()',
        'Vì containsKey luôn trả về true',
        'Vì map không dùng được với key là String',
      ],
      answer: 1,
      explain: 'Đó là race condition kiểu check-then-act: đọc và ghi là hai bước rời nhau, hai thread có thể xen kẽ ở giữa. putIfAbsent hoặc computeIfAbsent gộp kiểm tra và ghi thành một thao tác nguyên tử.',
    },
    {
      q: 'Entry đang IN_PROGRESS, bắt đầu 5 giây trước, staleMillis là 30 giây. Request trùng cùng body đến. Server trả gì? (Chọn 1)',
      options: [
        '200 với body rỗng',
        'Chạy lại action',
        '409 REQUEST_IN_PROGRESS',
        '422 IDEMPOTENCY_KEY_REUSED',
      ],
      answer: 2,
      explain: 'Request trùng đến khi request đầu còn đang chạy thì trả 409 để client chờ theo Retry-After. Chạy lại sẽ phá idempotent; 200 rỗng khiến client tưởng giao dịch mới; 422 dành cho trường hợp cùng key nhưng khác body.',
    },
    {
      q: 'Vì sao TTL của entry phải dài hơn cửa sổ retry của client? (Chọn 1)',
      options: [
        'Để tiết kiệm bộ nhớ',
        'Vì ConcurrentHashMap yêu cầu TTL',
        'Vì HTTP bắt buộc key sống 24 giờ',
        'Vì nếu ngắn hơn, retry sau khi hết TTL bị coi là giao dịch mới và có thể trừ tiền lần hai',
      ],
      answer: 3,
      explain: 'Key hết TTL thì server không còn cách nào nhận ra request trùng, nên retry sẽ chạy lại nghiệp vụ. TTL phải dài hơn thời gian client còn có thể retry (ví dụ 24 giờ), và cũng dài hơn thời gian xử lý tối đa của request.',
    },
  ],
  related: ['api-015', 'api-033', 'api-022'],
  tags: ['idempotency', 'retry', 'ConcurrentHashMap', 'race condition', 'state machine', 'TTL'],
},
{
  id: 'lesson-api-011',
  track: 'api',
  order: 11,
  title: 'Token bucket từ gốc: công thức nạp token, chi phí mỗi request và cài đặt thread-safe',
  level: 'senior',
  minutes: 40,
  goals: [
    'Giải thích token bucket hoạt động thế nào: capacity, tốc độ nạp, burst và vì sao phải giới hạn trần',
    'Dẫn ra công thức số token tại một thời điểm và công thức Retry-After, rồi cài bằng đồng hồ giả',
    'Cài token bucket thread-safe khi nhiều thread gọi cùng lúc và hiểu vì sao "đọc rồi ghi" hai biến là race',
    'Biết cách tính giá của request (cost) và các lỗi vận hành hay gặp: block thread, bộ đếm theo instance, retry storm',
  ],
  body: `### Tóm tắt
**Token bucket (lọ token)** là thuật toán rate limit phổ biến nhất: một lọ chứa tối đa {{capacity}} token, được nạp đều {{refillPerSecond}} token mỗi giây; mỗi request phải lấy {{cost}} token (mặc định 1) thì mới được đi tiếp. Đủ token thì trừ và cho qua; không đủ thì trả {{429 Too Many Requests}} kèm {{Retry-After}} bằng số mili-giây còn thiếu. Chỉ cần hai biến trạng thái, nhưng vì "đọc rồi sửa rồi ghi" hai biến không nguyên tử, phần khó khi cài là **đồng bộ hoá** và **đồng hồ**.

### 1. Rate limit để làm gì
**Rate limit (giới hạn tốc độ)** là chốt kiểm soát số request mà một client được phép gửi trong một khoảng thời gian. **Quota (hạn mức)** là con số cụ thể, ví dụ 100 request/phút cho mỗi API key. Bốn lý do:

- **Bảo vệ backend**: HikariCP mặc định chỉ có 10 connection; Tomcat nhận tối đa 200 thread. Nếu 200 request cùng mở transaction, pool cạn, các request khác phải chờ, p99 tăng vọt.
- **Kiểm soát chi phí**: một số API (LLM, tìm kiếm, cổng thanh toán) tính tiền theo lượng dùng; một khách lạm dụng có thể đội bill.
- **Công bằng**: tránh "hàng xóm ồn ào" (noisy neighbour) chiếm hết tài nguyên của người khác.
- **Chống lạm dụng**: brute force mật khẩu, credential stuffing, scraping dữ liệu.

Hai thuật ngữ hay gặp: **RPS** là số request mỗi giây; **p99** là ngưỡng 99 phần trăm (nếu p99 = 800ms thì 99% request nhanh hơn 800ms).

### 2. Hình dung token bucket bằng ví dụ đời thường
Hãy tưởng tượng một cái lọ thuỷ tinh. Mỗi giây có một cái máy nhỏ thả thêm 2 viên bi vào lọ, nhưng lọ chỉ chứa được tối đa 10 viên. Mỗi request phải lấy 1 viên bi mới được đi qua; không còn bi thì phải chờ.

- {{capacity}} là sức chứa của lọ (10 viên).
- {{refillPerSecond}} là số viên máy thả mỗi giây (2 viên).
- {{tokens}} là số viên đang có trong lọ (số thực, vì có thể đang "nửa viên" khi thời gian trôi chưa tròn giây).

Vì sao cho phép **burst** (bùng nổ ngắn)? Nếu hệ thống im lặng 30 giây, lọ đầy 10 viên. Khi 10 request ập tới cùng lúc, cả 10 đều được đi ngay — đó là "quota để dành" hợp lệ. Nếu bắt mọi request cách đều nhau, người dùng sẽ bị phạt vì đã dùng ít trước đó. Điểm khác với **leaky bucket** (lọ rò) là: leaky bucket là một hàng đợi giữ nhịp đều, còn token bucket cho phép burst tới {{capacity}}.

### 3. Trạng thái và công thức
Trạng thái tối thiểu chỉ gồm hai biến:

- {{tokens}}: số token hiện có.
- {{lastMillis}}: mốc thời gian lần cập nhật gần nhất.

Tại thời điểm {{t}}, số token là:

{{tokens(t) = min(capacity, tokens(t0) + (t - t0) / 1000.0 × refillPerSecond)}}

Trong đó {{t0}} là mốc lần trước, {{t - t0}} tính bằng mili-giây (chia 1000 để ra giây). Hai chi tiết dễ sai:

- **Phải lấy min với capacity**: nếu không, sau một giờ im lặng (3600 giây × 2 token = 7200 token) lọ sẽ "đầy" 7200 token và một burst khổng lồ lọt qua, phá đúng thứ mà rate limit phải bảo vệ.
- **Không dùng số nguyên cho token**: vì thời gian trôi không tròn giây. Nếu chỉ nạp 1 token mỗi giây, request đến sau 0.5 giây vẫn phải chờ đủ 1 giây — sai và khó chịu. Số thực cho phép "nửa token", và chỉ khi đủ {{cost}} mới cho qua.

Ví dụ số với {{capacity = 10}}, {{refillPerSecond = 2}}, lọ đầy tại {{t = 0}}:

~~~text
t=0   [oooooooooo] 10 token
      3 request -> con 7
t=1   [ooooooo...] 7 + 2 = 9 token
      1 request -> con 8
t=3   [oooooooooo] 8 + 4 = 12 -> clamp ve 10
~~~

### 4. tryAcquire và Retry-After
Thuật toán mỗi lần có request:

1. Tính số token khả dụng tại {{nowMillis}} theo công thức mục 3.
2. Nếu {{available >= cost}}: trừ {{cost}}, cập nhật {{lastMillis = nowMillis}}, trả về true.
3. Nếu không đủ: **không** trừ, nhưng vẫn lưu {{tokens = available}} và cập nhật mốc (để giữ phần token lẻ), trả về false.

~~~flow
title: tryAcquire, đủ thì trừ, thiếu thì giữ token lẻ
dir: TB
req((Request đến)) -> ref[Nạp token tới now, trần là capacity]
ref -> dec{available đủ cho cost?}
dec -> ok[Trừ cost, cho qua (200)]: có
dec -> keep[Lưu token lẻ, không trừ]: không
keep -> deny[429 và Retry-After tính từ phần thiếu]: tính chờ
~~~
Ý chính: từ chối không làm mất token lẻ; Retry-After là thời gian chờ đến khi nạp đủ phần còn thiếu.

Nếu bị từ chối, client cần biết chờ bao lâu. Số token còn thiếu là {{missing = cost - available}}; thời gian chờ là:

{{retryAfterMillis = ceil(missing / refillPerSecond × 1000)}}

Ví dụ: {{capacity = 5}}, {{refillPerSecond = 1}}, đã dùng hết 5 token tại {{t = 0}}. Tại {{t = 0}}, thiếu 1 token nên {{Retry-After}} là 1000ms. Tại {{t = 200}}, đã có 0.2 token, thiếu 0.8 token, thời gian chờ còn 800ms.

Vì sao **làm tròn lên** ({{ceil}})? Nếu cần 500.0001ms mà trả về 500ms, client sẽ thử lại quá sớm và nhận 429 lần nữa. Thà chờ dư một chút còn hơn tạo retry vô ích.

Vì sao {{retryAfterMillis}} **không được thay đổi trạng thái**? Nếu hàm "xem trước" cập nhật {{lastMillis}} mà không cập nhật {{tokens}} đúng, một lần gọi để tính header sẽ làm mất phần token lẻ và các lần sau tính sai. Nó phải là hàm thuần: cùng đầu vào thì cùng kết quả, gọi bao nhiêu lần cũng vậy.

### 5. Thread safety: hai biến, một hành động
Cập nhật token bucket là "đọc {{tokens}} và {{lastMillis}}, tính, rồi ghi lại". Nếu hai thread cùng làm việc đó mà không đồng bộ hoá:

| Thời điểm | Thread A | Thread B | tokens |
|---|---|---|---|
| t1 | đọc tokens = 1.9 | | 1.9 |
| t2 | | đọc tokens = 1.9 | 1.9 |
| t3 | tính 1.9 - 1 = 0.9 | | 1.9 |
| t4 | ghi tokens = 0.9 | tính 1.9 - 1 = 0.9 | 0.9 |
| t5 | | ghi tokens = 0.9 | 0.9 |

Cả hai request đều được cho qua trong khi thực tế chỉ còn 0.9 token: vượt hạn mức. Đây là **race condition** (đua dữ liệu): kết quả phụ thuộc thứ tự xen kẽ của các thread.

Cách sửa:

- {{synchronized}} trên method: đơn giản, đủ nhanh vì vùng tới hạn chỉ có vài phép số học, không có I/O. Nhược điểm: nếu một thread giữ lock lâu (ví dụ gọi mạng trong lúc giữ lock), các thread khác chờ.
- Vòng lặp CAS với {{AtomicLong}}: không dùng lock, nhưng phải đóng gói hai giá trị (tokens và lastMillis) vào một số nguyên hoặc dùng hai biến với quy tắc cập nhật cẩn thận; dễ sai hơn.
- Một thread duy nhất sở hữu bucket (actor model): không cần lock, nhưng phải chấp nhận hàng đợi.
- Redis Lua script khi hệ thống phân tán: "đọc - tính - ghi" chạy nguyên tử trong Redis. Bài 008 của track này nói kỹ phần phân tán; bài này tập trung vào bản cục bộ.

Với một bucket trong một JVM, {{synchronized}} là lựa chọn hợp lý: vùng tới hạn ngắn, không gọi I/O, và số thread tranh chấp trên cùng một key thường nhỏ.

### 6. Cost: không phải request nào cũng bằng nhau
Một {{GET /health}} chỉ đọc 1 dòng, nhưng một {{POST /reports}} có thể chạy 3 giây và đọc 50 MB. Nếu mọi request đều tốn 1 token, một client gửi toàn request nặng sẽ làm backend quá tải trong khi vẫn "đúng hạn mức".

Vì vậy token bucket nên nhận {{cost}}:

- {{tryAcquire(now, 1)}} cho request nhẹ.
- {{tryAcquire(now, 10)}} cho request nặng (ví dụ xuất báo cáo).

Hai quy tắc:

- {{cost > capacity}} thì **không bao giờ** đủ token, vì lọ không thể chứa nhiều hơn {{capacity}}. Trả về false ngay và {{Retry-After}} là {{Long.MAX_VALUE}} (hoặc một thông điệp "request quá lớn").
- Có hệ thống cho phép token **âm** (mượn trước, trả sau) để request nặng vẫn chạy nhưng các request sau phải chờ. Cách này công bằng hơn về mặt "không từ chối", nhưng dễ làm client nhẹ bị chặn lâu; chỉ dùng khi bạn thực sự muốn đo và giới hạn tổng tải.

### 7. Đồng hồ: đừng dùng currentTimeMillis
Hai hàm lấy giờ trong Java:

- {{System.currentTimeMillis()}}: giờ tường, có thể bị **nhảy** khi NTP đồng bộ hoặc khi người dùng đổi giờ. Nếu giờ nhảy lùi 1 giờ, token bucket sẽ thấy {{t - t0}} âm và có thể nạp sai; nếu nhảy tới 1 giờ, bucket được nạp một lượng lớn token và burst lọt qua.
- {{System.nanoTime()}}: đơn điệu (monotonic), chỉ dùng để đo khoảng thời gian. Đây là lựa chọn đúng cho token bucket cục bộ.

Trong test, ta truyền {{nowMillis}} vào để kết quả **xác định** (deterministic): cùng đầu vào thì cùng kết quả, không phụ thuộc tốc độ máy. Khi hệ thống chạy nhiều instance, mỗi instance có đồng hồ riêng; lệch vài mili-giây thường chấp nhận được, nhưng nếu dùng Redis thì nên lấy thời gian từ Redis ({{TIME}}) để mọi instance tính trên cùng một mốc.

### 8. Lỗi hay gặp
- **Không clamp theo capacity**: sau thời gian im lặng, token tăng vô hạn và burst khổng lồ lọt qua.
- **Dùng int cho token**: dễ tràn, và mất phần lẻ; dùng double.
- **Gọi {{Thread.sleep}} trong request thread**: Tomcat chỉ có 200 thread; nếu mỗi request bị chặn 1 giây để chờ token, 200 request là nghẽn toàn bộ. Rate limit đúng là **từ chối ngay** kèm {{Retry-After}}, không phải bắt client chờ trong request.
- **Bộ đếm trong bộ nhớ từng instance**: 6 instance thì hạn mức thực tế gấp 6 lần. Phải dùng Redis/gateway hoặc chia hạn mức cho từng instance (đơn giản nhưng kém chính xác).
- **Không trả {{Retry-After}}**: client đoán bừa và retry ngay, tạo **retry storm** (bão retry): hàng nghìn client cùng gửi lại một lúc, làm backend quá tải nặng hơn.
- **Không có TTL cho key**: map theo key phình vô hạn; cần TTL hoặc job dọn.
- **Dùng rate limit thay cho xác thực/phân quyền**: rate limit chỉ giảm tần suất, không xác định danh tính; vẫn phải có auth.

> Senior tip: Khi thiết kế rate limit, hãy trả lời được bốn câu: hạn mức tính theo ai (IP, API key, tenant, user), thuật toán nào (token bucket cho burst và Retry-After chính xác; sliding window counter rẻ hơn), trạng thái đặt ở đâu (Redis Lua/gateway cho nhiều instance), và khi chạm hạn mức thì client nhận gì (429 + Retry-After + RateLimit-*). Nếu chỉ trả lời "dùng token bucket" mà không nói được bốn câu này, bạn mới dừng ở mức thuộc công thức.

### Liên hệ phỏng vấn
Bốn câu hay được hỏi và hướng trả lời:

1. **"Vì sao token bucket được ưa thích hơn fixed window?"** Fixed window đếm theo ô cố định nên 100 request cuối ô này cộng 100 request đầu ô sau tạo burst 200 request quanh ranh giới. Token bucket nạp liên tục nên không có "ranh giới", lại cho burst hợp lệ tới {{capacity}} và tính được {{Retry-After}} chính xác.
2. **"Cài token bucket thread-safe thế nào?"** {{synchronized}} trên các method cập nhật (vùng tới hạn chỉ vài phép tính), hoặc CAS với {{AtomicLong}}; không gọi I/O trong vùng tới hạn. Nhiều instance thì dùng Redis Lua script để "đọc - tính - ghi" nguyên tử.
3. **"Request nặng thì tính token ra sao?"** Truyền {{cost}} theo loại request (ví dụ 10 cho export báo cáo); {{cost > capacity}} thì từ chối ngay. Có thể cho token âm nếu muốn request nặng luôn chạy, nhưng phải theo dõi để không chặn request nhẹ.
4. **"Vì sao không dùng {{System.currentTimeMillis}}?"** Vì giờ tường có thể nhảy khi NTP hoặc chỉnh giờ; dùng {{System.nanoTime}} cho bucket cục bộ, hoặc thời gian của Redis khi phân tán.`,
  exercises: [
    {
      title: 'TokenBucket thread-safe với cost, đồng hồ giả và KeyedRateLimiter',
      prompt: `Viết hai class dùng **đồng hồ truyền vào** ({{nowMillis}}, mili-giây), không dùng {{System.nanoTime}}/{{System.currentTimeMillis}}, không {{Thread.sleep}}, không I/O. Mọi method public phải an toàn khi nhiều thread gọi cùng lúc.

1) {{class TokenBucket}}

- Constructor {{TokenBucket(double capacity, double refillPerSecond)}}: capacity > 0, refillPerSecond > 0, lọ bắt đầu **đầy**. Lần gọi đầu tiên với {{nowMillis = T0}} lấy mốc T0.
- {{synchronized boolean tryAcquire(long nowMillis)}}: lấy 1 token.
- {{synchronized boolean tryAcquire(long nowMillis, double cost)}}: {{cost > 0}} (sai thì ném {{IllegalArgumentException}}); nếu số token khả dụng (nạp bù tới nowMillis, tối đa capacity) >= cost thì trừ cost, cập nhật mốc, trả true; ngược lại không trừ, lưu phần token khả dụng (giữ phần lẻ), trả false.
- {{synchronized long retryAfterMillis(long nowMillis, double cost)}}: {{cost > 0}} (sai thì ném {{IllegalArgumentException}}); trả 0 nếu đủ token; nếu {{cost > capacity}} trả {{Long.MAX_VALUE}}; ngược lại trả số mili-giây chờ tối thiểu, làm tròn **lên** (ceil). Không được thay đổi trạng thái.
- {{synchronized double availableTokens(long nowMillis)}}: số token khả dụng tại nowMillis, không thay đổi trạng thái.

2) {{class KeyedRateLimiter}}

- Constructor {{KeyedRateLimiter(double capacity, double refillPerSecond)}}.
- {{boolean tryAcquire(String key, long nowMillis)}}: key null hoặc rỗng/toàn khoảng trắng thì ném {{IllegalArgumentException}}; mỗi key có một {{TokenBucket}} riêng.
- {{int size()}}: số key đang được theo dõi.`,
      starter: `class TokenBucket {
    private final double capacity;
    private final double refillPerSecond;

    TokenBucket(double capacity, double refillPerSecond) {
        this.capacity = capacity;
        this.refillPerSecond = refillPerSecond;
    }

    boolean tryAcquire(long nowMillis) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean tryAcquire(long nowMillis, double cost) {
        throw new UnsupportedOperationException("TODO");
    }

    long retryAfterMillis(long nowMillis, double cost) {
        throw new UnsupportedOperationException("TODO");
    }

    double availableTokens(long nowMillis) {
        throw new UnsupportedOperationException("TODO");
    }
}

class KeyedRateLimiter {
    private final double capacity;
    private final double refillPerSecond;

    KeyedRateLimiter(double capacity, double refillPerSecond) {
        this.capacity = capacity;
        this.refillPerSecond = refillPerSecond;
    }

    boolean tryAcquire(String key, long nowMillis) {
        throw new UnsupportedOperationException("TODO");
    }

    int size() {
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
    static void expectThrows(Class<? extends Throwable> type, Runnable r) {
        try { r.run(); }
        catch (Throwable t) {
            if (type.isInstance(t)) return;
            throw new AssertionError("wrong exception: " + t);
        }
        throw new AssertionError("expected " + type.getSimpleName());
    }
    public static void main(String[] args) {
        check("starts full: burst up to capacity then rejects", () -> {
            TokenBucket b = new TokenBucket(5, 1.0);
            eq(true, b.tryAcquire(0));
            eq(true, b.tryAcquire(0));
            eq(true, b.tryAcquire(0));
            eq(true, b.tryAcquire(0));
            eq(true, b.tryAcquire(0));
            eq(false, b.tryAcquire(0));
            eq(1000L, b.retryAfterMillis(0, 1));
            eq(true, b.tryAcquire(1000));
        });
        check("refill is proportional and clamped to capacity", () -> {
            TokenBucket b = new TokenBucket(3, 2.0);
            eq(true, b.tryAcquire(0));
            eq(true, b.tryAcquire(0));
            eq(true, b.tryAcquire(0));
            eq(false, b.tryAcquire(0));
            eq(500L, b.retryAfterMillis(0, 1));
            eq(true, b.tryAcquire(500));
            eq(3.0, b.availableTokens(60_000));
            eq(true, b.tryAcquire(60_000));
            eq(true, b.tryAcquire(60_000));
            eq(true, b.tryAcquire(60_000));
            eq(false, b.tryAcquire(60_000));
        });
        check("fractional tokens are kept across calls", () -> {
            TokenBucket b = new TokenBucket(2, 1.0);
            eq(true, b.tryAcquire(0));
            eq(true, b.tryAcquire(0));
            eq(false, b.tryAcquire(0));
            eq(0.5, b.availableTokens(500));
            eq(500L, b.retryAfterMillis(500, 1));
            eq(false, b.tryAcquire(500));
            eq(true, b.tryAcquire(1000));
        });
        check("cost larger than one token", () -> {
            TokenBucket b = new TokenBucket(5, 1.0);
            eq(true, b.tryAcquire(0, 4));
            eq(false, b.tryAcquire(0, 2));
            eq(1000L, b.retryAfterMillis(0, 2));
            eq(true, b.tryAcquire(1000, 2));
            eq(false, b.tryAcquire(1000, 1));
        });
        check("cost greater than capacity never succeeds", () -> {
            TokenBucket b = new TokenBucket(3, 1.0);
            eq(false, b.tryAcquire(0, 4));
            eq(Long.MAX_VALUE, b.retryAfterMillis(0, 4));
            eq(true, b.tryAcquire(0, 3));
        });
        check("retryAfterMillis does not change state", () -> {
            TokenBucket b = new TokenBucket(2, 1.0);
            eq(true, b.tryAcquire(0));
            eq(true, b.tryAcquire(0));
            eq(500L, b.retryAfterMillis(500, 1));
            eq(500L, b.retryAfterMillis(500, 1));
            eq(false, b.tryAcquire(500));
            eq(true, b.tryAcquire(1000));
        });
        check("concurrent calls at the same instant allow exactly capacity", () -> {
            TokenBucket b = new TokenBucket(6, 1.0);
            int n = 20;
            ExecutorService pool = Executors.newFixedThreadPool(n);
            CountDownLatch start = new CountDownLatch(1);
            List<Future<Boolean>> futures = new ArrayList<>();
            try {
                for (int i = 0; i < n; i++) {
                    futures.add(pool.submit(() -> {
                        start.await();
                        return b.tryAcquire(0);
                    }));
                }
                start.countDown();
                int allowed = 0;
                for (Future<Boolean> f : futures) if (f.get(5, TimeUnit.SECONDS)) allowed++;
                eq(6, allowed);
                eq(false, b.tryAcquire(0));
            } catch (Exception e) {
                throw new AssertionError(e);
            } finally {
                pool.shutdownNow();
            }
        });
        check("keys are independent and blank keys are rejected", () -> {
            KeyedRateLimiter rl = new KeyedRateLimiter(2, 1.0);
            eq(true, rl.tryAcquire("a", 0));
            eq(true, rl.tryAcquire("a", 0));
            eq(false, rl.tryAcquire("a", 0));
            eq(true, rl.tryAcquire("b", 0));
            eq(true, rl.tryAcquire("b", 0));
            eq(false, rl.tryAcquire("b", 0));
            eq(2, rl.size());
            eq(true, rl.tryAcquire("a", 1000));
            expectThrows(IllegalArgumentException.class, () -> rl.tryAcquire("  ", 0));
            expectThrows(IllegalArgumentException.class, () -> rl.tryAcquire(null, 0));
        });
        check("invalid arguments are rejected", () -> {
            expectThrows(IllegalArgumentException.class, () -> new TokenBucket(0, 1.0));
            expectThrows(IllegalArgumentException.class, () -> new TokenBucket(1, 0));
            TokenBucket b = new TokenBucket(2, 1.0);
            expectThrows(IllegalArgumentException.class, () -> b.tryAcquire(0, 0));
            expectThrows(IllegalArgumentException.class, () -> b.retryAfterMillis(0, -1));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class TokenBucket {
    private final double capacity;
    private final double refillPerSecond;
    private double tokens;
    private long lastMillis;
    private boolean anchored;

    TokenBucket(double capacity, double refillPerSecond) {
        if (capacity <= 0) throw new IllegalArgumentException("capacity must be > 0");
        if (refillPerSecond <= 0) throw new IllegalArgumentException("refillPerSecond must be > 0");
        this.capacity = capacity;
        this.refillPerSecond = refillPerSecond;
        this.tokens = capacity;
    }

    private double tokensAt(long nowMillis) {
        if (!anchored) return tokens;   // chưa có mốc: lọ đang đầy
        if (nowMillis <= lastMillis) return tokens;
        double refilled = tokens + (nowMillis - lastMillis) / 1000.0 * refillPerSecond;
        return refilled > capacity ? capacity : refilled;
    }

    private void anchor(long nowMillis) {
        if (!anchored || nowMillis > lastMillis) {
            lastMillis = nowMillis;
            anchored = true;
        }
    }

    synchronized boolean tryAcquire(long nowMillis) {
        return tryAcquire(nowMillis, 1.0);
    }

    synchronized boolean tryAcquire(long nowMillis, double cost) {
        if (cost <= 0) throw new IllegalArgumentException("cost must be > 0");
        double available = tokensAt(nowMillis);
        anchor(nowMillis);
        tokens = available;
        if (available >= cost) {
            tokens = available - cost;
            return true;
        }
        return false;
    }

    synchronized long retryAfterMillis(long nowMillis, double cost) {
        if (cost <= 0) throw new IllegalArgumentException("cost must be > 0");
        double available = tokensAt(nowMillis);
        if (available >= cost) return 0;
        if (cost > capacity) return Long.MAX_VALUE;
        double missing = cost - available;
        return (long) Math.ceil(missing / refillPerSecond * 1000.0);
    }

    synchronized double availableTokens(long nowMillis) {
        return tokensAt(nowMillis);
    }
}

class KeyedRateLimiter {
    private final ConcurrentHashMap<String, TokenBucket> buckets = new ConcurrentHashMap<>();
    private final double capacity;
    private final double refillPerSecond;

    KeyedRateLimiter(double capacity, double refillPerSecond) {
        this.capacity = capacity;
        this.refillPerSecond = refillPerSecond;
    }

    boolean tryAcquire(String key, long nowMillis) {
        if (key == null || key.isBlank()) throw new IllegalArgumentException("key is required");
        TokenBucket bucket = buckets.computeIfAbsent(key, k -> new TokenBucket(capacity, refillPerSecond));
        return bucket.tryAcquire(nowMillis);
    }

    int size() {
        return buckets.size();
    }
}`,
      hints: [
        'Tách hàm {{tokensAt(nowMillis)}} (thuần, chỉ tính) khỏi phần ghi trạng thái. {{retryAfterMillis}} và {{availableTokens}} chỉ gọi {{tokensAt}}, còn {{tryAcquire}} mới cập nhật {{tokens}}/{{lastMillis}}.',
        'Neo mốc ({{anchored}}) ở lần gọi đầu tiên: nếu chưa neo thì coi lọ đầy tại thời điểm đó; sau đó chỉ cập nhật mốc khi {{nowMillis > lastMillis}} để đồng hồ lùi không nạp sai.',
        'Đặt {{synchronized}} lên các method cập nhật; với {{KeyedRateLimiter}}, dùng {{ConcurrentHashMap.computeIfAbsent}} để mỗi key có đúng một bucket.',
      ],
      explain: `### Công thức và hai cái bẫy
Số token tại một thời điểm là {{min(capacity, tokens + delta giây × rate)}}. Thiếu {{min}} thì sau thời gian im lặng token tăng vô hạn; dùng số nguyên thì mất phần lẻ và request đến giữa giây vẫn bị chờ đủ một giây.

### Vì sao retryAfterMillis phải thuần
Nếu hàm "xem trước" cập nhật {{lastMillis}} mà không cập nhật đúng {{tokens}}, một lần gọi để tính header sẽ làm mất phần token lẻ; các lần sau tính sai và có thể từ chối oan. Cách đúng là chỉ {{tryAcquire}} ghi trạng thái.

### Vì sao synchronized là đủ
Vùng tới hạn chỉ có vài phép số học, không có I/O, nên giữ lock rất ngắn. Nếu bạn gọi mạng trong lúc giữ lock, mọi request cùng bucket sẽ chờ theo thời gian mạng — đó là lỗi phải tránh. Khi hệ thống nhiều instance, một bucket cục bộ không đủ: cần Redis Lua script (đọc - tính - ghi nguyên tử) hoặc gateway.

### Test xác định
Truyền {{nowMillis}} vào cho phép dựng chính xác các mốc 0, 500, 1000ms và kiểm tra phần lẻ 0.5 token. Test đồng thời dùng {{CountDownLatch}} để 20 thread cùng bắt đầu tại cùng một mốc: khi đó số request được cho qua phải đúng bằng {{capacity}}, không phụ thuộc thứ tự lập lịch.`,
    },
  ],
  check: [
    {
      q: 'capacity = 10, refill = 2 token/giây, lọ đầy tại t = 0. Có 4 request tại t = 0 và 1 request tại t = 1 giây. Request thứ 5 có được cho qua không?',
      options: [
        'Không, vì đã dùng 4 token nên bị 429',
        'Có, vì lúc đó còn 10 - 4 + 2 = 8 token',
        'Không, vì lọ chỉ nạp khi có request mới',
        'Có, nhưng bị tính 2 token',
      ],
      answer: 1,
      explain: 'Lọ bắt đầu đầy 10 token; 4 request tại t=0 để lại 6 token; sau 1 giây nạp thêm 2 token thành 8, đủ cho request thứ 5. Nạp bù được tính theo thời gian trôi, không cần request mới.',
    },
    {
      q: 'Vì sao phải giới hạn số token theo capacity?',
      options: [
        'Để lọ không chiếm quá nhiều bộ nhớ',
        'Vì token phải là số nguyên',
        'Vì nếu không, sau thời gian im lặng token tăng vô hạn và một burst khổng lồ sẽ lọt qua',
        'Vì rate limit yêu cầu token giảm dần',
      ],
      answer: 2,
      explain: 'Token bucket cho phép tích trữ quota tối đa capacity. Nếu không clamp, một giờ im lặng tạo ra hàng nghìn token và toàn bộ burst lọt qua, phá mục đích bảo vệ backend.',
    },
    {
      q: 'Vì sao {{retryAfterMillis}} không được cập nhật {{lastMillis}}?',
      options: [
        'Vì nó phải là hàm thuần: nếu cập nhật, một lần xem trước làm mất phần token lẻ và các lần gọi sau tính sai',
        'Vì lastMillis là hằng số',
        'Vì Java không cho sửa field trong method trả về long',
        'Vì nó chỉ dùng cho request GET',
      ],
      answer: 0,
      explain: 'retryAfterMillis chỉ để tính header, không được thay đổi trạng thái. Nếu nó ghi lastMillis mà không ghi đúng tokens, phần token lẻ bị mất và các lần tryAcquire sau tính sai. Chỉ tryAcquire được phép ghi.',
    },
    {
      q: 'Hai thread cùng đọc tokens = 1.9 rồi cùng ghi 0.9. Hậu quả là gì?',
      options: [
        'Không sao, vì cả hai đều trừ 1 token',
        'Chương trình ném exception',
        'Token bị âm vô hạn',
        'Hai request cùng được cho qua trong khi chỉ còn 0.9 token: vượt hạn mức',
      ],
      answer: 3,
      explain: 'Đó là race condition đọc-ghi: cả hai cùng đọc 1.9, cùng tính 0.9 và cùng ghi 0.9, nên hai request đều đi qua dù chỉ đủ một. Cần synchronized, CAS hoặc Redis Lua để cập nhật nguyên tử.',
    },
  ],
  related: ['api-019', 'api-036', 'api-057'],
  tags: ['rate limiting', 'token bucket', 'thread-safe', 'Retry-After', 'cost', 'fake clock'],
},
{
  id: 'lesson-api-012',
  track: 'api',
  order: 12,
  title: 'Idempotency-Key end-to-end',
  level: 'senior',
  minutes: 40,
  goals: ['Thiết kế Idempotency-Key', 'Lưu kết quả theo key', 'Xử lý request trùng đang chạy', 'TTL và unique constraint'],
  body: `### Vấn đề
Client timeout sau POST thanh toán không biết server đã xử lý chưa. Idempotency-Key nhận diện request trùng và cho phép replay kết quả.

### Hợp đồng
Key mới chạy nghiệp vụ và lưu status + body. Key cũ cùng body replay. Key cũ khác body trả 422. Key đang chạy trả 409. TTL thường 24h. Khác unique constraint ở chỗ lưu response để replay.

### Chi tiết cơ chế
Client sinh UUID một lần cho một thao tác logic, gửi trong header {{Idempotency-Key}}. Server lưu kết quả theo key trong phạm vi (tenant, endpoint, key). Khi request trùng đến, server không chạy lại nghiệp vụ mà trả nguyên status và body đã lưu. Nếu body khác, trả 422 IDEMPOTENCY_KEY_REUSED. Nếu request đầu chưa xong, trả 409 REQUEST_IN_PROGRESS.

~~~flow
title: Vòng đời một Idempotency-Key ở server
dir: TB
cli((Request cùng key đến)) -> chk{Key đã tồn tại?}
chk -> new[Ghi IN_PROGRESS kèm unique key]: chưa
new -> biz[Chạy nghiệp vụ, gọi gateway bên ngoài]
biz -> fin{Nghiệp vụ xong hay crash?}
fin -> done[(Lưu DONE gồm status và body)]: xong
fin -> rec[Job đối soát xử lý key treo]: crash
chk -> st{Trạng thái key hiện tại?}: đã có
st -> e409[409 REQUEST_IN_PROGRESS]: đang chạy
st -> fp{Body khớp vân tay đã lưu?}: đã xong
fp -> done: khớp, replay
fp -> e422[422 IDEMPOTENCY_KEY_REUSED]: khác
~~~
Ý chính: key mới đi IN_PROGRESS rồi DONE; trùng đang chạy trả 409, đã xong thì replay nếu body khớp, khác body trả 422.

### TTL và phạm vi
Key phải unique trong phạm vi (tenant, endpoint, key). TTL thường 24 giờ; phải dài hơn cửa sổ retry của client. Body fingerprint là hash raw body; client retry phải byte-identical.

### Lưu ở đâu
DB với unique index trên (scope, key) cho thanh toán; Redis cho throughput cao. State machine: ghi IN_PROGRESS trước, gọi gateway, rồi DONE + response. Crash giữa chừng do job đối soát xử lý.

### Khác unique constraint
Unique constraint ngăn trùng dữ liệu (ví dụ mã tài khoản), nhưng không lưu response để replay. Idempotency key lưu cả status và body, nên client nhận đúng kết quả gốc.

### Liên hệ phỏng vấn
Interviewer hỏi xử lý song song, TTL, crash. Trả lời state machine + unique constraint + đối soát.

### Ví dụ đời thực
Hệ thống thanh toán: request đầu tạo giao dịch, request trùng cùng key trả lại kết quả gốc, tránh trừ tiền hai lần.
### Thêm giải thích
Idempotency key không biến API thành exactly-once thần kỳ. Nó biến có thể trùng thành trùng được phát hiện và trả kết quả cũ, miễn là key sống đủ lâu, được lưu bền, và việc kiểm tra key nằm cùng biên transaction với nghiệp vụ. Cần lưu cả status code và body để client nhận đúng kết quả. Cần kiểm tra body fingerprint để tránh tái sử dụng key cho giao dịch khác. Cần TTL đủ dài cho cửa sổ retry. Cần xử lý request song song bằng unique constraint hoặc lock. Cần state machine và job đối soát cho crash. Đây là những điểm interviewer senior sẽ hỏi.
### Thêm giải thích 2
Trong production, idempotency key thường được lưu trong database cùng transaction với nghiệp vụ, hoặc trong Redis cho throughput cao. Khi dùng Redis, cần cấu hình persistence phù hợp. Khi crash, job đối soát xử lý các key treo. Khi gateway bên ngoài, cũng cần gửi idempotency key cho gateway để chống trừ tiền hai lần ở phía họ.

Idempotency key không biến API thành exactly-once thần kỳ. Nó biến có thể trùng thành trùng được phát hiện và trả kết quả cũ, miễn là key sống đủ lâu, được lưu bền, và việc kiểm tra key nằm cùng biên transaction với nghiệp vụ.
`,
  exercises: [
    {
      title: 'IdempotencyStore',
      prompt: `handle(key, body, action): key blank ném IllegalArgumentException. Key mới chạy action. Key cũ cùng body replay. Key cũ khác body trả Stored(422, "IDEMPOTENCY_KEY_REUSED"). Key đang chạy trả Stored(409, "REQUEST_IN_PROGRESS").`,
      starter: `record Stored(int status, String body) {}

class IdempotencyStore {
    Stored handle(String key, String body, java.util.function.Supplier<Stored> action) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name);} catch(Throwable t){ System.out.println("FAIL "+name+": "+t);} }
    static void eq(Object e, Object a){ if(!Objects.equals(e,a)) throw new AssertionError("expected "+e+" got "+a); }
    static void expectThrows(Class<? extends Throwable> t, Runnable r){ try{r.run();}catch(Throwable x){ if(t.isInstance(x)) return; throw new AssertionError("wrong: "+x);} throw new AssertionError("expected "+t.getSimpleName()); }
    public static void main(String[] args) {
        check("first runs", () -> {
            IdempotencyStore s=new IdempotencyStore();
            java.util.concurrent.atomic.AtomicInteger runs=new java.util.concurrent.atomic.AtomicInteger();
            Stored r=s.handle("k","a=1",()->{runs.incrementAndGet();return new Stored(201,"created");});
            eq(201,r.status()); eq("created",r.body()); eq(1,runs.get());
        });
        check("replay", () -> {
            IdempotencyStore s=new IdempotencyStore();
            java.util.concurrent.atomic.AtomicInteger runs=new java.util.concurrent.atomic.AtomicInteger();
            s.handle("k","a=1",()->{runs.incrementAndGet();return new Stored(201,"created");});
            Stored r=s.handle("k","a=1",()->{runs.incrementAndGet();return new Stored(201,"created");});
            eq(201,r.status()); eq("created",r.body()); eq(1,runs.get());
        });
        check("different body", () -> {
            IdempotencyStore s=new IdempotencyStore();
            s.handle("k","a=1",()->new Stored(201,"created"));
            Stored r=s.handle("k","a=2",()->new Stored(201,"created2"));
            eq(422,r.status()); eq("IDEMPOTENCY_KEY_REUSED",r.body());
        });
        check("blank key", () -> {
            IdempotencyStore s=new IdempotencyStore();
            expectThrows(IllegalArgumentException.class, ()->s.handle("   ","a=1",()->new Stored(200,"ok")));
        });
        System.out.println("RESULT "+passed+"/"+total);
    }
}`,
      reference: `record Stored(int status, String body) {}

class IdempotencyStore {
    private static final class Entry { String requestBody; volatile boolean done; Stored result; }
    private final java.util.concurrent.ConcurrentHashMap<String, Entry> map = new java.util.concurrent.ConcurrentHashMap<>();
    Stored handle(String key, String body, java.util.function.Supplier<Stored> action) {
        if (key == null || key.trim().isEmpty()) throw new IllegalArgumentException("blank key");
        Entry e = new Entry();
        Entry existing = map.putIfAbsent(key, e);
        boolean owner = (existing == null);
        Entry cur = owner ? e : existing;
        if (owner) {
            cur.requestBody = body;
            try {
                Stored r = action.get();
                synchronized (cur) { cur.result = r; cur.done = true; }
                return r;
            } catch (RuntimeException ex) { map.remove(key, cur); throw ex; }
        }
        synchronized (cur) {
            if (!cur.done) return new Stored(409, "REQUEST_IN_PROGRESS");
            if (!java.util.Objects.equals(cur.requestBody, body)) return new Stored(422, "IDEMPOTENCY_KEY_REUSED");
            return cur.result;
        }
    }
}`,
      hints: ['Dùng ConcurrentHashMap.putIfAbsent.'],
      explain: `Entry lưu request body và result; in-progress trả 409; done kiểm tra body.`,
    },
  ],
  check: [
    {
      q: 'Hai request cùng key, request đầu chưa xong. Trả gì?',
      options: ['200', '409', '422', '500'],
      answer: 1,
      explain: 'Trả 409 REQUEST_IN_PROGRESS.',
    },
    {
      q: 'Idempotency key khác unique constraint ở điểm nào?',
      options: ['Unique constraint lưu response để replay', 'Idempotency key lưu status + body để replay', 'Unique constraint có TTL', 'Không có khác biệt'],
      answer: 1,
      explain: 'Idempotency key lưu cả status và body để replay chính xác. Unique constraint chỉ ngăn trùng dữ liệu, không lưu response.',
    },
  ],
  related: ['api-003'],
  tags: ['idempotency'],
},
{
  id: 'lesson-api-013',
  track: 'api',
  order: 13,
  title: 'Rate limiting: token bucket tự cài',
  level: 'senior',
  minutes: 30,
  goals: ['Hiểu token bucket và leaky bucket', 'Cài token bucket với Clock giả để test deterministic', 'Giới hạn theo từng client độc lập', 'Xử lý burst và refill'],
  body: `### Vì sao cần giới hạn tốc độ (rate limiting)
Một API public nếu không giới hạn, một client có thể gửi hàng nghìn request/giây và làm sập server hoặc làm cạn quota của người khác. Rate limiting trả lời câu hỏi: "client X được gọi API này bao nhiêu lần trong một khoảng thời gian?".

### Hai thuật toán phổ biến
- **Token bucket**: mỗi client có một "xô" chứa token. Token được thêm vào theo thời gian (refill). Mỗi request tiêu tốn 1 token; nếu xô rỗng thì từ chối (429 Too Many Requests). Cho phép **burst** ngắn vì xô có thể chứa nhiều token.
- **Leaky bucket**: request vào hàng đợi, xử lý với tốc độ cố định. Không cho burst, mượt mà hơn nhưng dễ làm client timeout.

Token bucket phổ biến hơn vì đơn giản và cho phép burst hợp lý.

### Cơ chế token bucket
Mỗi client có: capacity (số token tối đa trong xô), refillRate (token/giây), và lastRefill (thời điểm refill gần nhất). Khi có request:
1. Tính thời gian trôi qua từ lastRefill.
2. Thêm token: tokens = min(capacity, tokens + elapsed * refillRate).
3. Cập nhật lastRefill = now.
4. Nếu tokens >= 1: tokens--, cho phép (200).
5. Ngược lại: từ chối (429), kèm header Retry-After.

~~~flow
title: Năm bước xử lý một request trong token bucket
dir: TB
req((Request đến)) -> el[Tính thời gian trôi từ lastRefill]
el -> add[Cộng token, lấy min với capacity]
add -> upd[Cập nhật lastRefill bằng now]
upd -> dec{Có ít nhất 1 token không?}
dec -> ok[Trừ 1 token, cho qua (200)]: có
dec -> no[Từ chối 429 kèm Retry-After]: không
~~~
Ý chính: mỗi request đều nạp lại token theo thời gian trôi qua trước, rồi mới thử lấy 1 token.

### Vì sao dùng Clock giả
Trong test, nếu dùng thời gian thực, test sẽ chậm và không deterministic (phụ thuộc tốc độ máy). Giải pháp: truyền vào một Clock giả có thể điều khiển (advance). Bài tập dùng interface Clock với now() trả về long (milliseconds). Test gọi clock.advance(1000) để giả lập 1 giây trôi qua, rồi kiểm tra refill.

### Nhiều client độc lập
Mỗi client có xô riêng, keyed by clientId. Dùng ConcurrentHashMap<String, Bucket>. Cần xử lý race condition: hai request cùng client cùng lúc. Dùng synchronized trên bucket hoặc atomic update.

### Pitfall thực tế
- **Clock skew**: nếu dùng thời gian máy chủ, cần NTP đồng bộ. Nếu dùng distributed rate limiter (Redis), cần clock nhất quán.
- **Burst quá lớn**: capacity quá lớn cho phép burst lớn, có thể làm sập downstream. Cần cân bằng.
- **Memory leak**: nếu lưu bucket cho mọi client từng gọi, memory tăng vô hạn. Cần TTL hoặc LRU cache để xoá bucket không dùng.
- **Race condition**: hai request đồng thời có thể cả hai thấy tokens=1 và cả hai pass. Cần atomic decrement (compareAndSet) hoặc lock.

### Header trả về
- X-RateLimit-Limit: capacity
- X-RateLimit-Remaining: tokens còn lại
- X-RateLimit-Reset: thời điểm refill tiếp theo (epoch seconds)
- Retry-After: số giây cần chờ khi bị 429

### Ví dụ đời thực
API gateway của một SaaS: mỗi tenant có quota 100 req/s với burst 200. Khi tenant A gửi 300 request trong 1 giây, 200 request đầu pass, 100 request sau nhận 429 với Retry-After: 1. Sau 1 giây, xô refill 100 token, request tiếp pass.

### Trả lời mẫu khi phỏng vấn
"Em dùng token bucket vì cho phép burst hợp lý và dễ cài. Mỗi client có xô với capacity và refill rate. Dùng Clock giả trong test để deterministic. Nhiều client keyed by id trong ConcurrentHashMap. Xử lý race bằng atomic decrement. Trả header chuẩn để client biết còn quota. Production dùng Redis với Lua script để atomic, và TTL để tránh memory leak."

### Liên hệ phỏng vấn
Interviewer hay hỏi: token bucket vs leaky bucket, xử lý race, distributed rate limiting, header chuẩn, memory leak.
`,
  exercises: [
    {
      title: 'TokenBucket',
      prompt: `Cài token bucket với Clock giả. tryAcquire(clientId) trả true nếu còn token và tiêu 1 token; false nếu hết. Hỗ trợ nhiều client độc lập. Refill theo thời gian.`,
      starter: `interface Clock { long now(); void advance(long ms); }

class TokenBucket {
    TokenBucket(int capacity, int refillPerSecond, Clock clock) { throw new UnsupportedOperationException("TODO"); }
    boolean tryAcquire(String clientId) { throw new UnsupportedOperationException("TODO"); }
    long tokens(String clientId) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name);} catch(Throwable t){ System.out.println("FAIL "+name+": "+t);} }
    static void eq(Object e, Object a){ if(!Objects.equals(e,a)) throw new AssertionError("expected "+e+" got "+a); }
    static void assertTrue(boolean b){ if(!b) throw new AssertionError("expected true"); }
    static void assertFalse(boolean b){ if(b) throw new AssertionError("expected false"); }
    public static void main(String[] args) {
        class FakeClock implements Clock {
            long t = 0;
            public long now(){ return t; }
            public void advance(long ms){ t += ms; }
        }
        check("burst within capacity", () -> {
            FakeClock c = new FakeClock();
            TokenBucket b = new TokenBucket(3, 1, c);
            assertTrue(b.tryAcquire("A"));
            assertTrue(b.tryAcquire("A"));
            assertTrue(b.tryAcquire("A"));
            assertFalse(b.tryAcquire("A"));
        });
        check("refill after time", () -> {
            FakeClock c = new FakeClock();
            TokenBucket b = new TokenBucket(2, 2, c);
            assertTrue(b.tryAcquire("A"));
            assertTrue(b.tryAcquire("A"));
            assertFalse(b.tryAcquire("A"));
            c.advance(1000);
            assertTrue(b.tryAcquire("A"));
            assertTrue(b.tryAcquire("A"));
            assertFalse(b.tryAcquire("A"));
        });
        check("independent clients", () -> {
            FakeClock c = new FakeClock();
            TokenBucket b = new TokenBucket(1, 1, c);
            assertTrue(b.tryAcquire("A"));
            assertFalse(b.tryAcquire("A"));
            assertTrue(b.tryAcquire("B"));
            assertFalse(b.tryAcquire("B"));
        });
        check("tokens count", () -> {
            FakeClock c = new FakeClock();
            TokenBucket b = new TokenBucket(5, 1, c);
            eq(5L, b.tokens("X"));
            b.tryAcquire("X");
            eq(4L, b.tokens("X"));
        });
        System.out.println("RESULT "+passed+"/"+total);
    }
}`,
      reference: `interface Clock { long now(); void advance(long ms); }

class TokenBucket {
    private static final class Bucket { int tokens; long lastRefill; }
    private final int capacity;
    private final double refillPerMs;
    private final Clock clock;
    private final java.util.concurrent.ConcurrentHashMap<String, Bucket> buckets = new java.util.concurrent.ConcurrentHashMap<>();
    TokenBucket(int capacity, int refillPerSecond, Clock clock) {
        this.capacity = capacity;
        this.refillPerMs = refillPerSecond / 1000.0;
        this.clock = clock;
    }
    private Bucket bucket(String id) { return buckets.computeIfAbsent(id, k -> { Bucket b = new Bucket(); b.tokens = capacity; b.lastRefill = clock.now(); return b; }); }
    boolean tryAcquire(String clientId) {
        Bucket b = bucket(clientId);
        synchronized (b) {
            long now = clock.now();
            long elapsed = now - b.lastRefill;
            if (elapsed > 0) {
                b.tokens = (int) Math.min(capacity, b.tokens + elapsed * refillPerMs);
                b.lastRefill = now;
            }
            if (b.tokens >= 1) { b.tokens--; return true; }
            return false;
        }
    }
    long tokens(String clientId) {
        Bucket b = bucket(clientId);
        synchronized (b) {
            long now = clock.now();
            long elapsed = now - b.lastRefill;
            if (elapsed > 0) b.tokens = (int) Math.min(capacity, b.tokens + elapsed * refillPerMs);
            return b.tokens;
        }
    }
}`,
      hints: ['Dùng ConcurrentHashMap.computeIfAbsent để tạo bucket cho client mới.', 'Synchronized trên bucket để xử lý race.'],
      explain: `Mỗi client có bucket riêng; refill theo thời gian; synchronized để tránh race; Clock giả cho test deterministic.`,
    },
  ],
  check: [
    {
      q: 'Token bucket cho phép burst vì sao?',
      options: ['Vì refill liên tục', 'Vì xô có thể chứa nhiều token', 'Vì không từ chối request', 'Vì dùng Redis'],
      answer: 1,
      explain: 'Xô chứa capacity token, cho phép burst đến capacity request ngay lập tức.',
    },
    {
      q: 'Vì sao dùng Clock giả trong test?',
      options: ['Để nhanh hơn', 'Để deterministic, không phụ thuộc thời gian thực', 'Để tiết kiệm CPU', 'Không cần'],
      answer: 1,
      explain: 'Clock giả cho phép điều khiển thời gian, test deterministic và nhanh.',
    },
  ],
  related: ['api-001'],
  tags: ['rate-limiting', 'token-bucket'],
  },
  {
  id: 'lesson-api-014',
  track: 'api',
  order: 14,
  title: 'Phân trang cursor (keyset pagination)',
  level: 'senior',
  minutes: 30,
  goals: ['Hiểu offset pagination và vấn đề của nó', 'Cài cursor pagination với mã hoá Base64', 'Trang kế tiếp ổn định khi có bản ghi mới', 'So sánh offset vs cursor'],
  body: `### Offset pagination và vấn đề
Phân trang phổ biến nhất là OFFSET/LIMIT: SELECT * FROM orders ORDER BY created_at DESC LIMIT 20 OFFSET 40. Đơn giản nhưng có vấn đề:
- **Hiệu năng**: OFFSET lớn, DB phải scan và bỏ qua nhiều dòng → chậm khi trang sâu.
- **Không ổn định**: nếu có bản ghi mới chèn vào giữa, các trang bị lệch: bản ghi có thể bị lặp hoặc bị bỏ sót.
- **Tổng số**: COUNT(*) trên bảng lớn tốn kém.

### Cursor pagination (keyset)
Thay vì "trang thứ N", dùng "trang sau bản ghi X". Client gửi cursor = thông tin bản ghi cuối cùng đã thấy (id + createdAt). Server trả các bản ghi có (createdAt, id) nhỏ hơn cursor, theo thứ tự giảm dần. Cursor là **opaque** (client không cần hiểu), thường mã hoá Base64.

### Tại sao id + createdAt
Chỉ dùng createdAt không đủ vì nhiều bản ghi có thể cùng timestamp (insert cùng millisecond). Thêm id (unique) làm tie-breaker. Thứ tự sắp xếp: ORDER BY created_at DESC, id DESC. Cursor chứa (createdAt, id) của bản ghi cuối cùng. Trang kế: WHERE (created_at, id) < (cursorCreatedAt, cursorId) ORDER BY created_at DESC, id DESC LIMIT pageSize.

### Mã hoá cursor
Cursor chứa dữ liệu nhạy cảm? Không nhạy cảm nhưng nên opaque để client không parse. Mã hoá Base64 của "id|createdAt" (hoặc JSON). Có thể thêm chữ ký HMAC để chống tamper, nhưng thường không cần cho read-only pagination. Validate cursor khi decode: nếu sai format → 400 Bad Request.

### Ổn định khi có bản ghi mới
Vì cursor dựa trên giá trị bản ghi cuối, không phải offset, khi có bản ghi mới chèn vào đầu, trang kế tiếp vẫn đúng: nó bắt đầu sau bản ghi cũ, không bị lệch. Đây là ưu điểm lớn so với offset.

~~~flow
title: Trang sau cursor, query theo mốc chứ không đếm vị trí
dir: TB
cur((Cursor của bản ghi cuối)) -> dec[Giải mã Base64 thành createdAt và id]
dec -> idx[(Index nhảy thẳng tới mốc)]
idx -> q[Query các bản ghi nhỏ hơn mốc cursor]
q -> pg((Các bản ghi của trang này))
pg -> nxt[nextCursor lấy từ bản ghi cuối trang]
nxt -> cur: trang sau gửi lại
~~~
Ý chính: cursor mang giá trị mốc nên index nhảy thẳng tới đó; bản ghi mới chèn lên đầu không làm lệch trang sau.

### So sánh
| Tiêu chí | Offset | Cursor |
|---|---|---|
| Trang sâu | Chậm (O(offset)) | Nhanh (O(log n) với index) |
| Ổn định khi insert | Không | Có |
| Nhảy đến trang N | Có | Không (chỉ next/prev) |
| Tổng số trang | Có | Không (hoặc approximate) |
| Phức tạp | Thấp | Trung bình |

### Index cần thiết
Index trên (created_at DESC, id DESC) để query nhanh. Nếu không có index, DB vẫn phải sort → chậm.

### Pitfall thực tế
- **Sort key không unique**: nếu không có tie-breaker, pagination bị sai khi nhiều bản ghi cùng timestamp.
- **Cursor tampering**: client có thể sửa cursor để xem dữ liệu không được phép. Cần validate và giới hạn range.
- **Backward pagination**: hỗ trợ "previous" cần cursor ngược (first item của trang hiện tại).
- **Deleted records**: nếu bản ghi bị xoá, cursor vẫn hoạt động vì nó dựa trên giá trị, không phải vị trí.

### Ví dụ đời thực
API danh sách đơn hàng: client gọi GET /orders?cursor=...&limit=20. Server decode cursor, query WHERE (created_at, id) < (cursor values), trả 20 đơn hàng mới nhất sau cursor đó, kèm nextCursor. Khi có đơn hàng mới, trang kế tiếp không bị lệch.

### Trả lời mẫu khi phỏng vấn
"Em dùng cursor pagination cho API list lớn. Cursor chứa id + createdAt mã hoá Base64, opaque với client. Query dùng WHERE (createdAt, id) < (cursor) ORDER BY ... LIMIT pageSize, với index phù hợp. Ổn định khi có insert mới, nhanh cho trang sâu. Trade-off: không nhảy đến trang N, cần index. Offset chỉ dùng cho admin/small dataset."

### Liên hệ phỏng vấn
Interviewer hay hỏi: offset vs cursor, xử lý duplicate timestamp, index, ổn định khi insert, backward pagination.
`,
  exercises: [
    {
      title: 'CursorCodec',
      prompt: `Mã hoá và giải mã cursor chứa id (long) và createdAt (long, epoch millis). Encode trả Base64 của "id|createdAt". Decode trả long[] {id, createdAt}. Cursor không hợp lệ ném IllegalArgumentException.`,
      starter: `class CursorCodec {
    static String encode(long id, long createdAt) { throw new UnsupportedOperationException("TODO"); }
    static long[] decode(String cursor) { throw new UnsupportedOperationException("TODO"); }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) { total++; try { r.run(); passed++; System.out.println("PASS " + name);} catch(Throwable t){ System.out.println("FAIL "+name+": "+t);} }
    static void eq(Object e, Object a){ if(!Objects.equals(e,a)) throw new AssertionError("expected "+e+" got "+a); }
    static void assertArrayEq(long[] e, long[] a){ if(e.length!=a.length) throw new AssertionError("len"); for(int i=0;i<e.length;i++) if(e[i]!=a[i]) throw new AssertionError("idx "+i); }
    static void expectThrows(Class<? extends Throwable> t, Runnable r){ try{r.run();}catch(Throwable x){ if(t.isInstance(x)) return; throw new AssertionError("wrong: "+x);} throw new AssertionError("expected "+t.getSimpleName()); }
    public static void main(String[] args) {
        check("roundtrip", () -> {
            String c = CursorCodec.encode(123L, 1700000000000L);
            long[] d = CursorCodec.decode(c);
            assertArrayEq(new long[]{123L, 1700000000000L}, d);
        });
        check("different values", () -> {
            String c = CursorCodec.encode(999L, 1600000000000L);
            long[] d = CursorCodec.decode(c);
            assertArrayEq(new long[]{999L, 1600000000000L}, d);
        });
        check("invalid cursor", () -> {
            expectThrows(IllegalArgumentException.class, () -> CursorCodec.decode("not-base64!!!"));
        });
        check("null cursor", () -> {
            expectThrows(IllegalArgumentException.class, () -> CursorCodec.decode(null));
        });
        System.out.println("RESULT "+passed+"/"+total);
    }
}`,
      reference: `import java.util.Base64;
class CursorCodec {
    static String encode(long id, long createdAt) {
        String raw = id + "|" + createdAt;
        return Base64.getEncoder().encodeToString(raw.getBytes(java.nio.charset.StandardCharsets.UTF_8));
    }
    static long[] decode(String cursor) {
        if (cursor == null || cursor.trim().isEmpty()) throw new IllegalArgumentException("null cursor");
        try {
            String raw = new String(Base64.getDecoder().decode(cursor), java.nio.charset.StandardCharsets.UTF_8);
            String[] parts = raw.split("\\\\|", -1);
            if (parts.length != 2) throw new IllegalArgumentException("bad format");
            long id = Long.parseLong(parts[0]);
            long createdAt = Long.parseLong(parts[1]);
            return new long[]{id, createdAt};
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalArgumentException("invalid cursor", e);
        }
    }
}`,
      hints: ['Dùng java.util.Base64 để encode/decode.', 'Format "id|createdAt", split bằng \\.'],
      explain: `Encode Base64 của "id|createdAt"; decode kiểm tra format và parse long; invalid → IllegalArgumentException.`,
    },
  ],
  check: [
    {
      q: 'Vì sao cursor dùng cả id và createdAt?',
      options: ['Để bảo mật', 'Để tie-break khi cùng timestamp', 'Để nén dữ liệu', 'Không cần id'],
      answer: 1,
      explain: 'Nhiều bản ghi có thể cùng createdAt, id làm tie-breaker để không bỏ sót/lặp.',
    },
    {
      q: 'Ưu điểm lớn của cursor so với offset?',
      options: ['Nhảy đến trang N dễ hơn', 'Ổn định khi có bản ghi mới chèn vào', 'Tổng số trang chính xác', 'Đơn giản hơn'],
      answer: 1,
      explain: 'Cursor dựa trên giá trị bản ghi cuối, không phải vị trí, nên không bị lệch khi insert.',
    },
  ],
  related: ['api-002'],
  tags: ['pagination', 'cursor'],
  },
{
  id: 'lesson-api-015',
  track: 'api',
  order: 15,
  title: 'Rate limiting token bucket: tự cài với Clock giả, nhiều client độc lập',
  level: 'senior',
  minutes: 40,
  goals: [
    'Giải thích được cơ chế token bucket: capacity, refill rate, burst, Retry-After',
    'Hiểu vì sao cần Clock giả để test deterministic và tránh lệch đồng hồ thực',
    'Cài được TokenBucket an toàn đa luồng với synchronized và KeyedRateLimiter quản lý nhiều client',
    'Biết xử lý cost (trọng số request), clamp capacity, và giới hạn bộ nhớ bằng TTL/LRU',
  ],
  body: `### Tóm tắt
**Rate limiting (giới hạn tốc độ)** trả lời câu hỏi: "Client X được gọi API này bao nhiêu lần trong một khoảng thời gian?". Nếu không giới hạn, một client có thể gửi hàng nghìn request/giây làm sập server hoặc làm cạn quota người khác. **Token bucket** là thuật toán phổ biến nhất: mỗi client có một "xô" chứa tối đa {{capacity}} token, được nạp {{refillPerSecond}} token/giây. Mỗi request tiêu tốn {{cost}} token (mặc định 1); nếu xô rỗng thì trả {{429 Too Many Requests}} kèm header {{Retry-After}}. Token bucket cho phép **burst** (bùng nổ ngắn) hợp lý vì xô có thể chứa nhiều token, khác với leaky bucket ép tất cả request đều nhịp đều.

### Thuật ngữ (giải thích lần đầu)
- **Rate limit**: trần số request một client được phép trong một đơn vị thời gian, ví dụ 100 request/phút.
- **Quota**: tổng lượng dùng trong kỳ dài hơn (tháng/năm), bảo vệ năng lực vận hành và hoá đơn.
- **Burst**: một loạt request dồn tới rất nhanh trong thời gian ngắn. Token bucket cho phép burst tới {{capacity}}.
- **Retry-After**: header nói client "đợi bao lâu thì thử lại", đơn vị giây hoặc HTTP-date.
- **Cost (trọng số request)**: một request nặng (xuất báo cáo) có thể tốn nhiều token hơn request nhẹ (health check).
- **Clock giả (fake clock)**: interface Clock với hai phương thức {{now()}} trả về thời điểm hiện tại (epoch millis) và {{advance(ms)}} dịch chuyển thời gian về trước dùng trong test, giúp test deterministic (cùng input ra cùng output) và nhanh, không phụ thuộc {{System.currentTimeMillis}}.

### Vì sao token bucket
| Tiêu chí | Fixed window | Sliding window counter | Token bucket |
|---|---|---|---|
| Boundary burst | Có (2× limit ở ranh giới cửa sổ) | Khắc phục khá tốt | Không có ranh giới, nạp liên tục |
| Burst hợp lệ | Không | Hạn chế | Có, tới {{capacity}} |
| Retry-After | Ước lượng | Ước lượng | **Chính xác** (thiếu bao nhiêu token / tốc độ nạp) |
| State mỗi client | 1 counter | 2 counter + mốc | 2 số (tokens, lastRefill) |

Token bucket thắng ở: cho burst tự nhiên, Retry-After chính xác, state tối thiểu.

### Cơ chế token bucket chi tiết
Mỗi client giữ state:
- {{tokens}}: số token hiện có (số thực, cho phép "nửa token" khi thời gian chưa tròn giây)
- {{lastRefill}}: mốc thời gian lần cập nhật gần nhất (mili-giây)
- {{capacity}}: sức chứa tối đa
- {{refillPerSecond}}: tốc độ nạp token/giây

Khi có request tại thời điểm {{now}}:
1. Tính token khả dụng: {{available = min(capacity, tokens + (now - lastRefill) / 1000.0 * refillPerSecond)}}
2. Nếu {{available >= cost}}: {{tokens = available - cost}}, {{lastRefill = now}}, cho phép.
3. Ngược lại: {{tokens = available}} (giữ phần lẻ), {{lastRefill = now}}, từ chối, trả {{Retry-After = ceil((cost - available) / refillPerSecond * 1000)}} mili-giây.

**Hai chi tiết dễ sai:**
- **Phải clamp bằng {{min(capacity, ...)}}**: nếu không, sau thời gian im lặng token tăng vô hạn → burst khổng lồ lọt qua, phá mục đích bảo vệ.
- **Dùng số thực cho token**: nếu chỉ dùng số nguyên, request đến giữa giây vẫn phải chờ đủ 1 giây, gây chậm không cần thiết.

### Clock giả: tại sao không dùng System.currentTimeMillis
Trong production, token bucket dùng {{System.nanoTime()}} (đơn điệu, không bị nhảy khi NTP đồng bộ). Nhưng trong test, nếu dùng thời gian thực:
- Test chậm (phải {{Thread.sleep}} chờ refill)
- Không deterministic: cùng code, máy nhanh ra pass, máy chậm ra fail
- Không thể dựng chính xác mốc boundary (ví dụ 990ms rồi 1006ms)

Giải pháp: truyền một **Clock interface** vào constructor:
~~~java
interface Clock { long now(); void advance(long ms); }
~~~
Test tạo {{FakeClock}}: {{now()}} trả mốc nội bộ, {{advance(ms)}} tăng mốc đó. Điều khiển thời gian tùy ý, test chạy trong mili-giây, kết quả hoàn toàn deterministic.

### Nhiều client độc lập: KeyedRateLimiter
Mỗi client (API key, tenant, IP) có một bucket riêng. Dùng {{ConcurrentHashMap<String, TokenBucket>}}:
~~~java
TokenBucket bucket = buckets.computeIfAbsent(key, k -> new TokenBucket(capacity, refill, clock));
return bucket.tryAcquire(now);
~~~
{{computeIfAbsent}} đảm bảo mỗi key chỉ tạo **một** bucket (nguyên tử). Bucket riêng phải thread-safe: {{synchronized}} trên các method cập nhật là đủ vì vùng tới hạn chỉ có vài phép số học, không I/O.

~~~flow
title: Mỗi clientId một bucket riêng trong KeyedRateLimiter
dir: TB
req((Request của client X)) -> mp[Tra clientId trong ConcurrentHashMap]
mp -> ex{Client X đã có bucket?}
ex -> mk[Tạo bucket mới bằng computeIfAbsent]: chưa
ex -> bk[Bucket riêng của client X]: có
mk -> bk
bk -> dec{Đủ token cho cost không?}
dec -> ok[Trừ cost, cho qua (200)]: có
dec -> no[Từ chối 429 kèm Retry-After]: không
~~~
Ý chính: hạn mức tính riêng theo từng clientId; bucket đã có thì dùng lại, chưa có thì tạo đúng một bucket.

### Cost: không phải request nào cũng bằng nhau
{{GET /health}} nhẹ, {{POST /reports}} nặng (chạy 3 giây, đọc 50 MB). Nếu đều tốn 1 token, client gửi toàn request nặng vẫn "đúng hạn mức" mà làm backend quá tải.
- {{tryAcquire(now, cost)}}: {{cost > 0}}, nếu {{cost > capacity}} thì **không bao giờ** đủ token → trả false ngay, {{Retry-After = Long.MAX_VALUE}}.
- Hệ thống nào muốn "không từ chối request nặng" có thể cho token âm (mượn trước, trả sau), nhưng dễ làm request nhẹ bị chặn lâu; chỉ dùng khi thực sự muốn giới hạn **tổng tải**.

### Thread safety: hai biến, một hành động
Cập nhật bucket là "đọc tokens & lastRefill, tính, ghi lại". Hai thread cùng làm không đồng bộ:
| Thời điểm | Thread A | Thread B | tokens |
|---|---|---|---|
| t1 | đọc 1.9 | | 1.9 |
| t2 | | đọc 1.9 | 1.9 |
| t3 | tính 0.9 | | 1.9 |
| t4 | ghi 0.9 | tính 0.9 | 0.9 |
| t5 | | ghi 0.9 | 0.9 |

Cả hai cùng được cho qua trong khi chỉ còn 0.9 token: **vượt hạn mức**. Cách sửa: {{synchronized}} trên method (vùng tới hạn ngắn, không I/O), hoặc CAS với {{AtomicLong}}, hoặc actor model. Phân tán (nhiều instance) thì dùng Redis Lua script ("đọc - tính - ghi" nguyên tử).

### Giới hạn bộ nhớ: TTL và LRU
Lưu bucket cho mọi client từng gọi → memory tăng vô hạn. Cần dọn:
- **TTL (time to live)**: bucket không dùng quá {{X}} phút thì xoá. Dùng {{Caffeine}} cache với {{expireAfterAccess}} hoặc job định kỳ quét map.
- **LRU**: giới hạn số bucket tối đa, xoá bucket lâu nhất không dùng khi đầy.
Production thường dùng Redis (TTL tự động) thay vì map trong JVM.

### Header trả về (chuẩn hoá cho client biết trạng thái)
- {{X-RateLimit-Limit}}: {{capacity}}
- {{X-RateLimit-Remaining}}: token còn lại sau request này
- {{X-RateLimit-Reset}}: epoch seconds khi bucket đầy lại (hoặc {{Retry-After}} giây)
- {{Retry-After}}: số giây chờ khi bị 429 (bắt buộc)

### Lỗi hay gặp
- **Không clamp capacity**: sau im lặng token tăng vô hạn → burst khổng lồ lọt qua.
- **Dùng int cho token**: mất phần lẻ, request giữa giây bị chờ đủ 1 giây.
- **Gọi Thread.sleep trong request thread**: Tomcat 200 thread, 200 request chờ 1 giây = nghẽn toàn bộ. Rate limit đúng là **từ chối ngay** kèm Retry-After.
- **Bộ đếm trong bộ nhớ từng instance**: 6 instance → hạn mức thực tế gấp 6 lần. Phải dùng Redis/gateway.
- **Không trả Retry-After**: client đoán bừa retry ngay → **retry storm** (hàng nghìn client cùng gửi lại, làm quá tải nặng hơn).
- **Không có TTL cho key**: map phình vô hạn.
- **Dùng rate limit thay cho auth**: rate limit chỉ giảm tần suất, không xác định danh tính.

### Ví dụ đời thực
API gateway của một SaaS: mỗi tenant quota 100 req/s, burst 200. Tenant A gửi 300 request trong 1 giây: 200 request đầu pass (burst trong capacity), 100 request sau nhận 429 + {{Retry-After: 1}}. Sau 1 giây xô refill 100 token, request tiếp pass. Header {{X-RateLimit-Remaining}} giúp client tự điều tiết trước khi bị chặn.

### Trả lời mẫu khi phỏng vấn
"Em dùng token bucket vì cho phép burst hợp lý và Retry-After chính xác. Mỗi client có xô với capacity, refill rate. Dùng Clock giả trong test để deterministic. Nhiều client keyed by id trong ConcurrentHashMap, synchronized trên bucket. Cost cho request nặng. Production dùng Redis Lua script để atomic phân tán, TTL tránh memory leak. Trả header chuẩn X-RateLimit-* và Retry-After."

### Liên hệ phỏng vấn
Interviewer hay hỏi: token bucket vs leaky bucket vs fixed window, xử lý race condition, distributed rate limiting (Redis Lua), header chuẩn, cost-based limiting, memory leak prevention, clock skew. Nêu được 4 câu: hạn mức theo ai, thuật toán nào, state đặt đâu, client nhận gì khi chạm hạn mức.`,
  exercises: [
    {
      title: 'TokenBucket thread-safe với cost, Clock giả và KeyedRateLimiter',
      prompt: `Viết hai class dùng **đồng hồ truyền vào** ({{nowMillis}}, mili-giây), không dùng {{System.nanoTime}}/{{System.currentTimeMillis}}, không {{Thread.sleep}}, không I/O. Mọi method public phải an toàn khi nhiều thread gọi cùng lúc.

1) {{class TokenBucket}}
- Constructor {{TokenBucket(double capacity, double refillPerSecond)}}: capacity > 0, refillPerSecond > 0, lọ bắt đầu **đầy**. Lần gọi đầu tiên với {{nowMillis = T0}} lấy mốc T0.
- {{synchronized boolean tryAcquire(long nowMillis)}}: lấy 1 token.
- {{synchronized boolean tryAcquire(long nowMillis, double cost)}}: {{cost > 0}} (sai thì ném {{IllegalArgumentException}}); nếu token khả dụng (nạp bù tới nowMillis, tối đa capacity) >= cost thì trừ cost, cập nhật mốc, trả true; ngược lại không trừ, lưu phần token khả dụng (giữ phần lẻ), trả false.
- {{synchronized long retryAfterMillis(long nowMillis, double cost)}}: {{cost > 0}} (sai thì ném {{IllegalArgumentException}}); trả 0 nếu đủ token; nếu {{cost > capacity}} trả {{Long.MAX_VALUE}}; ngược lại trả mili-giây chờ tối thiểu, làm tròn **lên** (ceil). **Không được thay đổi trạng thái**.
- {{synchronized double availableTokens(long nowMillis)}}: số token khả dụng tại nowMillis, không thay đổi trạng thái.

2) {{class KeyedRateLimiter}}
- Constructor {{KeyedRateLimiter(double capacity, double refillPerSecond)}}.
- {{boolean tryAcquire(String key, long nowMillis)}}: key null/rỗng/toàn khoảng trắng thì ném {{IllegalArgumentException}}; mỗi key có một {{TokenBucket}} riêng.
- {{int size()}}: số key đang được theo dõi.`,
      starter: `class TokenBucket {
    private final double capacity;
    private final double refillPerSecond;

    TokenBucket(double capacity, double refillPerSecond) {
        this.capacity = capacity;
        this.refillPerSecond = refillPerSecond;
    }

    boolean tryAcquire(long nowMillis) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean tryAcquire(long nowMillis, double cost) {
        throw new UnsupportedOperationException("TODO");
    }

    long retryAfterMillis(long nowMillis, double cost) {
        throw new UnsupportedOperationException("TODO");
    }

    double availableTokens(long nowMillis) {
        throw new UnsupportedOperationException("TODO");
    }
}

class KeyedRateLimiter {
    private final double capacity;
    private final double refillPerSecond;

    KeyedRateLimiter(double capacity, double refillPerSecond) {
        this.capacity = capacity;
        this.refillPerSecond = refillPerSecond;
    }

    boolean tryAcquire(String key, long nowMillis) {
        throw new UnsupportedOperationException("TODO");
    }

    int size() {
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
    static void expectThrows(Class<? extends Throwable> type, Runnable r) {
        try { r.run(); }
        catch (Throwable t) {
            if (type.isInstance(t)) return;
            throw new AssertionError("wrong exception: " + t);
        }
        throw new AssertionError("expected " + type.getSimpleName());
    }
    public static void main(String[] args) {
        check("starts full: burst up to capacity then rejects", () -> {
            TokenBucket b = new TokenBucket(5, 1.0);
            eq(true, b.tryAcquire(0));
            eq(true, b.tryAcquire(0));
            eq(true, b.tryAcquire(0));
            eq(true, b.tryAcquire(0));
            eq(true, b.tryAcquire(0));
            eq(false, b.tryAcquire(0));
            eq(1000L, b.retryAfterMillis(0, 1));
            eq(true, b.tryAcquire(1000));
        });
        check("refill is proportional and clamped to capacity", () -> {
            TokenBucket b = new TokenBucket(3, 2.0);
            eq(true, b.tryAcquire(0));
            eq(true, b.tryAcquire(0));
            eq(true, b.tryAcquire(0));
            eq(false, b.tryAcquire(0));
            eq(500L, b.retryAfterMillis(0, 1));
            eq(true, b.tryAcquire(500));
            eq(3.0, b.availableTokens(60_000));
            eq(true, b.tryAcquire(60_000));
            eq(true, b.tryAcquire(60_000));
            eq(true, b.tryAcquire(60_000));
            eq(false, b.tryAcquire(60_000));
        });
        check("fractional tokens are kept across calls", () -> {
            TokenBucket b = new TokenBucket(2, 1.0);
            eq(true, b.tryAcquire(0));
            eq(true, b.tryAcquire(0));
            eq(false, b.tryAcquire(0));
            eq(0.5, b.availableTokens(500));
            eq(500L, b.retryAfterMillis(500, 1));
            eq(false, b.tryAcquire(500));
            eq(true, b.tryAcquire(1000));
        });
        check("cost larger than one token", () -> {
            TokenBucket b = new TokenBucket(5, 1.0);
            eq(true, b.tryAcquire(0, 4));
            eq(false, b.tryAcquire(0, 2));
            eq(1000L, b.retryAfterMillis(0, 2));
            eq(true, b.tryAcquire(1000, 2));
            eq(false, b.tryAcquire(1000, 1));
        });
        check("cost greater than capacity never succeeds", () -> {
            TokenBucket b = new TokenBucket(3, 1.0);
            eq(false, b.tryAcquire(0, 4));
            eq(Long.MAX_VALUE, b.retryAfterMillis(0, 4));
            eq(true, b.tryAcquire(0, 3));
        });
        check("retryAfterMillis does not change state", () -> {
            TokenBucket b = new TokenBucket(2, 1.0);
            eq(true, b.tryAcquire(0));
            eq(true, b.tryAcquire(0));
            eq(500L, b.retryAfterMillis(500, 1));
            eq(500L, b.retryAfterMillis(500, 1));
            eq(false, b.tryAcquire(500));
            eq(true, b.tryAcquire(1000));
        });
        check("concurrent calls at the same instant allow exactly capacity", () -> {
            TokenBucket b = new TokenBucket(6, 1.0);
            int n = 20;
            ExecutorService pool = Executors.newFixedThreadPool(n);
            CountDownLatch start = new CountDownLatch(1);
            List<Future<Boolean>> futures = new ArrayList<>();
            try {
                for (int i = 0; i < n; i++) {
                    futures.add(pool.submit(() -> {
                        start.await();
                        return b.tryAcquire(0);
                    }));
                }
                start.countDown();
                int allowed = 0;
                for (Future<Boolean> f : futures) if (f.get(5, TimeUnit.SECONDS)) allowed++;
                eq(6, allowed);
                eq(false, b.tryAcquire(0));
            } catch (Exception e) {
                throw new AssertionError(e);
            } finally {
                pool.shutdownNow();
            }
        });
        check("keys are independent and blank keys are rejected", () -> {
            KeyedRateLimiter rl = new KeyedRateLimiter(2, 1.0);
            eq(true, rl.tryAcquire("a", 0));
            eq(true, rl.tryAcquire("a", 0));
            eq(false, rl.tryAcquire("a", 0));
            eq(true, rl.tryAcquire("b", 0));
            eq(true, rl.tryAcquire("b", 0));
            eq(false, rl.tryAcquire("b", 0));
            eq(2, rl.size());
            eq(true, rl.tryAcquire("a", 1000));
            expectThrows(IllegalArgumentException.class, () -> rl.tryAcquire("  ", 0));
            expectThrows(IllegalArgumentException.class, () -> rl.tryAcquire(null, 0));
        });
        check("invalid arguments are rejected", () -> {
            expectThrows(IllegalArgumentException.class, () -> new TokenBucket(0, 1.0));
            expectThrows(IllegalArgumentException.class, () -> new TokenBucket(1, 0));
            TokenBucket b = new TokenBucket(2, 1.0);
            expectThrows(IllegalArgumentException.class, () -> b.tryAcquire(0, 0));
            expectThrows(IllegalArgumentException.class, () -> b.retryAfterMillis(0, -1));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class TokenBucket {
    private final double capacity;
    private final double refillPerSecond;
    private double tokens;
    private long lastMillis;
    private boolean anchored;

    TokenBucket(double capacity, double refillPerSecond) {
        if (capacity <= 0) throw new IllegalArgumentException("capacity must be > 0");
        if (refillPerSecond <= 0) throw new IllegalArgumentException("refillPerSecond must be > 0");
        this.capacity = capacity;
        this.refillPerSecond = refillPerSecond;
        this.tokens = capacity;
    }

    private double tokensAt(long nowMillis) {
        if (!anchored) return tokens;
        if (nowMillis <= lastMillis) return tokens;
        double refilled = tokens + (nowMillis - lastMillis) / 1000.0 * refillPerSecond;
        return refilled > capacity ? capacity : refilled;
    }

    private void anchor(long nowMillis) {
        if (!anchored || nowMillis > lastMillis) {
            lastMillis = nowMillis;
            anchored = true;
        }
    }

    synchronized boolean tryAcquire(long nowMillis) {
        return tryAcquire(nowMillis, 1.0);
    }

    synchronized boolean tryAcquire(long nowMillis, double cost) {
        if (cost <= 0) throw new IllegalArgumentException("cost must be > 0");
        double available = tokensAt(nowMillis);
        anchor(nowMillis);
        tokens = available;
        if (available >= cost) {
            tokens = available - cost;
            return true;
        }
        return false;
    }

    synchronized long retryAfterMillis(long nowMillis, double cost) {
        if (cost <= 0) throw new IllegalArgumentException("cost must be > 0");
        double available = tokensAt(nowMillis);
        if (available >= cost) return 0;
        if (cost > capacity) return Long.MAX_VALUE;
        double missing = cost - available;
        return (long) Math.ceil(missing / refillPerSecond * 1000.0);
    }

    synchronized double availableTokens(long nowMillis) {
        return tokensAt(nowMillis);
    }
}

class KeyedRateLimiter {
    private final ConcurrentHashMap<String, TokenBucket> buckets = new ConcurrentHashMap<>();
    private final double capacity;
    private final double refillPerSecond;

    KeyedRateLimiter(double capacity, double refillPerSecond) {
        this.capacity = capacity;
        this.refillPerSecond = refillPerSecond;
    }

    boolean tryAcquire(String key, long nowMillis) {
        if (key == null || key.isBlank()) throw new IllegalArgumentException("key is required");
        TokenBucket bucket = buckets.computeIfAbsent(key, k -> new TokenBucket(capacity, refillPerSecond));
        return bucket.tryAcquire(nowMillis);
    }

    int size() {
        return buckets.size();
    }
}`,
      hints: [
        'Tách hàm {{tokensAt(nowMillis)}} (thuần, chỉ tính) khỏi phần ghi trạng thái. {{retryAfterMillis}} và {{availableTokens}} chỉ gọi {{tokensAt}}, còn {{tryAcquire}} mới cập nhật {{tokens}}/{{lastMillis}}.',
        'Neo mốc ({{anchored}}) ở lần gọi đầu tiên: nếu chưa neo thì coi lọ đầy tại thời điểm đó; sau đó chỉ cập nhật mốc khi {{nowMillis > lastMillis}} để đồng hồ lùi không nạp sai.',
        'Đặt {{synchronized}} lên các method cập nhật; với {{KeyedRateLimiter}}, dùng {{ConcurrentHashMap.computeIfAbsent}} để mỗi key có đúng một bucket.',
      ],
      explain: `### Công thức và hai cái bẫy
Số token tại một thời điểm là {{min(capacity, tokens + delta giây × rate)}}. Thiếu {{min}} thì sau thời gian im lặng token tăng vô hạn; dùng số nguyên thì mất phần lẻ và request đến giữa giây vẫn bị chờ đủ một giây.

### Vì sao retryAfterMillis phải thuần
Nếu hàm "xem trước" cập nhật {{lastMillis}} mà không cập nhật đúng {{tokens}}, một lần gọi để tính header sẽ làm mất phần token lẻ; các lần sau tính sai và có thể từ chối oan. Cách đúng là chỉ {{tryAcquire}} ghi trạng thái.

### Vì sao synchronized là đủ
Vùng tới hạn chỉ có vài phép số học, không có I/O, nên giữ lock rất ngắn. Nếu bạn gọi mạng trong lúc giữ lock, mọi request cùng bucket sẽ chờ theo thời gian mạng — đó là lỗi phải tránh. Khi hệ thống nhiều instance, một bucket cục bộ không đủ: cần Redis Lua script (đọc - tính - ghi nguyên tử) hoặc gateway.

### Test xác định
Truyền {{nowMillis}} vào cho phép dựng chính xác các mốc 0, 500, 1000ms và kiểm tra phần lẻ 0.5 token. Test đồng thời dùng {{CountDownLatch}} để 20 thread cùng bắt đầu tại cùng một mốc: khi đó số request được cho qua phải đúng bằng {{capacity}}, không phụ thuộc thứ tự lập lịch.`,
    },
  ],
  check: [
    {
      q: 'capacity = 10, refill = 2 token/giây, lọ đầy tại t = 0. Có 4 request tại t = 0 và 1 request tại t = 1 giây. Request thứ 5 có được cho qua không? (Chọn 1)',
      options: [
        'Không, vì đã dùng 4 token nên bị 429',
        'Có, vì lúc đó còn 10 - 4 + 2 = 8 token',
        'Không, vì lọ chỉ nạp khi có request mới',
        'Có, nhưng bị tính 2 token',
      ],
      answer: 1,
      explain: 'Lọ bắt đầu đầy 10 token; 4 request tại t=0 để lại 6 token; sau 1 giây nạp thêm 2 token thành 8, đủ cho request thứ 5. Nạp bù được tính theo thời gian trôi, không cần request mới.',
    },
    {
      q: 'Vì sao phải giới hạn số token theo capacity? (Chọn 1)',
      options: [
        'Để lọ không chiếm quá nhiều bộ nhớ',
        'Vì token phải là số nguyên',
        'Vì nếu không, sau thời gian im lặng token tăng vô hạn và một burst khổng lồ sẽ lọt qua',
        'Vì rate limit yêu cầu token giảm dần',
      ],
      answer: 2,
      explain: 'Token bucket cho phép tích trữ quota tối đa capacity. Nếu không clamp, một giờ im lặng tạo ra hàng nghìn token và toàn bộ burst lọt qua, phá mục đích bảo vệ backend.',
    },
    {
      q: 'Vì sao {{retryAfterMillis}} không được cập nhật {{lastMillis}}? (Chọn 1)',
      options: [
        'Vì nó phải là hàm thuần: nếu cập nhật, một lần xem trước làm mất phần token lẻ và các lần gọi sau tính sai',
        'Vì lastMillis là hằng số',
        'Vì Java không cho sửa field trong method trả về long',
        'Vì nó chỉ dùng cho request GET',
      ],
      answer: 0,
      explain: 'retryAfterMillis chỉ để tính header, không được thay đổi trạng thái. Nếu nó ghi lastMillis mà không ghi đúng tokens, phần token lẻ bị mất và các lần tryAcquire sau tính sai. Chỉ tryAcquire được phép ghi.',
    },
    {
      q: 'Hai thread cùng đọc tokens = 1.9 rồi cùng ghi 0.9. Hậu quả là gì? (Chọn 1)',
      options: [
        'Không sao, vì cả hai đều trừ 1 token',
        'Chương trình ném exception',
        'Token bị âm vô hạn',
        'Hai request cùng được cho qua trong khi chỉ còn 0.9 token: vượt hạn mức',
      ],
      answer: 3,
      explain: 'Đó là race condition đọc-ghi: cả hai cùng đọc 1.9, cùng tính 0.9 và cùng ghi 0.9, nên hai request đều đi qua dù chỉ đủ một. Cần synchronized, CAS hoặc Redis Lua để cập nhật nguyên tử.',
    },
  ],
  related: ['api-019', 'api-036', 'api-057'],
  tags: ['rate limiting', 'token bucket', 'thread-safe', 'Retry-After', 'cost', 'fake clock'],
},
{
  id: 'lesson-api-016',
  track: 'api',
  order: 16,
  title: 'Phân trang cursor (keyset pagination): mã hoá Base64, ổn định khi chèn bản ghi mới',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích được vì sao OFFSET/LIMIT chậm ở trang sâu và gây trùng/sót khi có bản ghi mới chèn vào',
    'Hiểu cơ chế cursor (keyset pagination): mã hoá (id, createdAt) thành Base64 opaque, truy vấn "sau mốc này"',
    'Cài được CursorCodec encode/decode Base64 và CursorPager trả items + nextCursor ổn định khi có insert',
    'Biết yêu cầu index (createdAt, id) và các pitfall: tie-breaker, backward pagination, cursor tampering',
  ],
  body: `### Tóm tắt
**Phân trang (pagination)** chia danh sách lớn thành nhiều trang nhỏ để API không trả hàng triệu bản ghi một lần. Hai cách phổ biến: **offset/limit** ("bỏ qua N bản ghi đầu") và **cursor/keyset** ("lấy các bản ghi sau mốc X"). Offset đơn giản nhưng chậm ở trang sâu và **không ổn định** khi dữ liệu thay đổi; cursor khắc phục cả hai nhờ bám theo giá trị mốc thay vì đếm vị trí.

### Thuật ngữ (giải thích lần đầu)
- **Offset**: số bản ghi cần bỏ qua tính từ đầu. Ví dụ đời thường: đọc sách từ trang 101 nghĩa là bỏ qua 100 trang đầu.
- **Cursor (con trỏ vị trí)**: một mốc đánh dấu "tôi đang ở đây". Ví dụ đời thường: cái kẹp sách đánh dấu trang bạn đọc dở, dù ai có rút thêm trang ở trước thì kẹp vẫn chỉ đúng chỗ bạn dở.
- **Keyset pagination**: dùng giá trị của (các) cột đã sắp xếp làm cursor, thay vì đếm vị trí. "Keyset" = tập khoá định vị.
- **Ổn định (stable sort)**: thứ tự sắp xếp không đổi khi có phần tử bằng nhau; thường đạt bằng cách thêm cột duy nhất (như {{id}}) làm tiêu chí phụ.
- **Base64**: cách mã hoá dữ liệu nhị phân/chuỗi thành chuỗi ký tự an toàn để đặt trong URL; không phải mã hoá bí mật.
- **Opaque (đối xứng với trong suốt)**: client không cần hiểu cấu trúc bên trong cursor, chỉ truyền y nguyên cho request sau.

### Vì sao cần: offset chậm và sai khi dữ liệu thay đổi
**Offset chậm ở trang sâu:** {{SELECT * FROM orders ORDER BY created_at DESC LIMIT 20 OFFSET 100000}} buộc DB vẫn phải duyệt và bỏ qua 100.000 dòng đầu rồi mới lấy 20 dòng. Trang càng sâu càng chậm (O(offset + limit)).

**Offset trùng/sót khi có chèn/xoá:** Bạn đang xem trang 1 (bản ghi A, B). Trước khi bạn sang trang 2 (OFFSET 2), có bản ghi mới X được chèn lên đầu. Danh sách giờ là X, A, B. Trang 2 với OFFSET 2 sẽ trả B lần nữa (trùng), còn nếu có bản ghi bị xoá bạn có thể bị sót. Đây là lỗi rất hay gặp ở feed/thông báo realtime.

| | Offset/limit | Cursor/keyset |
|---|---|---|
| Cú pháp | {{?page=5001}} hoặc {{?offset=100000&limit=20}} | {{?cursor=abc&limit=20}} |
| Trang sâu | Chậm (quét bỏ offset dòng) | Nhanh đều (đi thẳng tới mốc nhờ index) |
| Chèn/xoá giữa chừng | Dễ trùng/sót | **Không trùng, không sót** (bám theo mốc) |
| Nhảy tới trang N tuỳ ý | Được | Không trực tiếp (chỉ đi tiếp/lùi) |
| Triển khai | Đơn giản | Cần sort ổn định + mã hoá cursor |

### Hoạt động thế nào: cursor mã hoá (createdAt, id)
Chọn cột sắp xếp có thứ tự ổn định, ví dụ {{(createdAt DESC, id DESC)}} (id làm tiêu chí phụ để phá vỡ trường hợp cùng thời gian). Trang đầu:
- Query: lấy 20 bản ghi mới nhất (không cần WHERE theo cursor).
- {{nextCursor}} = Base64 của "{{createdAt}}|{{id}}" của **bản ghi cuối** trang.

Trang sau, client gửi lại {{cursor}}:
- Giải mã ra {{(t, i)}}.
- Query: {{WHERE (createdAt < t) OR (createdAt = t AND id < i) ORDER BY createdAt DESC, id DESC LIMIT 20}}.
- DB dùng index trên {{(createdAt, id)}} để nhảy thẳng tới mốc, không quét bỏ.

Vì ta bám theo giá trị mốc chứ không đếm vị trí, một bản ghi mới chèn "phía trên" (mới hơn mốc) không làm đổi tập bản ghi "sau mốc". **Không trùng, không sót**.

### Ví dụ cụ thể (Java thuần, mô phỏng)
~~~java
import java.util.*;

class Item {
    final long createdAt; final long id; final String name;
    Item(long createdAt, long id, String name){ this.createdAt=createdAt; this.id=id; this.name=name; }
}

class PageResult { final List<Item> items; final String nextCursor;
    PageResult(List<Item> items, String nextCursor){ this.items=items; this.nextCursor=nextCursor; } }
~~~

**Minh hoạ không trùng/sót:** trang 1 trả [A, B], cursor trỏ sau B. Có bản ghi X mới chèn lên đầu danh sách. Trang 2 hỏi "sau B" → vẫn trả [C, D], không lặp A/B và không sót C/D, dù X chen ngang.

### Mã hoá cursor: Base64 của "createdAt|id"
Cursor chứa dữ liệu không nhạy cảm (chỉ vị trí), nhưng nên **opaque** (client không parse) để dễ thay đổi format sau này. Cách phổ biến:
1. Tạo chuỗi raw: "{{createdAt}}|{{id}}" (dùng dấu {{|}} phân cách, không xuất hiện trong số).
2. Encode Base64 (URL-safe, không padding): {{Base64.getUrlEncoder().withoutPadding().encodeToString(raw.getBytes(StandardCharsets.UTF_8))}}.
3. Decode: Base64 decode → split {{|}} → parse long.

**Validate khi decode:** nếu cursor null/rỗng → trang đầu; nếu Base64 sai, split không ra 2 phần, parse long lỗi → ném {{IllegalArgumentException}} (trả 400 Bad Request).

~~~flow
title: Sinh cursor opaque rồi giải mã và validate khi dùng lại
dir: TB
last((Bản ghi cuối trang)) -> raw[Chuỗi raw là createdAt nối id]
raw -> enc[Base64 URL-safe, bỏ padding]
enc -> cur((Cursor opaque gửi cho client))
cur -> dec[Client gửi lại, Base64 decode]
dec -> ok{Đúng format gồm 2 số?}
ok -> bad[400 Bad Request]: sai
ok -> q[Query mốc nhỏ hơn, LIMIT theo size]: đúng
q -> nxt[nextCursor khi trang đầy, ngược lại null]
~~~
Ý chính: cursor chỉ là vị trí đã mã hoá; decode sai định dạng thì dừng ở 400, đúng thì mới truy vấn theo mốc.

### Cài CursorPager trong Java thuần
~~~java
class CursorPager {
    static PageResult page(List<Item> sortedData, String cursor, int size) {
        long ct = Long.MAX_VALUE, ci = Long.MAX_VALUE; // trang đầu: không chặn
        if (cursor != null && !cursor.isEmpty()) {
            String dec = new String(Base64.getUrlDecoder().decode(cursor));
            String[] p = dec.split("[|]");
            ct = Long.parseLong(p[0]); ci = Long.parseLong(p[1]);
        }
        List<Item> out = new ArrayList<>();
        for (Item it : sortedData) { // sortedData: DESC (createdAt,id)
            boolean after = (it.createdAt < ct) || (it.createdAt == ct && it.id < ci);
            if (after) { out.add(it); if (out.size() == size) break; }
        }
        String next = null;
        if (out.size() == size) {
            Item last = out.get(out.size() - 1);
            next = Base64.getUrlEncoder().withoutPadding()
                    .encodeToString((last.createdAt + "|" + last.id).getBytes());
        }
        return new PageResult(out, next);
    }
}
~~~

**Điểm mấu chốt:** điều kiện "đứng sau mốc" theo thứ tự giảm dần là {{createdAt < ct || (createdAt == ct && id < ci)}}. Trang đầu coi mốc là vô cực. {{nextCursor}} chỉ đặt khi trang đầy ({{items.size() == size}}); trang cuối trả {{null}} để client biết dừng.

### Yêu cầu index
Truy vấn cursor cần index kép: {{CREATE INDEX idx_orders_created_at_id ON orders (created_at DESC, id DESC)}}. Không có index thì DB vẫn phải sort toàn bộ bảng → mất lợi thế tốc độ.

### Lỗi hay gặp
- **Sort không ổn định**: chỉ {{ORDER BY createdAt}} mà nhiều bản ghi cùng {{createdAt}} → thứ tự giữa chúng không xác định, cursor có thể bỏ sót/lặp. **Luôn thêm cột duy nhất ({{id}}) làm tie-breaker.**
- **Cursor lộ thông tin nội bộ nhạy cảm**: cursor chỉ là vị trí, nhưng đừng nhét dữ liệu bí mật; có thể ký (HMAC) nếu sợ client sửa cursor để dò dữ liệu.
- **Dùng offset cho feed vô hạn**: feed thêm liên tục + người dùng cuộn sâu → vừa chậm vừa trùng. Feed/notification gần như luôn nên dùng cursor.
- **Quên index (createdAt, id)**: không có index thì truy vấn cursor vẫn quét bảng.
- **Cursor tampering**: client sửa cursor để xem dữ liệu không được phép → validate format, giới hạn range.
- **Backward pagination**: hỗ trợ "previous" cần cursor ngược (first item của trang hiện tại) và query ngược.
- **Luôn trả nextCursor kể cả trang cuối**: làm client lặp vô hạn. Kiểm tra {{out.size() == size}}.

### Ví dụ đời thực
API danh sách đơn hàng ngân hàng: client gọi {{GET /orders?cursor=...&limit=20}}. Server decode cursor, query WHERE (created_at, id) < (cursor values) với index, trả 20 đơn hàng mới nhất sau cursor đó, kèm nextCursor. Khi có đơn hàng mới chèn vào, trang kế tiếp không bị lệch. Header {{Link: <...>; rel="next"}} cho client tự động load trang sau.

### Trả lời mẫu khi phỏng vấn
"Em dùng cursor pagination cho API list lớn. Cursor chứa id + createdAt mã hoá Base64, opaque với client. Query dùng WHERE (createdAt, id) < (cursor) ORDER BY ... LIMIT pageSize, với index phù hợp. Ổn định khi có insert mới, nhanh cho trang sâu. Trade-off: không nhảy đến trang N, cần index. Offset chỉ dùng cho admin/small dataset."

### Liên hệ phỏng vấn
Interviewer hay hỏi: offset vs cursor, xử lý duplicate timestamp (tie-breaker id), index cần thiết, ổn định khi insert, backward pagination, cursor tampering, khi nào vẫn dùng offset. Nêu được ví dụ "chèn bản ghi mới giữa hai lần tải trang" là cộng điểm thực tế.

> **Senior tip:** Trả {{nextCursor: null}} (hoặc bỏ field) ở trang cuối để client biết dừng, tránh vòng lặp vô hạn. Với dữ liệu cho phép "nhảy trang" (bảng quản trị), có thể dùng offset nhưng vẫn nên đặt trần offset tối đa; với API public/volume lớn, cursor gần như luôn là lựa chọn đúng.`,
  exercises: [
    {
      title: 'CursorCodec + CursorPager: mã hoá cursor Base64 và phân trang không trùng không sót',
      prompt: `Viết hai class dùng **đồng hồ không cần**, chỉ xử lý chuỗi và danh sách trong bộ nhớ. Không I/O, không Thread.sleep.

1) {{class CursorCodec}}
- {{static String encode(long id, long createdAt)}}: trả Base64 URL-safe (không padding) của chuỗi {{"id|createdAt"}}.
- {{static long[] decode(String cursor)}}: trả mảng long 2 phần tử [id, createdAt]. Cursor null/rỗng/sai format/Base64 hỏng/split không ra 2 phần/parse long lỗi → ném {{IllegalArgumentException}}.

2) {{class CursorPager}}
- {{static PageResult page(List<Item> sortedData, String cursor, int size)}}
- {{Item}} có sẵn: {{final long createdAt; final long id; final String name;}} và constructor {{Item(long createdAt, long id, String name)}}.
- {{PageResult}} có sẵn: {{final List<Item> items; final String nextCursor;}} và constructor {{PageResult(List<Item> items, String nextCursor)}}.
- {{sortedData}} đã sắp xếp **giảm dần** theo {{(createdAt, id)}} (mới nhất trước). Danh sách này có thể được thêm phần tử mới ở đầu giữa các lần gọi {{page}} (mô phỏng dữ liệu mới chèn vào).
- {{cursor == null}} hoặc rỗng: trả trang đầu tiên (tối đa {{size}} phần tử đầu danh sách).
- Ngược lại: giải mã cursor và trả tối đa {{size}} phần tử **đứng sau** mốc đó theo đúng thứ tự giảm dần.
- {{nextCursor}} là Base64 của {{"id|createdAt"}} của **phần tử cuối** trong {{items}} trả về; nếu không còn phần tử phía sau thì {{nextCursor = null}}.
- Yêu cầu: khi có phần tử mới chèn vào đầu {{sortedData}} giữa trang 1 và trang 2, việc dùng {{nextCursor}} của trang 1 vẫn cho kết quả **không trùng, không sót** so với tập phần tử cũ.`,
      starter: `import java.util.*;

class Item {
    final long createdAt;
    final long id;
    final String name;
    Item(long createdAt, long id, String name) { this.createdAt = createdAt; this.id = id; this.name = name; }
}

class PageResult {
    final List<Item> items;
    final String nextCursor;
    PageResult(List<Item> items, String nextCursor) { this.items = items; this.nextCursor = nextCursor; }
}

class CursorCodec {
    static String encode(long id, long createdAt) {
        throw new UnsupportedOperationException("TODO");
    }
    static long[] decode(String cursor) {
        throw new UnsupportedOperationException("TODO");
    }
}

class CursorPager {
    static PageResult page(List<Item> sortedData, String cursor, int size) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.*;
public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok, String detail) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": " + detail);
    }
    static void check(String name, Runnable r) {
        try { total++; r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static void assertArrayEq(long[] e, long[] a) {
        if (e.length != a.length) throw new AssertionError("len");
        for (int i = 0; i < e.length; i++) if (e[i] != a[i]) throw new AssertionError("idx " + i);
    }
    static void expectThrows(Class<? extends Throwable> t, Runnable r) {
        try { r.run(); }
        catch (Throwable x) { if (t.isInstance(x)) return; throw new AssertionError("wrong: " + x); }
        throw new AssertionError("expected " + t.getSimpleName());
    }
    static String ids(List<Item> items) {
        StringBuilder b = new StringBuilder();
        for (Item it : items) { if (b.length() > 0) b.append(','); b.append(it.id); }
        return b.toString();
    }
    static List<Item> base() {
        List<Item> a = new ArrayList<>();
        a.add(new Item(100, 5, "E")); a.add(new Item(90, 4, "D"));
        a.add(new Item(80, 3, "C")); a.add(new Item(70, 2, "B")); a.add(new Item(60, 1, "A"));
        return a; // DESC by (createdAt,id)
    }
    public static void main(String[] args) {
        // CursorCodec
        check("encode/decode roundtrip", () -> {
            String c = CursorCodec.encode(123L, 1700000000000L);
            long[] d = CursorCodec.decode(c);
            assertArrayEq(new long[]{123L, 1700000000000L}, d);
        });
        check("different values", () -> {
            String c = CursorCodec.encode(999L, 1600000000000L);
            long[] d = CursorCodec.decode(c);
            assertArrayEq(new long[]{999L, 1600000000000L}, d);
        });
        check("invalid base64", () -> {
            expectThrows(IllegalArgumentException.class, () -> CursorCodec.decode("not-base64!!!"));
        });
        check("null cursor", () -> {
            expectThrows(IllegalArgumentException.class, () -> CursorCodec.decode(null));
        });
        check("bad format after decode", () -> {
            expectThrows(IllegalArgumentException.class, () -> CursorCodec.decode(new String(java.util.Base64.getUrlEncoder().encodeToString("onlyonepart".getBytes()))));
        });

        // CursorPager
        check("first page items and nextCursor", () -> {
            PageResult p1 = CursorPager.page(base(), null, 2);
            eq("5,4", ids(p1.items));
            eq(true, p1.nextCursor != null && !p1.nextCursor.isEmpty());
        });
        check("second page using cursor from first", () -> {
            PageResult p1 = CursorPager.page(base(), null, 2);
            PageResult p2 = CursorPager.page(base(), p1.nextCursor, 2);
            eq("3,2", ids(p2.items));
        });
        check("last page returns remaining items and null nextCursor", () -> {
            PageResult p1 = CursorPager.page(base(), null, 2);
            PageResult p2 = CursorPager.page(base(), p1.nextCursor, 2);
            PageResult p3 = CursorPager.page(base(), p2.nextCursor, 2);
            eq("1", ids(p3.items));
            eq(null, p3.nextCursor);
        });
        check("insert at head between page 1 and 2: no dup, no gap", () -> {
            PageResult p1 = CursorPager.page(base(), null, 2);
            List<Item> changed = base();
            changed.add(0, new Item(110, 6, "F")); // new record inserted at head
            PageResult p2b = CursorPager.page(changed, p1.nextCursor, 2); // use old cursor (points after id=4)
            eq("3,2", ids(p2b.items));
        });
        check("size >= total returns all items with null nextCursor", () -> {
            PageResult all = CursorPager.page(base(), null, 10);
            eq("5,4,3,2,1", ids(all.items));
            eq(null, all.nextCursor);
        });
        check("tie-breaker by id when createdAt equal", () -> {
            List<Item> tie = new ArrayList<>();
            tie.add(new Item(100, 9, "X")); tie.add(new Item(100, 8, "Y")); tie.add(new Item(100, 7, "Z"));
            PageResult t1 = CursorPager.page(tie, null, 1);
            PageResult t2 = CursorPager.page(tie, t1.nextCursor, 2);
            eq("9", ids(t1.items));
            eq("8,7", ids(t2.items));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.util.Base64;
import java.nio.charset.StandardCharsets;

class Item {
    final long createdAt;
    final long id;
    final String name;
    Item(long createdAt, long id, String name) { this.createdAt = createdAt; this.id = id; this.name = name; }
}

class PageResult {
    final List<Item> items;
    final String nextCursor;
    PageResult(List<Item> items, String nextCursor) { this.items = items; this.nextCursor = nextCursor; }
}

class CursorCodec {
    static String encode(long id, long createdAt) {
        String raw = id + "|" + createdAt;
        return Base64.getUrlEncoder().withoutPadding().encodeToString(raw.getBytes(StandardCharsets.UTF_8));
    }
    static long[] decode(String cursor) {
        if (cursor == null || cursor.trim().isEmpty()) throw new IllegalArgumentException("null cursor");
        try {
            String raw = new String(Base64.getUrlDecoder().decode(cursor), StandardCharsets.UTF_8);
            String[] parts = raw.split("\\\\|", -1);
            if (parts.length != 2) throw new IllegalArgumentException("bad format");
            long id = Long.parseLong(parts[0]);
            long createdAt = Long.parseLong(parts[1]);
            return new long[]{id, createdAt};
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalArgumentException("invalid cursor", e);
        }
    }
}

class CursorPager {
    static PageResult page(List<Item> sortedData, String cursor, int size) {
        long ct = Long.MAX_VALUE, ci = Long.MAX_VALUE;
        if (cursor != null && !cursor.isEmpty()) {
            long[] decoded = CursorCodec.decode(cursor);
            ct = decoded[1]; // createdAt
            ci = decoded[0]; // id
        }
        List<Item> out = new ArrayList<>();
        for (Item it : sortedData) {
            boolean after = (it.createdAt < ct) || (it.createdAt == ct && it.id < ci);
            if (after) {
                out.add(it);
                if (out.size() == size) break;
            }
        }
        String next = null;
        if (out.size() == size) {
            Item last = out.get(out.size() - 1);
            next = CursorCodec.encode(last.id, last.createdAt);
        }
        return new PageResult(out, next);
    }
}`,
      hints: [
        'Dùng {{Base64.getUrlEncoder().withoutPadding()}} và {{Base64.getUrlDecoder()}}. Chuỗi raw: {{"id|createdAt"}}, split bằng {{"\\\\|"}} (trong Java string cần escape dấu | cho regex).',
        'Phần tử "đứng sau" mốc (ct, ci) theo thứ tự giảm dần (createdAt, id) khi {{createdAt < ct || (createdAt == ct && id < ci)}}. Trang đầu thì coi mốc là vô cực để lấy từ đầu.',
        'Chỉ đặt {{nextCursor}} khi trang đầy ({{items.size() == size}}); trang cuối trả {{null}}.',
      ],
      explain: `### Cursor là "cái kẹp sách"
Cursor bám theo **giá trị (createdAt, id)** thay vì **vị trí (offset)**. Khi có phần tử mới chèn vào đầu danh sách, các phần tử cũ vẫn giữ nguyên giá trị (createdAt, id), nên điều kiện "sau mốc" vẫn chọn đúng tập phần tử kế tiếp: **không trùng, không sót**.

### Hai điểm dễ sai
1. **Quên tie-breaker {{id}}** khi {{createdAt}} bằng nhau: phần tử cùng mốc thời gian bị lặp/bỏ sót. Luôn sort và so sánh theo cặp {{(createdAt, id)}}.
2. **Luôn trả {{nextCursor}} kể cả trang cuối**: làm client lặp vô hạn. Kiểm tra {{out.size() == size}} là cách đơn giản (chấp nhận một lần gọi thừa ở biên); cách chặt hơn là lấy thêm 1 phần tử để biết còn hay không.

### Tại sao decode trả long[] {id, createdAt} chứ không phải object
Bài tập đơn giản hoá: chỉ cần 2 số. Production có thể dùng record {{Cursor(long id, long createdAt)}}.

### Ở API thật
Thay vì duyệt list trong bộ nhớ, ta đưa điều kiện "sau mốc" vào câu SQL với index {{(createdAt DESC, id DESC)}} để DB nhảy thẳng tới mốc.`,
    },
  ],
  check: [
    {
      q: 'Vì sao {{SELECT ... LIMIT 20 OFFSET 100000}} thường chậm hơn nhiều so với truy vấn dùng cursor ở trang tương đương? (Chọn 1)',
      options: [
        'Vì LIMIT không hoạt động khi có OFFSET',
        'Vì DB vẫn phải duyệt/bỏ qua 100000 dòng trước khi lấy 20 dòng, trong khi cursor dùng mốc + index để đi thẳng tới vị trí',
        'Vì cursor không cần ORDER BY',
        'Vì OFFSET bắt buộc trả về toàn bộ bảng',
      ],
      answer: 1,
      explain: 'Offset không "nhảy cóc": DB phải thực hiện công việc tạo ra 100000 dòng đầu rồi loại bỏ. Cursor/keyset đặt điều kiện WHERE (createdAt, id) < (t, i) khớp index, nên chỉ đọc vùng cần thiết. Trang càng sâu, offset càng chậm tuyến tính; cursor gần như đều.',
    },
    {
      q: 'Người dùng đang xem trang 1 (offset) của feed. Trước khi họ tải trang 2, một bài viết mới được đăng lên đầu feed. Hệ quả thường gặp là gì? (Chọn 1)',
      options: [
        'Trang 2 trả đúng như cũ, không ảnh hưởng',
        'Trang 2 có thể lặp lại một mục đã thấy ở trang 1 và/hoặc bỏ sót một mục (do các phần tử bị đẩy dịch)',
        'Server tự động chuyển sang cursor',
        'Trang 1 bị xoá khỏi DB',
      ],
      answer: 1,
      explain: 'Offset đếm theo vị trí: chèn 1 phần tử lên đầu làm mọi phần tử cũ dịch xuống 1 bậc. Trang 2 (bỏ qua N) giờ bỏ qua cả phần tử mới, nên phần tử cuối trang 1 cũ rơi vào trang 2 (trùng) và chuỗi bị lệch. Cursor bám theo giá trị mốc nên không bị hiệu ứng này.',
    },
    {
      q: 'Khi thiết kế cursor cho danh sách sắp xếp theo {{createdAt DESC}}, vì sao nên thêm {{id}} làm tiêu chí phụ (ORDER BY createdAt DESC, id DESC)? (Chọn 1)',
      options: [
        'Để truy vấn trông phức tạp hơn',
        'Để sort ổn định khi nhiều bản ghi cùng createdAt, tránh bỏ sót/lặp phần tử có cùng mốc thời gian',
        'Vì Base64 chỉ mã hoá được số nguyên',
        'Vì index không hoạt động trên cột thời gian',
      ],
      answer: 1,
      explain: 'Nếu chỉ sort theo {{createdAt}} và nhiều bản ghi cùng giá trị, thứ tự tương đối giữa chúng không xác định giữa các truy vấn; cursor đặt tại một mốc thời gian đó có thể bỏ sót hoặc lặp các bản ghi "đồng hạng". Thêm {{id}} (duy nhất) làm tie-breaker tạo thứ tự toàn phần, ổn định, và cursor {{(createdAt, id)}} định vị chính xác.',
    },
    {
      q: 'Khi nào offset/limit vẫn là lựa chọn chấp nhận được so với cursor? (Chọn 1)',
      options: [
        'Khi làm feed mạng xã hội vô hạn cho hàng triệu người dùng',
        'Khi cần "nhảy tới trang 50" trong màn hình quản trị, tập dữ liệu nhỏ/ít biến động và trang sâu hiếm',
        'Khi dữ liệu thay đổi liên tục từng giây',
        'Offset luôn tốt hơn cursor trong mọi trường hợp',
      ],
      answer: 1,
      explain: 'Offset cho phép nhảy trang tuỳ ý và triển khai đơn giản, phù hợp màn hình admin nội bộ với dữ liệu tương đối ổn định, ít bản ghi, không cuộn sâu vô hạn. Với feed realtime, API public volume lớn, hoặc dữ liệu biến động, cursor tránh được cả vấn đề hiệu năng trang sâu lẫn trùng/sót khi chèn/xoá.',
    },
  ],
  related: ['api-001', 'api-014', 'api-015'],
  tags: ['pagination', 'cursor', 'keyset', 'offset', 'REST', 'performance'],
},
{
  id: 'lesson-api-017',
  track: 'api',
  order: 17,
  title: 'Giới hạn tốc độ theo gói dịch vụ: token bucket cho từng khách hàng',
  level: 'senior',
  minutes: 40,
  goals: [
    'Giải thích vì sao phải giới hạn theo API key/tenant thay vì chia sẻ một hạn mức theo IP công cộng',
    'Hiểu token bucket theo từng cấp độ gói (free/pro/enterprise): mỗi khách hàng một xô token riêng, dung lượng và tốc độ nạp khác nhau',
    'Cài được TokenBucket có trọng số cost và TieredRateLimiter quản lý nhiều khách hàng độc lập, an toàn đa luồng',
    'Biết trả header X-RateLimit-* và Retry-After, và xử lý request nặng hơn dung lượng xô',
  ],
  body: `### Tóm tắt
**Rate limiting theo khách hàng** trả lời câu hỏi: "Mỗi khách hàng được gọi API này bao nhiêu lần mỗi giây?". Nếu chỉ có một hạn mức chung theo IP, nhiều nhân viên một công ty đi qua cùng một IP công cộng (NAT/proxy) sẽ chia sẻ sai hạn mức — toàn bộ công ty bị chặn vì một người gửi quá nhiều. Token bucket theo từng khách hàng giải quyết: mỗi API key/tenant giữ một **xô token riêng**, dung lượng và tốc độ nạp tùy gói dịch vụ (free/pro/enterprise). Request nặng (xuất báo cáo đọc 50 MB) tốn nhiều token hơn request nhẹ (kiểm tra sức khỏe). Khi xô rỗng, server trả **429 Too Many Requests** kèm header **Retry-After** để client biết phải đợi bao lâu.

### Thuật ngữ (giải thích lần đầu)
- **Rate limiting (giới hạn tốc độ)**: trần số request được phép trong một khoảng thời gian. Ví dụ đời thường: quầy tiếp thu chỉ nhận 60 khách mỗi giờ; khách thứ 61 phải đợi giờ sau.
- **Noisy neighbor (kịch lũ lụt của một khách hàng)**: một khách hàng gửi quá nhiều request chiếm hầu hết CPU, kết nối database và RAM, làm chậm hệ thống cho tất cả khách hàng khác.
- **Token bucket (xô token)**: mỗi khách hàng có một xô chứa tối đa {{capacity}} token, được nạp {{refillPerSecond}} token mỗi giây. Mỗi request lấy 1 token (hoặc {{cost}} token với request nặng); xô rỗng thì từ chối.
- **Clock giả (fake clock)**: interface cung cấp **now()** và **advance(ms)** để kiểm soát thời gian trong test, không dùng đồng hồ hệ thống → test chạy nhanh và deterministic (cùng input ra cùng output).
- **Cost (trọng số request)**: request xuất báo cáo có thể tốn 10 token, health check tốn 1 token, để request nặng không mượn hạn mức của request nhẹ.
- **Retry-After**: header số mili-giây client phải đợi cho đến khi xô đủ token.

### Tại sao giới hạn theo khách hàng, không theo IP
Khách hàng đi qua proxy của công ty thì nhiều người dùng chung một IP công cộng. Đếm theo IP khiến 200 nhân viên chia sẻ hạn mức 100 request/phút — cả công ty bị chặn vì một người spam. Đếm theo API key/tenant (đã xác thực) là công bằng và **cô lập**: khách hàng A spam không làm cạn hạn mức của khách hàng B vì mỗi key có xô riêng. Đây cũng là cách chặn **noisy neighbor** trong môi trường đa khách hàng (multi-tenant).

Mô hình gói dịch vụ ví dụ:
- Free: capacity 10, refill 1 token/giây (burst 10, trung bình 1/s).
- Pro: capacity 100, refill 10 token/giây.
- Enterprise: capacity 1000, refill 100 token/giây.

### Cơ chế token bucket chi tiết
Mỗi khách hàng giữ trạng thái: **tokens** (số token hiện có, số thực), **lastRefill** (mốc cập nhật gần nhất, mili-giây), **capacity**, **refillPerSecond**. Khi có request tại **now**:
1. Tính token khả dụng: {{available = min(capacity, tokens + (now - lastRefill) / 1000.0 * refillPerSecond)}}.
2. Nếu **available >= cost**: **tokens = available - cost**, **lastRefill = now**, cho phép.
3. Ngược lại: giữ **tokens = available** (giữ phần lẻ), **lastRefill = now**, từ chối; **Retry-After = ceil((cost - available) / refillPerSecond * 1000)** mili-giây.

~~~flow
title: Mỗi request qua token bucket của một khách hàng
dir: TB
req[Request tới, kèm cost] -> calc[Tính token nạp, clamp ở capacity]
calc -> ok{Token khả dụng đủ cost?}
ok -> allow((Cho qua)): có
allow -> sub[Trừ cost và cập nhật lastRefill]
ok -> deny((429 kèm Retry-After)): không
deny -> keep[Giữ nguyên token lẻ đã nạp dở]
~~~
Phần lẻ được giữ lại nên request đến giữa giây không phải chờ đủ một giây, và Retry-After cho biết đúng số mili-giây còn thiếu.

Hai chi tiết dễ sai:
- **Phải clamp bằng min(capacity, ...)**: nếu không, sau thời gian im lặng token tăng vô hạn → burst khổng lồ lọt qua, phá mục đích bảo vệ.
- **Dùng số thực cho token**: nếu chỉ dùng số nguyên, request đến giữa giây vẫn phải chờ đủ 1 giây, gây chậm không cần thiết; phần lẻ (ví dụ 0.5 token) phải được giữ lại.

### Đồng hồ giả: tại sao không dùng đồng hồ hệ thống
Trong production token bucket dùng đồng hồ hệ thống (đơn điệu, không bị nhảy khi NTP đồng bộ). Nhưng trong test, dùng thời gian thực làm test chậm (phải Thread.sleep chờ nạp), không deterministic (máy nhanh pass, máy chậm fail), và không thể dựng chính xác mốc ranh giới (0ms rồi 500ms). Giải pháp: truyền **Clock interface** vào constructor. Test tạo **FakeClock** và dịch thời gian tùy ý; test chạy trong mili-giây, kết quả hoàn toàn deterministic.

### Nhiều khách hàng độc lập: TieredRateLimiter
Mỗi khách hàng (API key/tenant) có một bucket riêng. Dùng **ConcurrentHashMap<String, TokenBucket>**:
**bucket = buckets.computeIfAbsent(clientId, k -> new TokenBucket(capacity, refill))**.
**computeIfAbsent** đảm bảo mỗi key chỉ tạo **một** bucket (nguyên tử). Cập nhật bucket là "đọc tokens & lastRefill, tính, ghi lại" — hai thread cùng làm không đồng bộ sẽ vượt hạn mức (cả hai đọc 1.9, cùng ghi 0.9). Cách sửa: **synchronized** trên các method cập nhật bucket (vùng critical rất ngắn, không I/O). Với hệ thống nhiều instance, bucket phải đặt ở nơi dùng chung (Redis với Lua script đọc-tính-ghi nguyên tử) hoặc API gateway, nếu không 6 instance sẽ khiến hạn mức thực tế gấp 6 lần.

### Cost: không phải request nào cũng bằng nhau
**GET /health** nhẹ, **POST /reports** nặng (chạy 3 giây, đọc 50 MB). Nếu đều tốn 1 token, client gửi toàn request nặng vẫn đúng hạn mức mà làm backend quá tải. **tryAcquire(now, cost)** với **cost > 0**; nếu **cost > capacity** thì **không bao giờ** đủ token → trả false ngay và **Retry-After = Long.MAX_VALUE**. Các hệ thống muốn cho phép mượn token (token âm) để chèn request nặng vào khoảng trống thì chỉ dùng khi thật sự muốn giới hạn tổng tải, vì request nhẹ có thể bị chặn lâu.

### Header trả về
- **X-RateLimit-Limit**: capacity của gói khách hàng.
- **X-RateLimit-Remaining**: token còn lại sau request này.
- **X-RateLimit-Reset**: mili-giây cho đến khi xô đầy lại (hoặc giá trị Retry-After).
- **Retry-After**: số mili-giây chờ khi nhận 429 (bắt buộc).

### Ví dụ đời thực
Gateway của SaaS báo cáo: tenant Free capacity 10, refill 1/s. Lúc 10:00:00 tenant A gửi 50 request trong 1 giây: 10 request đầu pass (xô đầy burst), 40 request sau nhận 429 kèm **Retry-After: 1000** (1 giây). Sau 1 giây xô nạp 1 token, request tiếp theo pass. Header **X-RateLimit-Remaining** giúp client tự điều tiết trước khi bị chặn, thay vì gửi mù và nhận 429 lặp lại (retry storm).

### Trả lời mẫu khi phỏng vấn
Em triển khai token bucket theo từng khách hàng: mỗi API key/tenant một xô với capacity và refill rate tùy gói (free/pro/enterprise), dùng số thực cho token và clamp theo capacity để không burst vô hạn sau thời gian im lặng. Request nặng có cost cao hơn; nếu cost vượt capacity thì từ chối ngay kèm Retry-After. Test dùng đồng hồ giả để deterministic. Bộ đếm đặt trong ConcurrentHashMap, synchronized trên mỗi bucket; nhiều instance thì dùng Redis Lua script hoặc gateway để nguyên tử. Trả header X-RateLimit-* và Retry-After. Điều này chặn noisy neighbor và bảo vệ backend mà không chặn sai IP công cộng.

### Liên hệ phỏng vấn
- Hai client cùng gọi với key mới tại cùng một mili-giây, làm sao đảm bảo không vượt hạn mức?
- Request nặng có cost = 10 nhưng capacity của gói free chỉ 3, xử lý thế nào?
- Hệ thống chạy 6 instance sau load balancer, mỗi instance một bộ đếm trong JVM, sai sót ở đâu và sửa thế nào?
- Client nhận 429 lại cứ retry ngay lập tức, hậu quả và cách phòng chống là gì?

> **Senior tip:** Rate limit không phải chỉ chặn kẻ xấu; nó phải công bằng với khách hàng tốt. Luôn trả Retry-After kèm 429, theo dõi tỷ lệ request bị chặn theo mỗi API key (để phân biệt bot với khách hàng tốt bị oan), và cấp hạn mức theo gói dịch vụ chứ không theo IP công cộng. Một chi tiết ít người nói: nếu client SDK tự động retry mà không tôn trọng Retry-After, nó sẽ tạo retry storm nặng hơn chính sự cố ban đầu — nên tài liệu SDK phải ghi rõ chỉ retry sau Retry-After, và chỉ retry các request idempotent.`,
  exercises: [
    {
      title: 'TokenBucket theo cấp độ gói: mỗi khách hàng một xô, cost và đồng hồ giả',
      prompt: `Viết hai class dùng đồng hồ truyền vào (nowMillis, mili-giây), không dùng đồng hồ hệ thống, không Thread.sleep, không I/O. Tất cả method public an toàn khi nhiều thread gọi cùng lúc.

1) class TokenBucket
- Constructor TokenBucket(double capacity, double refillPerSecond): capacity > 0, refillPerSecond > 0 (ngược lại ném IllegalArgumentException), xô bắt đầu đầy. Lần gọi đầu tiên với nowMillis = T0 lấy mốc T0.
- synchronized boolean tryAcquire(long nowMillis): lấy 1 token.
- synchronized boolean tryAcquire(long nowMillis, double cost): cost > 0 (ngược lại ném IllegalArgumentException). Nạp bù token tới nowMillis (tối đa capacity). Nếu token khả dụng >= cost: trừ cost, cập nhật mốc, trả true. Ngược lại: giữ phần token khả dụng (không trừ), trả false.
- synchronized long retryAfterMillis(long nowMillis, double cost): cost > 0 (ngược lại ném IllegalArgumentException). Trả 0 nếu đủ token; nếu cost > capacity trả Long.MAX_VALUE; ngược lại trả mili-giây chờ tối thiểu làm tròn lên (ceil). Không được thay đổi trạng thái.
- synchronized double availableTokens(long nowMillis): số token khả dụng tại nowMillis, không thay đổi trạng thái.

2) class TieredRateLimiter
- Constructor TieredRateLimiter().
- void registerClient(String clientId, double capacity, double refillPerSecond): đăng ký khách hàng với hạn mức riêng. clientId null hoặc rỗng/toàn khoảng trắng → ném IllegalArgumentException. Đăng ký lại cùng clientId ghi đè cấp độ (tạo xô mới đầy).
- boolean tryAcquire(String clientId, long nowMillis, double cost): khách hàng chưa đăng ký → ném IllegalArgumentException. Mỗi khách hàng có TokenBucket riêng; trả kết quả của bucket.tryAcquire(nowMillis, cost).
- long retryAfterMillis(String clientId, long nowMillis, double cost): khách hàng chưa đăng ký → ném IllegalArgumentException. Trả retryAfter của bucket (không đổi trạng thái).
- int clientCount(): số khách hàng đang đăng ký.`,
      starter: `import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

class TokenBucket {
    private final double capacity;
    private final double refillPerSecond;

    TokenBucket(double capacity, double refillPerSecond) {
        this.capacity = capacity;
        this.refillPerSecond = refillPerSecond;
    }

    boolean tryAcquire(long nowMillis) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean tryAcquire(long nowMillis, double cost) {
        throw new UnsupportedOperationException("TODO");
    }

    long retryAfterMillis(long nowMillis, double cost) {
        throw new UnsupportedOperationException("TODO");
    }

    double availableTokens(long nowMillis) {
        throw new UnsupportedOperationException("TODO");
    }
}

class TieredRateLimiter {
    TieredRateLimiter() {}

    void registerClient(String clientId, double capacity, double refillPerSecond) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean tryAcquire(String clientId, long nowMillis, double cost) {
        throw new UnsupportedOperationException("TODO");
    }

    long retryAfterMillis(String clientId, long nowMillis, double cost) {
        throw new UnsupportedOperationException("TODO");
    }

    int clientCount() {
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
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static void expectThrows(Class<? extends Throwable> type, Runnable r) {
        try { r.run(); }
        catch (Throwable t) {
            if (type.isInstance(t)) return;
            throw new AssertionError("wrong exception: " + t);
        }
        throw new AssertionError("expected " + type.getSimpleName());
    }
    public static void main(String[] args) {
        check("xô ban đầu đầy, burst tới capacity rồi chặn", () -> {
            TokenBucket b = new TokenBucket(5, 1.0);
            eq(true, b.tryAcquire(0));
            eq(true, b.tryAcquire(0));
            eq(true, b.tryAcquire(0));
            eq(true, b.tryAcquire(0));
            eq(true, b.tryAcquire(0));
            eq(false, b.tryAcquire(0));
            eq(1000L, b.retryAfterMillis(0, 1));
            eq(true, b.tryAcquire(1000));
        });
        check("nap bu theo ty le va gui phan le", () -> {
            TokenBucket b = new TokenBucket(3, 2.0);
            eq(true, b.tryAcquire(0));
            eq(true, b.tryAcquire(0));
            eq(true, b.tryAcquire(0));
            eq(false, b.tryAcquire(0));
            eq(500L, b.retryAfterMillis(0, 1));
            eq(true, b.tryAcquire(500));
            eq(3.0, b.availableTokens(60_000));
        });
        check("cost lon hon mot token", () -> {
            TokenBucket b = new TokenBucket(5, 1.0);
            eq(true, b.tryAcquire(0, 4));
            eq(false, b.tryAcquire(0, 2));
            eq(1000L, b.retryAfterMillis(0, 2));
            eq(true, b.tryAcquire(1000, 2));
        });
        check("cost lon hon capacity khong bao giu du", () -> {
            TokenBucket b = new TokenBucket(3, 1.0);
            eq(false, b.tryAcquire(0, 4));
            eq(Long.MAX_VALUE, b.retryAfterMillis(0, 4));
            eq(true, b.tryAcquire(0, 3));
        });
        check("retryAfterMillis khong thay doi trang thai", () -> {
            TokenBucket b = new TokenBucket(2, 1.0);
            eq(true, b.tryAcquire(0));
            eq(true, b.tryAcquire(0));
            eq(500L, b.retryAfterMillis(500, 1));
            eq(500L, b.retryAfterMillis(500, 1));
            eq(false, b.tryAcquire(500));
            eq(true, b.tryAcquire(1000));
        });
        check("nhieu client doc lap, dang ky sai nem ngoai le", () -> {
            TieredRateLimiter rl = new TieredRateLimiter();
            rl.registerClient("free", 2, 1.0);
            rl.registerClient("pro", 10, 5.0);
            eq(true, rl.tryAcquire("free", 0, 1.0));
            eq(true, rl.tryAcquire("free", 0, 1.0));
            eq(false, rl.tryAcquire("free", 0, 1.0));
            eq(true, rl.tryAcquire("pro", 0, 1.0));
            eq(2, rl.clientCount());
            expectThrows(IllegalArgumentException.class, () -> rl.tryAcquire("unknown", 0, 1));
            expectThrows(IllegalArgumentException.class, () -> rl.registerClient("", 1, 1));
        });
        check("20 cung luc cung key: dung 6 request duoc phep", () -> {
            TokenBucket b = new TokenBucket(6, 1.0);
            int n = 20;
            java.util.concurrent.ExecutorService pool = java.util.concurrent.Executors.newFixedThreadPool(n);
            java.util.concurrent.CountDownLatch start = new java.util.concurrent.CountDownLatch(1);
            List<java.util.concurrent.Future<Boolean>> futures = new ArrayList<>();
            try {
                for (int i = 0; i < n; i++) {
                    futures.add(pool.submit(() -> {
                        start.await();
                        return b.tryAcquire(0);
                    }));
                }
                start.countDown();
                int allowed = 0;
                for (java.util.concurrent.Future<Boolean> f : futures) if (f.get(5, java.util.concurrent.TimeUnit.SECONDS)) allowed++;
                eq(6, allowed);
                eq(false, b.tryAcquire(0));
            } catch (Exception e) {
                throw new AssertionError(e);
            } finally {
                pool.shutdownNow();
            }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `class TokenBucket {
    private final double capacity;
    private final double refillPerSecond;
    private double tokens;
    private long lastMillis;
    private boolean anchored;

    TokenBucket(double capacity, double refillPerSecond) {
        if (capacity <= 0) throw new IllegalArgumentException("capacity must be > 0");
        if (refillPerSecond <= 0) throw new IllegalArgumentException("refillPerSecond must be > 0");
        this.capacity = capacity;
        this.refillPerSecond = refillPerSecond;
        this.tokens = capacity;
    }

    private double tokensAt(long nowMillis) {
        if (!anchored) return tokens;
        if (nowMillis <= lastMillis) return tokens;
        double refilled = tokens + (nowMillis - lastMillis) / 1000.0 * refillPerSecond;
        return refilled > capacity ? capacity : refilled;
    }

    private void anchor(long nowMillis) {
        if (!anchored || nowMillis > lastMillis) {
            lastMillis = nowMillis;
            anchored = true;
        }
    }

    synchronized boolean tryAcquire(long nowMillis) {
        return tryAcquire(nowMillis, 1.0);
    }

    synchronized boolean tryAcquire(long nowMillis, double cost) {
        if (cost <= 0) throw new IllegalArgumentException("cost must be > 0");
        double available = tokensAt(nowMillis);
        anchor(nowMillis);
        tokens = available;
        if (available >= cost) {
            tokens = available - cost;
            return true;
        }
        return false;
    }

    synchronized long retryAfterMillis(long nowMillis, double cost) {
        if (cost <= 0) throw new IllegalArgumentException("cost must be > 0");
        double available = tokensAt(nowMillis);
        if (available >= cost) return 0;
        if (cost > capacity) return Long.MAX_VALUE;
        double missing = cost - available;
        return (long) Math.ceil(missing / refillPerSecond * 1000.0);
    }

    synchronized double availableTokens(long nowMillis) {
        return tokensAt(nowMillis);
    }
}

class TieredRateLimiter {
    private final ConcurrentHashMap<String, TokenBucket> buckets = new ConcurrentHashMap<>();

    TieredRateLimiter() {}

    void registerClient(String clientId, double capacity, double refillPerSecond) {
        if (clientId == null || clientId.isBlank()) throw new IllegalArgumentException("clientId is required");
        buckets.put(clientId, new TokenBucket(capacity, refillPerSecond));
    }

    boolean tryAcquire(String clientId, long nowMillis, double cost) {
        TokenBucket bucket = buckets.get(clientId);
        if (bucket == null) throw new IllegalArgumentException("unknown client: " + clientId);
        return bucket.tryAcquire(nowMillis, cost);
    }

    long retryAfterMillis(String clientId, long nowMillis, double cost) {
        TokenBucket bucket = buckets.get(clientId);
        if (bucket == null) throw new IllegalArgumentException("unknown client: " + clientId);
        return bucket.retryAfterMillis(nowMillis, cost);
    }

    int clientCount() {
        return buckets.size();
    }
}`,
      hints: [
        'Tách hàm tokensAt(nowMillis) (thuần, chỉ tính) dùng chung cho tryAcquire, retryAfterMillis và availableTokens; chỉ tryAcquire mới ghi trạng thái tokens/lastMillis.',
        'Neo mốc (anchored) ở lần gọi đầu tiên; đồng hồ không được lùi (nowMillis <= lastMillis thì không nạp thêm).',
        'TieredRateLimiter dùng ConcurrentHashMap để mỗi clientId có đúng một TokenBucket; bucket riêng dùng synchronized vì vùng cập nhật chỉ có vài phép toán số học.',
      ],
      explain: `### Công thức và hai cái bẫy
Số token tại một thời điểm là min(capacity, tokens + delta giây × refillPerSecond). Thiếu clamp thì sau thời gian im lặng token tăng vô hạn; dùng số nguyên thì mất phần lẻ và request đến giữa giây vẫn bị chờ đủ một giây.

### Vì sao retryAfterMillis phải thuần
Nếu hàm xem trước lại ghi lastMillis mà không ghi đúng tokens, một lần gọi để tính header làm mất phần token lẻ; các lần gọi sau tính sai và có thể từ chối oan. Chỉ tryAcquire được phép ghi trạng thái.

### Vì sao synchronized là đủ và giới hạn của nó
Vùng critical chỉ có vài phép toán số, không có I/O, nên giữ lock rất ngắn. Nếu gọi mạng trong lúc giữ lock, mọi request cùng bucket sẽ chờ theo thời gian mạng — lỗi cần tránh. Nhiều instance thì một bucket cục bộ không đủ: cần Redis Lua script hoặc gateway để nguyên tử.

### Test xác định
Truyền nowMillis vào phép kiểm tra chính xác các mốc 0, 500, 1000 ms và kiểm tra phần lẻ 0.5 token. Test đồng thời dùng CountDownLatch để 20 thread cùng bắt đầu tại một mốc: số request được phép phải bằng capacity, không phụ thuộc thứ tự lập lịch.`,
    },
  ],
  check: [
    {
      q: 'Vì sao nên giới hạn theo API key/tenant thay để chia sẻ một hạn mức theo IP công cộng? (Chọn 1)',
      options: [
        'IP công cộng đơn giản và đủ chuẩn cho mọi trường hợp',
        'Nhiều người dùng cùng một công ty đi qua cùng một IP (NAT/proxy), nên hạn mức theo IP chia sẻ sai và chặn cả công ty vì một người',
        'API key dễ bị giả mạo hơn IP',
        'Giới hạn theo IP không cần xác thực khách hàng',
      ],
      answer: 1,
      explain: 'IP công cộng bị nhiều người chia sẻ qua NAT/proxy: hạn mức theo IP chia sẻ sai, toàn bộ công ty bị chặn vì một người spam. API key/tenant đã xác thực nên cô lập từng khách hàng — khách A spam không làm cạn hạn mức của khách B.',
    },
    {
      q: 'Xô capacity = 3, refill = 1 token/giây, đầy tại t = 0. Gửi 4 request tại t = 0, sau đó 1 request nặng cost = 2 tại t = 4 giây. Request nặng được cho qua không? (Chọn 1)',
      options: [
        'Có, vì xô đã nạp lại tối đa 3 token (giới hạn capacity), đủ cho cost 2',
        'Không, vì 4 request đầu đã cạn xô và xô không bao giờ nạp lại',
        'Không, vì cost 2 vượt quá capacity 3',
        'Chỉ được nếu request nặng có Idempotency-Key',
      ],
      answer: 0,
      explain: 'Sau 4 request tại t = 0, tokens = 0. Tại t = 4 giây, nạp bù 4 token nhưng clamp ở capacity = 3, đủ cho cost 2 → cho qua. Cost 2 không vượt capacity nên không phải Long.MAX_VALUE. Xô luôn nạp theo thời gian trôi, không cần request mới.',
    },
    {
      q: 'retryAfterMillis(nowMillis, cost) được gọi nhiều lần liên tiếp mà không gọi tryAcquire giữa các lần. Đặc điểm bắt buộc của method này? (Chọn 1)',
      options: [
        'Phải cập nhật lastMillis để lần sau tính nạp bù đúng',
        'Phải thuần: không được thay đổi trạng thái (tokens/lastMillis), chỉ tính toán và trả thời gian chờ',
        'Phải ném IllegalArgumentException nếu xô đang rỗng',
        'Phải trả Long.MAX_VALUE nếu xô chưa bao giờ được nạp',
      ],
      answer: 1,
      explain: 'Nếu method xem trước lại ghi lastMillis mà không trừ token đúng, phần token lẻ bị mất; các lần tryAcquire sau tính sai và có thể từ chối oan. Chỉ tryAcquire được phép ghi trạng thái. Xô rỗng không phải lý do ném ngoại lệ; xô chưa nạp vẫn có tokens = capacity ban đầu.',
    },
  ],
  related: ['api-019', 'api-036', 'api-057'],
  tags: ['rate limiting', 'token bucket', 'multi-tenant', 'cost', 'Retry-After', 'fake clock'],
},
{
  id: 'lesson-api-018',
  track: 'api',
  order: 18,
  title: 'Phân trang hai chiều: next và prev cursor, ổn định khi chèn bản ghi mới',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích được phân trang hai chiều (trang trước / trang sau) bằng cursor và tại sao ổn định khi chèn bản ghi mới',
    'Hiểu mã hoá cursor Base64 của cặp (id, createdAt), opaque với client',
    'Cài được CursorCodec encode/decode và CursorPager trả items, nextCursor, prevCursor',
    'Biết yêu cầu index (createdAt, id) và các pitfall: tie-breaker, cursor tampering, ranh giới trang',
  ],
  body: `### Tóm tắt
**Phân trang hai chiều** cho UI danh sách (nút "Trang trước" / "Trang sau") dùng **cursor** (con trỏ vị trí) thay vì offset. Cursor mã hoá cặp {{(id, createdAt)}} thành chuỗi Base64 opaque — client không cần hiểu cấu trúc bên trong, chỉ truyền y nguyên ngược lại. Mỗi trang trả cả {{nextCursor}} (tiếp tục sang trang cũ hơn) và {{prevCursor}} (lùi về trang mới hơn). Vì cursor bám theo **giá trị mốc** chứ không đếm vị trí, chèn bản ghi mới vào đầu hoặc cuối danh sách không làm trang đã tải bị trùng lặp hay bỏ sót.

### Thuật ngữ (giải thích lần đầu)
- **Offset (bỏ qua N bản ghi)**: ví dụ đời thường, đọc sách từ trang 101 nghĩa là bỏ qua 100 trang đầu.
- **Cursor / keyset pagination**: dùng giá trị cột đã sắp xếp làm mốc định vị, thay vì đếm vị trí.
- **Stable sort (sắp xếp ổn định)**: thứ tự không đổi khi có phần tử bằng nhau; đạt bằng cột duy nhất ({{id}}) làm tiêu chí phụ.
- **Base64**: mã hoá chuỗi thành ký tự an toàn trên URL (URL-safe, không padding); **không phải mã hoá bí mật**.
- **Opaque (không trong suốt)**: client coi cursor là hộp đen, không tách ra đọc nội dung.
- **Backward pagination (phân trang lùi)**: lấy trang mới hơn mốc hiện tại, dùng cho nút "Trang trước".

### Vì sao offset không đủ cho danh sách lớn
{{SELECT * FROM orders ORDER BY created_at DESC LIMIT 20 OFFSET 100000}} buộc DB duyệt và bỏ qua 100.000 dòng trước khi lấy 20 dòng — trang càng sâu càng chậm. Thêm vào đó: nếu một đơn hàng mới chèn vào đầu feed trước khi bạn nhấn "trang tiếp", offset 2 sẽ trả lại đơn bạn vừa xem (trùng) và bỏ sót một đơn khác. Cursor khắc phục cả hai.

### Hoạt động hai chiều
Sắp xếp giảm dần theo {{(createdAt, id)}} (mới nhất trước; {{id}} phá empate khi cùng {{createdAt}}).
- **Trang tiếp (next)**: lấy các bản ghi **cũ hơn** mốc: {{createdAt < ct}} hoặc {{createdAt = ct và id < ci}}. {{nextCursor}} = mã hoá của bản ghi cuối trang; null ở trang cuối.
- **Trang trước (prev)**: lấy các bản ghi **mới hơn** mốc: {{createdAt > ct}} hoặc {{createdAt = ct và id > ci}}. {{prevCursor}} = mã hoá của bản ghi cuối trang trước; null nếu không có trang trước.

Cursor là điểm ranh giới riêng: bản ghi đứng đúng tại mốc thuộc về trang vừa qua, nên khi lùi lại thì trang trước trả đầy đủ, còn tiến tiếp từ mốc đó bỏ qua bản ghi ranh giới (đã xem). Đây là cùng hành vi của các cursor phân trang thực tế.

~~~flow
title: Cursor đi tiếp và lùi từ cùng một mốc
dir: TB
cur[Cursor mốc gồm createdAt và id] -> way{Người dùng bấm hướng nào?}
way -> nxt2[Trang tiếp: khóa nhỏ hơn mốc]: Trang sau
way -> prv[Trang trước: khóa lớn hơn mốc]: Trang trước
nxt2 -> pg[Đọc size dòng theo thứ tự giảm dần]
prv -> pg
pg -> edge{Đọc đủ size dòng?}
edge -> nc[Cursor mới cho lần bấm tiếp]: có
edge -> end1((Cursor null, dừng lại)): không
~~~
Id làm tie-breaker khi hai bản ghi cùng createdAt; index trên cặp createdAt, id giúp database nhảy thẳng tới mốc.

### Mã hoá cursor: Base64 của "id|createdAt"
1. Tạo chuỗi raw: {{"id|createdAt"}} (dấu {{|}} phân cách, không xuất hiện trong số).
2. Encode Base64 URL-safe, không padding: **Base64.getUrlEncoder().withoutPadding().encodeToString(...)**.
3. Decode: Base64 decode → tách {{|}} → parse long.
Cursor null/rỗng → trang đầu. Base64 sai, sai định dạng, hoặc parse long lỗi → ném **IllegalArgumentException** (API trả 400 Bad Request).

### Cài CursorPager trong Java thuần
~~~java
class CursorPager {
    static PageResult page(List<Item> sortedData, String cursor, boolean forward, int size) {
        long ct = Long.MAX_VALUE, ci = Long.MAX_VALUE;
        if (cursor != null && !cursor.isEmpty()) {
            long[] d = CursorCodec.decode(cursor);
            ci = d[0]; ct = d[1];
        }
        List<Item> out = new ArrayList<>();
        for (Item it : sortedData) {
            boolean ok = forward
                ? (it.createdAt < ct || (it.createdAt == ct && it.id < ci))
                : (it.createdAt > ct || (it.createdAt == ct && it.id > ci));
            if (ok) { out.add(it); if (out.size() == size) break; }
        }
        String next = null, prev = null;
        if (forward) {
            next = out.size() == size ? encodeLast(out) : null;
            prev = cursor;
        } else {
            next = cursor;
            prev = out.size() == size ? encodeLast(out) : null;
        }
        return new PageResult(out, next, prev);
    }
}
~~~

encodeLast mã hoá khóa (id, createdAt) của phần tử cuối trong kết quả.

### Yêu cầu index
Truy vấn cursor cần index kép **CREATE INDEX ... ON orders (created_at DESC, id DESC)** để DB nhảy thẳng tới mốc qua index thay vì sort toàn bộ bảng.

### Lỗi hay gặp
- **Quên tie-breaker {{id}}**: nhiều đơn cùng {{createdAt}} → thứ tự không xác định, cursor lặp/bỏ sót.
- **Luôn trả nextCursor kể cả trang cuối**: làm client lặp vô hạn. Kiểm tra **out.size() == size**.
- **prevCursor null ở trang đầu**: nút "Trang trước" phải ẩn.
- **Cursor tampering**: client sửa cursor để dò dữ liệu → validate format, giới hạn phạm vi; có thể ký HMAC nếu cần.
- **Dùng offset cho feed vô hạn**: vừa chậm vừa trùng/sót khi có bài mới.

### Ví dụ đời thực
API danh sách đơn hàng ngân hàng: **GET /orders?cursor=...&limit=20&dir=next**. Server decode cursor, query WHERE (created_at, id) < (mốc) ORDER BY ... LIMIT 20 với index, trả đơn hàng kèm nextCursor/prevCursor. Chèn đơn mới vào đầu giữa hai lần tải: dùng nextCursor của trang 1 vẫn lấy đúng trang 2 cũ, không trùng đơn đã xem, không sót đơn mới (đơn mới chỉ xuất hiện khi làm mới trang 1).

### Trả lời mẫu khi phỏng vấn
Em dùng cursor hai chiều cho danh sách lớn: cursor Base64 của (id, createdAt), opaque với client. Trang tiếp lấy items cũ hơn mốc, trang trước lấy items mới hơn; nextCursor/prevCursor mã hoá phần tử cuối/đầu trang, null ở ranh giới. Query dùng index (createdAt DESC, id DESC). Ưu điểm: không trùng, không sót khi chèn mới, nhanh cho trang sâu. Trade-off: không nhảy đến trang N, và cursor là điểm ranh giới riêng (bản ghi ở mốc không bị lặp lại hai trang liền kề). Offset chỉ dùng cho màn hình admin với dữ liệu nhỏ, ít thay đổi.

### Liên hệ phỏng vấn
- Cursor Base64 có an toàn không? Client có thể giải mã và sửa id?
- Hai đơn hàng cùng createdAt, cursor phân biệt được không?
- Phân trang lùi (prevCursor) khi có đơn mới chèn vào đầu danh sách thì sao?
- Khi nào vẫn chọn offset/limit thay cho cursor?

> **Senior tip:** Cursor không mã hoá bí mật (chỉ là Base64), đừng để nhúng dữ liệu nhạy cảm vào trong; nếu sợ client sửa cursor để dò dữ liệu trái phép, hãy ký HMAC trên cursor và kiểm tra chữ ký khi decode. Một quy ước thực tế: trả **nextCursor: null** (hoặc bỏ field) ở trang cuối để client dừng vòng lặp, và kèm header **Link: <url>; rel="next"** để client tự động tải trang sau. Với dữ liệu cần nhảy trang (quản trị), giữ offset nhưng đặt trần tối đa (ví dụ OFFSET không quá 10.000).`,
  exercises: [
    {
      title: 'CursorCodec + CursorPager hai chiều: encode/decode Base64, prev và next cursor',
      prompt: `Viết hai class, chỉ xử lý chuỗi và danh sách trong bộ nhớ, không I/O, không Thread.sleep.

1) class CursorCodec
- static String encode(long id, long createdAt): Base64 URL-safe (không padding) của chuỗi "id|createdAt".
- static long[] decode(String cursor): trả mảng long 2 phần tử [id, createdAt]. Cursor null/rỗng/Base64 hỏng/không tách ra 2 phần/parse long lỗi → ném IllegalArgumentException.

2) class CursorPager
- static PageResult page(List<Item> sortedData, String cursor, boolean forward, int size)
- Item có sẵn: final long createdAt; final long id; final String name; và constructor Item(long createdAt, long id, String name).
- PageResult có sẵn: final List<Item> items; final String nextCursor; final String prevCursor; và constructor PageResult(List<Item> items, String nextCursor, String prevCursor).
- sortedData đã sắp xếp giảm dần theo (createdAt, id). Có thể thêm phần tử mới ở đầu giữa các lần gọi.
- cursor null/rỗng: vị trí đầu danh sách (mốc mới nhất).
- forward = true: trả tối đa size phần tử cũ hơn mốc (createdAt < ct, hoặc = ct và id < ci). nextCursor = mã hoá phần tử cuối nếu trang đầy (còn phần tử nữa), ngược lại null. prevCursor = cursor (trở về trang trước); cursor null thì prevCursor = null.
- forward = false: trả tối đa size phần tử mới hơn mốc (createdAt > ct, hoặc = ct và id > ci) — đây là trang trước. nextCursor = cursor (tiếp tục về phía trước quay lại trang hiện tại). prevCursor = mã hoá phần tử cuối của kết quả nếu trang đầy (còn trang trước nữa), ngược lại null. cursor null → kết quả rỗng, cả hai null.
- Yêu cầu: chèn phần tử mới vào đầu sortedData giữa hai lần gọi, dùng nextCursor của trang 1 vẫn cho kết quả không trùng, không sót so với tập phần tử cũ.`,
      starter: `import java.util.*;
import java.util.Base64;
import java.nio.charset.StandardCharsets;

class Item {
    final long createdAt;
    final long id;
    final String name;
    Item(long createdAt, long id, String name) { this.createdAt = createdAt; this.id = id; this.name = name; }
}

class PageResult {
    final List<Item> items;
    final String nextCursor;
    final String prevCursor;
    PageResult(List<Item> items, String nextCursor, String prevCursor) {
        this.items = items; this.nextCursor = nextCursor; this.prevCursor = prevCursor;
    }
}

class CursorCodec {
    static String encode(long id, long createdAt) {
        throw new UnsupportedOperationException("TODO");
    }
    static long[] decode(String cursor) {
        throw new UnsupportedOperationException("TODO");
    }
}

class CursorPager {
    static PageResult page(List<Item> sortedData, String cursor, boolean forward, int size) {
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
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static void assertArrayEq(long[] e, long[] a) {
        if (e.length != a.length) throw new AssertionError("len");
        for (int i = 0; i < e.length; i++) if (e[i] != a[i]) throw new AssertionError("idx " + i);
    }
    static void expectThrows(Class<? extends Throwable> t, Runnable r) {
        try { r.run(); }
        catch (Throwable x) { if (t.isInstance(x)) return; throw new AssertionError("wrong: " + x); }
        throw new AssertionError("expected " + t.getSimpleName());
    }
    static String ids(List<Item> items) {
        StringBuilder b = new StringBuilder();
        for (Item it : items) { if (b.length() > 0) b.append(','); b.append(it.id); }
        return b.toString();
    }
    static List<Item> base() {
        List<Item> a = new ArrayList<>();
        a.add(new Item(100, 5, "E")); a.add(new Item(90, 4, "D"));
        a.add(new Item(80, 3, "C")); a.add(new Item(70, 2, "B")); a.add(new Item(60, 1, "A"));
        return a;
    }
    public static void main(String[] args) {
        check("codec roundtrip", () -> {
            String c = CursorCodec.encode(123L, 1700000000000L);
            assertArrayEq(new long[]{123L, 1700000000000L}, CursorCodec.decode(c));
        });
        check("codec null cursor", () -> {
            expectThrows(IllegalArgumentException.class, () -> CursorCodec.decode(null));
        });
        check("codec bad base64", () -> {
            expectThrows(IllegalArgumentException.class, () -> CursorCodec.decode("not-base64!!!"));
        });
        check("codec wrong part count", () -> {
            expectThrows(IllegalArgumentException.class, () -> CursorCodec.decode(
                new String(Base64.getUrlEncoder().encodeToString("onlyonepart".getBytes()))));
        });
        check("trang 1 forward", () -> {
            PageResult p1 = CursorPager.page(base(), null, true, 2);
            eq("5,4", ids(p1.items));
            eq(null, p1.prevCursor);
            eq(true, p1.nextCursor != null && !p1.nextCursor.isEmpty());
        });
        check("trang 2 qua nextCursor", () -> {
            PageResult p1 = CursorPager.page(base(), null, true, 2);
            PageResult p2 = CursorPager.page(base(), p1.nextCursor, true, 2);
            eq("3,2", ids(p2.items));
        });
        check("trang cuoi nextCursor null", () -> {
            PageResult p1 = CursorPager.page(base(), null, true, 2);
            PageResult p2 = CursorPager.page(base(), p1.nextCursor, true, 2);
            PageResult p3 = CursorPager.page(base(), p2.nextCursor, true, 2);
            eq("1", ids(p3.items));
            eq(null, p3.nextCursor);
        });
        check("lui lai trang 1 qua prevCursor cua trang 2", () -> {
            PageResult p1 = CursorPager.page(base(), null, true, 2);
            PageResult p2 = CursorPager.page(base(), p1.nextCursor, true, 2);
            PageResult back = CursorPager.page(base(), CursorCodec.encode(3L, 80L), false, 2);
            eq("5,4", ids(back.items));
        });
        check("lui o dau danh sach tra rong", () -> {
            PageResult back = CursorPager.page(base(), null, false, 2);
            eq(0, back.items.size());
            eq(null, back.nextCursor);
            eq(null, back.prevCursor);
        });
        check("chen dau giua trang 1 va 2: khong tram khong sot", () -> {
            PageResult p1 = CursorPager.page(base(), null, true, 2);
            List<Item> changed = base();
            changed.add(0, new Item(110, 6, "F"));
            PageResult p2b = CursorPager.page(changed, p1.nextCursor, true, 2);
            eq("3,2", ids(p2b.items));
        });
        check("them duoi cuoi: khong tram cac phan tu cu", () -> {
            PageResult p1 = CursorPager.page(base(), null, true, 2);
            PageResult p2 = CursorPager.page(base(), p1.nextCursor, true, 2);
            List<Item> changed = base();
            changed.add(new Item(50, 9, "Z"));
            PageResult p3b = CursorPager.page(changed, p2.nextCursor, true, 2);
            Set<String> seen = new LinkedHashSet<>();
            seen.addAll(Arrays.asList(ids(p1.items).split(",")));
            seen.addAll(Arrays.asList(ids(p2.items).split(",")));
            seen.addAll(Arrays.asList(ids(p3b.items).split(",")));
            eq(6, seen.size());
        });
        check("tie-breaker bang createdAt", () -> {
            List<Item> tie = new ArrayList<>();
            tie.add(new Item(100, 9, "X")); tie.add(new Item(100, 8, "Y")); tie.add(new Item(100, 7, "Z"));
            PageResult t1 = CursorPager.page(tie, null, true, 1);
            PageResult t2 = CursorPager.page(tie, CursorCodec.encode(9L, 100L), true, 2);
            eq("9", ids(t1.items));
            eq("8,7", ids(t2.items));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.util.Base64;
import java.nio.charset.StandardCharsets;

class Item {
    final long createdAt;
    final long id;
    final String name;
    Item(long createdAt, long id, String name) { this.createdAt = createdAt; this.id = id; this.name = name; }
}

class PageResult {
    final List<Item> items;
    final String nextCursor;
    final String prevCursor;
    PageResult(List<Item> items, String nextCursor, String prevCursor) {
        this.items = items; this.nextCursor = nextCursor; this.prevCursor = prevCursor;
    }
}

class CursorCodec {
    static String encode(long id, long createdAt) {
        String raw = id + "|" + createdAt;
        return Base64.getUrlEncoder().withoutPadding().encodeToString(raw.getBytes(StandardCharsets.UTF_8));
    }
    static long[] decode(String cursor) {
        if (cursor == null || cursor.trim().isEmpty()) throw new IllegalArgumentException("cursor trong");
        try {
            String raw = new String(Base64.getUrlDecoder().decode(cursor), StandardCharsets.UTF_8);
            String[] parts = raw.split("[|]", -1);
            if (parts.length != 2) throw new IllegalArgumentException("dang sai");
            return new long[]{Long.parseLong(parts[0]), Long.parseLong(parts[1])};
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalArgumentException("cursor khong hop le", e);
        }
    }
}

class CursorPager {
    static PageResult page(List<Item> sortedData, String cursor, boolean forward, int size) {
        long ct = Long.MAX_VALUE, ci = Long.MAX_VALUE;
        if (cursor != null && !cursor.isEmpty()) {
            long[] d = CursorCodec.decode(cursor);
            ci = d[0]; ct = d[1];
        }
        List<Item> out = new ArrayList<>();
        for (Item it : sortedData) {
            boolean ok = forward
                ? (it.createdAt < ct || (it.createdAt == ct && it.id < ci))
                : (it.createdAt > ct || (it.createdAt == ct && it.id > ci));
            if (ok) {
                out.add(it);
                if (out.size() == size) break;
            }
        }
        String next = null, prev = null;
        if (forward) {
            next = out.size() == size ? CursorCodec.encode(out.get(out.size() - 1).id, out.get(out.size() - 1).createdAt) : null;
            prev = cursor;
        } else {
            next = cursor;
            prev = out.size() == size ? CursorCodec.encode(out.get(out.size() - 1).id, out.get(out.size() - 1).createdAt) : null;
        }
        return new PageResult(out, next, prev);
    }
}`,
      hints: [
        'Dùng Base64.getUrlEncoder().withoutPadding() và Base64.getUrlDecoder(). Chuỗi raw: "id|createdAt", tách bằng split("[|]", -1).',
        'Phần tử cũ hơn mốc (createdAt < ct) hoặc (createdAt == ct && id < ci); phần tử mới hơn là ngược lại. Trang đầu coi mốc là vô cực để lấy từ đầu.',
        'Chỉ đặt nextCursor/prevCursor khi trang đầy (items.size() == size); trang cuối/đầu trả null.',
      ],
      explain: `### Cursor là "cái kẹp sách" hai chiều
Cursor bám theo giá trị (createdAt, id) thay vì vị trí (offset). Khi có phần tử mới chèn vào đầu danh sách, các phần tử cũ vẫn giữ nguyên giá trị (createdAt, id), nên điều kiện "cũ hơn mốc" vẫn chọn đúng tập phần tử kế tiếp: không trùng, không sót. Phần tử mới chỉ xuất hiện khi làm mới trang 1.

### Hai điểm dễ sai
1. Quên tie-breaker id khi createdAt bằng nhau: phần tử cùng mốc thời gian bị lặp/bỏ sót. Luôn sort và so sánh theo cặp (createdAt, id).
2. Luôn đặt nextCursor/prevCursor khi trang đầy; trang cuối trả null để client dừng vòng lặp, trang đầu prevCursor null.

### Ranh giới cursor là riêng
Con trỏ ngay mốc thuộc về trang vừa qua. Khi lùi lại, trang trả về đầy đủ (các phần tử mới hơn mốc); tiến tiếp từ mốc bỏ qua bản ghi ranh giới (đã xem). Đó cũng là hành vi của các cursor phân trang thực tế.

### Tại API thật
Thay vì duyệt list trong bộ nhớ, ta đưa điều kiện "sau/trước mốc" vào câu SQL với index (createdAt DESC, id DESC) để DB nhảy thẳng tới mốc.`,
    },
  ],
  check: [
    {
      q: 'Vì sao SELECT ... ORDER BY created_at DESC LIMIT 20 OFFSET 100000 chậm ở trang sâu? (Chọn 1)',
      options: [
        'LIMIT không hoạt động khi có OFFSET',
        'DB phải duyệt và bỏ qua 100.000 dòng trước khi lấy 20 dòng; cursor dùng mốc + index đi thẳng tới vị trí',
        'Cursor không cần ORDER BY',
        'OFFSET bắt buộc trả về toàn bộ bảng',
      ],
      answer: 1,
      explain: 'Offset không nhảy cóc: DB phải tạo ra 100.000 dòng đầu rồi loại bỏ. Cursor/keyset đặt điều kiện WHERE (createdAt, id) < mốc vào index, chỉ đọc vùng cần thiết. Trang càng sâu offset càng chậm tuyến tính; cursor gần như đều.',
    },
    {
      q: 'Cursor mã hoá chuỗi "id|createdAt" bằng Base64 URL-safe. Việc client nhận được cursor này có nguy hiểm không? (Chọn 1)',
      options: [
        'Có, Base64 là mã hoá bí mật nên client có thể mạo danh',
        'Không, Base64 chỉ là mã hoá chuyển dạng, không mã hoá bí mật; cursor chứa vị trí công khai. Nếu sợ client sửa cursor để dò dữ liệu, hãy ký HMAC.',
        'Có, client có thể lấy được password từ cursor',
        'Chỉ an toàn khi dùng HTTPS',
      ],
      answer: 1,
      explain: 'Base64 không phải mã hoá bí mật, chỉ chuyển dạng an toàn trên URL. Cursor chỉ chứa vị trí (id, createdAt) công khai. Nếu sợ client sửa cursor để dò dữ liệu trái phép, ký HMAC trên cursor và kiểm tra chữ ký khi decode.',
    },
    {
      q: 'Trang 1 trả [A, B] với nextCursor trỏ sau B. Một bản ghi mới chèn vào đầu danh sách trước khi tải trang 2 bằng nextCursor của trang 1. Hệ quả? (Chọn 1)',
      options: [
        'Trang 2 trả lại A và B (trùng)',
        'Trang 2 vẫn trả đúng các bản ghi sau B, không trùng, không sót; bản ghi mới chỉ xuất hiện khi làm mới trang 1',
        'Server tự động xóa trang 1',
        'Trang 2 bị bỏ sót toàn bộ',
      ],
      answer: 1,
      explain: 'Cursor bám theo giá trị (createdAt, id) của B chứ không phải vị trí. Chèn bản ghi mới vào đầu không đổi giá trị của các bản ghi cũ, nên "sau mốc B" vẫn chọn đúng trang 2 cũ. Bản ghi mới chỉ xuất hiện khi lấy lại trang 1 từ đầu.',
    },
    {
      q: 'Vì sao sắp xếp giảm dần cần thêm id làm tiêu chí phụ (ORDER BY created_at DESC, id DESC)? (Chọn 1)',
      options: [
        'Để Base64 mã hoá được số nguyên',
        'Để tạo thứ tự toàn phần, ổn định khi nhiều bản ghi cùng createdAt, tránh cursor lặp/bỏ sót',
        'Vì index chỉ hoạt động trên hai cột',
        'Để phân trang lùi',
      ],
      answer: 1,
      explain: 'Nếu chỉ sort theo createdAt và nhiều bản ghi cùng giá trị, thứ tự giữa chúng không xác định giữa các truy vấn; cursor đặt tại một mốc thời gian có thể bỏ sót hoặc lặp các bản ghi đồng hạng. Thêm id (duy nhất) làm tie-breaker tạo thứ tự toàn phần, ổn định.',
    },
  ],
  related: ['api-014', 'api-015', 'api-038'],
  tags: ['pagination', 'cursor', 'keyset', 'Base64', 'REST', 'performance'],
},
{
  id: 'lesson-api-019',
  track: 'api',
  order: 19,
  title: 'Rate limiting đa tầng: token bucket hoàn tiền, đồng hồ giả, nhiều khách',
  level: 'senior',
  minutes: 35,
  goals: [
    'Triển khai token bucket: nạp token theo thời gian, tiêu mỗi request, từ chối khi cạn',
    'Xây dựng rate limiter đa tầng: tất cả bucket của một khách phải đồng ý, từ chối thì hoàn tiền các bucket đã tiêu',
    'Dùng đồng hồ giả (Fake Clock) để kiểm tra xác định không phụ thuộc thời gian thực',
    'Quản lý nhiều khách độc lập, mỗi khách có bucket riêng, không ảnh hưởng lẫn nhau',
  ],
  body: `**Tóm tắt:** Rate limiting (giới hạn tốc độ request) dùng **token bucket**: mỗi khách có một xô chứa tối đa {{capacity}} token, xô được nạp {{rate}} token/giây, mỗi request tiêu 1 token; xô cạn thì từ chối với {{429 Too Many Requests}}. Bài học triển khai **rate limiter đa tầng** (mỗi khách có một chuỗi bucket, tất cả phải chọn được request mới cho qua), **hoàn tiền** token của các bucket đã tiêu khi một tầng sau từ chối, dùng **đồng hồ giả** để kiểm tra xác định, và quản lý **nhiều khách độc lập**. Tất cả bài kiểm tra điều khiển đồng hồ bằng tay, nên kết quả ổn định mỗi lần chạy, không phụ thuộc thời gian thực.

### Token bucket hoạt động thế nào
Một bucket có hai số: {{capacity}} (sức chứa) và {{refill}} (tốc độ nạp, token/giây). Khi một request đến:
1. Tính thời gian trôi qua {{elapsed}} kể từ lần nạp cuối.
2. Nạp lại số token tương ứng với thời gian trôi qua nhân tốc độ nạp, nhưng không quá {{capacity}}.
3. Nếu còn ≥ 1 token: tiêu 1 token, cho qua. Nếu không: từ chối, trả {{429}} kèm {{Retry-After}}.

Ví dụ: bucket {{capacity = 5}}, {{refill = 1 token/giây}}. Client dồn 5 request liên tiếp thì xô cạn, request thứ 6 bị chặn. Sau khi nghỉ 2 giây, xô nạp thêm 2 token, cho 2 request tiếp theo. Điều này cho phép burst ngắn hạn nhưng giới hạn tốc độ trung bình — đúng hành vi của batch job hay client gọi liền mạch.

### Đa tầng và hoàn tiền (refund)
Một khách có thể thuộc nhiều bucket cùng lúc (ví dụ bucket toàn hệ thống, bucket trên từng API, bucket trên endpoint nhạy cảm). Request chỉ được qua khi **tất cả** bucket đều có token. Nhưng nếu bucket thứ hai từ chối sau khi bucket đầu đã tiêu 1 token, thì token của bucket đầu phải được **hoàn trả**, không phải mất vĩnh viễn. Nếu không hoàn tiền, khách bị "hất" token do lỗi của tầng sau, và giới hạn thực sự chặt hơn mức cam kết.

Hoàn tiền cũng phải bị giới hạn ở {{capacity}}: không được hoàn quá sức chứa (không tạo ra token từ không).

### Đồng hồ giả để kiểm tra xác định
Rate limiting phụ thuộc thời gian, nên kiểm tra bằng thời gian thực là không ổn định (thời gian trôi qua không dự đoán được trước). Bài học dùng giao diện {{Clock}} với phương thức {{nowMs()}}, và lớp {{FakeClock}} cho phép đẩy tay thời gian bằng {{advance(ms)}}. Các bài kiểm tra thiết lập mốc thời gian cố định, tiến thủ công, và xác định chính xác số token còn lại. Kết quả: mỗi lần chạy cho cùng kết quả, dễ lập trình lại lỗi.

### Nhiều khách độc lập
Rate limiter giữ một bảng từ {{clientId}} (API key, IP, hoặc partnerId) sang danh sách bucket. Mỗi khách có bucket riêng, tiêu token của mình, không ảnh hưởng khách khác. Khách chưa đăng ký bucket nào được cho qua theo mặc định (không chặn khách lạ do cấu hình thiếu).

### Ví dụ người dùng
~~~java
interface Clock { long nowMs(); }
class FakeClock implements Clock {
    long now;
    void advance(long ms) { now += ms; }
    public long nowMs() { return now; }
}
class TokenBucket {
    final long capacity, refillPerSec;
    long tokens, lastMs;
    final Clock clock;
    boolean tryConsume(long nowMs) { /* nạp rồi tiêu 1 token nếu có */ }
    void refund(long nowMs, long n) { /* nạp rồi cộng n token, giới hạn ở capacity */ }
}
class MultiLayerRateLimiter {
    void register(String clientId, List<TokenBucket> layers) { ... }
    boolean allow(String clientId, long nowMs) { /* tất cả layer phải qua, từ chối thì hoàn tiền */ }
}
~~~

### Ví dụ đời thực
Hệ thống API đối tác có 10 gateway instance, mỗi instance limita 100 request/phút/partner nếu tính cục bộ → partner thực tế nhận 1000/phút, hạn mức vô nghĩa. Giải pháp: bucket chung ở Redis, mọi instance đọc/ghi cùng một xô qua script Lua nguyên tử. Cùng thời điểm, partner A burst 120 request trong 1 giây (dù limit 100/phút) thì được qua nhờ sức chứa bucket, nhưng sau đó phải chờ xô nạp lại. Nếu A gửi 150 request liên tiếp, 30 request sau bị 429 kèm {{Retry-After}}, client đúng phép lùi lại thay vì retry ngay.

### Trả lời mẫu khi phỏng vấn
"Tôi dùng token bucket: mỗi consumer có xô token với sức chứa và tốc độ nạp. Request tiêu một token, xô cạn thì trả 429 kèm Retry-After. Đa tầng thì tất cả bucket phải đồng ý; nếu tầng sau từ chối, tôi hoàn trả token các tầng đã tiêu để không hất token. Tôi dùng đồng hồ giả trong test để kiểm tra xác định, và đếm tập trung ở Redis qua Lua script để mọi gateway instance chia sẻ cùng một hạn mức."

> Senior tip: Đặt rate limit ở gateway chặn sớm, không tốn tài nguyên backend. Bucket phải ở kho dùng chung (Redis), không phải mỗi instance một xô, nếu không hạn mức trôi theo autoscaling. Luôn trả 429 + Retry-After để client tự điều tiết, tránh retry bão.

### Liên hệ phỏng vấn

`,
  exercises: [
    {
      title: 'Token bucket đa tầng, hoàn tiền và đồng hồ giả',
      prompt: `Triển khai các lớp sau chỉ dùng JDK tiêu chuẩn (không thư viện ngoài):

- {{Clock}}: giao diện có phương thức {{long nowMs()}}.
- {{FakeClock}}: triển khai {{Clock}}, bắt đầu từ một mốc thời gian cho trước, có phương thức {{advance(long ms)}} để đẩy tay thời gian.
- {{TokenBucket}}: constructor {{TokenBucket(long capacity, long refillPerSec, Clock clock, long startMs)}}. {{capacity}} là sức chứa, {{refillPerSec}} là số token nạp mỗi giây, bucket bắt đầu đầy. Phương thức {{boolean tryConsume(long nowMs)}}: nạp lại theo thời gian trôi qua kể từ {{nowMs}}, nếu còn ≥ 1 token thì tiêu 1 và trả {{true}}, không thì trả {{false}}. Phương thức {{void refund(long nowMs, long n)}}: nạp lại rồi hoàn {{n}} token, nhưng không vượt quá {{capacity}}. Phương thức {{long remaining(long nowMs)}}: trả số token hiện có sau khi nạp.
- {{MultiLayerRateLimiter}}: {{void register(String clientId, List<TokenBucket> layers)}} đăng ký danh sách bucket cho một khách. {{boolean allow(String clientId, long nowMs)}}: kiểm tra mọi bucket của khách theo thứ tự; nếu tất cả có token thì trả {{true}}. Nếu một bucket từ chối, hoàn trả token các bucket trước đó đã tiêu và trả {{false}}. Khách chưa đăng ký bucket được cho qua ({{true}}).

Rate limiter không được dùng thời gian thực (System.currentTimeMillis) — tất cả thời gian phải đi qua {{Clock}} để bài kiểm tra có thể điều khiển đồng hồ giả.`,
      starter: `import java.util.*;

interface Clock { long nowMs(); }

class FakeClock implements Clock {
    long now;
    FakeClock(long start) { now = start; }
    public long nowMs() { return now; }
    void advance(long ms) { now += ms; }
}

class TokenBucket {
    final long capacity;
    final long refillPerSec;
    long tokens;
    long lastMs;
    final Clock clock;
    TokenBucket(long capacity, long refillPerSec, Clock clock, long startMs) {
        this.capacity = capacity;
        this.refillPerSec = refillPerSec;
        this.clock = clock;
        this.tokens = capacity;
        this.lastMs = startMs;
    }
    boolean tryConsume(long nowMs) {
        throw new UnsupportedOperationException("TODO");
    }
    void refund(long nowMs, long n) {
        throw new UnsupportedOperationException("TODO");
    }
    long remaining(long nowMs) {
        throw new UnsupportedOperationException("TODO");
    }
}

class MultiLayerRateLimiter {
    final Map<String, List<TokenBucket>> byClient = new HashMap<>();
    void register(String clientId, List<TokenBucket> layers) {
        throw new UnsupportedOperationException("TODO");
    }
    boolean allow(String clientId, long nowMs) {
        throw new UnsupportedOperationException("TODO");
    }
    long remaining(String clientId, long nowMs) {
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
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("bucket dung luong 3: cho 3, tu choi lan 4", () -> {
            FakeClock c = new FakeClock(0);
            TokenBucket b = new TokenBucket(3, 0, c, 0);
            eq(true, b.tryConsume(0));
            eq(true, b.tryConsume(0));
            eq(true, b.tryConsume(0));
            eq(false, b.tryConsume(0));
        });
        check("nap lai theo thoi gian (1 token/giay, advance 2s -> 2 token)", () -> {
            FakeClock c = new FakeClock(0);
            TokenBucket b = new TokenBucket(3, 1, c, 0);
            eq(true, b.tryConsume(0));
            eq(true, b.tryConsume(0));
            eq(true, b.tryConsume(0));
            eq(false, b.tryConsume(0));
            c.advance(2000);
            eq(true, b.tryConsume(2000));
            eq(true, b.tryConsume(2000));
            eq(false, b.tryConsume(2000));
        });
        check("hoan tien bi gioi han o suc chua", () -> {
            FakeClock c = new FakeClock(0);
            TokenBucket b = new TokenBucket(3, 0, c, 0);
            eq(true, b.tryConsume(0));
            eq(true, b.tryConsume(0));
            eq(true, b.tryConsume(0));
            b.refund(0, 10);
            eq(true, b.tryConsume(0));
            eq(true, b.tryConsume(0));
            eq(true, b.tryConsume(0));
            eq(false, b.tryConsume(0));
        });
        check("da tang: tang sau tu choi thi hoan tien tang truoc", () -> {
            FakeClock c = new FakeClock(0);
            TokenBucket l1 = new TokenBucket(2, 0, c, 0);
            TokenBucket l2 = new TokenBucket(1, 1, c, 0);
            MultiLayerRateLimiter rl = new MultiLayerRateLimiter();
            rl.register("A", Arrays.asList(l1, l2));
            eq(true, rl.allow("A", 0));
            eq(false, rl.allow("A", 0));
            c.advance(1000);
            eq(true, rl.allow("A", 1000));
            eq(false, rl.allow("A", 1000));
        });
        check("nhieu khach doc lap: A can bucket khong anh huong B", () -> {
            FakeClock c = new FakeClock(0);
            MultiLayerRateLimiter rl = new MultiLayerRateLimiter();
            TokenBucket bA = new TokenBucket(1, 0, c, 0);
            TokenBucket bB = new TokenBucket(5, 0, c, 0);
            rl.register("A", Arrays.asList(bA));
            rl.register("B", Arrays.asList(bB));
            eq(true, rl.allow("A", 0));
            eq(false, rl.allow("A", 0));
            for (int i = 0; i < 5; i++) eq(true, rl.allow("B", 0));
            eq(false, rl.allow("B", 0));
        });
        check("khong chay theo thoi gian thuc: chi nap khi dong ho duoc day tay", () -> {
            FakeClock c = new FakeClock(0);
            TokenBucket b = new TokenBucket(1, 10, c, 0);
            eq(true, b.tryConsume(0));
            eq(false, b.tryConsume(0));
            c.advance(500);
            eq(true, b.tryConsume(500));
            eq(false, b.tryConsume(500));
        });
        check("khach chua dang ky bucket duoc cho qua", () -> {
            MultiLayerRateLimiter rl = new MultiLayerRateLimiter();
            eq(true, rl.allow("khong-biet", 0));
            eq(true, rl.allow("khong-biet", 1000));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;

interface Clock { long nowMs(); }

class FakeClock implements Clock {
    long now;
    FakeClock(long start) { now = start; }
    public long nowMs() { return now; }
    void advance(long ms) { now += ms; }
}

class TokenBucket {
    final long capacity;
    final long refillPerSec;
    long tokens;
    long lastMs;
    final Clock clock;
    TokenBucket(long capacity, long refillPerSec, Clock clock, long startMs) {
        this.capacity = capacity;
        this.refillPerSec = refillPerSec;
        this.clock = clock;
        this.tokens = capacity;
        this.lastMs = startMs;
    }
    void refill(long nowMs) {
        long elapsed = nowMs - lastMs;
        if (elapsed > 0) {
            tokens = Math.min(capacity, tokens + elapsed * refillPerSec / 1000);
            lastMs = nowMs;
        }
    }
    boolean tryConsume(long nowMs) {
        refill(nowMs);
        if (tokens >= 1) { tokens--; return true; }
        return false;
    }
    void refund(long nowMs, long n) {
        refill(nowMs);
        tokens = Math.min(capacity, tokens + n);
    }
    long remaining(long nowMs) {
        refill(nowMs);
        return tokens;
    }
}

class MultiLayerRateLimiter {
    final Map<String, List<TokenBucket>> byClient = new HashMap<>();
    void register(String clientId, List<TokenBucket> layers) {
        byClient.put(clientId, new ArrayList<>(layers));
    }
    boolean allow(String clientId, long nowMs) {
        List<TokenBucket> layers = byClient.get(clientId);
        if (layers == null || layers.isEmpty()) return true;
        List<TokenBucket> consumed = new ArrayList<>();
        for (TokenBucket b : layers) {
            if (!b.tryConsume(nowMs)) {
                for (TokenBucket c : consumed) c.refund(nowMs, 1);
                return false;
            }
            consumed.add(b);
        }
        return true;
    }
    long remaining(String clientId, long nowMs) {
        List<TokenBucket> layers = byClient.get(clientId);
        if (layers == null || layers.isEmpty()) return Long.MAX_VALUE;
        long min = Long.MAX_VALUE;
        for (TokenBucket b : layers) min = Math.min(min, b.remaining(nowMs));
        return min;
    }
}`,
      hints: [
        'Nap lai: added = (nowMs - lastMs) * refillPerSec / 1000 (chia lay nguyen), tokens = min(capacity, tokens + added).',
        'tryConsume phai refill truoc, roi moi kiem tra va tieu token.',
        'Hoan tien: refill roi cong n token, gioi han min(capacity, tokens + n).',
        'Da tang: tieu tung bucket, ghi lai nhung bucket da tieu; neu mot bucket tu choi, hoan tien tat ca bucket da tieu roi tra false.',
      ],
      explain: `### Token bucket
Khi request den, ta tinh thoi gian troi qua ke tu lan nap cuoi, nap lai so token tuong ung (gioi han o suc chua), roi moi kiem tra. Neu con token thi tieu 1 va cho qua; khong thi tu choi. Viec nap theo thoi gian troi qua lam han muc "muot" hon fixed window: client co the tich luu roi burst ngan han toi suc chua.

### Hoan tien (refund)
O da tang, bucket thu nhat da tieu 1 token nhung bucket thu hai tu choi -> phai hoan 1 token cho bucket thu nhat. Neu khong, khach mat token do loi khong phua cua minh. Hoan tien cua bi gioi han o suc chua, khong tao token tu khong.

### Dong ho gia
Tat ca thoi gian di qua {{Clock.nowMs()}}, khong goi System.currentTimeMillis. Test dung {{FakeClock}} va {{advance()}} de dieu khien moc, nen ket qua on dinh va khong phu thuat may chay.

### Lien he phong vien

`,
    },
  ],
  check: [
    {
      q: 'Token bucket chon duoc burst toi suc chua nhung gioi han toc do trung binh. Dieu nay khac fixed window o diem nao? (Chon 1)',
      options: [
        'Fixed window khong cho burst nao, token bucket khong gioi han toc do',
        'Fixed window co spike gap hai gioi han o ranh gioi cua so, token bucket nap deu va burst toi da bang suc chua',
        'Token bucket can luu lich su tung request, fixed window chi can 1 counter',
        'Fixed window chinh xac hon token bucket',
      ],
      answer: 1,
      explain: 'Fixed window reset moi cua so nen o ranh gioi hai cua so lien ke co the chay gap hai gioi han (vi du 100 trong phut cuoi + 100 trong phut dau = 200 trong 2 giay). Token bucket nap deu theo thoi gian, burst toi da bang suc chua xo, roi bi chan.',
    },
    {
      q: 'O rate limiter da tang, neu bucket thu hai tu choi sau khi bucket thu nhat da tieu 1 token, phai lam gi? (Chon 1)',
      options: [
        'Bo qua, token cua bucket thu nhat bi mat vinh vien',
        'Hoan tra 1 token cho bucket thu nhat (gioi han o suc chua), sau do tu choi request',
        'Tu dong gui lai request den bucket thu nhat',
        'Chi kiem tra bucket thu hai, bo qua bucket thu nhat',
      ],
      answer: 1,
      explain: 'Phai hoan tra token cac bucket da tieu de khach khong bi mat token do loi cua tang sau. Hoan tra cua bi gioi han o suc chua (min(capacity, tokens + n)), khong tao token tu khong.',
    },
    {
      q: 'Vì sao kiem tra rate limiting nen dung dong ho gia thay vi thoi gian thuc? (Chon 1)',
      options: [
        'Thoi gian thuc chay nhanh hon',
        'Dong ho giup kiem tra xac dinh, dieu khien moc thoi gian bang tay, ket qua on dinh moi lan chay',
        'Dong ho gia khong can nap token',
        'Thoi gian thuc khong anh huong den token bucket',
      ],
      answer: 1,
      explain: 'Thoi gian thuc troi qua khong du doan duoc truoc, lam ket qua kiem tra thay doi moi lan va kho lap trinh lai loi. Dong ho gia cho phep thiet lap moc co dinh va tien thu cong, xac dinh chinh xac so token.',
    },
  ],
  related: ['api-044', 'api-078', 'api-086'],
  tags: ['rate-limit', 'token-bucket', 'refund', 'fake-clock', 'multi-tenant', '429'],
},
{
  id: 'lesson-api-020',
  track: 'api',
  order: 20,
  title: 'Cursor phan trang ky HMAC va on dinh khi xoa ban ghi ranh gioi',
  level: 'senior',
  minutes: 30,
  goals: [
    'Ma hoa cursor bang Base64 URL-safe va ky HMAC de client khong duoc lam gia',
    'Phan trang truoc/sau theo gia tri (createdAt, id), on dinh khi chen hoac xoa ban ghi ranh gioi',
    'Hieu diem yeu cua Base64 thuan (chi ma hoa, khong bao mat) va khi can HMAC',
    'Tra nextCursor/prevCursor chi khi trang day, null o trang dau/cuoi',
  ],
  body: `**Tóm tắt:** Cursor phân trang (keyset) bám theo giá trị (createdAt, id) thay vì vị trí (offset), nên chèn bản ghi mới vào đầu không làm trùng hay sot trang sau. Bài học triển khai {{CursorCodec}} mã hoá "id|createdAt" bằng Base64 URL-safe và ký HMAC-SHA256 để client không được sửa cursor, và {{CursorPager}} phân trang trước/sau ổn định ngay cả khi bản ghi ranh giới (cái kẹp sách) bị xóa. Tất cả bài kiểm tra xác định, không dùng thời gian thực.

### Cursor la gi va tai sao khong dung OFFSET
OFFSET phai DB duyet va bo qua N truoc khi lay ket qua, nen trang cung ca cung cham (tu/doi voi N lon). Cursor dat dieu kien WHERE (createdAt, id) < moc vao index, DB nhay thang toi vi tri, doc chi vung can thiet. Chi phi gan nhu deu bat ke trang sau hay khong.

Cursor ma hoa cap gia tri ranh gioi, vi du id=4, createdAt=90, thanh mot chuoi opaque. Client gui chuoi nay ve de lay trang tiep theo, khong biet gia tri ben trong (neu co ky HMAC).

### CursorCodec: ma hoa va ky HMAC
Base64 URL-safe chi la **ma hoa chuyen dang**, khong phai ma hoa bi mat: ai cung co the decode va doc duoc id, createdAt. Hon nua, client co the sua chuoi roi encode lai de do du lieu (tuy chinh id/createdAt). Vai nen ta ky HMAC-SHA256 tren "id|createdAt" voi mot secret chi server biet, gap chu ky vao chuoi duoc ma hoa. Khi decode, server tinh lai chu ky va so sanh constant-time; neu khong khop -> tu choi.

~~~java
class CursorCodec {
    private final byte[] secret;
    CursorCodec(String secret) { this.secret = secret.getBytes(StandardCharsets.UTF_8); }
    String encode(long id, long createdAt) {
        String raw = id + "|" + createdAt;
        String sig = hmacSha256(raw.getBytes(StandardCharsets.UTF_8));
        return Base64.getUrlEncoder().withoutPadding().encodeToString((raw + "|" + sig).getBytes(StandardCharsets.UTF_8));
    }
    long[] decode(String cursor) {
        String raw = new String(Base64.getUrlDecoder().decode(cursor), StandardCharsets.UTF_8);
        String[] parts = raw.split("[|]", -1);
        if (parts.length != 3) throw new IllegalArgumentException("dang sai");
        long id = Long.parseLong(parts[0]);
        long createdAt = Long.parseLong(parts[1]);
        String sig = parts[2];
        String expect = hmacSha256((id + "|" + createdAt).getBytes(StandardCharsets.UTF_8));
        if (!MessageDigest.isEqual(sig.getBytes(StandardCharsets.UTF_8), expect.getBytes(StandardCharsets.UTF_8)))
            throw new IllegalArgumentException("chu ky khong hop le");
        return new long[]{id, createdAt};
    }
    private String hmacSha256(byte[] data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret, "HmacSHA256"));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(mac.doFinal(data));
        } catch (Exception e) { throw new RuntimeException(e); }
    }
}
~~~

### CursorPager: phan trang truoc va sau
Du lieu da duoc sap xep giam dan theo (createdAt, id). Cursor luu cap (id, createdAt) cua ban ghi ranh gioi (cuoi trang vua xem).
- Lui ve truoc (forward): lay phan tu co (createdAt < ct) hoac (createdAt == ct && id < ci).
- Tien ve sau (backward): lay phan tu co (createdAt > ct) hoac (createdAt == ct && id > ci).
- nextCursor/prevCursor chi duoc dat khi trang day (items.size() == size); trang cuoi nextCursor = null, trang dau prevCursor = null.

### On dinh khi chen va xoa ban ghi ranh gioi
Vi cursor bam theo **gia tri**, khong phai vi tri:
- Chen ban ghi moi vao dau: cac ban ghi cu giu nguyen (createdAt, id), nen "sau moc cursor" van chon dung trang cu. Ban ghi moi chi xuat hien khi lam moi trang 1.
- Xoa ban ghi ranh gioi (cai ma cursor dang tro): dieu kien "(createdAt, id) < moc" van chon dung tap phan tu ke tiep, trang khong bi sot hay trung.

### Vi du doi thuc
He thong don hang hang tram trieu dong, phan trang theo createdAt DESC, id DESC voi index coprime. Trang 50 lay 20 don, cursor tro sau don cuoi. Nhan vien xoa mot don cu o giua (khong phai don ranh gioi) -> cac trang sau khong doi. Neu xoa don ranh gioi (don ma cursor tro den), trang tiep theo van lay duoc 20 don ke tiep nhah dieu kien theo gia tri, khong can rebuild cursor.

### Tra loi mau khi phong vien
"Toi dung cursor phan trang theo cap (createdAt, id) voi index, thay vi OFFSET de tranh cham o trang sau. Cursor duoc ma hoa Base64 URL-safe va ky HMAC-SHA256 de client khong lam gia. nextCursor/prevCursor chi co khi trang day, null o dau/cuoi. Vi cursor bam theo gia tri, chen hoac xoa ban ghi ranh gioi khong lam sot hay trung trang."

> Senior tip: Luon co tie-breaker (id) khi createdAt trung, khong thi thu tu khong xac dinh giua cac truy van va cursor sot/trung. Ky HMAC neu client co loi ich tu viec sua cursor (do du lieu, vuot qua trang). Tra 429 neu cursor bi lam gia.

### Lien he phong vien

`,
  exercises: [
    {
      title: 'Cursor phan trang ky HMAC va on dinh khi xoa ban ghi ranh gioi',
      prompt: `Trien khai cac lop sau chi dung JDK tieu chuan:

- {{Item}}: co cac truong final {{long createdAt}}, {{long id}}, {{String name}} va constructor.
- {{PageResult}}: chua {{List<Item> items}}, {{String nextCursor}}, {{String prevCursor}} va constructor.
- {{CursorCodec}}: constructor {{CursorCodec(String secret)}}. {{String encode(long id, long createdAt)}} ma hoa "id|createdAt", ky HMAC-SHA256 bang secret, gap chu ky va Base64 URL-safe (khong padding). {{long[] decode(String cursor)}} decode, kiem tra dung 3 phan (id, createdAt, chu ky), so sanh chu ky constant-time bang {{MessageDigest.isEqual}}, nem {{IllegalArgumentException}} neu cursor rong, sai dinh dang, chu ky khong khop.
- {{CursorPager}}: constructor {{CursorPager(CursorCodec codec)}}. {{PageResult page(List<Item> sortedData, String cursor, boolean forward, int size)}}: sortedData da duoc sap xep giam dan theo (createdAt, id). Neu cursor null hoac trong thi lay tu dau/trung cuoi tuong ung forward. Lui ve truoc lay phan tu cu hon moc, tien ve sau lay phan tu moi hon moc. nextCursor/prevCursor chi dat khi trang day. Khong dung thoi gian thuc.

CursorCodec phai dung cung secret cho encode va decode; secret khac hoac chu ky bi sua -> nem IllegalArgumentException.`,
      starter: `import java.util.*;
import java.util.Base64;

class Item {
    final long createdAt;
    final long id;
    final String name;
    Item(long createdAt, long id, String name) { this.createdAt = createdAt; this.id = id; this.name = name; }
}

class PageResult {
    final List<Item> items;
    final String nextCursor;
    final String prevCursor;
    PageResult(List<Item> items, String nextCursor, String prevCursor) {
        this.items = items; this.nextCursor = nextCursor; this.prevCursor = prevCursor;
    }
}

class CursorCodec {
    CursorCodec(String secret) {}
    String encode(long id, long createdAt) {
        throw new UnsupportedOperationException("TODO");
    }
    long[] decode(String cursor) {
        throw new UnsupportedOperationException("TODO");
    }
}

class CursorPager {
    private final CursorCodec codec;
    CursorPager(CursorCodec codec) { this.codec = codec; }
    PageResult page(List<Item> sortedData, String cursor, boolean forward, int size) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.util.*;
import java.util.Base64;
public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static void assertArrayEq(long[] e, long[] a) {
        if (e.length != a.length) throw new AssertionError("len");
        for (int i = 0; i < e.length; i++) if (e[i] != a[i]) throw new AssertionError("idx " + i);
    }
    static void expectThrows(Class<? extends Throwable> t, Runnable r) {
        try { r.run(); }
        catch (Throwable x) { if (t.isInstance(x)) return; throw new AssertionError("wrong: " + x); }
        throw new AssertionError("expected " + t.getSimpleName());
    }
    static String ids(List<Item> items) {
        StringBuilder b = new StringBuilder();
        for (Item it : items) { if (b.length() > 0) b.append(','); b.append(it.id); }
        return b.toString();
    }
    static List<Item> base() {
        List<Item> a = new ArrayList<>();
        a.add(new Item(100, 5, "E")); a.add(new Item(90, 4, "D"));
        a.add(new Item(80, 3, "C")); a.add(new Item(70, 2, "B")); a.add(new Item(60, 1, "A"));
        return a;
    }
    public static void main(String[] args) {
        check("codec roundtrip", () -> {
            CursorCodec cc = new CursorCodec("mat-khau");
            String c = cc.encode(123L, 1700000000000L);
            assertArrayEq(new long[]{123L, 1700000000000L}, cc.decode(c));
        });
        check("codec cursor bi doi mot ky tu duoc tu choi", () -> {
            CursorCodec cc = new CursorCodec("mat-khau");
            String c = cc.encode(123L, 1700000000000L);
            char[] ch = c.toCharArray();
            ch[0] = (ch[0] == 'A') ? 'B' : 'A';
            expectThrows(IllegalArgumentException.class, () -> cc.decode(new String(ch)));
        });
        check("codec sai chu ky (mat khau khac) duoc tu choi", () -> {
            CursorCodec cc1 = new CursorCodec("mat-khau-1");
            CursorCodec cc2 = new CursorCodec("mat-khau-2");
            String c = cc1.encode(123L, 1700000000000L);
            expectThrows(IllegalArgumentException.class, () -> cc2.decode(c));
        });
        check("codec cursor sai dinh dang duoc tu choi", () -> {
            CursorCodec cc = new CursorCodec("mat-khau");
            expectThrows(IllegalArgumentException.class, () -> cc.decode("not-base64!!!"));
            expectThrows(IllegalArgumentException.class, () -> cc.decode(Base64.getUrlEncoder().encodeToString("mot|trung".getBytes())));
        });
        check("trang 1 forward lay 2 dau tien", () -> {
            CursorCodec cc = new CursorCodec("s");
            CursorPager pager = new CursorPager(cc);
            PageResult p1 = pager.page(base(), null, true, 2);
            eq("5,4", ids(p1.items));
            eq(null, p1.prevCursor);
            eq(true, p1.nextCursor != null && !p1.nextCursor.isEmpty());
        });
        check("trang 2 qua nextCursor", () -> {
            CursorCodec cc = new CursorCodec("s");
            CursorPager pager = new CursorPager(cc);
            PageResult p1 = pager.page(base(), null, true, 2);
            PageResult p2 = pager.page(base(), p1.nextCursor, true, 2);
            eq("3,2", ids(p2.items));
        });
        check("trang cuoi nextCursor null", () -> {
            CursorCodec cc = new CursorCodec("s");
            CursorPager pager = new CursorPager(cc);
            PageResult p1 = pager.page(base(), null, true, 2);
            PageResult p2 = pager.page(base(), p1.nextCursor, true, 2);
            PageResult p3 = pager.page(base(), p2.nextCursor, true, 2);
            eq("1", ids(p3.items));
            eq(null, p3.nextCursor);
        });
        check("lui lai qua prevCursor", () -> {
            CursorCodec cc = new CursorCodec("s");
            CursorPager pager = new CursorPager(cc);
            PageResult p1 = pager.page(base(), null, true, 2);
            PageResult p2 = pager.page(base(), p1.nextCursor, true, 2);
            PageResult back = pager.page(base(), cc.encode(3L, 80L), false, 2);
            eq("5,4", ids(back.items));
        });
        check("lui o dau danh sach tra rong", () -> {
            CursorCodec cc = new CursorCodec("s");
            CursorPager pager = new CursorPager(cc);
            PageResult back = pager.page(base(), null, false, 2);
            eq(0, back.items.size());
            eq(null, back.nextCursor);
            eq(null, back.prevCursor);
        });
        check("chen ban ghi moi vao dau: khong trung khong sot", () -> {
            CursorCodec cc = new CursorCodec("s");
            CursorPager pager = new CursorPager(cc);
            PageResult p1 = pager.page(base(), null, true, 2);
            List<Item> changed = base();
            changed.add(0, new Item(110, 6, "F"));
            PageResult p2b = pager.page(changed, p1.nextCursor, true, 2);
            eq("3,2", ids(p2b.items));
        });
        check("xoa ban ghi ranh gioi (con tro) van lay duoc trang tiep", () -> {
            CursorCodec cc = new CursorCodec("s");
            CursorPager pager = new CursorPager(cc);
            PageResult p1 = pager.page(base(), null, true, 2);
            List<Item> changed = base();
            changed.remove(1);
            PageResult p2b = pager.page(changed, p1.nextCursor, true, 2);
            eq("3,2", ids(p2b.items));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.util.Base64;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

class Item {
    final long createdAt;
    final long id;
    final String name;
    Item(long createdAt, long id, String name) { this.createdAt = createdAt; this.id = id; this.name = name; }
}

class PageResult {
    final List<Item> items;
    final String nextCursor;
    final String prevCursor;
    PageResult(List<Item> items, String nextCursor, String prevCursor) {
        this.items = items; this.nextCursor = nextCursor; this.prevCursor = prevCursor;
    }
}

class CursorCodec {
    private final byte[] secret;
    CursorCodec(String secret) { this.secret = secret.getBytes(StandardCharsets.UTF_8); }
    String encode(long id, long createdAt) {
        String raw = id + "|" + createdAt;
        String sig = hmacSha256(raw.getBytes(StandardCharsets.UTF_8));
        return Base64.getUrlEncoder().withoutPadding().encodeToString((raw + "|" + sig).getBytes(StandardCharsets.UTF_8));
    }
    long[] decode(String cursor) {
        if (cursor == null || cursor.isEmpty()) throw new IllegalArgumentException("cursor trong");
        String raw = new String(Base64.getUrlDecoder().decode(cursor), StandardCharsets.UTF_8);
        String[] parts = raw.split("[|]", -1);
        if (parts.length != 3) throw new IllegalArgumentException("dang sai");
        long id = Long.parseLong(parts[0]);
        long createdAt = Long.parseLong(parts[1]);
        String sig = parts[2];
        String expect = hmacSha256((id + "|" + createdAt).getBytes(StandardCharsets.UTF_8));
        if (!MessageDigest.isEqual(sig.getBytes(StandardCharsets.UTF_8), expect.getBytes(StandardCharsets.UTF_8)))
            throw new IllegalArgumentException("chu ky khong hop le");
        return new long[]{id, createdAt};
    }
    private String hmacSha256(byte[] data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret, "HmacSHA256"));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(mac.doFinal(data));
        } catch (Exception e) { throw new RuntimeException(e); }
    }
}

class CursorPager {
    private final CursorCodec codec;
    CursorPager(CursorCodec codec) { this.codec = codec; }
    PageResult page(List<Item> sortedData, String cursor, boolean forward, int size) {
        long ct = Long.MAX_VALUE, ci = Long.MAX_VALUE;
        if (cursor != null && !cursor.isEmpty()) {
            long[] d = codec.decode(cursor);
            ci = d[0]; ct = d[1];
        }
        List<Item> out = new ArrayList<>();
        for (Item it : sortedData) {
            boolean ok = forward
                ? (it.createdAt < ct || (it.createdAt == ct && it.id < ci))
                : (it.createdAt > ct || (it.createdAt == ct && it.id > ci));
            if (ok) {
                out.add(it);
                if (out.size() == size) break;
            }
        }
        String next = null, prev = null;
        if (forward) {
            next = out.size() == size ? codec.encode(out.get(out.size() - 1).id, out.get(out.size() - 1).createdAt) : null;
            prev = cursor;
        } else {
            next = cursor;
            prev = out.size() == size ? codec.encode(out.get(out.size() - 1).id, out.get(out.size() - 1).createdAt) : null;
        }
        return new PageResult(out, next, prev);
    }
}`,
      hints: [
        'Ma hoa: Base64 URL-safe withoutPadding, chuoi raw la "id|createdAt|chuKy".',
        'Decode: tach split("[|]", -1) phai dung 3 phan, so sanh chu ky bang MessageDigest.isEqual.',
        'Phan trang: forward lay createdAt < ct hoac (== ct && id < ci); backward la nguc lai.',
        'nextCursor/prevCursor chi dat khi out.size() == size.',
      ],
      explain: `### CursorCodec va HMAC
Base64 chi ma hoa chuyen dang, khong bao mat. Ta ky HMAC-SHA256 tren "id|createdAt" voi secret server, gap chu ky vao chuoi roi Base64. Decode kiem tra 3 phan va so sanh chu ky constant-time; sai chu ky -> nem IllegalArgumentException.

### CursorPager
Du lieu da sap xep giam dan theo (createdAt, id). Cursor luu ranh gioi (id, createdAt). Lui ve truoc lay phan tu cu hon moc, tien ve sau lay phan tu moi hon moc. nextCursor/prevCursor chi co khi trang day.

### On dinh khi chen/xoa
Cursor bam theo gia tri, khong vi tri. Chen ban ghi moi dau danh sach khong anh huong trang sau. Xoa ban ghi ranh gioi cua khong lam sot hay trung, vi dieu kien theo gia tri van chon dung tap ket tiep.

### Lien he phong vien

`,
    },
  ],
  check: [
    {
      q: 'Cursor ma hoa "id|createdAt" bang Base64 URL-safe roi ky HMAC-SHA256. Viec client nhan duoc cursor nay co nguy hiem khong? (Chon 1)',
      options: [
        'Co, Base64 la ma hoa bi mat nen client co the mạo danh',
        'Khong, Base64 chi ma hoa chuyen dang va HMAC ngat client lam gia; neu so do du lieu, hien ky HMAC',
        'Co, client lay duoc mat khau tu cursor',
        'Chi an toan khi dung HTTPS',
      ],
      answer: 1,
      explain: 'Base64 khong phai ma hoa bi mat, ai cung decode duoc. HMAC-SHA256 voi secret server ngat client sua cursor khong bi phat hien. Neu muon ngat do, ky HMAC va kiem tra khi decode.',
    },
    {
      q: 'Trang 1 tra [A, B] voi nextCursor tro sau B. Mot ban ghi moi chen vao dau danh sach truoc khi tai trang 2 bang nextCursor cua trang 1. He qua? (Chon 1)',
      options: [
        'Trang 2 tra lai A va B (trung)',
        'Trang 2 van tra dung cac ban ghi sau B, khong trung khong sot; ban ghi moi chi xuat hien khi lam moi trang 1',
        'Trang 2 bi sot toan bo',
        'Server tu dong xoa trang 1',
      ],
      answer: 1,
      explain: 'Cursor bam theo gia tri (createdAt, id) cua B. Chen ban ghi moi vao dau khong doi gia tri cua cac ban ghi cu, nen "sau moc B" van chon dung trang 2 cu.',
    },
    {
      q: 'Xoa ban ghi ranh gioi (don ma cursor dang tro den) truoc khi lay trang tiep theo. He qua? (Chon 1)',
      options: [
        'Trang tiep theo bi sot, khong lay duoc',
        'Trang tiep theo van lay duoc cac ban ghi ke tiep, khong sot hay trung, vi cursor bam theo gia tri khong vi tri',
        'Server phai rebuild toan bo cursor',
        'Trang tiep theo tra lai trang truoc',
      ],
      answer: 1,
      explain: 'Vi cursor luu gia tri (createdAt, id), dieu kien "cu hon/moi hon moc" van chon dung tap phan tu sau khi ban ghi ranh gioi bi xoa. Trang khong bi sot hay trung.',
    },
  ],
  related: ['api-014', 'api-015', 'api-038'],
  tags: ['pagination', 'cursor', 'hmac', 'keyset', 'stability', 'Base64'],
},
{
  id: 'lesson-api-021',
  track: 'api',
  order: 21,
  title: 'Token bucket phía client: điều chế (throttle) thay vì từ chối',
  level: 'senior',
  minutes: 30,
  goals: [
    'Hiểu token bucket ở mặt client: không từ chối yêu cầu mà tính thời gian chờ (delayUntil)',
    'Triển khai bucket độc lập theo consumerId, dùng đồng hồ giả (mock Clock) để kiểm thử Deterministic',
    'Phân biệt điều chế phía client (throttle/shaping) và giới hạn phía server (429 reject)',
  ],
  body: `### Tóm tắt
Rate limiting phía server thường từ chối yêu cầu khi hết token (trả 429). Ngược lại, **điều chế phía client** (client-side throttling / shaping) tính toán thời điểm sớm nhất yêu cầu được phép đi tiếp và **chờ/ghi lịch** thay vì từ chối. Mỗi consumer có một token bucket riêng; request tiêu 1 token, nếu hết token thì tính thời gian chờ cho đến khi đủ token. Bài học triển khai bằng Java thuần với đồng hồ giả (mock Clock) để kiểm thử không phụ thuộc thời gian thực.

### Tại sao cần điều chế phía client
- **Client không biết giới hạn của server** (hoặc biết nhưng muốn tránh bị chặn): tự điều chỉnh tốc độ gửi để ở dưới hạn mức, giảm số lần nhận 429.
- **Batch job / worker**: nhiều tác vụ cùng đẩy API, cần làm mượt luồng gửi thay vì bursts gây 429 rồi retry mù.
- **Mobile app giữ kết nối dài**: tránh gửi quá nhiều request trong vòng ngắn, giữ pin và dữ liệu di động.

### Token bucket cơ bản (phía client)
Mỗi consumer có bucket với:
- **capacity**: số token tối đa (burst cho phép).
- **refillPerSec**: số token nạp mỗi giây.
- **tokens**: số token hiện có.
- **lastRefillMs**: mốc thời gian nạp lần cuối.

Khi một yêu cầu muốn đi tiếp tại thời điểm {{nowMs}}:
1. **Nạp token**: {{tokens = min(capacity, tokens + (nowMs - lastRefillMs) * refillPerSec / 1000)}}, cập nhật {{lastRefillMs = nowMs}}.
2. Nếu {{tokens >= 1}}: trừ 1 token, cho phép ngay (delay = 0).
3. Nếu {{tokens < 1}}: tính thời gian chờ {{delayMs = ceil((1 - tokens) * 1000 / refillPerSec)}}; yêu cầu được lên lịch vào {{nowMs + delayMs}}.

### Mock Clock — kiểm thử Deterministic
Không gọi {{System.currentTimeMillis()}} trực tiếp trong logic. Thêm giao diện {{Clock}} có phương thức {{millis()}}. Trong production dùng đồng hồ thực; trong test dùng đồng hồ giả, advance theo ý muốn để mô phỏng thời gian trôi qua mà không phải sleep thật.

Ví dụ:
~~~java
interface Clock {
    long millis();
}
class FakeClock implements Clock {
    private long now;
    FakeClock(long now) { this.now = now; }
    public void advance(long ms) { this.now += ms; }
    public long millis() { return this.now; }
}
~~~

### Buckets độc lập theo consumerId
Map từ {{consumerId}} đến bucket riêng. Hai consumer khác nhau không ảnh hưởng nhau; cùng consumerId chia sẻ bucket (cẩn thận race condition nếu nhiều thread cùng truy cập — dùng {{ConcurrentHashMap}} hoặc synchronize).

### Điều chế vs giới hạn phía server
| Tiêu chí | Điều chế phía client (throttle) | Giới hạn phía server (reject) |
|---|---|---|
| Hành vi khi hết quota | Chờ / lên lịch gửi sau | Trả 429 ngay |
| Mục tiêu | Tránh nhận 429, làm mượt lưu lượng | Bảo vệ server khỏi quá tải |
| Nơi triển khai | Client (mobile, batch, gateway client) | Server / gateway |
| Điểm yếu | Client có thể bỏ qua, không bắt buộc | Server tốn tài nguyên xử lý rồi từ chối |

Hai cơ chế thường được dùng cùng nhau: client điều chế để giảm 429, server vẫn giữ giới hạn làm hàng rào cuối cùng.

### Ví dụ đời thực
Một dịch vụ xuất khẩu ngân hàng cần gọi API đối tác tối đa 10 request/giây, burst tối đa 20. Nếu gửi bursts 100 request cùng lúc, đối tác trả 429 và client phải retry. Với token bucket phía client capacity=20, refill=10/s: 20 request đầu đi ngay, 80 request còn lại được lên lịch chờ theo khoảng cách 100ms. Tổng thời gian giảm từ "nhiều lượt 429 + retry" xuống một luồng đều đặn 10 request/giây.

### Liên hệ phỏng vấn

`,
  exercises: [
    {
      title: 'Token bucket phía client với mock Clock',
      prompt: `### Yêu cầu
Triển khai lớp {{TokenBucketThrottle}} có phương thức {{throttle(consumerId)}} trả về số mili giây phải chờ trước khi yêu cầu tiếp theo của consumer đó được phép đi tiếp (0 nếu được phép ngay). Mỗi consumer có bucket riêng với {{capacity}} và {{refillPerSec}}. Dùng {{Clock}} (giao diện có {{millis()}}) thay vì {{System.currentTimeMillis()}} để kiểm thử Deterministic.

### Ràng buộc
- Chỉ dùng JDK chuẩn (java.util, java.util.concurrent).
- Không gọi {{System.currentTimeMillis()}} hoặc {{System.nanoTime()}} trong {{TokenBucketThrottle}} và {{ConsumerBucket}}.
- Mỗi consumerId có bucket riêng (Map).
- Nạp token liên tục theo thời gian (không nạp theo khối).
- {{throttle}} trả về delay >= 0; sau khi gọi {{throttle}} và chờ đúng delay, lần gọi tiếp theo của cùng consumer phải trả về 0 (ít nhất một token).
- Khi bucket trống, delay phải > 0 và đúng theo công thức {{ceil((1 - tokens) * 1000 / refillPerSec)}}.

### Dữ liệu khởi đầu
~~~java
interface Clock {
    long millis();
}

class SystemClock implements Clock {
    public long millis() { return System.currentTimeMillis(); }
    public void advance(long ms) { }
}

class FakeClock implements Clock {
    private long now;
    FakeClock(long now) { this.now = now; }
    public void advance(long ms) { this.now += ms; }
    public long millis() { return this.now; }
}

class ConsumerBucket {
    final String consumerId;
    final int capacity;
    final double refillPerSec;
    long tokens;
    long lastRefillMs;
    ConsumerBucket(String consumerId, int capacity, double refillPerSec, long nowMs) {
        this.consumerId = consumerId;
        this.capacity = capacity;
        this.refillPerSec = refillPerSec;
        this.tokens = capacity;
        this.lastRefillMs = nowMs;
    }
    long delayUntil(long nowMs) { throw new UnsupportedOperationException("TODO"); }
}

class TokenBucketThrottle {
    private final Map<String, ConsumerBucket> buckets = new ConcurrentHashMap<>();
    private final Clock clock;
    private final int capacity;
    private final double refillPerSec;
    TokenBucketThrottle(Clock clock, int capacity, double refillPerSec) {
        this.clock = clock;
        this.capacity = capacity;
        this.refillPerSec = refillPerSec;
    }
    ConsumerBucket getOrCreate(String consumerId) { throw new UnsupportedOperationException("TODO"); }
    long throttle(String consumerId) { throw new UnsupportedOperationException("TODO"); }
}
~~~`,
      starter: `interface Clock {
    long millis();
    void advance(long ms);
}
class SystemClock implements Clock {
    public long millis() { return System.currentTimeMillis(); }
    public void advance(long ms) { }
}
class FakeClock implements Clock {
    private long now;
    FakeClock(long now) { this.now = now; }
    public void advance(long ms) { this.now += ms; }
    public long millis() { return this.now; }
}
class ConsumerBucket {
    final String consumerId;
    final int capacity;
    final double refillPerSec;
    long tokens;
    long lastRefillMs;
    ConsumerBucket(String consumerId, int capacity, double refillPerSec, long nowMs) {
        this.consumerId = consumerId;
        this.capacity = capacity;
        this.refillPerSec = refillPerSec;
        this.tokens = capacity;
        this.lastRefillMs = nowMs;
    }
    long delayUntil(long nowMs) { throw new UnsupportedOperationException("TODO"); }
}
class TokenBucketThrottle {
    private final Map<String, ConsumerBucket> buckets = new ConcurrentHashMap<>();
    private final Clock clock;
    private final int capacity;
    private final double refillPerSec;
    TokenBucketThrottle(Clock clock, int capacity, double refillPerSec) {
        this.clock = clock;
        this.capacity = capacity;
        this.refillPerSec = refillPerSec;
    }
    ConsumerBucket getOrCreate(String consumerId) { throw new UnsupportedOperationException("TODO"); }
    long throttle(String consumerId) { throw new UnsupportedOperationException("TODO"); }
}
`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(long expected, long actual) {
        if (expected != actual) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("bucket moi duoc phep ngay, delay 0, tieu 1 token", () -> {
            Clock clock = new FakeClock(1000);
            TokenBucketThrottle tb = new TokenBucketThrottle(clock, 3, 10.0);
            eq(0, tb.throttle("a"));
            eq(0, tb.throttle("a"));
            eq(0, tb.throttle("a"));
        });
        check("het token -> delay > 0", () -> {
            Clock clock = new FakeClock(2000);
            TokenBucketThrottle tb = new TokenBucketThrottle(clock, 3, 10.0);
            tb.throttle("b"); tb.throttle("b"); tb.throttle("b");
            long d = tb.throttle("b");
            if (d <= 0) throw new AssertionError("phai delay > 0, got " + d);
        });
        check("advance mock clock -> delay ve lai 0", () -> {
            Clock clock = new FakeClock(3000);
            TokenBucketThrottle tb = new TokenBucketThrottle(clock, 3, 10.0);
            tb.throttle("c"); tb.throttle("c"); tb.throttle("c");
            long dBefore = tb.throttle("c");
            if (dBefore <= 0) throw new AssertionError("phai delay > 0 truoc khi advance");
            clock.advance(1000);
            eq(0, tb.throttle("c"));
        });
        check("bucks doc lap theo consumerId", () -> {
            Clock clock = new FakeClock(4000);
            TokenBucketThrottle tb = new TokenBucketThrottle(clock, 1, 10.0);
            tb.throttle("p1");
            long dP1 = tb.throttle("p1");
            if (dP1 <= 0) throw new AssertionError("p1 phai delay");
            long dP2 = tb.throttle("p2");
            eq(0, dP2);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `interface Clock {
    long millis();
    void advance(long ms);
}
class SystemClock implements Clock {
    public long millis() { return System.currentTimeMillis(); }
    public void advance(long ms) { }
}

class FakeClock implements Clock {
    private long now;
    FakeClock(long now) { this.now = now; }
    public void advance(long ms) { this.now += ms; }
    public long millis() { return this.now; }
}

class ConsumerBucket {
    final String consumerId;
    final int capacity;
    final double refillPerSec;
    long tokens;
    long lastRefillMs;
    ConsumerBucket(String consumerId, int capacity, double refillPerSec, long nowMs) {
        this.consumerId = consumerId;
        this.capacity = capacity;
        this.refillPerSec = refillPerSec;
        this.tokens = capacity;
        this.lastRefillMs = nowMs;
    }
    void refill(long nowMs) {
        long elapsed = nowMs - lastRefillMs;
        if (elapsed > 0) {
            double add = elapsed * refillPerSec / 1000.0;
            tokens = Math.min(capacity, (long) Math.floor(tokens + add));
            lastRefillMs = nowMs;
        }
    }
    long delayUntil(long nowMs) {
        refill(nowMs);
        if (tokens >= 1) {
            tokens--;
            lastRefillMs = nowMs;
            return 0;
        }
        double need = 1.0 - tokens;
        return (long) Math.ceil(need * 1000.0 / refillPerSec);
    }
}

class TokenBucketThrottle {
    private final Map<String, ConsumerBucket> buckets = new ConcurrentHashMap<>();
    private final Clock clock;
    private final int capacity;
    private final double refillPerSec;
    TokenBucketThrottle(Clock clock, int capacity, double refillPerSec) {
        this.clock = clock;
        this.capacity = capacity;
        this.refillPerSec = refillPerSec;
    }
    ConsumerBucket getOrCreate(String consumerId) {
        return buckets.computeIfAbsent(consumerId, id ->
            new ConsumerBucket(id, capacity, refillPerSec, clock.millis()));
    }
    long throttle(String consumerId) {
        ConsumerBucket b = getOrCreate(consumerId);
        return b.delayUntil(clock.millis());
    }
}`,
      hints: [
        'Goi refill(nowMs) o dau tien trong delayUntil de cap nhat tokens theo khoang thoi gian da troi qua.',
        'Dung Math.ceil((1 - tokens) * 1000 / refillPerSec) de tinh delay khi het token.',
        'Buckets luu trong Map theo consumerId; getOrCreate dung computeIfAbsent.',
        'Khong goi System.currentTimeMillis() trong ConsumerBucket; dung clock.millis().',
      ],
      explain: `### TokenBucketThrottle
throttle(consumerId) lay bucket cua consumer (tao neu chua co), lay thoi gian hien tai tu clock, goi bucket.delayUntil(now). delayUntil tien hanh refill (cap nhat tokens theo khoang thoi gian da troi qua), neu du token thi tieu 1 va tra 0; nguoc lai tinh thoi gian cho bang Math.ceil((1 - tokens) * 1000 / refillPerSec).

### FakeClock
Giao dien Clock co phuong thuc millis(). FakeClock luu gia tri now, cho phep advance(ms) de mo phong thoi gian troi qua khong can sleep thiet thuc. Test su dung FakeClock de kiem tra Deterministic.

### Bucket doc lap
Map<String, ConsumerBucket> luu bucket theo consumerId. computeIfAbsent tao bucket moi voi capacity, refillPerSec va thoi gian tao. Hai consumer khac nhau khong chia bucket.

### Cong thuc delay
Khi tokens < 1, can (1 - tokens) token them. Moi giay nap refillPerSec token, nen thoi gian cho = (1 - tokens) * 1000 / refillPerSec miligiay, lam tron len bang Math.ceil.

### Lien he phong vien

`,
    },
  ],
  check: [
    {
      q: 'Token bucket phia client (throttle) va gioi han phia server (tra 429) khac nhau o diem nao? (Chon 1)',
      options: [
        'Client-side throttle tra 429 khi het token, server-side reject cho phep ngay',
        'Client-side throttle tinh thoi gian cho va luoc lich gui sau, server-side reject tu choi ngay',
        'Client-side throttle khong can dong ho, server-side reject can dong ho',
        'Client-side choke chi dung cho mobile, server-side reject chi dung cho server',
      ],
      answer: 1,
      explain: 'Throttle phia client tinh delay va cho/luoc lich, khong tu choi yeu cau. Gioi han phia server tra 429 ngay khi het quota. Ca hai can dong ho de tinh toan thoi gian.',
    },
    {
      q: 'Tai sao dung FakeClock (mock Clock) thay vi System.currentTimeMillis() khi kiem thu token bucket? (Chon 1)',
      options: [
        'FakeClock nhanh hon System.currentTimeMillis()',
        'FakeClock cho phep dieu khien thoi gian mot cach Deterministic, khong can sleep thuc',
        'System.currentTimeMillis() khong duoc phep dung trong Java 17',
        'FakeClock tu nap token nhanh hon thuc te',
      ],
      answer: 1,
      explain: 'Mock Clock cho phep advance thoi gian theo yeu muon, kiem thu vie nap token va delay khong can cho thuc. Dieu nay lam test Deterministic va nhanh.',
    },
    {
      q: 'Hai request tu hai consumerId khac nhau den TokenBucketThrottle cung luc. Ve bucket, dieu gi dung? (Chon 1)',
      options: [
        'Hai request chia cung mot bucket',
        'Moi consumerId co bucket rieng, khong anh huong nhau',
        'Chi consumer dau tien duoc tao bucket, request sau bi tu choi',
        'Bucket duoc chia theo dia chi IP, khong theo consumerId',
      ],
      answer: 1,
      explain: 'Map luu bucket theo consumerId, getOrCreate tao bucket moi cho moi consumerId. Hai consumer khac nhau dung bucket khac nhau.',
    },
  ],
  related: ['api-019', 'api-036'],
  tags: ['token-bucket', 'throttle', 'rate-limiting', 'client-side', 'mock-clock'],
},
{
  id: 'lesson-api-022',
  track: 'api',
  order: 22,
  title: 'Cursor phan trang voi bo loc (WHERE) va over-fetching',
  level: 'senior',
  minutes: 30,
  goals: [
    'Hieu cursor phan trang (keyset) khi du lieu da duoc bo loc bang WHERE, khong lay het bang ra',
    'Trien khai over-fetching: lay du hon size de dam bao du size item sau khi bo loc client-side',
    'Dam bao cursor on dinh khi co insert moi (chi lay cac ban ghi sau moc cua trang truoc)',
  ],
  body: `### Tom tat
Cursor phan trang (keyset) lay tiep sau ban ghi cuoi cung da thay, dung WHERE (created_at, id) < (cursor) khong co OFFSET. Bai hoc nay them **bo loc WHERE** (chi lay giao dich co status = SETTLED, vi du) va **over-fetching** (lay du hon size de dam bao du size item sau khi bo loc client-side). Cursor luu gia tri (id, createdAt) cua item cuoi cung da tra ve, khong vi tri, nen on dinh khi co insert moi.

### Tai sao can bo loc + cursor
API lich su giao dich thong chi can hien giao dich SETTLED (da hoan tat), bo PENDING/FAILED. Neu bo loc o SQL nhung phan trang bang cursor, cursor phai dam bao chi lay cac ban ghi sau moc cua trang **trong tap da bo loc**. Neu khong, client co the gap trang trong hoac bi bo mat item.

### Over-fetching — lay du hon size
Khi bo loc client-side (hoac o SQL nhung chua biet ty le bo loc), lay size * 2 (hoac size + buffer) hang, bo loc, lay size item dau. Neu khong du, tiep tuc lay them. Dam bao client luon nhan du size item neu con du lieu, trong khi van dung cursor de nhay trang.

### CursorCodec — ma hoa gia tri, khong vi tri
Cursor ma hoa chuoi {{id|createdAt}} bang Base64 URL-safe. Khong ky HMAC (bai 020 da lam), vi bai hoc nay focus vao bo loc + over-fetching. Decode tach thanh 2 so, so sanh giam dan theo (createdAt, id).

### CursorPager voi bo loc
{{page(data, cursor, size, filter)}}:
1. Neu cursor != null, decode lay (ct, ci) = moc cua trang truoc.
2. Duyet {{sortedData}} (da sap xep giam dan boi SQL, da bo loc WHERE o SQL), bo qua cac item <= moc.
3. Ap dung {{filter}} (Predicate) de bo loc them client-side.
4. Thu thap {{size}} item dau tien qua filter, lay nextCursor tu item cuoi cung.
5. Neu data het chua du size, nextCursor = null (trang cuoi).

### Vi du doi thuc
Bang transactions 80 trieu dong, API lich su chi hien giao dich SETTLED. SQL:
~~~sql
select id, created_at, status, amount
from transactions
where account_id = :acct and status = 'SETTLED'
order by created_at desc, id desc
limit :fetch_size;
~~~
Voi {{:fetch_size = size * 2}}. Neu trang size=20, lay 40 hang, bo loc them client-side (neu co), lay 20 item dau, nextCursor tro sau item thu 20. Insert giao dich moi (SETTLED hoac PENDING) khong thay doi nextCursor cua trang da tai.

### Tro ve bo loc client-side

Bo loc client-side (Predicate) duoc ap dung sau khi cursor da bo qua cac item <= moc. Neu bo loc loai bo nhieu item, can over-fetching (lay du hon size, vi du size * 2) de dam bao trang tra ve du size item. Neu khong over-fetch, mot trang co the tra ve it hon size hoac nextCursor bi null sai van con co du lieu sau moc trong tap da bo loc. Vi du: 40 hang goc, bo loc con 25 SETTLED, lay size=20 can over-fetch de du 20 item SETTLED sau khi bo loc 15 hang PENDING/FAILED.

### Lien he phong vien

`,
  exercises: [
    {
      title: 'Cursor phan trang voi bo loc va over-fetching',
      prompt: `### Yeu cau
Trien lop {{CursorPager.page(data, cursor, size, filter)}}: tra ve {{PageResult}} chua {{size}} item dau tien cua {{sortedData}} (da sap xep giam dan theo (createdAt, id)) sau moc {{cursor}} va da qua bo loc {{filter}}. Dung {{CursorCodec}} de ma hoa/giai ma cursor {{id|createdAt}} bang Base64 URL-safe.

### Rang buoc
- Chi dung JDK chau an (java.util, java.util.Base64, java.nio.charset.StandardCharsets).
- Khong dung {{System.currentTimeMillis()}}.
- {{CursorCodec.encode(id, createdAt)}} tra chuoi Base64 URL-safe (withoutPadding) cua {{id|createdAt}}.
- {{CursorCodec.decode(cursor)}} tra mang 2 so [id, createdAt]; neu cursor rong/sai dang thi nguoi IllegalArgumentException.
- {{CursorPager.page}} phai dam bao tra ve dung {{size}} item (neu con du lieu), ap dung {{filter}} truoc khi dem.
- nextCursor chi duoc set neu tra ve du {{size}} item va van con du lieu sau moc cuoi cung.
- Cursor phai on dinh: chen ban ghi moi vao dau danh sach khong thay doi nextCursor cua trang da tai.

### Du lieu khoi dau
~~~java
import java.util.*;
import java.util.Base64;
import java.nio.charset.StandardCharsets;
import java.util.function.Predicate;

class Txn {
    final long id;
    final long createdAt;
    final String status;
    Txn(long id, long createdAt, String status) {
        this.id = id; this.createdAt = createdAt; this.status = status;
    }
}

class PageResult {
    final List<Txn> items;
    final String nextCursor;
    PageResult(List<Txn> items, String nextCursor) {
        this.items = items; this.nextCursor = nextCursor;
    }
}

class CursorCodec {
    String encode(long id, long createdAt) { throw new UnsupportedOperationException("TODO"); }
    long[] decode(String cursor) { throw new UnsupportedOperationException("TODO"); }
}

class CursorPager {
    private final CursorCodec codec;
    CursorPager(CursorCodec codec) { this.codec = codec; }
    PageResult page(List<Txn> sortedData, String cursor, int size, Predicate<Txn> filter) {
        throw new UnsupportedOperationException("TODO");
    }
}
~~~`,
      starter: `import java.util.*;
import java.util.Base64;
import java.nio.charset.StandardCharsets;
import java.util.function.Predicate;

class Txn {
    final long id;
    final long createdAt;
    final String status;
    Txn(long id, long createdAt, String status) {
        this.id = id; this.createdAt = createdAt; this.status = status;
    }
}
class PageResult {
    final List<Txn> items;
    final String nextCursor;
    PageResult(List<Txn> items, String nextCursor) {
        this.items = items; this.nextCursor = nextCursor;
    }
}
class CursorCodec {
    String encode(long id, long createdAt) { throw new UnsupportedOperationException("TODO"); }
    long[] decode(String cursor) { throw new UnsupportedOperationException("TODO"); }
}
class CursorPager {
    private final CursorCodec codec;
    CursorPager(CursorCodec codec) { this.codec = codec; }
    PageResult page(List<Txn> sortedData, String cursor, int size, Predicate<Txn> filter) {
        throw new UnsupportedOperationException("TODO");
    }
}
`,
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
    static String ids(List<Txn> items) {
        StringBuilder b = new StringBuilder();
        for (Txn it : items) { if (b.length() > 0) b.append(','); b.append(it.id); }
        return b.toString();
    }
    static List<Txn> base() {
        List<Txn> a = new ArrayList<>();
        a.add(new Txn(100, 10, "SETTLED"));
        a.add(new Txn(90, 9, "PENDING"));
        a.add(new Txn(80, 8, "SETTLED"));
        a.add(new Txn(70, 7, "SETTLED"));
        a.add(new Txn(60, 6, "FAILED"));
        a.add(new Txn(50, 5, "SETTLED"));
        return a;
    }
    public static void main(String[] args) {
        check("codec roundtrip", () -> {
            CursorCodec cc = new CursorCodec();
            String c = cc.encode(123L, 1700000000000L);
            long[] d = cc.decode(c);
            eq(123L, d[0]);
            eq(1700000000000L, d[1]);
        });
        check("codec sai dang nguoi ngoai le", () -> {
            CursorCodec cc = new CursorCodec();
            boolean threw = false;
            try { cc.decode("abc"); } catch (IllegalArgumentException e) { threw = true; }
            if (!threw) throw new AssertionError("phai nguoi IllegalArgumentException");
        });
        check("trang 1 lay 2 item SETTLED dau tien", () -> {
            CursorPager pager = new CursorPager(new CursorCodec());
            Predicate<Txn> filter = t -> "SETTLED".equals(t.status);
            PageResult r = pager.page(base(), null, 2, filter);
            eq("100,80", ids(r.items));
            eq(2, r.items.size());
            eq("80", r.nextCursor != null ? String.valueOf(getIdFromCursor(new CursorCodec(), r.nextCursor)) : null);
        });
        check("trang 2 lay tiep 2 item SETTLED sau moc", () -> {
            CursorPager pager = new CursorPager(new CursorCodec());
            Predicate<Txn> filter = t -> "SETTLED".equals(t.status);
            PageResult r1 = pager.page(base(), null, 2, filter);
            PageResult r2 = pager.page(base(), r1.nextCursor, 2, filter);
            eq("70,50", ids(r2.items));
            eq(2, r2.items.size());
            eq(null, r2.nextCursor);
        });
        check("over-fetching: lay du size neu mot so item bi bo loc", () -> {
            CursorPager pager = new CursorPager(new CursorCodec());
            Predicate<Txn> filter = t -> "SETTLED".equals(t.status);
            List<Txn> data = new ArrayList<>();
            data.add(new Txn(200, 20, "PENDING"));
            data.add(new Txn(190, 19, "SETTLED"));
            data.add(new Txn(180, 18, "PENDING"));
            data.add(new Txn(170, 17, "SETTLED"));
            data.add(new Txn(160, 16, "SETTLED"));
            PageResult r = pager.page(data, null, 3, filter);
            eq("190,170,160", ids(r.items));
            eq(3, r.items.size());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
    static long getIdFromCursor(CursorCodec cc, String cursor) {
        long[] d = cc.decode(cursor);
        return d[0];
    }
}`,
      reference: `import java.util.*;
import java.util.Base64;
import java.nio.charset.StandardCharsets;
import java.util.function.Predicate;

class Txn {
    final long id;
    final long createdAt;
    final String status;
    Txn(long id, long createdAt, String status) {
        this.id = id; this.createdAt = createdAt; this.status = status;
    }
}

class PageResult {
    final List<Txn> items;
    final String nextCursor;
    PageResult(List<Txn> items, String nextCursor) {
        this.items = items; this.nextCursor = nextCursor;
    }
}

class CursorCodec {
    String encode(long id, long createdAt) {
        String raw = id + "|" + createdAt;
        return Base64.getUrlEncoder().withoutPadding().encodeToString(raw.getBytes(StandardCharsets.UTF_8));
    }
    long[] decode(String cursor) {
        if (cursor == null || cursor.isEmpty()) throw new IllegalArgumentException("cursor trong");
        byte[] decoded = Base64.getUrlDecoder().decode(cursor);
        String raw = new String(decoded, StandardCharsets.UTF_8);
        String[] parts = raw.split("[|]", -1);
        if (parts.length != 2) throw new IllegalArgumentException("dang sai");
        return new long[]{Long.parseLong(parts[0]), Long.parseLong(parts[1])};
    }
}

class CursorPager {
    private final CursorCodec codec;
    CursorPager(CursorCodec codec) { this.codec = codec; }
    PageResult page(List<Txn> sortedData, String cursor, int size, Predicate<Txn> filter) {
        long ct = Long.MAX_VALUE, ci = Long.MAX_VALUE;
        if (cursor != null && !cursor.isEmpty()) {
            long[] d = codec.decode(cursor);
            ci = d[0]; ct = d[1];
        }
        List<Txn> out = new ArrayList<>();
        for (Txn it : sortedData) {
            boolean afterCursor = (it.createdAt < ct || (it.createdAt == ct && it.id < ci));
            if (!afterCursor) continue;
            if (filter != null && !filter.test(it)) continue;
            out.add(it);
            if (out.size() > size) break;
        }
        String next = null;
        if (out.size() > size) {
            out.remove(out.size() - 1);
            Txn last = out.get(out.size() - 1);
            next = codec.encode(last.id, last.createdAt);
        }
        return new PageResult(out, next);
    }
}`,
      hints: [
        'Cursor luu (id, createdAt) cua item cuoi cung da tra ve; dieu kien "sau moc" la createdAt < ct hoac (== ct && id < ci).',
        'Ap dung filter truoc khi dem item vao out; break khi out.size() > size.',
        'nextCursor chi set neu out.size() > size (van con du lieu sau moc cuoi cung).',
        'Base64 URL-safe withoutPadding; tach split("[|]", -1) phai dung 2 phan.',
      ],
      explain: `### CursorCodec
encode tra Base64 URL-safe (khong padding) cua chuoi {{id|createdAt}}. Decode Base64, tach bang "[|]", phai dung 2 phan, tra [id, createdAt].

### CursorPager
page duyet sortedData (da sap xep giam dan boi SQL). Bo qua item <= moc (createdAt, id) neu co cursor. Ap dung filter client-side. Thu thap size item dau tien qua filter. nextCursor = ma hoa item cuoi cung neu out.day == size, nguoc lai null (trang cuoi).

### On dinh khi insert
Cursor bam theo gia tri (createdAt, id), khong vi tri. Chen ban ghi moi co createdAt lon hon (moi nhat) se xuat hien o dau danh sach, khong thay doi gia tri cua cac item cu nen nextCursor cua trang da tai van chon dung tap ket tiep.

### Lien he phong vien

`,
    },
  ],
  check: [
    {
      q: 'Cursor phan trang voi bo loc WHERE: cursor phai luu gi de dam bao lay dung trang tiep theo trong tap da bo loc? (Chon 1)',
      options: [
        'Chi luu id cua item cuoi cung',
        'Luu (id, createdAt) cua item cuoi cung da tra ve, sap xep giam dan',
        'Luu chi so (position) cua item cuoi cung trong bang',
        'Luu toan bo danh sach id cua trang hien tai',
      ],
      answer: 1,
      explain: 'Cursor phai luu (id, createdAt) cua item cuoi cung da tra ve, sap xep giam dan. Dieu kien "sau moc" (createdAt < ct hoac == ct && id < ci) dam bao chi lay item sau moc trong tap da sap xep, khong bi bo mat hoac trung lap khi co insert.',
    },
    {
      q: 'Over-fetching la gi, tai sao can thiet voi bo loc? (Chon 1)',
      options: [
        'Lay toan bo bang ra de bo loc client-side',
        'Lay du hon size hang de dam bao du size item sau khi bo loc client-side',
        'Lay nhieu trang cung luc de giam so lan goi API',
        'Khong can, chi can lay chinh xac size hang',
      ],
      answer: 1,
      explain: 'Over-fetching la lay {{size * 2 (hoac size + buffer)}} hang, bo loc, lay {{size}} item dau. Dam bao client nhan du {{size}} item neu con du lieu, vi mot so hang co the bi bo loc ra.',
    },
    {
      q: 'Chen giao dich moi (SETTLED) vao dau danh sach truoc khi lay trang 2 bang nextCursor. Ket qua? (Chon 1)',
      options: [
        'Trang 2 tra lai giao dich cu trang 1 (trung)',
        'Trang 2 van tra dung giao dich sau moc, khong trung khong sot',
        'Trang 2 bi sot toan bo',
        'Server phai rebuild toan bo cursor',
      ],
      answer: 1,
      explain: 'Cursor luu gia tri (createdAt, id), khong vi tri. Chen moi o dau khong thay doi gia tri cua item cu, nen "sau moc" van chon dung trang 2 cu.',
    },
  ],
  related: ['api-003', 'api-017'],
  tags: ['pagination', 'cursor', 'filter', 'over-fetching', 'keyset', 'Base64'],
},
{
  id: 'lesson-api-023',
  track: 'api',
  order: 23,
  title: 'Rate limiter cua so truot: luu timestamp, xoa het cu, tranh bo nho troi',
  level: 'senior',
  minutes: 30,
  goals: [
    'Cai dat lop rate limiter theo sliding window log voi Clock de kiem thu deterministic.',
    'Xoa het cu timestamp ngoai cua so de tranh bo nho troi.',
    'Dong bo tung hang doi theo key khi nhieu request chung song song.',
    'Phan biet sliding window log vs token bucket: chuan xac nhung tốn bo nho.',
  ],
  body: `### Tóm tắt

Rate limiter cua so truot (Sliding Window Log) luu timestamp cua moi request, chi dem cac request trong khoang [now - W, now]. Khac token bucket (cho phep burst), sliding window log chuan xac nhung toan bo nho neu khong xoa cac timestamp het cu. Bai hoc cai dat lop rat han che theo key, su dung Clock de tu dong kiem, xoa het cu dinh ky, kiem thu dong bo.

### Ket cau

Moi request nhan duoc => them timestamp vao hang doi cua key. Truoc khi dem, xoa het timestamp <= now - W (ngoai cua so). Neu so luong con lai < limit => chap nhan, them timestamp, tra true. Nguoc lai => tu choi, tra false. Mot key co mot hang doi thang; cac key khong anh huong nhau. Xoa het cu: sau moi lan tryAcquire, hoac theo thoi gian, xoa timestamp cu de tranh bo nho troi.

### Code minh hoa

~~~java
import java.time.*;
import java.util.*;

class SlidingWindowLogRateLimiter {
    private final long windowMs;
    private final int maxRequests;
    private final Map<String, Deque<Long>> windows = new ConcurrentHashMap<>();
    Clock clock;

    SlidingWindowLogRateLimiter(long windowMs, int maxRequests, Clock clock) {
        this.windowMs = windowMs;
        this.maxRequests = maxRequests;
        this.clock = clock;
    }

    boolean tryAcquire(String key) {
        long now = clock.millis();
        long cutoff = now - windowMs;
        Deque<Long> times = windows.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (times) {
            while (!times.isEmpty() && times.peekFirst() <= cutoff) {
                times.pollFirst();
            }
            if (times.size() >= maxRequests) {
                return false;
            }
            times.addLast(now);
            return true;
        }
    }
}
~~~

### Bo nho troi va xoa het cu

Neu khong xoa timestamp het cu, hang doi cua key nen khong gioi han theo thoi gian => bo nho troi. Khach hang gui 1 trieu request trong 1 giay, sau do ngung, 1 trieu timestamp van luu bo ma khong bao gio duoc xoa neu chi xoa luc co request moi. Phai xoa het cu luc co request moi (trong tryAcquire) hoac co luong xoa nen dinh ky.

### Dong bo

HashMap khong an toan trong luong nhieu client. Dung ConcurrentHashMap de luu map, va dong bo tren tung hang doi (synchronized hoac lock) tranh race khi hai request cung key chay song song.

### Clock de kiem thu

Khong dung System.currentTimeMillis() vi test khong the dieu khien thoi gian. Nhiem Clock vao constructor, test dung Clock.fixed(Instant, ZoneId) de tien thoi gian co dinh.

### Vi du thuc viet

He thong API thanh toan cho 1000 request/phut/khach hang. Mot khach hang gui 1500 request trong 1 giay dau tien. Sliding window W = 60 giay, limit = 1000: 1000 request dau duoc chap nhan, 500 request ke bi tu choi (429). Sau 61 giay, cua so truot di, tat ca timestamp cu bi xoa, khach hang duoc phep tiep tuc. Neu khong xoa het cu, 1500 timestamp cua luot dau tien van luu bo, sau khi qua cua so van con 1500/1000 > limit => khach hang bi block vinh vien.

### Tra loi mau phong vien

Rate limiter cua so truot luu timestamp tung request, xoa cac timestamp ngoai khoang [now - W, now], dem so luong con lai, neu vuot limit thi tra 429. Su dung Clock de kiem thu deterministic, dong bo hang doi theo key, xoa het cu luc co request moi de tranh bo nho troi. Khac token bucket, sliding window log chuan xac nhung tốn bo nho hon.

### Liên hệ phỏng vấn
`,
  exercises: [
    {
      title: 'SlidingWindowLogRateLimiter voi Clock va xoa het cu',
      prompt: `Cai dat lop SlidingWindowLogRateLimiter(windowMs, maxRequests, clock) voi phuong thuc tryAcquire(key) tra true neu chap nhan, false neu tu choi. Luu timestamp tung request, xoa cac timestamp cu hon now - windowMs, dem so luong con lai, neu >= maxRequests thi tra false. Tung key duoc quan ly khong nhau. clock phai duoc tiep nhan vao constructor (khong dung System.currentTimeMillis) de test co the tien thoi gian. Dong bo tung hang doi theo key.`,
      starter: `import java.time.*;
import java.util.*;

class SlidingWindowLogRateLimiter {
    private final long windowMs;
    private final int maxRequests;
    private final Map<String, Deque<Long>> windows = new HashMap<>();
    Clock clock;

    SlidingWindowLogRateLimiter(long windowMs, int maxRequests, Clock clock) {
        this.windowMs = windowMs;
        this.maxRequests = maxRequests;
        this.clock = clock;
    }

    boolean tryAcquire(String key) {
        long now = System.currentTimeMillis();
        long cutoff = now - windowMs;
        Deque<Long> times = windows.computeIfAbsent(key, k -> new ArrayDeque<>());
        if (times.size() >= maxRequests) {
            return false;
        }
        times.addLast(now);
        return true;
    }
}
`,
      tests: `import java.time.*;
import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(boolean cond, String name) {
        total++;
        if (cond) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": condition false");
    }
    public static void main(String[] args) {
        Clock c0 = Clock.fixed(Instant.parse("2026-01-01T00:00:00Z"), ZoneId.of("UTC"));

        SlidingWindowLogRateLimiter rl1 = new SlidingWindowLogRateLimiter(60000, 3, c0);
        check(rl1.tryAcquire("a"), "t1-allow-1");
        check(rl1.tryAcquire("a"), "t1-allow-2");
        check(rl1.tryAcquire("a"), "t1-allow-3");
        check(!rl1.tryAcquire("a"), "t1-deny-4");

        rl1.clock = Clock.fixed(Instant.parse("2026-01-01T01:01:00Z"), ZoneId.of("UTC"));
        check(rl1.tryAcquire("a"), "t2-allow-after-window");

        SlidingWindowLogRateLimiter rl3 = new SlidingWindowLogRateLimiter(60000, 1, c0);
        check(rl3.tryAcquire("a"), "t3-key-a");
        check(!rl3.tryAcquire("a"), "t3-key-a-deny");
        check(rl3.tryAcquire("b"), "t3-key-b");

        SlidingWindowLogRateLimiter rl4 = new SlidingWindowLogRateLimiter(60000, 2, c0);
        check(rl4.tryAcquire("a"), "t4-1");
        check(rl4.tryAcquire("a"), "t4-2");
        check(!rl4.tryAcquire("a"), "t4-3-deny");
        rl4.clock = Clock.fixed(Instant.parse("2026-01-01T01:01:00Z"), ZoneId.of("UTC"));
        check(rl4.tryAcquire("a"), "t4-4");
        check(rl4.tryAcquire("a"), "t4-5");
        check(!rl4.tryAcquire("a"), "t4-6-deny");

        System.out.println("RESULT " + passed + "/" + total);
    }
}
`,
      reference: `import java.time.*;
import java.util.*;

class SlidingWindowLogRateLimiter {
    private final long windowMs;
    private final int maxRequests;
    private final Map<String, Deque<Long>> windows = new ConcurrentHashMap<>();
    Clock clock;

    SlidingWindowLogRateLimiter(long windowMs, int maxRequests, Clock clock) {
        this.windowMs = windowMs;
        this.maxRequests = maxRequests;
        this.clock = clock;
    }

    boolean tryAcquire(String key) {
        long now = clock.millis();
        long cutoff = now - windowMs;
        Deque<Long> times = windows.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (times) {
            while (!times.isEmpty() && times.peekFirst() <= cutoff) {
                times.pollFirst();
            }
            if (times.size() >= maxRequests) {
                return false;
            }
            times.addLast(now);
            return true;
        }
    }
}
`,
      hints: [
        'Xoa het cu: trong tryAcquire, luon popFirst tat ca timestamp <= now - windowMs truoc khi dem.',
        'Dong bo: synchronized tren tung Deque<Long> cua cung mot key tranh race hai request cung key.',
        'Khong dung System.currentTimeMillis(): nhiem Clock vao constructor, test dung Clock.fixed de tien thoi gian.',
        'ConcurrentHashMap luu map theo key, ArrayDeque luu hang doi timestamp cua tung key.',
      ],
      explain: `### Tai sao can Clock

Test can tien thoi gian co dinh de xac nhan cua so truot. Neu dung System.currentTimeMillis(), test khong the dieu khien "bay gio" => khong kiem duoc vi tri cua so. Nhiem Clock vao constructor, test gan Clock.fixed(Instant, ZoneId).

### Xoa het cu

Mot Deque<Long> luu timestamp tang dan (pollFirst lay cu nhat, addLast them moi nhat). Cutoff = now - windowMs. Tat ca timestamp <= cutoff bi xoa. Con lai la cac request trong cua so. Dem con lai, neu >= maxRequests thi tu choi.

### Dong bo theo key

ConcurrentHashMap dam bao map an toan. Hai request cung key lay cung Deque object => synchronized (times) chung mot lock. Hai request khac key lay Deque khac => khong bloc nhau.

### Sliding window log vs token bucket

Token bucket: co the burst den capacity, refill lien tuc, O(1) bo nho (luu 2 so: tokens, last_refill). Sliding window log: chuan xac (dem tung request), O(N) bo nho (luu tat ca timestamp trong cua so), phai xoa het cu de tranh bo nho troi.

### Vi du thuc viet

API thanh toan 1000 request/phut/khach hang. Khach gui 1500 request giay dau tien. W=60s, limit=1000: 1000 dau chap nhan, 500 ke bi 429. Sau 61s cua so truot, timestamp cu bi xoa, khach duoc phep tiep tuc. Neu khong xoa het cu, 1500 timestamp van luu bo => khach bi block vinh vien.

### Tra loi mau phong vien

"Rate limiter cua so truot luu timestamp tung request, xoa cac timestamp ngoai khoang [now - W, now], dem so luong con lai, neu vuot limit thi tra 429. Su dung Clock de kiem thu deterministic, dong bo hang doi theo key, xoa het cu luc co request moi de tranh bo nho troi. Khac token bucket, sliding window log chuan xac nhung tốn bo nho hon."
`,
    },
  ],
  check: [
    {
      q: 'Sliding window log luu gi va xoa gi de chuan xac va khong bo nho troi? (Chọn 1)',
      options: [
        'Luu chi so luong request va reset theo cua so dinh ky',
        'Luu timestamp tung request, xoa timestamp ngoai [now - W, now] truoc khi dem',
        'Luu token con lai va refill theo toc do dinh dinh',
        'Luu tong so request nhat ki va chia cho thoi gian da qua',
      ],
      answer: 1,
      explain: 'Sliding window log luu timestamp cua tung request, xoa cac timestamp <= now - W (ngoai cua so), dem so luong con lai. Dam bao chuan xac nhung can xoa het cu de tranh bo nho troi.',
    },
    {
      q: 'Tai sao phai nhiem Clock thay vi goi System.currentTimeMillis() trong rate limiter? (Chọn 1)',
      options: [
        'De test co the tien thoi gian co dinh va kiem cua so truot deterministic',
        'De chay nhanh hon tren production',
        'De tranh khoi tao ConcurrentHashMap',
        'De ho tro nhieu thong diep cung luc',
      ],
      answer: 0,
      explain: 'Clock co the thay bang Clock.fixed(Instant, ZoneId) trong test, tien thoi gian co dinh, xac nhan cac timestamp het cu duoc xoa va chap nhan/tu choi dung luc mong muon.',
    },
    {
      q: 'Hai request cung key chay song song, tranh race tren hang doi timestamp theo cach nao? (Chọn 1)',
      options: [
        'Dung ConcurrentHashMap cho map va synchronized tren tung Deque<Long> cua cung mot key',
        'Dung HashMap cho map va khong dong bo',
        'Dung mot lock toan cuc cho tat ca key',
        'Khong can dong bo vi ArrayDeque an toan luong',
      ],
      answer: 0,
      explain: 'ConcurrentHashMap dam bao map an toan; hai request cung key chia cung Deque, synchronized (times) chung lock tranh race. ArrayDeque khong an toan luong, nen can dong bo.',
    },
  ],
  related: ['api-036', 'api-038'],
  tags: ['rate limiting', 'sliding window', 'clock', 'concurrency', 'token bucket'],
},
{
  id: 'lesson-api-024',
  track: 'api',
  order: 24,
  title: 'Phan trang cursor voi sap xep hop (compound sort) va loc xoa mua (soft delete)',
  level: 'senior',
  minutes: 30,
  goals: [
    'Cai dat phan trang cursor voi sap xep hop (status DESC, createdAt DESC, id DESC).',
    'Loc ban ghi xoa mua (deleted=true) khoi trang va khong duoc phep lam thay doi cursor.',
    'Ma hoa cursor boi (status, createdAt, id) cua item cuoi cung, khong chi luu id.',
    'Dam bao on dinh khi chen ban ghi moi (keyset pagination).',
  ],
  body: `### Tóm tắt

Phan trang cursor (keyset pagination) luu gia tri sap xep cua item cuoi cung da tra ve, lay trang tiep theo theo dieu kien "sau moc" thay chi so. Voi sap xep hop (status DESC, createdAt DESC, id DESC), cursor phai ma hoa toan bo ba truong. Neu co ban ghi xoa mua (soft delete), phai loc truoc khi sap xep va tham gia cursor, neu khong cursor bi dich va bi trung lap hoac bo mat.

### Ket cau

Sap xep giam dan theo (status, createdAt, id). Loc deleted=false. Lay size item dau tien sau moc. Cursor = ma hoa (status, createdAt, id) cua item cuoi cung trong trang. Trang tiep theo bo qua tat ca item >= moc (trong thu tu sap xep) va lay size item tiep.

### Dieu kien sau moc

Item x duoc lay neu: status < cursorStatus, HOAC (status == cursorStatus va createdAt < cursorCreatedAt), HOAC (status == cursorStatus va createdAt == cursorCreatedAt va id < cursorId). Vi sap xep giam dan, item "nho hon" moc xuat hien sau moc.

### Code minh hoa

~~~java
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.Base64;

class Record {
    final long id; final String status; final long createdAt; final boolean deleted;
    Record(long id, String status, long createdAt, boolean deleted) {
        this.id = id; this.status = status; this.createdAt = createdAt; this.deleted = deleted;
    }
}

class Page {
    final List<Record> items; final String nextCursor;
    Page(List<Record> items, String nextCursor) { this.items = items; this.nextCursor = nextCursor; }
}

class CompoundCursorPager {
    private final List<Record> data;
    CompoundCursorPager(List<Record> data) { this.data = new ArrayList<>(data); }

    Page next(String cursor, int size) {
        List<Record> sorted = new ArrayList<>(data);
        sorted.removeIf(r -> r.deleted);
        sorted.sort((a, b) -> {
            int c = b.status.compareTo(a.status);
            if (c != 0) return c;
            c = Long.compare(b.createdAt, a.createdAt);
            if (c != 0) return c;
            return Long.compare(b.id, a.id);
        });
        String cs = null; long cc = 0; long ci = 0;
        if (cursor != null) {
            String json = new String(Base64.getUrlDecoder().decode(cursor), StandardCharsets.UTF_8);
            String[] p = json.split("\\\\|");
            cs = p[0];
            cc = Long.parseLong(p[1]);
            ci = Long.parseLong(p[2]);
        }
        List<Record> out = new ArrayList<>();
        for (Record r : sorted) {
            if (cs != null) {
                int c = r.status.compareTo(cs);
                if (c > 0) continue;
                if (c == 0) {
                    if (r.createdAt > cc) continue;
                    if (r.createdAt == cc && r.id >= ci) continue;
                }
            }
            out.add(r);
            if (out.size() > size) break;
        }
        String nextCursor = null;
        if (out.size() > size) {
            out.remove(out.size() - 1);
            Record last = out.get(out.size() - 1);
            String payload = last.status + "|" + last.createdAt + "|" + last.id;
            nextCursor = Base64.getUrlEncoder().withoutPadding().encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        }
        return new Page(out, nextCursor);
    }
}
~~~

### Co so du lieu mau

| id | status | createdAt | deleted |
|---|---|---|---|
| 10 | ACTIVE | 1000 | false |
| 9 | ACTIVE | 1000 | false |
| 8 | ACTIVE | 900 | false |
| 7 | PENDING | 1000 | false |
| 6 | ACTIVE | 1000 | true (xoa mua) |
| 5 | PENDING | 900 | false |

Sap xep giam dan (status, createdAt, id), loc deleted=false:
1. id=7 PENDING 1000
2. id=5 PENDING 900
3. id=10 ACTIVE 1000
4. id=9 ACTIVE 1000
5. id=8 ACTIVE 900

Trang size=2: trang 1 = [7, 5], cursor = ma hoa (PENDING, 900, 5). Trang 2 = [10, 9], cursor = ma hoa (ACTIVE, 1000, 9). Trang 3 = [8], nextCursor = null (trang cuoi).

### Xoa mua va cursor

Ban ghi xoa mua (id=6, ACTIVE, 1000) neu khong loc se xuat hien giua id=10 va id=9, lam thay doi cursor va trang tiep theo. Phai loc deleted=false truoc khi sap xep va tao cursor, de xoa mua khong che bem vit tri cua cac ban ghi con hoat dong.

### On dinh khi chen

Cursor bam theo gia tri (status, createdAt, id), khong chi so. Chen ban ghi moi co createdAt lon hon xuat hien o dau danh sach (status PENDING lon hon ACTIVE), khong thay doi gia tri cua cac item cu, nen nextCursor cua trang da tai van chon dung tap ket tiep.

### Vi du thuc viet

Feed giao dich ngân hàng 1000 ban ghi/giay, sap xep (trang thai DESC, thoi gian DESC, id DESC), loc giao dich da xoa mua. Client lay trang 20 ban ghi, cursor ma hoa ba truong cua ban ghi cuoi. Khi giao dich moi duoc them (trang thai PENDING, thoi gian moi nhat), xuat hien o dau, khong lam bi dich cursor cua trang dang xem. Nếu chi luu id cursor, them giao dich moi se lam trang ke tiep bi trung hoac bo mat.

### Tra loi mau phong vien

"Phan trang cursor voi sap xep hop luu toan bo khoa sap xep (status, createdAt, id) vao cursor, loc xoa mua truoc khi sap xep, lay trang tiep theo bang dieu kien 'sau moc' tren ba truong. Dam bao on dinh khi chen moi, khong trung lap khong bo mat. Khong chi luu id vi co the bi sai khi co tiep xuc cung thoi gian hoac trang thai khac."

### Liên hệ phỏng vấn
`,
  exercises: [
    {
      title: 'CompoundCursorPager voi sap xep hop va soft delete',
      prompt: `Cai dat lop CompoundCursorPager(data) voi phuong thuc next(cursor, size) tra Page(items, nextCursor). Loc deleted=false, sap xep giam dan theo (status, createdAt, id), lay size item dau tien sau moc. Cursor ma hoa (status, createdAt, id) cua item cuoi cung bang Base64 URL-safe khong padding, dinh dang "status|createdAt|id". Trang tiep theo bo qua tat ca item >= moc.`,
      starter: `import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.Base64;

class Record {
    final long id; final String status; final long createdAt; final boolean deleted;
    Record(long id, String status, long createdAt, boolean deleted) {
        this.id = id; this.status = status; this.createdAt = createdAt; this.deleted = deleted;
    }
}

class Page {
    final List<Record> items; final String nextCursor;
    Page(List<Record> items, String nextCursor) { this.items = items; this.nextCursor = nextCursor; }
}

class CompoundCursorPager {
    private final List<Record> data;
    CompoundCursorPager(List<Record> data) { this.data = new ArrayList<>(data); }

    Page next(String cursor, int size) {
        List<Record> sorted = new ArrayList<>(data);
        sorted.sort((a, b) -> Long.compare(b.id, a.id));
        long startAfter = -1;
        if (cursor != null) {
            String json = new String(Base64.getUrlDecoder().decode(cursor), StandardCharsets.UTF_8);
            startAfter = Long.parseLong(json);
        }
        List<Record> out = new ArrayList<>();
        for (Record r : sorted) {
            if (r.id <= startAfter) continue;
            out.add(r);
            if (out.size() == size) break;
        }
        String nextCursor = null;
        if (out.size() == size) {
            Record last = out.get(out.size() - 1);
            nextCursor = Base64.getUrlEncoder().withoutPadding().encodeToString(String.valueOf(last.id).getBytes(StandardCharsets.UTF_8));
        }
        return new Page(out, nextCursor);
    }
}
`,
      tests: `import java.util.*;

public class Main {
    static Record[] data = {
        new Record(10, "ACTIVE", 1000L, false),
        new Record(9, "ACTIVE", 1000L, false),
        new Record(8, "ACTIVE", 900L, false),
        new Record(7, "PENDING", 1000L, false),
        new Record(6, "ACTIVE", 1000L, true),
        new Record(5, "PENDING", 900L, false),
    };
    static int passed = 0, total = 0;
    static void check(boolean c, String n) {
        total++;
        if (c) { passed++; System.out.println("PASS " + n); }
        else System.out.println("FAIL " + n + ": condition false");
    }
    public static void main(String[] args) {
        CompoundCursorPager pager = new CompoundCursorPager(Arrays.asList(data));

        Page p1 = pager.next(null, 2);
        check(p1.items.size() == 2, "t1-size-2");
        check(p1.items.get(0).id == 7 && p1.items.get(0).status.equals("PENDING"), "t1-first-7");
        check(p1.items.get(1).id == 5 && p1.items.get(1).status.equals("PENDING"), "t1-second-5");
        check(p1.nextCursor != null, "t1-has-cursor");

        Page p2 = pager.next(p1.nextCursor, 2);
        check(p2.items.size() == 2, "t2-size-2");
        check(p2.items.get(0).id == 10, "t2-first-10");
        check(p2.items.get(1).id == 9, "t2-second-9");
        boolean overlap = false;
        for (Record a : p1.items) for (Record b : p2.items) if (a.id == b.id) overlap = true;
        check(!overlap, "t2-no-overlap");

        Page p3 = pager.next(p2.nextCursor, 2);
        check(p3.items.size() == 1, "t3-page3-size");
        check(p3.items.get(0).id == 8, "t3-page3-id-8");
        check(p3.nextCursor == null, "t3-page3-last");

        Page pag = pager.next(null, 100);
        boolean sixSeen = false;
        for (Record r : pag.items) if (r.id == 6) sixSeen = true;
        check(!sixSeen, "t4-no-deleted");

        System.out.println("RESULT " + passed + "/" + total);
    }
}
`,
      reference: `import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.Base64;

class Record {
    final long id; final String status; final long createdAt; final boolean deleted;
    Record(long id, String status, long createdAt, boolean deleted) {
        this.id = id; this.status = status; this.createdAt = createdAt; this.deleted = deleted;
    }
}

class Page {
    final List<Record> items; final String nextCursor;
    Page(List<Record> items, String nextCursor) { this.items = items; this.nextCursor = nextCursor; }
}

class CompoundCursorPager {
    private final List<Record> data;
    CompoundCursorPager(List<Record> data) { this.data = new ArrayList<>(data); }

    Page next(String cursor, int size) {
        List<Record> sorted = new ArrayList<>(data);
        sorted.removeIf(r -> r.deleted);
        sorted.sort((a, b) -> {
            int c = b.status.compareTo(a.status);
            if (c != 0) return c;
            c = Long.compare(b.createdAt, a.createdAt);
            if (c != 0) return c;
            return Long.compare(b.id, a.id);
        });
        String cs = null; long cc = 0; long ci = 0;
        if (cursor != null) {
            String json = new String(Base64.getUrlDecoder().decode(cursor), StandardCharsets.UTF_8);
            String[] p = json.split("\\\\|");
            cs = p[0];
            cc = Long.parseLong(p[1]);
            ci = Long.parseLong(p[2]);
        }
        List<Record> out = new ArrayList<>();
        for (Record r : sorted) {
            if (cs != null) {
                int c = r.status.compareTo(cs);
                if (c > 0) continue;
                if (c == 0) {
                    if (r.createdAt > cc) continue;
                    if (r.createdAt == cc && r.id >= ci) continue;
                }
            }
            out.add(r);
            if (out.size() > size) break;
        }
        String nextCursor = null;
        if (out.size() > size) {
            out.remove(out.size() - 1);
            Record last = out.get(out.size() - 1);
            String payload = last.status + "|" + last.createdAt + "|" + last.id;
            nextCursor = Base64.getUrlEncoder().withoutPadding().encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        }
        return new Page(out, nextCursor);
    }
}
`,
      hints: [
        'Loc deleted=false truoc khi sap xep, de xoa mua khong che bem cursor va trang tiep theo.',
        'Cursor ma hoa (status, createdAt, id) cua item cuoi cung, khong chi luu id.',
        'Dieu kien sau moc: status < cursorStatus, hoac (== va createdAt < cc), hoac (== va == va id < ci).',
        'Base64 URL-safe withoutPadding; tach split("\\|", -1) phai dung 3 phan.',
      ],
      explain: `### Sap xep hop

Sap xep giam dan theo (status, createdAt, id). Hai ban ghi cung status thi so sanh createdAt, cung createdAt thi so sanh id. Cursor phai luu toan bo ba gia tri de xac dinh vi tri "sau moc" dung.

### Loc xoa mua

Ban ghi deleted=false duoc duyet. Ban ghi xoa mua bo qua, khong xuat hien trong trang va khong tham gia cursor, de khong lam dich vi tri cua cac ban ghi con lai.

### Cursor Base64

Cursor = Base64 URL-safe (khong padding) cua "status|createdAt|id". Decode, tach bang "|", phai dung 3 phan. Id luu chung (long) de khong mat phan nguyen.

### On dinh khi chen

Cursor bam theo gia tri (status, createdAt, id), khong chi so. Chen ban ghi moi co thoi gian moi nhat xuat hien o dau, khong thay doi gia tri cua item cu, nen nextCursor cua trang da tai van dung.

### Tra loi mau phong vien

"Phan trang cursor voi sap xep hop luu toan bo khoa sap xep (status, createdAt, id) vao cursor, loc xoa mua truoc khi sap xep, lay trang tiep theo bang dieu kien 'sau moc' tren ba truong. Dam bao on dinh khi chen moi, khong trung lap khong bo mat. Khong chi luu id vi co the bi sai khi co tiep xuc cung thoi gian hoac trang thai khac."
`,
    },
  ],
  check: [
    {
      q: 'Cursor phan trang voi sap xep hop (status DESC, createdAt DESC, id DESC) phai luu gi? (Chọn 1)',
      options: [
        'Chi luu id cua item cuoi cung',
        'Luu (status, createdAt, id) cua item cuoi cung, ma hoa Base64',
        'Luu chi so (position) cua item cuoi cung',
        'Luu toan bo danh sach id cua trang hien tai',
      ],
      answer: 1,
      explain: 'Cursor phai luu (status, createdAt, id) cua item cuoi cung de xac dinh "sau moc" dung voi sap xep hop. Chi luu id bi sai khi co tiep xuc thoi gian hoac trang thai khac.',
    },
    {
      q: 'Tai sao phai loc deleted=false truoc khi sap xep va tao cursor? (Chọn 1)',
      options: [
        'De giam kich thuoc trang',
        'De xoa mua khong che bem cursor va khong lam dich trang tiep theo',
        'De tan so index',
        'De khong can ma hoa cursor',
      ],
      answer: 1,
      explain: 'Ban ghi xoa mua neu khong loc se xuat hien giua cac ban ghi con hoat dong, thay doi vi tri cursor va lam trang tiep theo bi trung lap hoac bo mat.',
    },
    {
      q: 'Chen giao dich moi (PENDING, thoi gian moi nhat) vao dau danh sach truoc khi lay trang 2 bang nextCursor. Ket qua? (Chọn 1)',
      options: [
        'Trang 2 tra lai giao dich cu trang 1 (trung)',
        'Trang 2 van tra dung giao dich sau moc, khong trung khong sot',
        'Trang 2 bi sot toan bo',
        'Server phai rebuild toan bo cursor',
      ],
      answer: 1,
      explain: 'Cursor luu gia tri (status, createdAt, id), khong vi tri. Chen moi o dau khong thay doi gia tri cua item cu, nen "sau moc" van chon dung trang 2 cu.',
    },
  ],
  related: ['api-003', 'api-017'],
  tags: ['pagination', 'cursor', 'compound-sort', 'soft-delete', 'keyset', 'Base64'],
},
{
  id: 'lesson-api-025',
  track: 'api',
  order: 25,
  title: 'Rate limiter token bucket: Clock gia, nhieu client doc lap, burst',
  level: 'senior',
  minutes: 30,
  goals: [
    'Cai dat lop TokenBucket(capacity, refillPerSec, clock) voi phuong thuc tryAcquire(key).',
    'Moi client duoc quan ly buoc nhau, khong anh huong nhau.',
    'Cho phep burst den dung capacity, refill lien tuc theo thoi gian thuc.',
    'Dung Clock (khong dung System.currentTimeMillis) de test thoi gian co dinh.',
  ],
  body: `### Tóm tắt

Token bucket là thuật toán rate limiting cho phép burst: mỗi client có một bucket với dung lượng cố định {{capacity}} token, mỗi giây được thêm {{refillPerSec}} token (refill rate), mỗi request tiêu 1 token. Bucket rỗng → từ chối (429). Khác sliding window log (chính xác nhưng O(N) memory), token bucket dùng O(1) memory (lưu 2 số: token còn lại và thời điểm refill gần nhất) và cho phép burst ngắn hạn.

### Cơ chế từng bước

1. **Khai báo bucket**: mỗi client có bucket riêng với {{tokens}} (số token hiện tại, ban đầu = {{capacity}}) và {{lastRefill}} (thời điểm refill gần nhất).
2. **Khi request đến với key**: tính thời gian trôi qua {{elapsed = now - lastRefill}}. Cập nhật {{tokens = min(capacity, tokens + elapsed * refillPerSec / 1000)}}. Cập nhật {{lastRefill = now}}.
3. **Kiểm tra**: nếu {{tokens >= 1}} → trừ 1 token, chấp nhận, trả true. Nếu không → từ chối, trả false.
4. **Refill lazy**: không cần job nền, chỉ tính toán khi có request đến.

### Code minh họa

~~~java
import java.time.*;
import java.util.*;
import java.util.concurrent.*;

class ClientBucket {
    volatile double tokens;
    volatile long lastRefill;
    ClientBucket(double tokens, long lastRefill) {
        this.tokens = tokens;
        this.lastRefill = lastRefill;
    }
}

class TokenBucket {
    private final double capacity;
    private final double refillPerSec;
    private final Map<String, ClientBucket> buckets = new ConcurrentHashMap<>();
    Clock clock;

    TokenBucket(double capacity, double refillPerSec, Clock clock) {
        this.capacity = capacity;
        this.refillPerSec = refillPerSec;
        this.clock = clock;
    }

    boolean tryAcquire(String key) {
        long now = clock.millis();
        ClientBucket b = buckets.computeIfAbsent(key, k -> new ClientBucket(capacity, now));
        synchronized (b) {
            long elapsed = now - b.lastRefill;
            b.tokens = Math.min(capacity, b.tokens + elapsed * refillPerSec / 1000.0);
            b.lastRefill = now;
            if (b.tokens >= 1.0) {
                b.tokens -= 1.0;
                return true;
            }
            return false;
        }
    }
}
~~~

### Tại sao cần Clock

Test không thể điều khiển "bây giờ" nếu gọi {{System.currentTimeMillis()}} trực tiếp. Nhiệm {{Clock}} vào constructor, test gán {{Clock.fixed(Instant, ZoneId)}} và tiến thời gian cố định để xác nhận refill đúng thời điểm. Trong code trên, trường {{clock}} không có access modifier (package-private) để test có thể gán lại.

### Nhiều client độc lập

Mỗi key có một {{ClientBucket}} riêng trong {{ConcurrentHashMap}}. Hai request khác nhau (key khác) lấy bucket khác nhau, không chặn nhau. Hai request cùng key chia sẻ cùng đối tượng {{ClientBucket}}, dùng {{synchronized (b)}} trên đối tượng bucket đó để tránh race condition: hai request cùng key cùng lúc không được tiêu thụ chung 1 token.

### Burst và O(1) memory

Token bucket cho phép burst tới {{capacity}} token ngay lập tức (bucket mới tạo đã đầy). Sau khi burst hết, phải đợi refill. Memory O(1) mỗi client (chỉ 2 số), không cần lưu danh sách timestamp như sliding window log, nên không có nguy cơ bộ nhớ trôi khi client gửi nhiều request rồi ngừng.

### Ví dụ thực tế

API thanh toán cho 1000 request/phút/khách hàng. Cài token bucket: capacity = 100, refillPerSec ≈ 16.67. Khách hàng gửi 1500 request trong giây đầu tiên: 100 request đầu được chấp nhận (burst), sau đó bucket trống, 1400 request kế bị từ chối (429). Khi bucket refill đủ 1 token (mỗi 60ms), chấp nhận thêm 1 request. Hành vi này cho burst nhỏ, ngăn tấn công lớn, đồng thời không chặn client vô thời hạn.

### Trả lời mẫu khi phỏng vấn

"Token bucket là thuật toán rate limiting cho phép burst. Mỗi client có một bucket với dung lượng cố định, refill liên tục theo thời gian. Mỗi request tiêu 1 token, bucket rỗng thì từ chối. Dùng Clock để test deterministic, ConcurrentHashMap để lưu bucket theo key, synchronized trên từng bucket để tránh race. Token bucket dùng O(1) memory, cho burst ngắn hạn, phù hợp chống spike truy cập nhưng không cần đếm chính xác từng request."

### Liên hệ phỏng vấn
`,
  exercises: [
    {
      title: 'TokenBucket voi Clock, nhieu client doc lap, burst',
      prompt: `Cai dat lop TokenBucket(capacity, refillPerSec, clock) voi phuong thuc tryAcquire(key) tra true neu chap nhan, false neu tu choi. Moi client duoc quan ly buoc nhau. Tokens duoc refill lien tuc theo thoi gian (lazy refill khi co request). Bucket rong thi tu choi. clock phai duoc tiep nhan vao constructor (khong dung System.currentTimeMillis) de test co the tien thoi gian. Dong bo tung bucket theo key tranh race.`,
      starter: `import java.time.*;
import java.util.*;

class TokenBucket {
    private final double capacity;
    private final double refillPerSec;
    private final Map<String, Double> tokens = new HashMap<>();
    private final Map<String, Long> lastRefill = new HashMap<>();
    Clock clock;

    TokenBucket(double capacity, double refillPerSec, Clock clock) {
        this.capacity = capacity;
        this.refillPerSec = refillPerSec;
        this.clock = clock;
    }

    boolean tryAcquire(String key) {
        long now = System.currentTimeMillis();
        Double t = tokens.get(key);
        if (t == null) {
            t = capacity;
            tokens.put(key, t);
            lastRefill.put(key, now);
        }
        long elapsed = now - lastRefill.get(key);
        t = Math.min(capacity, t + elapsed * refillPerSec / 1000.0);
        lastRefill.put(key, now);
        if (t >= 1.0) {
            t -= 1.0;
            tokens.put(key, t);
            return true;
        }
        return false;
    }
}
`,
      tests: `import java.time.*;
import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(boolean c, String n) {
        total++;
        if (c) { passed++; System.out.println("PASS " + n); }
        else System.out.println("FAIL " + n + ": condition false");
    }
    public static void main(String[] args) {
        Clock c = Clock.fixed(Instant.parse("2026-01-01T00:00:00Z"), ZoneId.of("UTC"));

        TokenBucket tb = new TokenBucket(3, 0.0, c);
        check(tb.tryAcquire("a"), "t1-1");
        check(tb.tryAcquire("a"), "t1-2");
        check(tb.tryAcquire("a"), "t1-3");
        check(!tb.tryAcquire("a"), "t1-4-deny");

        TokenBucket tb2 = new TokenBucket(1, 0.0, c);
        check(tb2.tryAcquire("a"), "t2-a");
        check(!tb2.tryAcquire("a"), "t2-a-deny");
        check(tb2.tryAcquire("b"), "t2-b-allow");

        TokenBucket tb3 = new TokenBucket(2, 1000.0, c);
        check(tb3.tryAcquire("x"), "t3-1");
        check(tb3.tryAcquire("x"), "t3-2");
        check(!tb3.tryAcquire("x"), "t3-3-empty");
        tb3.clock = Clock.fixed(Instant.parse("2026-01-01T00:00:00.002Z"), ZoneId.of("UTC"));
        check(tb3.tryAcquire("x"), "t3-4-refill");
        check(tb3.tryAcquire("x"), "t3-5-refill");
        check(!tb3.tryAcquire("x"), "t3-6-empty-again");

        System.out.println("RESULT " + passed + "/" + total);
    }
}
`,
      reference: `import java.time.*;
import java.util.*;
import java.util.concurrent.*;

class ClientBucket {
    volatile double tokens;
    volatile long lastRefill;
    ClientBucket(double tokens, long lastRefill) {
        this.tokens = tokens;
        this.lastRefill = lastRefill;
    }
}

class TokenBucket {
    private final double capacity;
    private final double refillPerSec;
    private final Map<String, ClientBucket> buckets = new ConcurrentHashMap<>();
    Clock clock;

    TokenBucket(double capacity, double refillPerSec, Clock clock) {
        this.capacity = capacity;
        this.refillPerSec = refillPerSec;
        this.clock = clock;
    }

    boolean tryAcquire(String key) {
        long now = clock.millis();
        ClientBucket b = buckets.computeIfAbsent(key, k -> new ClientBucket(capacity, now));
        synchronized (b) {
            long elapsed = now - b.lastRefill;
            b.tokens = Math.min(capacity, b.tokens + elapsed * refillPerSec / 1000.0);
            b.lastRefill = now;
            if (b.tokens >= 1.0) {
                b.tokens -= 1.0;
                return true;
            }
            return false;
        }
    }
}
`,
      hints: [
        'Su dung clock.millis() thay vi System.currentTimeMillis() de test kiem soat thoi gian.',
        'Moi key co ClientBucket rieng; synchronized tren doi tuong bucket tranh race cung key.',
        'Refill lazy: tokens = min(capacity, tokens + elapsed * refillPerSec / 1000) khi co request.',
        'ConcurrentHashMap luu map theo key, ClientBucket luu trang thai cua tung client.',
      ],
      explain: `### Tai sao can Clock

Test can tien thoi gian co dinh de xac nhan refill. Khong dung System.currentTimeMillis() vi test khong the dieu khien "bay gio". Nhiem Clock vao constructor, test gan Clock.fixed(Instant, ZoneId).

### Xu ly burst va refill

Bucket moi tao da day (tokens = capacity). Moi request tieu 1 token. Khi bucket trong, tu choi den khi refill du. Refill tinh toan lazily: elapsed * refillPerSec / 1000, cong vao tokens, gioi han toi da capacity.

### Doc lap theo client

ConcurrentHashMap dam bao map an toan. Moi key co ClientBucket rieng; hai request khac nhau khong chan nhau. Hai request cung key dung synchronized tren cung doi tuong bucket de tranh tieu thu chung token.

### O(1) memory

Moi client chi luu 2 so (tokens, lastRefill), khong can danh sach timestamp nhu sliding window log. Khong co nguy co bo nhao troi.

### Vi du thuc viet

API thanh toan 1000 request/phut/khach hang, capacity = 100, refill khoang 16.67 token/giay. Gui 1500 request giay dau: 100 chap nhan (burst), 1400 bi 429. Sau moi 60ms refill du 1 token, chap nhan them 1.

### Tra loi mau khi phong vien

"Token bucket la thuat toan rate limiting cho phep burst. Moi client co mot bucket dung luong co dinh, refill lien tuc theo thoi gian. Moi request tieu 1 token, bucket trong thi tu choi. Dung Clock de test deterministic, ConcurrentHashMap de luu bucket theo key, synchronized tren tung bucket de tranh race. O(1) memory, cho burst ngan han, phu hop chong spike truy cap."`,
    },
  ],
  check: [
    {
      q: 'Token bucket cho phep burst nhat bao nhieu token? (Chọn 1)',
      options: [
        'Khong cho phep burst',
        'Gioi han bang capacity cua bucket',
        'Gioi han bang refillPerSec',
        'Khong gioi han',
      ],
      answer: 1,
      explain: 'Bucket moi tao da day voi capacity token, cho phep burst toi da capacity token luc nao cung.',
    },
    {
      q: 'Tai sao phai nhiem Clock thay vi goi System.currentTimeMillis()? (Chọn 1)',
      options: [
        'De test tien thoi gian co dinh, kiem refill deterministic',
        'De chay nhanh hon tren production',
        'De tranh khoi tao ConcurrentHashMap',
        'De ho tro nhieu client cung luc',
      ],
      answer: 0,
      explain: 'Clock co the thay bang Clock.fixed trong test, tien thoi gian co dinh, xac nhan refill dung luc mong muon.',
    },
    {
      q: 'Hai request cung key chay song song, tranh race tren bucket theo cach nao? (Chọn 1)',
      options: [
        'Dung ConcurrentHashMap cho map va synchronized tren tung ClientBucket cua cung mot key',
        'Dung HashMap va khong dong bo',
        'Dung mot lock toan cuc cho tat ca key',
        'Khong can dong bo vi ClientBucket an toan luong',
      ],
      answer: 0,
      explain: 'ConcurrentHashMap dam bao map an toan; hai request cung key chia cung ClientBucket, synchronized (b) chung lock tranh race.',
    },
  ],
  related: ['api-036', 'api-038'],
  tags: ['rate limiting', 'token bucket', 'clock', 'concurrency', 'burst'],
},
{
  id: 'lesson-api-026',
  track: 'api',
  order: 26,
  title: 'Phan trang cursor cho luu luu su kien: ma hoa (id, createdAt) Base64, on dinh khi them moi',
  level: 'senior',
  minutes: 30,
  goals: [
    'Cai dat phan trang cursor voi khoa (createdAt DESC, id DESC) va cursor ma hoa (id, createdAt) Base64.',
    'Chung minh trang ke tiep on dinh khi co su kien moi chen vao (khong bi dich trang, khong trung lap).',
    'Khong dung OFFSET; su dung dieu kien "sau moc" tren (createdAt, id).',
  ],
  body: `### Tóm tắt

Phân trang cursor (keyset) là "lấy tiếp sau bản ghi cuối cùng đã thấy", không dùng OFFSET. Cursor mã hóa (id, createdAt) của item cuối cùng bằng Base64 URL-safe, không chỉ lưu id. Phương pháp này ổn định khi có bản ghi mới chèn vào: bản ghi mới có thời gian mới nhất xuất hiện ở đầu, không thay đổi giá trị của item cũ, nên nextCursor của trang đã tải vẫn đúng. Thích cho lưu lu sự kiện, lịch sử giao dịch, feed real-time.

### Khoa sap xep va cursor

Du lieu sap xep giam dan theo (createdAt DESC, id DESC). Nhieu su kien cung createdAt (batch import) thi tiep tuc theo id. Cursor phai luu ca hai gia tri de xac dinh vi tri "sau moc" dung. Neu chi luu id, su kien co cung thoi gian se bi nhay hoac lap trang khi phan trang.

### Code minh hoa

~~~java
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.Base64;

class Event {
    final long id;
    final long createdAt;
    final String type;
    Event(long id, long createdAt, String type) {
        this.id = id; this.createdAt = createdAt; this.type = type;
    }
}

class Page {
    final List<Event> items;
    final String nextCursor;
    Page(List<Event> items, String nextCursor) {
        this.items = items; this.nextCursor = nextCursor;
    }
}

class EventCursorPager {
    private final List<Event> data;
    EventCursorPager(List<Event> data) {
        this.data = new ArrayList<>(data);
    }

    Page next(String cursor, int size) {
        List<Event> sorted = new ArrayList<>(data);
        sorted.sort((a, b) -> {
            int c = Long.compare(b.createdAt, a.createdAt);
            if (c != 0) return c;
            return Long.compare(b.id, a.id);
        });
        long cursorTs = 0; long cursorId = 0; boolean hasCursor = false;
        if (cursor != null) {
            String json = new String(Base64.getUrlDecoder().decode(cursor), StandardCharsets.UTF_8);
            String[] p = json.split("\\\\|");
            cursorTs = Long.parseLong(p[0]);
            cursorId = Long.parseLong(p[1]);
            hasCursor = true;
        }
        List<Event> out = new ArrayList<>();
        for (Event e : sorted) {
            if (hasCursor) {
                if (e.createdAt > cursorTs) continue;
                if (e.createdAt == cursorTs && e.id >= cursorId) continue;
            }
            out.add(e);
            if (out.size() > size) break;
        }
        String nextCursor = null;
        if (out.size() > size) {
            out.remove(out.size() - 1);
            Event last = out.get(out.size() - 1);
            String payload = last.createdAt + "|" + last.id;
            nextCursor = Base64.getUrlEncoder().withoutPadding().encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        }
        return new Page(out, nextCursor);
    }
}
~~~

### On dinh khi them moi

Su kien moi co createdAt moi nhat xuat hien o dau danh sach (sap xep giam dan). Gia tri cua su kien cu khong thay doi, nen "sau moc" duoc xac dinh bang cursor van dung. nextCursor cua trang da tai tien tuc hoan thanh cung duoc su dung duoc sau khi co su kien moi, khong bi dich trang hoac trung lap.

### Vi du thuc viet

He thong lich su giao dich tien dien tu: 50 trieu dong, them 2000 giao dich/giay. API lich su dung cursor pagination, trang 20 phai tra ket qua giong nhat neu co giao dich moi chen trong khoang lay trang 1 den trang 20. Dung OFFSET thi giao dich moi lam dich tat ca hang, client thay trung hoac mat dong. Dung cursor thi moi trang duoc xac dinh bang (createdAt, id), khong bi anh huong boi insert moi.

### Tra loi mau khi phong vien

"Phan trang cursor voi khoa (createdAt DESC, id DESC), ma hoa cursor bang Base64 URL-safe khong padding, luu ca hai gia tri cua item cuoi cung. Dieu kien 'sau moc': createdAt < cursorTs hoac (createdAt == cursorTs va id < cursorId). On dinh khi them moi vi su kien moi xuat hien o dau, khong thay doi gia tri item cu. Khong dung OFFSET vi chi phi tang tuyen tinh o trang sau."

### Lien he phong vien
`,
  exercises: [
    {
      title: 'EventCursorPager voi cursor (id, createdAt) Base64',
      prompt: `Cai dat lop EventCursorPager(data) voi phuong thuc next(cursor, size) tra Page(items, nextCursor). Sap xep giam dan theo (createdAt DESC, id DESC). Cursor ma hoa (createdAt, id) cua item cuoi cung bang Base64 URL-safe khong padding. Dieu kien "sau moc": createdAt < cursorTs hoac (createdAt == cursorTs va id < cursorId). Khong dung OFFSET.`,
      starter: `import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.Base64;

class Event {
    final long id;
    final long createdAt;
    final String type;
    Event(long id, long createdAt, String type) {
        this.id = id; this.createdAt = createdAt; this.type = type;
    }
}

class Page {
    final List<Event> items;
    final String nextCursor;
    Page(List<Event> items, String nextCursor) {
        this.items = items; this.nextCursor = nextCursor;
    }
}

class EventCursorPager {
    private final List<Event> data;
    EventCursorPager(List<Event> data) {
        this.data = new ArrayList<>(data);
    }

    Page next(String cursor, int size) {
        List<Event> sorted = new ArrayList<>(data);
        sorted.sort((a, b) -> Long.compare(b.id, a.id)); // BUG: sap xep theo id thoi, khong co createdAt
        long cursorId = 0;
        if (cursor != null) {
            String json = new String(Base64.getDecoder().decode(cursor), StandardCharsets.UTF_8);
            cursorId = Long.parseLong(json); // BUG: cursor chi luu id, khong co createdAt
        }
        List<Event> out = new ArrayList<>();
        for (Event e : sorted) {
            if (cursor != null && e.id >= cursorId) continue; // BUG: dieu kien sai
            out.add(e);
            if (out.size() == size) break;
        }
        String nextCursor = null;
        if (out.size() == size) {
            Event last = out.get(out.size() - 1);
            nextCursor = Base64.getEncoder().encodeToString(String.valueOf(last.id).getBytes(StandardCharsets.UTF_8)); // BUG: chi luu id, khong co createdAt
        }
        return new Page(out, nextCursor);
    }
}
`,
      tests: `import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.Base64;

public class Main {
    static int passed = 0, total = 0;
    static void check(boolean c, String n) {
        total++;
        if (c) { passed++; System.out.println("PASS " + n); }
        else System.out.println("FAIL " + n + ": condition false");
    }
    public static void main(String[] args) {
        Event[] data = {
            new Event(5, 1000L, "TXN"),
            new Event(3, 1000L, "TXN"),
            new Event(4, 900L, "TXN"),
            new Event(2, 800L, "TXN"),
            new Event(1, 700L, "TXN"),
        };

        EventCursorPager pager = new EventCursorPager(Arrays.asList(data));

        Page p1 = pager.next(null, 2);
        check(p1.items.size() == 2, "t1-size-2");
        check(p1.items.get(0).id == 5, "t1-first-5");
        check(p1.items.get(1).id == 3, "t1-second-3");
        check(p1.nextCursor != null, "t1-has-cursor");

        Page p2 = pager.next(p1.nextCursor, 2);
        check(p2.items.size() == 2, "t2-size-2");
        check(p2.items.get(0).id == 4, "t2-first-4");
        check(p2.items.get(1).id == 2, "t2-second-2");
        boolean overlap = false;
        for (Event a : p1.items) for (Event b : p2.items) if (a.id == b.id) overlap = true;
        check(!overlap, "t2-no-overlap");

        Page p3 = pager.next(p2.nextCursor, 2);
        check(p3.items.size() == 1, "t3-page3-size");
        check(p3.items.get(0).id == 1, "t3-page3-id-1");
        check(p3.nextCursor == null, "t3-page3-last");

        // On dinh khi them su kien moi co thoi gian moi nhat
        Event[] data2 = Arrays.copyOf(data, data.length + 1);
        data2[data.length] = new Event(6, 1100L, "TXN");
        EventCursorPager pager2 = new EventCursorPager(Arrays.asList(data2));
        Page p2b = pager2.next(p1.nextCursor, 2); // dung cursor cu tu p1
        check(p2b.items.size() == 2, "t4-stable-size");
        check(p2b.items.get(0).id == 4 && p2b.items.get(1).id == 2, "t4-stable-same");

        System.out.println("RESULT " + passed + "/" + total);
    }
}
`,
      reference: `import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.Base64;

class Event {
    final long id;
    final long createdAt;
    final String type;
    Event(long id, long createdAt, String type) {
        this.id = id; this.createdAt = createdAt; this.type = type;
    }
}

class Page {
    final List<Event> items;
    final String nextCursor;
    Page(List<Event> items, String nextCursor) {
        this.items = items; this.nextCursor = nextCursor;
    }
}

class EventCursorPager {
    private final List<Event> data;
    EventCursorPager(List<Event> data) {
        this.data = new ArrayList<>(data);
    }

    Page next(String cursor, int size) {
        List<Event> sorted = new ArrayList<>(data);
        sorted.sort((a, b) -> {
            int c = Long.compare(b.createdAt, a.createdAt);
            if (c != 0) return c;
            return Long.compare(b.id, a.id);
        });
        long cursorTs = 0; long cursorId = 0; boolean hasCursor = false;
        if (cursor != null) {
            String json = new String(Base64.getUrlDecoder().decode(cursor), StandardCharsets.UTF_8);
            String[] p = json.split("\\\\|");
            cursorTs = Long.parseLong(p[0]);
            cursorId = Long.parseLong(p[1]);
            hasCursor = true;
        }
        List<Event> out = new ArrayList<>();
        for (Event e : sorted) {
            if (hasCursor) {
                if (e.createdAt > cursorTs) continue;
                if (e.createdAt == cursorTs && e.id >= cursorId) continue;
            }
            out.add(e);
            if (out.size() > size) break;
        }
        String nextCursor = null;
        if (out.size() > size) {
            out.remove(out.size() - 1);
            Event last = out.get(out.size() - 1);
            String payload = last.createdAt + "|" + last.id;
            nextCursor = Base64.getUrlEncoder().withoutPadding().encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        }
        return new Page(out, nextCursor);
    }
}
`,
      hints: [
        'Sap xep giam dan theo (createdAt DESC, id DESC); id la tie-breaker khi cung createdAt.',
        'Cursor ma hoa (createdAt, id) cua item cuoi cung, Base64 URL-safe khong padding.',
        'Dieu kien sau moc: createdAt < cursorTs, hoac (createdAt == cursorTs va id < cursorId).',
        'On dinh khi them moi: su kien moi xuat hien o dau, khong thay doi gia tri item cu, nextCursor cu duoc su dung.',
      ],
      explain: `### Sap xep hop

Du lieu sap xep giam dan theo (createdAt DESC, id DESC). Nhieu su kien cung createdAt (batch import) thi tiep tuc theo id. Cursor phai luu ca hai gia tri de xac dinh vi tri "sau moc" dung.

### Cursor Base64

Cursor = Base64 URL-safe (khong padding) cua "createdAt|id". Decode, tach bang "|", phai dung 2 phan. Id luu chung (long) de khong mat phan nguyen.

### On dinh khi chen

Su kien moi co createdAt moi nhat xuat hien o dau danh sach. Gia tri cua su kien cu khong thay doi, nen "sau moc" duoc xac dinh bang cursor van dung. nextCursor cua trang da tai tien tuc hoan thanh cung duoc su dung duoc sau khi co su kien moi.

### Vi du thuc viet

He thong lich su giao dich tien dien tu: 50 trieu dong, them 2000 giao dich/giay. API lich su dung cursor pagination, trang 20 phai tra ket qua giong nhat neu co giao dich moi chen trong khoang lay trang 1 den trang 20. Dung OFFSET thi giao dich moi lam dich tat ca hang, client thay trung hoac mat dong. Dung cursor thi moi trang duoc xac dinh bang (createdAt, id), khong bi anh huong boi insert moi.

### Tra loi mau khi phong vien

"Phan trang cursor voi khoa (createdAt DESC, id DESC), ma hoa cursor bang Base64 URL-safe khong padding, luu ca hai gia tri cua item cuoi cung. Dieu kien 'sau moc': createdAt < cursorTs hoac (createdAt == cursorTs va id < cursorId). On dinh khi them moi vi su kien moi xuat hien o dau, khong thay doi gia tri item cu. Khong dung OFFSET vi chi phi tang tuyen tinh o trang sau."`,
    },
  ],
  check: [
    {
      q: 'Cursor phan trang voi sap xep (createdAt DESC, id DESC) phai luu gi? (Chọn 1)',
      options: [
        'Chi luu id cua item cuoi cung',
        'Luu (createdAt, id) cua item cuoi cung, ma hoa Base64',
        'Luu chi so (position) cua item cuoi cung',
        'Luu toan bo danh sach id cua trang hien tai',
      ],
      answer: 1,
      explain: 'Cursor phai luu (createdAt, id) cua item cuoi cung de xac dinh "sau moc" dung. Chi luu id bi sai khi co nhieu su kien cung thoi gian.',
    },
    {
      q: 'Tai sao phan trang cursor on dinh khi co ban ghi moi chen vao? (Chọn 1)',
      options: [
        'Cursor luu gia tri (createdAt, id), khong luu vi tri; ban ghi moi o dau khong thay doi gia tri item cu',
        'OFFSET tu dong dieu chen khi co insert moi',
        'Server phai rebuild toan bo cursor sau moi insert',
        'Chi luu id va lay lai trang tu dau',
      ],
      answer: 0,
      explain: 'Cursor luu gia tri sap xep khong chi so. Ban ghi moi co thoi gian moi nhat xuat hien o dau, khong thay doi gia tri item cu, nen nextCursor cu van dung.',
    },
    {
      q: 'Nhieu su kien cung createdAt (batch import), sap xep bo sung theo gi? (Chọn 1)',
      options: [
        'Theo id (tie-breaker)',
        'Theo type (alphabet)',
        'Khong can tie-breaker',
        'Theo ngau nhien',
      ],
      answer: 0,
      explain: 'Khi cung createdAt, tiep tuc sap xep theo id de xac dinh thu tu duy nhat, tranh nhay hoac lap trang.',
    },
  ],
  related: ['api-003', 'api-017'],
  tags: ['pagination', 'cursor', 'keyset', 'Base64', 'event-stream', 'stable'],
},
{
  id: 'lesson-api-027',
  track: 'api',
  order: 27,
  title: 'Leaky bucket và GCRA: burst được qua ngay hay phải trễ?',
  level: 'senior',
  minutes: 45,
  goals: [
    'Phân biệt token bucket (cho burst, không trễ) với leaky bucket (hàng đợi, ra đều) và GCRA (policer một trạng thái, tương đương token bucket)',
    'Cài GCRA bằng biến TAT và công thức tolerance, rồi chứng minh bằng đồng hồ giả rằng burst và nhịp đều đúng',
    'Cài leaky bucket có hàng đợi hữu hạn, tính độ trễ chờ và trả 429 khi đầy',
    'Chọn capacity/refill từ hạn mức downstream và ngân hàng thời gian, biết khi nào nên trễ (shape) khi nào từ chối (police)',
  ],
  body: `### Tóm tắt

Rate limit không có một hình duy nhất. **Token bucket** cho phép **burst** (nhiều request dồn ngay trong thời gian ngắn) rồi mới hạ về tốc độ nạp; hợp với client con người và quota theo ngày. **Leaky bucket** cổ điển là một **hàng đợi**: request vào hàng nếu còn chỗ, rồi ra với tốc độ cố định, nên downstream không bao giờ thấy burst. **GCRA** (Generic Cell Rate Algorithm) là mô hình gọn không cần hàng đợi: một trạng thái TAT (theoretical arrival time, thời điểm đến lý thuyết) mô phỏng token bucket với cùng công suất và cùng độ sâu burst. Bài này dạy cả ba mô hình, tập trung vào khác nhau: burst được **qua ngay** hay bị **trễ**, và khi nào chọn cái nào.

### 1. Ba mô hình và ba thuật ngữ

| Mô hình | Burst sau im lặng | Downstream thấy | Trạng thái | Độ trễ |
|---|---|---|---|---|
| Token bucket | tới capacity | burst rồi đều | tokens + lastRefill | gần 0 |
| Leaky bucket (hàng đợi) | tới capacity, xếp hàng | đều, có thể chờ | hàng đợi + lastDrain | q / R |
| GCRA | tới capacity (bằng token bucket) | burst rồi đều | TAT | gần 0 |

- **Burst**: nhiều request dồn trong thời gian ngắn, ví dụ 50 request trong 100ms.
- **Shape** (điều chỉnh bằng chờ): request được giữ để ra đều; độ trễ tăng, nhưng downstream không bị sốc.
- **Police** (giám sát và từ chối): request vượt hạn mức bị từ chối ngay bằng 429.

Leaky bucket có cả hai: hàng đợi hữu hạn → shape khi còn chỗ, police khi đầy. GCRA chỉ police, không chờ, nên nó không làm downstream thấy đều hơn token bucket; nó chỉ là cách cài token bucket gọn hơn.

### 2. Token bucket: mốc để so sánh

Token bucket có hai số: capacity C (sức chứa token) và refill R (token/giây). Số token tại thời điểm t là:

~~~text
tokens(t) = min(C, tokens(t0) + (t - t0) / 1000.0 * R)
~~~

Với C=20, R=10 token/giây: lọ đầy 20; 20 request tại t=0 đều qua; request thứ 21 bị 429; sau 100ms nạp 1 token, request tiếp theo qua. Sau 60 giây im lặng, lọ vẫn đầy 20, nên 20 request dồn lại qua ngay. Không có độ trễ: request được xét tức thì.

Điểm cần nhớ: token bucket **không** bảo vệ downstream khỏi burst; nó chỉ giới hạn tốc độ trung bình và cho phép một burst có kích thước C. Nếu downstream chỉ chịu 5 request/giây đồng thời, 20 request dồn vẫn có thể làm nó sập.

### 3. Leaky bucket cổ điển: hàng đợi, ra đều

Leaky bucket (lọ rò) hình dung như một cái chậu có lỗ: nước (request) đổ vào, nước chảy ra đều với tốc độ R; chậu đầy thì nước mới bị đè khỏi (từ chối). Trong máy tính, "nước chảy ra" là request được phục vụ/đẩy xuống downstream với tốc độ R.

Cách hoạt động:

- Hàng đợi có sức chứa C (số request đang xử lý + đang chờ).
- Request đến: nếu hàng chưa đầy thì vào hàng (accepted); nếu đầy thì 429.
- Mỗi 1/R giây, một request rời hàng và đi xuống downstream (hoặc được xử lý).
- Burst C được "hấp thụ" nhưng phải mất C/R giây để xả hết.

Ví dụ số: R=10 request/giây (mỗi 100ms), C=3. Tại t=0 có 4 request cùng lúc: 3 vào hệ thống, request thứ 4 bị 429. Request 1 ra ở 0ms, request 2 ở 100ms, request 3 ở 200ms (giả định worker bắt đầu ngay). Nếu request 5 đến ở t=150ms, lúc đó đã có 2 slot rỗng (2 request đã ra), nên nó vào và ra ở 300ms.

Độ trễ: nếu khi request đến hàng có q request (đang xử lý + chờ), nó chờ khoảng q/R giây. Với R=10/s, q=3 → 300ms; q=100 → 10 giây. Đây là lý do **không nên** để hàng đợi không giới hạn: hàng đợi dài biến "được chấp nhận" thành "sẽ timeout", và client retry sẽ làm tải tăng gấp đôi. Hàng đợi hữu hạn + 429 sớm (load shedding) thường tốt hơn cho API đồng bộ.

Vì sao downstream thấy đều: dù 1000 request dồn tại t=0, output chỉ 10/s, nên database/provider không nhận 1000 kết nối đồng thời. Đây là lợi ích chính khi downstream bị giới hạn bởi **số kết nối hoặc CPU**, không chỉ tốc độ.

Trade-off: burst bị đổi thành độ trễ. Nếu client timeout 1 giây và C/R = 30 giây, request "được chấp nhận" vẫn timeout; phải đặt C/R nhỏ hơn ngân hàng thời gian của client, hoặc từ chối sớm.

Về production: Nginx {{limit_req}} dùng mô hình leaky bucket; {{burst=N}} cho phép N request vượt tốc độ, và {{nodelay}} cho chúng xử lý ngay (gần token bucket), không {{nodelay}} thì chúng bị trễ theo rate. Cần kiểm tra bản/docs của nginx đang dùng vì tên tham số có thể khác giữa các bản.

Nhiều instance: nếu mỗi app instance có một hàng đợi riêng, downstream vẫn thấy burst x số instance. Muốn giới hạn tổng thì phải có hàng đợi/limiter dùng chung (gateway, Redis, database) — bài này chỉ cài mô hình một tiến trình.

### 4. GCRA: một số thay cho cả hàng đợi

GCRA dùng hai tham số: T = 1/R (mili-giây cho mỗi request) và tau = (C - 1) * T, với C là độ sâu burst (tương đương capacity token bucket). Trạng thái duy nhất là TAT (theoretical arrival time, thời điểm đến lý thuyết), tính bằng mili-giây.

Khi request đến tại t:

- Nếu t >= TAT - tau: cho qua, rồi TAT = max(TAT, t) + T.
- Nếu không: từ chối; thời điểm được cho qua tiếp theo là TAT - tau.

Vì sao đúng: với C=20, R=10/s thì T=100ms, tau=1900ms. Sau 19 request tại t=0, TAT=1900ms; request thứ 20 kiểm tra 0 >= 1900-1900=0 nên được qua, TAT thành 2000ms. Request thứ 21 kiểm tra 0 >= 2000-1900=100, sai nên bị từ chối. Đúng 20 request burst, sau đó một request mỗi 100ms.

Sau 60 giây không request, TAT vẫn 2000ms (nó không tự tiến nếu không có request đến). Request tại t=60000: 60000 >= 2000-1900=100 nên được qua, TAT=max(2000,60000)+100=60100ms; các request tiếp theo cũng tạo burst 20 vì tau=1900ms. Đây chính là hành vi token bucket capacity 20, refill 10/s.

Vì sao dùng GCRA: chỉ một số TAT (thay vì hàng đợi hoặc hai biến tokens/lastRefill), dễ kiểm toán, và dùng trong xử lý gom công tín trên mạng. Nhưng nó **vẫn là policer**: burst đi ngay, không trễ. Nếu cần downstream thấy đều, phải dùng hàng đợi (leaky bucket) hoặc chờ ở tầng trên.

Concurrency: hai thread cùng đọc TAT và cùng cho qua sẽ vượt hạn mức (cùng kiểu race condition check-then-act). Phải cập nhật TAT một cách nguyên tử: synchronized trên bucket (vùng tới hạn chỉ vài phép số) hoặc CAS/lock. Với nhiều key, mỗi key một bucket; ConcurrentHashMap.computeIfAbsent để không tạo hai bucket cho một key.

### 5. Chọn tham số và lỗi production

- C (capacity/tau) là burst cho phép; R là tốc độ trung bình bảo vệ downstream. Đặt R bằng hạn mức thực sự của downstream (request/giây), không phải tốc độ trung bình của chính bạn.
- Đặt C/R nhỏ hơn timeout client, nếu không request được chấp nhận sẽ timeout và client retry.
- Token bucket C quá lớn → burst khủng khi downstream nhỏ; quá nhỏ → client hay 429 dù tốc độ trung bình thấp.
- Leaky queue C quá nhỏ → 429 sớm; C quá lớn → 429 muộn nhưng độ trễ lớn. Chọn theo p99 latency và timeout.
- Retry-After phải tính đúng thời điểm có slot; nếu client retry đồng loạt, có retry storm. Thêm jitter ở client (nghỉ ngẫu nhiên) và giới hạn số lần retry.
- Giám sát: metric accepted/rejected/queue depth/wait. Queue depth tăng liên tục nghĩa là downstream không kịp; giảm rate hoặc scale downstream, đừng chỉ tăng C.
- Ví dụ: provider SMS cho 5 request/giây; 4 instance app mỗi instance 5/s → tổng 20/s nếu mọi instance đều chạy ở giới hạn, vượt 5/s. Cách đúng là một gateway/limiter chung 5/s (hoặc chia rõ 5/s tổng), không nhân dư per-instance. Đây là chuyện phân tán; bài này chỉ nêu.

### 6. Ví dụ đời thực

Hệ thống đặt lịch hẹn gọi dịch vụ SMS ngoài để gửi mã xác nhận. Provider cho 5 SMS/giây, nhưng app có 4 instance và mỗi instance tự giới hạn 5/s. Giờ cao điểm 400 request/phút (khoảng 6.7/s), provider chỉ 5/s. Triệu chứng: một phần lớn request SMS không gửi, log thấy 429 từ provider, p95 của API gửi mã tăng vì client retry. Điều tra: xem cấu hình limiter mỗi instance (5/s), số instance (4), và rate của provider (5/s) → tổng 20/s vượt hạn mức. Xử lý: đưa limiter về một gateway chung 5/s, hoặc giảm per-instance xuống khoảng 1.25/s và chấp nhận không đều; thêm retry có jitter và kiểm tra trạng thái gửi trước khi gửi lại. Kết quả: 429 giảm mạnh, p95 ổn, nhưng độ trễ gửi SMS tăng vì chờ slot; nếu cần gửi ngay, dùng hàng đợi bền (outbox) và xử lý lại khi provider có dư. Số liệu minh hoạ: 400 request/phút = 6.7/s; 4 x 5 = 20/s, tức bốn lần hạn mức 5/s của provider; đừng suy ra "4 instance x 5/s" là 5/s.

### 7. Trả lời mẫu khi phỏng vấn

Rate limit có hai mục tiêu khác nhau: giới hạn tốc độ trung bình và quyết định xử lý burst. Token bucket cho phép burst tới capacity, phù hợp khi client con người hoặc quota theo ngày; request được xét tức thì nên độ trễ gần bằng 0. Leaky bucket là hàng đợi: request vào hàng nếu còn chỗ, rồi ra với tốc độ cố định R, nên downstream không thấy burst; đổi lại, request phải chờ q/R và nếu hàng đầy thì 429. GCRA là bản gọn: một trạng thái TAT, với T=1/R và tau=(C-1)T; nó tương đương token bucket cùng capacity, nên burst vẫn đi ngay, không trễ. Khi chọn, tôi hỏi downstream chịu được gì: nếu chỉ tốc độ, token bucket; nếu số kết nối đồng thời hoặc CPU, hàng đợi hữu hạn và 429 sớm; nếu cần chờ, dùng queue nhưng phải đảm bảo C/R nhỏ hơn timeout client. Luôn đo rejected, queue depth và wait; queue depth tăng liên tục nghĩa là downstream không kịp, không phải tăng C.

### Liên hệ phỏng vấn

Interviewer hay hỏi tiếp: khi nào chọn token bucket thay leaky bucket, vì sao GCRA tương đương token bucket, cách tính retryAfter, tại sao không nên block thread khi hàng đầy, và nhiều instance làm sao giới hạn tổng. Nếu được trả lời đúng bốn ý này (burst, trễ, trạng thái, giới hạn tổng) bạn đã đủ cho một câu hỏi rate limiting nâng cao.`,
  exercises: [
    {
      title: 'Gcra: policer một trạng thái với đồng hồ giả và nhiều client',
      prompt: 'Viết class Gcra (policer) và KeyedGcra (mỗi client một bucket). Chỉ JDK chuẩn, Java 17, không I/O, không Thread.sleep, không dùng thời gian thực: mọi method nhận nowMillis từ caller.\n\n1) Gcra\n- Constructor Gcra(double capacity, double refillPerSecond): capacity > 0, refillPerSecond > 0; nếu sai ném IllegalArgumentException. Bucket bắt đầu đầy: lần gọi đầu tiên với nowMillis = T0 được cho qua và neo TAT = T0.\n- T = 1000.0 / refillPerSecond (mili-giây mỗi request); tau = (capacity - 1) * T.\n- synchronized boolean tryAcquire(long nowMillis): nếu nowMillis >= tat - tau thì cho qua và tat = max(tat, nowMillis) + T; trả true. Nếu không, trả false và không đổi tat. Lần đầu: neo tat = nowMillis rồi kiểm tra như bình thường.\n- synchronized long retryAfterMillis(long nowMillis): trả 0 nếu lần gọi này sẽ được qua; nếu không, trả ceil((tat - tau - nowMillis)) mili-giây, tối thiểu 0; không đổi trạng thái. Nếu chưa neo, trả 0.\n\n2) KeyedGcra\n- Constructor KeyedGcra(double capacity, double refillPerSecond).\n- boolean tryAcquire(String key, long nowMillis): key null hoặc rỗng/toàn khoảng trắng thì ném IllegalArgumentException; mỗi key một Gcra riêng bằng ConcurrentHashMap.computeIfAbsent.\n- int size(): số key đang theo dõi.',
      starter: 'import java.util.concurrent.ConcurrentHashMap;\n\nclass Gcra {\n    private final double capacity;\n    private final double interval;\n    private final double tau;\n    private double tat;\n    private boolean anchored;\n\n    Gcra(double capacity, double refillPerSecond) {\n        this.capacity = capacity;\n        this.interval = 1000.0 / refillPerSecond;\n        this.tau = (capacity - 1) * interval;\n    }\n\n    boolean tryAcquire(long nowMillis) {\n        throw new UnsupportedOperationException("TODO");\n    }\n\n    long retryAfterMillis(long nowMillis) {\n        throw new UnsupportedOperationException("TODO");\n    }\n}\n\nclass KeyedGcra {\n    private final ConcurrentHashMap<String, Gcra> buckets = new ConcurrentHashMap<>();\n    private final double capacity;\n    private final double refillPerSecond;\n\n    KeyedGcra(double capacity, double refillPerSecond) {\n        this.capacity = capacity;\n        this.refillPerSecond = refillPerSecond;\n    }\n\n    boolean tryAcquire(String key, long nowMillis) {\n        throw new UnsupportedOperationException("TODO");\n    }\n\n    int size() {\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
      tests: 'import java.util.ArrayList;\nimport java.util.List;\nimport java.util.concurrent.CountDownLatch;\nimport java.util.concurrent.ExecutorService;\nimport java.util.concurrent.Executors;\nimport java.util.concurrent.Future;\nimport java.util.concurrent.TimeUnit;\n\npublic class Main {\n    static int passed = 0, total = 0;\n\n    static void check(String name, Runnable r) {\n        total++;\n        try { r.run(); passed++; System.out.println("PASS " + name); }\n        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }\n    }\n\n    static void eq(Object expected, Object actual) {\n        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);\n    }\n\n    public static void main(String[] args) {\n        check("burst capacity then pace with refill", () -> {\n            Gcra g = new Gcra(5, 2.0);\n            for (int i = 0; i < 5; i++) eq(true, g.tryAcquire(0));\n            eq(false, g.tryAcquire(0));\n            eq(500L, g.retryAfterMillis(0));\n            eq(true, g.tryAcquire(500));\n            eq(false, g.tryAcquire(500));\n        });\n        check("pace one per interval after burst", () -> {\n            Gcra g = new Gcra(3, 10.0);\n            boolean[] got = { g.tryAcquire(0), g.tryAcquire(0), g.tryAcquire(0), g.tryAcquire(0), g.tryAcquire(100), g.tryAcquire(200), g.tryAcquire(300), g.tryAcquire(400) };\n            eq(true, got[0]); eq(true, got[1]); eq(true, got[2]); eq(false, got[3]);\n            eq(true, got[4]); eq(true, got[5]); eq(true, got[6]); eq(true, got[7]);\n        });\n        check("idle refill clamps to capacity", () -> {\n            Gcra g = new Gcra(3, 2.0);\n            eq(true, g.tryAcquire(0)); eq(true, g.tryAcquire(0)); eq(true, g.tryAcquire(0)); eq(false, g.tryAcquire(0));\n            for (int i = 0; i < 3; i++) eq(true, g.tryAcquire(10_000));\n            eq(false, g.tryAcquire(10_000));\n        });\n        check("retryAfterMillis does not change state", () -> {\n            Gcra g = new Gcra(2, 1.0);\n            eq(true, g.tryAcquire(0)); eq(true, g.tryAcquire(0));\n            eq(1000L, g.retryAfterMillis(0));\n            eq(1000L, g.retryAfterMillis(0));\n            eq(false, g.tryAcquire(0));\n            eq(true, g.tryAcquire(1000));\n        });\n        check("keys are independent and blank keys are rejected", () -> {\n            KeyedGcra rl = new KeyedGcra(2, 1.0);\n            eq(true, rl.tryAcquire("a", 0)); eq(true, rl.tryAcquire("a", 0)); eq(false, rl.tryAcquire("a", 0));\n            eq(true, rl.tryAcquire("b", 0)); eq(true, rl.tryAcquire("b", 0)); eq(false, rl.tryAcquire("b", 0));\n            eq(2, rl.size());\n            try { rl.tryAcquire("  ", 0); throw new AssertionError("blank key accepted"); }\n            catch (IllegalArgumentException expected) { }\n            try { rl.tryAcquire(null, 0); throw new AssertionError("null key accepted"); }\n            catch (IllegalArgumentException expected) { }\n        });\n        check("concurrent same key allow exactly capacity", () -> {\n            KeyedGcra rl = new KeyedGcra(6, 1.0);\n            int n = 20;\n            ExecutorService pool = Executors.newFixedThreadPool(n);\n            CountDownLatch start = new CountDownLatch(1);\n            List<Future<Boolean>> futures = new ArrayList<>();\n            try {\n                for (int i = 0; i < n; i++) {\n                    futures.add(pool.submit(() -> {\n                        start.await();\n                        return rl.tryAcquire("k", 0);\n                    }));\n                }\n                start.countDown();\n                int allowed = 0;\n                for (Future<Boolean> f : futures) if (f.get(5, TimeUnit.SECONDS)) allowed++;\n                eq(6, allowed);\n                eq(false, rl.tryAcquire("k", 0));\n            } catch (Exception e) {\n                throw new AssertionError(e);\n            } finally {\n                pool.shutdownNow();\n            }\n        });\n        System.out.println("RESULT " + passed + "/" + total);\n    }\n}',
      reference: 'import java.util.concurrent.ConcurrentHashMap;\n\nclass Gcra {\n    private final double capacity;\n    private final double interval;\n    private final double tau;\n    private double tat;\n    private boolean anchored;\n\n    Gcra(double capacity, double refillPerSecond) {\n        if (capacity <= 0) throw new IllegalArgumentException("capacity must be > 0");\n        if (refillPerSecond <= 0) throw new IllegalArgumentException("refillPerSecond must be > 0");\n        this.capacity = capacity;\n        this.interval = 1000.0 / refillPerSecond;\n        this.tau = (capacity - 1) * interval;\n    }\n\n    synchronized boolean tryAcquire(long nowMillis) {\n        if (!anchored) { tat = nowMillis; anchored = true; }\n        if (nowMillis >= tat - tau) {\n            tat = Math.max(tat, nowMillis) + interval;\n            return true;\n        }\n        return false;\n    }\n\n    synchronized long retryAfterMillis(long nowMillis) {\n        if (!anchored) return 0;\n        if (nowMillis >= tat - tau) return 0;\n        long wait = (long) Math.ceil(tat - tau - nowMillis);\n        return Math.max(0L, wait);\n    }\n}\n\nclass KeyedGcra {\n    private final ConcurrentHashMap<String, Gcra> buckets = new ConcurrentHashMap<>();\n    private final double capacity;\n    private final double refillPerSecond;\n\n    KeyedGcra(double capacity, double refillPerSecond) {\n        this.capacity = capacity;\n        this.refillPerSecond = refillPerSecond;\n    }\n\n    boolean tryAcquire(String key, long nowMillis) {\n        if (key == null || key.isBlank()) throw new IllegalArgumentException("key is required");\n        Gcra bucket = buckets.computeIfAbsent(key, k -> new Gcra(capacity, refillPerSecond));\n        return bucket.tryAcquire(nowMillis);\n    }\n\n    int size() {\n        return buckets.size();\n    }\n}',
      hints: [
        'Tính interval và tau một lần trong constructor; chỉ TAT thay đổi khi cho qua.',
        'Lần gọi đầu chưa neo: đặt tat = nowMillis rồi kiểm tra, đừng dùng tau để cho qua vô hạn.',
        'retryAfterMillis chỉ đọc, không ghi tat; nếu đã đủ quyền thì trả 0.'
      ],
      explain: 'GCRA là token bucket viết lại bằng một số: TAT là mốc tiếp theo, tau là dung sai burst. Với C=20, R=10/s thì T=100ms và tau=1900ms, nên 20 request tại cùng một lúc đều qua, sau đó một request mỗi 100ms. Nếu không neo TAT ở lần gọi đầu, bucket sẽ không có mốc và kết quả phụ thuộc giờ bắt đầu. retryAfterMillis phải là hàm thuần: nếu nó ghi TAT thì một lần tính header làm mất quyền của request sau. Với nhiều key, ConcurrentHashMap.computeIfAbsent đảm bảo mỗi key chỉ có một bucket; nếu dùng if-contains-then-put thì hai thread có thể tạo hai bucket cho cùng key và vượt hạn mức. Còn nhớ: GCRA là policer, không có hàng đợi, nên burst đi ngay; muốn downstream thấy đều phải dùng hàng đợi hoặc chờ ở tầng trên.'
    },
    {
      title: 'LeakyQueue: hàng đợi hữu hạn, burst bị trễ, đầy thì 429',
      prompt: 'Viết class LeakyQueue (hàng đợi hữu hạn, ra đều) và KeyedLeaky (mỗi client một hàng). Chỉ JDK chuẩn, Java 17, không I/O, không Thread.sleep, không dùng thời gian thực: mọi method nhận nowMillis từ caller.\n\n1) LeakyQueue\n- Constructor LeakyQueue(double capacity, double ratePerSecond): capacity > 0, ratePerSecond > 0; nếu sai ném IllegalArgumentException. Hàng bắt đầu rỗng.\n- synchronized boolean tryAccept(long nowMillis): lần gọi đầu neo lastDrainMs = nowMillis. Tính elapsed = nowMillis - lastDrainMs; freed = floor(ratePerSecond * elapsed / 1000); queued = max(0, queued - freed); lastDrainMs = nowMillis. Nếu queued < capacity thì queued++, trả true; nếu không trả false (không đổi queued).\n- int queued(): số request đang trong hệ thống (đang xử lý + chờ), không đổi trạng thái.\n- long estimatedWaitMs(long nowMillis): nếu queued == 0 trả 0; ngược lại trả ceil(queued / ratePerSecond * 1000), không đổi trạng thái. (Đây là chờ ước lượng nếu request được chấp nhận ngay; không phải scheduler thật.)\n\n2) KeyedLeaky\n- Constructor KeyedLeaky(double capacity, double ratePerSecond).\n- boolean tryAccept(String key, long nowMillis): key null/trống thì ném IllegalArgumentException; mỗi key một LeakyQueue riêng bằng ConcurrentHashMap.computeIfAbsent.\n- int size(): số key đang theo dõi.',
      starter: 'import java.util.concurrent.ConcurrentHashMap;\n\nclass LeakyQueue {\n    private final double capacity;\n    private final double ratePerSecond;\n    private int queued;\n    private long lastDrainMs;\n    private boolean anchored;\n\n    LeakyQueue(double capacity, double ratePerSecond) {\n        this.capacity = capacity;\n        this.ratePerSecond = ratePerSecond;\n    }\n\n    synchronized boolean tryAccept(long nowMillis) {\n        throw new UnsupportedOperationException("TODO");\n    }\n\n    synchronized int queued() {\n        throw new UnsupportedOperationException("TODO");\n    }\n\n    synchronized long estimatedWaitMs(long nowMillis) {\n        throw new UnsupportedOperationException("TODO");\n    }\n}\n\nclass KeyedLeaky {\n    private final ConcurrentHashMap<String, LeakyQueue> buckets = new ConcurrentHashMap<>();\n    private final double capacity;\n    private final double ratePerSecond;\n\n    KeyedLeaky(double capacity, double ratePerSecond) {\n        this.capacity = capacity;\n        this.ratePerSecond = ratePerSecond;\n    }\n\n    boolean tryAccept(String key, long nowMillis) {\n        throw new UnsupportedOperationException("TODO");\n    }\n\n    int size() {\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
      tests: 'import java.util.ArrayList;\nimport java.util.List;\nimport java.util.concurrent.CountDownLatch;\nimport java.util.concurrent.ExecutorService;\nimport java.util.concurrent.Executors;\nimport java.util.concurrent.Future;\nimport java.util.concurrent.TimeUnit;\n\npublic class Main {\n    static int passed = 0, total = 0;\n\n    static void check(String name, Runnable r) {\n        total++;\n        try { r.run(); passed++; System.out.println("PASS " + name); }\n        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }\n    }\n\n    static void eq(Object expected, Object actual) {\n        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);\n    }\n\n    public static void main(String[] args) {\n        check("burst fills queue then rejects", () -> {\n            LeakyQueue q = new LeakyQueue(3, 2.0);\n            eq(true, q.tryAccept(0)); eq(true, q.tryAccept(0)); eq(true, q.tryAccept(0));\n            eq(false, q.tryAccept(0));\n            eq(3, q.queued());\n            eq(1500L, q.estimatedWaitMs(0));\n        });\n        check("drain by elapsed time accepts again", () -> {\n            LeakyQueue q = new LeakyQueue(3, 2.0);\n            q.tryAccept(0); q.tryAccept(0); q.tryAccept(0); eq(false, q.tryAccept(0));\n            eq(true, q.tryAccept(500));\n            eq(false, q.tryAccept(500));\n            eq(true, q.tryAccept(1000));\n            eq(true, q.tryAccept(1500));\n            eq(3, q.queued());\n        });\n        check("long idle drains the queue", () -> {\n            LeakyQueue q = new LeakyQueue(2, 1.0);\n            eq(true, q.tryAccept(0)); eq(true, q.tryAccept(0)); eq(false, q.tryAccept(0));\n            eq(true, q.tryAccept(5000));\n            eq(1, q.queued());\n        });\n        check("estimatedWaitMs does not change state", () -> {\n            LeakyQueue q = new LeakyQueue(3, 2.0);\n            q.tryAccept(0); q.tryAccept(0); q.tryAccept(0);\n            eq(1500L, q.estimatedWaitMs(0));\n            eq(1500L, q.estimatedWaitMs(0));\n            eq(false, q.tryAccept(0));\n            eq(3, q.queued());\n        });\n        check("keys are independent and blank keys are rejected", () -> {\n            KeyedLeaky rl = new KeyedLeaky(2, 1.0);\n            eq(true, rl.tryAccept("a", 0)); eq(true, rl.tryAccept("a", 0)); eq(false, rl.tryAccept("a", 0));\n            eq(true, rl.tryAccept("b", 0)); eq(true, rl.tryAccept("b", 0)); eq(false, rl.tryAccept("b", 0));\n            eq(2, rl.size());\n            try { rl.tryAccept("  ", 0); throw new AssertionError("blank key accepted"); }\n            catch (IllegalArgumentException expected) { }\n            try { rl.tryAccept(null, 0); throw new AssertionError("null key accepted"); }\n            catch (IllegalArgumentException expected) { }\n        });\n        check("concurrent same key allow exactly capacity", () -> {\n            KeyedLeaky rl = new KeyedLeaky(6, 1.0);\n            int n = 20;\n            ExecutorService pool = Executors.newFixedThreadPool(n);\n            CountDownLatch start = new CountDownLatch(1);\n            List<Future<Boolean>> futures = new ArrayList<>();\n            try {\n                for (int i = 0; i < n; i++) {\n                    futures.add(pool.submit(() -> {\n                        start.await();\n                        return rl.tryAccept("k", 0);\n                    }));\n                }\n                start.countDown();\n                int accepted = 0;\n                for (Future<Boolean> f : futures) if (f.get(5, TimeUnit.SECONDS)) accepted++;\n                eq(6, accepted);\n                eq(false, rl.tryAccept("k", 0));\n            } catch (Exception e) {\n                throw new AssertionError(e);\n            } finally {\n                pool.shutdownNow();\n            }\n        });\n        System.out.println("RESULT " + passed + "/" + total);\n    }\n}',
      reference: 'import java.util.concurrent.ConcurrentHashMap;\n\nclass LeakyQueue {\n    private final double capacity;\n    private final double ratePerSecond;\n    private int queued;\n    private long lastDrainMs;\n    private boolean anchored;\n\n    LeakyQueue(double capacity, double ratePerSecond) {\n        if (capacity <= 0) throw new IllegalArgumentException("capacity must be > 0");\n        if (ratePerSecond <= 0) throw new IllegalArgumentException("ratePerSecond must be > 0");\n        this.capacity = capacity;\n        this.ratePerSecond = ratePerSecond;\n    }\n\n    synchronized boolean tryAccept(long nowMillis) {\n        if (!anchored) { lastDrainMs = nowMillis; anchored = true; }\n        long elapsed = nowMillis - lastDrainMs;\n        if (elapsed > 0) {\n            long freed = (long) Math.floor(ratePerSecond * elapsed / 1000.0);\n            queued = Math.max(0, queued - (int) freed);\n            lastDrainMs = nowMillis;\n        }\n        if (queued < capacity) { queued++; return true; }\n        return false;\n    }\n\n    synchronized int queued() {\n        return queued;\n    }\n\n    synchronized long estimatedWaitMs(long nowMillis) {\n        if (queued == 0) return 0;\n        return (long) Math.ceil(queued / ratePerSecond * 1000.0);\n    }\n}\n\nclass KeyedLeaky {\n    private final ConcurrentHashMap<String, LeakyQueue> buckets = new ConcurrentHashMap<>();\n    private final double capacity;\n    private final double ratePerSecond;\n\n    KeyedLeaky(double capacity, double ratePerSecond) {\n        this.capacity = capacity;\n        this.ratePerSecond = ratePerSecond;\n    }\n\n    boolean tryAccept(String key, long nowMillis) {\n        if (key == null || key.isBlank()) throw new IllegalArgumentException("key is required");\n        LeakyQueue queue = buckets.computeIfAbsent(key, k -> new LeakyQueue(capacity, ratePerSecond));\n        return queue.tryAccept(nowMillis);\n    }\n\n    int size() {\n        return buckets.size();\n    }\n}',
      hints: [
        'Tách phần "drain theo elapsed" khỏi phần "cộng một request": drain chạy trước, rồi mới kiểm tra sức chứa.',
        'Dùng floor cho số request được xả; không được xả phần lẻ vì không có request nửa giây.',
        'estimatedWaitMs chỉ chia và làm tròn lên, không được sửa queued hay lastDrainMs.'
      ],
      explain: 'Leaky queue khác token bucket ở chỗ nó chấp nhận burst vào hàng rồi xả đều, nên burst đổi thành độ trễ chứ không mất. Cùng capacity 3 và rate 2/s, ba request đầu vào, request thứ bốn bị 429; sau 500ms một slot rỗng nên có thêm một request. Nếu hàng đợi không giới hạn, request sẽ chờ rất lâu mà client vẫn tưởng thành công; do đó capacity phải nhỏ hơn ngân hàng thời gian của client. estimatedWaitMs là giá trị ước lượng (queued / rate), không phải lịch trình thật; hệ thống thật cần một scheduler hoặc gắn deadline từng request. Concurrency vẫn là race condition nếu không synchronized: hai thread cùng đọc queued và cùng cộng sẽ nhận quá capacity.'
    }
  ],
  check: [
    {
      q: 'Khác nhau cốt lõi giữa token bucket và leaky bucket hàng đợi là gì?',
      options: [
        'Token bucket cho burst qua ngay; leaky queue chấp nhận burst vào hàng rồi ra đều, nên có độ trễ',
        'Token bucket dùng hàng đợi, leaky bucket dùng hai biến số',
        'Leaky bucket không bao giờ từ chối request',
        'Token bucket luôn làm downstream thấy đều'
      ],
      answer: 0,
      explain: 'Token bucket xét tức thì và cho burst tới capacity. Leaky queue cho request vào hàng nếu còn chỗ và xả với tốc độ R, nên burst bị trễ q/R; khi hàng đầy thì 429. Hai mô hình không phải "một dùng hàng đợi, một dùng biến số" theo cách đó: cả hai đều có trạng thái, và leaky bucket có thể từ chối khi đầy.'
    },
    {
      q: 'Với C=20, R=10 request/giây, giá trị tau = (C-1)*T của GCRA là bao nhiêu?',
      options: [
        '100ms',
        '1900ms',
        '2000ms',
        '200ms'
      ],
      answer: 1,
      explain: 'T=1/R=100ms; tau=(20-1)*100ms=1900ms. Độ sâu burst là 20 request, nhưng tolerance để 20 request tại cùng một lúc đều qua là 19 khoảng cách, không phải 20.'
    },
    {
      q: 'Khi nào nên chọn leaky bucket hàng đợi thay vì token bucket?',
      options: [
        'Khi downstream chịu được burst nhưng không chịu độ trễ',
        'Khi downstream bị giới hạn bởi số kết nối/CPU và có thể chờ, với ngân hàng thời gian của client lớn hơn C/R',
        'Khi muốn bỏ hoàn toàn việc từ chối request',
        'Khi chỉ có một instance và không có downstream'
      ],
      answer: 1,
      explain: 'Leaky queue dùng khi cần downstream thấy đều và chờ chấp nhận được; token bucket phù hợp khi cần burst tức thì và chấp nhận 429. Không có phương án "bỏ từ chối" nếu downstream vượt hạn mức; và chỉ có một instance không giải quyết vấn đề downstream.'
    },
    {
      q: 'Vì sao hàng đợi không giới hạn thường là ý tồi cho API đồng bộ?',
      options: [
        'Vì nó khiến memory luôn bằng 0',
        'Vì request được chấp nhận nhưng có thể timeout, và client retry làm tải tăng',
        'Vì nó không thể tính rate limit',
        'Vì hàng đợi không cần concurrency'
      ],
      answer: 1,
      explain: 'Hàng đợi dài biến request thành "đã nhận" nhưng chưa xong; nếu vượt timeout client, client retry và tải nhân đôi. Hàng đợi hữu hạn + 429 sớm (load shedding) thường tốt hơn cho API đồng bộ.'
    }
  ],
  related: ['api-019', 'api-036', 'api-057'],
  tags: ['rate limiting', 'leaky bucket', 'GCRA', 'token bucket', 'backpressure']
},
{
  id: 'lesson-api-028',
  track: 'api',
  order: 28,
  title: 'HTTP/2 so với HTTP/1.1: multiplexing, head-of-line blocking và khi nào HTTP/1.1 vẫn đủ',
  level: 'senior',
  minutes: 40,
  goals: [
    'Giải thích HTTP/2 giữ ngữ nghĩa HTTP/1.1 nhưng đổi framing sang binary, multiplexing nhiều stream trên một connection và nén header bằng HPACK',
    'Giải thích head-of-line blocking ở tầng ứng dụng (HTTP/1.1) và tầng TCP (HTTP/2), vì sao HTTP/3/QUIC ra đời',
    'Biết kiểm tra protocol đang dùng (ALPN, curl, DevTools) và các trade-off triển khai (TLS, proxy, timeout, retry, gRPC)',
    'Chọn HTTP/1.1, HTTP/2 hay HTTP/3 theo workload: số resource, mạng lossy, môi trường proxy/giám sát'
  ],
  body: `### Tóm tắt

HTTP/2 **giữ nguyên ngữ nghĩa** của HTTP/1.1: method, status code, header, body, content negotiation, cookie đều còn đó. Thay đổi nằm ở cách truyền: HTTP/2 dùng framing nhị phân, nhiều **stream** chạy đồng thời trên **một** connection TCP, nén header bằng HPACK và có flow control. Nhờ vậy nó khắc phục **head-of-line blocking** ở tầng ứng dụng của HTTP/1.1 (mỗi connection xử lý một request tại một thời điểm, trình duyệt mở khoảng 6 connection mỗi host). Nhưng HTTP/2 vẫn chạy trên TCP, nên một segment mất vẫn có thể làm **tất cả** stream trên connection đó bị dừng (head-of-line ở tầng TCP). HTTP/3 chạy QUIC trên UDP để tách stream độc lập. Bài này giải thích cơ chế, cách đo, và khi nào HTTP/1.1 vẫn đủ.

### 1. HTTP/1.1: điểm mạnh và điểm nghẽn

HTTP/1.1 là text-based: request/response là các dòng text, với persistent connection (keep-alive) để không mở TCP mới cho mọi request. Điều tốt: dễ đọc, dễ debug, tương thích rất rộng. Điểm nghẽn:

- Mỗi connection theo mặc định xử lý một request ở một thời điểm (trừ pipelining, hiếm khi dùng và vẫn còn head-of-line). Trình duyệt mở khoảng **6 connection mỗi host** (con số thay đổi theo trình duyệt/phiên bản) để gửi nhiều song song.
- Với 80 resource trên một host, HTTP/1.1 cần khoảng 80/6 = 14 "lượt" song song, mỗi lượt gồm thời gian mạng (RTT) và thời gian server. Nếu RTT 100ms và mỗi request 200ms, mức tối giản là 14 x 300ms = 4200ms (mô hình đơn giản, không kể cache/connection reuse chi tiết).
- Header lặp lại cho mỗi request (Cookie, User-Agent, Accept...) không được nén thành bảng như HTTP/2; body thì không bị nén bởi HTTP/2 (nội dung đã nén ở tầng application là chuyện riêng).

Pipelining (gửi nhiều request trên một connection trước khi nhận response) có tồn tại nhưng rất ít dùng vì một response chậm làm chờ tất cả các request sau trên connection đó — chính là head-of-line.

### 2. HTTP/2: gì thay đổi, gì giữ nguyên

**Giữ nguyên ngữ nghĩa:** {{GET}}/{{POST}}/status code/header/body, cách client và server thương lượng nội dung, cookie, caching. HTTP/2 không phải "một ngôn ngữ API mới"; nó là tầng transport/framing dưới các message HTTP cũ.

**Thay đổi:**

- **Framing nhị phân:** dữ liệu được chia thành frame có loại (HEADERS, DATA, SETTINGS, WINDOW_UPDATE, PING, RST_STREAM, GOAWAY...). Frame nhỏ hơn và dễ parse hơn text, nhưng khó nhìn bằng {{cat}} hơn.
- **Stream:** mỗi request/response là một stream với ID. Client tạo stream ID lẻ (odd), server có thể tạo stream ID chẵn (ví dụ push, dù push rất ít dùng). Nhiều stream chạy đồng thời trên **một** connection TCP; frame của các stream xen kẽ nhau, nhưng frame của một stream vẫn đúng thứ tự.
- **Multiplexing:** nhiều request/response chồng lên nhau trên one connection. Đây là điểm khác biệt lớn nhất: không cần 6 connection chỉ để có 6 request song song.
- **HPACK:** nén header bằng static/dynamic table; header lặp lại (Cookie, User-Agent) được tham chiếu instead of gửi lại. Cần client/server đồng bộ dynamic table, nên proxy hiểu sai HTTP/2 có thể làm hỏng luồng.
- **Flow control:** mỗi stream và cả connection có cửa sổ (window); receiver dùng WINDOW_UPDATE để cho phép gửi nhiều hơn. Mục đích: stream nhanh không chiếm hết bộ đếm của stream chậm. Lưu ý: flow control khác congestion control; TCP vẫn xử lý mất packet/điểm nút.
- **Server push:** từng có trong HTTP/2 (PUSH_PROMISE) nhưng rất ít được dùng và các trình duyệt đã bỏ hỗ trợ; đừng thiết kế API/delivery mới dựa vào push.
- **Priority:** đầu HTTP/2 có cơ chế priority phức tạp, thực tế nhiều implement gần như bỏ qua; RFC 9218 định nghĩa priority header cho HTTP/2/HTTP/3. Đừng giả định thứ tự ưu tiên sẽ được tuân thủ chính xác.

Về TLS: trình duyệt chỉ dùng h2 qua HTTPS (negotiated bằng ALPN trong TLS handshake, giá trị "h2"). h2c (HTTP/2 không TLS) tồn tại cho server/gRPC nội bộ, nhưng trình duyệt không dùng nó. gRPC dùng HTTP/2 cho stream/delimited messages, thường kèm TLS.

Một hệ quả đáng chú ý: một connection dùng chung. Nếu connection có lỗi/timeout, nhiều stream có thể bị ảnh hưởng cùng lúc; ngược lại, connection reuse giảm handshake. Cần timeout/reset theo stream (RST_STREAM) chứ không chỉ đứt connection.

### 3. Head-of-line blocking: hai tầng, không phải một

**Tầng ứng dụng (HTTP/1.1):** một connection chỉ một request tại một thời điểm (không pipelining thực dụng). Nếu response #1 chậm, request #2..#6 trên connection đó chờ. Trình duyệt bù bằng nhiều connection, nhưng số connection có giới hạn và mỗi connection có chi phí TCP/TLS handshake (dù keep-alive giảm chi phí này).

**Tầng TCP (HTTP/2):** HTTP/2 qua TCP; TCP đảm bảo thứ tự byte. Nếu một segment bị mất, receiver phải chờ segment đó đến trước khi xử lý byte phía sau, nên **mọi stream** trên connection đó có thể bị dừng, dù stream khác không phụ thuộc data bị mất. Đây là head-of-line của TCP, không phải của HTTP/2. Trên mạng lossy/mobile (mất packet, RTT cao), hiệu ứng này rõ hơn; trên mạng sạch, HTTP/2 thường nhanh hơn rõ rệt nhờ multiplexing.

**HTTP/3/QUIC:** QUIC chạy trên UDP, có stream độc lập nên một stream mất gói không chặn stream khác (congestion control và tái gửi vẫn ở mức connection). QUIC gộp handshake truyền tải và TLS 1.3 vào một quy trình, hỗ trợ resumption/0-RTT (cần cẩn thận với bảo mật và idempotency của retry). Đổi lại: UDP có thể bị chặn/firewall, CPU cao hơn, và triển khai phức tạp hơn; không phải nơi nào cũng nhanh hơn.

Ngoài ra, flow control của HTTP/2 có thể tạo chờ ở tầng ứng dụng: nếu server/application không đọc data của một stream, window có thể đầy và stream đó (hoặc connection, do window shared) bị chặn. Đây là "application-level HOL" không do mạng, cần đọc response/giải phóng buffer đúng cách.

### 4. Khi nào HTTP/2 không giúp, hay HTTP/1.1 vẫn đủ

- Ít resource, phần lớn là cache 304/3xx, hoặc page nhỏ: chi phí handshake/hpack/flow control có thể không đáng kể; HTTP/1.1 keep-alive vẫn ổn. Nhưng mặc định hiện đại dùng h2 nếu được, nên khó "tránh" h2.
- Proxy/load balancer terminate h2 rồi mở HTTP/1.1 tới origin: client thấy nhanh hơn, nhưng origin không nhận lợi ích multiplexing; phải kiểm tra protocol end-to-end (client → LB → origin).
- Môi trường giám sát/debug không hiểu h2: tcpdump/curl cũ, proxy dựa trên text parsing có thể vỡ; chuẩn hóa tool và test.
- Server CPU hạn chế: HPACK, flow control, nhiều stream tốn CPU; h2 không tự làm server nhanh hơn. Nếu bottleneck là application/DB, đổi protocol không giúp.
- Mạng rất lossy: h2 có thể không tốt hơn h1 bằng nhiều; HTTP/3 (QUIC) là lựa chọn cần thử, không phải mặc định tuyệt đối. Cũng có thể cần giữ h1 cho client/đường truyền không hỗ trợ.
- gRPC/internal: h2 là chuẩn; stream, deadline, metadata là phần lớn giá trị, không chỉ multiplexing.

Đừng dựa vào HTTP/1.1 pipelining; nó không phổ biến và vẫn head-of-line.

### 5. Đo bằng cách nào (trước khi tin vào blog)

- Dùng curl để xem protocol: một lệnh curl có tham số in ra http_version, kèm -s -o /dev/null; hoặc dùng curl -v để xem ALPN/protocol. So sánh bằng --http2 / --http1.1 (cú pháp khác nhau theo bản; dùng curl --version để biết hỗ trợ gì).
- Browser DevTools: cột Protocol (h2, h3, http/1.1) và timing; Network panel cho thấy request/connection nếu mở rộng.
- Server/LB log: protocol version, số stream, số RST_STREAM/timeout, RTT/loss nếu có.
- Test trên môi trường giống production: mạng thật/agent lossy, proxy, TLS termination. Chạy trên localhost LAN thường cho h2 đẹp giả tạo.
- So sánh theo công cụ metric: TTFB, LCP, request count, error/reset rate, CPU; không chỉ "h2 vs h1" một trang.

Số liệu minh hoạ (không phải benchmark): trang 80 resource, RTT 100ms, server 200ms/request: h1 6 connection ~14 lượt ~4.2s; h2 ideal 1 lượt ~300ms; nhưng nếu mạng có 2 tổn thất và mỗi mất làm connection dừng ~300ms, h2 ~300 + 2x300 = 900ms vẫn tốt hơn h1. Trên mạng lossy nhiều hơn, mức chênh thu nhỏ; HTTP/3 có thể giúp nếu QUIC được cho phép.

### 6. Ví dụ đời thực

Trang sản phẩm e-commerce có ~120 asset (ảnh, JS, CSS) trên cùng host. Trước bật h2, trình duyệt dùng ~6 connection, các asset lớn xếp hàng; LCP cao vào giờ cao điểm. Bật h2 ở CDN + origin (và kiểm tra origin cũng h2, không chỉ edge) giúp 120 request chạy nhiều stream trên ít connection; LCP giảm đáng kể trong test mạng sạch. Nhưng trên mạng 4G có mất packet, h2 không cải thiện bằng nhiều như kỳ vọng vì TCP HOL; thử HTTP/3 cho một nhóm và đo LCP/error rate, đồng thời theo dõi CPU proxy và tỷ lệ client không hỗ trợ QUIC. Quyết định không phải "bật h2 là xong" mà là đo trên từng loại mạng và kiểm tra protocol tới origin.

### 7. Trả lời mẫu khi phỏng vấn

HTTP/2 giữ nguyên ngữ nghĩa HTTP/1.1 nhưng đổi sang framing nhị phân, nhiều stream trên một connection TCP, nén header bằng HPACK và có flow control. Nó khắc phục head-of-line ở tầng ứng dụng: không cần nhiều connection cho nhiều request song song. Nhưng vẫn dùng TCP, nên một segment mất có thể dừng mọi stream trên connection đó — head-of-line ở tầng TCP. HTTP/3 dùng QUIC/UDP để stream độc lập, tránh HOL đó, đổi lại UDP có thể bị chặn và CPU cao hơn. Khi chọn, tôi hỏi workload: nhiều resource/đa dạng loại, mạng tốt thì h2 thường tốt; mạng lossy/mobile thì thử h3; hệ thống nội bộ/gRPC thì h2 là chuẩn. Điều quan trọng là đo protocol thật, kiểm tra proxy/LB có terminate h2 và origin có nhận h2 không, và theo dõi reset/error/CPU chứ không chỉ so sánh một trang trên localhost.

### Liên hệ phỏng vấn

Interviewer hay hỏi tiếp: HTTP/2 khác HTTP/1.1 ở phần nào mà vẫn giữ nguyên, vì sao cần HPACK và nó có vấn đề gì với proxy, head-of-line ở TCP giải thích thế nào, khi nào dùng HTTP/3, và làm sao kiểm tra protocol đang thật sự dùng. Trả lời được bốn ý framing/multiplexing, hai tầng HOL, HTTP/3, và cách đo là đủ cho một câu hỏi nâng cao.`,
  exercises: [
    {
      title: 'Simulator lập lịch: HTTP/1.1 nhiều connection so với HTTP/2 một connection',
      prompt: 'Viết class HttpScheduling với các static method mô hình hoá đơn giản (không phải mô hình chính xác của mạng, chỉ để so sánh chiến lược):\n\n- long h1Total(int requests, int connections, int rttMs, int serverMs): HTTP/1.1 dùng nhiều connection, mỗi connection xử lý request theo thứ tự. parallel = min(requests, connections); rounds = ceil(requests / parallel); trả về rounds * (rttMs + serverMs). Nếu requests = 0 trả 0; requests > 0 và connections <= 0 ném IllegalArgumentException; tham số nào < 0 cũng ném IllegalArgumentException.\n- long h2IdealTotal(int requests, int rttMs, int serverMs): HTTP/2 một connection, mọi stream chạy song song (giả định server xử lý được song song, không mất packet). Nếu requests = 0 trả 0; ngược lại trả rttMs + serverMs. Tham số < 0 ném IllegalArgumentException.\n- long h2WithLossTotal(int requests, int losses, int rttMs, int serverMs, int retransmitMs): như h2IdealTotal nhưng mỗi packet mất làm connection dừng một lần (rttMs + retransmitMs) và retry; cộng losses * (rttMs + retransmitMs) vào kết quả. requests = 0 trả 0; losses < 0 hoặc retransmitMs < 0 ném IllegalArgumentException; requests > 0 với rttMs/serverMs < 0 ném lỗi.\n\nChỉ JDK chuẩn, Java 17, không I/O, không Thread.sleep.',
      starter: 'class HttpScheduling {\n    static long h1Total(int requests, int connections, int rttMs, int serverMs) {\n        throw new UnsupportedOperationException("TODO");\n    }\n\n    static long h2IdealTotal(int requests, int rttMs, int serverMs) {\n        throw new UnsupportedOperationException("TODO");\n    }\n\n    static long h2WithLossTotal(int requests, int losses, int rttMs, int serverMs, int retransmitMs) {\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
      tests: 'public class Main {\n    static int passed = 0, total = 0;\n\n    static void check(String name, Runnable r) {\n        total++;\n        try { r.run(); passed++; System.out.println("PASS " + name); }\n        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }\n    }\n\n    static void eq(Object expected, Object actual) {\n        if (expected == null ? actual != null : !expected.equals(actual)) throw new AssertionError("expected " + expected + " got " + actual);\n    }\n\n    static void expectThrows(Runnable r) {\n        try { r.run(); throw new AssertionError("expected IllegalArgumentException"); }\n        catch (IllegalArgumentException expected) { }\n    }\n\n    public static void main(String[] args) {\n        check("h1 sixteen requests over six connections", () -> eq(4200L, HttpScheduling.h1Total(80, 6, 100, 200)));\n        check("h2 ideal one round", () -> eq(300L, HttpScheduling.h2IdealTotal(80, 100, 200)));\n        check("h2 with two losses adds retransmission stalls", () -> eq(900L, HttpScheduling.h2WithLossTotal(80, 2, 100, 200, 200)));\n        check("h1 boundary six and seven requests", () -> {\n            eq(300L, HttpScheduling.h1Total(6, 6, 100, 200));\n            eq(600L, HttpScheduling.h1Total(7, 6, 100, 200));\n        });\n        check("zero requests and invalid arguments", () -> {\n            eq(0L, HttpScheduling.h1Total(0, 6, 100, 200));\n            eq(0L, HttpScheduling.h2IdealTotal(0, 100, 200));\n            eq(0L, HttpScheduling.h2WithLossTotal(0, 5, 100, 200, 200));\n            expectThrows(() -> HttpScheduling.h1Total(1, 0, 100, 200));\n            expectThrows(() -> HttpScheduling.h1Total(1, 6, -1, 200));\n            expectThrows(() -> HttpScheduling.h2IdealTotal(1, 100, -1));\n            expectThrows(() -> HttpScheduling.h2WithLossTotal(1, -1, 100, 200, 200));\n        });\n        System.out.println("RESULT " + passed + "/" + total);\n    }\n}',
      reference: 'class HttpScheduling {\n    static long h1Total(int requests, int connections, int rttMs, int serverMs) {\n        if (requests < 0 || connections < 0 || rttMs < 0 || serverMs < 0) throw new IllegalArgumentException("invalid input");\n        if (requests == 0) return 0L;\n        if (connections <= 0) throw new IllegalArgumentException("invalid input");\n        int parallel = Math.min(requests, connections);\n        int rounds = (requests + parallel - 1) / parallel;\n        return (long) rounds * (rttMs + serverMs);\n    }\n\n    static long h2IdealTotal(int requests, int rttMs, int serverMs) {\n        if (requests < 0 || rttMs < 0 || serverMs < 0) throw new IllegalArgumentException("invalid input");\n        if (requests == 0) return 0L;\n        return (long) rttMs + serverMs;\n    }\n\n    static long h2WithLossTotal(int requests, int losses, int rttMs, int serverMs, int retransmitMs) {\n        if (requests < 0 || rttMs < 0 || serverMs < 0) throw new IllegalArgumentException("invalid input");\n        if (requests == 0) return 0L;\n        if (losses < 0 || retransmitMs < 0) throw new IllegalArgumentException("invalid input");\n        long base = (long) rttMs + serverMs;\n        return base + (long) losses * (rttMs + retransmitMs);\n    }\n}',
      hints: [
        'h1: chia requests cho parallel rồi làm tròn lên; dùng (requests + parallel - 1) / parallel để tránh double.',
        'h2 ideal: chỉ một vòng, nên cộng rttMs và serverMs; trường hợp 0 request trả 0.',
        'h2WithLossTotal: base giống h2 ideal, rồi cộng losses x (rttMs + retransmitMs); kiểm tra trước khi chia/nhân.'
      ],
      explain: 'Bài này chỉ so sánh một mô hình đơn giản: h1 bị giới hạn bởi số connection, h2 giả định nhiều stream chạy song song trên một connection. Con số 4200ms cho 80 request/6 connection/100ms/200ms là 14 lượt x 300ms; h2 ideal là 300ms vì mọi stream chồng lên nhau. Mô hình bỏ qua cache, connection reuse, server xử lý song song thực tế, TCP loss chi tiết và HTTP/3; hãy dùng nó để thấy xu hướng, rồi đo thật. Hàm phải validate đầu vào và trả 0 cho 0 request, nếu không sẽ có kết quả vô nghĩa hoặc lỗi khi requests = 0.'
    },
    {
      title: 'Http2Streams: rule ID của stream client và RESET_STREAM',
      prompt: 'Viết class Http2Tracks cho một client HTTP/2 đơn giản (chỉ stream do client khởi tạo):\n\n- boolean tryOpen(int streamId): chỉ chấp nhận streamId lẻ, > 0, lớn hơn id đã mở/lastInitiated gần nhất, và chưa từng mở/đóng. Nếu hợp lệ: ghi nhận đã mở, trả true; nếu không hợp lệ (chẵn, <= 0, nhỏ hơn hoặc bằng lastInitiated, đã mở/đóng) trả false. ID sau khi đóng không dùng lại.\n- boolean tryReset(int streamId): chỉ reset stream đang mở; nếu có thì bỏ khỏi danh sách mở và trả true; nếu không mở (kể cả id chẵn/đã đóng) trả false.\n- int active(): số stream đang mở.\n- int lastInitiated(): id client đã khởi tạo lớn nhất (0 nếu chưa có).\n\nClass phải deterministic, không I/O, không Thread.sleep. Mỗi instance giữ trạng thái riêng.',
      starter: 'import java.util.HashSet;\nimport java.util.Set;\n\nclass Http2Tracks {\n    private final Set<Integer> open = new HashSet<>();\n    private int lastInitiated;\n\n    boolean tryOpen(int streamId) {\n        throw new UnsupportedOperationException("TODO");\n    }\n\n    boolean tryReset(int streamId) {\n        throw new UnsupportedOperationException("TODO");\n    }\n\n    int active() {\n        throw new UnsupportedOperationException("TODO");\n    }\n\n    int lastInitiated() {\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
      tests: 'public class Main {\n    static int passed = 0, total = 0;\n\n    static void check(String name, Runnable r) {\n        total++;\n        try { r.run(); passed++; System.out.println("PASS " + name); }\n        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }\n    }\n\n    static void eq(Object expected, Object actual) {\n        if (expected == null ? actual != null : !expected.equals(actual)) throw new AssertionError("expected " + expected + " got " + actual);\n    }\n\n    public static void main(String[] args) {\n        check("open odd increasing ids", () -> {\n            Http2Tracks t = new Http2Tracks();\n            eq(true, t.tryOpen(1));\n            eq(true, t.tryOpen(3));\n            eq(true, t.tryOpen(5));\n            eq(3, t.active());\n            eq(5, t.lastInitiated());\n        });\n        check("reject even, non-positive, duplicate and out-of-order", () -> {\n            Http2Tracks t = new Http2Tracks();\n            eq(false, t.tryOpen(2));\n            eq(false, t.tryOpen(0));\n            eq(false, t.tryOpen(-4));\n            eq(true, t.tryOpen(1));\n            eq(false, t.tryOpen(1));\n            eq(false, t.tryOpen(4));\n            eq(false, t.tryOpen(2));\n            eq(true, t.tryOpen(3));\n            eq(2, t.active());\n        });\n        check("reset opens and closed ids cannot be reused", () -> {\n            Http2Tracks t = new Http2Tracks();\n            t.tryOpen(1); t.tryOpen(3); t.tryOpen(5);\n            eq(true, t.tryReset(3));\n            eq(2, t.active());\n            eq(false, t.tryReset(3));\n            eq(false, t.tryOpen(3));\n            eq(true, t.tryOpen(7));\n            eq(3, t.active());\n            eq(7, t.lastInitiated());\n        });\n        check("reset unknown and even ids returns false", () -> {\n            Http2Tracks t = new Http2Tracks();\n            eq(false, t.tryReset(2));\n            eq(false, t.tryReset(9));\n            eq(0, t.active());\n        });\n        check("instances are independent", () -> {\n            Http2Tracks a = new Http2Tracks();\n            Http2Tracks b = new Http2Tracks();\n            a.tryOpen(1); a.tryOpen(3);\n            eq(2, a.active());\n            eq(0, b.active());\n            eq(true, b.tryOpen(1));\n            eq(1, b.active());\n        });\n        System.out.println("RESULT " + passed + "/" + total);\n    }\n}',
      reference: 'import java.util.HashSet;\nimport java.util.Set;\n\nclass Http2Tracks {\n    private final Set<Integer> open = new HashSet<>();\n    private int lastInitiated;\n\n    boolean tryOpen(int streamId) {\n        if (streamId <= 0 || (streamId & 1) == 0) return false;\n        if (streamId <= lastInitiated) return false;\n        if (open.contains(streamId)) return false;\n        open.add(streamId);\n        lastInitiated = streamId;\n        return true;\n    }\n\n    boolean tryReset(int streamId) {\n        if (!open.remove(streamId)) return false;\n        return true;\n    }\n\n    int active() {\n        return open.size();\n    }\n\n    int lastInitiated() {\n        return lastInitiated;\n    }\n}',
      hints: [
        'Kiểm tra điều kiện theo thứ tự: id lẻ/>0, lớn hơn lastInitiated, chưa mở; chỉ cập nhật lastInitiated khi mở thành công.',
        'tryReset dùng Set.remove: trả true nếu đã có, false nếu không; không xóa lastInitiated.',
        'lastInitiated không bao giờ giảm, nên id đã đóng hoặc nhỏ hơn/equal lastInitiated luôn bị từ chối.'
      ],
      explain: 'HTTP/2 client khởi tạo stream với ID lẻ và ID tăng dần; ID chẵn là stream do server khởi tạo, nên client không mở. Một stream sau khi đóng/reset không dùng lại ID, nên tryOpen từ chối mọi id <= lastInitiated, không chỉ id đang mở. Set giữ các stream đang mở để active và tryReset chạy O(1) trung bình. Nếu implement bằng mảng và xóa khe, bạn phải tự đảm bảo không mở lại id cũ; nếu quên lastInitiated, có thể cho mở lại id cũ và phá vỡ giả định của server/implement khác.'
    }
  ],
  check: [
    {
      q: 'Điểm khác biệt cốt lõi của HTTP/2 so với HTTP/1.1 là gì?',
      options: [
        'Nhiều stream request/response chạy đồng thời trên một connection TCP, với framing nhị phân và HPACK',
        'HTTP/2 đổi method và status code thành binary',
        'HTTP/2 nén cả body header và body bằng HPACK',
        'HTTP/2 bỏ hoàn toàn khái niệm connection'
      ],
      answer: 0,
      explain: 'HTTP/2 giữ ngữ nghĩa HTTP/1.1 (method, status, header, body) nhưng multiplex nhiều stream trên một connection, dùng frame nhị phân và nén header. HPACK nén header, không nén body; HTTP/2 vẫn có connection (một hoặc nhiều).'
    },
    {
      q: 'HTTP/2 còn tồn tại head-of-line blocking ở tầng nào?',
      options: [
        'Không còn ở bất kỳ tầng nào',
        'Tầng TCP: một segment mất có thể làm dừng mọi stream trên connection đó',
        'Chỉ ở tầng application, còn TCP hoàn toàn độc lập',
        'Chỉ khi server dùng HTTP/1.1 tới origin'
      ],
      answer: 1,
      explain: 'HTTP/2 khắc phục HOL ở tầng ứng dụng nhờ multiplexing, nhưng chạy trên TCP; TCP đảm bảo thứ tự byte nên mất một segment có thể chặn mọi stream trên connection. HTTP/3/QUIC tách stream độc lập để tránh điều này.'
    },
    {
      q: 'Vì sao trình duyệt thường chỉ dùng HTTP/2 qua HTTPS?',
      options: [
        'Vì HTTP/2 yêu cầu nén body',
        'Vì h2 được négociate qua ALPN trong TLS handshake và trình duyệt không dùng h2c',
        'Vì HTTP/1.1 không hoạt động trên HTTPS',
        'Vì TCP không hỗ trợ HTTP/2'
      ],
      answer: 1,
      explain: 'Trình duyệt dùng h2 qua HTTPS với ALPN chọn "h2"; h2c (cleartext) có cho server/gRPC nội bộ nhưng không phải mặc định của trình duyệt. HTTP/1.1 hoạt động cả trên HTTPS và HTTP; TCP hỗ trợ nhiều giao thức, không riêng HTTP/2.'
    },
    {
      q: 'Khi nào HTTP/1.1 có thể vẫn là lựa chọn hợp lý?',
      options: [
        'Luôn tốt hơn khi có nhiều asset',
        'Trang/resource ít, phần lớn được cache, hoặc môi trường proxy/debug không hỗ trợ h2 tốt — nhưng vẫn nên đo protocol thật',
        'Khi không có TLS',
        'Khi dùng gRPC'
      ],
      answer: 1,
      explain: 'HTTP/2 thường có lợi, nhưng với ít resource/cache và hệ thống proxy/giám sát phức tạp, lợi ích có thể nhỏ hoặc bị mất khi LB terminate h2 rồi dùng h1 tới origin. gRPC dùng HTTP/2, nên không phải "chọn h1 cho gRPC". Điều quan trọng là đo trên đường truyền thật.'
    }
  ],
  related: ['api-001', 'api-012'],
  tags: ['http2', 'http1.1', 'multiplexing', 'head-of-line-blocking', 'quic', 'alpn']
},
);
