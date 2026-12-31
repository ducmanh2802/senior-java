# T4758 — 3 câu hỏi Senior Java (spring) vào q-spring-data.js

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial fact-check subagent + integrator check)
Owns: `js/data/q-spring-data.js`
After: T4750

Thêm **3 câu hỏi phỏng vấn mới** (topic: spring) vào `js/data/q-spring-data.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-spring-data.js`); đọc danh sách để **không trùng ý**.

Chủ đề: Spring core: constructor injection vs field injection (test, final, circular dependency bị cấm mặc định từ Boot 2.6), prototype bean inject vào singleton (ObjectProvider, @Lookup), @Configuration proxyBeanMethods=true/false, JDK dynamic proxy vs CGLIB và vì sao self-invocation mất @Transactional/@Async/@Cacheable.

> Vòng 14 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals, graceful shutdown / preStop / readiness-liveness probe (track devops đã có 12 bài, tới lesson-devops-035). Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

### Claude (31/12/2026)
## Notes (T4758)

**Đã thêm:** spring-200, spring-201, spring-202 (2 senior, 1 lead) vào `js/data/q-spring-data.js`. Id lớn nhất trước đó là spring-199. Số object có id spring- tăng từ 188 lên 191, không object cũ nào bị đổi.

**Các ý được giao đều đã có trong file (vòng 14), nên tôi chọn góc gần nhất chưa có:**
- Constructor và field injection, circular dependency: đã có ở spring-001, 102, 008.
- Prototype inject vào singleton, ObjectProvider, @Lookup: đã có ở spring-003, 161.
- proxyBeanMethods: đã có ở spring-023, 057.
- JDK proxy và CGLIB, self-invocation: đã có ở spring-004, 006, 028, 058, 096, 111, 160.
- BeanPostProcessor "not eligible": đã có ở spring-095, 056.
- @Async và thread pool: đã có ở spring-010, 042, 066, 091.

**Góc của từng câu và vì sao không trùng:**
- **spring-200 (senior):** bean `@RequestScope` đi qua scoped proxy bị gọi từ thread `@Async` hoặc Kafka listener thì nổ `ScopeNotActiveException`. Câu này giải thích:
  - cơ chế `scopedTarget.*`, `RequestContextHolder` và ThreadLocal;
  - vì sao `setThreadContextInheritable(true)` sai: InheritableThreadLocal chỉ copy tham chiếu một lần. Request gốc đã xong thì báo "request is not active anymore". Request gốc còn chạy thì tenant khác đọc nhầm dữ liệu;
  - cách sửa: chụp một record bất biến rồi truyền tường minh.

  spring-003 và 161 chỉ nói prototype hoặc scoped proxy trong phạm vi request. Ngân hàng câu hỏi chưa có câu nào về việc dùng request scope ở thread khác. Lesson trong lessons-spring.js chỉ nói lỗi lúc khởi động khi thiếu scoped proxy.
- **spring-201 (senior):** `@EnableTransactionManagement(mode = AdviceMode.ASPECTJ)` thay cho proxy để giải quyết self-invocation. Câu này gồm:
  - pointcut thật của spring-aspects (đặt trên method thì áp cả private; đặt trên class chỉ áp method public; đặt trên interface thì không nhận);
  - so sánh weaving lúc biên dịch, sau biên dịch và lúc nạp class;
  - rủi ro: quên weave thì mất transaction mà không báo lỗi, aspect là singleton theo ClassLoader, thứ tự advice khi trộn PROXY với ASPECTJ.

  Trước đó cả file không có chữ "ASPECTJ" hay chữ "load-time" nào.
- **spring-202 (lead):** Spring AOT và GraalVM native. Câu này gồm:
  - `refreshForAotProcessing`;
  - proxy CGLIB sinh sẵn lúc build qua `determineBeanType`;
  - `@ConditionalOnProperty` bị chốt lúc build;
  - JDK proxy tự tạo cần `RuntimeHintsRegistrar`, DTO dùng trong RestClient cần `@RegisterReflectionForBinding`;
  - test hint bằng `RuntimeHintsPredicates`, chạy `-Dspring.aot.enabled=true` và nativeTest;
  - `BeanRegistrar` của Boot 4.

  spring-043 chỉ so sánh thời gian khởi động (lazy, CDS, native, CRaC) ở mức khái quát.

