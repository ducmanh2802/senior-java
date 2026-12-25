# T4668 — Rà soát chất lượng 10 câu hỏi trong q-api.js (chủ đề api)

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
Owns: `js/data/q-api.js`
Audit-ids: api-051 api-052 api-053 api-054 api-055 api-056 api-057 api-058 api-059 api-060

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-api.js <id>...`. KHÔNG đọc cả file.
2. Với MỖI câu kiểm tra:
   - Đúng kỹ thuật Java 17/21, Spring Boot 3.x/4.x, Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành: không bịa API/flag/giá trị mặc định, đúng cơ chế, số liệu hợp lý, không nói đã lỗi thời.
   - Markup đúng AGENTS.md mục 5 (không backtick, không `${`, ~~~ khối đóng mở đủ, ~~~seq/~~~flow đúng cú pháp).
   - Không lẫn chữ Trung/Nhật/Hàn hay từ nước ngoài lạc vào.
   - Đủ các phần theo mục 6: **Tóm tắt:**, ### Ví dụ đời thực, ### Trả lời mẫu khi phỏng vấn, > Senior tip:, follow.
   - Mỗi id phải có `### Trả lời mẫu khi phỏng vấn` dài **150–220 từ** (đếm thật); thiếu hoặc dưới 100 từ thì **thêm/viết lại** (giọng nói tự nhiên của ứng viên Senior).
   - Không có mục trùng lặp (ví dụ hai heading "Cơ chế" / hai "### Ví dụ đời thực"): gộp lại; không còn từ rác/chữ vô nghĩa, không còn dấu đầu dòng hỏng kiểu `+- ` (đổi thành `- `).
   - Mọi ~~~seq phải khai báo đủ actor ở dòng `actors:` (mọi tên xuất hiện trong mũi tên đều phải có trong danh sách).
3. **Chỉ sửa chỗ SAI/THIẾU.** Không viết lại cho hay hơn, không kéo dài cho đủ chữ, không xoá mục, không đổi id. Không chắc thì viết ở mức nguyên lý, bỏ chi tiết bịa. Số object trước/sau phải bằng nhau.

## Luật
- Đọc AGENTS.md (mục 4–6). Chỉ sửa file Owns, và chỉ các id trong Audit-ids (qtool `apply` với `@@ fix` an toàn nhất).
- Ngoại lệ cho luật "chỉ thêm": task rà soát được sửa nội dung có sẵn.
- Không commit.

## Nghiệm thu
`node --check js/data/q-api.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4668-audit-q-api-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Rà soát 10 id api-051..api-060 trong js/data/q-api.js. Writer làm trước, reviewer đối kháng (Claude) rà lại và sửa thêm. Số object trước/sau: 102/102. Chỉ field a của api-055..api-060 thay đổi, và chỉ sửa qua qtool apply (@@ fix). Reviewer sửa thêm 14 chỗ ở api-055, api-056, api-059.

Đã đối chiếu tài liệu chính thức:
- RateLimit draft-08 (t = số giây tới khi reset), draft-11 (23/05/2026: item là String, r/t, t = effective window) và draft-12 (20/11/2026: Token hoặc String, a/w/c/pk). Retry-After được ưu tiên; RateLimit trên response từ cache thì bỏ qua; có problem type quota-exceeded và violated-policies.
- GraphQL over HTTP: mutation qua GET thì MUST trả 4xx, SHOULD dùng 405; lỗi request trả 4xx/5xx.
- Spring for GraphQL: BatchLoaderRegistry.forName và registerMappedBatchLoader (Set<K>, Mono<Map<K,V>>); DataLoader được đăng ký theo từng request.
- Spring Boot 4.2.0: có spring.graphql.graphiql.enabled và spring.graphql.schema.introspection.enabled.
- S3: object tối đa 48,8 TiB (công bố 50 TB ngày 02/12/2025); part 5 MiB–5 GiB; tối đa 10.000 part.

Số từ mục Trả lời mẫu (đếm thật): 051:162, 052:160, 053:168, 054:165, 055:179, 056:175, 057:161, 058:161, 059:153, 060:164. Không có heading trùng, chữ CJK, bullet "+- " hay backtick. Số khối ~~~ chẵn; các ~~~seq khai báo đủ actors.

| id | lỗi | đã sửa |
|---|---|---|
| api-051 | không lỗi (nullable khác nhau giữa 3.0 và 3.1; enum mở rộng làm SDK crash; additionalProperties; contract test và diff đều đúng) | — |
| api-052 | không lỗi | — |
| api-053 | không lỗi | — |
| api-054 | không lỗi | — |
| api-055 | Writer: (1) catch xoá bản ghi idempotency vô điều kiện, nên retry có thể chuyển tiền lần 2; (2) bảng ghi 408/429 là "chưa phải lỗi của bạn" và luôn có Retry-After; (3) 3,7% giao dịch trùng (~300/ngày) lớn hơn số timeout 96/ngày; (4) seq thiếu bước ghi DONE. Reviewer: (5) Tóm tắt và Trả lời mẫu xếp 503/429 vào nhóm "không biết server đã xử lý chưa", trái với bảng; (6) comment code client: 4xx đều không retry, trái với bảng (408, 409 của tầng idempotency phải retry) | (1) Gói transfer và finish trong một TransactionTemplate.execute; catch chỉ gọi deleteIfInProgress; (2) sửa dòng bảng; (3) đổi thành 0,4% (~30/ngày); (4) thêm dòng seq ghi DONE cùng tx; (5) tách nhóm: timeout, mất kết nối, 502/504 là "không biết"; 503, 429 là server tạm từ chối; (6) comment đổi thành "timeout, 408, 409 (key đang xử lý), 429, 502/503/504" và "4xx còn lại" |
| api-056 | Writer: (1) join() trong @SchemaMapping, tự dựng DataLoaderFactory/Registry; (2) pitfall mutation qua GET sai ý. Reviewer: (3) "client không gửi SQL tùy ý"; (4) Error model ghi "luôn 200", trái với pitfall; pitfall ghi "lỗi mạng"; (5) dòng forName trong comment không biên dịch được (ids là Set<Object>); khóa Long lệch với id "A1"; (6) Tóm tắt ghi "không cache được"; bảng ghi "Phải dùng REST riêng" | (1) Trả CompletableFuture; đăng ký bằng BatchLoaderRegistry.forName, Spring đăng ký DataLoader theo từng request; (2) nêu rủi ro cache/prefetch/CSRF; spec yêu cầu 4xx (khuyến nghị 405); (3) đổi thành "query tùy ý"; (4) lỗi resolver trả 2xx kèm errors, lỗi request trả 4xx/5xx theo GraphQL over HTTP; pitfall đổi thành "lỗi hệ thống (DB timeout) với lỗi nghiệp vụ"; (5) thêm type witness registry.<String, List<Order>>forName, đổi khóa DataLoader sang String (đã biên dịch với stub trên JDK 17); (6) "mặc định không cache được"; "Không có trong spec lõi, thường tách REST riêng" |
| api-057 | Writer: (1) chuỗi Java ""peruser";q=" vỡ cú pháp; comment sai về partition key/tên policy, token bucket/fixed window, resetAt; (2) gọi "peruser" là partition; (3) bảng ghi X-RateLimit-Remaining "giây/ms/timestamp"; (4) thiếu ghi chú draft-12. Reviewer: đã đối chiếu draft-08/11/12, khớp | (1) Sửa chuỗi thành \"peruser\" và sửa comment; (2) đổi thành "policy tên peruser"; (3) sửa ô bẫy; (4) ghi rõ draft-12 (11/2026) đổi r/t thành a/w, thêm c, cho phép tên policy dạng token |
| api-058 | Writer: (1) fencing chỉ so worker_id và lease_until, không chặn được trường hợp chính worker đó claim lại ở attempt sau; (2) OOM 12 lần/tuần không thể kẹt 36 job/ngày. Reviewer: không còn lỗi | (1) Dùng attempt làm fencing token trong finishWithOutbox và failOrRetryIfOwner; (2) đổi thành 12 lần/ngày, 1% job (12 job/ngày), 60 job rác; Trả lời mẫu sửa thành 1% |
| api-059 | Writer: (1) "S3 tối đa 5 TB" đã lỗi thời; (2) complete() nhận key từ client; (3) ví dụ tus thiếu Tus-Resumable và Cache-Control: no-store; (4) ghi CORS chặn cả app native; (5) Trả lời mẫu ghi "gọi HEAD"; Senior tip dùng part 1 MiB, dưới mức tối thiểu 5 MiB. Reviewer: (6) "Upload-Metadata là key-value đã base64"; (7) "PDF chứa macro" | (1) 48,8 TiB (AWS công bố 50 TB từ 12/2025); (2) tra key phía server theo uploadId và chủ sở hữu; (3) bổ sung header bắt buộc; (4) chỉ web/WebView chịu CORS; (5) hỏi API (server gọi ListParts); part 5 MiB ~410 request; (6) chỉ value mã hoá base64, key để nguyên; (7) đổi thành "PDF chứa JavaScript độc hại" |
| api-060 | Writer: (1) "tự nối lại" chỉ đúng khi dùng EventSource; (2) mỗi phần tử Flux là "một token"; (3) bảng Authorization sai cho SSE qua fetch và WebSocket trên trình duyệt; (4) khẳng định nhà cung cấp chắc chắn ngừng sinh token; (5) usage OpenAI thiếu Responses API; (6) Ví dụ ghi "token bị bỏ giảm" (ngược nghĩa). Reviewer: không còn lỗi | (1) thêm "(khi dùng EventSource)"; (2) đổi thành mảnh text (delta); (3) sửa bảng; (4) nói rõ tài liệu không cam kết, kiểm chứng bằng billing; (5) thêm response.completed; (6) đổi thành "số token output trung bình mỗi request" |

