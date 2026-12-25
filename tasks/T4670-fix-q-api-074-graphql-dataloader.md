# T4670 — Sửa api-074 (GraphQL N+1, DataLoader): cùng các lỗi đã sửa ở api-043

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
Owns: `js/data/q-api.js`

## Bối cảnh
Reviewer của T4666 (commit 516a1512) đã sửa api-043. Họ thấy api-074 gần trùng api-043 bản cũ và còn nguyên các lỗi đã sửa ở đó. Chỉ id **api-074**. Lấy api-043 bản hiện tại làm chuẩn để đối chiếu (đọc bằng qtool, không chép nguyên văn).

1. **Annotation bịa:** Spring for GraphQL không có `@DataLoader` (ở code dòng khoảng 16 và ở Senior tip). Dùng API thật: `BatchLoaderRegistry` (`forTypePair(...).registerMappedBatchLoader`/`registerBatchLoader`), tham số `DataLoader` trong `@SchemaMapping`, hoặc `@BatchMapping`.
2. **Cơ chế batching sai:** "gom key trong cùng tick event-loop / microtask" là mô hình của DataLoader bên JavaScript. graphql-java dispatch DataLoader theo từng level của query (ở Tóm tắt, mục Batching, Trả lời mẫu).
3. **Bảng "khi nào DataLoader không đủ":**
   - "nested list ... key không phẳng": DataLoader vẫn batch được ở mỗi level. Cái khó thật là phân trang hoặc giới hạn theo từng cha (ROW_NUMBER/LATERAL).
   - Authorization: kiểm quyền ở resolver (`@PreAuthorize`), không dùng `@defer` cho field nhạy cảm.
   - Argument động: sửa cho đúng cách batch theo (key, args).
4. **@defer/@stream:**
   - Đây là RFC (incremental delivery), chưa vào GraphQL spec chính thức. graphql-java hỗ trợ dạng experimental (kiểm phiên bản).
   - Cú pháp: `@defer` đặt trên fragment (inline fragment hoặc fragment spread), không đặt trên field.
   - Câu "Spring GraphQL 1.2+ hỗ trợ @defer qua DeferredResult/Flux": chỉ giữ nếu kiểm chứng được bằng tài liệu chính thức, nếu không thì bỏ.
5. **Số liệu và từ:**
   - 10 users → 10 accounts → 100 transactions → 100 merchants. Mỗi item cha một query: 1 + 10 + 10 + 100 = 121 query, không phải 221. Kiểm lại cách đếm và sửa cho nhất quán ở Ví dụ và Trả lời mẫu.
   - Batch endpoint REST không gọi là gRPC.
6. Trả lời mẫu 150–220 từ, khớp phần đã sửa.

## Việc cần làm
1. Đọc `node scripts/qtool.js show js/data/q-api.js api-074 api-043`. KHÔNG đọc cả file.
2. Kiểm API bằng javadoc hoặc mã nguồn của spring-graphql 1.3+/2.x và graphql-java 22+: tải jar từ Maven Central vào thư mục tạm, dùng javap.
3. Sửa đúng các điểm trên. Không xoá mục, không đổi id/q. Chú ý: trường `a` của nhiều id trong q-api.js là chuỗi JSON nháy kép, nên dùng `@@ fix <id> raw` của qtool (xem notes T4645/T4666).

## Luật
- Chỉ sửa `js/data/q-api.js`, chỉ api-074, ghi bằng `node scripts/qtool.js apply`. Số object trước và sau phải bằng nhau.
- Không backtick, không `${`; tiếng Việt có dấu.
- KHÔNG git commit/push/stash/checkout/restore/reset/clean.

## Nghiệm thu
`node --check js/data/q-api.js`; `node scripts/qtool.js check js/data/q-api.js api-074`; `node scripts/validate.js` → `OK — không có lỗi.` (lỗi ở file người khác thì ghi lại); `node scripts/check-owned.js tasks/T4670-fix-q-api-074-graphql-dataloader.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `điểm | lỗi | đã sửa | nguồn kiểm chứng`.

## Notes

Writer (Claude) sửa api-074 trong js/data/q-api.js bằng `qtool apply` (`@@ fix api-074 raw`), chỉ đổi trường `a` và mảng `follow`. id, q, level và tags giữ nguyên, không bỏ mục `###` nào, chỉ thêm mục "### Code cho argument động và giới hạn theo từng cha". Số object 102 trước và 102 sau. Độ dài `a` 5617 → 10729 ký tự, Trả lời mẫu 196 từ.

api-074 đi theo góc riêng, không chép api-043. api-043 dùng `forTypePair` + `@SchemaMapping`, ví dụ filter riêng từng user + gRPC. api-074 gồm:
- `@BatchMapping(maxBatchSize = 500)` và giới hạn của nó (không nhận `@Argument`).
- Key ghép `TxKey(accountId, limit)` đăng ký qua `BatchLoaderRegistry.forName`.
- SQL `CROSS JOIN LATERAL ... LIMIT`.
- Số đo batching khi dùng `@defer`, ghi theo từng bản graphql-java.
- APQ khác allowlist.
- `FieldComplexityCalculator` nhân theo limit.
- Observation `graphql.dataloader`.

Follow mới: phân trang cursor theo từng cha; vì sao `@defer` làm mất batching. Câu complexity analysis giữ nguyên.