**Kiểm chứng kỹ thuật:** đối chiếu bằng javap trên jar Spring 7.0.10 và Boot 4.1.2 có trong ~/.m2: thông báo lỗi của ScopeNotActiveException, RequestContextHolder, ServletRequestAttributes và SimpleThreadScope; pointcut của AnnotationTransactionAspect, AnnotationCacheAspect và AnnotationAsyncExecutionAspect; điều kiện `@ConditionalOnMissingBean(AbstractTransactionManagementConfiguration)` của Boot; các API ProxyHints, ResourceHints, RuntimeHintsPredicates, AopProxyUtils.completeJdkProxyInterfaces, ImportRuntimeHints và BeanRegistrar. Có 3 chỗ chưa kiểm được trực tiếp nên viết thận trọng:
- câu chữ lỗi proxy của GraalVM ghi kèm "câu chữ tuỳ bản GraalVM";
- cảnh báo trong Javadoc của FrameworkServlet.setThreadContextInheritable viết từ trí nhớ (javadoc không có trong jar binary);
- nhận định BeanRegistrar "được thiết kế để làm việc cùng AOT" chỉ mới xác nhận được class tồn tại.

Không thêm refs, vì không kiểm link được qua check-links.

**Lưu ý cho integrator:** qtool append từ chối file này vì dòng cuối là `});`. Tôi chèn bằng script riêng; script kiểm tra số object và so JSON từng object cũ trước khi ghi. Sau khi chèn, dòng cuối là `);` riêng một dòng, nên lần sau qtool append dùng được.

### Review phản biện

| id | lỗi | đã sửa |
|---|---|---|
| spring-200 | In the trade-off table, the row 'TaskDecorator copy RequestAttributes' says '@Async: Chạy' but the same row's risk column says 'Đọc request đã kết thúc'. The controller returns 202 right after submit, so the request has usually finished before the async task reads the bean. The task does not reliably work, so the cell contradicts its own risk. | Changed the @Async cell to 'Chập chờn'. |
| spring-200 | The 'Ví dụ đời thực' numbers contradicted the mechanism. (1) It said 'gần 18% email không gửi', but scoped-proxy access from an executor thread fails every time, not 18% of the time, unless only one branch touches TenantContext. (2) It said the inheritable hotfix cut errors to about 300/hour. The answer itself says pool threads are created once (up to core size) and then reused. That means almost every pooled thread holds an already-finished request, so errors would barely drop. An 80% drop would also imply about 1,300 wrong-tenant reads per hour, which conflicts with '37 emails per week'. | Reworded: the 1,600/h errors come from the tenant-branded template branch, which reads the logo from TenantContext and is about 18% of 9,000 invoices/h, so all of that branch fails. The hotfix now 'gần như không giảm (khoảng 1.500/giờ, thông báo đổi thành "request is not active anymore") vì thread của pool vẫn giữ request đã xong'. The 37 wrong-logo emails from thread mail-3 stay as they were and are now consistent. |
| spring-200 | Pitfall: 'Test MockMvc vẫn xanh vì controller chạy trên cùng thread với request giả' gives the wrong reason. Same-thread execution only explains why the controller part works. The test stays green because @WebMvcTest mocks the service, or because with @SpringBootTest the async failure lands in a CompletableFuture or AsyncUncaughtExceptionHandler that the test never checks. | Rewrote the bullet to give those two reasons. It now asks for an integration test that runs the service on the real executor and asserts the async task's outcome. |
| spring-202 | Duplication the writer missed: jvm-099 in js/data/q-concurrency-jvm.js (present at HEAD) already covers Spring AOT/native closed-world, RuntimeHints, @RegisterReflectionForBinding, @Profile/@ConditionalOnProperty frozen at build time, nativeTest and 'khi nào không đáng chuyển native'. spring-202's Senior tip (native pays off for scale-to-zero; long-running K8s services only need CDS/AOT cache) repeated jvm-099's 'Khi nào KHÔNG đáng làm' section and its Senior tip. The writer's notes only checked spring-043. | Replaced the Senior tip with a lead-level point that is not elsewhere in the bank: hints belong where reflection is used. Internal libraries ship their own RuntimeHintsRegistrar, registered in META-INF/spring/aot.factories under the RuntimeHintsRegistrar FQN, plus a RuntimeHintsPredicates unit test. Kept the closing line about 'chạy được trên JVM'. Follow 3 used to ask the question the new tip answers (packaging hints for 20 services). It now asks about third-party libraries without hints: GraalVM tracing agent, GraalVM Reachability Metadata Repository, and how to control the risk. The scenario-specific mechanisms (refreshForAotProcessing, CGLIB pre-generation, completeJdkProxyInterfaces, predicate tests, the -Dspring.aot.enabled tier) stay; they are what sets spring-202 apart from jvm-099. |
| spring-202 | Step 3 said the CGLIB subclasses of @Configuration and class-based AOP proxies are both produced via determineBeanType. That is inaccurate: @Configuration enhancement happens in ConfigurationClassPostProcessor during the BeanFactoryPostProcessor phase. Only class-based AOP proxies come from the auto-proxy creator's determineBeanType (preDetermineBeanTypes). | Reworded: '(tạo khi ConfigurationClassPostProcessor chạy)' for @Configuration subclasses, and '(tạo qua bước dự đoán kiểu bean determineBeanType của auto-proxy creator)' for AOP proxies. |
| spring-202 | Step 1 and the Tóm tắt said refreshForAotProcessing creates no beans at all ('không khởi tạo bean'). In fact BeanFactoryPostProcessors and MergedBeanDefinitionPostProcessors are instantiated so they can run. Only application beans are skipped. | Changed both places to 'không khởi tạo bean ứng dụng'. Step 1 also adds '(chỉ tạo các post-processor cần cho bước này)'. |
| spring-202 | The question said the Proxy.newProxyInstance client 'ném lỗi ở lần gọi đầu'. On native image the error is thrown when the proxy is created (Proxy.newProxyInstance), not when a method is invoked. Neither the question nor the answer said this. | Question now reads 'client tạo lazy bằng Proxy.newProxyInstance ném lỗi ngay ở request đầu tiên dùng tới nó'. The answer now says 'chính Proxy.newProxyInstance ném UnsupportedFeatureError'. The real-life example (2,300 failed payments in 7 minutes) stays consistent, because each lazy creation attempt fails. |
| spring-202 | Small inconsistency: the real-life example says 'DTO hoàn tiền lỗi', while the question describes a DTO returned from the partner API that fails to deserialize. | Changed to 'DTO phản hồi hoàn tiền của đối tác không deserialize được'. |

