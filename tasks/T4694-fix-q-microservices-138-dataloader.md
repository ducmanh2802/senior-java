# T4694 — Sửa microservices-138 (GraphQL BFF, DataLoader): cùng loại lỗi đã sửa ở api-043/api-074
Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
Owns: `js/data/q-microservices.js`

## Mô tả
Reviewer của T4670 phát hiện microservices-138 mắc cùng loại lỗi DataLoader mà api-074 vừa được sửa (commit 8fb83910). Chỉ sửa microservices-138 (field `a`, và `follow` nếu cần); giữ nguyên id, q, level, tags. Cách viết đúng để đối chiếu: api-043, api-056, api-074 trong `js/data/q-api.js`. Không chép lại các câu đó: câu này là góc GraphQL BFF.

Lỗi cần sửa:
1. "DataLoader gom 100 lời gọi load(productId) trong cùng tick": sai với graphql-java. Thư viện này dispatch theo level (từng tầng field); chỉ chế độ exhausted dispatching (experimental, graphql-java 25+, phải tự bật) mới gần kiểu tick của JS.
2. `DataLoader.newMappedDataLoader(fn, id -> id)`: tham số thứ hai là `DataLoaderOptions`, không phải hàm lấy key, nên code không biên dịch.
3. `reg.registerDataLoader(...)`: không có hàm này; `DataLoaderRegistry` dùng `register(key, loader)`.
4. Bean nhận `DataLoaderRegistry` qua constructor (singleton): Spring for GraphQL tạo `DataLoaderRegistry` mới cho mỗi request; dùng chung một registry làm lẫn cache giữa các request. Cách đúng: `BatchLoaderRegistry.forName(...).registerMappedBatchLoader(...)` (hoặc `forTypePair`) kèm tham số `DataLoader<K, V>` trong `@SchemaMapping`, hoặc `@BatchMapping`.
5. Resolver dùng biến `dataLoaderRegistry` không được khai báo.
6. Coi APQ (Automatic Persisted Queries) là cách chặn query lạ: APQ chỉ cache hash → query, client vẫn gửi được query mới bất kỳ. Chặn query lạ cần allowlist / persisted query đăng ký trước (trusted documents).

## Nghiệm thu
- Code Java biên dịch được (stub hoặc jar thật Spring for GraphQL 1.3/2.x), có comment ở dòng quan trọng.
- Đủ **Tóm tắt:**, ### Ví dụ đời thực, ### Trả lời mẫu khi phỏng vấn (150–220 từ), > Senior tip: ở cuối.
- `node scripts/check-owned.js tasks/T4694-fix-q-microservices-138-dataloader.md` → `check-owned: OK`.

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| microservices-138 | (1) "DataLoader gom 100 lời gọi load() trong cùng tick": sai với graphql-java. (2) DataLoader.newMappedDataLoader(fn, id -> id): tham số thứ hai là DataLoaderOptions nên không biên dịch. (3) reg.registerDataLoader(...) không tồn tại. (4) Bean singleton nhận DataLoaderRegistry qua constructor: Boot không có bean này, còn Spring tạo registry mới cho mỗi request. (5) Resolver dùng biến dataLoaderRegistry không được khai báo. (6) Coi APQ là cách chặn query lạ. | Writer viết lại field a (5664 → 12962 ký tự). Nội dung thêm: dispatch theo tầng (PerLevelDataLoaderDispatchStrategy, graphql-java 22–26); exhausted dispatching (@ExperimentalApi từ bản 25, phải tự bật qua GraphQL.unusualConfiguration(executionInput).dataloaderConfig()). Code mới: BatchLoaderRegistry.forTypePair(...).withOptions(maxBatchSize 100).registerMappedBatchLoader, kèm @SchemaMapping nhận DataLoader<String, Product>. Pitfall: registry singleton (không được dispatch nên request treo; cache không TTL nên lẫn dữ liệu giữa các user) và code mẫu sai (đúng là register(key, loader); factory tĩnh deprecated từ java-dataloader 3.x, bị xoá từ 5.0). APQ chỉ cache hash → query, nên thay bằng trusted documents (allowlist qua PreparsedDocumentProvider) cộng MaxQueryComplexityInstrumentation tính theo variables. Thêm lỗi từng phần (nullable so với non-null), bảng REST BFF vs GraphQL BFF, Ví dụ đời thực, Trả lời mẫu 188 từ, Senior tip. follow[0] cũ hỏi về batch nhiều operation trong một HTTP request (Spring for GraphQL không hỗ trợ) nên được thay bằng câu về downstream chưa có batch endpoint. Reviewer sửa thêm 4 câu sai trong mục Pitfall (12962 → 13358 ký tự), chi tiết bên dưới. |