| điểm | lỗi | đã sửa | nguồn kiểm chứng |
|---|---|---|---|
| 1. Annotation | `@DataLoader` bịa, nằm ở code, Senior tip và follow | Code dùng `@BatchMapping(maxBatchSize = 500)` trả `Map<User, Address>`. Phần argument động dùng `BatchLoaderRegistry.forName("txLoader").registerMappedBatchLoader` và tham số `DataLoader` trong `@SchemaMapping` (tìm theo tên tham số, cần `-parameters`). Tip và follow đã bỏ `@DataLoader` | Mã nguồn spring-graphql 1.3.7/2.1.1 (BatchMapping.maxBatchSize @since 1.1, AnnotatedControllerConfigurer đặt tên loader bằng `FieldCoordinates.toString()` = "User.address", BatchLoaderHandlerMethod, DataLoaderMethodArgumentResolver). Reviewer trích nguyên 2 đoạn Java trong `a`, biên dịch và chạy trên Boot 3.4 (spring-graphql 1.3.7, graphql-java 22.4) và Boot 4.2 (2.1.1, 26.2): 10 user → 1 lần gọi repo; 1200 user → 3 batch 500/500/200; user thiếu → null |
| 2. Cơ chế batching | Mô tả gom key "theo tick event-loop/microtask" của JS | Ghi lại: graphql-java dispatch theo level (PerLevelDataLoaderDispatchStrategy). Ghi chú bản 25+ có chế độ experimental exhausted dispatching gần giống kiểu JS, phải tự bật | Execution.createDataLoaderDispatchStrategy (22.4, 26.2); DataLoaderDispatchingContextKeys (javadoc: "mimics the JS event loop based one"); `GraphQLUnusualConfiguration.enableDataLoaderExhaustedDispatching` có `@ExperimentalApi`, chỉ có từ 25.0 (24.3 chưa có) |
| 3. Bảng "không đủ" | "Nested list key không phẳng"; auth bằng `@defer`; "mỗi user args khác nhau"; circular gây deadlock, maxDepth directive | Nested list: vẫn batch mỗi level, cái khó là giới hạn theo từng cha (`LATERAL`/`ROW_NUMBER`, cursor nằm trong key). Auth: `@PreAuthorize` ở resolver/service, field nullable trả null + FORBIDDEN. Argument: alias khác argument thì key phải chứa argument. Query sâu: chặn bằng MaxQueryDepth/MaxQueryComplexityInstrumentation | Reviewer chạy trên Spring: loader cũ key theo accountId + key context → alias limit 3/10 đều ra 3/3. Key `TxKey` → 3/10/10 (default) với 2 lần gọi repo. SecurityExceptionResolverUtils (UNAUTHORIZED/FORBIDDEN) |
| 4. `@defer`/`@stream` | Đặt `@defer` trên field; ghi "Spring GraphQL 1.2+ qua DeferredResult/Flux" | Ghi là RFC, chưa vào spec. `@defer` đặt trên fragment, `@stream` trên field list. graphql-java: `@defer` experimental từ v22 (`ExperimentalApi.ENABLE_INCREMENTAL_SUPPORT`), `@stream` chưa có tới 26.x. Spring for GraphQL tới 2.1 chưa có transport incremental, nên bỏ câu "1.2+". Số đo: defer trong từng phần tử → khoảng 20 batch cỡ 1 thay vì 2 batch cỡ 10; fragment bọc cả list → 25+ ra 1 batch 10 merchant, 22–24 ra 10 batch. **Reviewer sửa:** "bản September 2025 chưa có" → "tới bản September 2026 vẫn chưa có" | spec.graphql.org: September2025, September2026 (phát hành 12/11/2026) và draft đều không có defer/stream. Directives.DeferDirective (FRAGMENT_SPREAD, INLINE_FRAGMENT); StreamedCall "Not implemented yet" (26.2); 21.5 chưa có cờ incremental. spring-graphql 1.3.7/2.0.8/2.1.1 không có chỗ nào nhắc incremental. Reviewer chạy lại với graphql-java 22.4/23.1/24.3/25.2/26.2, loader sync và async: kết quả khớp các số trên |
| 5. Số liệu | 221 query; batch endpoint REST bị gọi là gRPC | 1 + 10 + 10 + 100 = 121 → 4 → 3 query, p99 2,3 s → 380 ms → 95 ms, khớp ở Ví dụ và Trả lời mẫu. Ghi `POST /merchants/batch` (REST) tách khỏi batch RPC của gRPC. Complexity 440 điểm / bị từ chối với "maximum query complexity exceeded 32000 > 1000" | Reviewer chạy MaxQueryComplexityInstrumentation(1000, calculator) trên 22.4 và 26.2: 32000 > 1000, 0 resolver chạy; argument có cả default của schema (dashboard 440). Boot 3.5/4.2 truyền mọi bean `Instrumentation` vào GraphQlSource (javap GraphQlAutoConfiguration) |
| 6. Trả lời mẫu + Senior tip | Lỗi tick event-loop, gRPC, `@DataLoader` | 196 từ, khớp các phần đã sửa. Tip: `graphql.dataloader` / `graphql.loader.name` / `graphql.loader.size` (Spring for GraphQL 1.4+, Boot 3.5+), ORA-01795 | Mã nguồn GraphQlObservationDocumentation.DATA_LOADER @since 1.4.0; `loader.size` là high-cardinality, bằng số key của batch (DataLoaderHelper 6.0.0); BOM Boot 3.5.9 → spring-graphql 1.4.4 |

Reviewer đối kháng: kiểm SHA1 các jar với Maven Central rồi tự kiểm lại từng khẳng định như bảng trên. Tìm được 1 lỗi và đã sửa (dòng 4). Render bằng browser-shim: 6 code block, bảng 5 dòng, không lẫn ký tự CJK, không backtick, không `${`. index-light không cần build lại vì chỉ dùng id/topic/level.