**Còn lưu ý (không chặn):**
- spring-202 still overlaps partly with jvm-099 (q-concurrency-jvm.js) on the frozen @ConditionalOnProperty, @RegisterReflectionForBinding and nativeTest, because these three are the core of its scenario. I kept it: spring-202 is a lead-level debugging and governance question, and jvm-099 is a senior concept question. If the integrator wants zero overlap, spring-202 should be reangled or dropped.
- Bug found in an existing item, outside this task's scope: jvm-099 in q-concurrency-jvm.js has an invented API in its code, hints.reflection().registerType(HintsPredicates.onPackage("com.app.dto")). No HintsPredicates.onPackage exists, and registerType does not take a predicate. It needs a separate fix task.
- spring-202: the claim that BeanRegistrar (Spring Framework 7 / Boot 4) is 'được thiết kế để làm việc cùng AOT' is vague. Only the class's existence was confirmed, via javap; the AOT behaviour was not checked against the docs.
- spring-200: the WARNING in the FrameworkServlet.setThreadContextInheritable Javadoc about thread pools that add threads on demand matches my recollection of the Spring docs. It could not be checked against source, because ~/.m2 only has the binary spring-webmvc-7.0.10.jar.
- spring-202: the class name and wording of the GraalVM proxy error depend on the GraalVM version; newer releases with exact reachability metadata raise different error types. The answer already hedges with 'câu chữ tuỳ bản GraalVM'.
- spring-201 needed no fix. Its pointcut claims (method level matches any visibility including private; class level matches public only; interface annotations are not inherited), the Boot condition @ConditionalOnMissingBean(AbstractTransactionManagementConfiguration), the per-ClassLoader aspectOf singleton and the PROXY-outside / ASPECTJ-inside advice ordering are all consistent with spring-aspects and Boot 3/4.