**Writer**
- Góc đã chọn: GraphQL BFF đứng trước microservices, nên N+1 là N lời gọi HTTP sang product-service. Bài xoay quanh batch endpoint, maxBatchSize theo giới hạn của downstream, registry riêng cho từng request, trusted documents cho client nhà và lỗi từng phần khi downstream chết. Không chép api-043/api-074 (góc DB) hay api-056 (thay toàn bộ REST bằng GraphQL).
- Kiểm chứng bằng JDK 17 trên hai stack: Spring for GraphQL 1.3.7 + graphql-java 22.4 (Boot 3.4) và 2.1.1 + 26.2 (Boot 4.2). Đối chiếu mã nguồn: DefaultExecutionGraphQlService, DataLoaderMethodArgumentResolver, GraphQlAutoConfiguration (Boot 3.4.13/4.2.1), BatchLoaderRegistry.withOptions (nhận DataLoaderOptions ở 1.3, nhận Builder từ 1.4), PersistedQuerySupport, MaxQueryComplexityInstrumentation, DataLoaderDispatchingContextKeys. Đọc thêm graphql.org/learn/security, mục Trusted documents.
- Giữ nguyên id, q, level, tags, refs, follow[1], follow[2].

**Reviewer (đối kháng)**
- Tự tải jar từ Maven Central và dựng harness Spring for GraphQL thật (không dùng Boot) trên hai stack: Boot 3.4.13 (1.3.7 / 22.4 / java-dataloader 3.3.0) và Boot 4.2.1 (2.1.1 / 26.2 / java-dataloader 6.0.0). Controller và TrustedDocuments chép nguyên từ bài. Hai stack cho cùng kết quả:
  - 20 đơn × 5 item: 1 lời gọi order-service, 1 lời gọi product-service với 37 id. Request thứ hai gọi lại product-service, tức registry mới cho mỗi request.
  - 235 id khác nhau với maxBatchSize 100: 3 lời gọi 100/100/35.
  - Product-service lỗi, field nullable: vẫn đủ 20 đơn, product = null, 100 lỗi (n = 2 mới ra 10 lỗi). @GraphQlExceptionHandler trong @ControllerAdvice map được lỗi của batch. Với Product! cùng [OrderItem!]!/[Order!]!: data = null.
  - Hai forTypePair cùng value type: IllegalStateException "More than one DataLoader named 'Product'".
  - APQ: query không có hash vẫn chạy; chỉ gửi hash chưa có thì nhận PersistedQueryNotFound; gửi hash kèm query thì được cache.
  - Trusted documents: không có hash hoặc hash lạ đều nhận PersistedQueryNotAllowed; hash đúng kèm query text khác thì chạy operation trong manifest. n = 20 qua (140 điểm). n = 500 trên document đã cache bị chặn với "maximum query complexity exceeded 3500 > 1000", resolver orders không chạy.
  - join() trong resolver, và DataLoader thuộc registry tự giữ: request treo, product-service không nhận lời gọi nào.
  - Bean GraphQlSourceBuilderCustomizer biên dịch được với cả package của Boot 3 và Boot 4. Code mẫu cũ (newMappedDataLoader(fn, id -> id), registerDataLoader) không biên dịch ở cả hai stack.
- Đối chiếu mã nguồn:
  - Execution.createDataLoaderDispatchStrategy: bản 22.4 dùng PerLevel cho AsyncExecutionStrategy; bản 25.0/26.2 dùng PerLevel, chỉ chuyển sang Exhausted khi bật cờ.
  - ExhaustedDataLoaderDispatchStrategy không có ở 24.3, có từ 25.0; enableDataLoaderExhaustedDispatching mang @ExperimentalApi.
  - Phiên bản theo Boot: 3.5.9 dùng Spring for GraphQL 1.4.4 + graphql-java 24.3; Boot 4.0.x và 4.1.0 dùng graphql-java 25.0.
  - Factory tĩnh của DataLoader: deprecated từ 3.0.0, còn ở 4.0.0, bị xoá ở 5.0.0.
  - SerializableGraphQlRequest trả PERSISTED_QUERY_MARKER khi thiếu query mà có extensions.persistedQuery.
  - MaxQuery*Instrumentation tính trong beginExecuteOperation, dùng coerced variables.
- Đã sửa 4 câu trong mục Pitfall:
  1. "kèm 10 lỗi theo path" mâu thuẫn với kịch bản 20 đơn × 5 item. Sửa thành 100 lỗi, mỗi field một lỗi với path riêng.
  2. "Product! thì null lan lên mọi cha non-null, cả data thành null". Sửa thành: null lan tới cha nullable gần nhất; vì items/orders là [OrderItem!]!/[Order!]! nên data = null.
  3. "cache là ConcurrentHashMap" sai với Boot 3.x. Sửa thành: DefaultCacheMap là HashMap không thread-safe ở java-dataloader 3.x–5.x (Boot 3.x), là ConcurrentHashMap từ 6.0 (Boot 4.x).
  4. "DataLoaderRegistry chỉ có register(key, loader)" sai từ java-dataloader 5.0. Sửa thành: đăng ký bằng register(key, loader), từ 5.x có thêm register(loader) cho DataLoader có tên, không có registerDataLoader.
- Số object trong q-microservices.js là 201 cả trước và sau. So với HEAD, chỉ microservices-138 (field a và follow) thay đổi.

