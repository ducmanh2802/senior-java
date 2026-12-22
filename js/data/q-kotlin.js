/* Topic Kotlin cho dev Java. */
(window.QUESTIONS = window.QUESTIONS || []).push(
{
  id: 'kotlin-001', topic: 'kotlin', level: 'senior',
  q: 'Bạn đang gọi Java API từ Kotlin và nhận được platform type. Kotlin null safety có bảo vệ bạn hoàn toàn không, và bạn xử lý @Nullable/@NotNull ở ranh giới thế nào?',
  a: `**Tóm tắt:** Kotlin phân biệt {{String}} và {{String?}} ở compile time, nhưng Java type thiếu nullability annotation trở thành **platform type** ({{String!}}) nên compiler cho phép cả cách dùng nullable lẫn non-null. Hãy làm rõ contract tại biên Java bằng annotation có hỗ trợ, kiểm tra đầu vào và chuyển đổi sang kiểu Kotlin rõ ràng.

### Platform type đến từ đâu
Kotlin không thể suy ra một Java method có thể trả null hay không nếu bytecode không mang metadata. Với {{String!}}, compiler cho phép gán vào {{String}}; nếu Java trả null, lỗi xuất hiện khi dereference dưới dạng NPE lúc runtime. Đây là lỗ hổng chủ ý về tương thích, không phải một kiểu Kotlin mà ta nên truyền sâu trong ứng dụng.

~~~text
// Java không annotation: Kotlin nhìn thấy String!
val name: String = legacyUser.name  // có thể nổ nếu Java trả null

// Chuẩn hoá ở adapter
val name: String? = legacyUser.name
val display = name ?: "Anonymous"
~~~

### Annotation và ranh giới
- Dùng annotation nullability nhất quán trong Java API; Kotlin đọc được nhiều annotation phổ biến từ JSpecify, JetBrains, Android và các bộ annotation khác. Xác nhận compiler và thư viện đang dùng có hỗ trợ đúng bộ annotation đó.
- Một số annotation áp dụng package/default scope; kiểm tra nullability thực tế của method kế thừa và generic type, vì annotation thiếu hoặc không tương thích vẫn có thể thành platform type.
- Với dữ liệu ngoài (DB, JSON, Java legacy), validate một lần ở adapter/service boundary rồi chuyển thành domain type không nullable nếu dữ liệu bắt buộc.
- Dấu {{!!}} chỉ hợp lý khi invariant đã được chứng minh và lỗi phải fail fast; dùng tùy tiện biến NPE thành lỗi khó truy nguyên.

### Pitfall production
- Kotlin property có thể gọi Java getter; nhìn cú pháp như field không có nghĩa là an toàn null.
- Generic Java như {{List<String>}} có thể chứa null nếu không có type-use annotation đáng tin. Đừng giả định mọi phần tử đều hợp lệ.
- Với Spring/Jackson/Hibernate, constructor, reflection và proxy có thể bypass đường khởi tạo Kotlin mong đợi; kiểm tra cấu hình và dữ liệu thực tế.
- Test cả trường hợp Java trả null, gồm phần tử null trong collection, ở integration boundary.

### Bên trong: compiler làm gì với platform type
Kiểu trả về từ Java không có annotation được Kotlin coi là {{String!}} (platform type): compiler **không bắt** bạn kiểm tra null và cũng **không chèn** kiểm tra nào khi bạn dùng nó như kiểu nullable. Khi bạn gán vào biến khai báo **non-null** ({{val name: String = javaObj.getName()}}), compiler chèn một lời gọi kiểm tra ngay tại chỗ gán ({{Intrinsics.checkNotNullExpressionValue}}) → nếu Java trả null, NPE nổ **tại ranh giới** với thông báo rõ tên biểu thức. Nếu bạn để kiểu suy luận ({{val name = javaObj.getName()}}) rồi truyền đi tiếp, null có thể đi sâu vào code Kotlin và nổ ở chỗ khác, khó tìm hơn. Annotation JSpecify, {{@Nullable}}/{{@NonNull}} của JetBrains, Jakarta, Spring ({{org.springframework.lang}}) được Kotlin đọc để biến platform type thành kiểu rõ ràng.

### Ví dụ đời thực
Một service Kotlin gọi SDK Java của cổng thanh toán: {{response.getFailureReason()}} không có annotation. Code viết {{if (response.getFailureReason().isEmpty())}} — chạy tốt trong mọi test vì dữ liệu mock luôn có lý do. Trên production, giao dịch **thành công** trả null cho trường này → NPE, khoảng 2% giao dịch thành công bị ghi nhận "lỗi" và hoàn tiền nhầm. Sửa: bọc SDK bằng một lớp adapter Kotlin nhỏ khai báo kiểu tường minh ({{val failureReason: String?}}), mọi code còn lại chỉ dùng adapter; bật {{-Xjsr305=strict}} để annotation JSR-305 của Spring được coi là kiểu thật.

### Trả lời mẫu khi phỏng vấn
"Null safety của Kotlin chỉ bảo vệ hoàn toàn trong code Kotlin. Giá trị đến từ Java không có annotation là platform type: compiler không bắt kiểm tra null và cũng không chèn kiểm tra, nên NPE vẫn xảy ra nếu tôi dùng nó như non-null. Cách tôi xử lý là chặn ở ranh giới: gán ngay vào biến có kiểu tường minh, nullable hoặc non-null, để nếu sai thì NPE nổ đúng chỗ ranh giới với thông báo rõ ràng. Với thư viện Java dùng nhiều, tôi bọc bằng một adapter Kotlin mỏng khai báo kiểu rõ ràng, phần còn lại của code chỉ dùng adapter. Phía Java thì thêm annotation như JSpecify hoặc của Spring, và bật jsr305 strict để Kotlin hiểu chúng như kiểu thật."

> Senior tip: đặt rule review rằng platform type không được đi qua nhiều tầng; chuyển nó thành {{T?}} ở adapter, log context có định danh request nhưng không log dữ liệu nhạy cảm, rồi xử lý null một cách tường minh.`,
  follow: ['Kotlin phân tích nullability của generic Java thế nào nếu annotation chỉ đặt trên collection?', 'Bạn sẽ thiết kế DTO Kotlin nhận payload thiếu field ra sao?', 'Vì sao {{!!}} thường làm giảm chất lượng error handling?'],
  tags: ['null safety', 'platform types', 'Java interop', 'annotations']
},
{
  id: 'kotlin-002', topic: 'kotlin', level: 'mid',
  q: 'Khi chuyển DTO Java sang Kotlin, bạn chọn data class hay Java record? So sánh semantics, interop và các trường hợp không nên dùng data class.',
  a: `**Tóm tắt:** {{data class}} là lựa chọn tiện cho value object Kotlin: compiler sinh {{equals}}, {{hashCode}}, {{toString}}, {{copy}} và component destructuring dựa trên primary constructor. {{record}} là value carrier của Java với contract và API Java-native; chọn theo ngôn ngữ ở boundary, đừng coi hai loại là thay thế hoàn toàn.

### Semantics cần phân biệt
Data class yêu cầu ít nhất một tham số trong primary constructor; chỉ các property ở constructor tham gia hàm sinh tự động. Property khai báo trong thân class không tham gia equality/copy. Record components đều là state công khai theo thiết kế, accessor tên component (không có JavaBean getter mặc định), và record là final, nông bất biến.

~~~text
// Kotlin: id và name định nghĩa equality/copy
 data class UserDto(val id: Long, val name: String) {
    var cache: String? = null // không thuộc equals/copy
}

// Java: record là lựa chọn tự nhiên cho API Java
record UserDto(long id, String name) {}
~~~

### Chọn theo boundary
- Kotlin-first codebase: data class cho request/response DTO nhỏ, cấu hình immutable và kết quả truy vấn.
- Public API dùng từ Java nhiều: record có semantics rõ trong Java, nhưng kiểm tra serializer, framework và yêu cầu Java baseline.
- Cần mutable entity, identity theo database, lazy association hoặc lifecycle callback: không dùng data class như entity mặc định. Sinh equality trên mutable fields/association có thể phá Set/Map và kích hoạt truy vấn ngoài ý muốn.
- Kotlin data class {{copy}} là **shallow copy**; object mutable bên trong vẫn dùng chung reference.

### Interop và pitfall
Java nhìn data class như class thường: có getter, constructor, {{copy}} với tham số đầy đủ (default argument không tự tạo overload Java nếu không dùng {{@JvmOverloads}}). Record có accessor như {{id()}}, không phải {{getId()}}; framework cũ trông chờ JavaBean conventions có thể không tương thích.

Không đưa password/token vào {{toString()}} của DTO nhạy cảm; log data class vô tình làm lộ giá trị. Chọn constructor defaults có cân nhắc vì deserializer có thể phân biệt missing và null khác nhau.

### Ví dụ đời thực
Một team chuyển DTO API sang Kotlin {{data class}} có giá trị mặc định: {{data class OrderRequest(val note: String = "", val qty: Int = 1)}}. Client gửi JSON thiếu {{qty}}: với jackson-module-kotlin, giá trị mặc định 1 được dùng — đúng ý. Nhưng một DTO khác dùng {{val qty: Int}} (không mặc định): client gửi thiếu trường → module Kotlin báo lỗi rõ ràng (tốt), còn trước đó bản Java gán 0 im lặng và tạo đơn số lượng 0. Ngược lại, một chỗ dùng {{copy()}} của data class để "sửa" entity JPA tạo ra object mới không được Hibernate quản lý → thay đổi không được lưu, mất 2 ngày tìm lỗi. Quy ước sau đó: data class cho DTO/value object, **không** cho entity; record Java giữ ở module Java dùng chung.

### Trả lời mẫu khi phỏng vấn
"Data class và record đều cho equals, hashCode, toString theo các thuộc tính chính, nhưng data class có thêm copy, componentN cho destructuring, thuộc tính var nếu muốn, và giá trị mặc định cho tham số, còn record bất biến hoàn toàn và là chuẩn của Java. Với DTO trong code Kotlin, tôi dùng data class với val, tận dụng giá trị mặc định và null safety, kết hợp jackson-module-kotlin để trường bắt buộc thiếu thì báo lỗi thay vì gán giá trị mặc định im lặng. Nếu DTO nằm trong module dùng chung với code Java, record thường dễ dùng hơn từ phía Java. Tôi không dùng data class cho JPA entity, vì equals, hashCode theo mọi thuộc tính phá vỡ Set và proxy của Hibernate, toString có thể kích hoạt lazy loading, và copy tạo object không được quản lý."

> Senior tip: dùng immutable DTO ở biên và mapper tường minh sang domain; tránh để code sinh {{equals}} quyết định identity của JPA entity có quan hệ mutable.`,
  follow: ['Property khai báo ngoài primary constructor có ảnh hưởng {{copy()}} không?', 'Data class có phù hợp làm JPA entity không? Vì sao?', 'Java caller sử dụng default parameter của Kotlin thế nào?'],
  tags: ['data class', 'record', 'DTO', 'interop']
},
{
  id: 'kotlin-003', topic: 'kotlin', level: 'mid',
  q: 'Extension function trong Kotlin giải quyết vấn đề gì? Bạn sẽ dùng chúng trong codebase Java/Spring ra sao để tránh tạo API gây hiểu nhầm?',
  a: `**Tóm tắt:** Extension function cho phép gọi hàm bằng cú pháp {{receiver.function()}}, giúp bổ sung thao tác tiện dụng mà không sửa hay kế thừa class gốc. Đây là cú pháp được resolve tĩnh theo kiểu khai báo của receiver, không phải method mới gắn vào object và không cung cấp quyền truy cập private.

### Cơ chế và dispatch
Compiler biên dịch extension thành hàm static nhận receiver làm tham số đầu. Vì vậy overload được chọn theo kiểu compile-time, kể cả khi object runtime thuộc subtype khác; extension không override virtual method.

~~~text
fun String.maskEmail(): String =
    substringBefore('@').take(1) + "***@" + substringAfter('@')

val value: CharSequence = "sam@example.com"
// Chỉ gọi được nếu extension khai báo trên CharSequence
~~~

Extension có thể overload và import như hàm. Nếu member thật và extension cùng tên/signature, member luôn được ưu tiên. Cú pháp dễ khiến người đọc tưởng rằng thư viện gốc có API đó, nên package và tên phải thể hiện nguồn gốc.

### Dùng trong service thực tế
- Hợp cho chuyển đổi thuần, ngắn, có ngữ nghĩa ổn định: {{Instant.toUtcDateTime()}}, mapping nhỏ hoặc predicate domain.
- Đặt trong package gần module sở hữu; dùng tên rõ, tránh hàng chục extension tổng quát như {{toDto()}} không nói rõ loại đích.
- Không dùng để che side effect, truy cập repository, đọc SecurityContext hay thay dependency injection. Extension không nhận được dependency qua constructor một cách minh bạch.
- Với API cần polymorphism, contract plugin hoặc hành vi phụ thuộc runtime, dùng interface/member/decorator.

### Java interop và pitfalls
Java không gọi extension bằng cú pháp receiver; thường gọi hàm static trong file facade Kotlin (tên facade mặc định từ tên file, có thể đổi bằng {{@file:JvmName}}). Java overload generic/nullable có thể khó đọc hơn Kotlin.

Extension trên nullable receiver có thể hợp lệ, nhưng hãy xử lý null rõ ràng. Tránh extension có tên giống method Java phổ biến, vì import có thể khiến code review hiểu sai. Unit test nên gọi qua package thật để phát hiện xung đột import.

### Bên trong: extension function biên dịch thành gì
{{fun String.toSlug(): String}} trong file {{TextUtils.kt}} được biên dịch thành **phương thức static** {{TextUtilsKt.toSlug(String receiver)}}. Vì vậy extension **không** thực sự thêm method vào class, không truy cập được thành viên private, và được **chọn lúc biên dịch theo kiểu khai báo** (static dispatch): nếu biến khai báo là {{Animal}} thì extension của {{Animal}} được gọi dù object thật là {{Dog}}. Nếu class đã có member cùng chữ ký, **member luôn thắng** — extension bị "che" mà compiler chỉ cảnh báo. Từ Java, gọi bằng {{TextUtilsKt.toSlug(s)}} (đổi tên lớp bằng {{@file:JvmName}}).

### Ví dụ đời thực
Một codebase Spring có extension {{fun Order.isPaid() = status == "PAID"}} trong module chung. Sau này team thêm method thành viên {{isPaid()}} vào entity {{Order}} với logic mới (tính cả PARTIALLY_REFUNDED). Mọi lời gọi tự động chuyển sang member — đúng ý; nhưng một module khác import một extension **cùng tên** trong package riêng, gọi trên kiểu {{BaseOrder}} (lớp cha không có member) nên vẫn dùng logic cũ → báo cáo doanh thu lệch hai nguồn. Quy ước sau đó: extension cho tiện ích không phải nghiệp vụ (format, mapping), quy tắc nghiệp vụ nằm trong class/service; cấm trùng tên extension giữa các module (kiểm bằng detekt).

### Trả lời mẫu khi phỏng vấn
"Extension function cho tôi thêm hàm tiện ích vào một kiểu có sẵn mà không kế thừa hay sửa class, giúp code đọc tự nhiên, ví dụ chuyển đổi DTO hay format. Bên dưới, nó chỉ là một hàm static nhận đối tượng làm tham số đầu tiên, nên không truy cập được thành viên private, được chọn lúc biên dịch theo kiểu khai báo chứ không theo kiểu thật, và nếu class có member cùng chữ ký thì member luôn thắng. Trong codebase Spring tôi dùng extension cho mapping, format, tiện ích kiểm thử, đặt trong file theo chủ đề và package rõ ràng. Tôi không đặt quy tắc nghiệp vụ trong extension, vì người đọc tưởng đó là hành vi của class, và các extension trùng tên ở nhiều package dễ gây hành vi khác nhau tuỳ import."

> Senior tip: giới hạn extension theo module và dùng chúng cho thao tác pure; nếu hàm cần mock dependency hoặc policy có thể thay đổi, một service/interface tường minh dễ maintain hơn.`,
  follow: ['Extension function có thể override member của subtype không?', 'Java gọi extension function Kotlin thế nào?', 'Khi nào một extension nên chuyển thành injected service?'],
  tags: ['extension functions', 'Java interop', 'API design']
},
{
  id: 'kotlin-004', topic: 'kotlin', level: 'lead',
  q: 'Một service Spring Boot có nhiều tác vụ blocking và cần xử lý đồng thời. Bạn so sánh Kotlin coroutines, Java virtual threads và CompletableFuture, rồi chọn hướng nào?',
  a: `**Tóm tắt:** Ba lựa chọn có mô hình khác nhau: {{CompletableFuture}} biểu diễn kết quả async bằng callback/composition; coroutines cho phép viết suspend theo kiểu tuần tự nhưng cần runtime/dispatcher phù hợp; virtual threads giữ blocking code dễ đọc với thread nhẹ của Java 21. Chọn theo stack thực tế, khả năng tích hợp và giới hạn tài nguyên, không chỉ theo benchmark đơn lẻ.

### Cơ chế
{{CompletableFuture}} biểu diễn kết quả hoàn tất; các method hậu tố {{Async}} thường submit tác vụ lên executor (nếu không truyền executor thì thường dùng common pool), còn continuation không có hậu tố {{Async}} có thể chạy ngay trên thread hoàn tất future. Nó hợp với fan-out/fan-in và pipeline Java, nhưng chuỗi {{thenCompose}} dài dễ phân tán xử lý lỗi, context và cancellation. Phải chọn executor tường minh cho blocking IO, đồng thời đặt timeout và giới hạn concurrency; không giả định mọi continuation đều chạy nền.

Coroutine suspend tại suspension point thì nhường thread cho dispatcher; continuation được tiếp tục sau đó. Nó giảm số thread bị giữ khi chờ IO, nhưng chỉ thư viện suspend/non-blocking hoặc bridge đúng cách mới tận dụng được. Gọi JDBC blocking trên dispatcher không biến JDBC thành non-blocking.

Virtual thread gắn một Java Thread nhẹ với carrier khi chạy; khi blocking operation tương thích, JVM có thể unmount virtual thread và giải phóng carrier. Code vẫn đồng bộ, nhưng DB connection, HTTP connection, CPU và rate limit vẫn là tài nguyên hữu hạn. Ở JDK 21–23, blocking bên trong {{synchronized}} làm virtual thread bị **pin** vào carrier (không unmount được); JDK 24 (JEP 491) đã gỡ hạn chế này.

### Ma trận chọn
| Tiêu chí | Coroutines | Virtual threads | CompletableFuture |
|---|---|---|---|
| Ngôn ngữ | Kotlin | Java 21+ | Java 8+ |
| Phong cách | suspend tuần tự | blocking tuần tự | composition async |
| Ecosystem | cần API/bridge coroutine | tương thích blocking tốt dần theo thư viện | phổ biến trong Java API |
| Rủi ro | dispatcher/context sai | tưởng thread rẻ nghĩa là dependency vô hạn | callback, executor, lỗi khó đọc |

### Cách triển khai an toàn
Với Spring, xác nhận phiên bản framework, web stack, driver (JDBC hay R2DBC) và propagation của transaction/security context. Đặt semaphore/bulkhead theo pool downstream; timeout theo ngân sách request; đo queue, connection wait, p95/p99 và tỷ lệ timeout. Không chuyển toàn bộ code sang coroutine chỉ vì Kotlin hỗ trợ.

Pitfall: tăng concurrency có thể làm cạn DB pool trước khi CPU bận; cancellation không tự rollback mọi side effect bên ngoài. Structured concurrency và lifecycle phải giữ child task trong phạm vi request.

### Ví dụ đời thực
Service tổng hợp hồ sơ khách hàng gọi 6 API nội bộ (mỗi cái 80–300ms), chạy trên Spring MVC với pool 200 thread. Phiên bản đầu gọi tuần tự: p95 1,2 giây. Team so sánh ba hướng trên cùng bài toán:
- **CompletableFuture** với executor riêng: p95 340ms, nhưng code lồng {{thenCombine}} khó đọc, lỗi dễ bị nuốt, timeout phải gắn thủ công từng future.
- **Kotlin coroutine** ({{coroutineScope}} + {{async}}) với WebClient suspend: p95 320ms, code tuần tự dễ đọc, huỷ tự động khi một nhánh lỗi — nhưng phải chuyển controller sang suspend và cẩn thận với JDBC blocking (phải dùng {{Dispatchers.IO}}).
- **Virtual thread** (Java 21, {{spring.threads.virtual.enabled=true}}) + {{StructuredTaskScope}} (preview ở Java 21) hoặc executor virtual thread: p95 330ms, giữ nguyên RestClient và JDBC blocking.
Team chọn virtual thread vì codebase chủ yếu Java và dùng JDBC; module Kotlin mới vẫn dùng coroutine nơi đã có sẵn WebClient.

### Trả lời mẫu khi phỏng vấn
"Cả ba đều giúp chạy nhiều việc I/O đồng thời, khác nhau ở mô hình lập trình. CompletableFuture có sẵn trong Java nhưng code dạng chuỗi callback khó đọc, xử lý lỗi và huỷ phải tự làm. Coroutine của Kotlin cho code tuần tự dễ đọc, có structured concurrency nên một nhánh lỗi thì các nhánh khác bị huỷ, nhưng cần toàn bộ đường đi là suspend, và gặp thư viện blocking như JDBC thì phải đẩy sang Dispatchers.IO. Virtual thread của Java 21 giữ nguyên code blocking quen thuộc, chỉ cần bật trong Spring Boot 3.2 trở lên, hợp với codebase Java dùng JDBC, cần chú ý pinning khi có synchronized quanh I/O trên Java 21. Tôi chọn theo codebase: chủ yếu Java và JDBC thì virtual thread; service Kotlin đã reactive hoặc dùng WebClient thì coroutine; CompletableFuture chỉ cho chỗ cần tương thích API cũ."

> Senior tip: tải thử bằng latency profile thật, ví dụ DB pool 40 kết nối thì không cho 2.000 request đồng thời cùng chờ transaction; concurrency phải khớp giới hạn dependency, dù virtual thread/coroutine có rẻ đến đâu.`,
  follow: ['Virtual thread có làm JDBC query non-blocking không?', 'Khi dùng coroutine trong Spring, bạn xác minh transaction context propagation thế nào?', 'Bạn đặt concurrency limit ở application hay connection pool?'],
  tags: ['coroutines', 'virtual threads', 'CompletableFuture', 'Spring']
},
{
  id: 'kotlin-005', topic: 'kotlin', level: 'senior',
  q: 'Bạn đưa Kotlin vào ứng dụng Spring Boot có JPA. Vai trò của kotlin-spring/all-open và no-arg plugin là gì, và những lỗi runtime nào cần kiểm soát?',
  a: `**Tóm tắt:** Kotlin mặc định class và method là final, còn Spring proxy thường cần subclassing; plugin {{kotlin-spring}} mở các class được đánh dấu Spring stereotype để proxy hoạt động. JPA cần constructor không tham số và entity có thể phải proxy, nên cấu hình {{kotlin-jpa}}/no-arg và open entity theo yêu cầu provider; plugin không thay thế việc hiểu lifecycle.

### Vì sao cần plugin
Spring AOP, transaction và một số proxy tạo subclass bằng CGLIB; class/method final cản việc override. Kotlin Spring plugin là preset của all-open, tự mở loại annotation Spring đã biết, chẳng hạn {{@Component}}, {{@Service}}, {{@Configuration}} và meta-annotation liên quan.

JPA provider cần khởi tạo entity theo chuẩn persistence và có thể tạo proxy cho lazy loading. Plugin {{kotlin-jpa}} là preset của no-arg: nó sinh constructor không tham số (synthetic, chỉ gọi được qua reflection) cho class có {{@Entity}}, {{@Embeddable}}, {{@MappedSuperclass}}. Theo truyền thống nó **không** mở class (việc tự mở entity chỉ có ở các phiên bản Kotlin rất mới, cần đối chiếu release notes của đúng phiên bản bạn dùng). Cách chắc chắn trên mọi phiên bản, cũng là cấu hình Spring Initializr sinh ra, là khai báo all-open tường minh cho các annotation JPA như ví dụ dưới. {{kotlin-spring}} chỉ mở class có annotation Spring, **không** mở entity. Spring Boot 3 dùng namespace {{jakarta.persistence}}, nên annotation trong cấu hình phải là {{jakarta.persistence.Entity}}, không phải {{javax}}.

~~~text
plugins {
    kotlin("jvm")
    kotlin("plugin.spring")   // mở @Component, @Service, @Configuration, @Transactional...
    kotlin("plugin.jpa")      // no-arg constructor cho @Entity/@Embeddable/@MappedSuperclass
}

allOpen {                     // mở entity để Hibernate tạo proxy lazy
    annotation("jakarta.persistence.Entity")
    annotation("jakarta.persistence.MappedSuperclass")
    annotation("jakarta.persistence.Embeddable")
}
~~~

### Entity Kotlin: cẩn trọng
- Entity thường là class mutable với constructor phù hợp; không biến mọi entity thành data class vì {{equals/hashCode/toString}} có thể chạm lazy association, đệ quy hai chiều hoặc đổi hash sau persist.
- Không đưa collection lazy vào {{toString()}} hoặc equality. Tải entity trong transaction rồi map sang DTO trước khi serialize response.
- Constructor synthetic của no-arg mặc định **không chạy** property initializer hay khối {{init}} (trừ khi bật {{invokeInitializers}}); Hibernate sau đó gán field từ ResultSet. Đừng đặt invariant quan trọng trong {{init}}, và nhớ rằng property non-null có thể tạm thời là null cho tới khi Hibernate gán xong.
- Open class/method đúng chỗ cho proxy; không mở toàn bộ domain một cách mù quáng.

### Kiểm chứng production
Viết integration test dùng transaction thật: gọi method qua Spring bean để kiểm tra proxy/rollback; persist rồi reload entity và truy cập quan hệ theo fetch plan. Bật SQL logging ở test, không production mặc định. Kiểm tra schema validation, constructor mapping, Jackson và lazy loading ngoài transaction.

Lỗi thường thấy là {{@Transactional}} đặt trên final class/method hoặc self-invocation gọi method cùng bean khiến proxy bị bypass; Kotlin plugin không sửa self-invocation.

### Ví dụ đời thực
Một đơn hàng dịch vụ viết bằng Kotlin dùng Spring Data JPA mà entity không được mở (không all-open). Triệu chứng: endpoint chi tiết đơn hàng lúc cao điểm trả 500 khoảng 1,5% yêu cầu, log ghi {{org.hibernate.LazyInitializationException}}. Điều tra: bật logging SQL {{logging.level.org.hibernate.SQL=debug}} thấy Hibernate không mở proxy quan hệ {{items}}; thread dump thấy connection pool {{HikariCP}} chờ trên 800ms do transaction không commit kịp. Nguyên nhân gốc: entity Kotlin là {{final}} nên Hibernate không tạo subclass proxy cho lazy loading, đồng thời {{@Transactional}} trên method {{final}} của service Kotlin bị Spring bypass. Cách xử lý: thêm {{kotlin-spring}}, khai báo {{allOpen}} cho {{jakarta.persistence.Entity}} trong {{build.gradle.kts}}, đánh dấu {{open class Order}} và {{open}} method cần transaction, giao dịch chỉ ở service layer, tránh gọi tự chính bean. Kết quả: tỷ lệ 500 nhờ lazy association về 0, connection wait giảm từ 800ms xuống dưới 50ms, p95 endpoint ổn định dưới 300ms.

### Trả lời mẫu khi phỏng vấn
"Kotlin làm class và method thành final theo mặc định, nhưng Spring AOP cần tạo subclass bằng CGLIB để áp dụng {{@Transactional}} và proxy, nên nếu không mở class qua {{kotlin-spring}} hay {{allOpen}} thì transaction không rollback và lazy loading JPA ném {{LazyInitializationException}}. Tôi xử lý bằng plugin {{kotlin-spring}}, cấu hình {{allOpen}} cho annotation {{Entity}} và {{MappedSuperclass}}, kết hợp {{kotlin-jpa}} để sinh constructor không tham số cho Hibernate. Entity tôi để là class thường, open đúng chỗ, không dùng data class, và không đặt transaction trên method {{final}} hay gọi tự bean mình. Trước khi deploy, tôi viết integration test gọi qua proxy Spring, persist rồi reload để kiểm tra rollback và lazy loading thực sự hoạt động."

> Senior tip: pin plugin version theo Kotlin compiler, kiểm tra generated bytecode/test integration sau nâng cấp; một unit test gọi trực tiếp class không chứng minh Spring proxy đang hoạt động.`,
  follow: ['Vì sao self-invocation làm {{@Transactional}} không áp dụng?', 'Data class entity có thể gây lỗi gì với Hibernate proxy?', 'Bạn phân biệt lỗi cấu hình plugin với lỗi fetch lazy thế nào?'],
  tags: ['Spring Boot', 'JPA', 'all-open', 'no-arg', 'Hibernate']
},
{
  id: 'kotlin-006', topic: 'kotlin', level: 'senior',
  q: 'Bạn thiết kế mô hình kết quả cho API có success, validation error và system error bằng sealed class thế nào? {{when}} giúp gì và có giới hạn nào?',
  a: `**Tóm tắt:** Sealed hierarchy giới hạn tập subtype có thể biết trong module/package theo quy tắc của Kotlin, giúp {{when}} exhaustive và làm rõ các trạng thái hợp lệ. Dùng nó để mô hình hóa kết quả có số nhánh hữu hạn; vẫn cần quyết định mapping HTTP, serialization và tương thích khi thêm nhánh.

### Tư duy tập trạng thái
Thay vì một object có {{success}}, {{errorCode}}, {{payload}} nullable đồng thời, sealed type biểu diễn mỗi trạng thái riêng. Compiler kiểm tra nhánh còn thiếu khi {{when}} xử lý sealed hierarchy mà không có nhánh mặc định.

~~~text
sealed interface ApiResult<out T> {
    data class Success<T>(val value: T) : ApiResult<T>
    data class Invalid(val fields: List<String>) : ApiResult<Nothing>
    data class Failed(val code: String) : ApiResult<Nothing>
}

fun message(r: ApiResult<*>): String = when (r) {
    is ApiResult.Success -> "OK"
    is ApiResult.Invalid -> "Invalid input"
    is ApiResult.Failed -> "Try later"
}
~~~

### Vì sao hữu ích
- Mỗi nhánh mang đúng dữ liệu cần thiết; giảm trạng thái mâu thuẫn như {{success=true}} nhưng thiếu payload.
- Thêm subtype làm compiler chỉ ra các {{when}} cần cập nhật, có ích khi refactor trong cùng codebase.
- Generic covariance cho phép nhánh lỗi dùng {{Nothing}} vì nhánh đó không cung cấp {{T}}.

Sealed không phải thay thế exception cho mọi lỗi. Với lỗi hạ tầng không thể phục hồi hoặc cần stack/cause, exception và boundary handler thường thích hợp. Với nghiệp vụ expected (validation, not found), typed result có thể làm luồng rõ ràng hơn.

### Ranh giới và pitfall
Serialization framework cần cấu hình discriminator/subtype; tên subtype không nên vô tình thành public JSON contract. Với API phân tán, client cũ có thể nhận loại mới và không biết xử lý. Thêm nhánh vào sealed type là source-breaking cho exhaustive when consumer cần recompile.

Tránh nhồi mọi trường hợp toàn hệ thống vào một sealed interface khổng lồ. Chia theo bounded context, đặt tên mang nghĩa domain, và map sang HTTP ở adapter thay vì để domain phụ thuộc Spring.

### Bên trong: when trên sealed class
Sealed class/interface giới hạn các lớp con **trong cùng module và package** (Kotlin 1.5+), nên compiler biết **toàn bộ** biến thể. Biểu thức {{when}} dùng làm giá trị (ví dụ {{return when (r)}} …) trên sealed type phải **phủ hết** biến thể, nếu không là lỗi biên dịch; từ Kotlin 1.7, {{when}} dạng câu lệnh trên sealed/enum/Boolean cũng bắt buộc phủ hết. Biến thể là {{data class}} (có dữ liệu) hoặc {{data object}} (không dữ liệu, Kotlin 1.9+, có toString đẹp).

~~~kotlin
sealed interface CreateOrderResult {
    data class Created(val orderId: Long) : CreateOrderResult
    data class Invalid(val errors: List<FieldError>) : CreateOrderResult
    data object OutOfStock : CreateOrderResult
}
fun toHttp(r: CreateOrderResult): ResponseEntity<Any> = when (r) {   // thiếu nhánh = lỗi biên dịch
    is CreateOrderResult.Created -> ResponseEntity.status(201).body(r)
    is CreateOrderResult.Invalid -> ResponseEntity.unprocessableEntity().body(r.errors)
    CreateOrderResult.OutOfStock -> ResponseEntity.status(409).build()
}
~~~

### Ví dụ đời thực
Service đặt hàng dùng exception cho mọi kết quả không thành công; thêm trạng thái "hết hàng tạm thời" thì 3 controller không bắt exception mới → trả 500 thay vì 409, app hiển thị "Lỗi hệ thống" cho khách. Chuyển sang sealed result như trên: lần thêm biến thể {{PaymentRequired}} sau đó, compiler báo đúng 5 chỗ cần xử lý trước khi merge. Exception chỉ còn dành cho lỗi hệ thống thật (DB down, timeout).

### Trả lời mẫu khi phỏng vấn
"Tôi mô hình kết quả nghiệp vụ bằng sealed interface với các biến thể: data class cho kết quả có dữ liệu như Created hay Invalid kèm danh sách lỗi, data object cho trạng thái không có dữ liệu như OutOfStock. Vì compiler biết toàn bộ biến thể, when dùng làm biểu thức phải phủ hết, nên khi thêm biến thể mới mọi chỗ chưa xử lý đều lỗi biên dịch, thay vì rơi vào nhánh mặc định lúc chạy. Kết quả nghiệp vụ dự kiến được thì trả bằng sealed result, còn lỗi hệ thống bất ngờ như DB lỗi thì vẫn dùng exception và xử lý tập trung. Giới hạn là các biến thể phải cùng module và package, và ở ranh giới JSON hay client cũ cần thêm biến thể unknown hoặc version hoá để không vỡ khi thêm biến thể."

> Senior tip: sealed result đặc biệt hữu ích cho state machine có 3–6 trạng thái rõ; nếu nhánh lỗi liên tục tăng theo mã HTTP/hạ tầng, hãy tách hierarchy và giữ exception boundary tập trung.`,
  follow: ['Khi nào dùng exception thay cho sealed result?', 'Thêm subtype sealed có ảnh hưởng binary/source compatibility thế nào?', 'Làm sao serialize sealed hierarchy thành JSON ổn định?'],
  tags: ['sealed classes', 'when', 'domain modeling', 'API']
},
{
  id: 'kotlin-007', topic: 'kotlin', level: 'senior',
  q: 'Khi chuyển pipeline xử lý dữ liệu từ Java Stream sang Kotlin collections hoặc Sequence, bạn đánh giá eager/lazy, hiệu năng và resource lifetime thế nào?',
  a: `**Tóm tắt:** Kotlin collection operators thường tạo collection trung gian và chạy eager; {{Sequence}} lazy, phù hợp chuỗi biến đổi lớn có thể dừng sớm, nhưng thêm overhead iterator/lambda và không mặc định nhanh hơn. Java Stream cũng lazy đến terminal operation, với pipeline và quy tắc resource riêng; chọn theo kích thước dữ liệu, số bước, short-circuit và khả năng đọc.

### Eager và lazy
Với {{list.filter(...).map(...)}}, Kotlin materialize kết quả filter rồi map. Với {{asSequence()}}, phần tử đi qua pipeline từng bước khi terminal operation tiêu thụ; {{first}} có thể dừng sớm mà không xử lý phần còn lại.

~~~text
val first = items.asSequence()
    .filter { it.enabled }
    .map { it.name.trim() }
    .firstOrNull()
~~~

Nếu pipeline chỉ có một phép biến đổi trên list nhỏ, Sequence có thể chậm hơn do abstraction/dispatch. Nếu nguồn lớn và nhiều bước hoặc terminal short-circuit, giảm allocations trung gian có thể đáng kể. Đo bằng workload đại diện.

### So với Java Stream
Stream được tiêu thụ một lần, có terminal operation, hỗ trợ primitive stream và parallel mode; Kotlin Sequence không có parallel execution tích hợp như parallelStream. Java Stream từ resource (ví dụ {{Files.lines}}) phải đóng bằng try-with-resources; Kotlin {{Sequence}} không tự quản lý resource lifetime; với file hãy dùng {{File.useLines}}: hàm này nhận một lambda xử lý Sequence các dòng và đóng file khi lambda kết thúc. Không trả lazy pipeline ra ngoài phạm vi resource còn mở, vì khi được tiêu thụ thì file đã đóng.

### Pitfall và lựa chọn
- Side effect trong lambda làm thứ tự/lần chạy phụ thuộc terminal operation; giữ pipeline pure.
- Nhiều lần iterate Sequence tạo lại công việc nguồn; nếu cần nhiều lần dùng kết quả, materialize thành list.
- Database/JPA: sequence xử lý object đã load, không thay thế paging hay streaming cursor đúng transaction. Đừng load triệu row vào memory rồi đổi API cho lazy.
- Với CPU parallel, dùng executor/parallel strategy có giới hạn rõ; không kỳ vọng Sequence tự song song.

### Ví dụ đời thực
Job xuất báo cáo đọc 2 triệu dòng giao dịch, lọc rồi lấy 100 dòng đầu thoả điều kiện. Bản Kotlin đầu tiên viết {{rows.filter(...).map(...).take(100)}} trên {{List}}: mỗi bước tạo một list trung gian 2 triệu phần tử → heap tăng 1,8GB, GC full liên tục, job mất 40 giây. Đổi sang {{rows.asSequence().filter(...).map(...).take(100).toList()}}: xử lý từng phần tử qua cả chuỗi và **dừng sớm** khi đủ 100 → 1,2 giây, gần như không cấp phát thêm. Nhưng một chỗ khác dùng {{Sequence}} trên kết quả {{useLines}} của file rồi trả sequence ra ngoài khối {{use}} → file đã đóng khi sequence được duyệt, lỗi "Stream closed" ở production. Quy tắc: sequence từ tài nguyên phải được duyệt xong **bên trong** khối quản lý tài nguyên.

### Trả lời mẫu khi phỏng vấn
"Collection của Kotlin như List mặc định là eager: mỗi phép filter hay map tạo ngay một danh sách trung gian đầy đủ. Sequence là lazy: từng phần tử đi qua cả chuỗi, chỉ tính khi có thao tác cuối như toList hay first, và dừng sớm được với take hay first. Với dữ liệu nhỏ, collection eager thường nhanh hơn vì ít overhead; với dữ liệu lớn, chuỗi nhiều bước hoặc cần dừng sớm thì Sequence tiết kiệm bộ nhớ hơn nhiều. Java Stream cũng lazy như Sequence nhưng chỉ dùng được một lần và có parallel, còn Sequence không có song song. Điều tôi cẩn thận nhất là vòng đời tài nguyên: sequence đọc từ file hay cursor DB phải được duyệt xong bên trong khối use, không trả nó ra ngoài."

> Senior tip: ưu tiên cách dễ đọc; benchmark bằng JMH hoặc load test có dữ liệu thực, đo allocation và GC chứ không chỉ elapsed time một lần. Tối ưu lớn thường đến từ paging/query plan hơn là đổi {{List}} thành {{Sequence}}.`,
  follow: ['Vì sao Sequence có thể chậm hơn collection với pipeline ngắn?', 'Bạn đóng stream đọc file thế nào khi có xử lý lazy?', 'Sequence có tương đương parallelStream không?'],
  tags: ['collections', 'Sequence', 'Stream', 'performance']
},
{
  id: 'kotlin-008', topic: 'kotlin', level: 'mid',
  q: 'Trong code review, bạn giải thích {{let}}, {{run}}, {{with}}, {{apply}} và {{also}} ra sao để team không biến scope function thành cú pháp khó đọc?',
  a: `**Tóm tắt:** Kotlin cung cấp năm hàm phạm vi (scope function) — let, run, with, apply, also — để gom một chuỗi thao tác ngắn trên một đối tượng vào một khối lambda. Chúng khác nhau ở hai trục: tên gọi đối tượng bên trong lambda (this hay it) và giá trị trả về (chính đối tượng hay kết quả của lambda). Dùng chúng cho khối ngắn, mục đích rõ; tránh lồng nhiều hàm vì this và it dễ bị nhầm lẫn.

### 1. Khái niệm cơ bản
Scope function là hàm mở rộng (extension function): nó cho phép gọi bằng cú pháp doiTuong.tenHam() mà không cần sửa hay kế thừa class gốc. Java dev hiểu đơn giản là static method nhận đối tượng làm tham số đầu, nhưng Kotlin cho cú pháp đẹp hơn. Hai điều cần ghi nhớ:
- this: lambda truy cập thành viên của đối tượng mà không cần viết tên đối tượng.
- it: lambda nhận đối tượng làm tham số đặt tên là it.
- Giá trị trả về: apply và also trả về chính đối tượng nhận gọi (dùng để chain); let, run, with trả về giá trị lambda tính toán được.

### 2. Bảng so sánh
| Hàm | Gọi đối tượng bằng | Trả về | Dùng khi nào |
|---|---|---|---|
| let | it | giá trị lambda | biến đổi giá trị, xử lý khi khác null |
| run | this | giá trị lambda | cấu hình rồi tính toán một kết quả |
| with(obj) | this | giá trị lambda | gọi nhiều thành viên của obj, obj không phải this của class xung quanh |
| apply | this | chính đối tượng | khởi tạo và thiết lập trường cho đối tượng mới |
| also | it | chính đối tượng | side effect nhẹ như log, validate, không làm gián đoạn luồng |

Ví dụ:
~~~kotlin
val request = Request().apply {
    id = incomingId
    source = "web"
}.also { logger.info("request {}", it.id) }

val length = nullableName?.let { it.trim().length }
~~~

apply trả về chính request nên ta có thể nối .also sau đó. also nhận request qua it để ghi log. let trên nullableName chỉ chạy lambda khi giá trị khác null, và trả về độ dài hoặc null.

### 3. Cách chọn trong code thực tế
- Đối tượng mới cần thiết lập vài trường trước khi dùng: apply.
- Muốn ghi log hoặc validate đối tượng mà không thay đổi giá trị luồng: also.
- Giá trị có thể null và muốn biến đổi khi có giá trị: let.
- Gọi nhiều thành viên của obj và lấy ra một kết quả tính toán: run hoặc with.
- run thường dùng như mở rộng của đối tượng (this ngầm), còn with(obj) là hàm thông thường nhận obj làm tham số.

### 4. Những điều cần tránh (pitfall)
- Lồng apply và let khiến this/it ngầm trỏ nhầm đối tượng; nếu không chắc, dùng biến trung gian có tên.
- also trông như hàm tinh tế nhưng thực ra có thể ghi database, gửi sự kiện — side effect cần hàm riêng và xử lý lỗi rõ ràng.
- let trên nullable không kiểm tra nội dung bên trong; null vẫn có thể đến từ kiểu Java (platform type) nếu bạn không kiểm tra ở ranh giới.
- Tránh chain dài các hàm phạm vi trong entity JPA, vì getter có thể kích hoạt lazy load vào cơ sở dữ liệu.

### Trả lời mẫu khi phỏng vấn
"Năm hàm phạm vi của Kotlin — let, run, with, apply, also — khác nhau ở hai điểm: tên biến đại diện cho đối tượng bên trong lambda (this hay it) và giá trị trả về (đối tượng hay kết quả lambda). Tôi dùng apply khi khởi tạo đối tượng và thiết lập vài trường, dùng also để log hoặc validate mà không làm gián đoạn luồng, dùng let để xử lý giá trị có thể null. Tôi tránh lồng nhiều hàm phạm vi vì this và it dễ bị nhầm, và nếu lambda dài tôi sẽ tách thành biến có tên hoặc hàm riêng để code dễ đọc và debug hơn."

### Ví dụ đời thực
Một team xây dựng module đặt hàng. Một dev viết hàm tạo đơn hàng như sau:

~~~kotlin
val order = OrderRequest().apply {
    customerId = request.customerId
    total = tongTien(request.items)
}.also { khoHang.daDatHang(it) } // side effect: ghi database trong scope function
~~~

apply trả về chính đối tượng nên chain tiếp được, và also nhận đối tượng qua it. Lúc code review, người khác chỉ thấy một chuỗi nối và tưởng also chỉ "gắn thêm thông tin", không biết nó đã gọi khoHang.daDatHang để ghi database. Khi viết unit test cho hàm này mà không khởi động database, lệnh ghi database ném exception hoặc thay đổi dữ liệu của các test khác.

Nguyên nhân gốc: also giấu một side effect (tác dụng phụ, ví dụ ghi database, gửi email) bên trong lambda, khiến code trông như hàm tinh khiết nhưng thực ra có tác dụng bên ngoài. Scope function là hàm mở rộng (extension function) được gọi trên một đối tượng và chứa lambda thao tác với đối tượng đó; unit test là kiểm tra một hàm đơn lẻ riêng biệt.

Cách xử lý: tách ra, dùng apply để tạo đối tượng, rồi gọi khoHang.daDatHang(order) bên ngoài trong service có tên rõ và xử lý lỗi. Kết quả: unit test đơn giản hơn, side effect dễ thấy, không còn tác dụng bất ngờ trong chain.

> Senior tip: trong code review, hãy hỏi “lambda trả về gì và ai là receiver?”. Nếu câu trả lời cần đọc lại toàn bộ chain, hãy thay bằng biến trung gian có tên; ít dòng hơn không phải luôn dễ bảo trì hơn.`,
  follow: ['{{apply}} và {{also}} trả về gì khác nhau?', 'Vì sao {{it}}/{{this}} lồng nhau làm review khó?', 'Bạn dùng {{let}} thay cho if-null trong trường hợp nào?'],
  tags: ['scope functions', 'let', 'apply', 'readability']
},
{
  id: 'kotlin-009', topic: 'kotlin', level: 'mid',
  q: 'Khi Kotlin cần khai báo singleton/factory mà Java caller cũng sử dụng, bạn chọn top-level declaration, object hay companion object? {{@JvmStatic}} thay đổi điều gì?',
  a: `**Tóm tắt:** Kotlin có ba cách khai báo thành phần dùng chung: hàm/property trên cao nhất file (top-level), object (đơn thể duy nhất trong ứng dụng), và companion object (đối tượng đồng hành gắn liền với một class, dùng cho factory và hằng số). Java caller thấy chúng khác nhau: top-level thành static method của class phụ sinh từ file, object là instance thường, companion cần @JvmStatic nếu muốn Java gọi như static method quen thuộc.

### 1. Ba cách khai báo
- Top-level function/property: khai báo ngoài cùng trong file .kt, biên dịch thành thành viên static của class phụ sinh (mặc định tên dựa trên tên file, ví dụ StringUtilsKt). Dùng cho hàm tiện ích không thuộc class nào, ví dụ parse, format, validation. Giữ file nhỏ, tên rõ.
- object: khai báo đơn thể, chỉ có một instance trong toàn ứng dụng. Dùng cho registry không trạng thái, strategy dùng chung. Lưu ý trạng thái có thể thay đổi (mutable state) thành trạng thái toàn cục, cần an toàn luồng.
- companion object: đối tượng đồng hành nằm trong class, dùng cho factory như User.from(dto) hoặc hằng số liên quan đến class. Đây là instance thông thường, không phải constructor.

Ví dụ:
~~~kotlin
class User private constructor(val id: Long) {
    companion object {
        @JvmStatic
        fun from(id: Long) = User(id)
    }
}
~~~

Kotlin gọi User.from(1). Nếu không có @JvmStatic, Java thường gọi User.Companion.from(1). @JvmStatic sinh thêm phương thức static cầu nối để Java gọi User.from(1), tương tự cho getter của property tương ứng.

### 2. Khi chọn cái nào
- Hàm tiện ích chung không thuộc class cụ thể: top-level.
- Cần duy nhất một instance, không trạng thái hay trạng thái được bảo vệ kín: object.
- Cần factory, hằng số, API tạo instance gắn liền với class: companion object.

### 3. Ranh giới Java interop
- Java thấy top-level API qua class phụ sinh của file; đổi tên file có thể đổi nhị phân API, trừ khi ổn định bằng @file:JvmName. Đừng tạo class phụ sinh chứa nhiều tiện ích không liên quan.
- const val phù hợp giá trị hằng số compile-time đơn giản; val trong companion không nhất thiết là hằng static final theo cách Java mong đợi. Giá trị hằng được nhúng vào code client có thể gây vấn đề khi đổi giá trị mà client chưa biên dịch lại.
- Đơn thể không nên giữ trạng thái của request hoặc người dùng; classloader, cách ly test và bộ sưu tập có thể thay đổi toàn cục dễ tạo rò rỉ giữa request hoặc giữa test.

### Trả lời mẫu khi phỏng vấn
"Khi cần thành phần dùng chung mà Java cũng phải gọi, tôi chọn theo mục đích: hàm tiện ích chung thì khai báo top-level, cần duy nhất một instance thì dùng object, và cần factory hay hằng số gắn với class thì dùng companion object. Với Java caller, companion object thường gọi qua User.Companion.from(), nên tôi thêm @JvmStatic để Java gọi được như static method quen thuộc. Tôi cũng tránh để trạng thái có thể thay đổi trong object vì đó là trạng thái toàn cục, dễ gây rò rỉ giữa request."

### Ví dụ đời thực
Một module viết hàm tạo mã giảm giá ở top-level trong file PromoUtils.kt:

~~~kotlin
fun taoMaGiamGia(): String = "SAVE" + (Math.random() * 1000).toInt()
~~~

Hai tháng sau, thành viên khác đổi tên file thành Promotion.kt cho gọn. Lúc đó tất cả code Java gọi PromoUtilsKt.taoMaGiamGia() bị lỗi biên dịch vì class phụ sinh đổi tên thành PromotionKt. Nguyên nhân gốc: hàm top-level (hàm khai báo ngoài cùng, không nằm trong class) được Kotlin biên dịch thành phương thức static của một class phụ sinh, tên class này lấy theo tên file nguồn. Đổi tên file tức là đổi API nhị phân (API thực tế mà Java biên dịch và gọi), nên mọi Java caller bị hỏng.

Cách xử lý: gắn @file:JvmName("PromoUtils") lên đầu file để tên class phụ sinh cố định bất kể đổi tên file, hoặc di chuyển hàm vào companion object của class liên quan. Sau đó team viết smoke test nhỏ bằng Java gọi cách thực tế và quy ước tên file ổn định. Kết quả: Java caller không bị hỏng khi đổi tên file, API dùng chung rõ ràng hơn.

> Senior tip: nếu API dùng rộng từ Java, viết một smoke test nhỏ bằng Java cho cách gọi thực tế và giữ tên class phụ sinh, chữ ký ổn định; Kotlin biên dịch thành công không đảm bảo API Java dễ dùng.`,
  follow: ['Java gọi companion function không có {{@JvmStatic}} thế nào?', 'Khi nào top-level function thành API Java bất ổn?', 'Vì sao singleton mutable có thể gây rò rỉ dữ liệu giữa request?'],
  tags: ['companion object', '@JvmStatic', 'Java interop', 'singleton']
},
{
  id: 'kotlin-010', topic: 'kotlin', level: 'lead',
  q: 'Team Java Spring đang cân nhắc chuyển sang Kotlin. Bạn đề xuất quyết định và lộ trình thế nào để lợi ích ngôn ngữ không bị lấn át bởi chi phí vận hành?',
  a: `**Tóm tắt:** Không nên chuyển ngôn ngữ chỉ vì Kotlin ngắn hơn; quyết định dựa trên pain point, kỹ năng team, tương thích framework/thư viện, hiring và chi phí vận hành dài hạn. Với đa số hệ thống ổn định, thử nghiệm module mới hoặc bounded context nhỏ, đo chất lượng và tốc độ delivery rồi mới mở rộng thường ít rủi ro hơn rewrite.

### Đánh giá giá trị và chi phí
Kotlin mang null safety, data/sealed types, extension, coroutine syntax và giảm boilerplate. Nhưng giá trị đến khi team dùng các tính năng nhất quán; mixed Java/Kotlin thêm conventions, plugin/build complexity, debugging bytecode và đường cong học tập. Interop cũng có cạnh sắc: platform types, default parameters, checked exception khác biệt, property/accessor và annotation processing.

Lập bảng theo hệ thống: Spring Boot/Kotlin plugin versions, JPA/proxy, serialization, kapt/KSP, agent/APM, static analysis, test fixtures, build time và hỗ trợ IDE. Xác minh thư viện critical có Kotlin API chính thức hay chỉ Java API.

### Lộ trình có kiểm soát
1. Phỏng vấn team và xác định vấn đề đo được: lỗi null, tốc độ phát triển, onboarding, module boilerplate.
2. Chọn service nhỏ hoặc module mới ít coupling; đặt coding conventions, formatter, lint và hướng dẫn Java interop.
3. Chạy pilot qua CI, test integration, observability và release thật. So sánh lead time, defect, build duration, incident và effort review với baseline.
4. Mở rộng theo domain boundary nếu kết quả tốt; giữ Java/Kotlin interop tường minh. Không ép chuyển service đang ổn chỉ để đạt tỷ lệ Kotlin.

### Khi không nên chuyển
- Team không có thời gian đào tạo/maintain build plugins.
- Hệ thống legacy sắp sunset, lợi ích không hoàn vốn.
- Dependency/tooling quan trọng không tương thích hoặc debug production phụ thuộc agent chưa hỗ trợ.
- Động lực chỉ là giảm số dòng; code ngắn hơn nhưng abstraction khó hiểu làm review chậm.

Đo bằng metric vài release, không dùng số LOC. Có migration guide, owner cho build pipeline, pair programming và kế hoạch quay lại nếu pilot làm giảm độ tin cậy.

### Ví dụ đời thực
Một team 12 dev Java đề xuất chuyển 30 service sang Kotlin. Thay vì quyết định một lần, tech lead làm pilot 8 tuần trên **một** service mới (thông báo khách hàng) với 3 người tình nguyện, đo: thời gian build tăng 25% (kapt, sau đó chuyển sang KSP còn khoảng 10%), NPE trên production giảm từ 6 xuống 0 trong quý, số dòng code ít hơn khoảng 30%, thời gian review của người chưa biết Kotlin tăng gấp đôi trong 3 tuần đầu. Kết luận được duyệt: **service mới** được phép dùng Kotlin, service cũ giữ Java, có tài liệu quy ước (không dùng coroutine trong service JDBC, detekt + ktlint trong CI), 2 buổi đào tạo mỗi quý. Một năm sau, 9 service Kotlin chạy ổn; không ai phải viết lại service Java cũ.

### Trả lời mẫu khi phỏng vấn
"Tôi không quyết định chuyển sang Kotlin bằng cảm tính. Đầu tiên là đánh giá lợi ích cụ thể với team: null safety giảm NPE, code ngắn gọn hơn, data class, sealed class; so với chi phí: đào tạo, thời gian build, tuyển người, công cụ, và hai ngôn ngữ cùng tồn tại. Sau đó tôi làm pilot có thời hạn trên một service mới, với người tình nguyện, và đo những con số như thời gian build, lỗi production, thời gian review. Nếu kết quả tốt, tôi đề xuất áp dụng cho service mới trước, không viết lại service Java đang chạy ổn, kèm quy ước và lint trong CI. Tôi sẽ không chuyển nếu team đang chịu áp lực giao hàng lớn, nếu không ai trong team muốn học, hoặc nếu lợi ích chính mà mọi người mong muốn thực ra đã có trong Java 21 như record, sealed, pattern matching."

> Senior tip: tiêu chí thành công nên là defect escape, lead time và thời gian build/review. Một pilot 1–2 module qua vài release cho dữ liệu đáng tin hơn rewrite kéo dài không có đường lui.`,
  follow: ['Bạn chọn metric nào để đánh giá pilot Kotlin?', 'Làm sao giữ Java/Kotlin interop dễ bảo trì trong giai đoạn chuyển tiếp?', 'Khi nào bạn dừng pilot và quyết định không mở rộng?'],
  tags: ['migration', 'team leadership', 'Java', 'Kotlin']
},
{
  id: 'kotlin-011', topic: 'kotlin', level: 'mid',
  q: 'Khi nhận JSON vào DTO Kotlin, null-safety của compiler có bảo vệ bạn không? Bạn cấu hình Jackson và validation thế nào để không biến lỗi dữ liệu thành NPE trong service?',
  a: `**Tóm tắt:** Kotlin null-safety chỉ là ràng buộc compile-time; JSON đi qua Jackson bằng reflection nên null vẫn có thể lọt vào nếu thiếu cấu hình hoặc DTO khai báo sai. Hãy dùng jackson-module-kotlin, phân biệt rõ "thiếu field" với "null", validate ở biên và map sang domain type không nullable.

### Vì sao null-safety không tự động qua JSON
JVM không mang đầy đủ thông tin non-null trong bytecode mà Jackson có thể dùng mặc định. Với data class không có constructor rỗng, Jackson thiếu cách khởi tạo và thường báo {{InvalidDefinitionException}} nếu không có Kotlin module. Khi có module, Jackson dùng Kotlin reflection để gọi primary constructor và kiểm tra nullability của từng tham số.

Điều này khác với framework dùng reflection/field access: Hibernate, một số mapper hoặc code dùng {{Unsafe}} có thể gán null vào field Kotlin non-null. Vì vậy đừng coi null-safety là lớp bảo vệ runtime ở mọi biên.

~~~kotlin
data class CreateUserRequest(
    val email: String,              // bắt buộc: thiếu hoặc null đều lỗi
    val age: Int?,                  // cho phép thiếu -> null
    val newsletter: Boolean = false // thiếu -> dùng default
)
~~~

### Hành vi cần kiểm chứng
- Thiếu {{email}} hoặc gửi {{"email": null}} đều khiến jackson-module-kotlin ném {{MissingKotlinParameterException}} (lớp con của {{MismatchedInputException}}). Spring MVC bọc nó thành {{HttpMessageNotReadableException}} và mặc định trả 400; việc của bạn là trả thông báo lỗi có tên field rõ ràng (qua {{@RestControllerAdvice}}), không để lộ stack trace.
- {{age}} vắng mặt và {{age: null}} đều thành {{null}}: Kotlin không phân biệt được nếu chỉ dùng {{Int?}}. Với PATCH, cần wrapper như {{JsonNullable}}, {{Optional}} hoặc một kiểu {{FieldUpdate}} có trạng thái missing.
- {{newsletter}} vắng mặt nhận default; gửi null tường minh vẫn là lỗi vì kiểu không nullable.
- Spring Boot tự đăng ký {{jackson-module-kotlin}} khi có trên classpath, nhưng nếu tự tạo {{ObjectMapper}} thì phải đăng ký thủ công.

### Validation và DTO
Bean Validation trên property Kotlin cần đúng annotation target. Mặc định annotation có thể rơi vào constructor parameter, trong khi validator đọc field/getter:

~~~kotlin
data class CreateUserRequest(
    @field:NotBlank val email: String,
    @field:Min(0) val age: Int?
)
~~~

- {{@JsonProperty(required = true)}} không thay thế validation nghiệp vụ.
- Không dùng {{Double}} cho tiền; dùng {{Long}} đơn vị nhỏ nhất hoặc {{BigDecimal}} và cấu hình serializer rõ ràng.
- Cân nhắc {{FAIL_ON_UNKNOWN_PROPERTIES}}: bật để bắt typo, tắt để tương thích tiến hóa; chọn theo hợp đồng API và ghi vào tài liệu.
- Response nên dùng DTO tường minh, không serialize entity JPA vì lazy loading và vòng tham chiếu.

### Pitfall production
- DTO nullable lan xuống service rồi mọi nơi phải {{?.}}; hãy validate một lần ở controller và trả domain type chắc chắn.
- Dùng {{!!}} sau khi bind để "cho gọn" sẽ biến lỗi dữ liệu thành 500 mất context.
- Log payload có PII; chỉ log request id, mã lỗi và tên field lỗi.
- Test các tổ hợp: thiếu field, null, sai kiểu, default, unknown field; dùng JSON fixture thay vì tự dựng object.

### Ví dụ đời thực
Một API PATCH cập nhật hồ sơ khách hàng. DTO khai báo:

~~~kotlin
data class CapNhatHoSo(
    val soDienThoai: String?,
    val nhanTin: Boolean = false
)
~~~

Client gửi {"soDienThoai": null} để xóa số điện thoại, nhưng service lại coi null là "không thay đổi" nên không xóa được, vì với kiểu String? thông thường, Jackson cho kết quả null giống hệt nhau cho cả trường vắng mặt lẫn trường gửi null tường minh. Nếu client gửi JSON thiếu một trường bắt buộc (ví dụ email: String trong DTO khác), jackson-module-kotlin ném MissingKotlinParameterException, Spring bọc thành 400, nhưng nếu thiếu @RestControllerAdvice client chỉ nhìn thấy thông báo chung chung.

Nguyên nhân gốc: JSON không phân biệt "trường vắng mặt" với "trường gửi null"; DTO có giá trị mặc định (Boolean = false) không biết client đã gửi rõ false hay đơn giản là không gửi. Reflection là khả năng chương trình nhìn vào cấu trúc class khi chạy, và Jackson dùng nó để gán giá trị vào field khi đọc JSON. PATCH là phương thức HTTP cập nhật một phần của tài nguyên. DTO là đối tượng dùng để truyền dữ liệu giữa client và server.

Cách xử lý: dùng JsonNullable<Boolean> cho các trường PATCH để phân biệt vắng mặt và null, gán validation vào field (@field:NotBlank) và chạy một lần ở controller, map ngay sang domain type non-null, ghi log request id thay vì payload. Kết quả: giảm sự cố "dữ liệu bị đổi lặng" xuống gần không, client nhận 400 kèm tên trường sai.

### Trả lời mẫu khi phỏng vấn
"Kotlin null-safety chỉ kiểm tra khi biên dịch, không bảo vệ dữ liệu đến từ JSON vì Jackson dùng reflection và gán field khi chạy. Tôi xử lý bằng jackson-module-kotlin: trường bắt buộc khai báo non-null để thiếu hoặc null đều trả 400, và dùng JsonNullable cho PATCH để phân biệt "trường vắng mặt" với "trường gửi null". Validation tôi gắn vào field (@field:NotBlank) và chạy một lần ở controller qua @RestControllerAdvice, trả lỗi rõ tên trường, không lộ stack trace. JSON tôi coi như input không tin cậy: viết contract test với fixture thật, bật fail-fast, và map ngay sang domain type non-null sau khi validate, chứ không để nullable lan xuống service. Như vậy lỗi deserialization bị chặn ngay ở biên, không thành NPE 500 trong service. Với PATCH, tôi thường map JsonNullable sang một kiểu cập nhật ba trạng thái ở tầng ứng dụng, để intent xóa trường, giữ nguyên trường và đặt giá trị mới không bị trộn lẫn. Nhờ vậy service nhận lệnh nghiệp vụ rõ ràng thay vì tự suy đoán ý nghĩa của null trong JSON."

> Senior tip: hãy coi JSON payload là untrusted input như form HTML. Một bộ contract test với fixture thật, bật fail-fast và thống nhất mã lỗi 400 giúp tránh phần lớn sự cố "NPE trong service" mà nguyên nhân thật nằm ở deserialization.`,
  follow: ['Sự khác nhau giữa field thiếu và field null ảnh hưởng API PATCH thế nào?', 'Vì sao {{@field:NotBlank}} cần thiết thay vì {{@NotBlank}}?', 'Bạn cấu hình Jackson fail-fast cho môi trường production ra sao?'],
  tags: ['null safety', 'Jackson', 'DTO', 'validation']
},
{
  id: 'kotlin-012', topic: 'kotlin', level: 'senior',
  q: 'Bạn dùng {{suspend fun}} trong controller Spring. Điều gì xảy ra với transaction, SecurityContext và MDC khi coroutine resume trên thread khác, và bạn xử lý thế nào?',
  a: `**Tóm tắt:** Spring MVC và WebFlux đều gọi được {{suspend fun}} trong controller, nhưng cơ chế khác nhau: MVC chạy trên servlet async, WebFlux chạy trên event loop với chuỗi non-blocking. Điểm nguy hiểm là state gắn với thread như {{@Transactional}} JDBC, {{SecurityContext}}, MDC và request attributes không tự theo coroutine khi nó resume ở thread khác.

### Spring chạy suspend function thế nào
Spring MVC từ Spring Framework 5.3 hỗ trợ method controller là suspend (WebFlux hỗ trợ từ 5.2): framework gọi qua cầu coroutine, trả về async result và giải phóng request thread tại điểm suspend. Nhưng nó không biến JDBC thành non-blocking; số request đồng thời vẫn bị giới hạn bởi Tomcat thread pool, DB connection pool và các tài nguyên khác.

WebFlux hỗ trợ {{suspend fun}} và {{Flow}}; {{kotlinx-coroutines-reactor}} chuyển đổi qua lại với {{Mono}}/{{Flux}}. Trên event loop, một lời gọi JDBC blocking có thể chặn toàn bộ luồng xử lý của nhiều request, nên phải chuyển sang {{Dispatchers.IO}} hoặc dùng driver reactive.

~~~kotlin
@RestController
class OrderController(private val service: OrderService) {
    @GetMapping("/orders/{id}")
    suspend fun get(@PathVariable id: Long): OrderDto =
        withContext(Dispatchers.IO) {   // chỉ bọc phần blocking
            service.load(id)
        }
}
~~~

### Transaction: chỗ dễ sai nhất
{{@Transactional}} của Spring với JDBC/JPA dựa trên transaction gắn với thread hiện tại ({{ThreadLocal}}). Khi coroutine suspend rồi resume trên thread khác, connection/transaction đang mở không tự đi theo. Spring chỉ hỗ trợ {{@Transactional}} trên {{suspend fun}} khi dùng **ReactiveTransactionManager** (ví dụ R2DBC), vì transaction được giữ trong Reactor Context chứ không trong ThreadLocal. Với JDBC/JPA, đừng suy ra là đúng chỉ vì code biên dịch được.

Cách an toàn:
- Viết integration test có rollback thật, cho method suspend đi qua proxy Spring, kiểm tra dữ liệu sau khi lỗi.
- Với JDBC, gói toàn bộ thao tác DB trong một suspend function chạy trên cùng dispatcher và dùng {{TransactionTemplate}} nếu cần kiểm soát biên.
- Không gọi {{runBlocking}} trong controller hay filter; nó giữ thread và dễ gây starvation.
- Với WebFlux + R2DBC, dùng {{TransactionalOperator}} và kiểm tra lifecycle của transaction qua suspension.

### Context propagation
- MDC: thêm {{MDCContext}} từ {{kotlinx-coroutines-slf4j}}, hoặc truyền request id tường minh trong context.
- Security: {{SecurityContextHolder}} mặc định là thread-local; sau khi resume ở thread khác có thể mất authentication. Dùng cơ chế context propagation của Spring 6/Micrometer hoặc capture/restore tường minh, và test endpoint yêu cầu quyền.
- Tenant, locale, request attributes cũng cùng vấn đề; đừng giả định chúng "tự nhiên" còn đó.

### Cancellation và lỗi
- WebFlux có thể cancel khi client ngắt kết nối; đừng nuốt {{CancellationException}}.
- {{withTimeout}} hủy coroutine nhưng không rollback side effect bên ngoài; cần idempotency hoặc compensation.
- Không dùng {{runCatching}} quanh suspend call mà không rethrow {{CancellationException}}.

### Chọn MVC hay WebFlux
- MVC + coroutine chủ yếu để code tuần tự dễ đọc, không phải để tăng throughput.
- WebFlux chỉ có lợi khi cả chuỗi non-blocking: WebClient, R2DBC, Kafka reactive; một JDBC call blocking có thể phá mô hình.
- Đo p95/p99, queue time và connection wait trước khi kết luận.

### Ví dụ đời thực
Một endpoint GET /orders/{id} viết bằng suspend fun gọi dịch vụ bên ngoài rồi đọc database. Code biên dịch được, test đơn lẻ pass, nhưng trên production khi dịch vụ bên ngoài bị lỗi, coroutine pause rồi tiếp tục trên luồng khác trong khi transaction JDBC gắn theo luồng cũ (ThreadLocal) không đi theo. Kết quả: dữ liệu đã ghi không được rollback, hoặc SecurityContext bị mất.

Điều tra qua log SQL và integration test gọi qua proxy Spring, thấy @Transactional trên suspend function với JDBC: transaction bound với ThreadLocal (luồng hiện tại) không tự đi theo coroutine khi nó suspend rồi resume trên luồng khác — kết quả là transaction bị mất hoặc rollback không đúng khi lỗi xảy ra. Cách xử lý: với WebFlux + R2DBC dùng TransactionalOperator (transaction được giữ trong Reactor Context, không phải ThreadLocal); với JDBC gói toàn bộ thao tác DB vào một suspend function trên cùng Dispatchers.IO và dùng TransactionTemplate nếu cần kiểm soát biên; truyền MDC request id qua kotlinx-coroutines-slf4j. Kết quả: rollback hoạt động đúng, p95 endpoint ổn định, không còn mất authentication sau khi coroutine tiếp tục.

### Trả lời mẫu khi phỏng vấn
"Khi dùng suspend fun trong controller Spring, code có thể biên dịch và chạy, nhưng các trạng thái gắn với thread như @Transactional JDBC, SecurityContext và MDC không tự đi theo coroutine khi nó pause rồi tiếp tục trên luồng khác. Với JDBC/JPA, @Transactional dựa trên ThreadLocal, nên khi coroutine resume trên thread khác transaction có thể không rollback đúng khi lỗi xảy ra. Tôi xử lý theo hai hướng: với WebFlux + R2DBC, dùng TransactionalOperator vì transaction được giữ trong Reactor Context chứ không phải ThreadLocal; với JDBC, gói toàn bộ thao tác DB vào một suspend function chạy trên cùng Dispatchers.IO và dùng TransactionTemplate để kiểm soát biên transaction. Tôi truyền MDC request id qua kotlinx-coroutines-slf4j. Trước khi deploy, viết integration test gọi qua proxy Spring, persist rồi gây lỗi để xác nhận rollback thực sự. Không dùng runBlocking trong controller vì nó giữ thread và dễ gây thiếu luồng cho các request khác."

> Senior tip: sau khi thêm suspend, hãy chạy lại test bảo mật và test rollback; hai lỗi này thường không lộ ra ở unit test mà chỉ xuất hiện khi coroutine resume trên thread khác trong môi trường thật.`,
  follow: ['Vì sao {{@Transactional}} JDBC có thể mất transaction sau khi coroutine resume?', 'Bạn propagate SecurityContext và MDC qua dispatcher bằng cách nào?', 'Khi nào MVC + coroutine không giúp tăng throughput?'],
  tags: ['coroutines', 'Spring MVC', 'WebFlux', 'transaction', 'MDC']
},
{
  id: 'kotlin-013', topic: 'kotlin', level: 'lead',
  q: 'Bạn thiết kế tầng gọi song song nhiều dependency bằng coroutine. Structured concurrency, cancellation và {{Dispatchers.IO}} cần được giới hạn thế nào để không sập DB pool?',
  a: `**Tóm tắt:** Structured concurrency buộc mọi coroutine con nằm trong một scope có lifecycle rõ: cha chờ con, con lỗi thì cả nhóm bị hủy (trừ {{supervisorScope}}). {{Dispatchers.IO}} không phải pool vô hạn — mặc định khoảng 64 thread — nên phải giới hạn concurrency theo DB pool, HTTP client và rate limit của downstream.

### Cây scope và lan truyền lỗi
{{coroutineScope}} tạo scope con: nếu một nhánh ném lỗi, các nhánh anh em bị cancel và lỗi được ném ra ngoài. {{supervisorScope}} cô lập lỗi từng nhánh, phù hợp khi một widget lỗi không được làm hỏng cả dashboard.

~~~kotlin
suspend fun dashboard(userId: Long): Dashboard = coroutineScope {
    val profile = async { profileClient.fetch(userId) }
    val orders = async { orderClient.recent(userId) }
    Dashboard(profile.await(), orders.await()) // lỗi một nhánh -> hủy nhánh còn lại
}
~~~

Bên trong {{coroutineScope}}, coroutine con lỗi (dù tạo bằng {{launch}} hay {{async}}) sẽ **lập tức** hủy scope cha và các nhánh anh em; {{coroutineScope}} chờ mọi con kết thúc rồi ném lỗi ra ngoài. Khác biệt giữa hai builder chỉ rõ ở coroutine **gốc** hoặc trong {{supervisorScope}}: {{launch}} không có ai nhận kết quả nên exception đi tới {{CoroutineExceptionHandler}}, còn {{async}} giữ exception trong {{Deferred}} và ném ra khi {{await}}. Vì vậy trong {{supervisorScope}}, một {{async}} lỗi mà không ai {{await}} sẽ bị lặng lẽ bỏ qua.

### Cancellation là hợp tác
Coroutine chỉ dừng ở điểm suspend hoặc khi gọi {{ensureActive()}}; vòng lặp CPU chặt không tự dừng. Blocking JDBC cũng không bị cancel; {{runInterruptible}} chỉ hữu ích nếu driver tôn trọng interrupt. Dọn dẹp trong {{finally}} nên tránh suspend, hoặc bọc {{withContext(NonCancellable)}} cho phần cleanup bắt buộc.

Không bắt {{CancellationException}} rồi trả kết quả bình thường: điều đó phá vỡ structured concurrency và khiến request bị hủy vẫn tiếp tục ghi dữ liệu.

### Dispatchers.IO
{{Dispatchers.IO}} là pool elastic có giới hạn mặc định 64 thread (hoặc bằng số core nếu máy có hơn 64 core; đổi bằng system property {{kotlinx.coroutines.io.parallelism}}), không phải "bao nhiêu cũng được". Nếu DB pool có 20 connection mà mở 500 coroutine gọi DB, phần lớn sẽ chờ connection; latency tăng và timeout dây chuyền.

- Dùng {{Dispatchers.Default}} cho CPU, {{Dispatchers.IO}} cho blocking IO.
- Đặt bulkhead bằng {{Semaphore}} hoặc {{limitedParallelism}} cho từng dependency.
- Không tăng số thread IO để che DB chậm; hãy đo connection wait, pool saturation và p99.
- Mỗi lần chuyển dispatcher có chi phí; gom {{withContext}} một lần thay vì bọc từng lời gọi nhỏ.

### So với Java 21 StructuredTaskScope
{{StructuredTaskScope}} (preview từ JDK 21, cần {{--enable-preview}}; API còn thay đổi qua các bản JDK sau) cũng đảm bảo task con không sống lâu hơn scope cha, với chính sách như {{ShutdownOnFailure}}/{{ShutdownOnSuccess}} ở JDK 21. Coroutine có hệ sinh thái cancellation, Flow và tích hợp suspend rộng hơn; virtual thread + structured concurrency phù hợp code Java blocking.

Không trộn hai mô hình tùy tiện: nếu đã dùng coroutine, giữ scope xuyên suốt; nếu gọi API Java trả {{CompletableFuture}}, bridge bằng extension {{CompletableFuture.await()}} (package {{kotlinx.coroutines.future}}, nằm trong {{kotlinx-coroutines-core}} từ bản 1.7; trước đó là module {{kotlinx-coroutines-jdk8}}) thay vì tự tạo thread hay gọi {{get()}} chặn thread.

### Observability
Đặt {{CoroutineName}} theo request/job, bật {{-Dkotlinx.coroutines.debug}} ở staging để thread dump hiện tên coroutine, và log khi scope bị cancel. Thiếu tên và context là lý do phổ biến khiến debug coroutine khó hơn thread.

### Ví dụ đời thực
Trang tổng kết khách hàng gọi 3 API nội bộ song lập qua coroutineScope. Một ngày, API lịch sử giao dịch chậm từ 200ms lên 5 giây vì database phía sau bị quá tải. Vì không giới hạn concurrency, hàng trăm request đồng thời mở coroutine trên Dispatchers.IO (mặc định 64 thread) và cạn hết connection pool database (20 kết nối). Các request khác phải chờ kết nối, p95 tăng từ 300ms lên 8 giây.

Nguyên nhân gốc: không đặt bulkhead (giới hạn số tác vụ truy cập cùng tài nguyên) cho mỗi dependency, coroutine con cạn tài nguyên dùng chung.

Cách xử lý: gói mỗi client vào coroutineScope riêng với Semaphore (ví dụ 20 cho client database, 10 cho API bên ngoài), đặt timeout, ghi log khi scope bị hủy. Kết quả: p95 về dưới 500ms, thời gian chờ kết nối giảm từ 800ms xuống dưới 50ms, một client chậm không làm sập cả trang.

### Trả lời mẫu khi phỏng vấn
"Tôi dùng structured concurrency để mọi coroutine con sống trong một scope rõ ràng: cha chờ con hoàn tất, hủy cha thì hủy toàn bộ cây. Với việc gọi nhiều dependency song lập, tôi dùng coroutineScope nếu mọi nhánh phải thành công, supervisorScope nếu một widget lỗi không được làm hỏng trang. Dispatchers.IO mặc định có giới hạn 64 thread song song (hoặc bằng số core nếu lớn hơn), không phải vô hạn, nên tôi đặt bulkhead bằng Semaphore hoặc limitedParallelism cho từng dependency theo kích thước connection pool và rate limit, kèm timeout. Concurrency limit tôi review cùng khả năng của downstream, chẳng hạn bulkhead 20 cho DB 20 kết nối, thay vì dùng giá trị mặc định của dispatcher. Tôi cũng nhớ rằng hủy coroutine là hợp tác: mã CPU nặng phải kiểm tra isActive, còn JDBC blocking thì không dừng ngay, nên cleanup trong finally cần bọc NonCancellable khi thật sự bắt buộc. Khi có sự cố, tôi nhìn connection wait, thời gian chờ semaphore và timeout của từng dependency, chứ không chỉ nhìn số thread của dispatcher."

> Senior tip: concurrency limit nên là một con số được review cùng capacity của downstream, không phải giá trị mặc định của dispatcher. Một bulkhead 20 cho DB 20 connection thường ổn định hơn 64 thread IO tranh nhau vài connection.`,
  follow: ['Vì sao {{launch}} và {{async}} xử lý exception khác nhau?', 'Bạn đặt bulkhead cho từng dependency ở đâu trong code?', 'Cancellation của coroutine có rollback giao dịch bên ngoài không?'],
  tags: ['structured concurrency', 'Dispatchers.IO', 'cancellation', 'virtual threads']
},
{
  id: 'kotlin-014', topic: 'kotlin', level: 'senior',
  q: 'Vì sao không nên dùng {{data class}} làm JPA entity? Bạn thiết kế {{equals}}/{{hashCode}}/{{toString}} cho entity Kotlin thế nào để không phá {{HashSet}} và lazy loading?',
  a: `**Tóm tắt:** Không dùng {{data class}} làm JPA entity. Hàm {{equals}}/{{hashCode}} sinh tự động bao gồm mọi property trong primary constructor — kể cả id còn null trước khi persist và collection lazy — nên hash thay đổi sau khi insert, làm hỏng {{HashSet}}/{{HashMap}} và có thể kích hoạt truy vấn ngoài ý muốn. Hãy dùng class thường với business key bất biến hoặc id được xử lý cẩn thận.

### Cơ chế sinh equals/hashCode
{{data class}} sinh {{equals}}, {{hashCode}}, {{toString}}, {{copy}} từ các property khai báo trong primary constructor. Với entity mới, {{id}} thường null; hai entity khác nhau có thể bằng nhau nếu các field còn lại giống. Sau khi Hibernate gán id, {{hashCode}} đổi, nên object đã nằm trong {{Set}} không còn tìm thấy.

Collection lazy trong {{equals}} biến một phép so sánh thành truy vấn DB; quan hệ hai chiều có thể đệ quy vô hạn. {{toString}} còn tệ hơn: log một entity có thể kéo cả đồ thị object và làm lộ dữ liệu nhạy cảm.

{{copy()}} của data class tạo object mới cùng id nhưng state khác; Hibernate coi đó là detached/duplicate, dễ dẫn tới {{merge}} ngoài ý muốn.

### Vì sao entity phải "open"
Hibernate tạo proxy bằng subclass cho lazy loading. Class/method final chặn subclass, nên entity phải được mở bằng plugin all-open (hoặc khai báo {{open}} thủ công cả class và property); plugin {{kotlin-spring}} chỉ mở class có annotation Spring, không mở entity. Plugin {{kotlin-jpa}} sinh constructor không tham số; việc mở entity thì nên khai báo tường minh bằng khối {{allOpen}} chứa {{annotation("jakarta.persistence.Entity")}} trong build.gradle.kts thay vì dựa vào hành vi mặc định của từng phiên bản plugin.

Constructor không tham số do plugin sinh ra mặc định không chạy property initializer hay khối {{init}}: field ở giá trị mặc định của JVM (0/null) cho tới khi Hibernate gán từ ResultSet. Đừng đặt invariant quan trọng trong {{init}} và hy vọng Hibernate chạy nó.

### Cách làm an toàn
~~~kotlin
@Entity
open class Order protected constructor() {
    @Id
    var id: UUID? = null                    // gán trước khi save

    lateinit var code: String               // business key bất biến, unique

    constructor(code: String) : this() {
        this.code = code
        this.id = UUID.randomUUID()
    }

    override fun equals(other: Any?): Boolean =
        this === other || (other is Order && code == other.code)

    override fun hashCode(): Int = code.hashCode()

    override fun toString(): String = "Order(" + code + ")"
}
~~~

- Business key phải immutable, unique và có ý nghĩa nghiệp vụ; nếu không có, dùng id nhưng xử lý null nhất quán.
- Không đưa collection, quan hệ lazy, timestamp audit hay field thay đổi vào {{equals}}/{{hashCode}}.
- Proxy lazy là subclass của entity, nên {{other is Order}} vẫn đúng với proxy; còn {{javaClass == other.javaClass}} thì sai (class proxy khác class thật). Hãy đọc giá trị của {{other}} qua **property (getter)**, vì getter của proxy sẽ khởi tạo proxy và trả giá trị thật; nếu property bị final (quên all-open), Kotlin đọc thẳng field của proxy, vốn là null, và equals trả sai. Cần so class chính xác thì dùng {{Hibernate.getClass(other)}}.
- Với id do application gán, Spring Data thấy id khác null nên coi là entity cũ và gọi {{merge}} (SELECT trước). Cài {{Persistable}} với cờ {{isNew}} để {{save}} dùng {{persist}}.

### Pitfall production
- Test bằng cách thêm entity vào {{HashSet}}, flush, rồi {{contains}} lại; nếu hash đổi, test sẽ lộ ngay.
- {{equals}} dựa trên id: hai entity mới cùng null id có thể bị coi là bằng nhau; trả về false trừ khi cùng instance.
- Kế thừa entity: đừng so bằng {{getClass()}} vì proxy là subclass; dùng business key hoặc {{Hibernate.getClass}}.
- Đừng dùng data class cho entity chỉ để giảm boilerplate; chi phí debug lớn hơn nhiều.

### Ví dụ đời thực
Một hệ thống đặt hàng dùng entity {{Order}} kế thừa từ base class {{AuditableEntity}} có field {{createdAt}} và {{updatedAt}}. Dev khai báo {{data class Order(@Id var id: Long? = null, var code: String, var createdAt: Instant = Instant.now(), var updatedAt: Instant = Instant.now())}}. Khi lưu đơn hàng mới, id null; hai đơn hàng cùng code nhưng khác createdAt vẫn được coi là khác nhau. Sau khi persist, Hibernate gán id và updatedAt đổi giá trị, hashCode thay đổi. Kết quả: {{HashSet<Order>}} trong giỏ hàng không tìm thấy đơn vừa thêm, gây trùng đơn 15% lúc cao điểm. Log {{toString}} của entity kéo cả collection {{items}} lazy → ném {{LazyInitializationException}} khi log ngoài transaction, làm 500 endpoint chi tiết đơn. Cách sửa: đổi sang class thường {{open class Order protected constructor()}} với business key {{code}}, equals/hashCode chỉ dùng {{code}}, toString chỉ in {{code}}, constructor phụ gán code và id. Thêm test thêm entity vào {{HashSet}}, flush, {{contains}} lại. Kết quả: không còn trùng đơn, log an toàn, p95 endpoint ổn định dưới 200ms.

### Trả lời mẫu khi phỏng vấn
"Data class sinh equals, hashCode, toString dựa trên toàn bộ property trong constructor, trong đó có id null lúc tạo và collection lazy. Sau khi persist, id được gán và timestamp thay đổi, khiến hashCode đổi — object trong HashSet không còn tìm thấy. ToString kéo collection lazy gây N+1 hoặc LazyInitializationException. Tôi dùng class thường, open cho proxy, equals/hashCode chỉ theo business key bất biến (như mã đơn hàng), toString chỉ in business key. Copy của data class tạo object detached cùng id, dễ merge nhầm. Entity phải mutable cho JPA, data class phù hợp cho DTO bất biến. Nếu chưa có business key, tôi không vội nhét id đang null vào hashCode; tôi để hashCode ổn định theo class và equals chỉ đúng với chính instance đó khi bản ghi còn transient (chưa persist), rồi bổ sung test thêm entity vào HashSet, flush và contains lại. Test này rẻ nhưng bắt được đúng nhóm lỗi mà unit test thông thường hay bỏ sót vì chỉ kiểm tra từng field riêng lẻ."

> Senior tip: chọn identity trước khi viết entity. Nếu nghiệp vụ đã có mã đơn hàng/mã giao dịch bất biến, dùng nó làm business key và viết test hash ổn định sau persist; nếu không, dùng id với {{Persistable}} và chấp nhận rằng entity mới chưa có identity.`,
  follow: ['Business key nào phù hợp để tính {{equals}}/{{hashCode}}?', 'Vì sao {{toString}} trên entity lazy có thể gây N+1?', '{{Persistable}} giải quyết vấn đề gì khi id do application gán?'],
  tags: ['JPA', 'Hibernate', 'data class', 'equals', 'hashCode']
},
{
  id: 'kotlin-015', topic: 'kotlin', level: 'senior',
  q: 'Bạn mô hình hóa lỗi nghiệp vụ bằng sealed class. Làm sao map sang HTTP an toàn, serialize ổn định và không làm client cũ vỡ khi thêm nhánh mới?',
  a: `**Tóm tắt:** Dùng sealed hierarchy cho các kết quả nghiệp vụ hữu hạn (validation, not found, conflict) và để exception cho lỗi hạ tầng/bất ngờ. Sealed giúp {{when}} exhaustive trong module, nhưng đừng biến nó thành JSON contract công khai: thêm subtype có thể làm client đã compile sẵn ném {{NoWhenBranchMatchedException}} hoặc lỗi deserialize.

### Phân loại trước khi chọn kiểu
- Lỗi nghiệp vụ dự kiến: người gọi buộc phải xử lý, không nên dùng exception làm luồng điều khiển.
- Lỗi hạ tầng: DB timeout, mất mạng, bug — exception + boundary handler, retry/circuit breaker ở tầng ngoài.
- Lỗi lập trình: {{IllegalStateException}}, fail fast; không nuốt thành result.

Sealed phù hợp khi số nhánh nhỏ và ổn định. Nếu mỗi tuần thêm một mã lỗi HTTP, hierarchy sẽ phình và mọi consumer phải sửa.

~~~kotlin
sealed interface PaymentError {
    data class InvalidAmount(val amount: Long) : PaymentError
    data class InsufficientFunds(val available: Long) : PaymentError
    data class DuplicateRequest(val key: String) : PaymentError
    data class GatewayTimeout(val retryAfterSeconds: Long) : PaymentError
}

fun retryable(e: PaymentError): Boolean = when (e) {
    is PaymentError.GatewayTimeout -> true
    is PaymentError.InvalidAmount,
    is PaymentError.InsufficientFunds,
    is PaymentError.DuplicateRequest -> false
}
~~~

### Exhaustiveness và tiến hóa
{{when}} trên sealed không cần {{else}} nên compiler báo khi thiếu nhánh. Nhưng đừng dùng {{else}} trong code nghiệp vụ: nó vô hiệu hóa cảnh báo và âm thầm bỏ qua subtype mới.

Trong đa module, consumer đã compile với danh sách subtype cũ có thể nhận subtype mới từ provider và ném {{NoWhenBranchMatchedException}} ở runtime. Vì vậy: giữ sealed type {{internal}} trong module, hoặc nếu public thì luôn có nhánh fallback và test tương thích.

Subtype của sealed phải nằm cùng package và module (Kotlin 1.5+). Điều này hữu ích để giới hạn phạm vi nhưng cũng có nghĩa không thể mở rộng từ module khác.

### Serialization
- Jackson cần {{@JsonTypeInfo}} + {{@JsonSubTypes}} hoặc cấu hình tương đương; đừng để tên class nội bộ thành discriminator.
- Kotlin serialization hỗ trợ sealed với {{classDiscriminator}}; client phải biết trước các type.
- Tốt nhất là map sang DTO ổn định {{ErrorResponse}} với code/message/fields ở adapter; domain không phụ thuộc HTTP và client không thấy thay đổi nội bộ.
- Với API công khai, thêm subtype là thay đổi contract; cần version hoặc fallback.

### Map sang HTTP
Dùng {{@RestControllerAdvice}} trả {{ProblemDetail}} (RFC 9457) với type, title, status, detail và property mở rộng cho field errors. Map:
| Nhánh | HTTP |
|---|---|
| InvalidAmount | 400 |
| InsufficientFunds | 409 |
| DuplicateRequest | 409/200 idempotent |
| GatewayTimeout | 503 + Retry-After |

Log expected error ở mức info/warn kèm mã lỗi; unexpected mới log stack và alert.

### Pitfall
- {{runCatching}} bắt cả {{CancellationException}}; trong coroutine phải rethrow.
- Dùng {{Result}} của Kotlin cho lỗi nghiệp vụ sẽ mất kiểu lỗi; sealed riêng rõ hơn.
- Sealed type lồng quá sâu hoặc mang state mutable khiến so sánh/pattern matching khó.
- Trả thẳng exception message ra API làm lộ thông tin nội bộ.

### Ví dụ đời thực
Một service thanh toán dùng sealed class {{PaymentError}} với 4 nhánh. Client mobile cũ đã compile với 3 nhánh (thiếu {{GatewayTimeout}}). Khi gateway ngân hàng chậm, server trả nhánh mới {{GatewayTimeout}}; app mobile ném {{NoWhenBranchMatchedException}} và crash toàn bộ luồng thanh toán, ảnh hưởng 2.000 đơn/ngày. Điều tra: sealed type là {{public}} trong module dùng chung, client không có nhánh fallback. Cách xử lý: map sealed error sang DTO {{ErrorResponse}} ổn định ở adapter (code/message/retryAfter), không expose sealed type ra JSON; thêm contract test cho mỗi nhánh ánh xạ sang HTTP status; client cũ nhận 503 kèm {{retryAfter}} thay vì crash. Đồng thời giữ sealed type {{internal}} trong domain module. Kết quả: deploy nhánh lỗi mới không làm vỡ client, giảm incident liên quan đến error handling 90%.

### Trả lời mẫu khi phỏng vấn
"Tôi dùng sealed class cho lỗi nghiệp vụ dự kiến (validation, conflict) để compiler bắt exhaustive when, nhưng không để sealed type ra ngoài JSON contract. Tôi map sang DTO ErrorResponse ổn định (code, message, fields) ở adapter, dùng ProblemDetail (RFC 9457) cho HTTP. Sealed type để internal trong module domain; thêm nhánh mới chỉ làm domain recompile, client vẫn nhận DTO quen thuộc. Nếu phải public, luôn có nhánh fallback và contract test. Exception dành cho lỗi hạ tầng bất ngờ (DB down), có boundary handler tập trung. Khi thêm một mã lỗi mới, tôi coi đó là thay đổi contract: rà soát client cũ, thêm mã vào DTO ổn định trước, rồi mới thêm nhánh trong domain và cập nhật contract test cho cả hai phía. Tôi cũng không trả message của exception hay tên class nội bộ ra ngoài, vì thông tin đó vừa lộ chi tiết triển khai vừa khiến client phải phụ thuộc vào chuỗi không ổn định. Log nội bộ vẫn giữ mã lỗi và ngữ cảnh để điều tra, nhưng phần đưa cho client chỉ gồm code máy đọc được, message an toàn và trường cần sửa khi có."

> Senior tip: coi sealed result là hợp đồng nội bộ, còn mã lỗi công khai là hợp đồng với client. Giữ hai lớp này tách nhau, và có contract test cho từng nhánh sang HTTP; như vậy bạn có thể refactor domain mà không phá client.`,
  follow: ['Vì sao thêm subtype sealed có thể gây lỗi ở consumer đã compile?', 'Bạn serialize sealed type sang JSON ổn định bằng cách nào?', 'Khi nào nên dùng exception thay cho sealed result?'],
  tags: ['sealed classes', 'error handling', 'ProblemDetail', 'API evolution']
},
{
  id: 'kotlin-016', topic: 'kotlin', level: 'mid',
  q: 'Extension function rất tiện nhưng dễ bị lạm dụng. Bạn đặt quy ước nào để tránh "API ma", xung đột import và DSL khó đọc trong codebase Spring?',
  a: `**Tóm tắt:** Extension function là static dispatch, tiện cho helper thuần nhưng dễ tạo "API ma" trên type của người khác, che giấu dependency và đổi hành vi âm thầm khi thư viện thêm member cùng tên. Giới hạn chúng trong module, ưu tiên {{internal}}, và dùng {{@DslMarker}} khi viết DSL.

### Dispatch tĩnh và bẫy shadowing
Extension được biên dịch thành hàm static nhận receiver. Nó không override, không dispatch theo runtime type, và member thật luôn thắng nếu cùng tên/signature.

Hệ quả nguy hiểm: hôm nay bạn viết {{fun String.slugify()}}, mai thư viện thêm member {{slugify()}}; call site không đổi nhưng hành vi đổi. Vì vậy đừng đặt extension public lên type phổ biến như {{String}}, {{List}}, {{Any}} trong module dùng chung.

Hai module cùng định nghĩa một extension giống nhau có thể gây ambiguity khi import; IDE chọn một, người review khó thấy. Đặt tên cụ thể theo domain và tránh wildcard import.

### DSL và @DslMarker
Không có marker, lambda lồng nhau có thể truy cập nhầm receiver ngoài:

~~~kotlin
@DslMarker
annotation class RouteDsl

@RouteDsl
class RouteBuilder {
    fun get(path: String, block: RouteBuilder.() -> Unit) { /* ... */ }
}

fun routes(block: RouteBuilder.() -> Unit) = RouteBuilder().block()
~~~

Với {{@DslMarker}}, receiver cùng marker bị ẩn trong lambda con; muốn dùng receiver ngoài phải gọi rõ {{this@routes}}. Điều này ngăn cấu hình route con ghi nhầm vào route cha.

### Operator và infix
Chỉ overload operator khi nghĩa hiển nhiên: {{plus}}, {{get}}, {{contains}}, {{compareTo}}. {{invoke}} trên service làm code trông như gọi hàm nhưng che dependency; {{get}} trên thứ không phải collection gây khó hiểu. Infix như {{to}} ổn, nhưng đừng tạo ký hiệu mới khó tìm.

### Side effect và testability
Extension không có constructor nên không nhận dependency qua DI. Nếu extension đọc {{SecurityContext}}, gọi repository, mở transaction hoặc gửi HTTP, nó trở thành dependency ẩn, khó mock và khó thay policy. Hãy chuyển thành service/interface tường minh.

Extension property không có backing field; nếu dùng delegate như {{by lazy}}, delegate không gắn với từng receiver. Đừng dùng extension để cache state theo instance.

### Interop
Java thấy extension như static method trong facade class mang tên file, ví dụ file {{StringExt.kt}} thành {{StringExtKt.slugify(s)}}; đổi tên file là đổi binary API. Dùng {{@file:JvmName}} để ổn định, {{@JvmName}} khi có xung đột signature. Default parameter cần {{@JvmOverloads}} nếu muốn Java gọi overload.

### Quy ước review
- Helper thuần, ngắn, không IO, tên nói rõ domain.
- {{internal}} theo mặc định; public chỉ khi thật sự là API dùng chung.
- Không extension lên {{Any}}/{{Any?}}.
- Có test cho nullable receiver và trường hợp member trùng tên.

### Ví dụ đời thực
Một codebase có gần 400 extension function rải rác, nhiều cái trùng tên khác hành vi ({{String.toMoney()}} ở ba package: một cái làm tròn, một cái cắt bớt, một cái hiểu dấu phẩy là phần thập phân). Bug: báo cáo đối soát dùng nhầm import, lệch 0,4% tổng tiền. Team đặt quy ước: extension dùng chung chỉ nằm trong một module {{common-ext}} có README liệt kê; tên phải nói rõ hành vi ({{toMoneyRoundedHalfUp}}); cấm extension có side effect (gọi DB, HTTP) — những thứ đó phải là service inject được; detekt kiểm tra trùng tên. DSL cấu hình test dùng {{@DslMarker}} để không gọi nhầm hàm của scope bên ngoài. Sau 2 tháng còn khoảng 120 extension, không có trùng tên.

### Trả lời mẫu khi phỏng vấn
"Extension tiện nhưng vì được chọn lúc biên dịch theo import và kiểu khai báo, lạm dụng sẽ tạo ra API ma: người đọc tưởng đó là hành vi của class, hai extension trùng tên ở hai package cho kết quả khác nhau tuỳ import. Quy ước của tôi là: extension chỉ cho tiện ích thuần như format, mapping, không có side effect như gọi DB hay HTTP, vì những thứ đó cần inject và mock được; đặt extension dùng chung ở một module rõ ràng có tài liệu; tên phải nói rõ hành vi; không trùng tên với member hay với extension khác. Với DSL tôi dùng @DslMarker để tránh gọi nhầm hàm của scope ngoài, và hạn chế operator overloading hay infix tự chế. Detekt và review checklist giúp giữ quy ước này. Tôi cũng khuyến khích đặt extension cạnh domain mà nó phục vụ thay vì gom hết vào một file utils khổng lồ, và yêu cầu người viết giải thích vì sao extension được chọn thay cho member của chính class. Nếu review phải mở ba file mới hiểu một lời gọi, đó là dấu hiệu trừu tượng hóa đang đi quá xa và nên quay lại thiết kế API tường minh hơn."

> Senior tip: nếu một extension cần mock, transaction hoặc cấu hình môi trường, nó không còn là extension — hãy biến nó thành bean. Quy tắc này giữ code dễ test và tránh tranh chấp tên khi nâng cấp thư viện.`,
  follow: ['Chuyện gì xảy ra nếu thư viện thêm member trùng tên extension?', '{{@DslMarker}} ngăn lỗi gì trong DSL lồng nhau?', 'Vì sao extension có side effect khó test hơn service?'],
  tags: ['extension functions', 'DSL', 'API design', 'readability']
},
{
  id: 'kotlin-017', topic: 'kotlin', level: 'senior',
  q: 'Bạn chọn {{Flow}} hay {{Flux}}/{{Mono}} cho pipeline streaming? So sánh backpressure, context propagation, interop và trường hợp nên giữ nguyên Reactor.',
  a: `**Tóm tắt:** {{Flow}} và {{Flux}}/{{Mono}} đều là stream lazy có backpressure, nhưng Flow dựa trên suspend và structured concurrency, còn Reactor dựa trên Reactive Streams với scheduler và {{Context}} riêng. Chọn theo stack end-to-end (WebFlux/R2DBC hay coroutine/JDBC), bridge ở adapter và đừng trộn context một cách ngầm hiểu.

### Mô hình chạy
{{flow}} builder với {{emit}} là cold: mỗi collector chạy lại nguồn. {{emit}} là suspend nên producer tự bị chặn khi consumer chậm — backpressure bằng suspension. Mặc định pipeline chạy tuần tự trong coroutine của collector; {{flowOn}} đổi dispatcher cho phía upstream, {{buffer}}/{{conflate}} tách tốc độ, {{collectLatest}} hủy xử lý cũ khi có phần tử mới.

{{Flux}}/{{Mono}} implement Reactive Streams: consumer request(n), operator trả demand; {{subscribeOn}} đặt nguồn, {{publishOn}} đổi scheduler cho downstream. Reactor có {{Context}} bất biến, {{Sinks}} cho hot stream, {{share}}/{{replay}}/{{cache}} để chia sẻ.

Cả hai đều cold mặc định; collect/subscribe nhiều lần sẽ chạy lại nguồn nếu không share.

~~~kotlin
fun prices(id: String): Flow<Price> = flow {
    while (true) {
        emit(client.fetch(id))   // suspend -> backpressure tự nhiên
        delay(1_000)
    }
}

@GetMapping("/prices/{id}", produces = [MediaType.TEXT_EVENT_STREAM_VALUE])
fun stream(@PathVariable id: String): Flow<Price> = service.prices(id)
~~~

### Backpressure và lỗi
- Flow: {{buffer(capacity)}}, {{conflate}}, {{collectLatest}}; buffer vô hạn chỉ che triệu chứng và có thể OOM.
- Reactor: {{onBackpressureBuffer}}/{{onBackpressureDrop}}/{{onBackpressureLatest}}, {{limitRate}}, {{flatMap}} có tham số concurrency (mặc định 256) — đặt tường minh theo downstream.
- Flow dùng {{catch}} cho upstream; lỗi ở downstream không được catch bởi operator đó. Reactor dùng {{onErrorResume}}, {{retryWhen}}, {{timeout}}.
- Cancellation: Flow hủy theo scope; Reactor hủy qua {{Disposable}}/subscription. Cả hai đều không tự rollback side effect.

### Context và interop
{{kotlinx-coroutines-reactive}}/{{kotlinx-coroutines-reactor}} cung cấp {{Flow.asFlux()}}, {{Publisher.asFlow()}}, {{awaitSingle()}}, {{awaitFirst()}} và {{ReactorContext}} để bridge context. Bridge không tự đồng bộ mọi {{ThreadLocal}}; MDC, security, tenant phải xử lý riêng.

Trong WebFlux, trả {{Flow}} từ controller được adapt sang {{Flux}}. Spring MVC (từ 5.3) cũng chấp nhận {{Flow}} làm kiểu trả về thông qua cơ chế reactive adapter (cần {{kotlinx-coroutines-reactor}} trên classpath) và stream kết quả bằng servlet async; tuy vậy mỗi kết nối streaming vẫn giữ tài nguyên servlet, nên với rất nhiều client SSE đồng thời WebFlux phù hợp hơn.

### Chọn cái nào
| Bối cảnh | Lựa chọn |
|---|---|
| WebFlux + R2DBC + WebClient | Reactor |
| Service Kotlin thuần, JDBC, suspend | Flow |
| Kafka | reactor-kafka hoặc consumer loop có kiểm soát |
| Cần backpressure phức tạp, hot stream | Reactor/Sinks |

Đừng convert qua lại nhiều lần trong hot path; chọn biên (adapter) và giữ một mô hình xuyên suốt.

### Pitfall
- Blocking trong {{map}} của Flow hoặc trên event loop của Reactor.
- Dùng {{GlobalScope}}/{{Sinks}} không lifecycle, gây leak.
- Test: {{runTest}} + Turbine cho Flow, {{StepVerifier}} + {{reactor-test}} cho Reactor; nhớ virtual time.
- Flow vô hạn không có cancellation sẽ treo test; luôn đặt timeout.

### Ví dụ đời thực
Một dịch vụ giá cổ phiếu real-time dùng {{Flow}} phát giá mỗi giây cho 5.000 client qua SSE. Ban đầu dùng {{buffer(1000)}} để backpressure; khi một client mobile chậm (mạng 3G), buffer đầy → producer bị chặn → tất cả client khác cũng chậm, p99 từ 200ms lên 12 giây. Điều tra: buffer vô hạn che triệu chứng; metric độ đầy buffer (họ tự thêm bằng Micrometer, không phải metric mặc định của Flow) hiển thị buffer đã đầy 1000 phần tử. Cách sửa: chuyển sang {{conflate}} cho client chậm (chỉ lấy giá mới nhất), giữ {{buffer(100)}} cho client nhanh; thêm {{collectLatest}} cho UI dashboard. Kết quả: p99 quay về 300ms, client 3G vẫn nhận giá gần nhất, không làm chậm toàn bộ hệ thống. Thử Reactor {{onBackpressureDrop}} cho so sánh: hành vi tương tự nhưng code bridge context (MDC, security) phức tạp hơn, team chọn Flow vì codebase chủ yếu suspend/JDBC.

### Trả lời mẫu khi phỏng vấn
"Flow và Reactor đều có backpressure nhưng cơ chế khác: Flow dùng suspend (collect chậm thì emit chậm), Reactor dùng request(n). Tôi chọn theo stack end-to-end: WebFlux/R2DBC/WebClient thì Reactor; service Kotlin suspend/JDBC thì Flow. Bridge ở adapter bằng asFlow/asFlux, không trộn nhiều lần. Backpressure Flow điều khiển bằng buffer/conflate/collectLatest; Reactor dùng onBackpressureBuffer/Drop. Context propagation (MDC, security) phải xử lý tường minh ở bridge. Đo bằng load test thật, theo dõi lag consumer. Với Flow, tôi chú ý emit là suspend nên consumer chậm sẽ kéo producer chậm theo, còn buffer chỉ tách tốc độ trong giới hạn chứ không giải quyết gốc rễ khi downstream quá tải kéo dài. Với Reactor, tôi phải khai báo rõ request và concurrency của flatMap, tránh tạo thêm subscribe ở giữa pipeline. Khi bridge, tôi kiểm thử riêng propagation của MDC, security context và tenant vì các cơ chế này không tự đồng bộ giữa thread và coroutine. Cuối cùng tôi đo qua load test với client chậm giả lập, xem độ trễ, mức đầy buffer và tỷ lệ drop, rồi mới chốt cấu hình cho production."

> Senior tip: đừng chọn Flow chỉ vì đang viết Kotlin. Nếu hệ sinh thái là WebFlux/R2DBC, Reactor cho bạn backpressure và tooling đồng bộ hơn; nếu team chủ yếu viết suspend service và JDBC, Flow dễ đọc hơn. Đo bằng load test thật và theo dõi lag của consumer.`,
  follow: ['{{flowOn}} ảnh hưởng phần nào của pipeline?', 'Bạn bridge Reactor Context và CoroutineContext thế nào?', 'Vì sao Flow vô hạn có thể treo test?'],
  tags: ['Flow', 'Reactor', 'backpressure', 'WebFlux']
},
{
  id: 'kotlin-018', topic: 'kotlin', level: 'lead',
  q: 'Bạn chuyển dần một hệ Spring Boot nhiều module từ Java sang Kotlin. Những điểm kỹ thuật nào trong build, annotation processing và biên API quyết định thành bại?',
  a: `**Tóm tắt:** Chuyển dần theo module/bounded context, giữ biên Java rõ ràng và ưu tiên module mới hoặc ít thay đổi. Phần khó không phải cú pháp Kotlin mà là build nhiều ngôn ngữ, annotation processing (kapt/KSP), proxy của Spring/JPA, nullability ở biên và binary compatibility của API công khai.

### Chiến lược module
- Chọn module lá hoặc module mới ít coupling; tránh vòng phụ thuộc Java ↔ Kotlin giữa các module.
- Trong cùng module, Kotlin compiler chạy trước và đọc được Java source; javac chạy sau, thấy class Kotlin. Java source do annotation processor sinh ra không tự xuất hiện cho Kotlin ở cùng vòng.
- Giữ package/API biên ổn định; expose facade Java-friendly nếu consumer là Java.
- Không rewrite service đang ổn chỉ để tăng tỷ lệ Kotlin; chọn theo mức độ thay đổi thực tế.

### Build và annotation processing
- kapt chạy Java annotation processor, sinh stub, làm chậm build và phá incremental; cần cho processor chưa hỗ trợ KSP.
- KSP nhanh hơn và Kotlin-first nhưng chỉ dùng được với processor hỗ trợ; kiểm tra MapStruct, Hibernate metamodel, Dagger/Hilt trước khi chuyển.
- Spring đọc tên tham số qua ParameterNameDiscoverer; Kotlin không sinh tên tham số vào bytecode theo mặc định (khác Java với {{-parameters}}). Bật {{javaParameters = true}} (Spring Boot Gradle plugin tự bật) để Kotlin đưa tên tham số vào bytecode, tránh lỗi bind {{@PathVariable}}/{{@RequestParam}} thiếu tên.
- Cấu hình {{kotlin("plugin.spring")}}, {{kotlin("plugin.jpa")}}, all-open/no-arg; kiểm tra version plugin khớp compiler.
- {{jvm-default}} phải nhất quán giữa các module; thay đổi nó ảnh hưởng interface default method khi Java gọi.
- Pin Kotlin stdlib, dùng BOM, đo build time trước/sau; kapt thường là chi phí lớn nhất.

### API biên Java ↔ Kotlin
- Tránh đưa default argument, suspend, inline/value class vào API public cho Java nếu không có bridge; Java không thấy default argument trừ {{@JvmOverloads}}.
- Dùng {{@JvmStatic}}, {{@JvmName}}, {{@Throws}} khi cần; checked exception của Java không tự xuất hiện trong Kotlin.
- Gắn {{@NullMarked}}/JSpecify cho package Java; nếu compiler Kotlin của bạn hỗ trợ JSpecify thì nullability được hiểu đúng, còn không vẫn là platform type — kiểm tra phiên bản.
- Kotlin {{List}} là read-only view, không đảm bảo immutable khi sang Java; đừng chia sẻ collection mutable qua biên.
- Giữ DTO/API trong module riêng nếu cả hai ngôn ngữ cùng dùng.

### Spring/JPA và test
- Entity cần open/no-arg đúng cách; {{@Transactional}} trên class final hoặc self-invocation vẫn bị bypass.
- Jackson cần Kotlin module; kiểm tra {{ObjectMapper}} tự tạo.
- Test integration thật cho proxy, rollback, lazy loading và serialization; đừng chỉ test gọi trực tiếp class.
- MockK hiểu Kotlin tốt hơn (final class, {{suspend}}, object, extension); Mockito 5 mock được final class nhờ inline mock maker nhưng kém tự nhiên với suspend. Dùng {{runTest}} thay {{runBlocking}} trong test coroutine.
- Đo APM/agent có hỗ trợ coroutine context không trước khi rollout.

### Vận hành và đội ngũ
- Coding convention, ktlint/detekt, review checklist cho interop; tránh "Kotlin viết như Java" và DSL quá thông minh.
- Pair programming, owner cho build plugin, tài liệu rollback.
- Đo lead time, defect escape, build time, p95; không đo bằng số dòng.
- Giữ khả năng quay lại: module mới có thể revert mà không ảnh hưởng module cũ.

### Pitfall
- Big-bang rewrite. Chạy cả kapt và KSP trong cùng module là được phép (thường gặp khi đang chuyển dần), nhưng nhân thời gian build và dễ nhầm processor nào sinh code nào; hãy có kế hoạch bỏ kapt.
- Quên {{javaParameters}} hoặc Kotlin module → lỗi runtime chỉ xuất hiện ở môi trường thật.
- Nâng Kotlin compiler nhưng quên plugin Spring/JPA; proxy và no-arg hỏng.
- Public API Kotlin đổi signature ngầm khi thêm default parameter hoặc đổi nullability.

### Ví dụ đời thực
Một hệ thống e-commerce 12 module Java Spring Boot 2.7 quyết định chuyển sang Kotlin 1.9 + Spring Boot 3.2. Phase 1: chuyển module {{notification}} (module lá, ít coupling) làm pilot. Build time tăng 45% do kapt (MapStruct, Hibernate metamodel). Chuyển sang KSP cho MapStruct, Hibernate metamodel vẫn dùng kapt → build time giảm còn +15%. Phase 2: chuyển module {{order}} (core domain). Vấn đề: entity JPA Kotlin không open → lazy loading ném {{LazyInitializationException}}; quên {{javaParameters=true}} → {{@PathVariable}} không có tên tham số để bind khi xử lý request. Thêm {{allOpen}} cho {{jakarta.persistence.Entity}}, bật {{javaParameters}}, viết integration test proxy/rollback. Phase 3: module {{payment}} mới viết Kotlin, DTO dùng value class cho id/tiền tệ; API public giữ DTO Java-friendly (record), domain dùng value class. Kết quả 6 tháng: 3 module Kotlin chạy ổn, build time +12%, NPE production giảm 80%, lead time feature mới giảm 20%. Không chuyển module {{user}} (legacy, sắp sunset).

### Trả lời mẫu khi phỏng vấn
"Chuyển dần không phải big-bang. Tôi chọn module lá hoặc mới ít coupling làm pilot, đo build time, defect, lead time. Build multi-language: kapt chậm, ưu tiên KSP, pin plugin version khớp compiler. API biên: tránh default argument, suspend, value class trong public API cho Java; dùng @JvmStatic/@JvmName/@JvmOverloads, gắn JSpecify/@NullMarked. Entity JPA cần all-open/no-arg, javaParameters=true cho @PathVariable. Test integration thật cho proxy, rollback, lazy loading. Vận hành: ktlint/detekt, pair programming, owner build plugin, kế hoạch rollback. Thành công đo bằng defect escape, lead time, build time — không phải LOC. Về build, tôi pin phiên bản Kotlin và plugin, bật cảnh báo khi kapt còn sót processor nào, và đo thời gian build sạch lẫn incremental vì kapt thường là điểm nghẽn âm thầm. Tôi cũng giữ các module chưa chuyển có thể gọi module Kotlin qua facade Java-friendly, để rollback chỉ là quay lại artifact cũ chứ không phải gỡ dependency dây chuyền. Mỗi đợt chuyển xong đều có báo cáo ngắn so với baseline, gồm build time, số lỗi runtime mới và thời gian đưa tính năng lên production."

> Senior tip: hãy chọn một bounded context có API rõ, chuyển nó cùng test và observability, rồi so sánh số liệu với baseline trước khi mở rộng. Đầu tư sớm vào build/annotation processing và quy ước biên Java sẽ rẻ hơn nhiều so với sửa lỗi proxy/deserialization rải rác về sau.`,
  follow: ['Vì sao Java source do annotation processor sinh ra khó thấy từ Kotlin trong cùng vòng?', 'Bạn chọn kapt hay KSP dựa trên tiêu chí nào?', 'Những construct Kotlin nào không nên xuất hiện trong API public cho Java?'],
  tags: ['migration', 'Gradle', 'kapt', 'KSP', 'Java interop']
},
{
  id: 'kotlin-019',
  topic: 'kotlin',
  level: 'senior',
  q: 'Trong Spring Boot 3, coroutine Kotlin và Virtual Thread Java cùng hứa hẹn "code đồng bộ, throughput cao" — bạn chọn cái nào, khi nào?',
  a: `**Tóm tắt:** Trong Spring Boot 3, cả luồng ảo Java (Virtual Thread, Java 21) và coroutine Kotlin đều hứa hẹn viết mã đồng bộ nhưng xử lý nhiều tác vụ cùng lúc. Virtual Thread là cơ chế cấp JVM dùng cho mọi ngôn ngữ trên JVM, phù hợp khi giữ mã Java blocking và mở rộng số luồng. Coroutine là trừu tượng hóa cấp ngôn ngữ Kotlin, phù hợp khi codebase viết Kotlin và cần structured concurrency, hủy tác vụ (cancellation), kết hợp các lời gọi bất đồng bộ. Chọn theo stack và nhu cầu, không theo con số hiệu năng đơn lẻ.

### 1. Hai khái niệm khác nhau
- Virtual Thread (JEP 444): luồng thật của JVM nhưng rẻ như coroutine, gắn (mount) và tháo (unmount) khỏi luồng chở (carrier thread). Mã vẫn là blocking I/O thông thường như Thread.sleep, InputStream.read. Bạn không cần đổi cách viết mã, chỉ cần cấu hình JVM/Spring.
- Coroutine: hàm chờ (suspend function), compiler sinh ra máy trạng thái, không chiếm luồng khi chờ; cần runtime kotlinx-coroutines. Bạn viết mã trông đồng bộ nhưng thực ra coroutine nhường luồng tại mỗi điểm chờ.

### 2. Khi nào chọn Virtual Thread
- Codebase chủ yếu Java, hoặc Kotlin nhưng gọi API blocking như JDBC, RestTemplate, các thư viện cũ chỉ có API blocking.
- Muốn bật nhanh bằng spring.threads.virtual.enabled=true mà không đổi mã.
- Cần tương thích với công cụ observability, agent, profiler chạy trên luồng JVM thường.

### 3. Khi nào chọn coroutine
- Codebase Kotlin, muốn suspend, Flow, structured concurrency, hủy tác vụ tự động khi yêu cầu hủy.
- Cần kết hợp nhiều lời gọi bất đồng bộ (async/await) và truyền hủy tác vụ xuống các lời gọi con.
- Cần kết nối Reactor (coroutine có cầu nối với Reactor qua kotlinx-coroutines-reactor).

### 4. Bảng trade-off
| Tiêu chí | Virtual Thread | Coroutine |
|---|---|---|
| Ngôn ngữ | Java và Kotlin | Kotlin |
| Phong cách mã | blocking | suspend |
| Hủy tác vụ | thủ công | có cấu trúc tự động |
| Kết hợp bất đồng bộ | CompletableFuture | async/await, Flow |
| Thư viện | API blocking ổn | cần API nhận thức suspend |

### 5. Ví dụ Spring Boot 3
~~~kotlin
@GetMapping("/orders/{id}")
suspend fun get(@PathVariable id: Long): OrderDto =
    withContext(Dispatchers.IO) {
        service.load(id)
    }
~~~

{{withContext(Dispatchers.IO)}} chỉ bọc phần blocking truy cập cơ sở dữ liệu, không block toàn bộ luồng xử lý. Với Virtual Thread, bạn không cần {{withContext}} này, nhưng vẫn bị giới hạn bởi pool kết nối cơ sở dữ liệu.

### 6. Lỗi hay gặp
- Virtual Thread kết hợp synchronized có thể ghim luồng chở (pin carrier thread) trên JDK 21–23, làm mất lợi ích; hãy dùng ReentrantLock thay vì synchronized khi cần (từ JDK 24, JEP 491 đã bỏ pinning do synchronized).
- Coroutine gọi mã blocking trực tiếp sẽ chiếm luồng dispatcher; hãy dùng withContext(Dispatchers.IO) cho phần blocking.
- Trộn cả hai trong cùng một yêu cầu làm ngữ cảnh khó theo dõi và debug.
- Virtual Thread không làm cho cơ sở dữ liệu nhanh hơn; pool kết nối và giới hạn downstream vẫn là nút thắt.

### Ví dụ đời thực
Một API gateway Spring Boot 3.2 chuyển từ Tomcat thread pool (200 threads) sang Virtual Thread ({{spring.threads.virtual.enabled=true}}) để xử lý 10.000 RPS burst. Trước khi chuyển: p99 800ms, thread count 200, CPU 60%, nhiều request chờ thread. Sau khi bật Virtual Thread: p99 120ms, thread count 15.000 virtual threads nhưng carrier threads chỉ 48 (số core), CPU 35%. Tuy nhiên, một endpoint gọi stored procedure MySQL có {{synchronized}} quanh connection → pin carrier thread. Dưới tải 5.000 RPS, carrier thread bị cạn, p99 nhảy lên 5 giây. Điều tra: thread dump thấy {{RUNNABLE}} trong {{synchronized}} block, JFR ghi nhận {{jdk.VirtualThreadPinned}}. Cách sửa: thay {{synchronized}} bằng {{ReentrantLock}}, connection pool HikariCP tăng từ 20 lên 50. Kết quả: p99 ổn định 150ms, throughput 12.000 RPS, không cần thêm server. So sánh: nếu viết coroutine suspend + WebClient/R2DBC cũng đạt tương tự nhưng phải rewrite 15 endpoint; Virtual Thread chỉ đổi config + fix pinning.

### Trả lời mẫu khi phỏng vấn
"Virtual Thread là thread thật của JVM nhưng rẻ, gắn/tháo khỏi carrier thread; code vẫn blocking quen thuộc, bật bằng config Spring Boot 3.2+. Coroutine là trừu tượng Kotlin, cần suspend function, structured concurrency, cancellation tự động. Tôi chọn Virtual Thread khi codebase nhiều Java, dùng JDBC/RestTemplate, muốn bật nhanh không đổi logic. Chọn coroutine khi codebase Kotlin, cần async/await, Flow, cancellation tự động. Cảnh báo: Virtual Thread + synchronized gây pin carrier thread (JDK 21-23), phải dùng ReentrantLock. Cả hai đều không làm DB nhanh hơn — pool connection vẫn là nút thắt. Đo p99, carrier thread count, connection wait thực tế. Tôi cũng phân biệt rõ mục tiêu: virtual thread giải quyết chi phí mỗi luồng chờ blocking, còn coroutine còn cho khả năng hủy có cấu trúc và kết hợp các lời gọi bất đồng bộ trong cùng một scope. Nếu chỉ cần nhân số request chờ JDBC mà không muốn thay đổi mô hình lập trình của đội, virtual thread thường ít rủi ro hơn. Ngược lại, nếu luồng nghiệp vụ gồm nhiều lời gọi song song và phải hủy toàn bộ khi client ngắt kết nối, coroutine mô tả điều đó trực tiếp hơn và dễ kiểm thử cancellation hơn."

> Senior tip: bắt đầu với Virtual Thread nếu team còn viết Java nhiều; chuyển sang coroutine khi cần hủy tác vụ, kết hợp bất đồng bộ và codebase đã dùng Kotlin. Đo p99 và số luồng thực tế trước khi quyết định, không chỉ tin vào benchmark đơn lẻ.`,
  follow: ['Bạn đo pinning của Virtual Thread bằng cách nào?', 'withContext(Dispatchers.IO) khác gì Virtual Thread về tài nguyên?', 'Khi nào coroutine không đáng công migrate?'],
  tags: ['kotlin', 'coroutine', 'virtual-thread', 'spring-boot']
},
{
  id: 'kotlin-020',
  topic: 'kotlin',
  level: 'senior',
  q: 'Structured concurrency và cancellation trong coroutine Kotlin: coroutineScope, supervisorScope khác nhau thế nào, và vì sao cancellation cooperative?',
  a: `**Tóm tắt:** Structured concurrency (đồng thời có cấu trúc — mọi coroutine con đều gắn vào một scope cha có vòng đời rõ ràng) đảm bảo coroutine con không bao giờ bị rò rỉ: cha chờ con hoàn tất, hủy cha thì hủy toàn bộ cây con. coroutineScope hủy toàn bộ khi một con lỗi; supervisorScope để con lỗi độc lập. Hủy tác vụ là cooperative (phải hợp tác): coroutine chỉ dừng khi mã tự kiểm tra isActive hoặc gọi một hàm chờ (suspend function), nên việc đặt cờ hủy thôi chưa đủ.

### 1. Vấn đề coroutine "rò rỉ"
Nếu khởi chạy coroutine mà không gắn vào scope có vòng đời rõ, khi yêu cầu xong coroutine vẫn chạy → rò rỉ tài nguyên, khó debug. Mỗi coroutine phải thuộc một scope; scope cha chờ tất cả con, hủy scope cha thì hủy toàn bộ cây dưới nó. Ví dụ launch trong controller không gắn vào lifecycle của request sẽ tiếp tục chạy sau khi response đã trả về.

### 2. coroutineScope vs supervisorScope
- coroutineScope: nếu một con ném lỗi, hủy các con khác và truyền lỗi ra ngoài. Phù hợp khi tất cả nhánh phải thành công, ví dụ tổng hợp dữ liệu từ nhiều dịch vụ.
- supervisorScope: lỗi của một con không ảnh hưởng các con khác; lỗi lan qua Job của chính con đó. Phù hợp khi một thành phần lỗi không được làm hỏng toàn bộ trang, ví dụ dashboard nhiều widget độc lập.

Ví dụ:
~~~kotlin
suspend fun fetchAll() = coroutineScope {
    val a = async { fetchA() }
    val b = async { fetchB() }
    a.await() + b.await() // nếu a lỗi, b bị hủy
}
~~~

Nếu đổi thành supervisorScope, lỗi của fetchA không hủy fetchB, và lỗi chỉ ném ra khi bạn await Deferred của chính nhánh đó.

### 3. Hủy tác vụ là cooperative
Gọi job.cancel() chỉ đánh dấu cờ đã hủy; coroutine chỉ dừng khi gặp điểm chờ (suspend point) hoặc kiểm tra isActive. Vòng lặp xử lý CPU nặng phải tự gọi ensureActive(). Không bắt CancellationException rồi trả kết quả bình thường, điều đó phá vỡ structured concurrency và khiến yêu cầu bị hủy vẫn tiếp tục ghi dữ liệu.

Ví dụ kiểm tra trong vòng lặp:
~~~kotlin
while (items.hasNext()) {
    ensureActive() // ném CancellationException nếu bị hủy
    process(items.next())
}
~~~

### 4. Lỗi hay gặp
- Bỏ qua CancellationException → coroutine không dừng khi được yêu cầu.
- Dùng GlobalScope → mất structured concurrency, coroutine sống độc lập.
- Gọi mã blocking trực tiếp trong coroutine → không phản hồi hủy tác vụ.
- Dùng runBlocking trong controller hoặc filter → chiếm luồng và dễ gây hunger luồng.

### Ví dụ đời thực
Một dashboard bán hàng gọi 4 API nội bộ song song bằng {{coroutineScope}} + {{async}}. Một ngày, API {{inventory}} chậm từ 100ms lên 8 giây do deadlock DB. Vì dùng {{coroutineScope}}, lỗi của {{inventory}} làm hủy 3 nhánh còn lại ({{orders}}, {{customers}}, {{promotions}}); dashboard trả 500 thay vì hiển thị dữ liệu có sẵn. Điều tra: {{coroutineScope}} hủy toàn bộ cây khi một con lỗi — đúng thiết kế nhưng không phù hợp dashboard widget độc lập. Cách sửa: đổi sang {{supervisorScope}}, mỗi widget lỗi độc lập; bọc {{await}} của từng {{async}} bằng try/catch (nhưng phải ném tiếp {{CancellationException}}) để graceful degradation. Đồng thời đặt bulkhead {{Semaphore(20)}} cho DB inventory, timeout 3 giây. Kết quả: khi inventory chậm, 3 widget khác vẫn load <500ms, inventory widget hiển thị "Tạm thời không có dữ liệu", không 500. Thêm test hủy scope cha kiểm tra resource cleanup.

### Trả lời mẫu khi phỏng vấn
"Tôi dùng structured concurrency để đảm bảo coroutine con không rò rỉ: cha chờ con hoàn tất và hủy cha sẽ hủy toàn bộ cây con. coroutineScope phù hợp khi mọi nhánh phải thành công — một con lỗi thì hủy các con khác. supervisorScope phù hợp khi các con độc lập, ví dụ widget trên dashboard. Hủy tác vụ trong Kotlin là cooperative: job.cancel() chỉ đặt cờ, coroutine dừng ở điểm chờ tiếp theo, nên mã CPU-heavy phải kiểm tra isActive. Tôi không dùng GlobalScope và không bắt CancellationException lầm thành lỗi thông thường. Khi viết code chạy lâu, tôi đặt ensureActive ở đầu mỗi vòng lặp và sau mỗi lần await dài, đồng thời không nuốt CancellationException trong catch khối vì như vậy cha không hủy được nữa. Với blocking I/O tôi bọc bằng withContext(Dispatchers.IO) và chấp nhận nó không dừng giữa chừng, nên timeout và bulkhead ở tầng ngoài mới là lớp bảo vệ thật. Tôi cũng viết test hủy scope cha rồi kiểm tra resource như connection và subscription được đóng, thay vì chỉ khẳng định job đã cancel."

> Senior tip: coi hủy tác vụ như một hợp đồng — mọi hàm chờ nên phản hồi hủy tác vụ; hãy kiểm thử bằng cách hủy Job và kiểm tra tài nguyên được dọn dẹp.`,
  follow: ['ensureActive() đặt ở đâu trong vòng lặp CPU-heavy?', 'CancellationException có nên catch không?', 'Làm sao propagate cancellation sang blocking I/O?'],
  tags: ['kotlin', 'coroutine', 'cancellation', 'structured-concurrency']
},
{
  id: 'kotlin-021',
  topic: 'kotlin',
  level: 'mid',
  q: 'Null safety khi gọi code Java từ Kotlin: platform type là gì, và vì sao NPE vẫn có thể xảy ra?',
  a: `**Tóm tắt:** Khi gọi mã Java từ Kotlin, kiểu trả về của Java nếu không có chú thích nullability (thông tin cho biết giá trị có được phép null hay không) trở thành kiểu nền tảng (platform type, ví dụ {{String!}}), Kotlin không biết giá trị đó null hay không-null, nên compiler không bắt buộc kiểm tra. NPE (NullPointerException — lỗi truy cập null lúc chạy) vẫn xảy ra nếu Java trả null và mã Kotlin tham chiếu mà không kiểm tra. Ở ranh giới, hãy coi mọi giá trị từ Java là có thể null cho đến khi có chú thích đáng tin cậy, và chuyển sang kiểu Kotlin rõ ràng.

### 1. Kiểu nền tảng là gì
- Phương thức Java String getName() được Kotlin thấy là String! (có dấu than).
- Compiler cho phép gọi cả cách dùng nullable lẫn non-null trên kiểu này, không đưa ra cảnh báo.
- Chú thích {{@Nullable}}/{{@NotNull}} (JSR-305, JetBrains, Android, v.v.) có thể giúp Kotlin suy luận nullability, nhưng mức hỗ trợ phụ thuộc cấu hình trình biên dịch (ví dụ {{-Xjsr305}}) và phiên bản; JSpecify ({{org.jspecify.annotations}}) là hướng chuẩn hóa mới hơn — hãy kiểm tra phiên bản Kotlin, cấu hình và chú thích thực tế trong dự án.

### 2. Vì sao NPE vẫn xảy ra
- Mã Java trả null bất ngờ, ví dụ Map.get trả null khi khóa không có.
- Kotlin tin là non-null và gọi phương thức → NPE tại thời điểm chạy.
- Generic Java như List<String> có thể chứa phần tử null nếu không có chú thích type-use đáng tin cậy.

### 3. Cách phòng ngừa
- Thêm chú thích nullability vào mã Java (Spring thường dùng @Nullable/@NotNull).
- Ở ranh giới Kotlin, coi kiểu nền tảng là nullable và kiểm tra.
- Dùng Objects.requireNonNull hoặc requireNotNull ở ranh giới để fail fast rõ ràng.

Ví dụ:
~~~kotlin
val name: String? = javaObj.name // an toàn, coi là có thể null
val upper = name?.uppercase() // chỉ viết hoa khi khác null
val required = requireNotNull(javaObj.name) // thất bại ngay với thông báo rõ ràng
~~~

### 4. Những điều cần tránh
- Ép kiểu nền tảng sang non-null bằng !! → NPE nếu Java trả null.
- Bộ sưu tập từ Java có thể bị thay đổi và chứa phần tử null.
- Chú thích không được lan truyền qua reflection hay generic.
- Đừng để kiểu nền tảng lan sâu vào miền nghiệp vụ (domain); hãy chuyển ngay ở adapter.

### Ví dụ đời thực
Một hệ thống đặt hàng (Spring Boot 3, Kotlin 1.9) gọi thư viện Java nội bộ {{LegacyCustomerClient.getCustomerCode(orderId)}} để lấy mã khách hàng. DTO Kotlin ban đầu khai báo {{val customerCode: String}} (non-null), nhưng thư viện Java không có chú thích nullability nên Kotlin thấy {{String!}} (platform type — kiểu nền tảng, compiler không biết null hay không).
- **Triệu chứng:** sau 2 tuần chạy production, từ 14:05 đến 14:40 có 35 lỗi {{NullPointerException}} tại bước tính điểm tích lũy, tỷ lệ thất bại API {{POST /checkout}} tăng từ 0,1% lên 4,7% (khoảng 1.260 đơn/giờ bị ảnh hưởng trong khung cao điểm). Dashboard doanh thu theo giờ giảm khoảng 15% so với cùng khung giờ hôm trước.
- **Điều tra:** tìm log theo {{requestId}} trong hệ thống log tập trung (ELK) thấy stack trace {{NullPointerException}} tại {{LoyaltyService.kt:58}} khi gọi {{customerCode.trim()}}. Kiểm tra metric http_server_requests_seconds_count với label status="500" (Micrometer/Prometheus) xác nhận đỉnh lỗi trùng thời điểm. Tái hiện với dữ liệu đơn "khách lẻ" (guest checkout) cho thấy {{LegacyCustomerClient.getCustomerCode}} trả {{null}} khi không có tài khoản.
- **Nguyên nhân gốc:** mã Kotlin tin platform type là non-null và gọi phương thức trên {{customerCode}}; thư viện Java trả {{null}} cho trường hợp khách lẻ — compiler Kotlin không cảnh báo vì thiếu chú thích {{@Nullable}}/{{@NotNull}}.
- **Cách xử lý:** (1) đổi DTO thành {{val customerCode: String?}}; (2) tại adapter biên giới, chuẩn hóa:
~~~kotlin
val code = legacy.getCustomerCode(orderId)?.trim()?.takeIf { it.isNotEmpty() }
~~~
(3) logic tích điểm nhận {{String?}} và bỏ qua khi {{null}} (hiển thị "Khách lẻ"); (4) bổ sung chú thích {{@Nullable}} phía Java và contract test với fixture "guest checkout".
- **Kết quả đo được:** sau khi triển khai, lỗi NPE liên quan {{customerCode}} giảm về 0 trong 14 ngày theo dõi, tỷ lệ 500 của {{/checkout}} trở lại 0,1%, và không còn cảnh báo bất thường trên dashboard doanh thu theo giờ.

### Trả lời mẫu khi phỏng vấn
"Kiểu nền tảng là cách Kotlin xử lý kiểu Java không có thông tin nullability, ví dụ String!; compiler không biết null hay không-null nên không bắt buộc kiểm tra. Nếu Java trả null và Kotlin tham chiếu, NPE xảy ra tại runtime. Tôi xử lý bằng cách coi mọi giá trị từ Java là nullable ở ranh giới, thêm chú thích nullability vào mã Java, và dùng requireNotNull hoặc toán tử an toàn ?. để chuyển sang kiểu Kotlin rõ ràng. Tôi tránh !! trừ khi invariant đã được chứng minh và lỗi phải fail fast. Trong dự án thực tế, tôi từng gặp NPE do platform type từ thư viện SDK thanh toán Java không có annotation; sau khi bọc adapter và bật -Xjsr305=strict, lỗi biến mất hoàn toàn. Tôi cũng viết integration test để kiểm tra trường hợp Java trả null và phần tử null trong collection ở ranh giới, và chỉ log requestId chứ không log dữ liệu nhạy cảm khi xử lý platform type."

> Senior tip: coi mọi giá trị từ Java là nullable cho đến khi có chú thích; viết lớp adapter ở ranh giới để chuyển sang kiểu Kotlin rõ ràng, ghi log có định danh yêu cầu nhưng không ghi dữ liệu nhạy cảm.`,
  follow: ['JSR-305 annotation có bị Kotlin honour mặc định không?', 'Làm sao enforce nullability ở biên Java?', 'Map.get trong Java trả platform type, xử lý thế nào?'],
  tags: ['kotlin', 'null-safety', 'platform-type', 'java-interop']
},
{
  id: 'kotlin-022',
  topic: 'kotlin',
  level: 'senior',
  q: 'Data class Kotlin vs Java record trong JPA/Hibernate: bạn chọn cái nào và vì sao entity thường không nên là data class?',
  a: `**Tóm tắt:** Data class Kotlin sinh equals, hashCode, toString, copy dựa trên tất cả property trong constructor chính; Java record tương tự nhưng bất biến. Entity JPA cần mutable, identity theo id, và có thể tạo proxy cho lazy loading, nên cả hai đều không phù hợp làm entity. Dùng class thường với var và equals theo id (hoặc identity mặc định). Data class và record phù hợp cho DTO, giá trị, read model.

### 1. Data class Kotlin
- Sinh constructor, getter, setter (nếu var), equals, hashCode, toString, copy.
- equals/hashCode dùng mọi property → vấn đề với liên kết lazy và proxy.
- copy() là shallow copy: đối tượng mutable bên trong vẫn dùng chung tham chiếu.

### 2. Java record
- Bất biến theo thiết kế, accessor tên thành phần (không có getter JavaBean mặc định), record là final.
- Không có setter nên Hibernate khó khởi tạo (cần constructor không tham số và truy cập trường); không phù hợp entity.

### 3. Vì sao entity không nên là data class
- Lazy loading: equals/hashCode chạm liên kết có thể gây N+1 hoặc LazyInitializationException.
- Proxy: Hibernate tạo subclass proxy cho lazy loading; data class final theo mặc định không thể được subclass (cần open hoặc plugin all-open).
- Identity: entity nhận biết qua id, không phải toàn bộ trạng thái; hai entity mới cùng id null có thể bị coi là bằng nhau nếu equals dựa trên các trường khác.
- Data class với collection mutable dễ gây lỗi aliasing.

### 4. Cách làm an toàn
~~~kotlin
@Entity
open class Order protected constructor() {
    @Id
    var id: UUID? = null

    lateinit var code: String

    constructor(code: String) : this() {
        this.code = code
        this.id = UUID.randomUUID()
    }

    override fun equals(other: Any?): Boolean =
        this === other || (other is Order && code == other.code)

    override fun hashCode(): Int = code.hashCode()

    override fun toString(): String = "Order(code=$code)"
}
~~~

- Business key phải bất biến, duy nhất và có ý nghĩa nghiệp vụ.
- Không đưa collection, liên kết lazy, timestamp đánh giá hay trường thay đổi vào equals/hashCode.
- Proxy là subclass của entity, nên other is Order vẫn đúng; nhưng javaClass == other.javaClass sai vì class proxy khác class thật. Đọc giá trị qua getter (property) để proxy khởi tạo và trả giá trị thật.
- Với id do ứng dụng gán, Spring Data thấy id khác null và coi là entity cũ, gọi merge; hãy cài Persistable với cờ isNew nếu muốn save dùng persist.

### 5. Lựa chọn
- Entity: class thường, open (hoặc all-open plugin), equals/hashCode theo id hoặc identity mặc định.
- DTO/read model: data class hoặc record (bất biến, value semantics).

### Ví dụ đời thực
Một hệ thống thương mại điện tử (e-commerce) dùng Spring Boot 3 + Hibernate 6, bảng {{orders}} khoảng 12 triệu dòng, lưu entity {{Order}} trong {{HashSet}} của {{Customer}} để tránh trùng đơn. Ban đầu team viết {{Order}} là {{data class}} với {{equals}}/{{hashCode}} sinh theo mọi property, trong đó có {{id}} (do database sinh) và {{items}} (liên kết lazy {{@OneToMany}}).
- **Triệu chứng:** sau khi deploy tính năng gộp giỏ hàng, tỷ lệ lỗi 500 tăng từ 0,05% lên 1,8% trong 30 phút cao điểm (khoảng 09:00–09:30), p95 API {{POST /checkout}} tăng từ 180 ms lên 2,4 giây. Log ứng dụng xuất hiện {{LazyInitializationException}} khi thao tác với {{customer.orders}} ngoài phạm vi transaction.
- **Điều tra:** bật {{spring.jpa.show-sql=false}} và dùng log Hibernate SQL ({{org.hibernate.SQL=DEBUG}}) thấy khi thêm order vào {{HashSet}} hoặc duyệt/so sánh phần tử, các lời gọi {{equals}}/{{hashCode}} chạm {{items}} (lazy) phát sinh truy vấn {{select * from order_items where order_id=?}} ngoài session mở, gây lỗi và làm tăng số truy vấn trong luồng checkout. Kiểm tra heap dump bằng {{jcmd <pid> GC.heap_info}} và phân tích với MAT thấy nhiều instance {{Order}} không được {{HashSet}} nhận diện như phần tử đã có sau khi id thay đổi; metric Micrometer {{hikaricp.connections.active}} chạm ngưỡng pool 20/20 do request giữ connection lâu.
- **Nguyên nhân gốc:** (1) {{equals}}/{{hashCode}} sinh tự động chạm {{items}} (lazy); khi bị gọi ngoài transaction (hoặc trong ngữ cảnh không kiểm soát) có thể gây {{LazyInitializationException}}; (2) entity mới có {{id == null}} trước {{persist}}, sau khi Hibernate gán id thì {{hashCode}} thay đổi làm {{HashSet}} không tìm thấy phần tử cũ; (3) {{copy()}} shallow copy làm {{items}} dùng chung tham chiếu.
- **Cách xử lý:** đổi {{Order}} thành {{class}} thường {{open}}, bỏ {{data class}}; dùng business key bất biến {{orderCode}} cho {{equals}}/{{hashCode}}; viết {{toString()}} không chạm liên kết lazy; entity vẫn có {{@Id}} riêng cho database. Thêm test: tạo {{HashSet}}, {{add(order)}}, gọi {{entityManager.persist(order)}}/{{flush}}, kiểm tra {{set.contains(order)}} vẫn {{true}}.
- **Kết quả đo được:** sau hotfix, lỗi 500 về {{LazyInitializationException}} giảm về 0 trong 24 giờ, p95 {{/checkout}} giảm còn 210 ms, số truy vấn SQL trung bình mỗi request giảm từ 47 xuống 6 (quan sát qua {{datasource-proxy}}/log slow query), và không còn bản ghi order trùng trong kiểm tra dữ liệu.

### Trả lời mẫu khi phỏng vấn
"Tôi không dùng data class làm entity JPA vì equals/hashCode sinh tự động dùng mọi property, bao gồm id chưa gán và liên kết lazy — điều này làm hash thay đổi sau khi persist, phá HashSet/HashMap và có thể kích hoạt truy vấn hoặc lỗi lazy ngoài ý muốn. Trong một dự án thương mại điện tử, chúng tôi từng dùng data class cho entity Order và gặp LazyInitializationException cùng p95 checkout tăng mạnh khi equals/hashCode chạm collection lazy và id thay đổi sau persist. Cách tôi xử lý là đổi sang class thường open, dùng business key bất biến cho equals/hashCode, không đưa liên kết lazy hay collection vào các phương thức đó, và viết test kiểm tra contains trong HashSet sau khi persist/flush. Java record cũng không phù hợp cho entity vì bất biến và Hibernate cần constructor không tham số cùng setter; tôi chỉ dùng data class hoặc record cho DTO và read model. Tóm lại, entity cần mutable identity, data class là cho value object bất biến."

> Senior tip: quy ước entity = class mutable nhận biết qua id; DTO = data class/record bất biến. Code review nên kiểm tra equals/hashCode của entity và viết test thêm entity vào HashSet rồi kiểm tra contains sau khi persist.`,
  follow: ['Equals/hashCode entity theo id có vấn đề gì khi entity chưa persist?', 'all-open plugin cấu hình thế nào?', 'Khi nào dùng @Immutable của Hibernate?'],
  tags: ['kotlin', 'data-class', 'record', 'jpa', 'hibernate']
},
{
  id: 'kotlin-023',
  topic: 'kotlin',
  level: 'mid',
  q: 'Extension function Kotlin: cơ chế hoạt động thế nào, và rủi ro lạm dụng trong codebase lớn?',
  a: `**Tóm tắt:** Extension function (hàm mở rộng) là syntactic sugar (cú pháp rút gọn): compiler chuyển {{receiver.ext()}} thành phương thức tĩnh {{ExtKt.ext(receiver)}}. Không có đa hình lúc chạy (dynamic dispatch), không truy cập thành viên {{private}}, và không ghi đè (override) được. Lạm dụng dẫn đến API "ma" khó tìm định nghĩa và xung đột tên trong codebase lớn.

### 1. Cơ chế hoạt động
- fun String.isEmail(): Boolean biên dịch thành fun isEmail($receiver: String): Boolean.
- Gọi s.isEmail() thực ra gọi isEmail(s).
- Quy tắc phân trùng được quyết tại thời điểm biên dịch theo kiểu khai báo của receiver, không đa hình theo runtime type. Nếu subclass có phương thức thành viên cùng tên, phương thức thành viên luôn được ưu tiên.

### 2. Lợi ích
- Thêm phương thức cho class bạn không sở hữu (String, List, v.v.) mà không cần kế thừa.
- Xây dựng DSL, API kiểu builder.
- Extension property (getter/setter).

### 3. Rủi ro khi lạm dụng
- Phân trùng overload khó hiểu: extension so với thành viên của class, extension so với extension.
- "Hành động từ xa": phương thức xuất hiện bất ngờ từ một import nào đó.
- Tên chung như toDto ở nhiều module dẫn đến xung đột.
- Khó khám phá qua IDE nếu chưa có import.

### 4. Quy ước sử dụng
- Extension nên là hàm thuần khiết (pure function), không side effect.
- Đặt trong file rõ ràng, gói theo miền nghiệp vụ (domain).
- Tránh extension cho kiểu quá chung như Any, List<Any>.
- Nếu bạn sở hữu class, ưu tiên thành viên của class thay vì extension.

### 5. Java interop
- Java không thấy extension như phương thức, chỉ thấy static helper trong class phụ sinh của file (mặc định tên dựa trên tên file, ví dụ StringExtKt). Dùng @file:JvmName để ổn định tên class, @JvmName khi có xung đột chữ ký.
- Tham số mặc định cần @JvmOverloads nếu Java muốn gọi overload.

### Ví dụ đời thực
Một hệ thống thanh toán (Spring Boot 3, Kotlin) có module {{shared-kernel}} khai báo {{fun String.toDto(): PaymentDto}} để chuyển chuỗi JSON sang DTO. Ba tháng sau, team tích hợp SDK ngân hàng (Java) cung cấp {{BaseMessage.getDto()}}, và một module khác thêm {{fun String.toDto(): RefundDto}} cho luồng hoàn tiền.
- **Triệu chứng:** sau deploy bản 2.4.0, báo cáo đối soát cuối ngày cho thấy 2,3% giao dịch (khoảng 1.150/50.000 giao dịch) bị gán sai loại DTO, dẫn đến số tiền hoàn hiển thị lệch trong dashboard kế toán. Không có exception rõ ràng; kiểm thử unit vẫn xanh.
- **Điều tra:** tìm theo {{requestId}} trong log ứng dụng không thấy stack trace; bật {{-Xprint-phases}}/kiểm tra bytecode bằng {{javap -c}} trên class Kotlin thấy lời gọi extension được resolve tĩnh thành {{SharedKt.toDto(String)}} tại thời điểm biên dịch ở module thanh toán, trong khi module hoàn tiền import nhầm extension khác. Review diff cho thấy import {{com.acme.refund.toDto}} được IDE tự thêm.
- **Nguyên nhân gốc:** extension function phân giải (resolve) tại compile-time theo kiểu khai báo và phạm vi import, không có dynamic dispatch; tên {{toDto}} quá chung gây xung đột ngữ nghĩa giữa các module, và Java caller khó nhận biết nguồn gốc vì extension thành static helper trong class phụ sinh.
- **Cách xử lý:** đổi tên theo miền nghiệp vụ: {{toPaymentDto()}}, {{toRefundDto()}}; đặt trong file/gói riêng ({{com.acme.payment.ext.PaymentExt.kt}}); thêm {{@file:JvmName("PaymentDtoExt")}} để ổn định tên class cho Java; thêm quy tắc review/Detekt cấm extension public trên kiểu quá chung ({{String}}, {{Any}}, {{List<*>}}) ngoài module util được phê duyệt.
- **Kết quả đo được:** sau hotfix 2.4.1, tỷ lệ giao dịch gán sai DTO về 0 trong 7 ngày đối soát, và không còn cảnh báo xung đột import liên quan {{toDto}} trong các PR tiếp theo (theo quy tắc Detekt mới).

### 6. Lỗi hay gặp
- Extension không override: gọi nhầm khi có subclass.
- Extension property không có trường lưu trữ (backing field).

### Trả lời mẫu khi phỏng vấn
"Extension function cho phép thêm phương thức vào class đã có mà không sửa class đó; compiler biên dịch thành hàm static nhận đối tượng làm tham số đầu. Tôi chỉ dùng extension cho hàm thuần, ngắn, tên rõ miền nghiệp vụ (domain), và tránh extension lên kiểu chung như {{Any}}. Nếu extension cần mock, gọi repository, hay lấy cấu hình, tôi chuyển thành bean rõ ràng thay vì để dependency ẩn. Với Java, extension xuất hiện dưới dạng static helper trong class phụ sinh, nên tôi giữ tên file và chữ ký ổn định. Trong dự án thực tế, tôi từng gặp xung đột tên extension {{toDto}} giữa module thanh toán và module hoàn tiền khiến 2,3% giao dịch bị gán sai DTO; sau khi đặt quy tắc naming theo domain và cấm extension trên kiểu chung, vấn đề được giải quyết triệt để. Tôi đặt extension là internal theo mặc định, public chỉ khi thật sự là API dùng chung, và viết test cho nullable receiver cũng như trường hợp member trùng tên."

> Senior tip: extension là công cụ tiện lợi, không phải cơ chế hướng đối tượng; nếu một extension cần mock, transaction hoặc cấu hình môi trường, nó không còn là extension — hãy biến nó thành bean.`,
  follow: ['Extension function và member function thứ tự ưu tiên?', 'Làm sao tổ chức extension trong multi-module?', 'Extension có thể truy cập private không?'],
  tags: ['kotlin', 'extension-function', 'api-design']
},
{
  id: 'kotlin-024',
  topic: 'kotlin',
  level: 'senior',
  q: 'Spring Boot + Kotlin: open class/all-open plugin, kotlin-spring, Jackson module — cấu hình tối thiểu và lỗi hay gặp?',
  a: `**Tóm tắt:** Kotlin làm cho class và phương thức final theo mặc định, nhưng Spring cần tạo subclass proxy cho AOP, @Transactional, @Async, còn JPA cần subclass proxy và constructor không tham số để khởi tạo entity. Plugin all-open (kotlin-spring) mở các class có chú thích Spring; plugin no-arg (kotlin-jpa) sinh constructor rỗng cho entity. Jackson module Kotlin xử lý data class, giá trị mặc định và nullability khi deserialize JSON.

### 1. Vấn đề với final
- Spring AOP tạo proxy subclass; class final khiến CGLIB không tạo proxy được, @Transactional không hoạt động và không rollback.
- JPA/Hibernate tạo proxy subclass cho lazy loading; entity cần mở (open).
- Lớp cấu hình @Configuration cần open hoặc đặt proxyBeanMethods = false.

### 2. kotlin-spring / all-open
- Plugin tự mở class và phương thức có chú thích @Component, @Service, @Transactional, @Async, @Cacheable, v.v.
- Cấu hình Gradle: id("org.jetbrains.kotlin.plugin.spring").
- Có thể mở thêm chú thích tuỳ chỉnh qua khối allOpen.

### 3. no-arg plugin
- Sinh constructor không tham số cho class có @Entity, @Embeddable, @MappedSuperclass, cần JPA khởi tạo entity.
- Constructor sinh ra mặc định không chạy khối khởi tạo hay initializer; Hibernate gán trường từ ResultSet sau đó.

### 4. Jackson module Kotlin
- jackson-module-kotlin hỗ trợ constructor chính, data class, giá trị mặc định và nullability.
- Spring Boot tự đăng ký nếu có dependency trên classpath; nếu tự tạo ObjectMapper, hãy đăng ký KotlinModule() thủ công.
- Dùng @field:NotBlank/@field:Min vì Bean Validation mặc định đọc trường/getter, không phải tham số constructor.

### 5. Ví dụ Gradle
~~~kotlin
plugins {
    kotlin("jvm")
    kotlin("plugin.spring")
    kotlin("plugin.jpa")
}
~~~

### 6. Lỗi hay gặp
- Quên plugin → @Transactional dường như hoạt động nhưng không rollback vì không có proxy.
- Entity final → Hibernate không tạo proxy, lazy loading lỗi.
- Jackson không deserialize data class nếu thiếu module Kotlin.
- lateinit kết hợp constructor injection cần lưu ý thứ tự khởi tạo.

### Ví dụ đời thực
Một service {{OrderService}} (Spring Boot 3, Kotlin, JPA + PostgreSQL) xử lý đặt hàng với phương thức {{@Transactional fun placeOrder(cmd: CreateOrderCommand)}}: ghi {{Order}}, trừ tồn kho, gửi sự kiện. Class Kotlin mặc định là {{final}}; team chưa thêm plugin {{kotlin-spring}} (all-open) và {{kotlin-jpa}} (no-arg).
- **Triệu chứng:** trong đợt khuyến mãi (khoảng 11:00–11:20), 640/8.000 đơn (8%) bị tạo bản ghi {{orders}} nhưng tồn kho không bị trừ do bước sau ném {{InsufficientStockException}}; dữ liệu không rollback. Đồng thời, một endpoint đọc đơn phát sinh {{LazyInitializationException}} khi truy cập {{order.items}} ngoài transaction. Tỷ lệ lỗi nghiệp vụ tăng, đội vận hành phải đối soát thủ công.
- **Điều tra:** bật {{logging.level.org.springframework.transaction=TRACE}} và {{logging.level.org.springframework.orm.jpa=DEBUG}} thấy không có log "Creating new transaction"/"Rolling back" quanh {{placeOrder}} dù có {{@Transactional}}. Kiểm tra bytecode bằng {{javap -v OrderService}} cho thấy class và method là {{final}}; Spring AOP không tạo CGLIB proxy. Với entity, Hibernate log cảnh báo liên quan khởi tạo/proxy và lỗi lazy khi session đã đóng.
- **Nguyên nhân gốc:** (1) thiếu {{kotlin-spring}} nên {{@Service}}/{{@Transactional}} không được all-open, Spring không tạo proxy → {{@Transactional}} bị bỏ qua, mỗi lệnh repository chạy trong transaction riêng nên lỗi giữa chừng không rollback phần đã commit; (2) thiếu {{kotlin-jpa}}/all-open cho entity khiến Hibernate khó tạo proxy/no-arg constructor, gây lỗi lazy loading/khởi tạo trong một số tình huống.
- **Cách xử lý:** cấu hình Gradle: {{kotlin("plugin.spring")}} và {{kotlin("plugin.jpa")}}; thêm {{jackson-module-kotlin}} (nếu dùng DTO data class). Viết integration test với {{@SpringBootTest}}: giả lập {{InsufficientStockException}}, xác nhận {{orders}} count không tăng (rollback thật); test truy cập lazy trong transaction. Thêm checklist CI kiểm tra annotation processing/plugin.
- **Kết quả đo được:** sau khi bật plugin và redeploy, test rollback pass; trong 48 giờ sau đó không ghi nhận đơn "nửa chừng" (đối soát {{orders}} vs thay đổi tồn kho khớp 100%), và lỗi {{LazyInitializationException}} ở endpoint đọc đơn giảm về 0.

### Trả lời mẫu khi phỏng vấn
"Kotlin class final theo mặc định, còn Spring cần subclass proxy cho @Transactional và JPA cần proxy cho lazy loading. Tôi dùng plugin kotlin-spring (all-open) để mở các class chú thích Spring, plugin kotlin-jpa (no-arg) để sinh constructor rỗng cho entity, và đăng ký jackson-module-kotlin để Jackson hiểu data class và nullability. Tôi cũng kiểm thử integration thực sự: rollback khi lỗi, lazy loading ngoài transaction và round-trip JSON. Trong một dự án, thiếu plugin kotlin-spring khiến 8% đơn hàng không rollback khi lỗi tồn kho, đồng thời LazyInitializationException xuất hiện khi đọc entity ngoài transaction; sau khi bật plugin và thêm integration test, cả hai vấn đề đều biến mất. Tôi khai báo all-open cho @Entity/@MappedSuperclass để Hibernate tạo proxy lazy, dùng kotlin-jpa để sinh constructor không tham số (nhưng nó không chạy initializer), và tránh đặt @Transactional trên method final hoặc gọi tự bean mình vì Spring sẽ bypass proxy."

> Senior tip: có checklist trong CI: kiểm thử @Transactional rollback thực sự, kiểm thử entity load liên kết lazy, và kiểm thử JSON round-trip. Không tin vào đơn giản là mã biên dịch được.`,
  follow: ['proxyBeanMethods=false khi nào dùng?', 'lateinit vs constructor injection?', 'KSP thay kapt trong Spring có được không?'],
  tags: ['kotlin', 'spring-boot', 'all-open', 'jackson', 'gradle']
},
{
  id: 'kotlin-025',
  topic: 'kotlin',
  level: 'senior',
  q: 'Flow Kotlin vs Project Reactor (Mono/Flux): khác nhau về cold/hot, backpressure, và khi nào chọn cái nào trong Spring WebFlux?',
  a: `**Tóm tắt:** Flow là dòng dữ liệu lạnh của Kotlin dựa trên coroutine, backpressure tự nhiên qua việc hàm chờ (suspend). Reactor (Mono/Flux) là thư viện reactive Java, dòng lạnh mặc định, backpressure qua cơ chế subscriber yêu cầu dữ liệu (request n). Trong Spring WebFlux (dựa trên Reactor), dùng Reactor ở ranh giới web, bridge sang Flow trong logic Kotlin bằng kotlinx-coroutines-reactor.

### 1. Cold và hot
- {{Flow}}: lạnh — mỗi lần {{collect}} chạy lại nguồn tạo dữ liệu. {{collect}} là hàm chờ (suspend), nên luồng thu nhận/đẩy dữ liệu tự nhiên theo nhịp consumer (backpressure).
- SharedFlow/StateFlow: nóng — phát tán cho nhiều thu nhận; StateFlow lưu lại giá trị mới nhất (replay 1).
- Mono/Flux: lạnh mặc định; nóng qua Sinks.

### 2. Backpressure
- Flow: tự nhiên — collect là hàm chờ, khi người dùng chậm, phía tạo dữ liệu cũng bị chờ (với buffer). Dùng buffer, conflate, collectLatest để điều khiển.
- Reactor: rõ ràng — người dùng yêu cầu n phần tử; các toán tử như limitRate, flatMap có tham số cùng lúc cần đặt theo năng lực downstream.

### 3. Thành phần
- {{Flow}}: toán tử là hàm chờ ({{map}}, {{filter}}, {{flatMapMerge}}, v.v.), vận hành trong ngữ cảnh coroutine/structured concurrency.
- Reactor: chuỗi toán tử, Scheduler để luân chuyển luồng.

### 4. Ví dụ bridge
~~~kotlin
@GetMapping("/prices/{id}", produces = [MediaType.TEXT_EVENT_STREAM_VALUE])
fun stream(@PathVariable id: String): Flow<Price> = service.prices(id)
~~~

Spring WebFlux thích ứng Flow thành Flux. Cầu nối ngược: {{flow.asFlux()}}, {{Publisher.asFlow()}}. Cầu nối ngữ cảnh (MDC, security, tenant): dùng {{kotlinx-coroutines-reactor}} cung cấp {{ReactorContext}} và các extension chuyển đổi; không tự đồng bộ mọi {{ThreadLocal}}, phải xử lý riêng.

### 5. Chọn cái nào
| Bối cảnh | Lựa chọn |
|---|---|
| WebFlux + R2DBC + WebClient | Reactor |
| Logic Kotlin thuần, JDBC, hàm chờ | Flow |
| Cần tương thích hệ sinh thái Reactor (WebClient, R2DBC) | Reactor |

Không chuyển qua lại nhiều lần trên đường đi nóng; chọn ranh giới (adapter) và giữ một mô hình xuyên suốt.

### Ví dụ đời thực
Một API giá cổ phiếu real-time (Spring Boot WebFlux, Kotlin) dùng {{Flow<Price>}} để phát giá mỗi giây cho client qua SSE (Server-Sent Events — kênh HTTP một chiều để server đẩy sự kiện xuống trình duyệt). Service phát dữ liệu từ {{SharedFlow}} nội bộ; controller ban đầu chuyển đổi không đúng vòng đời request.
- **Triệu chứng:** sau deploy, khoảng 18% phiên SSE (đo bằng metric {{http_server_requests_seconds_count}} với label {{uri="/prices",outcome="SUCCESS"}} kết hợp log client ngắt kết nối) không nhận được tick giá nào trong 60 giây, dù upstream vẫn có dữ liệu. Ngược lại, khi sửa tạm bằng cách dùng {{SharedFlow}} có bộ đệm lớn cho luồng nội bộ, heap JVM tăng từ 1,2 GB lên 3,6 GB sau 25 phút giờ cao điểm và xuất hiện cảnh báo GC dài.
- **Điều tra:** dùng {{jcmd <pid> GC.class_histogram}} và heap dump (MAT) thấy nhiều instance {{Price}}/buffer tích lũy trong {{SharedFlow}}. Log coroutine/debug cho thấy {{Flow}} upstream không được {{collect}} trong handler cũ (Flow là cold — dòng lạnh, không chạy nếu không có người thu nhận). Kiểm tra metric {{jvm_memory_used_bytes}} và {{reactor.netty.eventloop.pending.tasks}} để xác nhận áp lực bộ nhớ/backpressure.
- **Nguyên nhân gốc:** (1) quên/đặt sai điểm {{collect}} khi bridge, khiến cold {{Flow}} không phát; (2) khi chuyển sang hot stream, dùng buffer không giới hạn cho nhiều subscriber trong khi consumer chậm, gây tích lũy bộ nhớ (OOM risk) vì không kiểm soát backpressure phù hợp.
- **Cách xử lý:** để controller trả {{Flow}} trực tiếp (Spring WebFlux chuyển sang {{Flux}}) hoặc dùng {{service.prices(id).asFlux()}} tại biên; đảm bảo hủy khi client ngắt (SSE cancellation). Với luồng nội bộ, dùng {{StateFlow}} nếu chỉ cần giá mới nhất (conflation — gộp/giữ giá trị mới), hoặc {{SharedFlow(replay=0, extraBufferCapacity=64, onBufferOverflow=BufferOverflow.DROP_OLDEST)}} và đo. Kiểm thử bằng load test (ví dụ k6) với consumer chậm.
- **Kết quả đo được:** phiên SSE "im lặng" giảm về dưới 0,5%; heap ổn định quanh 1,3 GB trong 2 giờ cao điểm; p95 độ trễ nhận tick ~1,1 giây (chấp nhận cho chu kỳ 1 giây), không còn GC warning kéo dài.

### 6. Lỗi hay gặp
- Flow không có thu nhận thì không chạy (lạnh) — dễ quên collect.
- Trộn luồng điều khiển (dispatcher) làm mất ngữ cảnh.
- Dòng nóng không backpressure có thể gây thiếu bộ nhớ (OOM).

### Trả lời mẫu khi phỏng vấn
"Flow là dòng dữ liệu lạnh Kotlin dựa trên coroutine, backpressure tự nhiên vì {{collect}} là hàm chờ. Reactor là thư viện reactive Java, backpressure rõ ràng qua {{request(n)}}. Trong Spring WebFlux, tôi giữ Reactor ở ranh giới web ({{Mono}}/{{Flux}} từ controller, {{WebClient}}, R2DBC), dùng {{Flow}} trong miền nghiệp vụ (domain) Kotlin, và chuyển bằng {{flow.asFlux()}} ở bộ điều khiển. Tôi không chuyển qua lại nhiều lần trên đường nóng và luôn kiểm thử backpressure bằng tải thực. Trong dự án thực tế, tôi từng gặp OOM do dùng SharedFlow buffer không giới hạn cho 5000 client SSE khi consumer chậm; chuyển sang StateFlow và giới hạn buffer giải quyết triệt để. Để điều khiển backpressure tôi dùng buffer/conflate/collectLatest trên Flow và limitRate/flatMap concurrency trên Reactor, không chuyển qua lại nhiều lần trên đường nóng, và kiểm thử bằng k6 với consumer chậm. Tôi cũng tránh dùng buffer vô hạn vì chỉ che triệu chứng chứ không giải quyết quá tải downstream."

> Senior tip: ranh giới rõ — lớp web dùng Reactor, miền nghiệp vụ (domain) dùng {{Flow}}, chuyển ở bộ điều khiển. Đo bộ nhớ và chênh lệch người dùng (lag) bằng tải thực, không chỉ theo thời gian phản hồi một lần.`,
  follow: ['asFlux() có preserve context không?', 'SharedFlow vs Flux.share()?', 'Khi nào dùng StateFlow thay cache?'],
  tags: ['kotlin', 'flow', 'reactor', 'webflux', 'backpressure']
},
{
  id: 'kotlin-026',
  topic: 'kotlin',
  level: 'lead',
  q: '(Lead) Có nên chuyển codebase Java sang Kotlin không? Bạn sẽ quyết định và thực thi thế nào?',
  a: `**Tóm tắt:** Không viết lại toàn bộ codebase theo kiểu big-bang. Quyết định chuyển sang Kotlin dựa trên giá trị kinh doanh, kỹ năng team và khả năng tương thích. Dùng chiến lược strangler fig: module mới viết Kotlin, giữ ranh giới interop rõ ràng với Java, đo số liệu. Migration là dự án kéo dài nhiều quý, cần người chủ sở hữu và kế hoạch quay lại.

### 1. Khi nào nên chuyển
- Team đã quen Kotlin, codebase cần null safety, coroutine hay DSL.
- Miền nghiệp vụ (domain) mới, API rõ ràng, kiểm thử tốt.
- Công cụ build sẵn (Gradle, KSP).

### 2. Khi nào không nên chuyển
- Team chỉ biết Java, thời hạn gấp.
- Framework legacy không hỗ trợ Kotlin tốt.
- Code quan trọng hiệu năng phụ thuộc công cụ profiling, agent của Java.

### 3. Chiến lược strangler fig
- Module mới viết Kotlin; module cũ giữ Java.
- Ranh giới interop: gói/hợp đồng rõ, tránh đặc thù Kotlin trong API công khai dùng bởi Java.
- Chuyển dần khi chạm đến file (boy scout), không viết lại lớn.

### 4. Rủi ro và cách giảm thiểu
- Thời gian build tăng do kapt/KSP → ưu tiên KSP, dùng build cache.
- Codebase hỗn hợp phức tạp hơn → quy ước, ktlint/detekt, kiểm thử interop.
- Việc tuyển dụng và hòa nhập thành viên mới → tài liệu, lập trình đôi (pair programming).
- Tương thích nhị phân → cẩn thận thay đổi API công khai.

### 5. Số liệu để quyết định mở rộng
- Thời gian đưa ra thị trường (lead time), lỗi lọt qua kiểm thử (defect escape), thời gian build, p99.
- Khảo sát sự hài lòng của nhà phát triển.
- Khả năng quay lại: module có thể hoàn tác mà không ảnh hưởng module cũ.

### 6. Cơ chế kỹ thuật cần nắm khi chuyển
- **Annotation processing:** kapt chạy Java processor, sinh stub, chậm; KSP nhanh hơn, Kotlin-first, nhưng chỉ dùng được khi processor hỗ trợ (MapStruct, Room, Dagger/Hilt). Chuyển dần, không chạy cả hai lâu dài.
- **Nullability at boundary:** Java type không có JSpecify/@NullMarked thành platform type. Bật {{-Xjsr305=strict}}, dùng {{@Nullable}}/{{@NotNull}} nhất quán, viết adapter chuyển sang kiểu Kotlin rõ ràng.
- **Spring/JPA proxy:** class final chặn CGLIB. Plugin {{kotlin-spring}} mở @Component/@Service/@Transactional; {{kotlin-jpa}} + allOpen cho @Entity/@Embeddable/@MappedSuperclass. Entity cần {{open}} cho proxy lazy.
- **Jackson & serialization:** jackson-module-kotlin bắt buộc cho data class, default parameter, nullability. Spring Boot tự đăng ký nếu có dependency; tự tạo ObjectMapper thì đăng ký KotlinModule() thủ công.
- **Build & binary compatibility:** {{javaParameters = true}} cho @PathVariable/@RequestParam; {{@JvmStatic}}, {{@JvmName}}, {{@JvmOverloads}} cho API Java-friendly; pin Kotlin stdlib bằng BOM; tránh default argument, suspend, value class trong API public cho Java.

### Ví dụ đời thực
Một công ty logistics (Spring Boot, 12 service, team 18 người) cân nhắc chuyển module quản lý đơn hàng từ Java sang Kotlin theo chiến lược strangler fig (chuyển dần từng phần, giữ hệ thống cũ chạy song song). Họ bắt đầu với module {{order-orchestration}} (API rõ, 420 test, không phụ thuộc framework nội bộ đặc thù).
- **Triệu chứng:** sau 6 tuần pilot, thời gian build CI của module tăng từ 3 phút 20 giây lên 5 phút 05 giây (+52%); 2 lỗi production nhỏ liên quan JSON: trường {{discountCode}} null bị deserialize sai vì thiếu {{jackson-module-kotlin}}; một lỗi khác do {{@Transactional}} không rollback trong service Kotlin mới. Team morale giảm vì review chậm (nhiều style Java "dịch sang Kotlin").
- **Điều tra:** phân tích log CI (Gradle build scan) cho thấy {{kapt}} chiếm ~55 giây; so sánh build trước/sau bằng cùng commit baseline. Kiểm tra log lỗi {{400 Bad Request}}/validation và stack trace cho thấy Jackson dùng default constructor không khớp data class; {{logging.level.org.springframework.transaction=TRACE}} xác nhận thiếu proxy như kotlin-024. Đo lead time PR (từ mở đến merge) tăng từ 0,9 ngày lên 1,6 ngày.
- **Nguyên nhân gốc:** (1) dùng {{kapt}} thay {{KSP}} cho annotation processing; (2) chưa chuẩn hóa plugin Kotlin ({{kotlin-spring}}, {{kotlin-jpa}}), chưa thêm {{jackson-module-kotlin}}; (3) chưa có quy ước interop và coding guideline Kotlin, dẫn đến code "Java hóa" và chi phí review cao.
- **Cách xử lý:** chuyển annotation processor sang {{KSP}} nơi hỗ trợ; bật {{kotlin-spring}}/{{kotlin-jpa}}, thêm {{jackson-module-kotlin}}; viết quy ước biên Java–Kotlin (DTO bất biến, nullability rõ, không leak extension qua API public); giữ {{order-orchestration}} Kotlin nhưng các module khác vẫn Java; đặt tiêu chí mở rộng (build, defect escape, p99) và khả năng rollback module.
- **Kết quả đo được:** sau 3 tuần ổn định, build CI module còn 3 phút 40 giây; lỗi deserialize/rollback liên quan Kotlin về 0 trong 30 ngày; lead time PR giảm còn 1,1 ngày; defect escape rate của module pilot tương đương baseline (0,4 lỗi/1.000 dòng thay đổi). Dựa trên số liệu, team quyết định mở rộng sang 1 module mới, vẫn không "big bang".

### 7. Lỗi hay gặp
- Viết lại toàn bộ cùng lúc → sai lầm về hồi quy, morale té.
- Viết Kotlin theo kiểu Java → không tận dụng lợi ích ngôn ngữ.
- Quên xử lý annotation processing → lỗi chỉ xuất hiện khi chạy thực tế.

### Trả lời mẫu khi phỏng vấn
"Tôi không phê duyệt việc viết lại toàn bộ codebase. Tôi chọn một bounded context có API rõ, viết module mới bằng Kotlin cùng kiểm thử và quan sát, rồi so sánh số liệu với hệ thống Java hiện tại trước khi mở rộng. Ranh giới giữa Java và Kotlin phải rõ ràng, tránh đưa kiểu đặc thù Kotlin vào API công khai. Tôi ưu tiên KSP để build nhanh, giữ khả năng quay lại cho từng module, và không đo thành công bằng số dòng code. Cụ thể, tôi từng dẫn dắt migration cho team 18 người, 12 service: pilot 6 tuần trên module order-orchestration, đo build time, defect escape, lead time; sau khi ổn định mở rộng module thứ 2, còn 10 module cũ giữ Java vì sắp sunset hoặc ít thay đổi. Tôi cũng đầu tư vào ktlint/detekt, lập trình đôi, tài liệu quy ước interop và kế hoạch rollback cho từng module, để migration có thể hoàn tác nếu giảm độ tin cậy."

> Senior tip: chọn một bounded context có API rõ, chuyển cùng kiểm thử và quan sát, so sánh số liệu với baseline trước khi quy mô mở rộng. Đầu tư sớm vào công cụ build và quy ước ranh giới Java sẽ rẻ hơn nhiều so với sửa lỗi proxy hay deserialize rải rác sau này.`,
  follow: ['Bạn sẽ chọn module đầu tiên để migrate thế nào?', 'Làm sao đo ROI của migration?', 'Khi nào nên dừng migration?'],
  tags: ['kotlin', 'migration', 'lead', 'strategy']
},
{
  id: 'kotlin-027',
  topic: 'kotlin',
  level: 'senior',
  q: 'Team muốn viết một microservice nhỏ bằng Kotlin và đang cân nhắc Ktor thay vì Spring Boot. Bạn so sánh hai lựa chọn theo những tiêu chí nào, và khi nào bạn chọn Ktor?',
  a: `**Tóm tắt:** **Ktor** là framework web của JetBrains viết cho Kotlin, dựa trên **coroutine**, rất nhẹ và **tường minh**: bạn tự cài từng plugin (serialization, auth, metrics), không có auto-configuration và không có DI sẵn. **Spring Boot** là hệ sinh thái đầy đủ: auto-config, DI, Spring Data, Security, Actuator, hàng nghìn tích hợp, nhưng nặng hơn và nhiều "phép màu". Tôi chọn Ktor cho service **nhỏ, I/O nhiều, team thành thạo Kotlin/coroutine**, ít cần tích hợp doanh nghiệp; chọn Spring Boot khi cần **hệ sinh thái, quy chuẩn chung của công ty** và team chủ yếu đến từ Java.

### Ktor hoạt động thế nào
- Ứng dụng là một hàm Kotlin cấu hình **engine** (Netty, CIO…) và cài **plugin**; route viết bằng DSL; mỗi handler là {{suspend}} function chạy trên coroutine.
- Không quét classpath, không proxy, không annotation magic → khởi động nhanh, dễ đọc đường đi của request.
- DI không có sẵn: truyền tay qua constructor hoặc dùng Koin.
~~~kotlin
fun main() {
    embeddedServer(Netty, port = 8080) {
        install(ContentNegotiation) { json() }          // kotlinx.serialization
        val repo = OrderRepository(dataSource())        // "DI" bằng tay
        routing {
            get("/orders/{id}") {
                val id = call.parameters["id"]?.toLongOrNull()
                    ?: return@get call.respond(HttpStatusCode.BadRequest)
                val order = repo.find(id)                // suspend: không chặn thread
                    ?: return@get call.respond(HttpStatusCode.NotFound)
                call.respond(order)
            }
        }
    }.start(wait = true)
}
~~~

### So sánh theo tiêu chí
| Tiêu chí | Ktor | Spring Boot (Kotlin) |
|---|---|---|
| Mô hình | Coroutine từ gốc | MVC blocking (+ virtual thread) hoặc WebFlux + coroutine |
| Khởi động, bộ nhớ | Nhẹ, nhanh | Nặng hơn (giảm được bằng CDS/AOT/native) |
| Tích hợp sẵn | Ít: tự chọn thư viện DB (Exposed, jOOQ, JDBC), security | Rất nhiều: Spring Data, Security, Kafka, Actuator, Cloud |
| Quy chuẩn trong công ty | Phải tự xây (logging, tracing, health) | Thường đã có starter nội bộ |
| Tuyển người, tài liệu | Ít hơn | Rất nhiều |
| Testing | testApplication chạy server trong bộ nhớ | Test slice, MockMvc, Testcontainers |
| Phù hợp | Service nhỏ, gateway, BFF, công cụ nội bộ | Hệ thống nghiệp vụ lớn, nhiều tích hợp |

### Câu hỏi quyết định
1. Công ty có **platform chuẩn** (starter Spring nội bộ cho logging, tracing, security, config) không? Có → chọn khác chuẩn nghĩa là tự xây lại tất cả cho một service.
2. Team có **thật sự thành thạo coroutine** (structured concurrency, cancellation, dispatcher) không? Ktor không cho "đường lui" blocking dễ dàng.
3. Service cần **tích hợp gì**: JPA phức tạp, Kafka, OAuth2 resource server… — Spring có sẵn, Ktor phải ráp.
4. Ràng buộc **tài nguyên/khởi động** có thật sự quan trọng (serverless, sidecar)?

### Ví dụ đời thực
Một team 4 người viết BFF (backend-for-frontend) gom dữ liệu từ 6 service cho app mobile bằng Ktor: mỗi request gọi song song 6 service bằng {{async}}, khởi động khoảng 1 giây, chạy với 256MB RAM. Kết quả tốt. Năm sau, team muốn viết service thanh toán cũng bằng Ktor; khi liệt kê yêu cầu (OAuth2 resource server, audit, outbox với Kafka, tracing theo chuẩn công ty), ước lượng tự ráp mất thêm khoảng 5 tuần so với dùng starter Spring nội bộ — họ chọn Spring Boot + Kotlin coroutine cho service đó. Cả hai quyết định đều đúng cho bối cảnh của nó.

### Pitfall
- Chọn Ktor vì "nhẹ và hiện đại" rồi tự viết lại security, health check, tracing kém hơn chuẩn công ty.
- Gọi JDBC blocking trực tiếp trong handler Ktor mà không chuyển sang {{Dispatchers.IO}} → chặn thread của event loop.
- Một công ty có quá nhiều framework → khó luân chuyển người giữa các team.
- Đánh giá Spring Boot "nặng" chỉ theo thời gian khởi động mà quên CDS, AOT hoặc native image.

### Trả lời mẫu khi phỏng vấn
"Ktor là framework của JetBrains viết cho Kotlin, dựa trên coroutine, rất nhẹ và tường minh: tôi tự cài từng plugin, route viết bằng DSL, không có auto-configuration và không có DI sẵn. Spring Boot thì là cả một hệ sinh thái với DI, Spring Data, Security, Actuator và rất nhiều tích hợp, đổi lại nặng hơn và nhiều phép màu hơn. Tôi chọn theo bốn câu hỏi: công ty đã có platform chuẩn dựa trên Spring chưa, team có thật sự thành thạo coroutine không, service cần tích hợp những gì, và tài nguyên hay thời gian khởi động có thật sự quan trọng không. Với BFF hay service nhỏ nhiều I/O, team giỏi Kotlin, Ktor rất hợp. Với service nghiệp vụ cần OAuth2, Kafka, audit, tracing theo chuẩn công ty, tôi chọn Spring Boot với Kotlin, vì tự ráp các phần đó trên Ktor tốn nhiều tuần và dễ kém chuẩn hơn."

> Senior tip: trước khi chọn framework khác chuẩn công ty, liệt kê mọi "yêu cầu phi chức năng" (auth, logging, tracing, metrics, config, secret, health) và ước lượng công tự xây. Con số đó thường quyết định nhanh hơn mọi benchmark.`,
  follow: [
    'Bạn làm DI trong Ktor thế nào khi service lớn dần?',
    'Gọi JDBC blocking trong Ktor cần lưu ý gì về dispatcher?',
    'Spring Boot với coroutine (suspend controller) khác Ktor ở điểm nào khi chạy?'
  ],
  tags: ['Kotlin', 'Ktor', 'Spring Boot', 'architecture']
},
{
  id: 'kotlin-028',
  topic: 'kotlin',
  level: 'mid',
  q: 'Bạn viết test cho backend Kotlin có suspend function và gọi service khác. Dùng MockK, runTest (kotlinx-coroutines-test) và test trong Spring Boot thế nào, và những lỗi nào làm test chậm hoặc flaky?',
  a: `**Tóm tắt:** Test backend Kotlin dùng ba công cụ chính: **MockK** (thư viện mock viết cho Kotlin: hiểu {{suspend}}, final class, object, extension), **runTest** của kotlinx-coroutines-test (chạy coroutine trong test với **thời gian ảo**, delay 10 giây xong ngay lập tức), và **springmockk** ({{@MockkBean}}) khi cần mock bean trong Spring context. Lỗi hay gặp: dùng {{runBlocking}} với delay thật (chậm), dùng Mockito với class Kotlin final (không mock được), và để coroutine chạy ngoài scope của test (flaky).

### Vì sao Mockito "khó chịu" với Kotlin
- Class Kotlin mặc định **final** → Mockito cổ điển không tạo subclass để mock (cần mockito-inline, nay là mặc định từ Mockito 5, nhưng vẫn vướng nhiều chỗ).
- {{suspend fun}} có tham số ẩn {{Continuation}} → stub bằng Mockito rất rườm rà.
- Cú pháp {{when}} trùng từ khoá Kotlin.
MockK giải quyết bằng DSL: {{every}}/{{coEvery}} để stub, {{verify}}/{{coVerify}} để kiểm tra.

### MockK + runTest
~~~kotlin
class OrderServiceTest {
    private val payment = mockk<PaymentClient>()          // mock "nghiêm": gọi chưa stub -> lỗi
    private val repo = mockk<OrderRepository>(relaxUnitFun = true)
    private val service = OrderService(payment, repo)

    @Test
    fun placesOrderAndRetriesOnce() = runTest {            // thời gian ảo
        coEvery { payment.charge(any()) } throws IOException() andThen ChargeResult.OK
        val order = service.place(OrderRequest(amount = 100_000))
        assertEquals(OrderStatus.PAID, order.status)
        coVerify(exactly = 2) { payment.charge(any()) }    // 1 lần lỗi + 1 lần retry
        // service dùng delay(2_000) trước khi retry -> runTest bỏ qua, test chạy trong mili giây
    }
}
~~~
- {{coEvery}}/{{coVerify}} dành cho suspend function; {{every}}/{{verify}} cho hàm thường.
- {{slot<T>()}} + {{capture}} để lấy đối số thực tế và assert chi tiết.
- {{mockkObject(SomeObject)}} cho {{object}} singleton, nhớ {{unmockkAll()}} sau test.

### Điều khiển coroutine trong test
- runTest dùng **TestDispatcher**: mọi {{delay}} được "tua" ngay; {{advanceUntilIdle()}} chạy hết việc đang chờ.
- Code tự tạo dispatcher cứng ({{Dispatchers.IO}}) sẽ **thoát khỏi** thời gian ảo → **inject dispatcher** qua constructor để test truyền {{StandardTestDispatcher(testScheduler)}}.
- Coroutine phóng bằng {{GlobalScope}} không được test chờ → flaky; dùng scope được inject.

### Trong Spring Boot
- {{@WebMvcTest}}/{{@WebFluxTest}} + {{@MockkBean}} (thư viện springmockk) thay cho {{@MockBean}}/{{@MockitoBean}} khi muốn dùng MockK.
- Controller {{suspend}} test bằng {{WebTestClient}} hoặc MockMvc (Spring hỗ trợ suspend controller trên cả MVC).
- Repository test với {{@DataJpaTest}} + Testcontainers như với Java.

### Ví dụ đời thực
Một service Kotlin có 400 test, chạy 7 phút. Nguyên nhân: test dùng {{runBlocking}} với logic retry có {{delay(1000..5000)}} thật, và 30% test dùng Mockito + {{open}} class chỉ để mock được. Chuyển sang runTest, inject dispatcher, dùng MockK, bỏ {{open}} khỏi class nghiệp vụ: suite còn 1 phút 40 giây; 6 test flaky do {{GlobalScope}} được sửa bằng scope inject.

### Pitfall
- Mock quá nhiều với {{relaxed = true}} → test xanh dù code gọi sai (mock trả giá trị mặc định cho mọi thứ).
- Quên {{unmockkAll()}}/{{clearMocks}} → mock rò giữa các test.
- Dispatcher cứng trong code → không kiểm soát được thời gian.
- Dùng {{Thread.sleep}} trong test coroutine.

### Trả lời mẫu khi phỏng vấn
"Với backend Kotlin tôi dùng MockK thay Mockito, vì class Kotlin mặc định final và suspend function có tham số Continuation ẩn, Mockito xử lý rất rườm rà. MockK có every và coEvery để stub, verify và coVerify để kiểm tra, slot để bắt đối số, và mock được cả object. Code coroutine tôi test bằng runTest của kotlinx-coroutines-test: nó chạy với thời gian ảo nên một delay vài giây trong logic retry xong ngay. Muốn vậy, code phải inject dispatcher và scope thay vì dùng Dispatchers.IO cứng hay GlobalScope, nếu không coroutine thoát khỏi thời gian ảo và test vừa chậm vừa flaky. Trong Spring, tôi dùng @MockkBean của springmockk với test slice, và Testcontainers cho repository như với Java. Ở một service trước, chuyển sang runTest và MockK đưa suite từ 7 phút xuống dưới 2 phút. Tôi tránh relaxed=true quá nhiều vì mock trả giá trị mặc định khiến test xanh dù code gọi sai, và luôn gọi unmockkAll() sau mỗi test để mock không rò rỉ giữa các case."

> Senior tip: đặt quy ước "mọi class dùng coroutine nhận CoroutineDispatcher hoặc CoroutineScope qua constructor". Quy ước nhỏ này quyết định code coroutine có test được một cách xác định hay không.`,
  follow: [
    'Mock relaxed khác mock nghiêm thế nào, khi nào dùng relaxed?',
    'StandardTestDispatcher và UnconfinedTestDispatcher khác nhau ra sao?',
    'Bạn test một Flow phát nhiều giá trị theo thời gian thế nào?'
  ],
  tags: ['Kotlin', 'testing', 'MockK', 'coroutines', 'runTest']
},
{
  id: 'kotlin-029',
  topic: 'kotlin',
  level: 'senior',
  q: 'Bạn muốn tránh lỗi truyền nhầm id (userId vào chỗ orderId) trong code Kotlin bằng value class. Cơ chế của @JvmInline value class là gì, và khi đưa nó qua JSON (Jackson / kotlinx.serialization), Spring và JPA cần lưu ý gì?',
  a: `**Tóm tắt:** {{@JvmInline value class OrderId(val value: Long)}} tạo một **kiểu riêng** ở thời điểm biên dịch — compiler báo lỗi nếu truyền {{UserId}} vào chỗ cần {{OrderId}} — nhưng ở runtime phần lớn trường hợp được **"mở hộp"** thành {{long}} thuần, gần như không tốn thêm bộ nhớ. Đổi lại, tên hàm nhận value class bị **mangle** (đổi tên trong bytecode) và hành vi qua reflection khác thường, nên các framework dựa trên reflection (Jackson, Hibernate, Spring binding) cần cấu hình hoặc chỉ dùng value class **trong tầng domain**, chuyển sang kiểu nguyên thuỷ ở ranh giới.

### Vấn đề value class giải quyết
~~~kotlin
fun refund(userId: Long, orderId: Long, amount: Long)   // ba tham số cùng kiểu Long
refund(order.id, user.id, 50_000)                         // đảo chỗ, compiler im lặng -> hoàn tiền sai đơn
~~~
Với value class:
~~~kotlin
@JvmInline value class UserId(val value: Long)
@JvmInline value class OrderId(val value: Long)
@JvmInline value class Vnd(val amount: Long) {
    init { require(amount >= 0) { "Số tiền không âm" } }  // kiểm tra bất biến ngay khi tạo
}
fun refund(userId: UserId, orderId: OrderId, amount: Vnd)
refund(order.id, user.id, Vnd(50_000))                    // LỖI BIÊN DỊCH: type mismatch
~~~

### Cơ chế ở runtime
- Khi dùng đúng kiểu tĩnh, compiler thay {{OrderId}} bằng {{long}} → không cấp phát object.
- Bị **box** (tạo object thật) khi dùng như kiểu chung: đưa vào {{List<OrderId>}}, kiểu nullable {{OrderId?}}, generic, hoặc qua interface.
- Hàm nhận value class có tên bị mangle (ví dụ {{refund-abc123}}) để tránh trùng chữ ký sau khi mở hộp → **Java gọi không được trực tiếp**; dùng {{@JvmName}} nếu cần gọi từ Java.

### Qua JSON
| Thư viện | Tình trạng |
|---|---|
| kotlinx.serialization | Hỗ trợ tốt: đánh dấu {{@Serializable}} cho value class, serialize thành giá trị bên trong (ví dụ số 42) |
| Jackson + jackson-module-kotlin | Các phiên bản gần đây hỗ trợ value class nhưng còn giới hạn (nhất là làm key của Map, nullable, generic); kiểm tra kỹ với phiên bản bạn dùng hoặc viết serializer riêng |
Spring Boot dùng Jackson mặc định; có thể chuyển sang kotlinx.serialization khi thư viện có trên classpath (Spring có HttpMessageConverter cho nó), nhưng phải thống nhất cả service.

### Với Spring và JPA
- **Path variable / request param**: Spring cần biết chuyển chuỗi "42" thành {{OrderId}} → đăng ký {{Converter<String, OrderId>}}, hoặc nhận {{Long}} ở controller rồi bọc lại.
- **JPA/Hibernate**: hỗ trợ value class làm cột hoặc id rất hạn chế do name mangling và reflection; cách an toàn là entity giữ {{Long}}, domain/service dùng {{OrderId}}, chuyển đổi ở repository hoặc mapper. Một số team dùng {{AttributeConverter}} cho cột thường (không dùng cho id).
- Nguyên tắc: **value class mạnh nhất ở tầng domain và API nội bộ**, ranh giới framework dùng kiểu nguyên thuỷ.

### Ví dụ đời thực
Một sự cố hoàn tiền: hàm {{refund(userId: Long, orderId: Long)}} bị gọi đảo tham số trong một lần refactor, 37 khoản hoàn tiền vào sai đơn trước khi đối soát phát hiện. Sau đó team đưa value class cho các id và số tiền trong module thanh toán; trong lúc chuyển đổi, compiler phát hiện thêm **4 chỗ** truyền nhầm kiểu đã tồn tại từ trước (may mắn chưa gây sự cố vì giá trị trùng hợp). JPA entity vẫn giữ Long; mapper chuyển đổi ở repository. Chi phí hiệu năng đo được không đáng kể.

### Pitfall
- Đưa value class thẳng vào entity JPA làm id → lỗi khó hiểu lúc khởi động hoặc truy vấn.
- Quên converter cho path variable → lỗi 400/500 không rõ ràng.
- Dùng value class trong collection lớn ở đường nóng → boxing, mất lợi thế hiệu năng.
- Gọi từ Java mà không có {{@JvmName}} → không thấy hàm.

### Trả lời mẫu khi phỏng vấn
"Value class với @JvmInline tạo một kiểu riêng ở thời điểm biên dịch, nên truyền UserId vào chỗ cần OrderId là lỗi biên dịch, nhưng ở runtime phần lớn trường hợp nó được mở hộp thành long thuần nên gần như không tốn thêm bộ nhớ. Nó vẫn bị box khi đưa vào collection, generic hay kiểu nullable. Ngoài ra tên hàm nhận value class bị mangle trong bytecode, nên Java không gọi trực tiếp được, và các framework dựa trên reflection cần chú ý. kotlinx.serialization hỗ trợ tốt; Jackson với module Kotlin hỗ trợ nhưng còn giới hạn, phải kiểm tra theo phiên bản. Với Spring, tôi đăng ký Converter cho path variable. Với JPA, tôi giữ entity dùng Long và chỉ dùng value class ở tầng domain, chuyển đổi trong mapper. Tôi từng thấy một lần đảo tham số userId và orderId gây hoàn tiền sai đơn; value class chặn được cả loại lỗi đó ngay lúc biên dịch."

> Senior tip: bắt đầu value class từ **các hàm có nhiều tham số cùng kiểu nguyên thuỷ trong luồng tiền** (id, số tiền, đơn vị tiền tệ). Đó là nơi lợi ích lớn nhất và chi phí chuyển đổi nhỏ nhất.`,
  follow: [
    'Khi nào value class bị boxing, và điều đó ảnh hưởng hiệu năng ra sao?',
    'Value class khác typealias thế nào?',
    'Bạn mô hình số tiền kèm đơn vị tiền tệ thì dùng value class hay data class?'
  ],
  tags: ['Kotlin', 'value class', 'type safety', 'Jackson', 'JPA']
},
{
  id: 'kotlin-030', topic: 'kotlin', level: 'mid',
  q: 'Bạn thiết kế API generic Kotlin dùng chung cho Java caller như thế nào để vừa an toàn kiểu vừa dễ dùng? Giải thích variance, use-site projection và đối chiếu với PECS của Java.',
  a: `**Tóm tắt:** Variance (tính hiệp biến/nghịch biến) mô tả quan hệ giữa hai kiểu generic có quan hệ cha-con. Kotlin cho phép khai báo {{out T}} nếu kiểu chỉ cung cấp T và {{in T}} nếu chỉ nhận T; kiểu vừa đọc vừa ghi thường invariant (không tự thay thế kiểu). Khi gọi API Java, Kotlin có thể cần projection như {{MutableList<out Animal>}}; tư duy tương đương PECS trong Java: Producer Extends, Consumer Super (bên cung cấp dùng extends, bên tiêu thụ dùng super), nhưng cú pháp và nơi khai báo khác nhau.

### Vì sao cần variance
Giả sử {{Dog}} là subtype của {{Animal}}. Một hàm chỉ đọc danh sách động vật có thể đọc {{List<Dog>}} an toàn: mọi Dog đều là Animal. Nhưng danh sách có thể ghi Animal không thể được coi là danh sách Dog, vì khi đó có thể ghi Cat vào nơi chỉ chứa Dog. Ngược lại, hàm chỉ ghi Dog có thể nhận một nơi chứa Animal nếu nơi đó chấp nhận Dog. Quy tắc bảo vệ chương trình khỏi lỗi kiểu lúc chạy.

~~~kotlin
open class Animal
class Dog : Animal()

interface Source<out T> { fun next(): T } // chỉ phát ra T
interface Sink<in T> { fun accept(value: T) } // chỉ nhận T

fun printAnimals(source: Source<Animal>) { println(source.next()) }
// Source<Dog> dùng được vì Dog luôn là Animal
~~~

Kotlin khai báo {{List<out E>}} covariance vì collection read-only chỉ đưa E ra. {{MutableList<E>}} invariant do vừa đọc vừa ghi. Chú ý read-only interface không tự biến object mutable thành bất biến; chỉ có nghĩa API đó không cung cấp thao tác ghi.

### Declaration-site và use-site
{{out}}/{{in}} đặt ở khai báo interface/class là declaration-site variance: quy tắc áp dụng nhất quán cho mọi nơi dùng kiểu. Use-site projection như {{Array<out Animal>}} chỉ giới hạn một tham số cụ thể; nó hữu ích khi kiểu Java invariant hoặc khi chỉ một hàm cần quyền đọc. Java thường diễn tả tương tự bằng {{List<? extends Animal>}} và {{List<? super Dog>}}; Kotlin khi gọi sẽ tự suy luận nhiều wildcard nhưng đôi lúc cần {{@JvmWildcard}} hoặc {{@JvmSuppressWildcards}} để định hình chữ ký bytecode cho Java.

| Nhu cầu | Kotlin | Ý nghĩa |
|---|---|---|
| Chỉ đọc / producer | {{out T}} | T xuất hiện ở vị trí trả về |
| Chỉ ghi / consumer | {{in T}} | T xuất hiện ở tham số đầu vào |
| Đọc và ghi | invariant | Giữ kiểu chính xác |

### Lỗi hay gặp và lựa chọn
- Đừng thêm {{out}} theo cảm tính: compiler sẽ từ chối nếu T được dùng ở vị trí nhận vào.
- Đừng giả định {{List<T>}} Kotlin có nghĩa danh sách immutable; Java caller vẫn có thể đưa collection mutable vào.
- Java generic wildcard và Kotlin variance có thể tạo chữ ký Java khó đọc. Kiểm tra API đã biên dịch bằng IDE hoặc {{javap}} và thử biên dịch một caller Java nhỏ.
- Public API cần giữ ổn định: thay đổi variance có thể đổi chữ ký/khả năng tương thích source, dù JVM erasure khiến chữ ký bytecode nhìn tương tự.

### Ví dụ đời thực
Một thư viện Kotlin dùng interface {{Repository<T>}} vừa trả entity vừa nhận entity. Team muốn truyền {{Repository<Dog>}} vào hàm báo cáo nhận {{Repository<Animal>}}, nhưng compiler từ chối vì repository invariant. Thay vì ép kiểu, họ tách interface chỉ đọc {{Reader<out T>}} khỏi interface ghi {{Writer<in T>}}. Trong 18 module, 11 caller chỉ cần Reader; số ép kiểu unchecked giảm từ 26 xuống 0, và Java caller dùng wildcard rõ ràng hơn. Không đổi entity hay database: thay đổi nằm ở hợp đồng kiểu và được kiểm tra bằng compile test cho cả Java lẫn Kotlin.

### Trả lời mẫu khi phỏng vấn
“Variance quyết định khi nào một generic có thể thay thế generic khác. Nếu Dog kế thừa Animal, nguồn chỉ phát Dog có thể dùng như nguồn Animal, nên Kotlin đánh dấu {{out T}}. Sink chỉ nhận Animal cũng có thể nhận Dog, nên dùng {{in T}}. Collection mutable thường invariant vì nếu cho {{MutableList<Dog>}} thành {{MutableList<Animal>}}, code khác có thể thêm Cat vào. Điều này tương ứng với PECS trong Java: producer extends, consumer super. Ở API Kotlin tôi đặt variance tại declaration nếu hợp đồng của cả kiểu luôn chỉ đọc hoặc chỉ ghi; nếu chỉ một tham số cần giới hạn thì dùng projection tại nơi gọi. Với thư viện được Java dùng, tôi còn kiểm tra wildcard sinh ra, vì generic signature có thể khó gọi dù Kotlin compile được. Tôi tránh ép kiểu unchecked và tách interface đọc/ghi khi hai quyền có vòng đời khác nhau.”

> Senior tip: thiết kế collection API theo quyền caller thật sự cần. Chỉ cấp Reader cho code báo cáo giúp compiler ngăn ghi nhầm, thay vì dựa vào quy ước “đừng sửa danh sách”.`,
  follow: ['Vì sao {{MutableList<Dog>}} không thể gán cho {{MutableList<Animal>}}?', 'Khi nào cần {{@JvmWildcard}} hoặc {{@JvmSuppressWildcards}}?', 'Kotlin read-only collection có đảm bảo object không thể bị sửa từ Java không?'],
  tags: ['Kotlin', 'generics', 'variance', 'Java interop']
},
{
  id: 'kotlin-031', topic: 'kotlin', level: 'senior',
  q: 'Khi nào bạn dùng inline function và reified type parameter trong Kotlin/JVM? Giải thích giới hạn type erasure, tác động đến Java API và trade-off về kích thước mã.',
  a: `**Tóm tắt:** {{inline}} yêu cầu compiler chép thân hàm và lambda vào nơi gọi, có thể bỏ chi phí tạo function object và cho phép {{reified T}} truy cập kiểu cụ thể trong một số phép toán. Trên JVM, generic thông thường bị type erasure (xóa thông tin tham số kiểu ở runtime), nên {{T::class}} trong hàm generic thường không dùng được. {{reified}} chỉ hợp lệ trên type parameter của inline function; đổi lại, mã bị nhân bản ở call site, nên chỉ dùng khi có lợi đo được hoặc cần API kiểu an toàn.

### Type erasure là gì
JVM lưu kiểu generic chủ yếu cho kiểm tra lúc biên dịch; khi chạy, {{List<String>}} và {{List<Int>}} đều là List. Vì vậy hàm {{fun <T> parse(value: Any): T}} không thể hỏi trực tiếp “T là kiểu nào?” lúc runtime. Kotlin {{reified}} giải quyết một phần bằng cách inline hàm và thay T bằng kiểu cụ thể tại chỗ gọi:

~~~kotlin
inline fun <reified T> Any?.asOrNull(): T? = this as? T

val id = payload.asOrNull<Long>() // phép kiểm tra kiểu cụ thể tại call site
~~~

Không thể dùng {{reified}} trong hàm thông thường, vì khi đó không có bước inline để thay kiểu. Reified cũng không khôi phục thông tin generic lồng nhau đã bị xóa: kiểm tra {{value is List<String>}} vẫn không xác minh được kiểu từng phần tử. Có thể kiểm tra {{List<*>}}, rồi validate phần tử riêng.

### Khi nào inline có ích
- HOF (higher-order function, hàm nhận/trả hàm) rất nhỏ, gọi cực nhiều; inline có thể giảm allocation lambda và lời gọi gián tiếp.
- Cần {{reified}} cho helper kiểu {{is T}}, {{T::class}} hoặc tạo serializer/adapter dựa trên kiểu.
- Lambda được gọi trực tiếp trong inline function có thể dùng {{return}} không cục bộ (non-local return), điều hữu ích nhưng dễ gây bất ngờ.

Không inline hàm lớn chỉ vì “nhanh hơn”: thân hàm được chép vào mọi caller, làm bytecode và artifact lớn hơn, tăng thời gian compile, ảnh hưởng instruction cache. {{noinline}} giữ lambda như object bình thường; {{crossinline}} cấm non-local return khi lambda được chuyển sang callback/luồng thực thi khác. Đây là cách kiểm soát từng lambda chứ không phải lựa chọn hiệu năng mặc định.

| Từ khóa | Tác dụng | Khi dùng |
|---|---|---|
| {{inline}} | Chép thân hàm vào nơi gọi | Hàm nhỏ, lambda/reified cần thiết |
| {{noinline}} | Lambda không được inline | Cần lưu hoặc truyền lambda |
| {{crossinline}} | Cấm return thoát khỏi caller | Lambda gọi trong callback |

### Java interop và binary compatibility
Java không gọi được reified generic như API thông thường, vì Java không có cú pháp truyền type parameter runtime cho nó. Nếu public library được cả Java dùng, cung cấp overload dựa trên {{Class<T>}} hoặc serializer cụ thể, ví dụ {{decode(bytes, OrderDto::class.java)}}. Với inline public API, thay đổi thân hàm có thể không cập nhật caller đã biên dịch cho tới khi caller compile lại; cần cân nhắc khi phát hành thư viện theo semantic versioning.

### Pitfall production
- Type check reified với generic lồng nhau tạo cảm giác an toàn giả; kiểm tra runtime chỉ thấy raw type.
- Inline nhiều helper nhỏ cộng dồn có thể phình JAR và làm compile chậm.
- Inline body public có giới hạn truy cập: không thể tùy tiện gọi private implementation do mã sẽ xuất hiện ở module bên ngoài.
- Dùng {{crossinline}}/{{noinline}} sai làm thay đổi khả năng return và capture; viết test compile cho API quan trọng.

### Ví dụ đời thực
Một SDK Kotlin có helper generic parse response được gọi trong 300 endpoint. Ban đầu mỗi lần dùng tạo lambda và reflection dựa trên tên class; profile cho thấy 4% CPU ở allocation và parse sai vài generic wrapper. Team thêm overload reified chỉ cho helper ngắn, đồng thời giữ API Java nhận {{Class<T>}}. Benchmark trên cùng JVM, 10 triệu lần gọi: allocation giảm 18%, throughput tăng 7%; nhưng một hàm inline chuyển đổi lớn làm JAR tăng 1,4 MB nên bị bỏ. Họ thêm kiểm thử với list lồng nhau để đảm bảo code không nhầm rằng reified kiểm tra được {{List<Order>}} đầy đủ.

### Trả lời mẫu khi phỏng vấn
“JVM xóa phần lớn thông tin generic khi chạy, vì vậy hàm generic bình thường không biết T thực tế là gì. Reified hoạt động vì Kotlin chỉ cho phép nó trên inline function: compiler chép hàm vào nơi gọi và thay T bằng kiểu cụ thể, cho phép viết kiểm tra kiểu hoặc lấy KClass thuận tiện. Tôi dùng cho helper ngắn như chuyển đổi response và tránh reflection thủ công, nhưng không xem nó là cách phục hồi mọi generic: kiểm tra List<String> vẫn không kiểm tra được từng phần tử do erasure. Inline cũng nhân bản bytecode tại các call site, có thể làm JAR lớn và compile chậm. Với Java caller, tôi cung cấp overload nhận Class<T> hoặc serializer. Trước khi inline vì hiệu năng, tôi đo allocation và throughput bằng benchmark đại diện, rồi cân bằng với kích thước artifact.”

> Senior tip: benchmark cả allocation lẫn kích thước bytecode; một helper inline nhanh hơn vài phần trăm nhưng được chép vào hàng trăm caller có thể làm startup và phân phối artifact tệ hơn.`,
  follow: ['Tại sao reified không thể kiểm tra {{List<String>}} đầy đủ?', '{{crossinline}} giải quyết vấn đề nào khi lambda được chuyển vào callback?', 'Bạn thiết kế một API decode dùng được cả từ Java và Kotlin thế nào?'],
  tags: ['Kotlin', 'inline', 'reified', 'JVM', 'type erasure']
},
{
  id: 'kotlin-032', topic: 'kotlin', level: 'mid',
  q: 'Bạn dùng property delegation trong Kotlin thế nào để quản lý khởi tạo trễ và trạng thái? So sánh {{lazy}} với {{lateinit}}, chú ý gì về thread safety và lỗi khởi tạo?',
  a: `**Tóm tắt:** Property delegation ủy quyền thao tác đọc/ghi property cho một object khác thông qua quy ước {{getValue}}/{{setValue}}. {{lazy}} trì hoãn tạo giá trị cho tới lần đọc đầu và mặc định đồng bộ an toàn giữa thread; {{lateinit}} chỉ trì hoãn việc gán một biến mutable non-null, không tự tạo giá trị hay đồng bộ. Chọn theo vòng đời thật: lazy cho giá trị có thể tính từ dependency ổn định, lateinit cho framework/test sẽ inject trước khi dùng; cả hai đều cần xử lý thứ tự khởi tạo và khả năng truy cập đồng thời.

### Delegation hoạt động ra sao
Kotlin biến truy cập property được delegate thành lời gọi tới delegate, đại khái {{delegate.getValue(this, property)}}; property mutable còn có {{setValue}}. Có thể tạo quy tắc dùng lại như cache hoặc observable, nhưng mỗi quy tắc cũng làm đường đi dữ liệu ít trực tiếp hơn. Khi debug, người đọc cần biết ai khởi tạo, lúc nào, và giá trị có được lưu hay không.

~~~kotlin
class ReportService(private val repository: ReportRepository) {
    val formatter by lazy(LazyThreadSafetyMode.SYNCHRONIZED) {
        DateTimeFormatter.ISO_LOCAL_DATE // khởi tạo một lần khi lần đầu đọc
    }
}

class Controller {
    lateinit var service: ReportService // container test/framework phải gán trước khi dùng
}
~~~

{{lazy}} mặc định là {{SYNCHRONIZED}}: nhiều thread truy cập lần đầu chỉ một lần khởi tạo an toàn. {{PUBLICATION}} cho phép nhiều thread tính đồng thời nhưng chỉ một kết quả được lưu (initializer có thể chạy hơn một lần). {{NONE}} bỏ đồng bộ và chỉ an toàn nếu object được truy cập một thread. Không chọn NONE chỉ để “tối ưu” khi chưa đo và chưa chứng minh thread confinement.

### Lazy và lateinit khác nhau
| Đặc tính | {{lazy}} | {{lateinit}} |
|---|---|---|
| Khai báo | {{val}} | {{var}} |
| Ai cung cấp giá trị | Initializer chạy ở lần đọc đầu | Code/framework gán sau |
| Trước khi khởi tạo | Không đọc được trước lần dùng | Đọc sớm ném {{UninitializedPropertyAccessException}} |
| Null / primitive | Thường dùng non-null reference; không dành cho primitive | Không nullable, không dùng primitive |
| Thread safety | Có mode rõ ràng, mặc định synchronized | Không tự đồng bộ |

Một lazy initializer ném exception thì lần truy cập sau sẽ thử chạy initializer lại; side effect một phần có thể lặp. Vì vậy initializer nên ít side effect, hoặc xử lý tính idempotent. {{lateinit}} có {{::property.isInitialized}} trong phạm vi phù hợp để kiểm tra, nhưng kiểm tra rồi dùng vẫn có race nếu thread khác có thể thay đổi property.

### Khi nào dùng và lỗi hay gặp
- Dùng lazy cho cache cấu hình bất biến hoặc đối tượng tốn chi phí tạo, không dùng để che giấu dependency cần constructor injection.
- Dùng lateinit hạn chế cho tích hợp framework/test khi constructor injection không khả thi; trong service Spring, constructor injection thường rõ và an toàn hơn.
- Không tạo lazy phụ thuộc vào object có vòng đời ngắn hơn: property có thể giữ reference stale lâu hơn request/session.
- Delegate tự viết nên có tên và semantics dễ tìm. Cache không có invalidation dễ trả dữ liệu cũ vô thời hạn.

### Ví dụ đời thực
Một service Kotlin khởi tạo parser schema 180 ms cho mỗi request vì thuộc tính được tạo trong hàm xử lý. Ở 900 request/giây, CPU tăng 22% và p95 tăng từ 95 lên 210 ms. Team chuyển parser thành {{val parser by lazy}} trên singleton service, initializer không có side effect và object an toàn dùng đồng thời. Warm-up tạo parser một lần; p95 về 102 ms, CPU giảm 16%. Một test song song gọi service trước đó dùng mode NONE và đôi lúc thấy parser khởi tạo hai lần; đổi về mặc định synchronized và thêm kiểm tra gọi initializer đúng một lần đã loại bỏ lỗi. Họ không dùng {{lateinit}} vì parser là dependency do chính ứng dụng tạo, không phải framework inject.

### Trả lời mẫu khi phỏng vấn
“Delegation tách cách property được lưu hoặc khởi tạo khỏi class sử dụng nó. Lazy là val được tạo ở lần đọc đầu, mặc định đồng bộ để nhiều thread không khởi tạo cùng lúc; Publication cho phép initializer chạy nhiều lần nhưng chỉ publish một kết quả, còn None chỉ hợp lệ khi chắc chắn thread-confined. Lateinit là var non-null được gán sau bởi framework hoặc test; nó không có initializer và đọc quá sớm sẽ ném UninitializedPropertyAccessException. Tôi ưu tiên constructor injection cho dependency ứng dụng vì thứ tự khởi tạo rõ. Lazy hợp với cache bất biến, initializer ít side effect; tôi tránh dùng nó để giấu lỗi cấu hình hoặc giữ dữ liệu request quá lâu. Với delegate tự viết, tôi ghi rõ invalidation và thread-safety, vì property syntax không làm những vấn đề đó biến mất.”

> Senior tip: nếu lazy chứa kết quả cấu hình có thể đổi khi ứng dụng chạy, thêm chính sách refresh/invalidation có kiểm thử; lazy thuần chỉ khởi tạo một lần và không phải cache có hạn sử dụng.`,
  follow: ['Initializer của {{lazy(PUBLICATION)}} có thể chạy bao nhiêu lần?', 'Vì sao constructor injection thường tốt hơn {{lateinit}} trong Spring?', 'Khi nào {{LazyThreadSafetyMode.NONE}} là hợp lệ?'],
  tags: ['Kotlin', 'delegation', 'lazy', 'lateinit', 'concurrency']
},
{
  id: 'kotlin-033', topic: 'kotlin', level: 'mid',
  q: 'Bạn thiết kế hàm Kotlin có nhiều tham số mặc định để Java và Kotlin cùng gọi ra sao? Phân biệt named arguments, overload do @JvmOverloads sinh ra và nguy cơ tương thích API.',
  a: `**Tóm tắt:** Kotlin hỗ trợ named arguments và default arguments, nhưng Java không gọi được cú pháp tên tham số hay tự bỏ qua tham số. Với Java, cần overload tường minh, builder, hoặc {{@JvmOverloads}} để compiler sinh các overload từ cuối danh sách tham số có mặc định. Compiler thường phát sinh hàm synthetic để áp dụng default; thay đổi biểu thức mặc định có thể đổi hành vi caller Kotlin đã biên dịch nếu caller vẫn gọi hàm đó. Thay đổi chữ ký hoặc overload có thể phá binary compatibility, nên cần kiểm tra ABI thực tế.

### Kotlin và Java gọi khác nhau thế nào
Default argument là quy tắc compiler Kotlin áp dụng khi biên dịch call site; JVM không tự thực thi “tham số mặc định”. Compiler tạo hàm phụ trợ để Kotlin truyền mask/default marker. Java nhìn thấy method có đủ tham số, nên không thể bỏ tham số như Kotlin.

~~~kotlin
class ReportClient {
    @JvmOverloads
    fun fetch(path: String, timeoutMs: Long = 2_000, trace: Boolean = false) { }
}
~~~

Kotlin gọi {{fetch("/daily", trace = true)}} nhờ named arguments, Java không có khả năng này. {{@JvmOverloads}} sinh overload tương đương {{fetch(path, timeoutMs)}} và {{fetch(path)}} bằng cách bỏ dần tham số mặc định từ cuối. Nó không sinh mọi tổ hợp; muốn bỏ timeout nhưng vẫn truyền trace thì Java cần gọi đủ ba tham số hoặc dùng builder/API riêng.

### Lựa chọn API
| Cách | Ưu điểm | Hạn chế |
|---|---|---|
| Default args | Gọn cho Kotlin caller | Java không áp dụng default |
| {{@JvmOverloads}} | Tạo overload Java thuận tiện | Có thể sinh nhiều method, không hỗ trợ mọi tổ hợp |
| Builder / options object | Tùy chọn rõ, mở rộng tốt | Thêm kiểu và boilerplate |
| Overload tự viết | Chữ ký kiểm soát chính xác | Dễ trùng hoặc khó bảo trì |

Nếu thư viện public có nhiều tùy chọn thay đổi theo thời gian, options object hoặc builder thường ổn định hơn việc thêm nhiều tham số. Java có thể dùng builder; Kotlin vẫn có thể dùng named arguments để khởi tạo cấu hình.

### Pitfall về overload và tương thích
- Thêm overload thủ công trùng với overload do {{@JvmOverloads}} sinh sẽ gây platform declaration clash.
- Kotlin caller thường gọi hàm synthetic {{\$default}} để thư viện áp dụng giá trị mặc định; đổi biểu thức mặc định có thể đổi hành vi caller cũ mà không cần rebuild. Tuy nhiên, xóa/thay đổi tham số hoặc overload có thể làm caller cũ không liên kết được.
- Tham số nullable có default null khác với overload vắng tham số; reflection/framework có thể phân biệt chúng.
- Tên tham số Kotlin có thể được Java compiler dùng trong metadata mới, nhưng không nên coi named argument Java là API ổn định phổ quát.
- Annotation trên constructor/function nhiều tham số cần kiểm tra chính xác chữ ký mà Java và framework nhìn thấy.

### Ví dụ đời thực
Một SDK nội bộ Kotlin cung cấp hàm gửi email với 7 tham số tùy chọn. Kotlin caller dùng named arguments dễ đọc, nhưng Java service phải truyền đủ giá trị, nên mỗi team tự điền timeout và retry khác nhau. Sau 3 tháng có 4 cấu hình retry không thống nhất; timeout p99 dao động từ 2 đến 15 giây. Team gom tùy chọn thành {{MailOptions}} có default rõ ràng, cung cấp builder Java và giữ một overload {{send(to, body)}} đơn giản. Số cấu hình rời giảm còn một, compile test cho Java/Kotlin chạy trong CI; khi thêm tùy chọn metrics, không cần sửa mọi caller.

### Trả lời mẫu khi phỏng vấn
“Default argument và named argument chủ yếu là tiện ích compiler Kotlin; Java không thể gọi bằng tên tham số hay tự bỏ đối số. Nếu Java caller cần dùng, tôi cân nhắc @JvmOverloads để sinh overload bằng cách bỏ các tham số mặc định ở cuối, nhưng nó không sinh mọi tổ hợp. Với API public có nhiều tùy chọn, tôi thường gom chúng vào options object hoặc builder, vì thêm tham số mới ít gây bùng nổ overload và Java caller vẫn đọc rõ. Tôi cũng tránh định nghĩa overload trùng với overload sinh tự động. Trên JVM, Kotlin thường phát sinh hàm synthetic để áp dụng default; caller đã biên dịch vẫn có thể gọi hàm đó nên thay giá trị mặc định có thể đổi hành vi mà không rebuild caller. Nhưng đổi chữ ký có thể phá liên kết, vì vậy tôi kiểm tra ABI và có compile test Java/Kotlin.”

> Senior tip: với thư viện đa ngôn ngữ, kiểm tra API bằng một Java consumer tối giản trong CI; đừng suy luận khả năng tương thích Java chỉ từ cú pháp Kotlin đẹp.`,
  follow: ['{{@JvmOverloads}} sinh overload theo quy tắc nào?', 'Khi thay đổi giá trị mặc định, caller Kotlin đã biên dịch trước có thể chịu ảnh hưởng thế nào?', 'Khi nào builder tốt hơn một hàm có nhiều tham số mặc định?'],
  tags: ['Kotlin', 'Java interop', 'default arguments', 'JvmOverloads', 'API design']
},
{
  id: 'kotlin-034', topic: 'kotlin', level: 'senior',
  q: 'Một DTO Kotlin có annotation Spring/JPA/Bean Validation nhưng framework không nhận annotation. Bạn điều tra use-site target thế nào và chọn @field:, @get:, @param: ra sao?',
  a: `**Tóm tắt:** Kotlin property có thể tạo nhiều phần tử JVM khác nhau: constructor parameter, backing field, getter và setter. Annotation gắn lên property trong source không phải lúc nào cũng nằm ở phần tử mà Java framework đang đọc. Use-site target như {{@field:}}, {{@get:}} và {{@param:}} chỉ rõ vị trí phát annotation; chọn đúng theo cách framework dùng reflection hoặc validation, rồi xác minh bằng bytecode và integration test.

### Vì sao cùng một property có nhiều đích
Trong Java, field, method và constructor parameter là các thành phần tách biệt. Kotlin gom chúng dưới cú pháp property để code gọn, nhưng framework Java có thể quét một trong các thành phần đó. Ví dụ JPA có thể dùng field access nếu {{@Id}} đặt trên field, hoặc property access nếu annotation ở getter. Bean Validation có thể kiểm tra field hoặc getter, còn Jackson/Kotlin module thường dựa vào constructor parameter và metadata Kotlin.

~~~kotlin
data class CreateUserRequest(
    @field:NotBlank // validator quét backing field cho bean validation thông thường
    @field:Email
    val email: String
)
~~~

Không sao chép máy móc hai annotation trên: ví dụ cần chọn theo cách validation được cấu hình và annotation hỗ trợ target nào. Với JPA, giữ nhất quán access strategy: nếu {{@Id}} nằm trên field thì các mapping annotation khác thường đặt ở field; trộn field/getter có thể làm Hibernate chọn strategy hoặc mapping ngoài dự kiến.

### Các target thường gặp
| Target | JVM element | Ví dụ khi có thể cần |
|---|---|---|
| {{@field:}} | backing field | JPA field access, validator quét field |
| {{@get:}} | getter | JPA property access, framework đọc JavaBean getter |
| {{@param:}} | constructor parameter | constructor binding/deserialization |
| {{@set:}} | setter | framework gọi setter hoặc annotation setter-specific |
| {{@property:}} | Kotlin metadata | công cụ hiểu metadata Kotlin; không phải Java field/getter reflection thông thường |

### Quy trình điều tra
1. Xác định framework và thời điểm: validation không chạy ở request binding, Hibernate bỏ qua mapping, hay Spring không tạo bean?
2. Xác định framework quét constructor parameter, field, getter hay metadata. Đọc docs của phiên bản đang dùng, vì behavior phụ thuộc thư viện.
3. Dùng {{javap -v}} hoặc IDE decompiler để xem RuntimeVisibleAnnotations nằm trên phần tử nào.
4. Viết integration test với giá trị vi phạm constraint hoặc kiểm tra mapping thực tế; unit test Kotlin không chứng minh reflection của framework.

### Lỗi hay gặp
- Đặt {{@NotBlank}} lên property nhưng framework đọc field/getter khác nên request sai vẫn qua.
- Đặt {{@Column}} ở getter trong khi {{@Id}} dùng field access, gây mapping không nhất quán.
- Nhầm Kotlin non-null với validation: {{String}} không đồng nghĩa chuỗi không rỗng; dữ liệu {{\"\"}} vẫn là non-null.
- Bean Validation cần dependency/provider và được gọi ở đúng ranh giới (ví dụ {{@Valid}}); annotation đứng riêng không tự kiểm tra mọi đối tượng.
- Annotation có nhiều target mặc định khác nhau giữa các phiên bản Kotlin; dùng target tường minh cho API framework quan trọng.

### Ví dụ đời thực
API đăng ký người dùng Kotlin có {{@NotBlank val email: String}} nhưng gửi chuỗi rỗng vẫn tạo tài khoản. Team ban đầu nghĩ compiler null safety đã bảo vệ, trong khi {{\"\"}} không null; đồng thời annotation được phát ở target constructor mà cấu hình validator đang đọc field. Tỷ lệ account không có email hợp lệ đạt 0,8% trong một tuần. Họ xác nhận bằng {{javap -v}}, chuyển annotation sang {{@field:NotBlank}} và {{@field:Email}}, thêm {{@Valid}} ở request body, rồi viết test HTTP qua Spring context cho null, chuỗi rỗng và email sai định dạng. Sau deploy, lỗi dữ liệu đầu vào về 0 trong 30 ngày; validation trả 400 trước khi gọi repository.

### Trả lời mẫu khi phỏng vấn
“Kotlin property là cú pháp gộp, nhưng JVM có thể có constructor parameter, field, getter và setter riêng. Framework Java thường quét một trong các phần tử đó, nên annotation có thể nằm sai chỗ dù source nhìn hợp lý. Tôi bắt đầu bằng việc xác định framework đọc field hay getter; với JPA tôi đặc biệt giữ access strategy nhất quán dựa trên vị trí @Id. Sau đó dùng use-site target như @field: hoặc @get: tường minh, kiểm tra bytecode bằng javap, và viết integration test đi qua đúng Spring/Hibernate. Tôi cũng phân biệt null safety với validation: String không nullable vẫn có thể là chuỗi rỗng, và annotation chỉ chạy khi Bean Validation được gọi đúng cách. Cách này tìm được nguyên nhân thay vì thêm annotation ngẫu nhiên.”

> Senior tip: với DTO đầu vào, dùng test HTTP qua framework để xác nhận constraint thực sự chạy; test constructor Kotlin đơn thuần không kiểm tra annotation discovery hay wiring của validator.`,
  follow: ['Khi {{@Id}} đặt trên field, Hibernate thường chọn access strategy nào?', 'Kotlin non-null có thay thế {{@NotBlank}} không?', 'Bạn xác minh annotation nằm trên field hay getter bằng công cụ nào?'],
  tags: ['Kotlin', 'annotations', 'use-site target', 'Spring', 'JPA', 'validation']
},
{
  id: 'kotlin-035', topic: 'kotlin', level: 'mid',
  q: 'Trong API Kotlin/JVM, bạn dùng {{Unit}} và {{Nothing}} để mô tả kết quả thế nào? So sánh với void và Java Void, và giải thích ảnh hưởng tới control flow, generic và Java caller.',
  a: `**Tóm tắt:** {{Unit}} là kiểu có đúng một giá trị hữu ích là {{Unit}}, thường dùng cho hàm không trả dữ liệu; trên JVM, hàm Unit thường ánh xạ thành {{void}}. {{Nothing}} là kiểu không có giá trị nào: hàm trả Nothing không thể hoàn tất bình thường, vì nó luôn ném lỗi, lặp vô hạn hoặc kết thúc luồng điều khiển. {{Nothing}} giúp compiler hiểu nhánh không thể đi tiếp và suy luận kiểu, còn {{java.lang.Void}} là class Java thường dùng làm placeholder generic chứ không đồng nghĩa hoàn toàn với Unit.

### Unit: hoàn tất nhưng không có kết quả
Hàm {{fun save(): Unit}} vẫn hoàn tất bình thường; kết quả duy nhất của nó không mang thông tin nghiệp vụ. Kotlin thường cho phép bỏ ghi rõ Unit ở chữ ký. Điều này khác hàm không bao giờ trả về: hàm save có thể chạy xong rồi caller tiếp tục.

~~~kotlin
fun audit(message: String): Unit { println(message) }
fun fail(message: String): Nothing = throw IllegalStateException(message)

fun requireUser(user: User?): User = user ?: fail(\"user missing\")
~~~

Trong expression {{user ?: fail(...)}} nhánh trái trả User, nhánh phải có kiểu Nothing; vì Nothing là subtype của mọi kiểu, toàn biểu thức vẫn có kiểu User. Compiler biết sau fail không tồn tại giá trị để gán.

### Nothing và Nothing?
{{Nothing}} không có instance và là bottom type (kiểu đáy trong hệ kiểu): có thể dùng ở vị trí cần bất kỳ kiểu nào vì nó không cung cấp giá trị. {{Nothing?}} chỉ có một giá trị là null; nó thường xuất hiện trong biểu thức suy luận kiểu khi nhánh chỉ có null. Đừng dùng Nothing để che một hàm thực tế có thể trả về bình thường; chữ ký sẽ nói sai hợp đồng.

| Kotlin | Ý nghĩa | Gần tương đương JVM/Java |
|---|---|---|
| {{Unit}} | Hoàn tất, không có dữ liệu kết quả | Thường là {{void}} |
| {{Nothing}} | Không thể trả về bình thường | Không có kiểu Java tương đương trực tiếp |
| {{Nothing?}} | Giá trị chỉ có thể là null | Không tương đương {{Void}} một cách tổng quát |
| {{java.lang.Void}} | Class placeholder, không có instance hữu ích | Hay dùng làm generic type |

### Java interop và generic
Java method {{void send()}} được Kotlin gọi như hàm trả Unit. Nhưng Java generic như {{CompletableFuture<Void>}} thường biểu diễn “không có payload”; Kotlin caller vẫn cần xử lý null/Unit theo chữ ký thư viện cụ thể. Không nên thay tùy tiện {{Unit}} bằng {{Void}} trong API Kotlin: Java sẽ thấy các kiểu và overload khác nhau. Khi thiết kế API dùng chung, chạy compile test từ Java để xem chữ ký và giá trị callback thực tế.

### Lỗi hay gặp
- Dùng {{Nothing}} cho hàm trả null: phải là {{Nothing?}} hoặc kiểu nullable thực sự.
- Nghĩ {{Unit}} đồng nghĩa với “không thể thất bại”; hàm Unit vẫn có thể ném exception.
- Trả {{null}} để giả lập void trong generic Java làm hợp đồng khó hiểu.
- Dùng hàm Nothing cho nhánh hiếm nhưng có thể hoàn tất, khiến caller và compiler dựa trên giả định sai.
- Trong coroutine, {{await()}} trả kiểu generic của kết quả; việc Java API dùng {{Void}} không đảm bảo tự động biến thành Unit ở mọi wrapper.

### Ví dụ đời thực
Một thư viện xử lý cấu hình Kotlin có helper {{missing(): Nothing}} ném lỗi nếu thiếu khóa bắt buộc. Trước đó code trả null rồi mỗi caller tự kiểm tra; trong 12 module có 3 caller bỏ sót check, khiến 47 request/ngày lỗi muộn khi dùng cấu hình. Sau khi đổi helper thành Nothing và dùng {{value ?: missing()}} ở ranh giới, compiler buộc mọi đường đi thành giá trị không-null hoặc dừng bằng lỗi có tên khóa. Số lỗi cấu hình chuyển thành lỗi startup rõ ràng, không còn phát sinh ở request; thời gian điều tra trung bình giảm từ 35 xuống 8 phút. Một Java caller cần xử lý đã được cung cấp thêm exception API rõ ràng thay vì lộ helper Nothing như một kiểu Java kỳ lạ.

### Trả lời mẫu khi phỏng vấn
“Unit biểu thị hàm hoàn tất nhưng không đưa dữ liệu hữu ích; trên JVM nó thường tương ứng void. Nothing biểu thị hàm không thể trả về bình thường, ví dụ hàm luôn throw. Nhờ Nothing là subtype của mọi kiểu, tôi có thể dùng hàm fail trong nhánh Elvis hoặc nhánh when mà compiler vẫn suy luận kiểu kết quả chính xác. Nothing? khác vì chỉ chứa null. Java Void chủ yếu là class placeholder cho generic như CompletableFuture<Void>, không nên coi nó là bản dịch chính xác của Unit. Khi API cần Java gọi, tôi kiểm tra chữ ký bytecode và thêm facade nếu kiểu Kotlin quá khác lạ. Tôi cũng không dùng Nothing cho hàm có đường chạy bình thường, và nhớ rằng Unit vẫn có thể ném exception.”

> Senior tip: dùng hàm fail trả Nothing ở biên validate để tạo lỗi sớm, có ngữ cảnh; đừng dùng nó thay cho kiểu kết quả nghiệp vụ như Either/Result khi lỗi là trạng thái bình thường cần caller xử lý.`,
  follow: ['Vì sao nhánh {{Nothing}} vẫn tương thích với biểu thức có kiểu {{User}}?', '{{Nothing?}} chỉ có thể chứa giá trị nào?', 'Java {{CompletableFuture<Void>}} được Kotlin nhìn như thế nào trong thư viện bạn đang dùng?'],
  tags: ['Kotlin', 'Unit', 'Nothing', 'Java interop', 'type system']
},
{
  id: 'kotlin-036', topic: 'kotlin', level: 'senior',
  q: 'Kotlin gọi Java API trả về {{List<String>}} không có chú thích nullability: phần tử bên trong danh sách có thể null không, và bạn xử lý collection từ Java chứa phần tử null ra sao?',
  a: `**Tóm tắt:** Java generic không mang thông tin nullability của phần tử trong bytecode trừ khi có chú thích type-use đáng tin (JSR-305, JSpecify…). Kotlin hiểu phần tử theo kiểu khai báo (non-null nếu Java viết String), nhưng trên JVM phần tử vẫn có thể là null. Hãy kiểm tra và lọc phần tử null ngay ở ranh giới Java–Kotlin, đừng để null trôi sâu vào miền nghiệp vụ.

### Kiểu container và kiểu phần tử
Khi Java method khai báo {{List<String>}} mà không chú thích nullability, Kotlin import nó thành {{List<String>!}}: tham chiếu chính danh sách là platform type, compiler không bắt kiểm tra null trên danh sách. Kiểu phần tử {{String}} bên trong được Kotlin hiểu là non-null theo khai báo Java, nhưng **JVM không ép điều này khi chạy** — generic bị xóa kiểu (type erasure), một danh sách Java hoàn toàn có thể chứa phần tử null dù Kotlin nghĩ là non-null.

Nếu Java dùng chú thích type-use {{List<@Nullable String>}} và compiler Kotlin được cấu hình đọc chú thích đó, Kotlin hiểu phần tử là nullable: phần tử kiểu {{String?}}. Nếu chú thích trên container {{@Nullable List<String>}} thì chính danh sách có thể null, còn phần tử non-null theo khai báo. Cần phân biệt rõ hai vị trí: chú thích trên container nói về chính danh sách, chú thích trên kiểu phần tử nói về mỗi phần tử bên trong.

### Mã minh hoạ xử lý phần tử null
~~~kotlin
// Java: List<String> getTags() không có chú thích nullability
val tags: List<String> = javaClient.getTags() // tham chiếu platform type, phần tử non-null theo khai báo nhưng có thể null thật

// Sai: giả định phần tử không null
val firstLength = tags[0]?.length // có thể NPE nếu phần tử đầu là null

// Đúng: xử lý phần tử null ngay ở ranh giới
val safeTags = tags.filterNotNull().map { it.trim().lowercase() }
val mandatory = tags.firstOrNull() ?: throw IllegalArgumentException("Danh sách tag không được để trống")
~~~

### Các cách xử lý collection Java
- {{filterNotNull()}}: loại phần tử null, dùng khi null có ý nghĩa "bỏ qua".
- {{mapNotNull()}}: biến đổi và loại null trong một lần.
- {{requireNotNull()}} hoặc {{checkNotNull()}}: phần tử bắt buộc, null là lỗi dữ liệu → ném lỗi rõ ràng ngay ranh giới.
- Không truyền thẳng collection Java mutable sâu vào domain; đổi thành danh sách Kotlin read-only đã xử lý.
- Với Java {{Optional<T>}}: Kotlin thấy {{Optional<T>!}}, dùng {{orElse(null)}} rồi xử lý kiểu nullable, đừng gọi {{get()}} tuỳ tiện.
~~~kotlin
val ten = javaClient.findTen(id)?.orElse(null) // String? an toàn
~~~

### Bảng lựa chọn xử lý phần tử null
| Tình huống | Cách xử lý |
|---|---|
| Phần tử null có ý nghĩa bỏ qua | {{filterNotNull()}} / {{mapNotNull()}} |
| Phần tử bắt buộc, null là lỗi dữ liệu | {{requireNotNull()}} hoặc ném exception có thông báo |
| Không chắc phần tử null | Xử lý như kiểu nullable {{String?}} toàn đường dẫn |
| Chính danh sách có thể null | Kiểm tra {{tags ?: emptyList()}} trước khi duyệt |

### Pitfall production
- {{List<String>}} từ Java có thể chứa phần tử null; code Kotlin tin non-null thì NPE khi truy cập phần tử.
- {{filterNotNull()}} lặng lẽ loại dữ liệu, có thể làm thiếu báo cáo hoặc thống kê sai.
- Các thư viện Java chú thích nullability khác nhau; xác nhận compiler Kotlin đọc được bộ chú thích mà dự án dùng.
- Collection Java mutable có thể bị sửa đổi sau khi đưa sang Kotlin; sao chép ra danh sách Kotlin không thay đổi.

### Ví dụ đời thực
Một hệ thống đặt hàng (Spring Boot 3, Kotlin 1.9) gọi SDK Java của đối tác vận tải: getTrackingCodes(orderId) trả {{List<String>}} không chú thích. Team viết Kotlin xử lý các phần tử của danh sách bằng map, giả định phần tử non-null.
- **Triệu chứng:** đợt khuyến mãi, khoảng 08:30–09:15 có 1.040 lỗi {{NullPointerException}} tại TrackingService.kt:42, tỷ lệ 500 API POST /shipments tăng từ 0,2% lên 3,8% (khoảng 900 đơn/giờ bị ảnh hưởng), dashboard doanh thu giảm 12% so với cùng khung giờ hôm trước.
- **Điều tra:** theo requestId trong hệ thống log tập trung (ELK) thấy stack trace NPE khi gọi toUpperCase trên phần tử null; metric số request status 500 đỉnh cùng lúc. Dữ liệu đơn hàng có mã vận tải trống khiến SDK trả danh sách chứa phần tử null.
- **Nguyên nhân gốc:** Kotlin coi kiểu phần tử {{String}} là non-null theo khai báo Java, nhưng JVM không ép nullability của phần tử generic. Phần tử null đi sâu vào code Kotlin và NPE xảy ra tại điểm dùng, chứ không phải tại ranh giới.
- **Cách xử lý:** (1) khai báo {{val codes: List<String?> = javaClient.getTrackingCodes(orderId)}}; (2) tại adapter: lọc phần tử null rồi biến đổi; (3) bỏ mã vận tải null khi theo dõi, hiển thị "Chưa có mã"; (4) viết contract test với fixture mã vận tải null.
- **Kết quả đo được:** sau deploy, lỗi NPE liên quan mã vận tải giảm về 0 trong 14 ngày theo dõi, tỷ lệ 500 API POST /shipments về 0,2%, dashboard hoạt động bình thường.

### Trả lời mẫu khi phỏng vấn
"Khi gọi Java API trả collection không có chú thích nullability, Kotlin biết tham chiếu danh sách có thể null (platform type) và phần tử theo kiểu khai báo, nhưng JVM không ép nullability của phần tử generic khi chạy. Do đó {{List<String>}} từ Java vẫn có thể chứa phần tử null, và NPE có thể xảy ra ở điểm dùng chứ không phải ranh giới. Tôi xử lý ngay ở ranh giới: coi tham chiếu như nullable, dùng {{filterNotNull()}} hay {{mapNotNull()}} để loại phần tử null, dùng {{requireNotNull()}} nếu phần tử bắt buộc, và chuyển sang danh sách Kotlin read-only đã xử lý trước khi đưa vào domain. Tôi không gọi {{Optional.get()}} tuỳ tiện và viết contract test với fixture null để bắt lỗi sớm, chứ không để NPE xảy ra muộn bên trong service. Với collection Java mutable, tôi luôn sao chép ra danh sách Kotlin read-only để tránh dữ liệu bị thay đổi sau khi truyền qua ranh giới. Khi phải xử lý phần tử bắt buộc, tôi dùng {{requireNotNull()}} để ném lỗi rõ ràng ngay lập tức, còn khi null chỉ là dữ liệu hợp lệ bỏ qua thì dùng {{filterNotNull()}} để loại; chọn theo ý định nghiệp vụ chứ không tự bỏ. Sau khi chuyển sang danh sách Kotlin read-only, toàn bộ code nghiệp vụ chỉ thấy kiểu non-null theo khai báo, nên không còn NPE ở điểm dùng, và tôi kiểm tra qua contract test với fixture chứa null để phát hiện sớm các trường hợp lệch giữa chú thích và dữ liệu thực tế."

> Senior tip: coi mọi collection từ Java là có thể chứa phần tử null cho đến khi có chú thích type-use đáng tin và test thực tế; xử lý null ở adapter một lần, đừng để nullable lan toàn miền nghiệp vụ.
`,

  follow: ['Kotlin phân biệt chú thích trên container {{@Nullable List<String>}} và trên kiểu phần tử {{List<@Nullable String>}} như thế nào?', 'Java {{Optional<T>}} gặp Kotlin thì xử lý ra sao?', 'Vì sao không nên truyền thẳng collection Java mutable vào domain?'],
  tags: ['null safety', 'platform types', 'Java generics', 'collections']
},
{
  id: 'kotlin-037', topic: 'kotlin', level: 'lead',
  q: 'Bật virtual thread trong Spring Boot 3 thì @Transactional JDBC và SecurityContext còn chạy đúng không, và khác nhau thế nào với coroutine suspend?',
  a: `**Tóm tắt:** Virtual thread vẫn là luồng JVM, nên dữ liệu gắn với luồng (ThreadLocal — gồm transaction JDBC, SecurityContext, MDC) được giữ trong suốt cuộc gọi blocking; coroutine suspend tạm nhường luồng và có thể tiếp tục trên luồng khác, làm mất ThreadLocal trừ khi truyền rõ ràng. Chọn virtual thread để giữ mã blocking Java/JDBC, chọn coroutine khi cần structured concurrency và hủy tác vụ tự động.

### Virtual thread giữ ThreadLocal
Virtual thread gắn (mount) và tháo (unmount) khỏi luồng chở (carrier thread), nhưng dữ liệu ThreadLocal gắn với chính virtual thread, không phải luồng chở. Khi endpoint chạy trên virtual thread và gọi cơ sở dữ liệu block, TransactionSynchronizationManager của Spring (dùng ThreadLocal để giữ transaction JDBC/JPA) vẫn thấy transaction hiện tại, nên {{@Transactional}} chạy đúng và rollback khi lỗi. SecurityContext và MDC request id cũng còn nguyên trong suốt vòng đời request.

Mã ví dụ:
~~~kotlin
// Virtual thread, Spring Boot 3.2+: không đổi mã blocking
@GetMapping("/orders/{id}")
fun get(@PathVariable id: Long): OrderDto = service.load(id) // @Transactional JDBC vẫn theo ThreadLocal

// Coroutine suspend: khác cơ chế
suspend fun get(@PathVariable id: Long): OrderDto =
    withContext(Dispatchers.IO) { service.load(id) } // coroutine có thể tiếp tục trên luồng khác
~~~

### Khi coroutine mất ngữ cảnh gắn luồng
{{@Transactional}} của Spring với JDBC/JPA giữ transaction trong ThreadLocal. Coroutine suspend tại điểm chờ (suspension point) rồi tiếp tục trên luồng khác → ngữ cảnh transaction không theo được, rollback có thể không đúng, SecurityContext mất authentication, MDC mất request id. Với coroutine cần truyền rõ ràng: MDC qua kotlinx-coroutines-slf4j, SecurityContext theo cơ chế truyền ngữ cảnh của Spring 6, hoặc gói thao tác cơ sở dữ liệu trong một coroutine trên cùng dispatcher và dùng TransactionTemplate. WebFlux + R2DBC dùng TransactionalOperator vì transaction được giữ trong Reactor Context, không phải ThreadLocal.

### Virtual thread và rủi ro pinning
Lệnh {{synchronized}} quanh thao tác I/O có thể làm virtual thread bị "pin" (ghim) vào luồng chở, không unmount được khi block → mất lợi ích virtual thread (JDK 21–23; JDK 24 JEP 491 giảm giới hạn này). Khuyên dùng {{ReentrantLock}} thay {{synchronized}} khi cần khóa quanh I/O. Virtual thread cũng không làm cơ sở dữ liệu nhanh hơn; pool kết nối và giới hạn downstream vẫn là nút thắt, cần bulkhead (HikariCP pool, semaphore).

### Bảng so sánh ngữ cảnh gắn luồng
| Tiêu chí | Virtual thread | Coroutine suspend |
|---|---|---|
| ThreadLocal (transaction, SecurityContext, MDC) | Được giữ | Mất khi resume trên luồng khác, cần truyền rõ ràng |
| @Transactional JDBC | Chạy đúng theo ThreadLocal | Có thể mất transaction, cần cách xử lý riêng |
| Hủy tác vụ | Thủ công | Tự động qua structured concurrency |
| Mã blocking JDBC | Giữ nguyên, chạy trên virtual thread | Ép sang {{Dispatchers.IO}} cho phần block |

### Chọn cái nào trong Spring Boot 3
- Codebase chủ yếu Java, dùng JDBC/RestTemplate, muốn thay đổi ít mã: bật {{spring.threads.virtual.enabled=true}} và dùng virtual thread.
- Codebase Kotlin, cần async/await, Flow, hủy tác vụ tự động khi yêu cầu hủy: dùng coroutine.
- Trộn cả hai trong cùng một request làm ngữ cảnh khó theo dõi và debug; hãy chọn một mô hình cho mỗi ranh giới.

### Ví dụ đời thực
Một API gateway Spring Boot 3.2 chuyển từ Tomcat thread pool (200 luồng) sang virtual thread để xử lý burst 10.000 request/giây.
- **Trước khi chuyển:** p99 800ms, 200 luồng thực, CPU 60%, nhiều request chờ luồng trống.
- **Sau khi bật virtual thread:** p99 120ms, khoảng 15.000 virtual thread nhưng chỉ 48 luồng chở (số lõi CPU), CPU 35%.
- **Vấn đề phát hiện:** một endpoint gọi stored procedure MySQL có lệnh {{synchronized}} quanh kết nối → pin luồng chở. Dưới tải 5.000 request/giây, luồng chở bị cạn, p99 nhảy lên 5 giây. JFR ghi nhận sự kiện {{jdk.VirtualThreadPinned}}.
- **Cách xử lý:** thay {{synchronized}} bằng {{ReentrantLock}}, tăng pool HikariCP từ 20 lên 50 kết nối.
- **Kết quả đo được:** p99 ổn định 150ms, throughput 12.000 request/giây, không cần thêm máy. Nếu viết lại bằng coroutine suspend + WebClient/R2DBC cũng đạt tương tự nhưng phải viết lại 15 endpoint; virtual thread chỉ đổi cấu hình và sửa pinning. Trong toàn bộ trường hợp này, @Transactional JDBC vẫn rollback đúng vì virtual thread giữ ThreadLocal — điều coroutine suspend không tự làm được.

### Trả lời mẫu khi phỏng vấn
"Virtual thread là luồng JVM thực nhưng rẻ, mount/unmount trên luồng chở; dữ liệu ThreadLocal gắn với virtual thread nên @Transactional JDBC, SecurityContext và MDC vẫn hoạt động khi gọi cơ sở dữ liệu block, chỉ cần bật cấu hình Spring Boot 3.2. Coroutine suspend của Kotlin tạm nhường luồng tại điểm chờ và có thể tiếp tục trên luồng khác, nên ThreadLocal bị mất: transaction JDBC có thể không rollback đúng, SecurityContext và MDC mất. Tôi chọn virtual thread khi codebase chủ yếu Java, dùng JDBC, muốn thay đổi ít mã; chọn coroutine khi codebase Kotlin, cần async/await, Flow và hủy tác vụ tự động. Cảnh báo: synchronized quanh I/O trên virtual thread (JDK 21–23) gây pin luồng chở, hãy dùng ReentrantLock; virtual thread cũng không làm cơ sở dữ liệu nhanh hơn, pool kết nối và giới hạn downstream vẫn là nút thắt, cần bulkhead. Nếu trộn cả hai trong cùng một request, ngữ cảnh khó theo dõi và debug — hãy chọn một mô hình cho mỗi ranh giới. Với virtual thread, tôi kiểm tra transaction rollback qua proxy Spring và chạy test có lỗi DB để đảm bảo transaction thực sự rollback đúng, không chỉ dựa trên cấu hình; với coroutine, tôi truyền MDC và SecurityContext rõ ràng qua các công cụ context propagation và viết integration test kiểm tra request có yêu cầu quyền vẫn hoạt động khi coroutine resume trên luồng khác."

> Senior tip: bật virtual thread nếu team viết nhiều Java và dùng JDBC; chuyển sang coroutine khi cần hủy tác vụ, kết hợp bất đồng bộ và codebase đã dùng Kotlin. Đo p99 và số luồng thực tế trước khi quyết định, đừng chỉ tin vào benchmark đơn lẻ.
`,

  follow: ['Bạn phát hiện virtual thread bị pin luồng chở bằng công cụ nào?', 'Transaction JDBC của coroutine suspend có thể mất rollback như thế nào?', 'Khi nào virtual thread không giúp tăng throughput?'],
  tags: ['virtual thread', 'coroutine', 'Spring Boot', 'transaction', 'ThreadLocal']
},
{
  id: 'kotlin-038', topic: 'kotlin', level: 'senior',
  q: 'kotlin-jpa sinh constructor không tham số cho entity Kotlin (không chạy init/initializer): thuộc tính non-null tạm thời null khi Hibernate tạo entity. Thiết kế entity Kotlin có constructor nghiệp vụ thế nào?',
  a: `**Tóm tắt:** Constructor không tham số do plugin kotlin-jpa (no-arg) sinh ra chỉ gọi được qua reflection, **không chạy** khối init và initializer của thuộc tính; Hibernate tạo đối tượng trống rồi gán trường từ ResultSet sau đó. Thuộc tính non-null có thể tạm thời là null, và invariant đặt trong init không được Hibernate tôn trọng. Hãy kết hợp constructor protected không tham số (dành cho JPA) với constructor nghiệp vụ, dùng kiểu nullable cho trường Hibernate gán sau, và kiểm tra equals/hashCode ổn định sau khi persist.

### Constructor sinh bởi kotlin-jpa
~~~kotlin
@Entity
open class Order protected constructor() {
    @Id
    var id: UUID? = null              // Hibernate gán sau khi sinh constructor

    lateinit var code: String         // chưa gán khi constructor no-arg chạy, null tạm thời

    var createdAt: Instant = Instant.now() // initializer KHÔNG chạy trong constructor no-arg

    constructor(code: String) : this() {
        this.code = code
        this.id = UUID.randomUUID()
    }
}
~~~
Hibernate gọi constructor không tham số qua reflection, tạo đối tượng có trường ở giá trị mặc định JVM (null hoặc 0), sau đó gán từng trường từ ResultSet. Khối init của Kotlin chỉ chạy khi constructor Kotlin được gọi theo cách thường, nên **không đặt invariant quan trọng trong init** hay initializer của thuộc tính entity.

### Thuộc tính non-null tạm thời null
- lateinit var code chưa gán: đọc trước khi Hibernate gán sẽ ném {{UninitializedPropertyAccessException}}.
- var createdAt: Instant = Instant.now(): initializer không chạy, trường là null cho đến khi Hibernate gán từ ResultSet.
- Trường nguyên thủy non-null (Int, Long) sẽ là 0 tạm thời, có thể làm sai logic kiểm tra.
- Nên khai báo nullable cho trường Hibernate gán sau (ví dụ var code: String? = null), hoặc chỉ đọc thuộc tính sau khi entity đã được load trong transaction.

### Thiết kế entity Kotlin an toàn
1. Constructor protected không tham số chỉ dành cho Hibernate, không chứa logic nghiệp vụ.
2. Constructor nghiệp vụ gán id và business key, thực hiện validation ngay.
3. equals/hashCode theo business key bất biến (ví dụ mã đơn hàng), **không** theo id (null trước khi persist) và **không** đưa collection lazy.
4. toString chỉ in business key, không chạm quan hệ lazy.
5. Entity khai báo {{open}} (hoặc all-open cho {{jakarta.persistence.Entity}}) để Hibernate tạo proxy lazy.
6. Nếu id do ứng dụng gán, Spring Data thấy id khác null và coi là entity cũ → gọi merge (SELECT trước). Cài {{Persistable}} với cờ {{isNew}} để save dùng persist.

### Pitfall production
- equals dựa trên id: hai entity mới cùng id null có thể bị coi là bằng nhau; trả về false trừ khi cùng instance.
- hashCode thay đổi sau khi Hibernate gán id → đối tượng đã nằm trong {{HashSet}} không còn tìm thấy.
- toString chạm collection lazy → {{LazyInitializationException}} khi log ngoài transaction.
- Validation trong init block không chạy khi Hibernate tạo đối tượng qua constructor không tham số → dữ liệu không hợp lệ có thể được lưu.

### Ví dụ đời thực
Một hệ thống đơn hàng (Spring Boot 3, Hibernate 6, Kotlin) viết entity Order với lateinit var code: String và khối init có require(code.isNotBlank()) { "Mã đơn hàng không được để trống" }.
- **Triệu chứng:** sau deploy, báo cáo đối soát phát hiện 47 đơn hàng không mã trong một ngày; một số request ném {{UninitializedPropertyAccessException}} khi đọc code sớm; dashboard chất lượng dữ liệu báo lỗi.
- **Điều tra:** javap thấy constructor không tham số synthetic sinh bởi kotlin-jpa; log Hibernate thấy entity được tạo qua reflection khi load. Constructor không tham số không chạy init block, nên validate mã trong init không áp dụng đối với entity Hibernate tạo; đồng thời code là null tạm thời cho đến khi Hibernate gán từ ResultSet, và createdAt initializer cũng không chạy.
- **Nguyên nhân gốc:** kotlin-jpa constructor không tham số không chạy init/initializer; Hibernate gán trường sau. Validation đặt trong init hoặc initializer không được áp dụng khi Hibernate tạo đối tượng; thuộc tính non-null tạm thời null.
- **Cách xử lý:** (1) constructor nghiệp vụ constructor(code: String) : this() gán code và gọi require(code.isNotBlank()) ngay; (2) constructor không tham số protected chỉ dành cho Hibernate, không chứa logic; (3) khai báo code nullable hoặc chỉ đọc sau khi load trong transaction; (4) equals/hashCode theo mã đơn hàng (business key), toString chỉ in mã; (5) test: thêm entity vào {{HashSet}}, persist/flush, kiểm tra contains vẫn đúng.
- **Kết quả đo được:** đơn hàng không mã giảm về 0, createdAt đúng, không còn lỗi truy cập thuộc tính sớm, p95 endpoint ổn định.

### Trả lời mẫu khi phỏng vấn
"Constructor không tham số do kotlin-jpa sinh ra chỉ gọi được qua reflection và không chạy khối init hay initializer; Hibernate tạo đối tượng trống rồi gán trường từ ResultSet sau đó. Do đó thuộc tính non-null có thể tạm thời là null, và validation đặt trong init không áp dụng khi Hibernate tạo đối tượng — dữ liệu không hợp lệ có thể lọt qua. Tôi thiết kế entity với constructor protected không tham số chỉ dành cho JPA, cùng constructor nghiệp vụ gán business key và validate ngay; equals/hashCode theo business key bất biến, toString chỉ in business key, entity open để Hibernate tạo proxy. Nếu id do ứng dụng gán, tôi cài Persistable với isNew để Spring Data dùng persist thay vì merge. Trước khi deploy, viết test thêm entity vào HashSet, persist, flush và kiểm tra contains vẫn đúng; không đọc thuộc tính non-null ngay sau khi tạo đối tượng qua constructor không tham số."

> Senior tip: invariant nghiệp vụ phải nằm trong constructor nghiệp vụ, không phải init block; initializer của thuộc tính entity không chạy khi Hibernate dùng constructor không tham số, đừng phụ thuộc vào giá trị mặc định của initializer.
`,

  follow: ['Vì sao kotlin-jpa constructor không tham số không chạy init block?', 'Thuộc tính lateinit của entity có nguy hiểm khi nào?', 'Persistable với isNew giải quyết vấn đề gì?'],
  tags: ['JPA', 'Hibernate', 'kotlin-jpa', 'no-arg', 'entity']
},
{
  id: 'kotlin-039', topic: 'kotlin', level: 'senior',
  q: 'Kotlin code được Java caller gọi và trả về nullable type: Java nhìn thấy annotation nào, và bạn bảo vệ null contract ở ranh giới Kotlin→Java thế nào?',
  a: `**Tóm tắt:** Khi Kotlin khai báo hàm trả về {{String?}}, compiler tự thêm annotation nullability (JetBrains {{@Nullable}}) vào bytecode, nên Java caller biết có thể null. Nếu dùng {{@JvmName}}, {{@JvmStatic}}, overload default argument, hoặc inline, annotation có thể bị xóa/thay đổi; phải kiểm tra bằng javap và test Java thực tế.

### Annotation Kotlin sinh ra
Kotlin biên dịch nullable type thành Java type kèm annotation nullability theo bộ chú thích mà Kotlin dùng mặc định (org.jetbrains.annotations). Java IDE và compiler đọc được annotation này để cảnh báo NPE. Non-null type {{String}} được gắn {{@NotNull}} (hoặc tương đương). Annotation này nằm ở bytecode, không phải Java source.

### Cạm bẫy ở ranh giới Kotlin→Java
- {{@JvmOverloads}} sinh nhiều overload Java; annotation nullability của tham số mặc định có thể không rõ ràng cho Java caller. Nếu tham số Kotlin nullable có default {{null}}, overload Java tương ứng có thể nhận {{null}} và gây NPE nếu Kotlin code giả định non-null.
- {{@JvmStatic}} trên companion/object sinh phương thức static cầu nối; annotation nullability thường được giữ, nhưng phải kiểm tra bằng javap.
- {{inline}} function: Kotlin inline vào caller Kotlin, nhưng nếu Java caller gọi thì không inline được (Java không hiểu inline); hàm vẫn tồn tại như thường, annotation giữ nguyên.
- {{@JvmName}} đổi tên phương thức; annotation nullability giữ nguyên nhưng tên mới phải ổn định cho Java caller.
- Generic type argument: annotation nullability trên {{List<String?>}} có thể không được compiler Kotlin sinh đầy đủ ở bytecode generic (type erasure), Java caller không thấy.

### Cách bảo vệ contract
1. Với API dùng từ Java nhiều, thêm annotation rõ ràng từ thư viện Java (JSpecify {{@Nullable}}/{{@NonNull}}, Jakarta, Spring) thay vì chỉ dựa vào annotation Kotlin mặc định.
2. Viết smoke test Java gọi hàm Kotlin theo cách thực tế (truyền null, nhận null) để phát hiện annotation bị mất.
3. Tránh default argument nullable cho API public Java-facing; dùng overload tường minh hoặc Builder.
4. Kiểm tra bằng {{javap -v}} hoặc decompiler trước khi release.

### Ví dụ đời thực
Một module Kotlin cung cấp hàm {{fun findUser(id: Long): User?}} cho module Java. Java caller viết {{User u = KotlinApi.findUser(1L); if (u != null) ...}} — IDE cảnh báo nullable đúng. Sau đó team thêm {{@JvmOverloads}} với default argument nullable cho tham số thứ hai: overload Java sinh ra cho phép truyền null vào tham số mà Kotlin giả định non-null → NPE trong production khi Java caller gọi overload đó. Sửa: bỏ default argument nullable, thêm overload tường minh, viết smoke test Java.

### Trả lời mẫu khi phỏng vấn
"Kotlin nullable type {{String?}} được biên dịch thành Java type kèm annotation nullability mặc định của Kotlin, nên Java caller biết có thể null và IDE cảnh báo. Nhưng khi dùng @JvmOverloads, @JvmStatic, inline hoặc generic, annotation có thể bị xóa hoặc không rõ. Tôi bảo vệ contract bằng cách thêm annotation Java rõ ràng (JSpecify, Spring), tránh default argument nullable cho API Java-facing, và viết smoke test Java gọi thực tế trước khi release, kiểm tra bằng javap. Việc thêm annotation Java ngay trong source Kotlin giúp contract nullability hiển thị cho cả hai phía, tránh tình huống Java caller giả định non-null và gây NPE ngoài ý muốn. Nếu hàm Kotlin có nhiều overload do default argument, Java caller dễ nhận overload sai và truyền null vào tham số non-null; vì vậy tôi hạn chế default argument nullable ở API dùng từ Java, hay tách overload riêng và có chữ ký rõ ràng. Ngoài ra, Kotlin có thể dùng annotation từ thư viện Java khác (JSpecify, Jakarta, Spring) thay vì chỉ dựa vào mặc định Kotlin, để contract nhất quán với hệ thống Java đang dùng."

> Senior tip: API dùng từ Java nhiều nên được thiết kế như Java API: annotation rõ ràng, overload tường minh, và test bằng Java caller thực tế, không chỉ tin vào compiler Kotlin.`,
  follow: ['@JvmOverloads ảnh hưởng nullability annotation thế nào?', 'Inline function có tồn tại cho Java caller không?', 'Làm sao kiểm tra annotation nullability trong bytecode?'],
  tags: ['Java interop', 'null safety', '@JvmOverloads', '@JvmStatic']
},
{
  id: 'kotlin-040', topic: 'kotlin', level: 'lead',
  q: 'Coroutine trong Spring Boot 3: khi client ngắt kết nối giữa chừng, structured concurrency hủy tác vụ thế nào, và bạn xử lý tài nguyên (DB connection, HTTP client) ra sao?',
  a: `**Tóm tắt:** Coroutine có structured concurrency: coroutine con được gắn với scope cha; khi scope cha hủy (ví dụ request kết thúc), mọi coroutine con bị hủy. Nhưng hủy chỉ đặt cờ cancellation; code đang block JDBC/HTTP không tự dừng trừ khi kiểm tra cancellation hoặc dùng thư viện suspend. Phải đóng tài nguyên bằng use/finally và dùng thư viện hỗ trợ cancellation.

### Structured concurrency và cancellation
{{coroutineScope}} hoặc {{supervisorScope}} tạo scope; coroutine con {{async}}/{{launch}} được gắn vào scope cha. Khi scope cha bị hủy (CancellationException), mọi coroutine con nhận tín hiệu hủy. {{Job.cancel()}} chỉ đặt cờ; coroutine chỉ dừng tại suspension point hoặc khi gọi {{ensureActive()}}/{{yield()}}.

### Vấn đề với blocking code
JDBC blocking và HTTP client đồng bộ (RestTemplate) không hỗ trợ cancellation của coroutine: coroutine bị hủy nhưng thread vẫn chạy query đến cùng → leak connection, tài nguyên không giải phóng. Phải dùng thư viện suspend (R2DBC, WebClient) hoặc đẩy blocking sang {{Dispatchers.IO}} và đóng resource trong {{use}}/finally.

### Xử lý tài nguyên
- Dùng {{use}} cho Closeable (connection, stream) để đảm bảo đóng khi coroutine kết thúc hoặc hủy.
- Kiểm tra {{isActive}} hoặc gọi {{ensureActive()}} trong vòng lặp dài.
- Với DB: dùng connection pool với timeout, và transaction rollback khi cancellation.
- Với HTTP client: dùng WebClient (suspend) hỗ trợ cancellation thật sự.

### Ví dụ đời thực
Endpoint tổng hợp 5 API nội bộ bằng coroutineScope + async. Client ngắt kết nối sau 2 giây (timeout gateway 3s). Scope request bị hủy → các coroutine con nhận cancellation. Nhưng 2 trong 5 dùng RestTemplate blocking → thread vẫn chạy query đến cùng, connection pool bị cạn sau 50 request đồng thời bị hủy. Sửa: chuyển sang WebClient suspend + R2DBC, thêm ensureActive() trong vòng lặp xử lý, dùng use cho connection. Kết quả: cancellation thật sự, pool không cạn, throughput ổn định.

### Trả lời mẫu khi phỏng vấn
"Structured concurrency của coroutine gắn coroutine con với scope cha; khi request kết thúc, scope bị hủy và mọi con bị hủy. Nhưng hủy chỉ đặt cờ cancellation, code blocking JDBC/HTTP không tự dừng. Tôi dùng thư viện suspend (WebClient, R2DBC) hỗ trợ cancellation thật, đóng tài nguyên bằng use/finally, kiểm tra isActive trong vòng lặp dài, và đặt timeout cho connection pool. Nếu codebase blocking, virtual thread thường đơn giản hơn. Khi client ngắt kết nối, HTTP server gửi tín hiệu hủy và scope request bị hủy ngay; tất cả coroutine con nhận CancellationException và dừng tại điểm suspend tiếp theo, không chờ xử lý cũ kết thúc. Với RestTemplate hay JDBC blocking, thread vẫn chạy query đến cùng dù coroutine đã bị hủy nên cần dùng thư viện suspend hoặc đóng resource trong finally để không leak connection. Tôi cũng đặt timeout cho connection pool để coroutine không chờ vĩnh viễn khi downstream treo, và kiểm tra isActive trong vòng lặp để dừng sớm khi scope bị hủy."
> Senior tip: cancellation chỉ hiệu quả khi toàn bộ đường đi là suspend-aware; mixing blocking code trong coroutine làm cancellation vô hiệu và leak tài nguyên.`,
  follow: ['CancellationException khác Exception thế nào?', 'SupervisorScope khác coroutineScope ra sao?', 'Làm sao test cancellation trong coroutine?'],
  tags: ['coroutine', 'structured concurrency', 'cancellation', 'Spring Boot']
},
{
  id: 'kotlin-041', topic: 'kotlin', level: 'senior',
  q: 'Data class làm JPA entity: vì sao equals/hashCode theo tất cả thuộc tính phá vỡ Set/Map và Hibernate proxy, và bạn thiết kế identity thế nào?',
  a: `**Tóm tắt:** Data class sinh {{equals}}/{{hashCode}} trên tất cả thuộc tính primary constructor. Dùng làm JPA entity thì identity thay đổi sau khi persist (id được gán), hashCode thay đổi → đối tượng trong HashSet/HashMap không còn tìm thấy. Lazy association trong equals cũng kích hoạt query ngoài ý muốn. Dùng business key bất biến hoặc identity theo id với equals/hashCode ổn định.

### Cơ chế data class equals/hashCode
Data class sinh {{equals}} so sánh tất cả thuộc tính primary constructor, {{hashCode}} từ chúng. Nếu entity có id do DB gán (null trước persist, có giá trị sau), hashCode thay đổi → đối tượng đã trong HashSet không còn tìm thấy. Lazy collection trong equals → truy vấn DB khi so sánh.

### Thiết kế identity cho entity
1. Business key bất biến (ví dụ mã đơn hàng, email): equals/hashCode theo business key, không theo id.
2. Nếu không có business key: equals/hashCode theo id, nhưng id null trước persist → hai entity mới coi là bằng nhau (cả hai id null). Giải pháp: equals trả false trừ khi cùng instance khi id null.
3. Không đưa collection lazy vào equals/hashCode/toString.
4. Dùng {{Persistable}} với isNew để Spring Data dùng persist thay vì merge khi id do ứng dụng gán.

### Ví dụ đời thực
Entity Order data class có id: Long? (null trước persist). Service thêm Order mới vào HashSet để kiểm tra trùng. Sau save, id được gán → hashCode thay đổi → contains trả false → đơn hàng trùng được thêm lần nữa. Sửa: equals/hashCode theo mã đơn hàng (business key), toString chỉ in mã, test thêm vào HashSet, persist, flush, kiểm tra contains.

### Trả lời mẫu khi phỏng vấn
"Data class sinh equals và hashCode trên tất cả thuộc tính primary constructor, nên dùng làm JPA entity thì identity thay đổi sau khi persist (id được gán) → hashCode thay đổi → đối tượng đã trong HashSet/HashMap không còn tìm thấy. Lazy association trong equals cũng kích hoạt truy vấn DB ngoài ý muốn. Tôi thiết kế identity theo business key bất biến (ví dụ mã đơn hàng, email), equals/hashCode chỉ trên business key, không đưa collection lazy vào equals/hashCode/toString. Nếu không có business key, equals trả false trừ khi cùng instance khi id null, và dùng Persistable với isNew để Spring Data dùng persist thay vì merge khi id do ứng dụng gán. Tôi cũng không dùng copy() trên entity vì nó tạo object mới không được quản lý, mất dirty checking. Trước khi deploy, tôi viết test thêm entity vào HashSet, persist, flush, rồi kiểm tra contains vẫn đúng; nếu sai, identity đang phụ thuộc vào trạng thái thay đổi."

> Senior tip: invariant identity phải ổn định trước và sau persist; test bằng cách thêm entity vào HashSet, persist, flush, rồi kiểm tra contains vẫn đúng.`,
  follow: ['Persistable với isNew giải quyết vấn đề gì?', 'equals theo id có vấn đề gì khi id null?', 'Làm sao tránh LazyInitializationException trong toString của entity?'],
  tags: ['data class', 'JPA', 'Hibernate', 'equals', 'hashCode', 'entity']
}
,
{
  id: 'kotlin-042',
  topic: 'kotlin',
  level: 'senior',
  q: 'Trong production, Java SDK trả về platform type và NPE nổ sâu trong Kotlin sau vài tầng. Bạn thiết kế ranh giới null-safety thế nào để lỗi nổ đúng chỗ và có thể truy vết?',
  a: `**Tóm tắt:** Platform type {{T!}} không bắt kiểm tra null; để NPE không đi sâu, tôi chuẩn hoá nullability ở biên bằng annotation (JSpecify {{@NullMarked}}) hoặc adapter Kotlin, gán ngay vào biến kiểu tường minh để compiler chèn check tại biên, và viết test contract cho SDK trả null.

### Vì sao NPE đi sâu
Java method không annotation trả {{String!}}. Nếu tôi viết {{val name = javaObj.getName()}} (suy luận kiểu), biến thành platform type, truyền qua 3 service, NPE nổ ở service thứ 3 với stack trace không chỉ rõ nguồn. Nếu gán {{val name: String = javaObj.getName()}}, compiler chèn {{Intrinsics.checkNotNullExpressionValue}} ngay tại dòng gán → NPE nổ tại biên với tên biểu thức.

### Thiết kế ranh giới
1. **Annotation phía Java**: thêm {{@NullMarked}} ở package (JSpecify) hoặc {{@Nullable}}/{{@NonNull}} method-level; Kotlin đọc chúng thành {{T?}}/{{T}}. Với SDK bên thứ ba không sửa được, bọc bằng adapter.
2. **Adapter Kotlin mỏng**: mọi gọi Java đi qua adapter khai báo kiểu rõ ràng; phần còn lại của code chỉ dùng adapter. Ví dụ {{fun JavaClient.fetchUser(id): User?}}.
3. **Kiểm tra đầu vào**: nếu SDK có thể trả null nhưng contract business yêu cầu non-null, ném {{IllegalArgumentException}} với message chứa id request, không để null đi tiếp.
4. **Logging**: log context (request id, method) nhưng không log dữ liệu nhạy cảm; dùng MDC để truy vết.
5. **Test contract**: viết test gọi SDK với input gây null (mock) để xác nhận adapter xử lý đúng; test integration với SDK thật nếu có.

### Bảng trade-off
| Cách | Ưu | Nhược |
|---|---|---|
| Annotation package | rõ ràng, compiler hỗ trợ | cần sửa Java code |
| Adapter Kotlin | không sửa SDK | thêm tầng, phải maintain |
| Runtime check | linh hoạt | lỗi runtime, không compile-time |

### Ví dụ đời thực
Service gọi Java SDK {{LegacyClient.getCustomer(id)}} trả platform type. Trước: NPE nổ trong BillingService sau 2 tầng, mất 2 giờ debug. Sau: adapter {{fun customer(id): Customer?}} gán vào {{Customer?}}, service xử lý null → trả 404 rõ ràng. Test mock SDK trả null → verify 404. Thời gian debug giảm từ giờ xuống phút.

### Trả lời mẫu khi phỏng vấn
"Platform type không bắt kiểm tra null, nên NPE có thể đi sâu nhiều tầng và stack trace chỉ về code Kotlin, không chỉ ra Java SDK. Tôi chuẩn hoá nullability ở biên: thêm annotation JSpecify @NullMarked ở package hoặc @Nullable/@NonNull trên method; với SDK bên thứ ba không sửa được, bọc bằng adapter Kotlin khai báo kiểu rõ ràng. Gán ngay vào biến kiểu tường minh để compiler chèn check tại biên: nếu Java trả null, NPE nổ đúng chỗ ranh giới, không lọt sâu vào service. Nếu SDK trả null ngoài contract business, ném exception có message chứa id request để truy vết. Viết test contract gọi SDK với input gây null (mock) để xác nhận adapter xử lý đúng. Log context như request id và method, nhưng không log dữ liệu nhạy cảm. Cách này làm lỗi bịt ở ranh giới, dễ debug và test, đồng thời không làm code Kotlin bị ô nhiễm bởi null không rõ nguồn."

> Senior tip: đặt rule review rằng platform type không được đi qua nhiều tầng; chuyển thành {{T?}} ở adapter, log context có định danh request nhưng không log dữ liệu nhạy cảm.`,
  follow: ['JSpecify @NullMarked khác JetBrains annotation thế nào?', 'Làm sao test contract cho SDK trả null?', 'Adapter pattern có overhead gì không?'],
  tags: ['null safety', 'platform types', 'Java interop', 'adapter', 'JSpecify']
}
,
{
  id: 'kotlin-043',
  topic: 'kotlin',
  level: 'lead',
  q: 'Trong Spring Boot 3, bạn chọn coroutine Kotlin hay virtual thread Java cho service có nhiều I/O blocking? So sánh khi nào dùng cái nào và chi phí chuyển đổi?',
  a: `**Tóm tắt:** Cả hai cho "code đồng bộ, chạy đồng thời" nhưng cơ chế khác: coroutine là suspend function với continuation, virtual thread là thread nhẹ của JVM. Với JPA blocking và Spring MVC, virtual thread thường ít thay đổi code hơn; coroutine phù hợp khi đã dùng WebFlux/Flow và cần structured concurrency.

### Cơ chế bên trong
- **Coroutine**: suspend function không block thread; khi gặp I/O, continuation được lưu, thread trả về pool; resume khi I/O xong. Cần dispatcher và structured concurrency (coroutineScope). Tích hợp Spring WebFlux (reactive) hoặc Spring MVC với suspend controller.
- **Virtual thread**: mỗi request chạy trên virtual thread; blocking call (JDBC) park virtual thread, carrier thread trả về pool. Code vẫn là blocking đồng bộ, không cần suspend.

### Khi nào chọn
| Tiêu chí | Coroutine | Virtual thread |
|---|---|---|
| Stack hiện có | WebFlux/Flow, reactive | Spring MVC + JDBC blocking |
| Thay đổi code | nhiều (suspend, Flow) | ít (bật property) |
| Ecosystem | Kotlin-first | Java/Kotlin đều dùng |
| Debug/observability | continuation stack trace | thread dump quen thuộc |
| Structured concurrency | built-in | phải tự quản lý |

### Pitfall production
- Coroutine + blocking JDBC trên dispatcher mặc định → starvation; phải dùng {{Dispatchers.IO}} hoặc dedicated dispatcher.
- Virtual thread + ThreadLocal (SecurityContext, MDC) → propagate tự động với Spring 6, nhưng code dùng InheritableThreadLocal custom có thể lỗi.
- Mixing: không nên half coroutine half virtual thread trong cùng request path.

### Ví dụ đời thực
Service MVC + JPA, 200 req/s, latency p99 800ms do thread pool 200 saturated. Bật {{spring.threads.virtual.enabled=true}} → thread pool không còn giới hạn, p99 giảm xuống 250ms, code không đổi. Nếu dùng coroutine, phải rewrite controller sang suspend và repository sang reactive (R2DBC) → 3 sprint, rủi ro cao. Chọn virtual thread cho MVC.

### Trả lời mẫu khi phỏng vấn
"Với Spring Boot 3, tôi chọn theo stack hiện tại chứ không theo xu hướng. Nếu đã dùng Spring MVC + JPA blocking, virtual thread ít rủi ro và không cần rewrite code, chỉ bật thuộc tính cấu hình; coroutine thì phải viết lại controller thành suspend, chuyển repository sang R2DBC reactive, tốn nhiều sprint và rủi ro cao. Nếu codebase đã dùng WebFlux/Flow và cần structured concurrency, backpressure, hủy tác vụ có cấu trúc, coroutine phù hợp hơn. Không trộn hai cơ chế trong cùng request path vì ngữ cảnh khó theo dõi. Coroutine gọi blocking JDBC phải đẩy sang Dispatchers.IO hoặc dispatcher riêng để tránh nghẽn; virtual thread phải kiểm tra ThreadLocal tùy chỉnh (SecurityContext, MDC) vì có thể truyền sai giữa carrier thread. Chi phí chuyển đổi: virtual thread gần như không, coroutine lớn nếu phải chuyển sang reactive. Tôi đo p99, throughput và connection pool trước/sau để quyết định dựa trên số liệu thực."

> Senior tip: virtual thread không phải silver bullet nếu bottleneck là DB connection pool; đo HikariCP active/idle và pool size trước khi đổi concurrency model.`,
  follow: ['Virtual thread có thay thế connection pool không?', 'Coroutine structured concurrency giải quyết gì mà virtual thread không?', 'Làm sao migrate từ MVC sang WebFlux?'],
  tags: ['coroutine', 'virtual thread', 'Spring Boot 3', 'concurrency', 'performance']
}
,
{
  id: 'kotlin-044',
  topic: 'kotlin',
  level: 'senior',
  q: 'Bạn dùng data class làm JPA entity. Cạm bẫy equals/hashCode, no-arg constructor và open class với plugin kotlin-spring/kotlin-jpa là gì, và bạn thiết kế thế nào?',
  a: `**Tóm tắt:** Data class làm entity gây identity không ổn định (hashCode đổi sau persist), equals có thể kích hoạt lazy loading, và class final làm Hibernate proxy không tạo được. Plugin kotlin-jpa sinh no-arg constructor, kotlin-spring mở class; nhưng vẫn nên thiết kế identity theo business key và tránh collection lazy trong equals/toString.

### Cơ chế từng cạm bẫy
1. **equals/hashCode theo mọi thuộc tính**: data class sinh equals/hashCode trên primary constructor. id null trước persist → hashCode thay đổi sau save → object trong HashSet không còn tìm thấy.
2. **Lazy loading trong equals**: nếu equals so sánh collection lazy, gọi equals → query DB ngoài transaction → LazyInitializationException.
3. **Class final**: Kotlin class mặc định final; Hibernate cần subclass proxy → plugin kotlin-spring/all-open mở class có @Entity. Nếu thiếu plugin, runtime lỗi "could not initialize proxy".
4. **No-arg constructor**: JPA yêu cầu constructor không tham số; kotlin-jpa plugin sinh. Constructor public có thể bypass validation; nên private/protected.
5. **copy()**: tạo object mới không managed → mất dirty checking; không dùng copy cho entity.

### Thiết kế an toàn
- Identity theo business key bất biến (mã đơn hàng, email); equals/hashCode chỉ trên business key.
- Nếu không có business key: equals trả false trừ khi cùng instance khi id null; dùng Persistable với isNew.
- Không đưa collection lazy vào equals/hashCode/toString.
- Dùng plugin kotlin-jpa + kotlin-spring; kiểm tra bytecode class có open.
- Constructor no-arg private; factory method hoặc builder cho tạo mới.
- Không dùng copy cho entity; dùng mutable property có kiểm soát.

### Ví dụ đời thực
Entity Order data class có id: Long? null trước persist. Service thêm vào HashSet kiểm tra trùng. Sau save, id được gán → hashCode đổi → contains false → trùng đơn được thêm lần nữa. Sửa: equals/hashCode theo mã đơn hàng, toString chỉ in mã. Test: thêm vào HashSet, persist, flush, kiểm tra contains vẫn true.

### Trả lời mẫu khi phỏng vấn
"Data class làm entity có ba cạm bẫy chính: equals/hashCode theo mọi thuộc tính làm identity thay đổi sau persist và phá Set/Map; equals có thể kích hoạt truy vấn lazy loading ngoài ý muốn; class final ngăn Hibernate tạo subclass proxy cho lazy loading. Plugin kotlin-jpa sinh constructor không tham số, kotlin-spring (all-open) mở class để proxy, nhưng hai plugin này không giải quyết vấn đề identity. Tôi thiết kế identity theo business key bất biến (mã đơn hàng, email), equals/hashCode chỉ trên business key, không đưa collection lazy vào equals/hashCode/toString, constructor no-arg để private và dùng factory method để tạo mới, không dùng copy() trên entity vì object mới không được quản lý, mất dirty checking. Nếu không có business key, equals trả false trừ khi cùng instance khi id null, và dùng Persistable với isNew. Trước khi deploy, tôi viết test thêm entity vào HashSet, persist, flush, rồi kiểm tra contains vẫn đúng."

> Senior tip: test invariant identity bằng cách thêm entity vào HashSet, persist, flush, rồi kiểm tra contains; nếu fail, identity đang phụ thuộc mutable state.`,
  follow: ['Persistable với isNew giải quyết vấn đề gì?', 'Làm sao verify plugin mở class đúng?', 'copy() trên entity có rủi ro gì?'],
  tags: ['data class', 'JPA', 'Hibernate', 'kotlin-jpa', 'kotlin-spring', 'entity']
}
,
{
  id: 'kotlin-045', topic: 'kotlin', level: 'senior',
  q: 'Spring Data JPA repository method trả về platform type từ custom @Query: bạn xử lý nullability của kết quả và tham số thế nào, và Optional<User> vs User? vs User trong signature Kotlin có khác nhau không?',
  a: `**Tóm tắt:** Spring Data JPA repository method có thể trả platform type khi Kotlin không đọc được metadata nullability (thiếu kotlin-reflect, hoặc generic/nested type); custom {{@Query}} không có convention riêng so với derived query. {{Optional<User>}}, {{User?}} và {{User}} trong signature Kotlin có hành vi khác nhau khi Spring proxy gọi method: {{Optional}} ép non-null, {{User?}} cho phép null, {{User}} ép non-null nhưng EmptyResultDataAccessException ném tại proxy chứ không phải query. Hãy dùng annotation nullability tường minh (JSpecify {{@NullMarked}}, Spring {{@Nullable}}/{{@NonNull}}) và integration test với dữ liệu null thực tế.

### Vì sao repository method thành platform type
Spring Data JPA sinh proxy implementation cho interface repository lúc runtime. Với Kotlin, nullability nằm trong metadata, không phải bytecode thuần; Spring Data cần kotlin-reflect để đọc. Cả derived query lẫn {{@Query}} đều dùng metadata của method; nếu thiếu kotlin-reflect/metadata, hoặc kiểu là generic/nested mà metadata không đủ, Kotlin coi kiểu là {{User!}} (platform type). Kết quả: {{User findByEmail(String email)}} nhìn Kotlin như {{User!}} (platform type), {{Optional<User> findByEmail(String email)}} như {{Optional<User!>!}}.

### Ba signature Kotlin và hành vi Spring
~~~kotlin
// 1. User? — Spring trả entity hoặc null nếu không tìm thấy
fun findByEmail(email: String): User?

// 2. User — Spring ép non-null; nếu query trả rỗng, Spring ném EmptyResultDataAccessException tại proxy
fun findByEmail(email: String): User

// 3. Optional<User> — Spring bọc kết quả; rỗng thành Optional.empty(), có entity thành Optional.of(entity)
fun findByEmail(email: String): Optional<User>
~~~
Quan trọng: {{Optional}} trong Java là container bất biến, nhưng Kotlin caller thường dùng {{?.let}} hoặc {{orElseThrow}}. Spring Data JPA 3.x hỗ trợ {{Optional}} native, nhưng với Kotlin hãy ưu tiên {{User?}} cho semantics rõ ràng và tránh allocation {{Optional}} object.

### Tham số query method và @Param
{{@Query("select u from User u where u.email = :email")}} tham số {{:email}} bị ánh xạ theo tên hoặc vị trí. Nếu tham số Kotlin là {{String?}} nhưng query không chấp nhận null, Spring ném exception trước khi chạy query. Dùng {{@Nullable}} hoặc {{@NonNull}} trên tham số để Spring validate sớm:
~~~kotlin
@Query("select u from User u where u.email = :email")
fun findByEmail(@Param("email") @NonNull email: String): User?
~~~

### JSpecify @NullMarked cho package repository
Đặt {{@NullMarked}} (từ {{org.jspecify:jspecify}}) trên package repository để Kotlin compiler hiểu default non-null:
~~~kotlin
// package-info.java
@org.jspecify.annotations.NullMarked
package com.example.repository;
~~~
Khi đó {{User findByEmail(String email)}} được Kotlin hiểu là {{User}} (non-null), {{User?}} là nullable. Cần Kotlin 1.9+ và bật {{-Xjsr305=strict}} hoặc cấu hình compiler đọc JSpecify.

### Pitfall production
- {{Optional<User>}} trả về nhưng Kotlin code dùng {{.get()}} tuỳ tiện → {{NoSuchElementException}} thay vì kiểm tra {{isPresent}}.
- Custom {{@Query}} với {{LEFT JOIN FETCH}} trả duplicate entity; Spring Data {{distinct}} không luôn hoạt động với pagination → dùng {{Set}} trong query hoặc xử lý ở service.
- Method {{existsBy...}} trả {{Boolean}} (non-null) nhưng platform type {{Boolean!}}; Kotlin {{if (repo.existsByEmail(e))}} an toàn vì Boolean primitive không null, nhưng {{Boolean?}} từ {{@Query}} có thể null.
- Cả derived query lẫn {{@Query}} đều đọc nullability từ metadata Kotlin (cần {{kotlin-reflect}}); {{@Query}} không có convention riêng. Nếu thiếu metadata/{{kotlin-reflect}} kiểu có thể thành platform type, nên vẫn annotation tường minh và integration test.

### Ví dụ đời thực
Hệ thống đặt hàng (Spring Boot 3, Kotlin, Hibernate 6) có repository:
~~~kotlin
interface OrderRepository : JpaRepository<Order, Long> {
    @Query("select o from Order o where o.code = :code")
    fun findByCode(@Param("code") code: String): Order
}
~~~
- **Triệu chứng:** endpoint đường dẫn:
~~~text
GET /orders/{code}
~~~
ngẫu nhiên trả 500 {{NullPointerException}} tại controller gọi {{order!!.total}} khi đơn hàng không tồn tại. Log chỉ thấy NPE, không thấy query trả rỗng.
- **Điều tra:** {{findByCode}} signature là {{Order}} (non-null), nhưng query có thể không tìm thấy. Spring Data ném {{EmptyResultDataAccessException}} tại proxy, nhưng exception handling không nhất quán khiến NPE lọt ra controller.
- **Nguyên nhân gốc:** Signature Kotlin {{Order}} ép non-null, Spring proxy ném exception khi query rỗng, nhưng exception handling không nhất quán khiến NPE lọt ra controller.
- **Cách xử lý:** (1) đổi signature thành {{fun findByCode(@Param("code") @NonNull code: String): Order?}}; (2) controller dùng {{order ?: throw NotFoundException()}}; (3) thêm {{@NullMarked}} package repository; (4) viết integration test {{@DataJpaTest}} gọi repository với code không tồn tại, assert trả null.
- **Kết quả đo được:** sau deploy, 500 endpoint:
~~~text
/orders/{code}
~~~
giảm về 0; integration test bắt được regression khi dev vô tình đổi signature.

### Trả lời mẫu khi phỏng vấn
"Spring Data JPA repository method có thể trả platform type khi Kotlin không đọc được metadata nullability (thiếu kotlin-reflect, hoặc generic/nested type), nên Kotlin coi kiểu trả về là T!; custom @Query không có convention riêng so với derived query. Tôi phân biệt ba signature Kotlin: User? cho phép null (trả null nếu không tìm thấy), User ép non-null (Spring ném EmptyResultDataAccessException khi query rỗng), Optional<User> bọc kết quả thành Optional.empty() hoặc Optional.of(entity). Với Kotlin tôi ưu tiên User? cho semantics rõ ràng và tránh allocation object Optional. Tôi thêm JSpecify @NullMarked trên package repository để compiler hiểu default non-null, gắn annotation @NonNull/@Nullable trên tham số @Param để Spring validate sớm, và viết integration test @DataJpaTest cho cả trường hợp tìm thấy và không tìm thấy. Trong một dự án, signature Order non-null khiến EmptyResultDataAccessException lọt thành NPE ở controller; đổi thành Order? và xử lý null tường minh đã giải quyết triệt để, endpoint 500 giảm về 0. Custom @Query không có convention nullability riêng như derived query method, nhưng cả hai đều dùng metadata Kotlin (cần kotlin-reflect); nếu metadata không đọc được kiểu thành platform type thì vẫn phải tự annotation và kiểm tra integration để tránh regression."

> Senior tip: đừng giả định derived query và custom @Query khác nhau về nullability — cả hai đọc metadata Kotlin (cần kotlin-reflect); hãy tự annotation tường minh và test integration. Dùng @NullMarked package-wide để giảm annotation lặp.

### Bảng hành vi Spring Data JPA theo signature Kotlin
| Signature | Query tìm thấy | Query không tìm thấy | Khuyến nghị |
|---|---|---|---|
| {{User}} | entity | {{EmptyResultDataAccessException}} | Chỉ khi business rule đảm bảo luôn tồn tại |
| {{User?}} | entity | {{null}} | Mặc định cho finder đơn lẻ |
| {{Optional<User>}} | {{Optional.of(entity)}} | {{Optional.empty()}} | Khi cần explicit empty container cho Java caller |
| {{List<User>}} | danh sách (có thể rỗng) | danh sách rỗng | An toàn, không ném exception |

### Cách annotation tham số @Query
~~~kotlin
@Query("select u from User u where u.email = :email and u.status = :status")
fun findActiveByEmail(
    @Param("email") @NonNull email: String,
    @Param("status") @Nullable status: UserStatus?
): User?
~~~

### Integration test pattern
~~~kotlin
@DataJpaTest
class OrderRepositoryTest(@Autowired val repo: OrderRepository) {
    @Test
    fun findByCode_notFound_returnsNull() {
        assertNull(repo.findByCode("NON_EXISTENT"))
    }

    @Test
    fun findByCode_found_returnsEntity() {
        val order = Order(code = "ORD-001", ...).also { repo.save(it) }
        assertEquals("ORD-001", repo.findByCode("ORD-001")?.code)
    }
}
~~~`,
  follow: ['Derived query method và custom @Query khác nhau thế nào về nullability?', 'Tại sao Optional<User> trong Kotlin repository thường không khuyến khích?', 'JSpecify @NullMarked ảnh hưởng thế nào đến derived query method?'],
  tags: ['Spring Data JPA', 'null safety', 'repository', '@Query', 'JSpecify', 'platform type']
}
,
{
  id: 'kotlin-046', topic: 'kotlin', level: 'lead',
  q: 'Coroutines và Virtual Threads trong Spring Boot 3: khác nhau ra sao về observability (JFR, thread dump, Micrometer), testing (runTest vs JUnit), và hybrid scenario khi thư viện Java dùng virtual thread gọi từ coroutine Kotlin?',
  a: `**Tóm tắt:** Virtual thread là thread JVM thật, xuất hiện trong thread dump, JFR event ({{jdk.VirtualThreadStart}}/{{jdk.VirtualThreadPinned}}), nhưng Micrometer {{jvm.threads.live}} chỉ đếm platform thread và không tính virtual thread (muốn đếm VT cần thêm micrometer-java21 hoặc jdk.management VirtualThreadSchedulerMXBean). Coroutine không là thread: không xuất hiện trong thread dump truyền thống, cần {{-Dkotlinx.coroutines.debug}} để thấy continuation stack trace, Micrometer không đếm coroutine. Testing: coroutine dùng {{runTest}} (virtual time), virtual thread dùng JUnit thường với {{ExecutorService}}. Hybrid: gọi Java virtual thread code từ coroutine Kotlin cần bridge dispatcher, tránh blocking coroutine thread.

### Observability: JFR và Thread Dump
| Đặc điểm | Virtual Thread | Coroutine |
|---|---|---|
| Thread dump (jcmd/jstack) | Hiện {{VIRTUAL}} thread, stack trace đầy đủ | Chỉ hiện carrier thread, coroutine ẩn trong continuation |
| JFR event | {{jdk.VirtualThreadStart}}, {{jdk.VirtualThreadEnd}}, {{jdk.VirtualThreadPinned}}, {{jdk.VirtualThreadSubmitFailed}} | Không có event JFR riêng; continuation opaque |
| Profiling (async-profiler) | Flame graph thấy virtual thread stack | Cần {{-Dkotlinx.coroutines.debug}} hoặc tool Kotlin-specific |
| Micrometer {{jvm.threads.live}} | Chỉ đếm platform thread, không tính virtual thread (cần micrometer-java21 để đếm VT) | Chỉ đếm carrier/platform thread |
| Spring Boot Actuator | {{/actuator/threaddump}} hiện virtual thread | Chỉ hiện platform thread |

Virtual thread pinning ({{synchronized}} quanh I/O) phát hiện bằng JFR event {{jdk.VirtualThreadPinned}} hoặc log {{-Djdk.tracePinnedThreads=full}} (JDK 21+). Coroutine blocking trên {{Dispatchers.Default}} không có event JFR; phát hiện bằng thread dump thấy thread {{RUNNABLE}} trong coroutine code.

### Debugging: Stack Trace
Virtual thread stack trace đọc như thread thường:
~~~text
"VirtualThread-123" #456 prio=5 os_prio=0 cpu=12.34ms elapsed=1.2s tid=0x0000 nid=0x789 waiting for monitor entry
  java.lang.Thread.sleep(Native Method)
  com.example.OrderService.load(OrderService.kt:42)
~~~
Coroutine stack trace cần bật debug mode:
~~~kotlin
// VM option: -Dkotlinx.coroutines.debug
// Thread dump sẽ hiện:
"coroutine-123" #456 prio=5 ... waiting on condition
  kotlinx.coroutines.DebugProbesKt.probeCoroutineCreated(DebugProbes.kt:...)
  com.example.OrderService.load$suspendImpl(OrderService.kt:42)
~~~
Không bật debug mode, coroutine stack trace rất khó đọc vì continuation được flatten.

### Testing: runTest vs JUnit Platform Thread
Coroutine: {{runTest}} ({{kotlinx-coroutines-test}}) chạy với **virtual time** — {{delay(10_000)}} xong ngay, {{advanceUntilIdle()}} tua thời gian. Test xác định, nhanh, không flaky do timing.
~~~kotlin
@Test
fun retryWithBackoff() = runTest {
    val client = mockk<HttpClient>()
    coEvery { client.get(any()) } throws IOException() andThen coEvery { client.get(any()) } returns HttpResponse(200)
    val result = service.callWithRetry()
    assertEquals(200, result.status)
    // delay 5s trong retry logic xong trong mili giây
}
~~~
Virtual thread: test chạy trên **real time** với {{ExecutorService}} virtual thread. Không có virtual time; {{Thread.sleep}} thật chậm. Dùng {{Executors.newVirtualThreadPerTaskExecutor()}} trong test, nhưng phải quản lý lifecycle executor và timeout thủ công.
~~~kotlin
@Test
fun virtualThreadService() {
    try (val executor = Executors.newVirtualThreadPerTaskExecutor()) {
        val future = executor.submit { service.blockingCall() }
        assertTimeout(Duration.ofSeconds(5)) { future.get() }
    }
}
~~~
Integration test Spring Boot: {{@SpringBootTest}} với virtual thread chạy bình thường; coroutine cần {{runTest}} không thể dùng trong {{@SpringBootTest}} context (Spring context chạy real time). Với coroutine controller, test dùng {{WebTestClient}} hoặc {{MockMvc}} real time.

### Hybrid Scenario: Coroutine Kotlin gọi Java Virtual Thread Library
Thư viện Java cung cấp API blocking chạy trên virtual thread (ví dụ JDBC wrapper, HTTP client). Gọi từ coroutine Kotlin:
~~~kotlin
// Sai: blocking code chạy trên coroutine dispatcher -> starvation
suspend fun bad() = javaLib.blockingCall()

// Đúng 1: đẩy sang Dispatchers.IO (thread pool elastic)
suspend fun ok1() = withContext(Dispatchers.IO) { javaLib.blockingCall() }

// Đúng 2: dùng virtual thread executor làm dispatcher
private val vtDispatcher = Executors.newVirtualThreadPerTaskExecutor().asCoroutineDispatcher()
suspend fun ok2() = withContext(vtDispatcher) { javaLib.blockingCall() }

// Đúng 3: bridge CompletableFuture -> suspend (nếu lib trả future)
suspend fun ok3() = javaLib.asyncCall().await() // kotlinx-coroutines-jdk8
~~~
Quan trọng: {{Dispatchers.IO}} mặc định giới hạn 64 thread (hoặc số core); virtual thread executor **không giới hạn thread** (mỗi task một virtual thread). Nếu gọi library virtual thread từ coroutine trên {{Dispatchers.IO}}, bạn giới hạn concurrency bằng IO pool chứ không tận dụng virtual thread. Nên dùng dispatcher virtual thread riêng ({{Executors.newVirtualThreadPerTaskExecutor().asCoroutineDispatcher()}}) cho gọi library này.

### Spring @Async: Coroutine vs Virtual Thread
{{@Async}} Spring mặc định dùng {{TaskExecutor}} (thread pool). Với virtual thread: cấu hình {{spring.task.execution.thread-factory=virtual}} (Spring Boot 3.2+) thì {{@Async}} method chạy trên virtual thread. Với coroutine: {{@Async}} không hỗ trợ suspend function trực tiếp; dùng {{@Async}} trả {{CompletableFuture}} rồi {{.await()}} trong coroutine, hoặc dùng {{@Scheduled}} với coroutine scope.

### Pitfall production
- Coroutine production không bật {{-Dkotlinx.coroutines.debug}} → incident khó debug vì stack trace thiếu.
- Micrometer alert trên {{jvm.threads.live}} không bắt được áp lực virtual thread (metric chỉ đếm platform thread, VT không tính vào); cần theo dõi {{jvm.threads.virtual.live}} (micrometer-java21) hoặc JFR pinned event, và alert trên carrier thread thay vì tổng thread.
- Gọi library virtual thread từ coroutine trên {{Dispatchers.IO}} làm nghẽn IO pool, các coroutine khác (DB, HTTP) bị chờ.
- {{runTest}} không thể test Spring context đầy đủ; integration test coroutine controller phải dùng real time, mất ưu điểm virtual time.

### Ví dụ đời thực
Hệ thống microservice Kotlin (Spring Boot 3, WebFlux + coroutine) tích hợp thư viện Java legacy {{ReportGenerator}} chạy PDF generation blocking. Team ban đầu gọi từ coroutine controller:
~~~kotlin
@GetMapping("/reports/{id}")
suspend fun download(@PathVariable id: Long): ByteArray =
    withContext(Dispatchers.IO) { reportGenerator.generate(id) } // Dispatchers.IO 64 thread
~~~
- **Triệu chứng:** giờ cao điểm, 200 request PDF đồng thời → {{Dispatchers.IO}} cạn 64 thread, các request WebClient khác (gọi service nội bộ) cũng dùng {{Dispatchers.IO}} bị chờ, p99 API đọc dữ liệu từ 200ms lên 12 giây.
- **Điều tra:** thread dump thấy 64 thread {{RUNNABLE}} trong {{ReportGenerator.generate}} (blocking CPU-intensive), không còn thread cho I/O khác. Metric {{jvm.threads.live}} chỉ 64 (platform thread), không phản ánh áp lực.
- **Nguyên nhân gốc:** {{Dispatchers.IO}} pool cố định chia sẻ giữa I/O network và CPU-intensive PDF generation. Virtual thread library không được tận dụng vì coroutine bridge dùng IO pool giới hạn.
- **Cách xử lý:** (1) tạo dispatcher virtual thread riêng cho {{ReportGenerator}}: {{val pdfDispatcher = Executors.newVirtualThreadPerTaskExecutor().asCoroutineDispatcher()}}; (2) controller dùng {{withContext(pdfDispatcher)}}; (3) giới hạn concurrency PDF bằng {{Semaphore(10)}} (CPU-bound); (4) bật {{-Dkotlinx.coroutines.debug}} production staging.
- **Kết quả đo được:** p99 API đọc dữ liệu về 220ms, PDF generation throughput tăng 3x (virtual thread không giới hạn 64), không còn nghẽn IO pool. JFR event {{jdk.VirtualThreadStart}}/{{End}} cho thấy PDF task chạy trên virtual thread độc lập.

### Trả lời mẫu khi phỏng vấn
"Virtual thread là thread JVM thật, hiện trong thread dump, JFR event (jdk.VirtualThreadStart/End/Pinned), và Micrometer thread count có thể lên chục ngàn; coroutine không phải thread, không xuất hiện trong thread dump truyền thống, cần -Dkotlinx.coroutines.debug để thấy continuation stack trace, Micrometer không đếm coroutine nên alert trên carrier thread chứ không phải tổng số thread. Testing: coroutine có runTest với virtual time (delay 10 giây xong ngay, xác định cao), virtual thread dùng JUnit real time với ExecutorService và assertTimeout. Hybrid: gọi Java virtual thread library từ coroutine không nên dùng Dispatchers.IO (giới hạn 64 thread, chia sẻ với I/O khác), hãy tạo dispatcher virtual thread riêng bằng Executors.newVirtualThreadPerTaskExecutor().asCoroutineDispatcher() và giới hạn Semaphore cho task CPU-bound. Spring @Async: virtual thread cấu hình bằng spring.task.execution.thread-factory=virtual; coroutine bridge qua CompletableFuture. Trong dự án thực tế, PDF generation blocking nhét vào Dispatchers.IO làm nghẽn cả WebClient gọi service nội bộ; tách dispatcher virtual thread riêng và giới hạn Semaphore(10) đã giải quyết triệt để, p99 API đọc dữ liệu về 220ms."

> Senior tip: observability virtual thread dùng JFR event (VirtualThreadPinned, VirtualThreadSubmitFailed); coroutine bật -Dkotlinx.coroutines.debug staging. Metric thread count khác hẳn: nếu đếm được virtual thread thì có thể 10k+, nhưng carrier thread chỉ vài chục — alert trên carrier thread (hoặc metric virtual thread), không phải total thread.

### Bảng so sánh testing
| Khía cạnh | Coroutine (runTest) | Virtual Thread (JUnit) |
|---|---|---|
| Thời gian | Virtual (delay 10s = 0ms) | Real (delay 10s = 10s) |
| Xác định | Rất cao | Phụ thuộc timing, cần timeout |
| Spring context | Không tương thích runTest | Tương thích @SpringBootTest |
| Flaky risk | Thấp | Trung bình (cần assertTimeout) |

### Cấu hình dispatcher virtual thread cho coroutine
~~~kotlin
// Bean Spring
@Bean
fun pdfVirtualThreadDispatcher(): CoroutineDispatcher =
    Executors.newVirtualThreadPerTaskExecutor()
        .asCoroutineDispatcher()
        .limitedParallelism(10) // Semaphore tương đương

// Trong service
@Autowired @Qualifier("pdfVirtualThreadDispatcher")
private lateinit var pdfDispatcher: CoroutineDispatcher

suspend fun generatePdf(id: Long) = withContext(pdfDispatcher) {
    reportGenerator.generate(id)
}
~~~`,
  follow: ['Làm sao bật JFR event cho virtual thread pinning?', 'Coroutine dispatcher limitedParallelism khác Semaphore thế nào?', 'Khi nào dùng CompletableFuture.await() thay vì withContext?'],
  tags: ['coroutine', 'virtual thread', 'observability', 'JFR', 'testing', 'Spring Boot 3', 'hybrid']
}
,
{
  id: 'kotlin-047', topic: 'kotlin', level: 'senior',
  q: 'Data class làm JPA entity với composite key (@EmbeddedId/@IdClass), inheritance (SINGLE_TABLE/JOINED), optimistic locking (@Version) và Spring Data projection: những cạm bẫy nào plugin kotlin-jpa/kotlin-spring không giải quyết được?',
  a: `**Tóm tắt:** Plugin {{kotlin-jpa}} (no-arg constructor) và {{kotlin-spring}} (all-open) chỉ giải quyết khung xương: constructor rỗng cho JPA và class mở cho proxy. Chúng **không** xử lý: identity phức tạp của composite key, inheritance hierarchy mapping, @Version field mutation semantics với data class copy(), và projection interface mapping. Với data class entity, các tình huống này gây lỗi runtime hoặc semantics sai mà compiler không cảnh báo.

### 1. Composite Key: @EmbeddedId và @IdClass
Data class sinh {{equals}}/{{hashCode}} trên **tất cả** property primary constructor. Composite key entity thường có {{@EmbeddedId}} hoặc {{@IdClass}} là một class riêng (key class). Nếu entity là data class và key class cũng là data class:
- Entity {{equals}} so sánh cả key lẫn các field khác → identity phụ thuộc mutable state.
- Key class data class {{equals}} so sánh tất cả component → đúng nếu component immutable, nhưng Entity data class vẫn sai vì so sánh thêm field non-key.

~~~kotlin
// Sai: OrderEntity data class với @EmbeddedId
@Entity
@IdClass(OrderId::class) // hoặc @EmbeddedId
data class OrderEntity(
    @Id val region: String,
    @Id val sequence: Long,
    var customerName: String,      // mutable field → equals/hashCode sai
    var totalAmount: BigDecimal
) {
    // equals/hashCode so sánh region, sequence, customerName, totalAmount
}

// Đúng: key class data class, entity class thường
@Entity
@IdClass(OrderId::class)
open class OrderEntity(
    @Id var region: String,
    @Id var sequence: Long
) {
    var customerName: String = ""
    var totalAmount: BigDecimal = BigDecimal.ZERO

    override fun equals(o: Any?) = this === o || (o is OrderEntity && region == o.region && sequence == o.sequence)
    override fun hashCode() = 31 * region.hashCode() + sequence.hashCode()
}

data class OrderId(val region: String, val sequence: Long) // data class immutable, cần no-arg constructor cho Hibernate
~~~
Plugin {{kotlin-jpa}} sinh constructor rỗng cho entity, {{@Embeddable}} và {{@MappedSuperclass}}, nhưng **không** sinh cho key class không được đánh dấu các annotation này (ví dụ key class {{@IdClass}} thuần). Hibernate cần no-arg constructor cho key class — phải tự khai báo hoặc dùng class thường có constructor rỗng.

### 2. Inheritance: SINGLE_TABLE, JOINED, TABLE_PER_CLASS
Data class **không hỗ trợ inheritance** (data class không thể {{open}} hay {{abstract}}, không thể extends class khác). JPA inheritance strategies:
- {{SINGLE_TABLE}}: entity con extends entity cha → data class không thể extends.
- {{JOINED}}: entity con extends entity cha → data class không thể extends.
- {{TABLE_PER_CLASS}}: entity con extends entity cha → data class không thể extends.

Nếu cố gắng dùng data class làm base entity:
~~~kotlin
// Biên dịch lỗi: data class cannot be open/sealed/abstract
@Entity
@Inheritance(strategy = InheritanceType.JOINED)
open data class BaseEntity(@Id @GeneratedValue var id: Long? = null) // LỖI COMPILE
~~~
Giải pháp: base entity dùng class thường {{open}}, entity con dùng class thường. Data class chỉ dùng cho **leaf entity không có con** (và vẫn không khuyến khích vì equals/hashCode).

### 3. Optimistic Locking: @Version
{{@Version}} field được Hibernate tăng tự động khi entity dirty. Data class {{copy()}} tạo instance mới copy tất cả field (kể cả version). Nếu code dùng {{entity.copy(total = newTotal)}} để cập nhật:
- Instance mới có version cũ → Hibernate merge instance mới, version không khớp → {{OptimisticLockException}} hoặc ghi đè thay đổi của thread khác.
- {{copy()}} là shallow copy: các field collection/reference được copy cùng tham chiếu, nên thay đổi element bên trong instance mới vẫn ảnh hưởng instance gốc.

~~~kotlin
// Sai: data class entity với @Version
@Entity
data class Account(
    @Id @GeneratedValue var id: Long? = null,
    var balance: BigDecimal,
    @Version var version: Long = 0
)

// Service dùng copy()
fun transfer(from: Account, to: Account, amount: BigDecimal) {
    val newFrom = from.copy(balance = from.balance - amount) // version copy y nguyên!
    val newTo = to.copy(balance = to.balance + amount)
    repo.save(newFrom); repo.save(newTo) // OptimisticLockException hoặc lost update
}

// Đúng: class thường, mutable property, không copy
@Entity
open class Account(
    @Id @GeneratedValue var id: Long? = null
) {
    var balance: BigDecimal = BigDecimal.ZERO
    @Version var version: Long = 0
}
~~~

### 4. Spring Data Projection với Data Class Entity
Spring Data JPA hỗ trợ **projection interface** (closed projection) và **DTO projection** (open projection). Data class entity field mặc định {{val}} (read-only property), nhưng JPA cần setter cho field non-id (Hibernate dùng field access hoặc property access). Data class constructor parameter {{val}} sinh getter nhưng **không sinh setter** trừ khi dùng {{var}}. DTO projection dùng constructor expression (JPQL {{select new com.example.OrderDto(o.id, o.code)}}) hoạt động, nhưng **interface projection** mapping từ entity data class có thể gặp vấn đề:
- Interface projection đọc qua getter; data class {{val}} có getter → hoạt động.
- Nhưng nếu entity dùng field access ({{@Access(AccessType.FIELD)}}), getter không được Hibernate dùng → projection trả null.
- Data class {{copy()}} không liên quan đến projection nhưng dễ bị lạm dụng trong service layer tạo "projection thủ công" mất dirty checking.

### 5. Plugin kotlin-jpa/kotlin-spring không làm gì
| Vấn đề | Plugin giải quyết? | Cần làm gì |
|---|---|---|
| No-arg constructor entity | Có (kotlin-jpa) | Kiểm tra bytecode |
| No-arg constructor key class không có @Embeddable/@MappedSuperclass | **Không** | Tự khai báo constructor rỗng cho key class |
| Open class entity | Có (kotlin-spring + allOpen) | Kiểm tra bytecode class open |
| Open class @MappedSuperclass | Có (allOpen config) | Cấu hình allOpen annotation |
| equals/hashCode identity | **Không** | Tự override theo business key |
| @Version mutation safety | **Không** | Không dùng copy(), dùng mutable property |
| Inheritance (extends entity) | **Không** (data class không extend được) | Dùng class thường |
| Projection mapping | **Không** | Dùng class thường, kiểm tra access type |

### Ví dụ đời thực
Hệ thống ngân hàng (Spring Boot 3, Kotlin, Hibernate 6, PostgreSQL) thiết kế entity {{Transaction}} với composite key ({{branchCode}}, {{sequenceNo}}) và inheritance {{SINGLE_TABLE}} cho {{CreditTransaction}}, {{DebitTransaction}}.

- **Triệu chứng:** (1) Entity {{Transaction}} data class không compile vì {{SINGLE_TABLE}} yêu cầu {{open}} class cha. (2) Key class {{TransactionId}} data class không được kotlin-jpa phủ (không phải @Entity/@Embeddable/@MappedSuperclass) nên không có no-arg constructor → Hibernate ném {{InstantiationException}} khi load. (3) Service dùng {{transaction.copy(status = Status.COMPLETED)}} → @Version không tăng, lost update khi 2 thread duyệt cùng lúc.

- **Điều tra:** (1) Data class không thể {{open}} → không thể làm base entity inheritance. (2) Key class không được kotlin-jpa phủ (không phải @Entity/@Embeddable/@MappedSuperclass) nên không có no-arg constructor. (3) {{copy()}} copy version field → optimistic locking bypass.

- **Cách xử lý:** (1) Base entity {{open class Transaction}} class thường, con {{CreditTransaction}}, {{DebitTransaction}} class thường. (2) Key class {{TransactionId}} đổi thành class thường với no-arg constructor {{private constructor()}} và factory method. (3) Entity dùng mutable property {{var}}, không dùng copy(), service gán field trực tiếp trong transaction. (4) Cấu hình {{allOpen}} cho {{jakarta.persistence.Entity}}, {{jakarta.persistence.MappedSuperclass}}, {{jakarta.persistence.Embeddable}}. (5) Thêm test integration: persist entity, load, verify version tăng sau update, verify inheritance discriminator column đúng.

- **Kết quả đo được:** Compile thành công, Hibernate load entity composite key không lỗi, optimistic locking hoạt động ({{OptimisticLockException}} ném đúng khi concurrent update), inheritance discriminator column {{DTYPE}} populate đúng.

### Trả lời mẫu khi phỏng vấn
"Plugin kotlin-jpa và kotlin-spring chỉ lo khung xương: no-arg constructor cho entity, open class cho proxy. Chúng không giải quyết: composite key (@EmbeddedId/@IdClass) cần no-arg constructor cho key class riêng (kotlin-jpa không sinh cho key class không có @Embeddable/@MappedSuperclass); inheritance (SINGLE_TABLE/JOINED/TABLE_PER_CLASS) không dùng data class được vì data class không thể mở hay extends; @Version optimistic locking bị bypass nếu dùng data class copy() vì version field bị copy y nguyên, dẫn lost update khi cập nhật đồng thời; Spring Data projection mapping phụ thuộc access type (field/property) mà data class val/var ảnh hưởng. Tôi thiết kế entity dùng class thường open, override equals/hashCode theo business key (composite key component), không dùng copy(), key class dùng class thường với no-arg constructor, cấu hình allOpen cho MappedSuperclass/Embeddable. Trong dự án ngân hàng, data class entity composite key + inheritance gây 3 lỗi compile/runtime; chuyển sang class thường đã giải quyết triệt để, không còn OptimisticLockException khi cập nhật đồng thời."

> Senior tip: data class entity chỉ an toàn khi: không composite key, không inheritance, không @Version, không projection interface. Nếu có bất kỳ yếu tố nào, hãy dùng class thường — boilerplate vài dòng equals/hashCode rẻ hơn debug runtime.

### Pattern entity composite key an toàn
~~~kotlin
// Key class: value class hoặc class thường immutable
@JvmInline value class BranchCode(val value: String)
@JvmInline value class SequenceNo(val value: Long)

@Embeddable
class TransactionId(
    @Column(name = "branch_code") var branchCode: String? = null,
    @Column(name = "seq_no") var sequenceNo: Long? = null
) {
    // No-arg constructor cho Hibernate
    private constructor() : this(null, null)

    constructor(branchCode: BranchCode, sequenceNo: SequenceNo) : this(branchCode.value, sequenceNo.value)

    override fun equals(o: Any?) = o is TransactionId && branchCode == o.branchCode && sequenceNo == o.sequenceNo
    override fun hashCode() = 31 * branchCode.hashCode() + sequenceNo.hashCode()
}

@Entity
@IdClass(TransactionId::class)
open class Transaction(
    @Id var branchCode: String? = null,
    @Id var sequenceNo: Long? = null
) {
    var amount: BigDecimal = BigDecimal.ZERO
    @Version var version: Long = 0

    override fun equals(o: Any?) = this === o || (o is Transaction && branchCode == o.branchCode && sequenceNo == o.sequenceNo)
    override fun hashCode() = 31 * branchCode.hashCode() + sequenceNo.hashCode()
}
~~~`,
  follow: ['@EmbeddedId class data class có cần no-arg constructor không?', 'Data class entity với @Version copy() gây lỗi gì cụ thể?', 'Spring Data projection interface đọc entity data class field access thế nào?'],
  tags: ['data class', 'JPA', 'Hibernate', 'composite key', '@EmbeddedId', '@IdClass', 'inheritance', '@Version', 'projection', 'kotlin-jpa']
},

{
  id: 'kotlin-048',
  topic: 'kotlin',
  level: 'senior',
  q: 'Bạn thiết kế ranh giới giữa Kotlin domain và Java SDK trả về platform type thế nào để NPE không rò rỉ vào business logic?',
  a: `**Tóm tắt:** Platform type là kiểu Kotlin nhìn thấy từ Java nullable/unannotated API; Kotlin không ép kiểm tra null, nên NPE có thể nổ sâu trong domain. Cách an toàn: annotation nullability ở phía Java, wrapper/adapter Kotlin, contract test và fail-fast tại boundary.

### Platform type là gì
Kotlin gọi Java API chưa có annotation nullability thì kiểu trả về là {{T!}} (platform type). Compiler cho phép coi là nullable hoặc non-null tùy ngữ cảnh, nên nếu Java trả null mà Kotlin coi non-null thì NPE xảy ra tại chỗ dùng, không phải tại boundary.

### Vì sao nguy hiểm
- Lỗi khó truy vết: stack trace chỉ vào code domain, không chỉ ra Java SDK.
- Test unit Kotlin không cover được vì giả lập Java trả non-null.
- Refactor Java có thể thay đổi nullability mà Kotlin không báo lỗi compile.

### Thiết kế boundary an toàn
1. **Java side**: thêm {{@Nullable}}/{{@NonNull}} (javax.annotation, jsr305, org.jetbrains.annotations) vào SDK/public API; hoặc dùng {{@NullMarked}} package-level.
2. **Kotlin side**: tạo adapter/wrapper gọi Java SDK, convert platform type sang Kotlin nullable/non-null ngay tại đây. Domain chỉ thấy Kotlin type rõ ràng.
3. **Fail-fast**: kiểm tra null ở adapter, throw IllegalArgumentException/IllegalStateException có message rõ.
4. **Contract test**: test adapter với Java mock trả null và non-null, assert mapping.

### Khi nào dùng
- Tích hợp SDK bên thứ ba (AWS SDK, JDBC, legacy Java module).
- Module Kotlin gọi module Java trong cùng monorepo.

### Pitfall production
- Dùng {{!!}} (not-null assertion) rải rác trong domain → NPE khó debug.
- Tin rằng Kotlin null safety tự bảo vệ khi gọi Java → sai.
- Annotation thiếu ở Java side → platform type rò rỉ.

### Ví dụ đời thực
Service thanh toán Kotlin gọi Java SDK legacy {{CustomerRepository.find(id)}} trả {{Customer!}}. Trước: code domain gọi {{repo.find(id).name}} và NPE khi customer chưa tồn tại, log chỉ thấy domain line. Sau: adapter trả {{Customer?}}, domain xử lý null → trả 404 rõ ràng; contract test mock null pass.

### Trả lời mẫu khi phỏng vấn
"Khi Kotlin gọi Java API chưa annotate nullability, kiểu trả về là platform type, compiler không ép kiểm tra null, nên NPE có thể nổ sâu trong domain và stack trace chỉ về code Kotlin, không chỉ ra Java SDK. Tôi thiết kế boundary: Java side thêm @Nullable/@NonNull hoặc @NullMarked package-level; Kotlin side tạo adapter/wrapper gọi Java SDK, convert platform type sang Kotlin nullable/non-null ngay tại boundary và fail-fast với message rõ. Domain chỉ thấy Kotlin type rõ ràng. Tôi tránh !! rải rác vì nó biến lỗi thành khó truy vết, và viết contract test cho adapter với cả trường hợp Java trả null và non-null, assert mapping đúng. Cách này giúp lỗi được phát hiện tại boundary, dễ debug và test, đồng thời giảm rủi ro refactor Java làm thay đổi nullability mà Kotlin không báo lỗi compile. Test unit Kotlin alone không cover được vì giả lập Java thường trả non-null, nên cần integration test với SDK thật."

> Senior tip: Platform type là "lỗ thủng" của null safety; boundary + annotation + contract test là cách production-grade để bịt lỗ thủng đó.`,
  follow: ['Bạn sẽ annotate nullability cho Java legacy module thế nào nếu không sửa được source?', 'Contract test adapter nên cover những case nào?', 'Khi Java trả collection nullable vs empty, Kotlin nên map thế nào?'],
  tags: ['kotlin', 'platform type', 'null safety', 'Java interop', 'boundary', 'adapter', 'contract test']
},
{
  id: 'kotlin-049',
  topic: 'kotlin',
  level: 'lead',
  q: 'Bạn rollout coroutines Kotlin hay virtual threads Java trong Spring Boot 3: tiêu chí đo lường và cách chuyển đổi an toàn ra sao?',
  a: `**Tóm tắt:** Quyết định dựa trên observability, cancellation, tooling và team skill; rollout theo module với metrics baseline, feature flag, rollback plan. Không rewrite toàn bộ cùng lúc.

### Cái gì → vì sao cần
Cả coroutine và virtual thread đều cho "code đồng bộ-looking" với concurrency cao. Nhưng khác nhau ở cancel, debug, monitoring, ecosystem. Lead cần quyết định dựa trên dữ liệu, không phải sở thích.

### Tiêu chí đo lường
- **Latency p99/p99.9** và throughput dưới tải.
- **Thread dump / jstack** readability: virtual thread dump lớn nhưng tooling quen; coroutine stack trace bị cắt bởi suspension.
- **Cancellation**: coroutine structured concurrency tự cancel child; virtual thread cần interrupt + cleanup thủ công.
- **Observability**: Micrometer, tracing (OpenTelemetry) integration; virtual thread có thread name; coroutine có coroutine name.
- **Resource cleanup**: DB connection, HTTP client; virtual thread blocking I/O tự trả thread; coroutine suspend trả thread.

### Cách chuyển đổi an toàn
1. **Baseline**: đo metrics hiện tại (Java thread pool) trước.
2. **Pilot module**: chọn 1 endpoint ít rủi ro, bật virtual thread hoặc coroutine, đo 1-2 tuần.
3. **Feature flag**: cho phép rollback nhanh.
4. **Gradual**: migrate module theo module, không big-bang.
5. **Cancel contract**: định nghĩa cancellation behavior cho mỗi endpoint (timeout, client disconnect).

### Khi nào chọn coroutine
- Team Kotlin mạnh, cần structured concurrency, cancellation propagation.
- Pipeline async phức tạp, Flow/Channel.

### Khi nào chọn virtual thread
- Codebase Java legacy, blocking I/O nhiều, muốn ít thay đổi.
- Tooling/monitoring Java quen thuộc.

### Pitfall production
- Bật virtual thread toàn app mà không test pinning (synchronized, native) → throughput giảm.
- Coroutine cancellation không propagate xuống JDBC blocking → thread leak.
- Không có rollback plan → incident kéo dài.

### Ví dụ đời thực
E-commerce API: pilot /products với virtual thread, p99 giảm 15%, nhưng /checkout dùng synchronized cache gây pinning → p99 tăng 40%. Quyết định: virtual thread cho endpoint không synchronized, coroutine cho pipeline phức tạp. Rollback flag giúp revert trong 5 phút.

### Trả lời mẫu khi phỏng vấn
"Tôi sẽ không chọn dựa trên hype mà dựa trên dữ liệu và rủi ro. Đầu tiên thu thập baseline metrics hiện tại (thread pool, latency, throughput), rồi pilot 1 endpoint ít rủi ro với feature flag để rollback nhanh, đo p99/throughput/thread dump/cancellation trong 1-2 tuần. Tiêu chí quyết định: cancellation propagation (coroutine có structured concurrency tự hủy child, virtual thread cần interrupt thủ công), observability integration (thread dump, JFR, Micrometer), pinning risk (synchronized, native), team skill và tooling quen thuộc. Rollout gradual theo module, không big-bang, luôn có rollback plan. Nếu codebase Java legacy blocking I/O nhiều, virtual thread ít thay đổi code; nếu pipeline async phức tạp và team Kotlin mạnh, coroutine structured concurrency phù hợp. Quan trọng là định nghĩa cancel contract cho từng endpoint (timeout, client disconnect) và test pinning/synchronization trước production. Virtual thread không phải silver bullet nếu bottleneck là DB connection pool; đo HikariCP active/idle và pool size trước khi đổi mô hình concurrency."

> Senior tip: Quyết định concurrency model là quyết định kiến trúc; dữ liệu pilot + rollback plan quan trọng hơn lý thuyết.`,
  follow: ['Bạn sẽ đo pinning thế nào trong production?', 'OpenTelemetry với coroutine/virtual thread khác nhau ra sao?', 'Rollback plan nên bao gồm những gì?'],
  tags: ['kotlin', 'coroutine', 'virtual thread', 'Spring Boot 3', 'rollout', 'observability', 'pilot', 'feature flag']
},
{
  id: 'kotlin-050',
  topic: 'kotlin',
  level: 'senior',
  q: 'Bạn dùng data class làm JPA entity trong Spring Boot 3: cạm bẫy equals/hashCode, no-arg constructor và open class giải quyết thế nào?',
  a: `**Tóm tắt:** Data class làm entity có rủi ro equals/hashCode theo tất cả field, copy() gây stale state, no-arg constructor thiếu. Giải pháp: plugin kotlin-jpa sinh no-arg constructor, kotlin-spring/all-open mở class, và equals/hashCode chỉ theo id (hoặc không override).

### Vì sao data class không phù hợp entity
- Data class tự sinh {{equals}}/{{hashCode}} theo **tất cả** thuộc tính → khi Hibernate dirty-checking và collection membership, thay đổi field làm thay đổi hashCode → entity "biến mất" khỏi Set/Map.
- {{copy()}} sinh ra object mới với state cũ → dễ stale.
- Data class mặc định {{final}} → Hibernate proxy không thể subclass → lazy loading fail.
- Thiếu no-arg constructor → Hibernate không instantiate được.

### Giải pháp với plugin
- **kotlin-jpa plugin**: sinh no-arg constructor cho class có @Entity/@Embeddable/@MappedSuperclass.
- **kotlin-spring (all-open)**: mở class và method cần thiết cho proxy/AOP.
- **equals/hashCode**: override chỉ theo id (hoặc không override, dùng identity). Tránh theo tất cả field.
- **copy()**: tránh dùng trên entity; nếu cần, dùng DTO riêng.

### Khi nào dùng data class cho entity
- Chỉ khi entity đơn giản, immutable-ish, và bạn hiểu rõ rủi ro. Khuyến nghị: DTO/projection dùng data class, entity dùng open class thường.

### Pitfall production
- Entity data class với @OneToMany trong Set → ConcurrentModification/lost update.
- Proxy initialization fail do final class.
- equals/hashCode theo tất cả field → N+1 và cache inconsistency.

### Ví dụ đời thực
Order entity data class với items Set. Khi thêm item, hashCode thay đổi → Set không tìm thấy entity cũ → duplicate insert. Fix: override equals/hashCode theo id, hoặc không override; tách OrderDto data class cho API.

### Trả lời mẫu khi phỏng vấn
"Data class sinh equals/hashCode theo tất cả thuộc tính, copy() và là final class theo mặc định, nên làm entity dễ gây lỗi: hashCode thay đổi khi field thay đổi làm entity mất khỏi Set/Map, proxy lazy loading fail vì Hibernate không thể subclass class final, và thiếu no-arg constructor khiến Hibernate không khởi tạo được entity. Tôi dùng plugin kotlin-jpa sinh no-arg constructor cho class có @Entity/@Embeddable/@MappedSuperclass, kotlin-spring/all-open mở class có @Entity để Hibernate tạo proxy, và override equals/hashCode chỉ theo id (hoặc không override, dùng identity mặc định) thay vì theo tất cả field. Đồng thời tách DTO data class cho API, entity dùng open class thường. Cách này giữ Hibernate dirty-checking và collection membership ổn định, tránh stale state do copy() và lỗi proxy. Trước khi deploy, tôi viết test thêm entity vào HashSet, persist, flush, rồi kiểm tra contains vẫn đúng."

> Senior tip: Entity nên là mutable identity object, không phải value object; data class sinh value semantics, nên tách entity và DTO.`,
  follow: ['Bạn sẽ override equals/hashCode cho entity với composite key thế nào?', 'kotlin-jpa plugin sinh constructor với visibility nào?', 'Khi nào nên dùng @ embeddable data class?'],
  tags: ['kotlin', 'data class', 'JPA', 'entity', 'equals', 'hashCode', 'no-arg constructor', 'open class', 'kotlin-jpa', 'kotlin-spring']
}
,
{
  id: 'kotlin-051',
  topic: 'kotlin',
  level: 'senior',
  q: 'Trong codebase trộn Java và Kotlin, bạn bật cờ compiler nào để Kotlin đọc đúng nullability của Java, và áp dụng JSpecify @NullMarked dần dần ra sao để không phá build cả team?',
  a: `**Tóm tắt:** Kotlin đọc được chú thích nullability của Java (JSR-305 như {{@Nullable}}/{{@NotNull}}, JetBrains, và JSpecify) nhưng mức độ nghiêm ngặt do cờ compiler {{-Xjsr305}} quyết định; mặc định nhiều phiên bản chỉ cảnh báo hoặc bỏ qua, nên hãy bật {{strict}} ở module dùng nhiều Java. JSpecify {{@NullMarked}} đặt ở cấp package biến "mặc định non-null" thành luật, giúp áp dụng dần từng package thay vì sửa cả codebase một lúc.

### Vì sao Kotlin phải "học" nullability của Java
Khi bạn gọi một method Java không có chú thích nullability, Kotlin thấy kiểu trả về là **platform type** (ví dụ {{String!}}): compiler không biết giá trị đó null hay không, nên không bắt bạn kiểm tra. Chú thích nullability chính là cách Java "nói cho" Kotlin biết contract. Nhưng nếu chú thích có mà compiler không được cấu hình để đọc, Kotlin vẫn coi là platform type — chú thích thành vô dụng. Vì vậy có hai việc tách biệt: (1) viết chú thích phía Java, (2) bật cờ cho compiler Kotlin đọc chúng.

### Ba mức của cờ -Xjsr305
Cờ {{-Xjsr305}} điều khiển cách Kotlin xử lý chú thích JSR-305 ({{javax.annotation.Nullable}}/{{NotNull}} và tương đương). Có ba giá trị:

| Giá trị | Hành vi | Khi dùng |
|---|---|---|
| {{ignore}} | Bỏ qua chú thích JSR-305, coi là platform type | Không muốn phụ thuộc annotation |
| {{warn}} | Đọc chú thích nhưng chỉ cảnh báo, không ép kiểu | Chuyển tiếp, ít gắt |
| {{strict}} | Coi chú thích là kiểu Kotlin thật ({{T}}/{{T?}}) | Module dùng nhiều Java, production |

Mặc định khác nhau theo phiên bản Kotlin, nên đừng đoán — hãy kiểm tra release notes của đúng phiên bản bạn dùng. Đặt trong build:

~~~kotlin
kotlinOptions {
    freeCompilerArgs = listOf("-Xjsr305=strict")   // đọc @Nullable/@NotNull thành kiểu thật
    jvmTarget = "17"
}
~~~

Với JSpecify ({{org.jspecify.annotations}}), Kotlin các bản gần đây đọc được {{@NullMarked}} và {{@Nullable}}; vẫn nên bật cấu hình phù hợp và kiểm phiên bản, vì đây là hướng chuẩn hoá mới hơn JSR-305.

### JSpecify @NullMarked theo package
Thay vì annotate từng method, JSpecify cho khai báo mặc định non-null cho cả package bằng {{@NullMarked}} trong {{package-info.java}}. Khi đó mọi kiểu trong package là non-null trừ khi đánh dấu {{@Nullable}} tường minh — đúng tinh thần "null là ngoại lệ, phải nói rõ".

~~~java
// src/main/java/com/acme/legacy/package-info.java
@org.jspecify.annotations.NullMarked
package com.acme.legacy;
~~~

Kotlin đọc package này sẽ hiểu {{User find(Long id)}} trả non-null, còn {{User? findNullable(Long id)}} mới cho phép null. Những package chưa migrate vẫn là platform type, nên hai thế giới cùng tồn tại.

### Chiến lược áp dụng dần (strangler)
1. Bật {{-Xjsr305=warn}} toàn repo trước để lộ chỗ nullability chưa khớp mà không đỏ build.
2. Chọn package Java "bẩn" nhất (gây nhiều NPE) thêm {{@NullMarked}}, sửa các method cố tình trả null thành {{@Nullable}}.
3. Khi package đã sạch, chuyển repo sang {{strict}}; build sẽ đỏ ở package chưa migrate còn platform type — đó là tín hiệu để tiếp tục.
4. Với SDK bên thứ ba không sửa được, bọc adapter Kotlin khai báo kiểu tường minh (xem câu về adapter).

### Bảng trade-off
| Cách | Ưu | Nhược |
|---|---|---|
| Chỉ {{strict}} toàn repo | ép chặt ngay | build đỏ hàng loạt, khó merge |
| {{warn}} rồi siết dần | an toàn, tăng tiến | kéo dài, dễ quên |
| {{@NullMarked}} từng package | khoanh vùng rõ | phải sửa Java, cần kỷ luật |

### Pitfall production
- Bật {{strict}} mà package lớn chưa annotate → hàng trăm lỗi compile, team tê liệt; luôn chuyển tiếp bằng {{warn}}.
- Annotation đặt sai vị trí (trên field thay vì method) khiến Kotlin không thấy; kiểm bằng {{javap -v}}.
- Generic lồng nhau ({{List<String>}}) không mang nullability phần tử qua type-use annotation nếu thư viện không hỗ trợ.
- JSpecify và JSR-305 trộn lẫn trong cùng package có thể cho tín hiệu mâu thuẫn; chọn một bộ chính.

### Ví dụ đời thực
Một hệ thống 8 module (4 Java, 4 Kotlin) liên tục NPE từ module Java {{legacy-billing}}. Trước: 23 NPE/tuần, mỗi lần debug trung bình 40 phút vì stack trace chỉ vào code Kotlin. Team bật {{-Xjsr305=warn}}, thêm {{@NullMarked}} cho package {{com.acme.billing}} (gây 60% NPE), sửa 14 method cố tình trả null thành {{@Nullable}}. Sau 2 tuần chuyển {{strict}}: build đỏ đúng 9 chỗ còn platform type ở package khác, sửa dần. Kết quả 30 ngày sau: NPE liên quan nullability giảm còn 2/tuần, thời gian debug trung bình còn 12 phút, không lần nào phải hotfix gấp.

### Trả lời mẫu khi phỏng vấn
"Kotlin đọc được chú thích nullability của Java như JSR-305 hay JSpecify, nhưng mức nghiêm ngặt do cờ -Xjsr305 quyết định; mặc định nhiều phiên bản chỉ cảnh báo, nên tôi bật strict ở module dùng nhiều Java. Để không phá build cả team, tôi chuyển tiếp: bắt đầu bằng warn để lộ chỗ chưa khớp, rồi thêm JSpecify @NullMarked theo từng package bẩn nhất, biến mặc định non-null thành luật và đánh dấu @Nullable tường minh. Khi package đã sạch thì siết strict; build đỏ ở package chưa migrate chính là tín hiệu còn việc. Với SDK bên thứ ba không sửa được, tôi bọc adapter Kotlin khai báo kiểu rõ ràng. Tôi kiểm annotation nằm đúng method bằng javap và viết test contract. Cách này giảm NPE tăng tiến mà không làm cả team kẹt vì build đỏ hàng loạt."
> Senior tip: coi nullability là hợp đồng phải migrate có kế hoạch: warn trước, @NullMarked từng package, strict sau cùng; đừng bật strict một lần rồi để cả team gánh hàng trăm lỗi compile.`,
  follow: ['Vì sao mặc định -Xjsr305 khác nhau giữa các phiên bản Kotlin lại quan trọng?', 'JSpecify @NullMarked khác annotate từng method ở điểm nào?', 'Generic Java List<String> có mang nullability phần tử sang Kotlin không?'],
  tags: ['null safety', 'platform types', 'JSpecify', 'NullMarked', 'Xjsr305', 'Java interop']
},
{
  id: 'kotlin-052',
  topic: 'kotlin',
  level: 'lead',
  q: 'Trong Spring Boot 3, bạn cần truyền state theo request (MDC, tenant, security) qua cả virtual thread lẫn coroutine. So sánh ThreadLocal, CoroutineContext và ScopedValue: chọn cái nào, vì sao, và bẫy khi trộn?',
  a: `**Tóm tắt:** Ba cơ chế giải quyết cùng bài toán "state theo ngữ cảnh" nhưng gắn với thứ khác nhau: **ThreadLocal** gắn với thread (virtual thread giữ được, coroutine resume sang thread khác thì mất); **CoroutineContext** gắn với coroutine (Element như MDCContext, ReactorContext), đi theo suspend; **ScopedValue** (JEP 429 → ổn định ở JDK 25) là giá trị bất biến theo phạm vi động, virtual thread con kế thừa, không phải ThreadLocal. Chọn theo mô hình chạy của từng ranh giới, và bridge tường minh khi trộn.

### 1. ThreadLocal: gắn với thread
ThreadLocal là biến "mỗi thread một bản sao". Virtual thread vẫn là thread JVM, nên ThreadLocal gắn với chính virtual thread chứ không phải luồng chở (carrier) — @Transactional JDBC, SecurityContext, MDC request id còn nguyên suốt vòng đời request. Nhưng coroutine suspend tại điểm chờ rồi resume trên thread khác: ThreadLocal của thread mới không có giá trị cũ, nên MDC/security/transaction "biến mất". Đây là lý do câu hỏi về suspend controller và virtual thread luôn bàn ThreadLocal.

### 2. CoroutineContext: gắn với coroutine
CoroutineContext là map các **Element** đi theo coroutine qua mọi điểm suspend, bất kể resume ở thread nào. Thư viện cung cấp sẵn cầu nối: kotlinx-coroutines-slf4j có **MDCContext** để MDC đi theo context; Spring 6 có cơ chế truyền SecurityContext; Reactor có **ReactorContext** khi dùng WebFlux. Đổi lại, code thuần Java/JDBC blocking không tự đọc CoroutineContext — phải bridge.

~~~kotlin
// Coroutine: MDC request id đi theo context, không mất khi resume
suspend fun load(id: Long): Order = withContext(MDCContext(), Dispatchers.IO) {
    repo.find(id)          // MDC.get("requestId") vẫn còn trong Dispatchers.IO
}
~~~

### 3. ScopedValue: giá trị theo phạm vi động (JDK 25 ổn định)
ScopedValue là "biến theo phạm vi": bạn mở phạm vi bằng {{ScopedValue.where(KEY, value)}} rồi gọi khối {{run}} bên trong, mọi code gọi sâu bên trong (kể cả virtual thread con) đọc được qua {{KEY.get()}}; ra khỏi phạm vi thì giá trị biến mất. Khác ThreadLocal: bất biến, không rò rỉ giữa các task tái dùng thread, và virtual thread con **kế thừa** giá trị của cha. Rất hợp với mô hình virtual thread (mỗi request một virtual thread, state sống theo request). Nhược: chỉ đọc được trong phạm vi {{where}}, không phải "set rồi quên" như ThreadLocal.

~~~java
// Java 25: state theo request, virtual thread con kế thừa
static final ScopedValue<String> TENANT = ScopedValue.newInstance();
ScopedValue.where(TENANT, "acme").run(() -> {
    handleRequest();           // code bên trong gọi TENANT.get() thấy "acme"
});
~~~

### Bảng so sánh
| Tiêu chí | ThreadLocal | CoroutineContext | ScopedValue |
|---|---|---|---|
| Gắn với | Thread | Coroutine | Phạm vi động (scope) |
| Virtual thread | Giữ (gắn virtual thread) | Cần bridge | Kế thừa sang con |
| Coroutine | Mất khi resume thread khác | Đi theo suspend | Không tự theo coroutine |
| Tính bất biến | Có thể mutable | Element bất biến | Bất biến |
| Rò rỉ task tái dùng | Có nguy cơ | Không | Không |

### Khi trộn virtual thread và coroutine
- Nếu một request chạy hoàn toàn trên virtual thread: ThreadLocal/ScopedValue là đủ, ít chi phí.
- Nếu request là suspend controller (coroutine) gọi JDBC blocking: dùng MDCContext + SecurityContext propagation, đừng trông cậy ThreadLocal.
- Nếu coroutine gọi thư viện Java tạo virtual thread bên trong: state không tự nhảy sang virtual thread đó trừ khi dùng ScopedValue (kế thừa) hoặc truyền tường minh.
- Nguyên tắc: mỗi ranh giới chọn một mô hình, bridge ở adapter, không trộn "nửa coroutine nửa virtual thread" trong cùng đường đi.

### Pitfall production
- Dùng ThreadLocal cho state request trong coroutine thuần → mất MDC, log không có request id, debug mù.
- Quên dọn ThreadLocal trên thread pool tái dùng → rò dữ liệu giữa hai request (lộ tenant A cho tenant B).
- ScopedValue cố set rồi đọc ngoài scope → {{NoSuchElementException}}; nó không phải ThreadLocal.
- Coroutine bắt CancellationException làm mất tín hiệu hủy, state không được dọn.

### Ví dụ đời thực
Một gateway Spring Boot 3.2 dùng virtual thread, log thiếu request id ở 30% request vì một đoạn dùng {{Executors}} thread pool riêng không kế thừa ThreadLocal. Chuyển state sang ScopedValue: virtual thread con kế thừa tenant, log đủ request id. Một service khác dùng suspend controller + JDBC: SecurityContext mất sau resume, endpoint trả 401 ngẫu nhiên 5% request; thêm SecurityContext propagation + MDCContext, lỗi về 0. Đo được: thời gian debug incident giảm từ 25 xuống 8 phút nhờ log có request id; tỷ lệ 401 oan về 0.

### Trả lời mẫu khi phỏng vấn
"Ba cơ chế gắn state với ba thứ khác nhau. ThreadLocal gắn với thread: virtual thread giữ được nên @Transactional JDBC và MDC còn nguyên, nhưng coroutine resume sang thread khác thì mất. CoroutineContext gắn với coroutine: dùng MDCContext và SecurityContext propagation để state đi theo suspend. ScopedValue ổn định ở JDK 25 là giá trị bất biến theo phạm vi động, virtual thread con kế thừa, không rò rỉ giữa task tái dùng. Tôi chọn theo mô hình chạy: request hoàn toàn virtual thread thì ThreadLocal/ScopedValue là đủ; suspend controller thì CoroutineContext; trộn thì bridge ở adapter và không trộn nửa vời trong cùng đường đi. Tôi từng gặp mất SecurityContext sau resume gây 401 oan, và thiếu request id do thread pool không kế thừa ThreadLocal; chuyển sang propagation + ScopedValue đã dứt điểm, thời gian debug incident giảm đáng kể, log có đầy đủ request id, tỷ lệ 401 oan về 0."
> Senior tip: state theo request phải chọn đúng "món đồ chơi" theo mô hình chạy; với virtual thread hãy thử ScopedValue (kế thừa, không rò rỉ), với coroutine dùng CoroutineContext — và luôn test log có request id sau resume.`,
  follow: ['ScopedValue kế thừa sang virtual thread con như thế nào?', 'Vì sao ThreadLocal có nguy cơ rò dữ liệu trên thread pool tái dùng?', 'Bạn propagate SecurityContext qua suspend bằng cách nào?'],
  tags: ['ThreadLocal', 'ScopedValue', 'CoroutineContext', 'virtual thread', 'coroutine', 'Spring Boot 3']
},
{
  id: 'kotlin-053',
  topic: 'kotlin',
  level: 'senior',
  q: 'Bạn nói data class không hợp làm JPA entity, nhưng có chỗ data class lại rất hợp trong JPA. Đó là khi nào, và bạn cấu hình Hibernate 6 cho @Embeddable immutable (value object) thế nào cho đúng?',
  a: `**Tóm tắt:** Data class sai cho {{@Entity}} (identity mutable, equals/hashCode theo mọi field, proxy) nhưng **đúng** cho {{@Embeddable}} — value object bất biến như {{Money}}, {{Address}}: ở đây value semantics (hai giá trị bằng nhau nếu các trường bằng nhau) chính là điều ta muốn, và immutable nên equals/hashCode ổn định. Với Hibernate 6, dùng constructor binding (một constructor duy nhất, cần tên tham số trong bytecode qua {{javaParameters=true}}); value class {{@JvmInline}} cho value object một trường.

### 1. Vì sao value object hợp data class
**Value object** là object không có identity riêng, chỉ có giá trị: hai {{Money(100, VND)}} là "bằng nhau" bất kể là hai instance khác nhau. **Entity** thì ngược lại: có identity theo id, state thay đổi được. Data class sinh equals/hashCode/toString theo các trường — đúng cho value object, sai cho entity. Vì value object immutable, hashCode không đổi sau khi tạo, nên an toàn cho Set/Map; không có proxy lazy; không có id null trước persist. Đây là chỗ data class toả sáng trong JPA.

### 2. Entity vs value object
| Tiêu chí | {{@Entity}} | {{@Embeddable}} (value object) |
|---|---|---|
| Identity | Theo id | Theo giá trị |
| Mutable | Cần mutable | Nên immutable (val) |
| equals/hashCode | Theo business key/id | Theo mọi trường (đúng) |
| Proxy lazy | Cần open | Không cần |
| Data class | Không hợp | Rất hợp |

### 3. Hibernate 6 constructor binding cho @Embeddable
Hibernate 6 gán được value object qua constructor (constructor binding) nếu có một constructor duy nhất và tên tham số có trong bytecode. Bật {{javaParameters = true}} (Spring Boot Gradle plugin tự bật) để Kotlin đưa tên tham số vào bytecode. Nếu dùng field/property access thì cần no-arg — mâu thuẫn với immutable data class, nên hãy dùng constructor binding.

~~~kotlin
@JvmInline value class Money(val amount: BigDecimal)   // value object một trường

@Embeddable
data class Address(
    val city: String,
    val zip: String        // val: immutable, equals/hashCode theo cả hai
)

@Entity
open class Customer(                       // entity: class thường, open cho proxy
    @Id @GeneratedValue var id: Long? = null
) {
    lateinit var name: String
    var address: Address? = null           // Hibernate nhúng Address qua constructor
}
~~~

### 4. Cạm bẫy cần nhớ
- {{@Embeddable}} data class không có no-arg: nếu cấu hình Hibernate dùng field access (ví dụ {{@Access(AccessType.FIELD)}}) sẽ lỗi khởi tạo; giữ constructor binding.
- Collection các embeddable ({{List<Address>}}) dùng equals/hashCode để so trùng — value semantics ở đây là mong muốn, nhưng danh sách lớn tốn chi phí so sánh.
- {{@AttributeOverride}} để đổi tên cột khi cùng embeddable xuất hiện hai lần trong một entity.
- Đừng để embeddable tham chiếu entity (quan hệ) — value object phải thuần giá trị.
- {{@JvmInline value class}} làm id thì Hibernate hỗ trợ hạn chế; id nên là kiểu nguyên thuỷ/đơn giản.

### Bảng lựa chọn
| Nhu cầu | Kiểu Kotlin | Ghi chú |
|---|---|---|
| Entity | class thường, open | mutable, identity theo id |
| Value object nhiều trường | data class (val) | constructor binding |
| Value object một trường | @JvmInline value class | boxing khi vào generic |
| DTO/API | data class | tách khỏi entity |

### Pitfall production
- Dùng data class cho cả entity lẫn value object "cho gọn" → entity lỗi identity; phải phân biệt rõ.
- Quên javaParameters → Hibernate không thấy tên tham số, lỗi "could not determine constructor".
- Embeddable mutable (var) bị sửa sau khi vào Set → hash đổi, mất phần tử.
- Nhầm value class làm id JPA → lỗi mapping khó hiểu.

### Ví dụ đời thực
Một hệ thống thương mại điện tử (Spring Boot 3, Hibernate 6, PostgreSQL) tách {{Address}} và {{Money}} thành {{@Embeddable}} data class immutable, entity {{Customer}} vẫn là class thường. Ban đầu dùng field access nên Hibernate báo không khởi tạo được Address (thiếu no-arg); chuyển sang constructor binding + {{javaParameters=true}} thì hết. Lỗi khởi tạo embeddable được khắc phục, số dòng equals/hashCode thủ công giảm đáng kể (data class sinh hộ), và test so sánh {{Address}} trong {{Set}} đúng value semantics. Review sau đó chốt quy ước: entity = class thường, value object = data class.

### Trả lời mẫu khi phỏng vấn
"Data class sai cho entity vì identity mutable và equals theo mọi field, nhưng rất hợp cho @Embeddable value object như Address hay Money: value object không có identity, chỉ có giá trị, immutable, nên equals/hashCode theo mọi trường là đúng và ổn định. Với Hibernate 6 tôi dùng constructor binding: một constructor duy nhất và bật javaParameters để tên tham số vào bytecode; nếu dùng field access thì cần no-arg, mâu thuẫn với immutable. Value object một trường thì dùng @JvmInline value class. Tôi giữ entity là class thường open, value object là data class val, DTO là data class riêng. Trong dự án, tách Address và Money thành embeddable data class giảm hơn trăm dòng equals thủ công và test Set đúng value semantics; còn entity vẫn class thường để identity và proxy hoạt động. Lỗi khởi tạo embeddable được khắc phục, review chốt quy ước entity class thường, value object data class."
> Senior tip: ranh giới rõ: entity = class mutable theo id, value object = data class immutable theo giá trị. Khi Hibernate báo không khởi tạo được embeddable, kiểm access type và javaParameters trước khi thêm no-arg phá vỡ immutable.`,
  follow: ['Constructor binding của Hibernate 6 cần điều kiện gì ở bytecode?', 'Khi nào @JvmInline value class làm embeddable bị boxing?', 'Collection @Embeddable dùng equals/hashCode có tốn kém gì không?'],
  tags: ['data class', 'Embeddable', 'value object', 'Hibernate 6', 'JPA', 'constructor binding']
},
{
  id: 'kotlin-054',
  topic: 'kotlin',
  level: 'senior',
  q: 'Kotlin gọi Java method trả về kiểu nguyên thuỷ có hộp (Integer, Long, Boolean) mà không có chú thích nullability: vì sao NPE vẫn nổ dù bạn nghĩ đã "an toàn kiểu", và bạn xử lý ở ranh giới thế nào?',
  a: `**Tóm tắt:** Java khai báo {{Integer getAge()}} không chú thích nullability thì Kotlin thấy kiểu nền tảng {{Int!}}. Khi bạn gán vào {{val age: Int = obj.age}}, compiler chèn lệnh **mở hộp** (unboxing, gọi {{intValue()}}); nếu Java trả {{null}} thì NPE nổ **ngay tại dòng gán**, không phải ở chỗ dùng. Hãy coi mọi kiểu nguyên thuỷ có hộp từ Java là {{Int?}}/{{Long?}}/{{Boolean?}} cho tới khi có chú thích đáng tin, rồi mới quy về kiểu không-null bằng giá trị mặc định tường minh.

### Vì sao kiểu có hộp nguy hiểm khác String
Trong Java, {{int}} là kiểu nguyên thuỷ (primitive) luôn có giá trị, còn {{Integer}} là **class bọc** (wrapper) và **có thể là null** — Java dev cố tình dùng {{Integer}} khi cần biểu diễn "chưa có dữ liệu". Kotlin ánh xạ {{Int}} (không-null) thành {{int}}, còn {{Int?}} thành {{java.lang.Integer}}. Khi gán một {{Int!}} vào {{Int}}, compiler phải mở hộp: lấy giá trị {{int}} từ object {{Integer}}. Nếu object là null, lệnh mở hộp ném NPE. Điểm khác biệt so với String: null String chỉ nổ khi bạn gọi phương thức; null {{Integer}} nổ ngay lúc **giải nén kiểu**, nên nó cắn ở ranh giới gán và dễ bị bỏ sót khi review.

### Cơ chế mở hộp
~~~java
// Java: không chú thích nullability
public Integer getAge() { return cache.get(name); } // có thể null nếu chưa có
public int getQty() { return 5; }                   // primitive: không bao giờ null
~~~
~~~kotlin
val age: Int = javaObj.age    // Int! -> compiler chèn intValue(); null => NPE tại dòng này
val qty: Int = javaObj.qty    // an toàn: phía Java trả int thật
val age2: Int? = javaObj.age  // đúng: coi là có thể null, không mở hộp
val usable = javaObj.age ?: 0 // có giá trị mặc định khi null
~~~
Với {{Boolean!}} cũng vậy: gán vào {{Boolean}} non-null sẽ mở hộp {{booleanValue()}}. Với mảng, {{IntArray}} là mảng primitive, còn {{Array<Int?>}} mới chứa được phần tử null — trộn hai thứ này gây lỗi kiểu hoặc NPE.

### Bảng ánh xạ kiểu
| Java khai báo | Kotlin thấy | Có null được không | Cách dùng an toàn |
|---|---|---|---|
| {{int}} | {{Int}} | Không | Dùng trực tiếp |
| {{Integer}} (không annotation) | {{Int!}} | Có thể | Gán vào {{Int?}} hoặc dùng {{?:}} |
| {{Integer}} + {{@Nullable}} | {{Int?}} | Có | Xử lý null tường minh |
| {{OptionalInt}} | {{OptionalInt!}} | Không (container) | {{orElse(0)}} rồi dùng |

### Khi nào gặp nhiều
- SDK Java cũ, client HTTP của đối tác, thư viện chưa migrate sang JSpecify.
- {{Map<String, Integer>}} của Java: {{map.get(key)}} trả {{Integer!}}, thiếu key là null.
- Kết quả JSON deserialize qua thư viện Java rồi trả sang Kotlin.
- Giá trị đếm/thứ hạng/thờiouts có thể "chưa biết" — Java hay dùng wrapper để phân biệt với 0.

### Pitfall production
- Dùng {{!!}} không cứu được: {{obj.age!!}} vẫn mở hộp và nổ nếu null, chỉ đổi thông báo lỗi.
- Cạm bẫy so sánh {{Integer}} bằng {{==}} là của **Java** (so tham chiếu, phụ thuộc cache -128..127); trong Kotlin {{==}} đã là so **giá trị** (gọi {{equals}}), chỉ {{===}} mới so tham chiếu — đừng dùng {{===}} khi muốn so giá trị số.
- {{OptionalInt}} của Java: đừng gọi {{getAsInt()}} khi chưa chắc có giá trị; dùng {{orElse}}.
- Đừng để kiểu {{Int!}} lan xuống domain; chuẩn hoá ở adapter.

### Ví dụ đời thực
Một hệ thống khách hàng thân thiết (Spring Boot 3, Kotlin) gọi CRM Java {{crmClient.getTier(customerId)}} trả {{Integer}} không chú thích. Khách **mới** chưa được phân hạng nên CRM trả null. Code viết {{val tier: Int = crmClient.getTier(id)}} để tính điểm.
- **Triệu chứng:** đợt chạy chiến dịch, khoảng 19:00–19:40 có 2.300 lỗi {{NullPointerException}} tại {{LoyaltyService.kt:61}}, tỷ lệ 500 của {{POST /loyalty/points}} tăng từ 0,1% lên 5,2% (khoảng 1.400 request/giờ bị ảnh hưởng).
- **Điều tra:** theo {{requestId}} trong log tập trung (ELK) thấy stack trace NPE tại dòng gán {{tier}}; metric Micrometer {{http_server_requests_seconds_count}} với {{status="500"}} trùng thời điểm. Dữ liệu khách mới cho thấy {{getTier}} trả null.
- **Nguyên nhân gốc:** Kotlin coi {{Integer!}} là non-null khi gán vào {{Int}}, chèn lệnh mở hộp {{intValue()}}; CRM trả null cho khách mới → NPE tại ranh giới.
- **Cách xử lý:** (1) đổi sang {{val tier: Int? = crmClient.getTier(id)}}; (2) logic tính điểm dùng {{tier ?: 0}} và hiển thị "Chưa phân hạng"; (3) thêm chú thích {{@Nullable}} phía CRM nếu sửa được; (4) contract test với fixture khách mới.
- **Kết quả đo được:** sau deploy, NPE liên quan {{tier}} về 0 trong 14 ngày, tỷ lệ 500 của {{/loyalty/points}} trở lại 0,1%.

### Trả lời mẫu khi phỏng vấn
"Khi Java khai báo Integer hay Boolean mà không có chú thích nullability, Kotlin thấy kiểu nền tảng như Int!, và lúc tôi gán vào biến Int không-null, compiler chèn lệnh mở hộp intValue; nếu Java trả null thì NPE nổ ngay tại dòng gán chứ không phải ở chỗ dùng. Điều này khác String: null Integer cắn lúc giải nén kiểu nên dễ bị bỏ sót khi review. Tôi xử lý bằng cách coi mọi kiểu nguyên thuỷ có hộp từ Java là nullable, gán vào Int? hoặc dùng elvis với giá trị mặc định, rồi mới quy về non-null tường minh. Tôi cũng thêm chú thích @Nullable phía Java khi sửa được, tránh !! vì nó không cứu được, và viết contract test với fixture giá trị null. Trong dự án khách hàng thân thiết, CRM trả null cho khách mới khiến 5% request loyalty lỗi 500; đổi sang Int? và mặc định 0 đã dứt điểm, NPE về 0 sau hai tuần theo dõi."
> Senior tip: với kiểu nguyên thuỷ có hộp từ Java, mặc định là nullable cho tới khi có chú thích; chuẩn hoá ở adapter một lần bằng {{Int?}} hoặc {{?:}}, đừng để {{Int!}} lan xuống domain.`,
  follow: ['Vì sao {{obj.age!!}} vẫn nổ NPE khi Java trả null?', '{{OptionalInt}} của Java khác {{Integer}} thế nào khi gọi từ Kotlin?', 'So sánh {{Integer}} bằng {{===}} trong Kotlin có gì sai?'],
  tags: ['null safety', 'platform types', 'boxed primitives', 'unboxing', 'Java interop']
},
{
  id: 'kotlin-055',
  topic: 'kotlin',
  level: 'lead',
  q: 'Bật spring.threads.virtual.enabled=true nhưng throughput không tăng. Cờ này áp dụng cho executor nào, không áp dụng cho cái nào, và khác gì so với chuyển sang coroutine?',
  a: `**Tóm tắt:** Cờ {{spring.threads.virtual.enabled=true}} chỉ đổi **một số executor do Spring Boot tự cấu hình** (application task executor, {{@Async}}, bộ xử lý request của Tomcat) sang virtual thread; nó **không** đụng tới HikariCP connection pool, executor bạn tự tạo bằng {{Executors.newFixedThreadPool}}, {{ForkJoinPool.commonPool}}/{{parallelStream}}, hay Kafka listener. Nếu nút thắt là DB pool hoặc executor tự tạo, bật cờ không cải thiện gì. Coroutine thì phải sửa code nhưng cho structured concurrency và cancellation tự động.

### Cờ này thực sự làm gì
Từ Spring Boot 3.2, khi đặt {{spring.threads.virtual.enabled=true}}, các executor **được Spring Boot auto-configure** sẽ chạy mỗi task trên một virtual thread: application task executor (dùng cho {{@Async}} và một số tác vụ nền), và cơ chế nhận request của web server (Tomcat). Đây là thay đổi cấu hình, không phải rewrite code — nhưng phạm vi hẹp hơn nhiều người tưởng.

### Những thứ KHÔNG bị cờ ảnh hưởng
~~~text
spring.threads.virtual.enabled=true
~~~
~~~java
// 1) Executor tự tạo: vẫn là pool platform thread cố định
ExecutorService pool = Executors.newFixedThreadPool(8);   // 8 thread, cờ không đổi

// 2) parallelStream: dùng ForkJoinPool.commonPool, vẫn platform thread
int n = list.parallelStream().map(x -> x * 2).count();

// 3) HikariCP: connection pool có số connection cố định, mỗi connection gắn 1 thread
//    pool 20 -> tối đa 20 truy vấn DB đồng thời, virtual thread không tăng con số này

// 4) Kafka listener / @Scheduled với executor riêng: không tự chuyển
~~~
Điểm mấu chốt: virtual thread làm **rẻ chi phí chờ** (blocking I/O không giữ platform thread), nhưng **không** tạo thêm connection DB, không thêm lõi CPU, không tăng rate limit của dịch vụ bên ngoài.

### Vì sao throughput không tăng
- Nếu request chủ yếu **chờ DB connection**: pool 20 là trần cứng; 5.000 request đồng thời vẫn xếp hàng chờ 20 connection. Bật cờ chỉ đổi thread chờ, không đổi trần.
- Nếu **CPU-bound**: virtual thread không thêm core; throughput bị chặn bởi số lõi.
- Nếu nút thắt nằm trong **executor tự tạo** (ví dụ {{newFixedThreadPool(8)}}): cờ không áp dụng, vẫn nghẽn ở 8 thread.
- Nếu có {{synchronized}} quanh I/O: virtual thread bị **pin** vào carrier thread (JDK 21–23), mất lợi ích.

### Coroutine khác gì
| Tiêu chí | Bật cờ virtual thread | Chuyển sang coroutine |
|---|---|---|
| Thay đổi code | Gần như không | Nhiều: suspend, dispatcher, có thể phải đổi sang R2DBC |
| Phạm vi | Executor auto-configure | Toàn bộ đường đi nếu viết suspend |
| Structured concurrency | Không có sẵn | Có (coroutineScope, cancellation) |
| Nút thắt DB pool | Không giải quyết | Không giải quyết (vẫn cần bulkhead) |
| Debug | Thread dump quen thuộc | Cần -Dkotlinx.coroutines.debug |

Coroutine không phải "đường tắt" cho nút thắt tài nguyên: nó cũng bị chặn bởi DB pool. Lợi ích thật của coroutine là cancellation và tổ chức async, không phải "bật là nhanh".

### Đo lường trước khi kết luận
- {{jcmd <pid> Thread.print}} hoặc {{/actuator/threaddump}}: xem còn bao nhiêu platform thread, có {{VIRTUAL}} không.
- JFR event {{jdk.VirtualThreadPinned}} để phát hiện pinning.
- HikariCP metrics {{hikaricp.connections.active}}/{{pending}}: nếu pending cao, nút thắt là DB pool.
- p95/p99 và throughput trước/sau, cùng một workload.

### Pitfall production
- Tưởng cờ = "mọi executor thành virtual"; thực tế chỉ auto-configure.
- Bật cờ rồi quên tăng pool DB → throughput đứng yên, dễ kết luận sai là "virtual thread vô dụng".
- {{synchronized}} quanh I/O gây pin; dùng {{ReentrantLock}}.
- Trộn nửa coroutine nửa virtual thread trong cùng request làm debug khó.

### Ví dụ đời thực
Một API đặt hàng (Spring Boot 3.2, Kotlin, MVC + JDBC) bật {{spring.threads.virtual.enabled=true}} để xử lý burst. Trước: p99 700ms, Tomcat 200 thread. Sau khi bật: p99 vẫn ~690ms, throughput gần như không đổi.
- **Điều tra:** {{hikaricp.connections.active}} chạm 20/20 liên tục, {{hikaricp.connections.pending}} trung bình 180; thread dump cho thấy request chờ lấy connection chứ không chờ thread. Một executor {{Executors.newFixedThreadPool(8)}} dùng cho gọi dịch vụ kho vẫn nghẽn ở 8.
- **Nguyên nhân gốc:** nút thắt là DB pool 20 và executor tự tạo 8, không phải Tomcat thread; cờ virtual thread không đụng tới hai thứ này.
- **Cách xử lý:** tăng HikariCP lên 50 (khớp capacity DB), thay executor cố định bằng virtual thread executor hoặc dùng {{@Async}} với cờ, thêm bulkhead {{Semaphore}} cho dịch vụ kho, đo lại.
- **Kết quả đo được:** p99 về 240ms, throughput tăng 2,3 lần; nếu đã dùng coroutine thì cũng phải chỉnh pool tương tự, tức là lợi ích nằm ở capacity chứ không ở mô hình chạy.

### Trả lời mẫu khi phỏng vấn
"Cờ spring.threads.virtual.enabled chỉ chuyển các executor do Spring Boot tự cấu hình sang virtual thread, gồm application task executor, @Async và bộ nhận request của Tomcat; nó không đụng tới HikariCP, executor tôi tự tạo, parallelStream hay Kafka listener. Nên nếu nút thắt là DB pool 20 connection hay một executor cố định 8 thread, bật cờ không cải thiện throughput, và tôi từng gặp đúng ca này: p99 đứng yên vì pending connection cao, không phải thiếu thread. Coroutine cũng không giải quyết nút thắt tài nguyên; lợi ích của nó là structured concurrency và cancellation, đổi lại phải sửa nhiều code. Tôi luôn đo HikariCP active/pending, thread dump và JFR pinning trước khi kết luận, rồi tăng capacity đúng chỗ thay vì đổi mô hình chạy một cách mù quáng. Sau khi tăng HikariCP và thêm bulkhead Semaphore, p99 cải thiện đáng kể, throughput tăng rõ rệt. Đó là bằng chứng nút thắt là capacity chứ không phải mô hình chạy."
> Senior tip: virtual thread làm rẻ chi phí chờ, không tạo thêm connection hay CPU; trước khi bật cờ, hãy xác định nút thắt là thread, connection pool hay CPU — con số pending của HikariCP thường nói rõ hơn mọi benchmark.`,
  follow: ['Bạn xác định nút thắt là thread hay DB connection bằng metric nào?', 'spring.threads.virtual.enabled có áp dụng cho @Scheduled và Kafka listener không?', 'Coroutine có làm tăng throughput khi nút thắt là DB pool không?'],
  tags: ['virtual thread', 'coroutine', 'Spring Boot 3', 'executor', 'HikariCP', 'throughput']
},
{
  id: 'kotlin-056',
  topic: 'kotlin',
  level: 'senior',
  q: 'Bạn dùng data class làm JPA entity và thấy {{@PrePersist}}/{{@PreUpdate}}, {{@CreatedDate}} không chạy đúng, hoặc thay đổi không được lưu. Vì sao, và bạn thiết kế entity Kotlin thế nào cho lifecycle và auditing hoạt động?',
  a: `**Tóm tắt:** JPA lifecycle callback và auditing chỉ chạy trên entity **đang được quản lý (managed)** trong lúc flush. Data class là bất biến (các trường {{val}}) và rất hay bị {{copy()}}; {{copy()}} tạo ra instance **detached** (không được quản lý) nên callback không chạy và dirty checking bỏ qua. Trường audit kiểu {{val}} chỉ gán ở constructor, listener không ghi được giá trị mới. Hãy dùng class thường với {{var}} cho trường mà Hibernate/auditing cần ghi, mutate trên instance managed trong transaction, và đừng {{copy()}} entity.

### Lifecycle callback và auditing hoạt động thế nào
Hibernate gọi {{@PrePersist}} trước khi insert, {{@PreUpdate}} trước khi update, {{@PostLoad}} sau khi load — nhưng chỉ trên entity **managed** (đang nằm trong persistence context, do {{save}}/{{find}}/query trả về trong transaction). Spring Data JPA auditing dùng {{@EntityListeners(AuditingEntityListener.class)}} cùng {{@EnableJpaAuditing}} và các annotation {{@CreatedDate}}/{{@LastModifiedDate}}; listener **ghi giá trị vào trường** qua accessor trong lúc persist/update. Nếu trường là {{val}} (không có setter) hoặc instance là detached, việc ghi không xảy ra hoặc không được lưu.

### Entity Kotlin an toàn cho lifecycle
~~~kotlin
@Entity
@EntityListeners(AuditingEntityListener::class)   // bật auditing
open class Invoice(
    @Id @GeneratedValue var id: Long? = null
) {
    var status: String = "NEW"                    // var: Hibernate/auditing ghi được

    @CreatedDate lateinit var created: Instant    // auditing set khi insert
    @LastModifiedDate lateinit var updated: Instant

    @PrePersist fun beforeInsert() { /* set giá trị mặc định trên chính entity này */ }
    @PreUpdate fun beforeUpdate()   { /* chỉ chạy khi entity managed bị dirty */ }
}
~~~
Điểm cốt lõi: callback và auditing cần **ghi** vào entity, nên các trường liên quan phải là {{var}} (có setter hoặc field ghi được), và thao tác phải diễn ra trên **instance managed** trong transaction.

### Vì sao data class làm hỏng
- {{val}} trong data class không có setter; listener/auditing không ghi được {{created}}/{{updated}} sau constructor.
- {{copy()}} tạo instance **detached**; gọi {{save(copy)}} khiến Spring Data gọi {{merge}}, trả về một instance managed **khác**; bạn giữ bản gốc detached nên {{@PreUpdate}} không chạy và thay đổi không được flush.
- {{merge}} semantics: với entity có id, {{save}} gọi {{merge}} (SELECT rồi copy state vào bản managed); data class immutable khiến bạn khó phân biệt instance nào managed.
- {{toString}}/{{equals}} của data class còn có thể chạm lazy collection khi log trong callback.

### Bảng managed vs detached
| Tình huống | Callback {{@PreUpdate}} | Thay đổi có được lưu |
|---|---|---|
| Instance managed, đổi {{var}} trong transaction | Chạy | Có (dirty checking) |
| Instance {{copy()}} detached, {{save}} | Không chạy trên bản gốc | Không (merge trả bản khác) |
| Trường {{val}} + auditing | Listener không ghi được | Giá trị cũ/null |

### Cách an toàn
1. Entity là class thường {{open}}, không phải data class.
2. Trường mutable và trường audit dùng {{var}}; {{@CreatedDate}}/{{@LastModifiedDate}} khai báo trên {{var}} (hoặc {{lateinit var}}).
3. Đọc entity bằng {{findById}} trong transaction, mutate trực tiếp, để dirty checking và callback chạy; không {{copy()}}.
4. Cần object bất biến để truyền đi thì map sang **DTO data class** riêng, không dùng chính entity.
5. Bật {{@EnableJpaAuditing}} và {{@EntityListeners(AuditingEntityListener::class)}}; viết test kiểm tra {{updated}} đổi sau update.

### Pitfall production
- {{@LastModifiedDate}} trên {{val}} không bao giờ đổi → audit sai, khó truy vết.
- {{copy()}} rồi {{save}} tạo bản ghi mới hoặc lost update; tưởng đã lưu nhưng không.
- {{@PreUpdate}} không chạy trên detached → logic nghiệp vụ trong callback bị bỏ qua.
- Quên {{@EnableJpaAuditing}} → annotation audit im lặng không có tác dụng.

### Ví dụ đời thực
Một hệ thống hoá đơn (Spring Boot 3, Hibernate 6, Kotlin) dùng {{data class Invoice(... @CreatedDate val created, @LastModifiedDate val updated, var status)}}.
- **Triệu chứng:** khi chuyển trạng thái hoá đơn, {{updated}} không đổi, và khoảng 6% thay đổi trạng thái biến mất sau restart; log không có lỗi.
- **Điều tra:** service viết {{val next = invoice.copy(status = "PAID"); repo.save(next)}}. {{copy()}} tạo instance detached; {{save}} gọi {{merge}} trả bản managed khác, bản gốc bị bỏ; {{@PreUpdate}}/auditing không chạy trên detached; {{val updated}} không ghi được.
- **Nguyên nhân gốc:** data class immutable + {{copy()}} + {{val}} mâu thuẫn với lifecycle/auditing vốn cần ghi trên instance managed.
- **Cách xử lý:** đổi sang class thường {{open}} với {{var status}} và {{lateinit var updated}}; đọc bằng {{findById}} trong transaction rồi gán {{status}} trực tiếp; bật {{@EnableJpaAuditing}}; DTO riêng cho API; test {{updated}} đổi sau update.
- **Kết quả đo được:** {{updated}} cập nhật đúng 100%, không còn mất thay đổi sau restart, test lifecycle pass.

### Trả lời mẫu khi phỏng vấn
"Lifecycle callback và auditing chỉ chạy trên entity đang được quản lý trong lúc flush, và chúng cần ghi giá trị vào trường. Data class bất biến với các trường val, lại hay bị copy; copy tạo instance detached nên callback không chạy, dirty checking bỏ qua, còn merge trả về một bản managed khác khiến tôi giữ nhầm bản gốc. Trường audit kiểu val thì listener không ghi được. Tôi thiết kế entity là class thường open, các trường mutable và trường audit dùng var hoặc lateinit var, đọc entity trong transaction rồi mutate trực tiếp thay vì copy, và map sang DTO data class riêng khi cần bất biến. Tôi bật @EnableJpaAuditing và @EntityListeners, viết test kiểm tra updated đổi sau update. Trong dự án hoá đơn, copy rồi save làm 6% thay đổi biến mất và updated không đổi; chuyển sang class thường var đã dứt điểm, audit đúng 100%."
> Senior tip: entity là identity object cần mutable, không phải value object; lifecycle và auditing chỉ đáng tin trên instance managed — đọc trong transaction rồi mutate, đừng copy, và để DTO data class lo phần bất biến.`,
  follow: ['Vì sao {{save()}} trên instance detached lại gọi {{merge}} và trả instance khác?', 'Auditing cần những annotation và cấu hình nào để chạy?', 'Làm sao tách entity mutable và DTO bất biến mà không lặp code?'],
  tags: ['data class', 'JPA', 'Hibernate', 'lifecycle', 'auditing', 'merge', 'detached']
},
{
  id: 'kotlin-057', topic: 'kotlin', level: 'senior',
  q: 'Null safety của Kotlin có bảo vệ bạn khi dùng {{Optional}}/{{Stream<Optional<T>>}} của Java không, và bạn chuyển sang kiểu Kotlin an toàn ({{List<T>}}, {{Sequence<T?>}}) thế nào để tránh NPE và {{NoSuchElementException}}?',
  a: `**Tóm tắt:** Kotlin null safety **không** tự động bảo vệ khi gọi Java Stream/Optional vì chúng là object thường, không phải kiểu ngôn ngữ. {{Optional<T>}} từ Java nhìn Kotlin như {{Optional<T!>!}} (platform type), {{Stream<T>}} là {{Stream<T!>!}}. Việc gọi {{opt.get()}} hoặc {{stream.findFirst().get()}} khi rỗng ném {{NoSuchElementException}}; {{opt.orElse(null)}} trả null nhưng kiểu vẫn là platform type. Hãy chuyển đổi ngay ở ranh giới: {{opt.toKotlinNullable()}}, {{stream.toList()}}, {{stream.map(Optional::get).filterNotNull()}}.
 
### 1. Vì sao Kotlin null safety không áp dụng
Trong Java, {{Optional}} và {{Stream}} là class thư viện, không có ngữ pháp đặc biệt. Kotlin compiler không hiểu semantics của chúng, chỉ thấy các method trả về platform type. Do đó:
- {{Optional<String>}} từ Java → Kotlin thấy {{Optional<String!>!}}: có thể null container, phần tử có thể null.
- {{Stream<String>}} từ Java → Kotlin thấy {{Stream<String!>!}}: stream có thể null, phần tử có thể null.
- {{opt.isPresent()}} trả {{Boolean}} (primitive) an toàn, nhưng {{opt.get()}} trả {{String!}}.
- {{stream.findFirst()}} trả {{Optional<String!>!}}; gọi {{.get()}} trên optional rỗng ném {{NoSuchElementException}}.
 
### 2. Chuyển đổi an toàn ở ranh giới
~~~kotlin
// Extension helper cho Optional
fun <T> Optional<T>.toKotlin(): T? = if (isPresent) get() else null
 
// Optional đơn lẻ
val name: String? = javaOpt.toKotlin()
val safeName = name?.trim()
 
// Optional trong Stream: lọc rỗng rồi lấy giá trị
val names: List<String> = javaStream
    .map { it.toKotlin() }     // Stream<String?> (có null cho optional rỗng)
    .filterNotNull()           // loại null
    .toList()                  // List<String> an toàn
 
// findFirst an toàn
val first: String? = javaStream
    .map { it.toKotlin() }
    .filterNotNull()
    .firstOrNull()
 
// orElse/orElseGet: chỉ dùng khi đã chắc chắn non-null sau chuyển đổi
val fallback = javaOpt.toKotlin() ?: "default"
~~~
 
### 3. Các pattern cần tránh
- {{opt.orElse(null)}}: trả null nhưng kiểu platform type {{String!}}; gán vào {{val s: String = opt.orElse(null)}} vẫn nổ NPE khi mở hộp.
- {{opt.orElseThrow()}}: ném exception nếu rỗng; Kotlin không bắt buộc try-catch, dễ bị bỏ sót.
- {{stream.findFirst().get()}}: hai lỗi có thể xảy ra — stream null, hoặc optional rỗng.
- Truyền {{Optional}} thẳng vào domain: domain Kotlin nên dùng {{T?}} chứ không phải {{Optional<T>}}.
 
### 4. Java {{OptionalInt}}/{{OptionalLong}}/{{OptionalDouble}}
Chúng không phải generic {{Optional<T>}}, không có {{map}}/{{flatMap}}. Chuyển đổi:
~~~kotlin
val age: Int? = if (javaOptionalInt.isPresent) javaOptionalInt.getAsInt() else null
// hoặc đơn giản:
val age = javaOptionalInt.orElse(-1) // nếu -1 là sentinel hợp lệ
~~~
 
### 5. Pitfall production
- Thư viện Java trả {{Stream}} null thay vì empty stream: thêm {{javaStream ?: Stream.empty()}} ở adapter.
- {{Optional}} lồng nhau ({{Optional<Optional<T>>}}): dùng {{flatMap}} để làm phẳng một cấp.
- {{Stream}} parallel từ Java: chuyển sang Kotlin {{Sequence}} hoặc {{List}} trước khi xử lý để tránh race condition trên shared state.
- Gọi {{Optional.get()}} trong code Kotlin: static analysis (detekt) có rule cấm pattern này.
 
### Ví dụ đời thực
Một service Kotlin gọi SDK Java của đối tác logistics: {{client.getTrackingEvents(orderId)}} trả {{Stream<Optional<TrackingEvent>>}}. Team viết:
~~~kotlin
val events = client.getTrackingEvents(orderId)
    .map { it.get() }  // NPE khi optional rỗng
    .filter { it.status == "DELIVERED" }
    .toList()
~~~
- **Triệu chứng:** đợt cao điểm, một phần request ném {{NoSuchElementException}} tại {{it.get()}}. Log chỉ thấy stack trace trong service Kotlin, không thấy SDK trả gì.
- **Điều tra:** bật debug log SDK, thấy một số carrier không cung cấp tracking event cho đơn vừa tạo → SDK trả {{Optional.empty()}} trong stream. Kotlin {{it.get()}} ném exception.
- **Nguyên nhân gốc:** team tin Kotlin null safety bảo vệ, nhưng {{Optional}} là object thường, {{get()}} không bị compiler cấm.
- **Cách xử lý:** viết extension {{Optional.toKotlin()}}, chuyển đổi ngay ở adapter: {{client.getTrackingEvents(orderId)?.map(Optional::toKotlin).filterNotNull().toList() ?? emptyList()}}. Thêm contract test với fixture stream chứa optional rỗng.
- **Kết quả:** exception biến mất, dashboard tracking hiển thị "Chưa có sự kiện" thay vì 500.
 
### Trả lời mẫu khi phỏng vấn
"Optional và Stream của Java là class thư viện, không phải kiểu ngôn ngữ, nên Kotlin compiler không hiểu semantics của chúng. Optional<String> từ Java là platform type Optional<String!>!, gọi get() khi rỗng ném NoSuchElementException, null safety Kotlin không can thiệp. Tôi xử lý bằng extension Optional.toKotlin() chuyển sang T? ngay ở ranh giới, dùng filterNotNull() cho stream, và không bao giờ gọi get() hay orElseThrow() trực tiếp trong domain. Domain Kotlin chỉ dùng T? và List<T>. Trong dự án logistics, SDK trả Stream<Optional<Event>> có optional rỗng cho đơn mới; map { it.get() } gây một phần request lỗi 500; chuyển sang toKotlin() + filterNotNull() đã dứt điểm. Nguyên nhân gốc là team tin null safety Kotlin bảo vệ Optional, nhưng nó chỉ là object thường, get() không bị compiler cấm. Tôi viết contract test với fixture stream chứa optional rỗng và null để bắt lỗi sớm trước khi deploy. Nếu thư viện trả Stream null, tôi thêm ?. hoặc Stream.empty() ở adapter."
 
> Senior tip: coi Optional và Stream từ Java như "hộp đen" có thể chứa null hoặc rỗng; mở hộp một lần duy nhất ở adapter, chuyển sang T?/List<T>, và viết contract test cho cả trường hợp rỗng/null.`,
 
  follow: ['Optional.orElse(null) khác orElseGet(null) ra sao khi Java trả null?', 'Bạn xử lý Stream từ Java có thể null thế nào?', 'Khi nào nên giữ Optional trong API Kotlin public cho Java caller?'],
  tags: ['null safety', 'Optional', 'Stream', 'Java interop', 'platform types']
},
{
  id: 'kotlin-058', topic: 'kotlin', level: 'lead',
  q: 'Java 21+ giới thiệu StructuredTaskScope (preview) cho virtual thread: so sánh với coroutineScope/supervisorScope của Kotlin, và khi nào bạn chọn StructuredTaskScope thay vì coroutine trong codebase Spring Boot 3 lai Java/Kotlin?',
  a: `**Tóm tắt:** StructuredTaskScope là API preview của Java (từ JDK 21, cần --enable-preview, chưa ổn định) mang structured concurrency cho virtual thread: scope cha chờ con, hủy cha thì hủy con, lỗi một con có thể hủy anh em (ShutdownOnFailure) hoặc tiếp tục (ShutdownOnSuccess). CoroutineScope của Kotlin cũng làm tương tự nhưng gắn với coroutine (suspend function), không phải thread. Chọn StructuredTaskScope khi codebase chủ yếu **Java blocking**, muốn dùng virtual thread mà **không** viết suspend; chọn coroutine khi đã dùng Kotlin/Flow và cần cancellation tự động, async/await, Flow.
 
### 1. Hai mô hình structured concurrency
| Tiêu chí | CoroutineScope (Kotlin) | StructuredTaskScope (Java) |
|---|---|---|
| Đơn vị chạy | Coroutine (continuation) | Virtual Thread (JVM thread) |
| Cú pháp | {{coroutineScope + async}} | {{StructuredTaskScope.open + fork + join}} |
| Hủy tác vụ | {{CancellationException}} qua continuation | {{Thread.interrupt()}} virtual thread |
| Lỗi một con | Hủy anh em (coroutineScope) / cô lập (supervisorScope) | {{ShutdownOnFailure}} / {{ShutdownOnSuccess}} / tuỳ chỉnh |
| Kết quả | {{Deferred<T>.await()}} | {{Subtask<T>.get()}} (ném exception nếu thất bại) |
| Exception handling | try/catch quanh await | try/catch quanh join/get |
| Interop | Kotlin-first, bridge CompletableFuture | Java-first, gọi được từ Kotlin qua interop |
 
### 2. Cơ chế StructuredTaskScope
~~~java
// Java 21+ preview (cần --enable-preview)
record Result(String user, List<Order> orders) {}
 
try (var scope = StructuredTaskScope.open()) {  // ShutdownOnFailure mặc định
    Subtask<String> userTask = scope.fork(() -> userClient.fetch(userId));
    Subtask<List<Order>> ordersTask = scope.fork(() -> orderClient.recent(userId));
    scope.join();           // chờ tất cả, ném exception nếu một task thất bại
    scope.throwIfFailed();  // ném exception gốc nếu có
    return new Result(userTask.get(), ordersTask.get());
}
~~~
 
Với {{ShutdownOnSuccess}}: scope dừng ngay khi một task thành công, hữu ích cho racing (ví dụ thử nhiều cache server).
 
### 3. Gọi từ Kotlin
Kotlin có thể dùng StructuredTaskScope nhờ interop:
~~~kotlin
@OptIn(ExperimentalPreviewApi::class)
suspend fun fetchDashboard(userId: String): Dashboard = withContext(Dispatchers.IO) {
    StructuredTaskScope.open().use { scope ->
        val user = scope.fork { userClient.fetch(userId) }
        val orders = scope.fork { orderClient.recent(userId) }
        scope.join()
        scope.throwIfFailed()
        Dashboard(user.get(), orders.get())
    }
}
~~~
Lưu ý: StructuredTaskScope **blocking** ({{join()}} chờ thread), nên gọi từ coroutine phải đẩy sang {{Dispatchers.IO}} hoặc virtual thread dispatcher. Không dùng trên {{Dispatchers.Default}}.
 
### 4. Khi nào chọn cái nào
**Chọn StructuredTaskScope khi:**
- Codebase chủ yếu Java, dùng JDBC/RestTemplate blocking, muốn structured concurrency **không** rewrite sang suspend.
- Team không rành coroutine, muốn API quen thuộc (try-with-resources, fork/join).
- Cần racing pattern (ShutdownOnSuccess) cho fallback/cache.
- Muốn virtual thread stack trace quen thuộc trong thread dump/JFR.
 
**Chọn CoroutineScope khi:**
- Codebase Kotlin, đã dùng Flow/suspend, cần cancellation tự động truyền xuống child.
- Cần {{async}}/{{await}} kết hợp nhiều lời gọi suspend, {{select}}, {{Channel}}, {{Flow}}.
- Cần {{supervisorScope}} cho widget độc lập (dashboard).
- Testing với {{runTest}} (virtual time) quan trọng.
 
### 5. Bẫy khi trộn
- Gọi StructuredTaskScope.blocking từ coroutine trên {{Dispatchers.Default}} → starvation.
- Coroutine child không tự hủy khi StructuredTaskScope scope cha hủy (hai hệ thống tách biệt).
- Virtual thread fork trong StructuredTaskScope **không** kế thừa CoroutineContext (MDC, security) — phải tự bridge.
- {{StructuredTaskScope}} preview API có thể đổi giữa các JDK; pin version và test upgrade.
 
### 6. Pitfall production
- Quên {{scope.throwIfFailed()}} sau {{join()}} → exception bị nuốt, task thất bại im lặng.
- Dùng {{ShutdownOnFailure}} mặc định cho racing pattern (cần ShutdownOnSuccess).
- Fork quá nhiều task (nghìn) mà không bulkhead → cạn virtual thread / carrier thread.
- Exception trong task bị wrap thành {{ExecutionException}}; {{throwIfFailed()}} unwrap gốc.
 
### Ví dụ đời thực
Một API gateway Spring Boot 3.2 (codebase Java 17, đang nâng JDK 21) gọi 3 service nội bộ song song. Team chưa muốn rewrite sang Kotlin coroutine.
- **Trước:** dùng {{CompletableFuture.allOf()}} — exception handling rối, không có structured concurrency, leak task khi client ngắt kết nối.
- **Chuyển sang StructuredTaskScope (JDK 21 preview):**
~~~java
@GetMapping("/dashboard/{userId}")
public Dashboard get(@PathVariable String userId) {
    try (var scope = StructuredTaskScope.<Object>open()) {
        Subtask<User> u = scope.fork(() -> userClient.get(userId));
        Subtask<List<Order>> o = scope.fork(() -> orderClient.recent(userId));
        Subtask<Profile> p = scope.fork(() -> profileClient.get(userId));
        scope.join();
        scope.throwIfFailed();
        return new Dashboard(u.get(), o.get(), p.get());
    }
}
~~~
- **Kết quả:** client ngắt kết nối → request scope thoát → virtual thread bị interrupt → 3 task con đều hủy → không leak connection/thread. p99 ổn định 300ms (trước 450ms do leak). Team không cần học coroutine, dùng try-with-resources quen thuộc.
 
### Trả lời mẫu khi phỏng vấn
"StructuredTaskScope là API Java 21+ mang structured concurrency cho virtual thread: fork task, join chờ tất cả, throwIfFailed ném lỗi. CoroutineScope của Kotlin cũng làm tương tự nhưng gắn với coroutine (suspend), dùng CancellationException. Tôi chọn StructuredTaskScope khi codebase Java blocking, team không rành coroutine, muốn API try-with-resources quen thuộc và virtual thread stack trace dễ debug. Chọn coroutine khi đã dùng Kotlin/Flow, cần cancellation tự động, async/await, Flow, supervisorScope, và test runTest virtual time. Bẫy lớn: trộn hai hệ thống trong cùng request — coroutine child không hủy khi StructuredTaskScope scope cha thoát, và ngược lại. Luôn chọn một mô hình cho một ranh giới request. Trong dự án gateway, chuyển CompletableFuture.allOf() sang StructuredTaskScope làm p99 ổn định 300ms, client ngắt kết nối thì task con hủy và không leak connection. Khi gọi từ coroutine, tôi đẩy StructuredTaskScope sang Dispatchers.IO vì join() là blocking, và không để MDC/security tự nhảy sang virtual thread con — phải bridge tường minh."
 
> Senior tip: StructuredTaskScope + virtual thread là lựa chọn thực dụng cho codebase Java legacy muốn structured concurrency mà không rewrite. Nhưng nếu team đã mạnh Kotlin, coroutine vẫn linh hoạt hơn nhờ Flow, Channel, select, và virtual time testing.`,
 
  follow: ['StructuredTaskScope.throwIfFailed() unwrap exception như thế nào?', 'Bạn bulkhead (giới hạn concurrency) cho StructuredTaskScope thế nào?', 'Khi nào dùng ShutdownOnSuccess thay vì ShutdownOnFailure?'],
  tags: ['StructuredTaskScope', 'virtual thread', 'coroutine', 'structured concurrency', 'Java 21', 'Spring Boot 3']
},
{
  id: 'kotlin-059', topic: 'kotlin', level: 'senior',
  q: 'Bạn dùng {{@JvmInline value class}} làm thành phần {{@EmbeddedId}} (composite key) hoặc {{@Id}} đơn lẻ cho JPA entity trong Hibernate 6. Các cạm bẫy boxing, equality, constructor binding và migration từ {{@IdClass}} là gì?',
  a: `**Tóm tắt:** Value class ({{@JvmInline}}) cho JPA id/embedded id mang lại type safety compile-time (không lẫn {{UserId}} vào {{OrderId}}), nhưng ở runtime bị **boxing** khi vào generic/collection, Hibernate 6 cần **constructor binding** (một constructor, tên tham số trong bytecode qua {{javaParameters=true}}), và {{equals}}/{{hashCode}} của value class so sánh giá trị bên trong — đúng cho composite key. Migration từ {{@IdClass}} cần đổi mapping và query.
 
### 1. Value class cho @Id đơn lẻ
~~~kotlin
@JvmInline value class UserId(val value: UUID)
 
@Entity
open class User(
    @Id var id: UserId? = null,   // Hibernate 6 hỗ trợ value class id
    var email: String
)
~~~
- **Ưu:** {{UserId}} khác {{OrderId}} ở compile-time; constructor {{UserId(uuid)}} validate UUID format.
- **Nhược:** Khi đưa vào {{List<UserId>}} hoặc {{Map<UserId, User>}} bị **boxing** (tạo object wrapper) → mất hiệu năng so với {{UUID}} thuần. Hibernate 6.2+ hỗ trợ tốt, nhưng phiên bản cũ có thể yêu cầu {{@Column(columnDefinition = "uuid")}}.
- **Query:** JPQL {{select u from User u where u.id = :id}} binding parameter {{UserId}} hoạt động; native query cần cast.
 
### 2. Value class cho @EmbeddedId (composite key)
~~~kotlin
@JvmInline value class BranchCode(val value: String)
@JvmInline value class SequenceNo(val value: Long)
 
@Embeddable
data class TransactionId(          // data class immutable, constructor binding
    @Column(name = "branch_code") val branchCode: BranchCode,
    @Column(name = "seq_no") val sequenceNo: SequenceNo
) {
    // No-arg constructor cho Hibernate (nếu dùng field access)
    private constructor() : this(BranchCode(""), SequenceNo(0))
}
 
@Entity
@IdClass(TransactionId::class)    // hoặc @EmbeddedId trên field id
open class Transaction(
    @Id var branchCode: BranchCode? = null,
    @Id var sequenceNo: SequenceNo? = null
) {
    var amount: BigDecimal = BigDecimal.ZERO
    @Version var version: Long = 0
 
    override fun equals(o: Any?) = o is Transaction && branchCode == o.branchCode && sequenceNo == o.sequenceNo
    override fun hashCode() = 31 * branchCode.hashCode() + sequenceNo.hashCode()
}
~~~
- **Constructor binding:** Hibernate 6 dùng constructor {{TransactionId(branchCode, sequenceNo)}}; cần {{javaParameters=true}} (Spring Boot Gradle plugin tự bật) để tên tham số vào bytecode.
- **No-arg constructor:** Nếu Hibernate dùng field access ({{@Access(AccessType.FIELD)}}) cần no-arg; data class không thể có no-arg public → khai báo {{private constructor()}} với giá trị dummy.
- **Equals/hashCode:** data class sinh so sánh {{branchCode}} và {{sequenceNo}} (giá trị value class) — đúng cho composite key bất biến.
- **Boxing:** {{List<TransactionId>}} bị boxing; nếu path hiệu năng kryty, cân nhắc dùng {{@IdClass}} với component type nguyên thuỷ.
 
### 3. Migration từ @IdClass sang value class
Trước ({{@IdClass}} với type nguyên thuỷ):
~~~kotlin
@Entity
@IdClass(TransactionId::class)
open class Transaction(
    @Id var branchCode: String? = null,
    @Id var sequenceNo: Long? = null
) { ... }
 
data class TransactionId(val branchCode: String, val sequenceNo: Long) // data class component type nguyên thuỷ
~~~
Sau (value class):
- Đổi component type thành value class → **thay đổi schema mapping** (column type không đổi, nhưng parameter binding đổi).
- JPQL {{where t.branchCode = :code}} giờ binding {{BranchCode}} thay vì {{String}}.
- Native query {{where branch_code = ?}} vẫn hoạt động, nhưng parameter binding từ Spring Data repository method cần đổi signature.
- Cần chạy migration test toàn bộ repository method và query tùy chỉnh.
 
### 4. Cạm bẫy production
- **Boxing trong hot path:** {{Map<UserId, CacheEntry>}} với 100k entry → 100k wrapper object. Nếu quan trọng, dùng {{@IdClass}} với type nguyên thuỷ hoặc cache key là {{String}}/{{Long}}.
- **Hibernate version:** Hibernate < 6.2 hỗ trợ value class id hạn chế; cần nâng cấp hoặc dùng {{AttributeConverter}}.
- **Jackson serialization:** value class id serialize thành giá trị bên trong ({{"userId": "uuid-string"}}), deserialization cần {{@JsonCreator}} hoặc module Kotlin hỗ trợ.
- **Schema generation:** {{hibernate.hbm2ddl.auto=create}} sinh column type đúng (UUID, VARCHAR, BIGINT), nhưng value class wrapper không ảnh hưởng DDL.
- **equals/hashCode trong entity:** Entity dùng {{@IdClass(TransactionId::class)}} mà {{TransactionId}} là value class → entity equals/hashCode nên delegate sang id component (như ví dụ trên).
 
### 5. Bảng so sánh lựa chọn id
| Loại id | Type safety | Boxing | Hibernate support | Phù hợp |
|---|---|---|---|---|
| Nguyên thuỷ (Long, String) | Thấp | Không | Tuyệt vời | High-throughput, legacy |
| {{@IdClass}} data class component nguyên thuỷ | Trung bình | Không | Tốt | Composite key, hiệu năng quan trọng |
| {{@JvmInline value class}} | Cao | Có (generic/collection) | 6.2+ tốt | Type safety quan trọng, domain-driven |
| {{@EmbeddedId}} data class value class | Cao | Có | 6.2+ tốt | Composite key muốn gom thành một object |
 
### Ví dụ đời thực
Hệ thống ngân hàng (Spring Boot 3, Hibernate 6.4, PostgreSQL) migration {{TransactionId}} từ {{@IdClass(String, Long)}} sang value class {{BranchCode}}, {{SequenceNo}}.
- **Mục đích:** ngăn chặn bug truyền nhầm {{branchCode}} vào chỗ {{sequenceNo}} (cùng kiểu String/Long trước đó).
- **Triệu chứng migration:** 3 repository method custom {{@Query}} binding parameter sai kiểu (truyền {{String}} thay vì {{BranchCode}}), 2 native query cần cast.
- **Cách xử lý:** (1) đổi signature repository method nhận value class; (2) thêm {{@JsonCreator}} cho value class để Jackson deserialize; (3) viết contract test cho mọi repository method; (4) benchmark {{Map<TransactionId, ...>}} thấy overhead ~15% allocation do boxing, chấp nhận vì bug type safety giảm 100%.
- **Kết quả:** compile-time bắt được 4 chỗ truyền nhầm id trong codebase; runtime zero regression sau 2 tuần canary.
 
### Trả lời mẫu khi phỏng vấn
"Value class với @JvmInline cho JPA id mang lại type safety compile-time: UserId không gán được cho OrderId. Nhưng bị boxing khi vào generic/collection, nên path hiệu năng quan trọng cần cân nhắc. Hibernate 6.2+ hỗ trợ value class id tốt qua constructor binding (cần javaParameters=true). Composite key dùng @EmbeddedId data class chứa value class: equals/hashCode đúng value semantics, cần private no-arg constructor cho field access. Migration từ @IdClass cần đổi repository signature, query binding, và test toàn bộ. Trong dự án ngân hàng, chuyển TransactionId sang value class bắt được 4 bug truyền nhầm id lúc compile, overhead boxing ~15% chấp nhận được. Tôi bắt đầu value class id từ aggregate root quan trọng nhất như UserId, OrderId, TransactionId; entity phụ ít truy cập thì nguyên thuỷ hoặc @IdClass vẫn ổn. Migration cũng phải chạy toàn bộ repository method và query tùy chỉnh, vì JPQL bây giờ binding value class thay vì String."
 
> Senior tip: bắt đầu value class id từ **aggregate root** quan trọng nhất (UserId, OrderId, TransactionId) nơi bug truyền nhầm tốn đắt; cho các entity phụ ít truy cập, nguyên thuỷ hoặc @IdClass vẫn ổn.`,
 
  follow: ['Value class id với @GeneratedValue (UUID generator) cấu hình thế nào?', 'Hibernate AttributeConverter cho value class id khác @JvmInline ra sao?', 'Khi nào nên dùng @IdClass data class thay vì @EmbeddedId value class?'],
  tags: ['value class', 'JPA', 'Hibernate', '@EmbeddedId', '@IdClass', 'composite key', '@JvmInline', 'boxing']
},
{
  id: 'kotlin-060',
  topic: 'kotlin',
  level: 'senior',
  q: 'Kotlin gọi Java method trả về mảng ({{T[]}}) hoặc nhận {{varargs}} mà không có chú thích nullability: phần tử mảng có thể null không, tính hiệp biến của mảng Java gây lỗi gì, và bạn xử lý ở ranh giới thế nào?',
  a: `**Tóm tắt:** Mảng Java trả về là platform type {{Array<T!>!}}: compiler không biết chính mảng có null không và cũng không biết từng phần tử có null không, nên {{Array<String>}} từ Java vẫn có thể chứa phần tử null. Ngoài ra mảng Java **hiệp biến** (một {{String[]}} có thể coi là {{Object[]}}), nên gán phần tử sai kiểu vào mảng kiểu cha sẽ ném {{ArrayStoreException}} lúc chạy. Hãy coi phần tử là nullable, lọc hoặc sao chép ngay ở ranh giới, và đừng dựa vào tính hiệp biến của mảng.

### Mảng Java là platform type
Khi Java method khai báo {{String[] getTags()}} không có annotation, Kotlin thấy kiểu {{Array<String!>!}}: tham chiếu mảng có thể null (platform type), còn kiểu phần tử {{String}} được hiểu là non-null theo khai báo Java. Nhưng JVM không ép nullability của phần tử mảng: một mảng Java hoàn toàn có thể chứa phần tử null. Nếu Kotlin tin non-null rồi gọi {{it.trim()}} trên phần tử, NPE nổ tại chỗ dùng chứ không phải tại ranh giới — khó truy vết hơn nhiều so với kiểm tra ngay khi nhận mảng.

### Vì sao mảng Java hiệp biến và gây ArrayStoreException
Mảng Java giữ thông tin kiểu phần tử ở runtime (khác generic bị xóa kiểu — type erasure). Nhờ giữ kiểu thật, JVM kiểm tra được phần tử có hợp kiểu không. Ví dụ {{String[] s = new String[1]; Object[] o = s; o[0] = Integer.valueOf(1);}} biên dịch được (vì {{String[]}} là {{Object[]}}), nhưng lúc chạy ném {{ArrayStoreException}} vì Integer không phải String. Kotlin cũng cho phép gán {{Array<String>}} sang {{Array<Any>}} theo tính hiệp biến, nên mã trông an toàn nhưng vẫn có thể nổ khi lưu phần tử sai kiểu. Generic thì **không** hiệp biến: {{List<String>}} không gán được sang {{List<Any>}}.

### Mã minh hoạ xử lý an toàn
~~~kotlin
// Java: String[] getTags() không có annotation nullability
val raw: Array<String?> = javaClient.getTags()   // coi phần tử là nullable

// Sai: tin non-null
val n = raw[0].length             // NPE nếu phần tử đầu là null

// Đúng: lọc null ngay ở ranh giới
val tags: List<String> = javaClient.getTags()
    .filterNotNull()
    .map { it.trim() }

// Varargs Java: void log(String... msgs) -> Kotlin thấy log(msgs: Array<String!>!)
javaClient.log(*tags.toTypedArray())            // spread operator * để truyền mảng
~~~

### Varargs và mảng
Java {{void log(String... msgs)}} nhìn từ Kotlin là {{log(msgs: Array<String!>!): Unit}}. Muốn truyền một mảng sẵn có phải dùng toán tử trải (spread) {{*arr}}; quên dấu {{*}} sẽ không biên dịch hoặc truyền sai đối số. Phần tử varargs cũng có thể null nếu phía Java không kiểm soát, nên đừng giả định mọi phần tử hợp lệ.

### Bảng lựa chọn
| Nhu cầu | Kiểu nên dùng |
|---|---|
| Danh sách thêm/bớt phần tử | {{List<T>}} của Kotlin |
| Tương tác API Java cần mảng | {{Array<T?>}} ở ranh giới, lọc null |
| Kích thước cố định, hiệu năng | {{Array<T>}} nhưng phải chặn null |
| Truyền mảng vào varargs Java | {{*arr}} (spread) |

### Pitfall production
- {{Array<String>}} từ Java chứa null → NPE muộn trong domain.
- Dựa vào hiệp biến mảng để "đọc/ghi linh hoạt" → {{ArrayStoreException}}.
- Quên spread {{*}} khi gọi varargs → lỗi biên dịch hoặc truyền sai.
- Mảng mutable từ Java có thể bị sửa sau khi truyền sang Kotlin; sao chép bằng {{.toList()}} nếu cần bất biến.

### Ví dụ đời thực
Một hệ thống đặt hàng (Spring Boot 3, Kotlin 1.9) gọi SDK Java {{client.getCouponCodes(orderId)}} trả {{String[]}} không annotation. Team viết {{codes.forEach}} rồi gọi {{it.uppercase()}} trên từng phần tử.
- **Triệu chứng:** đợt khuyến mãi 09:00–09:40 có 860 lỗi {{NullPointerException}} tại CouponService.kt:51, tỷ lệ 500 API {{POST /checkout}} tăng từ 0,2% lên 3,1% (khoảng 700 đơn/giờ bị ảnh hưởng), dashboard doanh thu theo giờ giảm 10% so với cùng khung hôm trước.
- **Điều tra:** tìm log theo {{requestId}} trong hệ thống log tập trung (ELK) thấy stack trace NPE khi {{it.uppercase()}} trên phần tử null; metric {{http_server_requests_seconds_count}} với label status="500" đỉnh cùng thời điểm; dữ liệu đơn "không áp mã" khiến SDK trả mảng có phần tử null.
- **Nguyên nhân gốc:** Kotlin coi phần tử {{String}} là non-null theo khai báo Java, nhưng JVM không ép nullability của phần tử mảng; null đi sâu vào code Kotlin và nổ tại điểm dùng, không phải tại ranh giới.
- **Cách xử lý:** (1) khai báo {{val codes: Array<String?> = client.getCouponCodes(id)}}; (2) tại adapter: {{codes.filterNotNull()}} rồi {{map}} gọi {{uppercase()}}; (3) thêm {{@Nullable}} type-use phía Java; (4) contract test với fixture mảng chứa phần tử null.
- **Kết quả đo được:** sau deploy, NPE liên quan mã giảm về 0 trong 14 ngày theo dõi, tỷ lệ 500 của {{/checkout}} về 0,2%, dashboard doanh thu hoạt động bình thường.

### Trả lời mẫu khi phỏng vấn
"Mảng Java trả về là platform type: compiler không biết mảng có null không và cũng không biết từng phần tử có null không, nên Array<String> từ Java vẫn có thể chứa phần tử null, và NPE nổ ở chỗ dùng chứ không phải ranh giới. Ngoài ra mảng Java hiệp biến: String[] có thể coi là Object[], nên gán phần tử sai kiểu vào mảng kiểu cha sẽ ném ArrayStoreException lúc chạy — khác generic bị xóa kiểu. Tôi xử lý ngay ở ranh giới: coi phần tử là nullable, dùng filterNotNull hoặc mapNotNull để loại null, sao chép sang List Kotlin read-only trước khi vào domain, và không dựa vào tính hiệp biến của mảng. Với varargs Java, tôi dùng toán tử trải * để truyền mảng và nhớ phần tử varargs cũng có thể null. Tôi viết contract test với fixture mảng chứa null để bắt lỗi sớm. Trong dự án đặt hàng, SDK trả String[] có phần tử null cho đơn không áp mã, gây 3,1% request 500; lọc null ở adapter đã dứt điểm."
> Senior tip: coi mọi mảng từ Java là có thể chứa phần tử null cho đến khi có chú thích type-use đáng tin và test thực tế; xử lý null ở adapter một lần, đừng để null lan vào domain.`,

  follow: ['Tính hiệp biến của mảng Java khác generic invariant ở điểm nào?', 'Bạn truyền mảng Kotlin vào varargs Java thế nào cho đúng?', 'Khi nào nên đổi mảng Java sang List Kotlin thay vì giữ mảng?'],
  tags: ['null safety', 'platform types', 'Java arrays', 'varargs', 'ArrayStoreException']
},
{
  id: 'kotlin-061',
  topic: 'kotlin',
  level: 'lead',
  q: 'Trong Spring Boot 3, bạn fan-out sang N downstream (DB, HTTP) bằng coroutine hoặc virtual thread. Hai mô hình giới hạn concurrency và giải phóng tài nguyên khi lỗi/hủy khác nhau thế nào, và bạn tính bulkhead ra sao?',
  a: `**Tóm tắt:** Bulkhead (ngăn cách) là giới hạn số tác vụ được phép chạm một downstream, để một downstream chậm không làm cạn tài nguyên chung. Coroutine giới hạn bằng {{Semaphore}}/{{limitedParallelism}} và structured concurrency **tự hủy** các con khi scope cha hủy; virtual thread giới hạn bằng {{Semaphore}} quanh {{ExecutorService}} và phải **chủ động interrupt** + {{try-with-resources}} để nhả tài nguyên. Cả hai đều bị chặn bởi DB pool: hãy tính bulkhead từ công thức HikariCP {{connections = (số lõi × 2) + số đĩa quay}} thay vì để mặc định dispatcher quyết định.

### 1. Vì sao cần bulkhead
Nếu 500 request đồng thời cùng gọi một dịch vụ thanh toán chậm, và không giới hạn, mỗi request giữ một connection DB + một HTTP connection trong lúc chờ. Dịch vụ thanh toán chậm 5 giây → 500 connection bị giữ → DB pool cạn → mọi request khác (kể cả không liên quan) đứng chờ. Bulkhead đặt trần cho từng downstream: ví dụ tối đa 20 lời gọi song song tới thanh toán, phần dư xếp hàng nhanh hoặc bị từ chối sớm (fail fast), nhờ đó thảm họa khoanh vùng.

### 2. Coroutine: giới hạn và hủy
Coroutine dùng {{Semaphore}} hoặc {{limitedParallelism(n)}} để chặn số nhánh chạy song song; khi scope cha bị hủy (client ngắt, timeout), structured concurrency gửi {{CancellationException}} tới mọi con, và khối {{finally}} của chúng chạy để nhả permit/đóng tài nguyên. Lưu ý: cleanup bắt buộc nên bọc {{withContext(NonCancellable)}} vì scope đang hủy không cho suspend tiếp.
~~~kotlin
suspend fun <T> fanOut(items: List<T>): List<R> = coroutineScope {
    val gate = Semaphore(20)                       // bulkhead 20 cho downstream
    items.map { item ->
        async {
            gate.withPermit {                        // tự nhả khi xong hoặc hủy
                try { call(item) }
                finally { /* đóng tài nguyên nếu cần */ }
            }
        }
    }.awaitAll()
}
~~~

### 3. Virtual thread: giới hạn và dọn dẹp
Virtual thread không có structured concurrency mặc định (trừ khi dùng {{StructuredTaskScope}}). Bạn tự đặt {{Semaphore}} quanh executor, và khi request kết thúc phải {{interrupt}} các virtual thread còn chạy + dùng {{try-with-resources}} để đóng connection/stream. Vì không có cơ chế hủy tự động, một blocking JDBC call không phản hồi interrupt sẽ chạy đến cùng và giữ connection — đây là điểm yếu chí mạng so với coroutine.
~~~java
var executor = Executors.newVirtualThreadPerTaskExecutor();
var gate = new Semaphore(20);                        // bulkhead 20
try (executor) {
    for (Item it : items) {
        executor.submit(() -> {
            gate.acquire();
            try { call(it); } finally { gate.release(); }
        });
    }
}   // đóng executor: chờ hoặc interrupt các virtual thread còn lại
~~~

### 4. Tính bulkhead từ DB pool
HikariCP khuyến nghị công thức kinh nghiệm: {{connections = (số lõi CPU × 2) + số đĩa quay hiệu dụng}}. Ví dụ máy 8 lõi, 1 đĩa SSD → {{8 × 2 + 1 = 17}} connection, làm tròn 17–20. Bulkhead cho nhánh gọi DB nên bằng đúng con số này (hoặc nhỏ hơn nếu nhiều service chia sẻ DB), không phải 64 (mặc định {{Dispatchers.IO}}) hay vài nghìn (virtual thread). Bulkhead cho HTTP thì tính từ rate limit và latency mục tiêu của downstream (Little's law: {{concurrency = throughput × latency}}).

### 5. Bảng so sánh
| Tiêu chí | Coroutine | Virtual thread |
|---|---|---|
| Giới hạn | {{Semaphore}}/{{limitedParallelism}} | {{Semaphore}} quanh executor |
| Hủy khi scope/request kết thúc | Tự động (structured) | Thủ công (interrupt) |
| Nhả permit | {{finally}} khi hủy | {{finally}} khi xong/interrupt |
| Blocking không phản hồi hủy | Vẫn giữ thread tới cùng | Vẫn giữ connection tới cùng |
| Tính bulkhead | Từ DB pool / rate limit | Từ DB pool / rate limit |

### 6. Pitfall production
- Để mặc định {{Dispatchers.IO}} (64) hoặc virtual thread (vô hạn) quyết định concurrency → cạn DB pool.
- Coroutine bắt {{CancellationException}} rồi trả kết quả → permit không nhả, request đã hủy vẫn chạy.
- Virtual thread blocking không phản hồi interrupt → connection rò rỉ cho tới khi query xong.
- Tăng bulkhead mà không tăng DB pool → chỉ dời chỗ nghẽn.

### Ví dụ đời thực
Một API tổng hợp hồ sơ (Spring Boot 3.2, Kotlin, coroutine) gọi 3 downstream song song, không bulkhead. Một ngày dịch vụ {{risk}} chậm từ 120ms lên 6 giây.
- **Triệu chứng:** p95 từ 320ms lên 9 giây, {{hikaricp.connections.pending}} trung bình 240, {{hikaricp.connections.active}} chạm 20/20 liên tục; 4% request 503 do timeout.
- **Điều tra:** thread dump cho thấy hàng trăm coroutine chờ connection; metric HikariCP active=20 pending=240; downstream {{risk}} là nút thắt giữ connection trong 6 giây.
- **Nguyên nhân gốc:** không có bulkhead cho từng downstream; 500 request đồng thời cùng giữ 20 connection DB trong lúc chờ {{risk}}.
- **Cách xử lý:** đặt {{Semaphore(20)}} cho client DB (khớp công thức 8 lõi → 17–20), {{Semaphore(10)}} cho {{risk}}, timeout 2 giây; tăng HikariCP lên 25; đo lại.
- **Kết quả đo được:** p95 về 380ms, pending về dưới 5, {{risk}} chậm chỉ làm chậm nhánh của nó; không còn 503 dây chuyền. Nếu dùng virtual thread, vẫn phải đặt cùng bulkhead và thêm interrupt — lợi ích nằm ở capacity, không ở mô hình chạy.

### Trả lời mẫu khi phỏng vấn
"Bulkhead là trần concurrency cho từng downstream để một chỗ chậm không làm cạn tài nguyên chung. Coroutine giới hạn bằng Semaphore hoặc limitedParallelism, và structured concurrency tự hủy các con khi scope cha hủy, permit nhả trong finally — nên cleanup nên bọc NonCancellable. Virtual thread không có structured concurrency mặc định, tôi tự đặt Semaphore quanh executor và phải interrupt các thread còn lại khi request kết thúc; một blocking JDBC không phản hồi interrupt vẫn giữ connection tới cùng. Cả hai đều bị chặn bởi DB pool, nên tôi tính bulkhead từ công thức HikariCP connections = số lõi × 2 + số đĩa quay, ví dụ 8 lõi thành 17–20, chứ không để mặc định 64 của Dispatchers.IO quyết định. Với HTTP tôi dùng Little's law concurrency = throughput × latency. Trong dự án thật, thiếu bulkhead khiến một downstream chậm 6 giây làm pending connection lên 240 và 4% request 503; đặt bulkhead 20 cho DB và 10 cho downstream đã dứt điểm. Kết luận: mô hình chạy không thay thế capacity."
> Senior tip: bulkhead là con số được review cùng capacity của downstream, không phải giá trị mặc định của dispatcher; 20 cho DB 20 connection thường ổn định hơn 64 thread IO tranh nhau vài connection.`,

  follow: ['Little\'s law dùng để tính bulkhead HTTP thế nào?', 'Cleanup trong coroutine khi bị hủy cần lưu ý gì về NonCancellable?', 'Virtual thread blocking không phản hồi interrupt thì xử lý ra sao?'],
  tags: ['coroutine', 'virtual thread', 'bulkhead', 'backpressure', 'HikariCP', 'Spring Boot 3']
},
{
  id: 'kotlin-062',
  topic: 'kotlin',
  level: 'senior',
  q: 'Bạn dùng {{data class}} làm JPA entity hai chiều {{@OneToMany}}/{{@ManyToOne}}: {{toString()}}/{{equals()}} sinh tự động gây {{StackOverflowError}} khi log, field mutable làm hỏng {{orphanRemoval}}. Vì sao và bạn thiết kế thế nào?',
  a: `**Tóm tắt:** Data class sinh {{toString}}/{{equals}}/{{hashCode}} trên mọi property; với quan hệ hai chiều, {{toString}} của cha in con, {{toString}} của con in cha → đệ quy vô hạn → {{StackOverflowError}} khi log. {{equals}} cũng đệ quy qua collection hai chiều. Ngoài ra Hibernate dùng {{equals}}/{{hashCode}} của phần tử cho {{PersistentSet}} ({{@OneToMany Set}}), nên data class với field mutable làm {{hashCode}} đổi sau khi thêm/sửa → {{set.remove()}}/{{contains()}} hỏng, {{orphanRemoval}} không xoá được orphan hoặc thêm trùng. Hãy dùng class thường, {{toString}} chỉ in business key, {{equals}}/{{hashCode}} theo id/business key bất biến, và không đưa collection lazy vào.

### 1. toString đệ quy
Data class {{toString}} in tất cả property, kể cả collection. Với {{Order.items}} và {{Item.order}} trỏ lẫn nhau: {{order.toString()}} → in {{items}} → gọi {{item.toString()}} → in {{order}} → gọi lại {{order.toString()}} … vô hạn tới khi JVM ném {{StackOverflowError}}. Chỉ cần một dòng {{log.info("order=$order")}} trong transaction là đủ làm sập request.

### 2. equals đệ quy và proxy
Tương tự, {{equals}} của data class so sánh cả collection hai chiều → đệ quy. Thêm nữa, Hibernate tạo proxy subclass cho lazy loading; {{equals}} của data class dùng {{other is Order}} (đúng với proxy) nhưng {{canEqual}} sinh tự động kiểm tra kiểu chính xác, dễ cho kết quả bất đối xứng với proxy, làm {{Set}} hành xử sai.

### 3. PersistentSet và orphanRemoval
{{@OneToMany Set}} được Hibernate bọc bằng {{PersistentSet}} — một {{Set}} dùng {{equals}}/{{hashCode}} của phần tử để định vị. Nếu entity là data class và một field tham gia {{equals}} bị đổi (ví dụ {{status}}), {{hashCode}} đổi → {{set.remove(child)}} không tìm thấy child, {{orphanRemoval=true}} không xoá orphan; hoặc thêm cùng một child hai lần vì {{contains}} trả false. Đây là lỗi production kinh điển: orphan tích tụ, bảng con phình, khoá ngoại trỏ tới bản ghi "ma".

### 4. Thiết kế an toàn
~~~kotlin
@Entity
open class Order protected constructor() {
    @Id @GeneratedValue var id: Long? = null
    lateinit var code: String                       // business key bất biến
    @OneToMany(mappedBy = "order", orphanRemoval = true)
    var items: MutableList<Item> = mutableListOf()

    override fun equals(o: Any?) =
        this === o || (o is Order && code == o.code) // chỉ business key
    override fun hashCode() = code.hashCode()
    override fun toString() = "Order(code=$code)"    // KHÔNG in items
}

@Entity
open class Item protected constructor() {
    @Id @GeneratedValue var id: Long? = null
    var name: String = ""
    @ManyToOne(fetch = FetchType.LAZY) lateinit var order: Order  // không in trong toString
    override fun toString() = "Item(name=$name)"     // KHÔNG in order
}
~~~

### 5. Bảng so sánh
| Cách | toString | equals/hashCode | Rủi ro |
|---|---|---|---|
| Data class entity | In mọi property | Mọi property | StackOverflow, orphan hỏng |
| Class thường + business key | Chỉ business key | Business key bất biến | An toàn |
| Class thường + id | Chỉ id | Theo id (xử lý null) | Entity mới chưa có identity |

### 6. Pitfall production
- {{log.info("$entity")}} trong transaction với quan hệ hai chiều → StackOverflowError.
- Đổi field mutable tham gia equals → entity "mất" khỏi PersistentSet, orphanRemoval không xoá.
- {{toString}} chạm collection lazy → LazyInitializationException khi log ngoài transaction.
- {{equals}} dùng {{getClass()}} == → sai với proxy; dùng {{other is Order}} hoặc {{Hibernate.getClass}}.

### Ví dụ đời thực
Một hệ thống bán hàng (Spring Boot 3, Hibernate 6, Kotlin) dùng {{data class Order(val id, val code, var status, val items: List<Item>)}} và {{data class Item(..., val order: Order)}}.
- **Triệu chứng:** khi log đơn hàng lúc cao điểm, 2% request 500 với {{StackOverflowError}} (1024 stack frames); đồng thời bảng {{order_items}} phình 18% số orphan trong 1 tuần, {{orphanRemoval}} không xoá.
- **Điềuva:** heap dump thấy chuỗi {{toString}} lặp {{Order->Item->Order}}; điều tra {{PersistentSet}} thấy {{status}} (field mutable) tham gia {{equals}} → sau khi đổi status, {{hashCode}} đổi, {{set.remove(item)}} trả false, orphan không bị xoá.
- **Nguyên nhân gốc:** (1) data class {{toString}}/{{equals}} đệ quy qua quan hệ hai chiều; (2) field mutable {{status}} tham gia equals/hashCode làm hỏng định vị phần tử trong PersistentSet.
- **Cách xử lý:** đổi sang class thường {{open}}, {{toString}} chỉ in {{code}}/{{name}}, {{equals}}/{{hashCode}} theo business key bất biến, {{@ManyToOne}} lazy và không in trong toString; thêm test persist → đổi status → xoá item → kiểm tra orphan biến mất.
- **Kết quả đo được:** StackOverflowError về 0, orphan không còn tích tụ (kiểm tra đếm orphan = 0 sau 1 tuần), p95 endpoint ổn định dưới 220ms.

### Trả lời mẫu khi phỏng vấn
"Data class sinh toString, equals, hashCode trên mọi property, nên với quan hệ hai chiều OneToMany/ManyToOne, toString của cha in con và con in cha → đệ quy vô hạn → StackOverflowError chỉ khi log. equals cũng đệ quy tương tự. Ngoài ra Hibernate bọc Set bằng PersistentSet, dùng equals/hashCode của phần tử để định vị; nếu entity là data class và một field mutable tham gia equals, đổi field làm hashCode đổi, set.remove/contains hỏng, orphanRemoval không xoá orphan hoặc thêm trùng. Tôi thiết kế entity là class thường open, toString chỉ in business key hoặc id, equals/hashCode theo business key bất biến, không đưa collection lazy vào, ManyToOne để lazy và không in trong toString. Tôi viết test persist rồi đổi field rồi xoá con để kiểm tra orphan biến mất. Trong dự án bán hàng, data class hai chiều gây 2% request 500 StackOverflow và orphan phình 18%; chuyển sang class thường đã dứt điểm cả hai."
> Senior tip: entity là identity object cần mutable, không phải value object; tách DTO data class cho API, còn entity dùng class thường với toString/equals chỉ theo business key bất biến và không chạm quan hệ hai chiều.`,

  follow: ['Vì sao equals dùng getClass() == lại sai với Hibernate proxy?', 'orphanRemoval=true khác @OneToMany(orphanRemoval) với clear() thế nào?', 'Làm sao test orphanRemoval hoạt động đúng?'],
  tags: ['data class', 'JPA', 'Hibernate', 'toString', 'equals', 'hashCode', 'orphanRemoval', 'StackOverflowError']
},
{
  id: 'kotlin-063', topic: 'kotlin', level: 'senior',
  q: 'Kotlin gọi Java API nhận hay trả functional interface (Function, Consumer, Supplier) không có chú thích nullability. SAM conversion và platform type tương tác thế nào, và bạn thiết kế boundary thế nào để NPE không rò rỉ?',
  a: `**Tóm tắt:** Java functional interface ({{Function<T,R}}}, {{Consumer<T}}}, {{Supplier<T}}}, …) không có annotation nullability trở thành **platform type** khi Kotlin nhìn thấy. SAM conversion cho phép truyền lambda Kotlin như implementation, nhưng parameter/return type của interface vẫn là platform type → null có thể lọt vào lambda hoặc null trả về từ lambda không bị compiler cấm. Hãy coi mọi functional interface từ Java như platform type, bọc adapter chuyển sang function type Kotlin ({{(T) -> R?}}), validate null một lần ở ranh giới.
### Vì sao functional interface nguy hiểm hơn class thường
Khi Java khai báo {{Function<String, Integer> parse(String s)}}, Kotlin thấy {{Function<String!, Int!>!}}: cả receiver, parameter, return type đều là platform type. SAM conversion trông an toàn (xem code block dưới), nhưng:
- Nếu Java gọi function với {{null}} làm argument, lambda Kotlin nhận {{null}} mà không báo lỗi compile (vì parameter là platform type).
- Nếu lambda Kotlin trả {{null}} (khi return type là platform type non-null như {{Int}}), Java nhận null và có thể ném NPE khi unboxing.
- {{Consumer<T>}} có {{void accept(T t)}}: Kotlin thấy parameter {{T!}}, lambda có thể nhận null.
- {{Supplier<T>}} có {{T get()}}: Kotlin thấy return {{T!}}, lambda trả null không bị cấm.
### Cơ chế SAM conversion và platform type
SAM conversion chỉ là syntactic sugar: lambda được biên dịch thành anonymous class implement {{Function}} (xem code block). Nhưng **kiểu của parameter và return vẫn do Java signature quyết định**. Kotlin compiler không chèn null-check vào bytecode của lambda vì platform type không bắt buộc.
~~~kotlin
// Java: Function<String, Integer> parser = s -> s == null ? 0 : s.length;
// Kotlin caller:
javaObj.setParser { it.length }           // SAM conversion: it là String! → có thể nhận null
javaObj.setParser { it?.length ?: 0 }     // An toàn: xử lý null tường minh
// Java gọi parser.apply(null) → lambda nhận null, it.length ném NPE
~~~
Với {{Consumer<T>}}:
~~~kotlin
javaObj.forEach { item -> println(item.name) }
~~~
— item là {{T!}}, nếu Java truyền null thì {{item.name}} ném NPE.
### Thiết kế boundary an toàn
1. **Không để functional interface từ Java lan vào domain**. Domain chỉ dùng function type Kotlin: {{(T) -> R?}} hoặc {{(T?) -> R}}.
2. **Adapter wrapper**: tại ranh giới, bọc Java functional interface bằng hàm Kotlin validate null.
~~~kotlin
// Adapter: Java Function<String, Integer> -> Kotlin (String) -> Int?
fun toKotlinParser(javaFn: java.util.function.Function<String, Integer>?): (String) -> Int? =
    if (javaFn == null) { _ -> null }
    else { s -> javaFn.apply(s) }   // s là String non-null theo function type Kotlin, không cần (và không nên) kiểm tra s == null; kết quả Integer! gán vào Int? nên null hai đầu vẫn được giữ là null
~~~
3. **Fail-fast ở adapter**: nếu Java truyền null vào Consumer, adapter throw IllegalArgumentException có context.
4. **Contract test**: test adapter với Java mock truyền null, nhận null, và giá trị hợp lệ.
### Bảng trade-off
| Cách | Ưu | Nhược |
|---|---|---|
| Dùng SAM conversion trực tiếp | Ngắn gọn | Null lọt qua mà compiler không bắt, khó debug |
| Adapter + function type Kotlin | An toàn, rõ ràng, testable | Boilerplate vài dòng |
| @Nullable/@NonNull trên Java interface | Compiler Kotlin hiểu | Cần sửa code Java, không phải lúc nào cũng được |
### Pitfall production
- Lambda Kotlin trả {{null}} cho Java functional interface return non-null ({{Int}}), Java unboxing ném NPE ở chỗ gọi, stack trace không chỉ ra lambda.
- {{Consumer}} từ Java nhận null từ nguồn ngoài (Kafka, DB), lambda Kotlin không kiểm tra → NPE sâu trong logic.
- Method reference {{JavaClass::staticMethod}} làm SAM conversion: signature Java vẫn áp dụng, nullability không thay đổi.
### Ví dụ đời thực
Một service Kotlin tích hợp SDK Java của cổng thanh toán: SDK cung cấp {{setErrorHandler(Consumer<ErrorInfo>)}}. Team viết:
~~~kotlin
paymentSdk.setErrorHandler { err -> alert(err.code, err.message) }
~~~
- **Triệu chứng:** đợt cao điểm, 0,8% giao dịch ném {{NullPointerException}} tại {{err.message}} ({{err}} là {{null}}). Log chỉ thấy dòng lambda, không thấy SDK.
- **Điều tra:** bật debug SDK, thấy một số lỗi hệ thống SDK tự tạo {{ErrorInfo}} với {{message = null}}. Kotlin lambda nhận {{err: ErrorInfo!}}, truy cập {{err.message}} → NPE.
- **Nguyên nhân gốc:** SAM conversion che giấu platform type {{ErrorInfo!}}; team tin lambda parameter an toàn vì Kotlin non-null mặc định.
- **Cách xử lý:** viết adapter {{toKotlinConsumer}} kiểm tra null trước khi dùng: {{if (err != null) alert(err.code, err.message ?: "unknown")}} ({{message}} cũng là platform type nên vẫn cần toán tử {{?:}}). Thêm contract test với fixture {{ErrorInfo(code=500, message=null)}}.
- **Kết quả:** NPE biến mất, alert hiển thị "unknown" thay vì crash, tỷ lệ 500 từ SDK giảm từ 0,8% về 0.
### Trả lời mẫu khi phỏng vấn
"Java functional interface không có annotation nullability là platform type: parameter và return type đều là {{T!}} nên Kotlin không ép null-check. SAM conversion cho phép truyền lambda Kotlin nhưng không chèn kiểm tra null vào bytecode — đó chỉ là syntactic sugar sinh anonymous class implement interface Java. Nếu Java gọi function với null argument, lambda Kotlin nhận null mà không báo lỗi compile; ngược lại lambda Kotlin trả null cho Function return non-null (như {{Int}}), Java unboxing ném NPE ngay tại chỗ gọi, stack trace không chỉ ra lambda nào. Tôi xử lý bằng adapter tại boundary: bọc Java functional interface thành function type Kotlin an toàn ({{(T) -> R?}} hoặc {{(T?) -> R}}), validate null một lần duy nhất (parameter null thì bỏ qua hoặc throw có context, return null thì chuyển thành nullable). Domain chỉ dùng function type Kotlin, không để platform type lan. Viết contract test cho adapter với fixture null cả input lẫn output. Thực tế, dự án thanh toán tích hợp SDK Java: SDK tạo {{ErrorInfo}} có {{message = null}}, lambda Kotlin truy cập {{err.message}} ném NPE, 0,8% giao dịch crash; adapter kiểm tra null trước khi alert đã dứt điểm, tỷ lệ 500 về 0."
> Senior tip: coi Java functional interface như "hộp đen" platform type; mở hộp một lần duy nhất ở adapter, chuyển sang function type Kotlin có ngữ nghĩa null rõ ràng, đừng để SAM conversion lan vào domain.`,
  follow: ['SAM conversion với method reference {{Class::method}} xử lý nullability thế nào?', 'Khi Java functional interface là generic ({{Function<T, R>}}), Kotlin reified type parameter giúp gì?', 'Bạn sẽ annotate nullability cho Java functional interface trong thư viện không sửa được source ra sao?'],
  tags: ['null safety', 'platform types', 'SAM conversion', 'functional interface', 'Java interop', 'adapter']
},
{
  id: 'kotlin-064', topic: 'kotlin', level: 'lead',
  q: 'Bạn nối coroutine (Kotlin mới) và virtual thread (Java legacy) trong Spring Boot 3 thế nào về context propagation, structured concurrency, testing và migration để tránh hai thế giới tách biệt?',
  a: `**Tóm tắt:** Cùng một Spring Boot 3 app có thể chạy coroutine và virtual thread, nhưng hai mô hình có **context propagation**, **structured concurrency**, **cancellation** và **observability** khác biệt. Để không tạo "hai thế giới", hãy chọn **một mô hình chủ đạo cho request path**, bridge tường minh ở ranh giới module — state phía coroutine để trong **CoroutineContext**, state phía Java/virtual thread dùng **ScopedValue** (preview ở JDK 21–24, final ở JDK 25) và chỉ nối hai bên ở đoạn code blocking chạy liền trên một thread — và viết **contract test** kiểm tra propagation.
### Hai mô hình context propagation
| State | Coroutine | Virtual Thread |
|---|---|---|
| MDC/log context | {{MDCContext}} (CoroutineContext Element) | ThreadLocal (gắn virtual thread) / {{ScopedValue}} |
| SecurityContext | CoroutineContext element tự quản (hoặc Micrometer Context Propagation) — ReactorContext chỉ dành cho reactive stack | ThreadLocal / {{ScopedValue}} |
| Tenant/Request scope | CoroutineContext Element | ThreadLocal / {{ScopedValue}} |
| Transaction | Suspend function + TransactionTemplate / ReactiveTransactionManager | @Transactional (ThreadLocal-bound) |
### ScopedValue: chỉ nối được ở đoạn blocking cùng thread (preview JDK 21–24, final JDK 25)
{{ScopedValue}} là giá trị bất biến theo **phạm vi động** (dynamic scope) gắn với **thread đang chạy**: virtual thread con (đặc biệt qua structured concurrency) **kế thừa** binding từ cha, nên hợp với phía Java/virtual thread. Lưu ý phiên bản: ở JDK 21–24 API vẫn là **preview** (cần {{--enable-preview}}, và tên method ở các preview đầu là {{runWhere}}/{{callWhere}}), đến **JDK 25 mới final** (JEP 506, dùng {{ScopedValue.where(...).run(...)}} như code dưới).
Điểm mấu chốt hay bị hiểu sai: **ScopedValue không tự đi qua điểm suspend của coroutine được**. Coroutine suspend rồi resume có thể chạy trên thread khác, binding theo thread biến mất; cũng không thể gọi một hàm {{suspend}} bên trong lambda {{Runnable}} mà {{ScopedValue.where(...).run()}} nhận vì lambda đó không phải suspend lambda — extension kiểu dùng {{run()}} để bọc một suspend lambda ở trong với {{block: suspend () -> T}} **không biên dịch được**. Phía coroutine phải giữ state trong **CoroutineContext** (element tự định nghĩa, {{MDCContext}}, {{ThreadLocal.asContextElement}}…), rồi chỉ khi gọi code Java blocking (không suspend bên trong, ví dụ JDBC trên {{Dispatchers.IO}}) mới cài ScopedValue cho đúng đoạn chạy liền trên thread đó:
~~~java
// JDK 25 (final): ScopedValue cho request-scoped state phía Java/virtual thread.
// JDK 21–24: preview, thêm --enable-preview (API preview dùng runWhere/callWhere).
static final ScopedValue<String> REQUEST_ID = ScopedValue.newInstance();
static final ScopedValue<String> TENANT = ScopedValue.newInstance();

ScopedValue.where(REQUEST_ID, reqId).where(TENANT, tenant).run(() -> {
    // code blocking chạy liền trên thread này (kể cả virtual thread con kế thừa) đều thấy REQUEST_ID.get()
    handleRequest();
});
~~~
Bridge đúng phía coroutine (lưu state trong CoroutineContext, cài ScopedValue chỉ quanh lời gọi blocking không suspend):
~~~kotlin
// Các ScopedValue dùng chung với phía Java (ở dự án thật đặt trong một holder class
// để cả Java lẫn Kotlin cùng truy cập; JDK 25 final, JDK 21–24 là preview):
val REQUEST_ID: ScopedValue<String> = ScopedValue.newInstance()
val TENANT: ScopedValue<String> = ScopedValue.newInstance()

class RequestContext(val requestId: String, val tenant: String) :
    AbstractCoroutineContextElement(Key) {
    companion object Key : CoroutineContext.Key<RequestContext>
}

suspend fun requestContext(): RequestContext =
    currentCoroutineContext()[RequestContext] ?: error("thiếu RequestContext trong CoroutineContext")

// block KHÔNG suspend: toàn bộ block chạy liền trên một thread của Dispatchers.IO,
// nên ScopedValue.where(...).run/call cài được và Java code đọc được REQUEST_ID/TENANT.
suspend fun <T> callJavaBlocking(block: () -> T): T {
    val ctx = requestContext()
    return withContext(Dispatchers.IO) {
        ScopedValue.where(REQUEST_ID, ctx.requestId)
            .where(TENANT, ctx.tenant)
            .call(ScopedValue.CallableOp { block() })
    }
}
~~~
### Structured concurrency: coroutineScope vs StructuredTaskScope
- **Coroutine**: {{coroutineScope}} / {{supervisorScope}} tự hủy child khi cha hủy, {{CancellationException}} truyền tự động.
- **Virtual thread**: {{StructuredTaskScope}} (preview từ JDK 21) — API JDK 21 có {{ShutdownOnFailure}}/{{ShutdownOnSuccess}}, từ JDK 22+ đã đổi sang {{StructuredTaskScope.open()}} kèm {{Joiner}}; hủy bằng {{Thread.interrupt()}}.
**Không trộn scope trong cùng một request path**: nếu request bắt đầu bằng coroutine, giữ coroutineScope xuyên suốt; nếu bắt đầu bằng virtual thread, dùng StructuredTaskScope. Ranh giới module = ranh giới concurrency model.
### Testing strategy
| Mục đích | Coroutine | Virtual Thread |
|---|---|---|
| Unit test logic | {{runTest}} (virtual time, Turbine) | JUnit + {{ExecutorService}} ảo / {{StructuredTaskScope}} |
| Integration test | {{@SpringBootTest}} + suspend controller | {{@SpringBootTest}} + virtual thread executor |
| Contract test propagation | Test MDC/Security/tenant qua suspend | Test ScopedValue kế thừa virtual thread con |
**Contract test bắt buộc**: một test giả lập request đi qua cả module coroutine và module virtual thread, assert requestId/tenant/security context không mất.
### Migration path (strangler fig)
1. **Baseline**: đo metrics hiện tại (latency, throughput, error rate) cho module Java legacy.
2. **ScopedValue trước (phía Java)**: thêm ScopedValue cho state request trong module Java/virtual thread, bật virtual thread cho Tomcat/Async executor. Đảm bảo log/MDC/security context hoạt động. Đồng thời định nghĩa element tương ứng trong CoroutineContext cho phía Kotlin (xem phần bridge ở trên).
3. **Module mới = coroutine**: module Kotlin mới dùng suspend/structured concurrency, **gọi module Java legacy qua adapter** (đọc state từ CoroutineContext rồi cài ScopedValue quanh lời gọi blocking, như {{callJavaBlocking}}).
4. **Chuyển dần module Java**: khi module Java đủ ổn định ScopedValue, có thể rewrite sang coroutine hoặc giữ virtual thread tùy team skill.
5. **Không big-bang**: mỗi module độc lập, boundary rõ ràng, contract test bảo vệ.
### Pitfall production
- Module coroutine gọi module Java blocking (JDBC) mà không đẩy sang {{Dispatchers.IO}} → chặn coroutine dispatcher.
- Module virtual thread dùng {{ThreadLocal}} cho state → virtual thread con **không** tự kế thừa (khác ScopedValue), gây mất tenant/requestId.
- Coroutine cancellation không propagate sang virtual thread task đang chạy → task "ma" tiếp tục tiêu tốn DB connection.
- StructuredTaskScope preview API đổi giữa các JDK (JDK 21/22/23/24 khác nhau) → pin JDK version, test upgrade kỹ.
### Ví dụ đời thực
Hệ thống e-commerce (Spring Boot 3.2, JDK 21 — ScopedValue còn là preview, cần {{--enable-preview}}): module **Java legacy** (Order, Payment) dùng virtual thread + JDBC; module **Kotlin mới** (Recommendation, Notification) dùng coroutine + R2DBC/WebClient.
- **Triệu chứng:** sau khi bật virtual thread cho Tomcat, log requestId mất ở 30% request đi qua module Kotlin; SecurityContext mất ở module Java khi gọi từ coroutine controller.
- **Điều tra:** (1) Module Kotlin controller suspend resume trên thread khác → ThreadLocal requestId mất. (2) Module Java dùng ThreadLocal cho tenant, virtual thread con không kế thừa → tenant null.
- **Nguyên nhân gốc:** Hai mô hình context propagation tách biệt, không có cầu nối chung.
- **Cách xử lý:** (1) Định nghĩa {{RequestContext}} (requestId, tenant, security) một lần, lưu đồng thời vào CoroutineContext cho phía Kotlin và — ở ranh giới gọi Java blocking — cài thành ScopedValue (REQUEST_ID, TENANT, SECURITY). (2) Filter Servlet đọc header/security rồi tạo {{RequestContext}} đưa vào CoroutineContext của request (lưu ý: chỉ bọc lời gọi {{chain.doFilter(...)}} trong {{ScopedValue.where(...).run()}} thì chưa đủ, vì sau điểm suspend coroutine có thể resume trên thread khác và binding theo thread đã mất). (3) Module Kotlin đọc state từ {{currentCoroutineContext()[RequestContext]}}, gọi module Java qua {{callJavaBlocking}} như trên. (4) Module Java đọc qua {{REQUEST_ID.get()}}. (5) Viết contract test: request đi qua Kotlin controller → gọi Java service → gọi Kotlin repository, assert context toàn vẹn.
- **Kết quả đo được:** Log requestId 100% request, SecurityContext không còn mất, thời gian debug incident giảm từ 25 xuống 8 phút. Module Java legacy vẫn chạy virtual thread, module Kotlin mới chạy coroutine, không rewrite lớn.
### Trả lời mẫu khi phỏng vấn
"Trong Spring Boot 3 chạy lai coroutine và virtual thread, hai mô hình có context propagation và structured concurrency khác nhau. Phía Java/virtual thread tôi dùng ScopedValue (preview ở JDK 21–24, final ở JDK 25) cho request-scoped state vì virtual thread con kế thừa được binding; nhưng ScopedValue không tự đi qua điểm suspend của coroutine — coroutine resume trên thread khác là mất binding, và cũng không gọi được hàm suspend bên trong Runnable của ScopedValue.where().run(). Nên phía Kotlin tôi giữ state (requestId, tenant, security) trong CoroutineContext element, chỉ khi gọi code Java blocking không suspend mới cài ScopedValue quanh lời gọi đó trên Dispatchers.IO. Ranh giới module = ranh giới concurrency model: request path nào bắt đầu bằng coroutine thì giữ coroutineScope, path nào bắt đầu bằng virtual thread thì dùng StructuredTaskScope, không trộn. Migration: baseline metrics → thêm ScopedValue phía Java và CoroutineContext element phía Kotlin trước → module mới coroutine gọi Java qua adapter → chuyển dần module Java. Contract test bắt buộc assert context không mất khi qua boundary. Trong dự án e-commerce, thiếu cầu nối gây mất requestId 30% và SecurityContext null; lưu state hai phía và bridge đúng ở ranh giới blocking đã dứt điểm, debug incident giảm 3 lần."
> Senior tip: không cố gắng "chuẩn hoá" toàn app về một mô hình ngay lập tức — và cũng đừng tin ScopedValue tự xuyên qua suspension point của coroutine. Mỗi phía giữ state theo cơ chế của mình (CoroutineContext cho Kotlin, ScopedValue/ThreadLocal cho Java/virtual thread), bridge tường minh ở ranh giới blocking, contract test bảo vệ — mới là cách scale team và codebase an toàn.`,
  follow: ['ScopedValue kế thừa sang virtual thread con khác ThreadLocal ở điểm nào?', 'Coroutine cancellation có propagate sang StructuredTaskScope task không?', 'Bạn viết contract test cho context propagation qua boundary coroutine/virtual thread ra sao?'],
  tags: ['coroutine', 'virtual thread', 'Spring Boot 3', 'ScopedValue', 'context propagation', 'structured concurrency', 'migration', 'StructuredTaskScope']
},
{
  id: 'kotlin-065', topic: 'kotlin', level: 'senior',
  q: 'Data class làm JPA entity tương tác với Hibernate 6 bytecode enhancement (dirty checking, lazy loading) ra sao? Enhancement giúp hay làm data class bất ổn định, khi nào?',
  a: `**Tóm tắt:** Hibernate 6 bytecode enhancement (qua {{hibernate-enhance-maven-plugin}} hoặc plugin Gradle {{org.hibernate.orm}}) chèn bytecode vào entity class để làm **dirty tracking** (entity tự ghi nhận attribute nào thay đổi thay vì Hibernate phải so snapshot) và **lazy attribute loading** (chặn truy cập getter/field để nạp attribute lazy khi cần dùng — đây là cơ chế theo attribute, khác với proxy subclass của entity). Data class có {{val}}/{{var}} trong primary constructor, {{copy()}}, {{equals}}/{{hashCode}} sinh tự động và class **final** — các đặc điểm này xung đột với enhancement và với chính yêu cầu của JPA (class không final để tạo proxy subclass, attribute không final, có constructor không tham số): {{val}} không có setter nên bytecode dirty-tracking không có điểm chặn ghi, {{copy()}} tạo instance mới ngoài persistence context nên thay đổi trên nó không tự được flush, class final thì không tạo được proxy subclass cho lazy loading của entity. Hãy dùng class thường {{open}} cho entity, bật enhancement cho performance, và tách DTO data class cho API.
### Hibernate 6 bytecode enhancement là gì
Hibernate 6 có thể enhance entity class tại build time (plugin Maven/Gradle) để:
1. **Inline dirty tracking**: thay vì so sánh snapshot toàn bộ entity lúc flush, bytecode được chèn thêm interface {{SelfDirtinessTracker}} (cùng field tracker) và điểm chặn ở setter/ghi field, nên entity tự ghi nhận attribute nào thay đổi. Ở các bản 6.x gần đây hai flag {{enableDirtyTracking}}/{{enableLazyInitialization}} đã bị đánh dấu deprecated (chúng đang dần thành mặc định khi chạy plugin) nhưng vẫn được chấp nhận ở 6.4/6.5 mà ví dụ dưới dùng.
2. **Lazy attribute loading**: chèn điểm chặn ở getter/truy cập field của các attribute lazy (ví dụ {{@Basic(fetch = LAZY)}} hoặc plural attribute) để nạp attribute đó (hoặc cả lazy group của nó) khi có người đọc lần đầu. Đây là lazy theo từng attribute, **khác** với cơ chế proxy của entity: để lazy-load một entity/association tham chiếu tới entity đó, Hibernate vẫn tạo **proxy subclass** bằng ByteBuddy chạy lúc runtime (entity phải không final); chỉ khi entity final mà implement interface và cấu hình {{@Proxy}} thì proxy mới implement interface đó thay vì subclass — đó không phải tính năng của enhancement.
3. **Bidirectional association management**: tự đồng bộ hai phía quan hệ.
### Data class xung đột với enhancement như thế nào
| Đặc điểm data class | Xung đột với enhancement |
|---|---|
| {{val}} field trong primary constructor | Trở thành {{final}} field trong bytecode và **không có setter**: enhancement dirty-tracking chặn ở điểm ghi nên không ghi nhận được thay đổi của {{val}} (đổi giá trị chỉ qua copy bằng instance mới). Hibernate vẫn nạp được giá trị vào {{final}} field lúc hydration bằng reflection trong field-access hiện tại — nhưng điều đó vi phạm yêu cầu của đặc tả JPA (attribute không được final) và không đảm bảo tương lai, chứ không phải "không ghi được" tuyệt đối. |
| {{var}} field trong primary constructor | Không {{final}}, có setter → dirty-tracking chặn được điểm ghi, **NHƯNG** data class sinh {{equals}}/{{hashCode}} dùng field này → thay đổi field làm hashCode đổi → entity "mất" khỏi {{PersistentSet}} (xem câu 062). |
| {{copy()}} | Tạo instance **mới** ngoài persistence context: thay đổi trên instance copy không tự được flush (phải {{merge()}} đưa state copy vào managed instance, và lúc đó snapshot của managed instance vẫn phát hiện thay đổi và tăng {{@Version}} như thường). {{copy()}} tự nó không "bypass optimistic locking" — lỗi nằm ở việc code tưởng copy đã gắn với managed entity nên thay đổi tự xuống DB. |
| Class **final** mặc định | Không tạo được **proxy subclass** (ByteBuddy) cho lazy loading entity/association → Hibernate trả thẳng POJO đã nạp đầy đủ thay vì proxy lười (trừ khi entity final cài đặt interface và dùng {{@Proxy}}). Đây là hạn chế của proxy runtime, không phải của enhancement lazy attribute. |
| {{equals}}/{{hashCode}} sinh tự động | Dùng mọi property → cùng vấn đề hashCode thay đổi khi field mutable đổi. |
### Khi nào enhancement "giúp" data class (và thực tế không)
Nếu entity data class **chỉ có {{val}} immutable** (không có {{var}}, không có quan hệ, không có @Version): enhancement dirty-tracking không có điểm ghi nào để chặn nên gần như không có tác dụng, cũng không có association lazy nào cần proxy. Nhưng lúc này entity không phải JPA entity đúng nghĩa (business code không sửa được state mới trên managed instance theo cách thông thường) — chỉ phù hợp cho **read-only projection** hoặc **database view**.
### Thiết kế an toàn: entity class thường + enhancement
~~~kotlin
// build.gradle.kts: bật enhancement
hibernate {
    enhancement {
        enableLazyInitialization = true
        enableDirtyTracking = true
        enableAssociationManagement = true
    }
}

// Entity: class thường, open, var field, equals/hashCode theo business key
@Entity
open class Order protected constructor() {
    @Id @GeneratedValue var id: Long? = null
    var code: String? = null                     // business key bất biến (nullable để equals/hashCode an toàn khi transient)
    var status: OrderStatus = OrderStatus.NEW    // var: dirty checking hoạt động
    @Version var version: Long = 0               // optimistic locking

    @OneToMany(mappedBy = "order", fetch = FetchType.LAZY)
    var items: MutableList<OrderItem> = mutableListOf()

    override fun equals(o: Any?) = this === o || (o is Order && code != null && code == o.code)
    override fun hashCode() = code?.hashCode() ?: 0
    override fun toString() = "Order(code=$code)"
}

// DTO cho API: data class immutable, tách hẳn
data class OrderDto(
    val id: Long,
    val code: String,
    val status: OrderStatus,
    val itemCount: Int
)
~~~
Với entity class thường {{open}}, field {{var}}:
- Dirty tracking theo dõi field {{status}} thay đổi → UPDATE chỉ có {{status}}, {{version}}.
- Class {{open}} (không final) → Hibernate tạo được proxy subclass cho các association lazy như {{items}}; còn enhancement lazy attribute lo phần nạp từng attribute lazy khi truy cập.
- {{equals}}/{{hashCode}} chỉ theo {{code}} bất biến → an toàn cho {{PersistentSet}}.
- {{copy()}} không tồn tại → không bypass dirty checking.
### Bảng so sánh
| Cách | Dirty checking | Lazy proxy | Optimistic locking | Set membership |
|---|---|---|---|---|
| Data class (val/var) + enhancement | **Hạn chế** ({{val}} không có setter để chặn điểm ghi, thay đổi qua {{copy()}} nằm ngoài managed entity) | **Không có proxy subclass** (class final) | Chỉ đúng khi flush managed instance ({{copy()}} chưa merge thì thay đổi chưa xuống DB) | Hỏng (hashCode đổi) |
| Class thường open + enhancement | **Hoạt động** (inline dirty tracking qua {{SelfDirtinessTracker}}) | **Hoạt động** (proxy subclass cho entity/association lazy + lazy attribute) | **Hoạt động** (version tăng) | An toàn (business key) |
| Class thường open không enhancement | Snapshot diff | Proxy subclass (ByteBuddy) | Hoạt động | An toàn |
### Pitfall production
- Bật enhancement mà entity data class: build vẫn pass, nhưng các {{val}} không có setter nên inline dirty tracking không ghi nhận thay đổi; thay đổi qua {{copy()}} cũng không nằm trên managed instance. Hibernate vẫn flush được những gì snapshot của managed instance phát hiện, nhưng kỳ vọng "chỉ UPDATE cột dirty nhờ enhancement" không thành hiện thực — chỉ thấy khi bật log {{trace}} của Hibernate.
- Dùng {{entity.copy(status = NEW_STATUS)}} trong service rồi tưởng đã sửa managed entity: instance copy không được persistence context quản lý nên không tự flush → DB không cập nhật (muốn áp dụng phải {{merge()}} copy vào managed instance; khi đó snapshot vẫn phát hiện thay đổi và {{@Version}} vẫn tăng).
- Data class entity với @OneToMany Set: thay đổi field trong equals/hashCode → orphanRemoval không xoá, duplicate insert.
- Quên {{open}} class (data class luôn final) → không tạo được proxy subclass → association lazy không lazy được như kỳ vọng (Hibernate trả POJO đầy đủ), dễ kéo theo N+1 hoặc tải thừa dữ liệu.
### Ví dụ đời thực
Hệ thống logistics (Spring Boot 3, Hibernate 6.4, Kotlin) bật enhancement cho performance. Entity {{Shipment}} khai báo {{data class Shipment(@Id val id, var status, var trackingCode, @Version val version)}}.
- **Triệu chứng:** p99 UPDATE query time tăng 40% (UPDATE toàn bộ 25 cột thay vì 2 cột); một số shipment gọi {{copy(status = DELIVERED)}} xong mà trạng thái trong DB không đổi; {{LazyInitializationException}} khi truy cập {{shipment.items}} ngoài transaction.
- **Điều tra:** Hibernate log {{trace}} cho thấy UPDATE vẫn gồm toàn bộ cột và các thay đổi qua {{copy()}} không xuất hiện trong flush vì instance copy không thuộc persistence context. {{LazyInitializationException}} là lỗi ranh giới transaction/session (truy cập collection lazy khi session đã đóng), không phải do enhancement. Các {{val}} như {{id}}/{{version}} không có setter nên inline dirty tracking không có điểm chặn ghi cho các field này.
- **Nguyên nhân gốc:** Data class final (không tạo được proxy subclass cho entity), {{val}} không có setter cho dirty-tracking, và {{copy()}} tạo instance ngoài managed entity — cả ba cùng làm kỳ vọng enhancement/flush tự động không thành hiện thực.
- **Cách xử lý:** đổi {{Shipment}} sang {{open class}} {{protected constructor()}}, {{var}} cho mọi field, sửa trực tiếp managed instance (không dùng {{copy()}} thay cho managed entity), {{equals}}/{{hashCode}} theo {{trackingCode}} (business key), tách {{ShipmentDto}} data class cho API. Bật lại enhancement, chạy test integration dirty checking.
- **Kết quả đo được:** UPDATE query chỉ 2 cột (status, version) → p99 giảm từ 45ms xuống 12ms; association lazy hoạt động qua proxy subclass như kỳ vọng; thay đổi trên managed instance được flush và {{@Version}} tăng đúng, trạng thái không còn bị mất âm thầm.
### Trả lời mẫu khi phỏng vấn
"Hibernate 6 enhancement chèn bytecode thêm {{SelfDirtinessTracker}} và điểm chặn ở setter để làm inline dirty tracking, cùng cơ chế nạp lazy attribute khi truy cập — khác với proxy subclass bằng ByteBuddy lo lazy loading của entity. Data class xung đột: val không có setter nên dirty-tracking không chặn được điểm ghi; copy() tạo instance ngoài persistence context nên thay đổi không tự flush (merge vào thì snapshot vẫn phát hiện và version vẫn tăng); class final nên không tạo được proxy subclass; equals/hashCode toàn property nên hashCode đổi khi field mutable thay đổi. Tôi dùng entity class thường open, var field, sửa trực tiếp managed instance, equals/hashCode theo business key bất biến, tách DTO data class cho API. Bật enhancement thì UPDATE chỉ cột dirty và optimistic locking hoạt động đúng. Trong dự án logistics, data class entity khiến UPDATE toàn cột và thay đổi qua copy() không xuống DB; chuyển sang class thường đã dứt điểm, p99 UPDATE giảm 4 lần."
> Senior tip: bật enhancement chỉ khi entity là class thường open với var field. Data class dành cho DTO/value object; enhancement lo dirty-tracking và lazy attribute, còn lazy loading của entity vẫn là proxy subclass — hai cơ chế khác nhau, đừng gộp làm một. Nếu team muốn dùng data class cho entity, hãy tắt kỳ vọng enhancement và chấp nhận snapshot dirty checking — nhưng đừng vừa dùng data class vừa mong enhancement/flush tự động xử lý thay đổi qua copy().`,
  follow: ['Hibernate enhancement dirty tracking dùng SelfDirtinessTracker interface ra sao?', 'Data class entity với tất cả val (immutable) có dùng được enhancement không?', 'Làm sao verify enhancement đang hoạt động cho entity cụ thể?'],
  tags: ['data class', 'JPA', 'Hibernate', 'bytecode enhancement', 'dirty checking', 'lazy loading', 'proxy', 'optimistic locking']
},
{
  id: 'kotlin-066', topic: 'kotlin', level: 'senior',
  q: 'Kotlin gọi Java method có tham số đánh dấu {{@NotNull}} hoặc {{@NonNull}} (ví dụ SDK thanh toán yêu cầu idempotency key không null), nhưng giá trị phía Kotlin có thể null (thiếu header yêu cầu, cấu hình thiếu…). Nếu truyền null vào Java, NPE ném ở đâu, stack trace khó truy nguyên như thế nào, và bạn thiết kế ranh giới thế nào để lỗi ném rõ đúng chỗ, dễ debug?',
  a: `**Tóm tắt:** Kotlin null-safety chỉ ép kiểm tra trong code Kotlin. Khi Kotlin gọi Java method có tham số {{@NotNull}}/{{@NonNull}} và truyền giá trị nullable từ Kotlin, Java không biết Kotlin đã kiểm tra; nếu giá trị null, Java ném {{NullPointerException}} bên trong chính method Java (ví dụ trong SDK thanh toán), stack trace chỉ đến code bên thứ ba chứ không rõ caller Kotlin nào truyền null → rất khó debug. Cách an toàn: kiểm tra null một lần tại adapter Kotlin trước khi gọi Java, ném lỗi rõ ràng kèm định danh yêu cầu; phía Java gắn annotation nullability nhất quán ({{@NullMarked}} cấp package, {{@NotNull}} tham số); viết contract test với fixture null.

### Vì sao NPE ném bên trong Java

Java method {{public void charge(@NotNull String idempotencyKey, @NotNull BigDecimal amount)}} thường bắt đầu bằng kiểm tra tương đương {{Objects.requireNonNull(idempotencyKey, "idempotencyKey must not be null")}}. Kotlin caller viết:

~~~kotlin
val key: String? = request.headers["Idempotency-Key"]
paymentSdk.charge(key, amount)
~~~

Nếu {{key}} null, Kotlin biên dịch xong (vì platform type không bắt kiểm tra), chạy vào Java, Java ném NPE tại dòng {{requireNonNull}} bên trong SDK. Stack trace:

~~~text
java.lang.NullPointerException: idempotencyKey must not be null
    at com.payment.sdk.PaymentSdk.charge(PaymentSdk.java:42)
    at com.acme.PaymentControllerKt.charge(PaymentController.kt:18)
~~~

Trace chỉ đến dòng gọi ở Kotlin (line 18) nhưng không cho biết giá trị nào null và tại sao header thiếu; trong log tập trung tìm bằng requestId mới biết là header Idempotency-Key bị gateway xóa. Lúc cao điểm khuyến mãi, khoảng 12% yêu cầu thanh toán thất bại, đội vận hành mất 3 giờ để dò lại.

### Thiết kế ranh giới an toàn

1. **Adapter Kotlin mỏng**: mọi gọi Java SDK đi qua adapter, khai báo kiểu rõ ràng, kiểm tra null ngay đầu:
~~~kotlin
fun charge(idempotencyKey: String?, amount: BigDecimal): ChargeResult {
    require(idempotencyKey.isNotBlank()) { "Thiếu idempotency key" }
    return paymentSdk.charge(idempotencyKey!!, amount) // require đã chứng minh không null
}
~~~

2. **Java side**: gắn {{@NullMarked}} trên package Java (JSpecify) hoặc {{@NotNull}}/{{@Nullable}} từng method; Kotlin compiler đọc được (bật {{-Xjsr305=strict}} hoặc cấu hình đọc JSpecify) thì coi tham số là non-null, truyền null sẽ lỗi compile tại Kotlin — bắt sớm hơn runtime.

3. **Không dùng {{!!}} tuỳ tiện**: {{key!!}} vẫn ném NPE nếu null, chỉ đổi thông báo, không giúp truy vết. Chỉ dùng {{!!}} sau khi {{require}} đã chứng minh invariant.

4. **Contract test**: test adapter với {{idempotencyKey = null}} → mong đợi ném lỗi rõ ràng/HTTP 400, không để null lọt vào SDK.

### Ví dụ đời thực

Hệ thống thanh toán (Spring Boot 3, Kotlin) gọi SDK Java của cổng thanh toán: {{charge(@NotNull String idempotencyKey, @NotNull BigDecimal amount)}}. Ban đầu controller Kotlin truyền {{headers["Idempotency-Key"]}} trực tiếp (có thể null nếu client không gửi). Trong đợt khuyến mãi 19:00–19:40, khoảng 12% yêu cầu POST /payment ném NPE tại {{PaymentSdk.java:42}}, tỷ lệ 500 tăng từ 0,1% lên 5,4% (khoảng 1.100 request/giờ bị ảnh hưởng).

Điều tra: log tập trung (ELK) theo requestId thấy stack trace NPE nằm trong SDK, không thấy lý do header thiếu. Tái hiện: client cũ không gửi header Idempotency-Key → Kotlin truyền null → Java {{Objects.requireNonNull}} ném NPE.

Nguyên nhân gốc: Kotlin coi platform type / nullable không bắt kiểm tra, null đi sâu vào Java và NPE ném bên trong SDK, stack trace không gắn ngữ cảnh business.

Cách xử lý: (1) viết adapter {{PaymentAdapter.charge(idempotencyKey: String?, amount: BigDecimal)}} → gọi {{require}} để kiểm tra idempotency key không trống rồi mới gọi SDK; (2) controller gọi adapter, thiếu key trả 400 rõ ràng kèm requestId trong MDC; (3) phía Java thêm {{@NullMarked}} package và {{@NotNull}} tham số, Kotlin bật {{-Xjsr305=strict}} để compile bắt sớm; (4) contract test gọi adapter với null → assert ném {{IllegalArgumentException}}.

Kết quả đo được: sau deploy, NPE liên quan idempotency key về 0 trong 14 ngày theo dõi, tỷ lệ 500 {{/payment}} về 0,1%, thời gian debug tương tự giảm từ 3 giờ xuống 10 phút.

### Trả lời mẫu khi phỏng vấn

"Kotlin null-safety chỉ có hiệu lực bên trong code Kotlin, không bảo vệ khi gọi ra Java. Nếu truyền giá trị nullable vào Java method có tham số {{@NotNull}}/{{@NonNull}}, Java ném {{NullPointerException}} bên trong SDK (thường ở {{Objects.requireNonNull}}), stack trace chỉ dẫn đến code bên thứ ba và dòng gọi Kotlin — không cho biết giá trị nào null, header nào thiếu, rất khó truy vết trong production. Tôi xử lý bằng adapter Kotlin mỏng ở ranh giới: khai báo tham số nullable, dùng {{require}} kiểm tra một lần với thông báo business rõ ràng (ví dụ 'Thiếu idempotency key'), thiếu thì trả HTTP 400 kèm requestId trong MDC; không dùng {{!!}} tuỳ tiện vì nó vẫn ném NPE không có ngữ cảnh. Phía Java gắn {{@NullMarked}} cấp package (JSpecify) hoặc {{@NotNull}}/{{@Nullable}} từng method; Kotlin bật {{-Xjsr305=strict}} để compile bắt sớm thay vì đợi runtime. Viết contract test cho adapter với fixture {{null}} assert ném {{IllegalArgumentException}}/400. Thực tế, SDK thanh toán ném NPE sâu trong stack vì client cũ không gửi header Idempotency-Key; adapter đã dứt điểm, NPE về 0 sau hai tuần theo dõi, thời gian debug giảm từ 3 giờ xuống 10 phút."

> Senior tip: platform type là "lỗ thủng" của null safety khi gọi Java; quy tắc review là giá trị chạy qua ranh giới Java phải được chuẩn hoá ngay tại adapter, null không được lọt qua nhiều tầng, và log context có định danh yêu cầu nhưng không ghi dữ liệu nhạy cảm.`,
  follow: ['Khi Java method tham số @NotNull nhưng Kotlin truyền null, NPE ném ở đâu?', '@NullMarked package khác annotate từng method ở điểm nào?', 'Vì sao không dùng !! tuỳ tiện ở ranh giới Java interop?'],
  tags: ['null safety', 'platform types', 'Java interop', '@NotNull', 'adapter', 'contract test']
},
{
  id: 'kotlin-067', topic: 'kotlin', level: 'lead',
  q: 'Spring Boot 3 bật luồng ảo (virtual thread, {{spring.threads.virtual.enabled=true}}), nhưng gọi thư viện Java bên thứ ba có lệnh {{synchronized}} quanh tài nguyên dùng chung (ví dụ renderer báo cáo, không thể sửa nguồn thư viện). Lúc cao điểm nhiều virtual thread cùng chờ bên trong lệnh synchronized → bị ghim vào carrier thread → carrier thread cạn (số bằng lõi CPU) → p99 tăng mạnh và làm chậm toàn bộ ứng dụng. Bạn phát hiện pinning ra sao, và khi không thể sửa thư viện, cách xử lý duy nhất là gì để pinning không lan toàn bộ ứng dụng?',
  a: `**Tóm tắt:** Virtual thread gắn (mount) và tháo (unmount) khỏi luồng chở (carrier thread), nhưng khi chạy bên trong khối {{synchronized}} hoặc phương thức native, virtual thread bị **pin** vào carrier thread — không tháo được khi block (JDK 21–23; JEP 491 ở JDK 24 giảm hạn chế này). Nếu thư viện bên thứ ba có {{synchronized}} và không thể sửa, nhiều virtual thread cùng chờ bên trong sẽ ghim carrier thread, carrier thread cạn (số bằng lõi CPU), p99 tăng mạnh và làm chậm toàn bộ ứng dụng. Cách duy nhất production-grade là **isolate**: gọi thư viện đó trên dispatcher riêng ({{Executors.newVirtualThreadPerTaskExecutor().asCoroutineDispatcher().limitedParallelism(n)}}), để carrier thread bị pin chỉ cạn pool riêng, không ảnh hưởng các request khác. Virtual thread không làm cơ sở dữ liệu nhanh hơn — pool kết nối và giới hạn downstream vẫn là nút thắt, cần bulkhead (Semaphore).

### Vì sao synchronized pin virtual thread

~~~java
// Thư viện bên thứ ba, không thể sửa
public class ReportRenderer {
    public void render() {
        synchronized (this) {   // virtual thread bị ghim vào carrier thread nếu block ở đây
            ...
        }
    }
}
~~~

Khi Spring Boot 3.2 chạy request trên virtual thread và gọi {{render()}}, virtual thread mount vào carrier thread. Lúc vào {{synchronized}}, nếu phải chờ monitor (thư viện đang dùng bởi request khác), virtual thread **không thể unmount** → carrier thread bị chiếm cứ cho đến khi xong {{synchronized}}. Mỗi core có một carrier thread (ví dụ 48); 200 request đồng thời gọi renderer chờ → 48 carrier thread bị ghim, các virtual thread khác (kể cả request HTTP nhẹ) không có carrier để chạy → p99 từ 200ms lên 6 giây.

Lệnh {{synchronized}} quanh I/O cũng pin tương tự; JDK 24 (JEP 491) đã bỏ pinning do {{synchronized}} nhưng **vẫn pin do native method**, và nhiều hệ thống còn chạy JDK 17/21.

### Phát hiện pinning

- JFR event {{jdk.VirtualThreadPinned}} (bắt đầu ghi từ JDK 21; bật JFR profiling hoặc event {{jdk.VirtualThreadPinned}}).
- JVM option {{-Djdk.tracePinnedThreads=full}} in ra stack trace mỗi lần pin vào log.
- Thread dump ({{jcmd <pid> Thread.print}} hoặc {{/actuator/threaddump}}): thread {{RUNNABLE}} nằm trong {{synchronized}} block của thư viện, carrier thread count không giảm dưới tải.

### Khi không thể sửa thư viện: isolate

Thay {{synchronized}} bằng {{ReentrantLock}} là cách khử pinning — nhưng chỉ làm được nếu sở hữu source. Với thư viện bên thứ ba, cách duy nhất là giới hạn số virtual thread gọi thư viện đó sao cho carrier thread bị pin nằm trong pool riêng:

~~~kotlin
// Dispatcher riêng cho thư viện bị pin, limitedParallelism = số carrier thread dành cho nó
val reportDispatcher = Executors.newVirtualThreadPerTaskExecutor()
    .asCoroutineDispatcher()
    .limitedParallelism(8)   // tối đa 8 virtual thread chạy thực tế cùng lúc

suspend fun generateReport(id: Long): ByteArray =
    withContext(reportDispatcher) { reportRenderer.render(id) }   // pin chỉ cạn pool 8 carrier, request HTTP khác không bị ảnh hưởng
~~~

Kết hợp {{Semaphore}} ở lớp service để giới hạn concurrency tổng thể theo khả năng CPU/thư viện. Các virtual thread khác (request REST thông thường) vẫn chạy trên carrier thread chung, không bị cạn bởi renderer.

### Không nên để pinning lan toàn bộ ứng dụng

Nếu gọi thư viện này trực tiếp trên {{Dispatchers.IO}} (mặc định 64 thread) hoặc trên virtual thread Tomcat chung, pinning cạn hết carrier thread dùng chung → toàn bộ ứng dụng suy giảm, rất khó chỉ ra thư viện nào là nguyên nhân.

### Ví dụ đời thực

API báo cáo (Spring Boot 3.2, JDK 21, Tomcat virtual thread) gọi thư viện Java báo cáo PDF của đối tác: {{synchronized}} quanh {{PdfRenderer}} dùng chung. Lúc cao điểm 2.000 báo cáo/giờ, 30% request ném timeout, p99 API báo cáo từ 400ms lên 12 giây, đồng thời API đặt hàng nói chung cũng chậm vì carrier thread bị cạn.

Thread dump thấy 48 carrier thread {{RUNNABLE}} trong {{ReportRenderer.render()}} → chờ monitor. JFR event {{jdk.VirtualThreadPinned}} xuất hiện liên tiếp. Không thể sửa thư viện đối tác (vendor jar, không có source).

Cách xử lý: (1) tạo {{reportDispatcher}} như trên với {{limitedParallelism(8)}}; (2) controller gọi {{withContext(reportDispatcher)}}; (3) thêm {{Semaphore(8)}} cùng dispatcher để chặn requests quá nhiều cùng lúc render (fail fast thay để chờ đợi mãi); (4) bật {{-Djdk.tracePinnedThreads=full}} trên staging để xác nhận pinning.

Kết quả đo được: p99 API báo cáo về 500ms, API đặt hàng không còn bị chậm do carrier thread dùng chung bị cạn, 30% timeout mất hẳn.

### Trả lời mẫu khi phỏng vấn

"Virtual thread pin vào carrier thread khi chạy trong {{synchronized}} hoặc native method, không unmount được khi block (JDK 21–23; JDK 24 JEP 491 giảm phần do {{synchronized}}). Nếu thư viện bên thứ ba có {{synchronized}} và không thể sửa, nhiều virtual thread pin cùng lúc sẽ cạn carrier thread (số bằng lõi CPU) và làm chậm toàn bộ ứng dụng. Tôi phát hiện bằng JFR event {{jdk.VirtualThreadPinned}}, option {{-Djdk.tracePinnedThreads=full}}, và thread dump thấy carrier thread {{RUNNABLE}} trong block {{synchronized}}. Khi không thể sửa thư viện, tôi isolate lời gọi trên dispatcher virtual thread riêng ({{newVirtualThreadPerTaskExecutor().asCoroutineDispatcher().limitedParallelism(n)}}) kèm {{Semaphore}}, để carrier thread bị pin chỉ cạn pool riêng. Tôi cũng nhớ virtual thread không làm DB nhanh hơn — HikariCP pool và giới hạn downstream vẫn là nút thắt, cần bulkhead. Thực tế, API báo cáo gọi thư viện PDF có {{synchronized}} gây 30% timeout và chậm cả API đặt hàng; dispatcher riêng đã dứt điểm, p99 về 500ms."

> Senior tip: {{synchronized}} của thư viện bên thứ ba không thể thay bằng {{ReentrantLock}}; cách duy nhất là giới hạn việc gọi vào dispatcher riêng có {{limitedParallelism}} để pinning không lan tới toàn bộ carrier thread. Luôn đo pinning bằng JFR/trace trước khi kết luận "virtual thread không giúp".`,
  follow: ['Virtual thread bị pin vào carrier thread khi nào?', 'JFR event nào phát hiện pinning?', 'Vì sao không thể thay synchronized của thư viện bên thứ ba bằng ReentrantLock?'],
  tags: ['virtual thread', 'pinning', 'synchronized', 'JFR', 'Spring Boot 3', 'coroutine dispatcher', 'isolate']
},
{
  id: 'kotlin-068', topic: 'kotlin', level: 'senior',
  q: 'Entity Order có id do ứng dụng gán ({{UUID.randomUUID()}}) thay vì database sinh. Gọi {{repo.save(order)}} lần đầu, id khác null nên Spring Data coi entity đã tồn tại → thực hiện {{merge}} (SELECT trước rồi INSERT) thay vì {{persist}} (INSERT ngay). Batch nhập 10.000 đơn từ file upload → 20.000 query SQL, HikariCP pool 20 cạn ngay, request khác timeout 503. Bạn sửa thế nào, và các cạm bẫy của data class entity (no-arg constructor, equals/hashCode) liên quan như thế nào?',
  a: `**Tóm tắt:** Với id do ứng dụng gán (không null trước khi lưu), {{Spring Data JPA save()}} gọi {{merge()}} — Hibernate SELECT theo id trước (không tìm thấy vì mới) rồi INSERT mới, mỗi đơn đôi query SQL. Batch 10.000 đơn → 20.000 query, connection pool 20 cạn, timeout 503. Sửa bằng {{Persistable<Order>}} với {{isNew()}} trả {{true}} khi entity chưa tồn tại (ví dụ {{version == null}}), Spring Data sẽ dùng {{persist()}} (chỉ 1 INSERT). Cùng lúc đó, data class entity mang các cạm bẫy: no-arg constructor do {{kotlin-jpa}} sinh qua reflection **không chạy** {{init}}/initializer (thuộc tính non-null tạm thời null, validation trong {{init}} bị bỏ qua), và {{equals}}/{{hashCode}} sinh tự động theo mọi thuộc tính có thể thay đổi sau khi gán id. Thiết kế an toàn: entity là {{open class}} (all-open cho {{@Entity}}), constructor protected không tham số chỉ cho JPA, constructor nghiệp vụ gán id + {{require()}} validation ngay, {{equals}}/{{hashCode}} theo business key bất biến (mã đơn hàng), {{toString}} chỉ in business key, không dùng {{copy()}} trên entity, DTO data class riêng cho API.

### Vì sao save() đôi query

~~~kotlin
@Entity
open class Order protected constructor() {
    @Id
    var id: UUID? = null                 // ứng dụng gán trước khi save

    lateinit var code: String            // business key

    constructor(code: String) : this() {
        this.id = UUID.randomUUID()
        require(code.isNotBlank()) { "Mã đơn hàng không được để trống" }
    }
}
~~~

{{order.id}} đã được gán (UUID random) → {{Spring Data}} thấy id khác null → coi là entity detached đã có trong DB → {{merge()}} → Hibernate chạy {{SELECT ... WHERE id=?}} (không tìm thấy) rồi {{INSERT}}. Batch upload 10.000 đơn: 10.000 SELECT + 10.000 INSERT. HikariCP pool 20, mỗi request giữ connection trong khi chờ SELECT/INSERT, pool cạn trong vài giây, các request khác (kể cả không liên quan) timeout 503.

### Sửa bằng Persistable.isNew()

Triển khai {{Persistable<Order>}}:

~~~kotlin
open class Order protected constructor() : Persistable<Order> {
    @Id
    var id: UUID? = null

    @Version
    var version: Long? = null            // null cho entity mới

    lateinit var code: String

    override fun isNew(): Boolean = version == null   // chưa persist => là mới

    constructor(code: String) : this() {
        this.id = UUID.randomUUID()
        require(code.isNotBlank()) { "Mã đơn hàng không được để trống" }
    }
}
~~~

{{save()}} thấy {{isNew() == true}} → {{persist()}} → chỉ 1 {{INSERT}}, không SELECT. Batch 10.000 đơn giảm còn 10.000 query, pool không cạn, thời gian batch từ 30 giây xuống 8 giây (tùy kết nối DB), không 503 các request khác.

### Cạm bẫy data class entity kèm theo

Nếu khai báo {{data class Order(...)}}:

1. **No-arg constructor (kotlin-jpa)** sinh qua reflection, **không chạy** khối {{init}} và initializer của thuộc tính. Validation {{require(code.isNotBlank())}} trong {{init}} không áp dụng khi Hibernate tạo đối tượng qua no-arg constructor; {{code}} (lateinit) tạm thời null, đọc trước khi Hibernate gán từ ResultSet ném {{UninitializedPropertyAccessException}}. Validation nghiệp vụ phải nằm trong constructor nghiệp vụ, không phải {{init}}.

2. **equals/hashCode** sinh theo mọi thuộc tính primary constructor. Nếu so sánh theo {{id}} và {{code}}, và {{code}} được gán sau khi tạo, hashCode thay đổi → đối tượng đã nằm trong {{HashSet<Order>}} không còn tìm thấy ({{contains}}=false) → đơn bị cộng dồn/trùng khi gộp giỏ hàng. Dùng business key {{code}} (bất biến) cho {{equals}}/{{hashCode}}, không theo {{id}} hay trường mutable.

3. **Class final** mặc định của Kotlin nếu thiếu plugin {{kotlin-spring}} + {{allOpen}} cho {{jakarta.persistence.Entity}} → Hibernate không tạo proxy subclass cho quan hệ lazy (ví dụ {{items}}) → {{LazyInitializationException}} khi truy cập ngoài transaction hoặc load đầy đủ.

4. **{{copy()}}** tạo instance detached ngoài persistence context → thay đổi trên bản copy không tự flush, {{save(copy)}} gọi {{merge}} trả về instance managed khác, dễ nghĩ là đã lưu mà thay đổi biến mất.

### Ví dụ đời thực

Hệ thống nhập đơn hàng bulk (Spring Boot 3, Hibernate 6, Kotlin): tính năng upload file CSV nhập 10.000 đơn, {{Order}} là data class, id {{UUID.randomUUID()}} gán ở constructor, {{repo.save()}} trong vòng lặp.

- **Triệu chứng:** lúc 09:00–09:10, API nhập file trả 504 timeout sau 30 giây; đồng thời API đặt hàng nói chung lỗi 503, {{hikaricp.connections.pending}} trung bình 210, {{active}} chạm 20/20.
- **Điều tra:** log Hibernate SQL thấy mỗi đơn: {{select order0_.id from orders order0_ where order0_.id=?}} rồi {{insert into orders ...}}. 20.000 query cho 10.000 đơn. Thread dump thấy request nhập file giữ connection chờ SELECT.
- **Nguyên nhân gốc:** id ứng dụng gán khác null → Spring Data {{merge}} → SELECT + INSERT.
- **Cách xử lý:** (1) đổi {{Order}} thành {{open class}} implements {{Persistable<Order>}}, {{isNew()}} = {{version == null}}; (2) constructor nghiệp vụ gán id và {{require}} validation ngay; (3) {{equals}}/{{hashCode}} theo {{code}}, {{toString}} chỉ {{code}}; (4) cấu hình {{kotlin-spring}} + {{allOpen}} cho {{@Entity}}; (5) viết {{@DataJpaTest}}: save entity mới, assert chỉ 1 query (INSERT), không có SELECT; test mã trống bị từ chối.

- **Kết quả đo được:** batch 10.000 đơn chỉ 10.000 query, thời gian xuống 8 giây, không còn 503 API đặt hàng, {{LazyInitializationException}} về 0.

### Trả lời mẫu khi phỏng vấn

"Id do ứng dụng gán (UUID) khác null trước khi lưu khiến Spring Data JPA {{save()}} gọi {{merge()}} — Hibernate SELECT theo id (không tìm thấy) rồi INSERT, mỗi đơn đôi query. Batch 10.000 đơn lên 20.000 query, cạn pool 20 kết nối, các request khác timeout 503. Tôi sửa bằng {{Persistable<Order>}}, {{isNew()}} trả true khi {{version == null}}, thì {{save()}} dùng {{persist()}} chỉ 1 INSERT; query giảm một nửa, batch không còn timeout. Về Kotlin entity: no-arg constructor do kotlin-jpa sinh qua reflection không chạy {{init}}/initializer, nên validation đặt trong constructor nghiệp vụ chứ không phải {{init}}; {{equals}}/{{hashCode}} theo business key bất biến ({{code}}) không theo id hay trường mutable để tránh hash thay đổi phá {{HashSet}}; entity {{open class}} (all-open cho {{@Entity}}) để Hibernate tạo proxy lazy; không dùng {{copy()}} trên entity (tạo detached, thay đổi không flush); DTO data class riêng cho API. Test {{@DataJpaTest}} kiểm tra save mới chỉ 1 query và mã trống bị từ chối. Thực tế, nhập 10.000 đơn từ 30 giây timeout xuống 8 giây, không ảnh hưởng API đặt hàng."

> Senior tip: id do ứng dụng gán + {{save()}} là cặp trả {{merge}} (SELECT+INSERT); dùng {{Persistable.isNew()}} để ép {{persist}} (chỉ INSERT). Data class dành cho DTO/value object, entity dùng {{open class}} + {{var}} + validation trong constructor nghiệp vụ, không để validation chỉ ở {{init}} vì Hibernate không chạy {{init}} khi sinh no-arg constructor.`,
  follow: ['Vì sao id ứng dụng gán khác null khiến save() gọi merge (SELECT + INSERT)?', 'Persistable.isNew() thay đổi hành vi save() như thế nào?', 'No-arg constructor kotlin-jpa có chạy init block không, và validation đặt ở đâu?'],
  tags: ['JPA', 'Hibernate', 'Spring Data JPA', 'Persistable', 'merge', 'persist', 'data class', 'entity', 'kotlin-jpa', 'all-open']
},
{
  id: 'kotlin-069', topic: 'kotlin', level: 'senior',
  q: 'Ban viet ham kiem tra null bang require roi dung bien sau do, nhung Kotlin bao khong the smart cast va bat buoc dung !!. Vi sao smart cast bi tu choi, va ban viet contract rieng cho ham validation nhu the nao?',
  a: `**Tom tat:** Smart cast la Kotlin tu hiep kieu bien thanh khong-null sau khi kiem tra null trong if, when hoac require, giup dung bien khong can {{!!}}. Nhung smart cast chi tin voi bien {{val}} cuc bo hoac thuoc tinh read-only khong bi doi boi luong khac. Voi {{var}}, thuoc tinh {{open}}, hoac bien dung trong lambda, compiler tu choi vi gia tri co the thay doi giua luc kiem tra va luc dung. Khi smart cast tu choi, hay tach bien {{val}} cuc bo, hoac viet ham validation co contract ({{returns() implies (giaTri != null)}}) de compiler biet ham tra ve ng am gia tri khong-null, sau do dung truc tiep khong can {{!!}}.

### Co che smart cast
Khi Kotlin thay if (ten != null) va sau do dung ten.length trong nhanh do, compiler ghi "ten la khong-null" trong nhanh do, goi la smart cast: compiler tu hiep kieu theo luong dieu khien, khong can ghi kieu lai. Dieu nay hoat dong vi Kotlin phan tich luong dieu khien, moi duong di vao nhanh deu da qua kiem tra null.

~~~kotlin
fun printLength(name: String?) {
    if (name != null) {
        println(name.length) // smart cast: name la String o day
    }
}
~~~

### Vi sao compiler tu choi smart cast
- Bien {{var}}: luong khac co the gan null vao bien giua luc kiem tra va luc dung, nen Kotlin khong tin.
- Thuoc tinh {{open}} hoac co getter: getter co the tra gia tri khac nhau moi lan goi.
- Bien dung trong lambda: lambda co the chay lai hoac chay o luong khac.

Ma minh hoa bi tu choi:
~~~kotlin
var name: String? = null
if (name != null) {
    println(name.length) // LOI: chi smart cast duoc val, khong phai var
}
~~~

Sua bang bien cuc bo val:
~~~kotlin
val cucBo = name
if (cucBo != null) {
    println(cucBo.length) // OK
}
~~~

### Viet contract rieng cho ham validation
Neu co ham {{fun requireNotNull(value: String?, message: String): String}} nem khi null, compiler khong tu biet sau khi goi xong {{value}} la non-null, tru khi khai bao contract:

~~~kotlin
fun requireNotNull(value: String?, message: String): String {
    contract {
        returns() implies (value != null)
    }
    require(value != null) { message }
    return value
}
~~~

contract returns() implies (value != null) noi voi compiler: neu ham tra ve binh thuong (khong nem), thi {{value}} chac chan khac null, nen bien truyen vao duoc smart cast ngay sau khi goi. Ham phai duoc goi ngay khi khai bao bien {{val}} thi smart cast moi ap dung:

~~~kotlin
val name = requireNotNull(request.name, "thieu ten")
println(name.length) // OK, nhi contract
~~~

Neu khong dung contract, ban phai dung {{value ?: throw IllegalArgumentException(message)}} hoac {{require(value != null)}} roi {{value!!}} — va {{!!}} la duong lop ngan nhung mat nghia context loi.

### Pitfall production
- Contract khong lam che bien neu nam o module khac va khong co metadata Kotlin day du; dat ham validation chung o module Kotlin duoc ca hai ben su dung.
- Contract khong thay the validation runtime: {{require}} van phai chay, contract giup compiler chi.
- Alao viet contract sai (bang contract noi ham khong nem ma ham lai nem) — compiler se tin va tao loi kho tim.

### Vi du doi thuc
Dich vu xac nhan don hang nhan {{orderId: String?}} tu header. Ban dau code viet:
~~~kotlin
require(orderId != null) { "Thieu orderId" }
repo.find(orderId!!) // !! van can, kho doc va thieu nghia context
~~~

Sau khi viet ham validation chung:
~~~kotlin
fun requireOrderId(id: String?): String {
    contract { returns() implies (id != null) }
    require(id.isNotBlank()) { "Thieu ma don hang" }
    return id
}
~~~

va goi {{val id = requireOrderId(header)}} thi compiler smart cast {{id}} thanh {{String}}, khong can {{!!}}. Trong 3 thang sau dich vu nay, so NPE do {{!!}} quen kiem tra giam tu 4 ve 0, va cac ham validation duoc tai dung o 6 module.

### Tra loi mau khi phong van
Smart cast la Kotlin tu hiep kieu bien thanh khong-null sau khi kiem tra null trong if, when hoac require, nhung chi tin voi bien val cuc bo hoac thuoc tinh read-only khong bi doi boi luong khac. Voi var, thuoc tinh open, hoac bien trong lambda, compiler tu choi vi gia tri co the thay doi giua luc kiem tra va luc dung. Khi do tach bien val cuc bo, hoac viet ham validation co contract returns() implies de compiler biet tra ve ng am gia tri khong null, sau do dung truc tiep khong can !!. !! vi no nem NPE khong co nghia context neu invariant sai, nen chi dung khi chac chan gia tri khong null. Contract giup compiler biet neu ham khong nem thi tham so khong null, khong thay the validation runtime — require van phai chay o dau vao. Trong du an, ham validation chung co contract giup lo bo !! o 6 module va so NPE lien quan giam ve khong. Neu khong su dung contract, phai dung require(...) roi !!, ma nay gay roi ruc hon kiem tra thuong.

> Senior tip: smart cast va contract la cong cu compiler, khong phai bao ve runtime; van can require o bien gui, va dat ham validation co contract o module chung de toan tai dung thay tung nguoi viet !! theo cach rieng.`,
  follow: ['Bien var vi sao khong duoc smart cast sau kiem tra null?', 'Contract returns() implies co nghia la gi va khi nao can viet?', 'Khi nao nen dung !! thay vi contract hoac val tach ra?'],
  tags: ['smart cast', 'contract', 'require', 'null safety']
},
{
  id: 'kotlin-070', topic: 'kotlin', level: 'senior',
  q: 'Ban muon them xu ly truoc sau cac phuong thuc cua mot interface khong sua class hien tai, va class cua lai final hoac khong the ke thua. Interface delegation by trong Kotlin giup gi, va cam bat nao khi dung?',
  a: `**Tom tat:** Interface delegation (class Wrapper by delegate) la Kotlin tu sinh toan bo phuong thuc cua interface goi sang doi tuong delegate, giut viet mau Thiet ke Tranh trang (Decorator) va chuyen tien (forwarding) ngan gan khong can ke thua. Dung khi muon them xu ly truoc sau, dong bo class final, hoac ket hop nhieu hanh vi vao mot doi tuong. Han che: khong thay duoc hanh vi delegate tru khi viet lai tung phuong thuc, this trong delegate tham chieu doi tuong delegate khong phai wrapper, va delegation khong tu dong mang annotation hoac access modifier cua wrapper.

### Co che delegation
Khi viet {{class OrderLogger(val order: Order) : Order by order}}, compiler sinh cac phuong thuc {{getId()}}, {{place()}}, … cua {{Order}} trong {{OrderLogger}}, moi phuong thuc goi ngam sang {{order}}. Ban chi can override phuong thuc muon thay doi; con lai chuyen tien tu dong.

~~~kotlin
interface Order {
    fun place()
    fun cancel()
}

class OrderLogger(private val order: Order, private val logger: Logger) : Order by order {
    override fun place() {
        logger.info("Dang dat don") // xu ly truoc
        order.place()                  // goi delegate
        logger.info("Da dat don")    // xu ly sau
    }
    // cancel() duoc sinh tu dong: goi order.cancel()
}
~~~

### Khi dung delegation so voi ke thua
| Tinh huong | Chon |
|---|---|
| Them log, kiem tra quyen, do thoi gian cho nhieu phuong thuc | Delegation |
| Dich dich la final, khong the mo | Delegation |
| Muon thay doi hanh vi nhieu phuong thuc, khong chi them xu ly truoc sau | Ke thua hoac viet lai |
| Can this tro ve wrapper trong luong goi | Ke thua |

### Cam bat khi dung
- this trong delegation: khi {{order.place()}} noi bo goi {{this.khac()}}, this la doi tuong order (delegate), khong phai OrderLogger. Neu delegate goi lai phuong thuc wrapper da override, lenh goi do khong di qua wrapper — vong lap hoac hanh vi khong mong muon.
- Override mot phan: neu override {{place()}} nhung qu bo {{order.place()}}, delegate khong duoc chay cho phuong thuc do — phai goi ro rang.
- Khoi tao vong: {{class A by B()}} va {{class B by A()}} gay vong lap khoi tao, StackOverflowError.
- Serialization va equals: wrapper khong tu dong bang delegate; neu phep data class wrapper, equals so sanh ca delegate reference.
- Annotation: {{@Transactional}} dat tren wrapper method co the khong hoat dong nhu mong muon neu Spring proxy nhin class wrapper thay delegate — dat annotation tren service chua wrapper, khong chi tren method duoc forward.

### Vi du doi thuc
He thong thanh toan co interface {{PaymentGateway}} voi 12 phuong thuc. Can them log moi loi goi va do thoi gian, nhung class hien tai la final do thu vien cung cap. Ban dau ke thua va viet lai het 12 phuong thuc — doan dai, de bo sot khi thu vien them method moi. Sau do chuyen sang delegation:

~~~kotlin
class PaymentGatewayLogger(
    private val gateway: PaymentGateway,
    private val metrics: Metrics
) : PaymentGateway by gateway {
    override fun charge(request: ChargeRequest): ChargeResult {
        val batDau = System.currentTimeMillis()
        return try {
            gateway.charge(request)
        } finally {
            metrics.record("charge", System.currentTimeMillis() - batDau)
        }
    }
}
~~~

Khi thu vien nap cap them phuong thuc {{refund()}}, {{PaymentGatewayLogger}} tu dong co {{refund()}} chuyen tien — khong can sua wrapper. So phuong thuc phai du toi giam tu 12 xuong 1, va khi them method moi khong con loi quên implement.

### Tra loi mau khi phong van
Interface delegation by trong Kotlin cho compiler sinh toan bo phuong thuc cua mot interface va goi ngam sang doi tuong delegate, nen viet Decorator ngan gan khong ke thua — co ich khi class dich la final hoac chi muon them xu ly truoc sau nhu log, do luan, kiem tra quyen. Chi override phuong thuc can thay doi, con lai chuyen tien tu dong. Nhung nho this trong delegate tro toi doi tuong delegate khong phai wrapper, nen lenh goi noi bo cua delegate khong di qua wrapper; neu can thay doi hanh vi nhieu method, ke thua hoac viet lai ro rang hon. Tranh delegation vong va dat annotation nhu @Transactional tren service chua wrapper neu Spring proxy can nhin wrapper. Delegation khong phai luon tot: neu can thay doi dau vao, dau ra hoac them truong moi, ke thua hoac su dung composition ro rang hon. Trong du an thanh toan, delegation giam 12 method xuong 1 khi them log, va tu dong nhan method moi khi thu vien nap cap.

> Senior tip: delegation thay ke thua khi muc dich la them xu ly xung quanh, khong phai lam lai tu dau; neu wrapper phai thay doi hon ba phan tu method cua interface, hay xem co nen thiet ke lai interface khong phai goi boc.`,
  follow: ['this trong delegation tro toi doi tuong nao, va sao do quan trong?', 'Khi nao ke thua phu hop hon delegation?', 'Them method moi vao interface thi wrapper delegation can sua khong?'],
  tags: ['interface delegation', 'mau tranh trang', 'ke thua hop', 'ke thua']
},
{
  id: 'kotlin-071', topic: 'kotlin', level: 'lead',
  q: 'Ban can goi SDK Java su dung callback (listener hoac completion handler) tu code Kotlin coroutine Flow. Lam sao bien callback thanh Flow an toan, xu ly backpressure, don dep resource khi collector huy, va tranh lot roi listener trong SDK?',
  a: `**Tom tat:** {{callbackFlow}} chuyen API callback Java thanh Kotlin Flow lan: moi lan thu nhan (collect) dang ky callback rieng, day phan tu qua {{channel.send}}, va trong {{awaitClose}} go bo listener hoac dong resource. Neu API Java chi goi callback mot lan (vi du kieu future-style), dung {{suspendCancellableCoroutine}} thay vi {{callbackFlow}}. Khi can gioi han so phan tu dang cho (backpressure), dung {{channelFlow}} voi {{SendChannel}} co kich thuoc. Huy Flow chay {{awaitClose}}, go bo listener, khong de listener lot roi trong SDK.

### Co che callbackFlow
{{callbackFlow}} nhan mot khoi khoi tao. Ben trong, dang ky listener/callback cua SDK Java, roi goi {{channel.send(event)}} moi lan callback chay. {{channel.send}} la ham cho (suspend) — neu collector chua, no cho den khi co cho, day chinh la chat lieu backpressure don gian. {{awaitClose}} chua ma don dep (go bo listener, dong ket noi) va chay khi Flow bi thu het hoac collector huy.

~~~kotlin
fun trackEvents(orderId: String): Flow<TrackingEvent> = callbackFlow {
    val listener = object : TrackingListener {
        override fun onEvent(event: TrackingEvent) {
            try {
                channel.send(event) // day su kien cho collector
            } catch (e: Exception) {
                // channel da bi dong hoac collector huy
            }
        }
    }
    sdk.registerListener(orderId, listener)
    awaitClose {
        sdk.unregisterListener(orderId, listener) // don dep khi huy
    }
}
~~~

### Backpressure voi channelFlow
Neu collector chua hon SDK sinh su kien, {{channel.send}} trong {{callbackFlow}} (mac dinh channel khong gioi han) co the lam bo nhom tang. Dung {{channelFlow}} de co {{SendChannel}} co kich thuoc gioi han:

~~~kotlin
fun trackEventsBounded(orderId: String): Flow<TrackingEvent> = channelFlow {
    val listener = object : TrackingListener {
        override fun onEvent(event: TrackingEvent) {
            offer(event) // gui khong chan, bo neu channel day
        }
    }
    sdk.registerListener(orderId, listener)
    awaitClose { sdk.unregisterListener(orderId, listener) }
}
~~~

{{offer}} gui khong chan: neu channel day, phan tu bi bo thay cho lam cham producer. Tuy chon {{BufferOverflow.DROP_OLDEST}} neu chi quan tam su kien moi nhat.

### Vong quy va cancellation
Khi collector goi collect { … } sau do huy (vi du HTTP client ngat ket noi), Kotlin huy coroutine thu nhan, {{callbackFlow}} nhan tin hieu huy va chay khoi {{awaitClose}}. Neu quen {{awaitClose}} hoac go bo listener sai cho, listener con dan trong SDK, callback van chay va gui vao channel khong ai doc -> lot roi bo nhom va CPU.

### Pitfall production
- Callback chay tren luong cua SDK (vi du luong pool HTTP), {{channel.send}} suspend co the doan luong do; bung {{withContext(Dispatchers.Default)}} hoac {{Dispatchers.IO}} xung quanh {{send}} neu can chuyen dispatcher.
- Dang ky listener nhieu lan neu {{callbackFlow}} duoc goi lai khong gung cu — kiem tra SDK co phep nhieu listener khong.
- Khong dung {{callbackFlow}} cho API goi mot lan: moi collect tao callback moi, nhung API Java chi ho tro mot callback -> sai thiet ke, dung {{suspendCancellableCoroutine}}.
- {{channel.send}} nem {{ClosedSendChannelException}} neu collector da huy; bat exception trong callback hoac kiem tra {{isClosedForSend}}.

### Vi du doi thuc
Dich vu Kotlin goi SDK logistik Java cung cap {{registerTrackingListener(orderId, listener)}} voi listener goi nhieu lan moi khi trang thai chuyen hang doi. Ban dau team viet vong lap polling moi 5 giay -> 1.200 request/gio x 5 giay lam chan ket noi HTTP cua SDK. Chuyen sang {{callbackFlow}}:

~~~kotlin
val events = trackingEvents(orderId).collect { event ->
    updateUi(event) // chi chay khi co su kien thuc su
}
~~~

So request SDK giam tu 1.200 xuong 45/gio (chi khi co su kien moi), latency hien thi trang thai tu 5 giay xuong duoi 200ms. Mot ngay collector bi huy som (app dong man hinh) nhung team quen {{awaitClose}} -> listener con dang ky trong SDK, 30 phut sau metrics SDK bao 5.000 listener rac, CPU SDK tang 18%. Sau bo sung {{awaitClose}} go bo listener, listener rac ve khong, CPU SDK on dinh.

### Tra loi mau khi phong van
callbackFlow bien API callback Java thanh Flow Kotlin: moi collect dang ky mot callback, day su kien qua channel.send, va awaitClose go bo listener khi collector bi huy, nen khong lot roi listener. Neu collector chua, channel.send cho (backpressure); dung channelFlow voi channel co kich thuoc va offer() de bo phan tu neu day, hoac DROP_OLDEST neu chi can su kien moi nhat. Khong dung callbackFlow cho API chi goi mot lan — suspendCancellableCoroutine phu hop hon. Callback thong thuong chay tren luong cua SDK, nen can chuyen dispatcher neu gui vao channel phai cho. Nhan nhieu su kien cung luc can xu ly trang thai chung hoac gioi han concurrency de tranh dot nhap. Trong du an logistik, chuyen tu polling 5 giay sang callbackFlow lam request SDK giam tu 1.200 xuong 45 moi gio va latency trang thai tu 5 giay xuong duoi 200ms; sau bo sung awaitClose go bo listener, listener rac va CPU SDK on dinh.

> Senior tip: callbackFlow la mot callback cho mot collect; neu SDK Java chi chap nhat mot listener chung, hien da luong ben trong (mot callback, nhieu collector qua SharedFlow/StateFlow) khong phai dang ky lai listener cho moi collect.`,
  follow: ['callbackFlow va channelFlow khac nhau ve backpressure nhu the nao?', 'awaitClose chay khi nao, va sao khong duoc bo qua?', 'API Java chi chap nhat mot listener thi lam sao ho tro nhieu collector?'],
  tags: ['callbackFlow', 'channelFlow', 'Flow', 'coroutines', 'Java interop', 'backpressure']
},
{
  id: 'kotlin-072', topic: 'kotlin', level: 'senior',
  q: 'Kotlin gọi Java API trả về platform type, bạn gán kết quả vào biến {{lateinit var}} rồi đọc ở nhiều chỗ khác: tại sao NPE lại nổ lúc đọc, xa nơi gọi Java, và bạn xử lý ranh giới thế nào?',
  a: `**Tóm tắt:** Platform type {{T!}} là cách Kotlin nhìn kiểu Java chưa chú thích nullability: compiler tin giá trị an toàn nên **không chèn kiểm tra null ngay khi gán**. Nếu gán vào {{lateinit var}}, null được lưu vào trường mà không bị chặn, và chỉ nổ khi lần đầu đọc thuộc tính — vết stack trace trỏ đến dòng đọc, không phải SDK Java. Cách an toàn: coi giá trị từ Java là nullable ở ranh giới, dùng {{requireNotNull}} để fail-fast kèm ngữ cảnh (mã yêu cầu), và chuyển sang kiểu Kotlin rõ ràng trước khi lưu vào thuộc tính.

### Platform type là gì
Kotlin không thể biết một Java method có thể trả null hay không nếu bytecode không mang metadata nullability. Kiểu trả về đó trở thành {{String!}} (platform type, đọc là "String platform"): compiler cho phép dùng như non-null lẫn nullable, không cảnh báo. Java method {{String getName()}} không annotation → Kotlin thấy {{String!}}.

### Gán vào lateinit var
{{lateinit var}} khai báo thuộc tính non-null sẽ gán sau, không có giá trị ban đầu. Khi biểu thức gán là platform type, Kotlin lưu trực tiếp vào trường bên dưới **không chèn lệnh kiểm tra null** (compiler tin bạn). Nếu Java trả null, trường giữ null nhưng được đánh dấu là "đã khởi tạo".

Ví dụ:
~~~kotlin
// Java SDK: String getCustomerName() không chú thích nullability → Kotlin thấy String!
lateinit var customerName: String

fun load(orderId: Long) {
    // Không chèn kiểm tra ngay dòng này. Nếu SDK trả null, trường giữ null.
    customerName = javaSdk.getCustomerName(orderId)
}

// ... ở nhiều chỗ khác, lần đầu đọc:
fun printName() {
    println(customerName.length) // NPE nổ ở đây nếu customerName là null
    // Vết stack trace trỏ đến dòng này, không phải javaSdk.getCustomerName
}
~~~

### Tại sao lỗi xuất hiện muộn và xa nguồn
1. Gán platform type vào thuộc tính non-null không kích hoạt kiểm tra ngay → null được "nuôi" trong trường.
2. Thuộc tính được đọc ở nhiều hàm, nhiều lớp, gọi xa thời điểm gán → NPE chỉ trỏ đến dòng đọc.
3. Vết stack trace không có tên SDK hay tham số đầu vào → rất khó biết yêu cầu nào bị thiếu giá trị.

### Xử lý ranh giới (fail-fast ngay tại chỗ nhận)
1. Khai báo kiểu rõ ràng, coi giá trị Java là nullable: {{val name: String? = javaSdk.getCustomerName(orderId)}}.
2. Dùng {{requireNotNull}} ngay sau khi nhận, kèm thông báo có mã yêu cầu để fail-fast ngay ranh giới: nếu null, ném {{IllegalArgumentException}} (xem mã dưới).
3. Hoặc bọc bằng adapter Kotlin mỏng: mọi gọi Java SDK đi qua adapter khai báo kiểu tường minh, phần còn lại ứng dụng chỉ dùng adapter.
4. Ghi log có mã yêu cầu (request id), không ghi dữ liệu nhạy cảm.

Mã minh họa xử lý đúng:
~~~kotlin
fun customerName(orderId: Long): String {
    val raw: String? = javaSdk.getCustomerName(orderId) // coi là có thể null
    return requireNotNull(raw) { "Không có tên khách hàng, đơn $orderId" } // fail-fast, có ngữ cảnh
}
~~~

### Ví dụ đời thực
Hệ thống thanh toán Kotlin gọi Java SDK lấy mã giao dịch. Ban đầu code gán vào {{lateinit var transactionId: String}} rồi đọc trong hàm tính phí ở lớp khác. Lúc cao điểm 19:00–19:40, khoảng 1.200 giao dịch/giờ ném {{NullPointerException}} tại dòng đọc {{transactionId}}, tỷ lệ 500 API {{POST /payment}} tăng từ 0,1% lên 4,8%. Điều tra qua mã yêu cầu trong log tập trung thấy SDK Java trả null cho giao dịch "thử nghiệm" (test mode) do cổng thanh toán chưa cấu hình mã. Nguyên nhân: null được gán vào lateinit không kiểm tra, đi sâu hai tầng trước khi nổ. Sửa: adapter trả {{String?}}, dùng {{requireNotNull}} kèm mã đơn ngay ranh giới, thiếu mã trả 400 rõ ràng. Kết quả: NPE về 0 sau hai tuần, thời gian debug tương tự giảm từ 3 giờ xuống 10 phút.

### Trả lời mẫu khi phỏng vấn
"Platform type là kiểu Kotlin nhìn thấy từ Java API chưa chú thích nullability, ví dụ {{String!}}: compiler tin giá trị an toàn nên không chèn kiểm tra null ngay khi gán. Nếu gán vào {{lateinit var}}, null được lưu trong trường và chỉ gây NPE khi lần đầu đọc thuộc tính, thường ở lớp gọi xa, vết stack trace trỏ đến dòng đọc chứ không phải SDK Java — rất khó truy nguyên. Tôi xử lý bằng cách coi mọi giá trị từ Java là nullable ở ranh giới, khai báo kiểu {{String?}}, dùng {{requireNotNull}} ngay sau khi nhận với thông báo kèm mã yêu cầu để fail-fast rõ ràng, hoặc bọc bằng adapter Kotlin khai báo kiểu tường minh. Ghi log mã yêu cầu, không ghi dữ liệu nhạy cảm. Với dự án thực, tôi từng gặp NPE do lateinit lưu null từ SDK thanh toán; chuyển sang adapter + requireNotNull đã dứt điểm, NPE về 0."

> Senior tip: platform type không được để lan qua nhiều tầng; chuẩn hoá thành {{T?}} ngay ở adapter, fail-fast bằng {{requireNotNull}} kèm định danh yêu cầu, log ngữ cảnh nhưng không log dữ liệu nhạy cảm.`,
  follow: ['Platform type gán vào {{lateinit var}} có bị kiểm tra ngay không?', 'Vì sao vết stack trace NPE từ lateinit khó trỏ về SDK Java?', 'Bạn chọn {{requireNotNull}} hay phép Elvis (?:) ở đâu trong ranh giới?'],
  tags: ['null safety', 'platform type', 'Java interop', 'lateinit', 'boundary', 'fail-fast']
},
{
  id: 'kotlin-073', topic: 'kotlin', level: 'senior',
  q: 'Bạn có một công việc @Scheduled (chạy định kỳ) đọc hàng chục nghìn đơn từ cơ sở dữ liệu qua JDBC blocking rồi gọi API bên ngoài. So sánh cách viết bằng Kotlin coroutine suspend và bằng virtual thread executor Java: điều gì khác về hủy tác vụ, rò rỉ kết nối và quan sát, và bạn chọn cái nào?',
  a: `**Tóm tắt:** Cả hai đều cho phép viết mã trông đồng bộ trong công việc định kỳ, nhưng cơ chế khác: coroutine suspend cần {{runBlocking}} hoặc một coroutine scope để chạy từ phương thức {{@Scheduled}} đồng bộ, và sẽ chặn luồng lịch trình nếu không cẩn thận; virtual thread executor Java chạy mỗi tác vụ trên một luồng ảo, không chặn luồng lịch trình. Việc hủy tác vụ, rò rỉ kết nối JDBC và cách quan sát cũng khác nhau, nên chọn theo mức độ kiểm soát hủy tác vụ mà bạn cần.

### @Scheduled và việc chặn luồng
{{@Scheduled(fixedDelay = ...)}} của Spring chạy phương thức trên luồng lịch trình (mặc định một luồng duy nhất cho {{@EnableScheduling}}). Nếu phương thức chạy dài hoặc chặn, các công việc định kỳ khác phải đợi. Do đó, công việc đọc hàng chục nghìn đơn qua JDBC không nên chạy trực tiếp trên luồng lịch trình.

### Cách 1: Kotlin coroutine suspend
Viết hàm {{suspend}} đọc DB và gọi API, rồi gọi từ {{@Scheduled}} bằng {{runBlocking}}:
~~~kotlin
@Scheduled(fixedDelay = 60_000)
fun syncOrders() = runBlocking {
    withContext(Dispatchers.IO) {
        val orders = orderRepository.findAllPending() // JDBC blocking
        orders.forEach { order ->
            paymentClient.charge(order) // HTTP blocking
        }
    }
}
~~~
{{runBlocking}} chặn luồng lịch trình cho đến khi công việc xong. Nếu ứng dụng tắt ({{@PreDestroy}}), {{runBlocking}} không dễ hủy ngay → luồng lịch trình bị giữ, tác vụ cũ có thể chạy dài và giữ kết nối JDBC. Hủy coroutine là hợp tác (chỉ dừng ở điểm chậm), nên JDBC blocking không dừng giữa chừng.

### Cách 2: Virtual thread executor Java
Tạo một executor luồng ảo riêng và gửi tác vụ từ {{@Scheduled}}:
~~~java
private final ExecutorService vt = Executors.newVirtualThreadPerTaskExecutor();

@Scheduled(fixedDelay = 60_000)
public void syncOrders() {
    vt.submit(() -> {
        try (Connection conn = dataSource.getConnection()) {
            List<Order> orders = jdbc.query(...); // JDBC blocking
            for (Order order : orders) paymentClient.charge(order);
        }
    });
}
~~~
{{@Scheduled}} trả về ngay (không chặn luồng lịch trình); mỗi tác vụ chạy trên virtual thread riêng. Khi tắt ứng dụng, gọi {{vt.shutdownNow()}} để ngắt các virtual thread đang chạy (tuy JDBC blocking vẫn giữ kết nối đến khi truy vấn xong, trừ khi driver hỗ trợ hủy).

### Bảng so sánh
| Tiêu chí | Kotlin suspend + runBlocking | Virtual thread executor |
|---|---|---|
| Chặn luồng lịch trình {{@Scheduled}} | Có ({{runBlocking}}) | Không |
| Hủy tác vụ khi tắt ứng dụng | Khó, phải tự quản lý Job | Dễ hơn ({{shutdownNow}}, interrupt) |
| Rò rỉ kết nối JDBC | Cần try-with-resources/timeout pool | Cùng, kết nối giữ đến khi truy vấn xong |
| Quan sát (thread dump) | Coroutine ẩn, cần -Dkotlinx.coroutines.debug | Hiện như luồng thông thường |
| Code async/await, Flow | Hỗ trợ tốt | Không phải coroutine |

### Cách tính bulkhead cho JDBC
Cả hai đều không làm cơ sở dữ liệu nhanh hơn. Nếu pool HikariCP có 20 kết nối, chỉ tối đa 20 truy vấn JDBC đồng thời, dù bạn có nghìn virtual thread hay coroutine. Hãy đặt Semaphore (ví dụ 18–20) quanh đoạn lấy kết nối, và timeout cho mỗi truy vấn, để công việc định kỳ không cạn pool làm các request khác timeout 503.

### Ví dụ đời thực
Hệ thống báo cáo Kotlin có công việc {{@Scheduled}} mỗi giờ xuất 10.000 đơn qua JDBC. Ban đầu dùng {{runBlocking}} + coroutine trên luồng lịch trình: p99 công việc 45 giây, và 3 công việc khác (gửi thông báo, dọn cache) bị trì hoãn vì luồng lịch trình bị giữ. Sang virtual thread executor với Semaphore(20): {{@Scheduled}} trả về ngay, mỗi đơn xử lý riêng, p99 công việc 22 giây, không còn trì hoãn công việc khác. Khi tắt ứng dụng, {{shutdownNow()}} ngắt virtual thread còn chạy trong 5 giây. Nguyên nhân gốc: {{runBlocking}} giữ luồng lịch trình, virtual thread tách công việc định kỳ ra luồng riêng. Kết quả: không còn request khách hàng timeout 503 do luồng lịch trình bị nghẽn.

### Trả lời mẫu khi phỏng vấn
"Cả Kotlin coroutine suspend và virtual thread executor đều giúp viết công việc {{@Scheduled}} trông đồng bộ, nhưng khác nhau ở chỗ kiểm soát. {{runBlocking}} chặn luồng lịch trình của Spring, nên các công việc định kỳ khác phải đợi, và việc hủy khi tắt ứng dụng khó quản lý. Virtual thread executor trả về ngay, mỗi tác vụ chạy trên luồng ảo riêng, dễ hủy bằng {{shutdownNow()}} hơn. Cả hai đều không tăng số kết nối JDBC: pool 20 kết nối vẫn là trần cứng, nên tôi đặt Semaphore và timeout quanh đoạn lấy kết nối. Quan sát virtual thread dễ hơn (xuất hiện trong thread dump), còn coroutine cần bật -Dkotlinx.coroutines.debug. Tôi chọn virtual thread executor cho công việc định kỳ đơn giản cần hủy sạch khi tắt; chọn coroutine nếu công việc đã dùng async/await, Flow và cần structured concurrency. Trong dự án báo cáo, chuyển từ {{runBlocking}} sang virtual thread executor với Semaphore(20) đã bỏ nghẽn luồng lịch trình, p99 giảm từ 45 giây xuống 22 giây, không còn các request khách hàng timeout 503."

> Senior tip: công việc {{@Scheduled}} đọc nhiều dòng qua JDBC không nên chạy trực tiếp trên luồng lịch trình; hãy tách sang executor riêng (virtual thread hoặc coroutine dispatcher) và đặt Semaphore khớp với kích thước pool kết nối để không cạn DB làm các request khác timeout.`,
  follow: ['Vì sao {{runBlocking}} trong {{@Scheduled}} chặn luồng lịch trình?', 'Virtual thread executor hủy tác vụ như thế nào khi tắt ứng dụng?', 'Semaphore quanh đoạn JDBC tính bằng bao nhiêu là hợp lý?'],
  tags: ['coroutine', 'virtual thread', 'Spring Boot 3', '@Scheduled', 'JDBC', 'bulkhead', 'executor']
},
{
  id: 'kotlin-074', topic: 'kotlin', level: 'lead',
  q: 'Bạn bảo data class không nên làm JPA entity, nhưng lại có trường hợp data class **là lựa chọn đúng**: entity chỉ đọc (@Immutable) ánh xạ bảng xem (database view) hoặc bảng báo cáo. Vì sao data class ổn định ở đây, và bạn cấu hình Hibernate 6 thế nào cho đúng?',
  a: `**Tóm tắt:** Data class không phù hợp với entity có thể thay đổi (equals/hashCode theo mọi trường, copy tạo detached, final chặn proxy), nhưng rất ổn định cho entity chỉ đọc (@Immutable) ánh xạ bảng xem hoặc bảng báo cáo: không có mutation, không cần dirty checking, giá trị bằng nhau thì hashCode ổn định, không lo lazy-loading bị chạm trong equals. Bạn vẫn cần constructor không tham số (kotlin-jpa) và không dùng quan hệ lazy; Hibernate 6 đánh dấu {{@Immutable}} để bỏ qua dirty checking và cập nhật.

### Entity có thể thay đổi vs entity chỉ đọc
Entity thông thường (đơn hàng, khách hàng) thay đổi trạng thái, cần dirty checking, proxy cho lazy loading, và equals/hashCode ổn định theo business key — data class gây vấn đề ở tất cả ba điểm. Entity chỉ đọc (bảng xem, bảng tổng hợp báo cáo) chỉ được nạp, không được sửa, không cần proxy → các điểm yếu của data class không còn áp dụng.

### Vì sao data class ổn định với @Immutable
- Không có {{var}} hay {{copy()}} dùng sai → không tạo detached instance, không bỏ qua dirty checking (vì {{@Immutable}} đã tắt dirty checking).
- {{val}} trong primary constructor không có setter, nhưng {{@Immutable}} entity không cần Hibernate ghi giá trị sau khi nạp.
- {{equals}}/{{hashCode}} theo mọi trường là ổn định: đối tượng chỉ đọc không thay đổi trạng thái sau khi tạo, nên hash không đổi, an toàn cho {{HashSet}}/{{HashMap}}.
- Không cần {{open}} cho proxy: {{@Immutable}} thường không dùng lazy loading association phức tạp; nếu có, Hibernate vẫn nạp đầy đủ hoặc bạn dùng DTO riêng.

Ví dụ:
~~~kotlin
@Entity
@Table(name = "order_summary")   // bảng xem / bảng báo cáo, không được sửa trực tiếp
@Immutable                       // Hibernate 6: bỏ qua dirty checking, không sinh UPDATE
data class OrderSummary(
    @Id val id: Long,
    val code: String,
    val status: String,
    val itemCount: Int
)
~~~
{{OrderSummary}} chỉ đọc, không có {{var}}, không {{copy()}}, {{equals}}/{{hashCode}} theo {{id}}/{{code}}/{{status}} ổn định. Bản ghi chỉ đọc từ bảng xem, không có mutation.

### Cấu hình Hibernate 6 cho đúng
1. Thêm {{kotlin("plugin.jpa")}} để sinh constructor không tham số (Hibernate cần khởi tạo entity qua reflection).
2. Đánh dấu {{@Immutable}} (org.hibernate.annotations.Immutable) để Hibernate bỏ qua dirty checking và không sinh câu UPDATE.
3. Không dùng quan hệ lazy ({{@OneToMany fetch = LAZY}}) trên entity chỉ đọc nếu không cần; nếu cần, nạp đầy đủ trong truy vấn hoặc dùng DTO riêng.
4. {{equals}}/{{hashCode}} của data class được giữ (không override) vì trạng thái không thay đổi.
5. Viết integration test: nạp {{OrderSummary}}, kiểm tra {{itemCount}} đúng và không có câu UPDATE được sinh ra.

### Bảng so sánh
| Điểm | Data class + @Immutable (chỉ đọc) | Class thường open (có thể sửa) |
|---|---|---|
| Thay đổi trạng thái | Không (chỉ đọc) | Có |
| Dirty checking | Bỏ qua ({{@Immutable}}) | Cần (snapshot hoặc enhancement) |
| Proxy lazy | Không cần | Cần ({{open}} + all-open) |
| equals/hashCode | Data class ổn định (không thay đổi) | Override theo business key |
| copy() | Không dùng trên entity | Không dùng trên entity |

### Ví dụ đời thực
Hệ thống báo cáo Kotlin có màn hình tổng kết đơn hàng, truy xuất từ bảng xem {{order_summary}} (không được sửa trực tiếp). Ban đầu team dùng class thường open với {{@Entity}} + {{@OneToMany}} lazy, Hibernate sinh câu UPDATE mỗi lần nạp (dù không sửa) và bị {{LazyInitializationException}} khi log ngoài transaction, làm p99 API báo cáo 1,2 giây. Sang {{data class OrderSummary}} + {{@Immutable}} + {{@Table}}: không còn câu UPDATE, không còn lazy, p99 API báo cáo giảm xuống 250 ms, và {{HashSet<OrderSummary>}} dùng để lọc trùng báo cáo hoạt động đúng. Kết quả: giảm 80% thời gian phản hồi API báo cáo, không còn lỗi lazy ngoài transaction.

### Trả lời mẫu khi phỏng vấn
"Data class không phù hợp với entity có thể thay đổi vì equals/hashCode theo mọi trường, copy() tạo detached instance và class final chặn proxy. Nhưng với entity chỉ đọc (@Immutable) ánh xạ bảng xem hoặc bảng báo cáo, các điểm yếu này biến mất: không có mutation, không cần dirty checking, val không cần setter, và equals/hashCode ổn định vì đối tượng không thay đổi sau khi nạp, an toàn khi đưa vào HashSet hoặc HashMap. Tôi dùng kotlin-jpa để sinh constructor không tham số, đánh dấu @Immutable để Hibernate bỏ qua dirty checking và không sinh câu UPDATE, không dùng quan hệ lazy trên entity chỉ đọc, và viết integration test kiểm tra không có câu UPDATE khi nạp. Trong dự án báo cáo, chuyển sang data class + @Immutable + @Table đã bỏ câu UPDATE thừa và lỗi lazy ngoài transaction, p99 API báo cáo từ 1,2 giây xuống 250 ms."

> Senior tip: data class đúng chỗ là entity chỉ đọc (@Immutable) / bảng xem và DTO; entity có thể thay đổi vẫn nên dùng class thường open + var + equals theo business key. Không ép data class vào entity mutable chỉ để giảm boilerplate.`,
  follow: ['@Immutable của Hibernate 6 làm gì khác với @Entity read-only?', 'Entity chỉ đọc vẫn cần constructor không tham số không?', 'Khi nào nên dùng DTO thay vì entity chỉ đọc?'],
  tags: ['data class', 'JPA', 'Hibernate 6', '@Immutable', 'read-only', 'entity', 'kotlin-jpa']
},
);
