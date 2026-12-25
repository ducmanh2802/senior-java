# T4645 — Rà soát chất lượng 10 câu hỏi trong q-api.js (chủ đề api)

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
Owns: `js/data/q-api.js`
Audit-ids: api-031 api-032 api-033 api-034 api-035 api-036 api-037 api-038 api-039 api-040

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
`node --check js/data/q-api.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4645-audit-q-api-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Rà soát 10 câu api-031..api-040 trong js/data/q-api.js, gồm lượt writer (Claude) và lượt reviewer đối kháng (Claude).

**Cách sửa.** Mọi sửa đổi đều chạy qua `node scripts/qtool.js apply` với `@@ fix <id> raw`. Trường `a` của các id này là chuỗi JSON nháy kép, không phải template literal, nên `@@ fix` thường (không raw) sẽ làm hỏng file. Số object là 102 trước và 102 sau, thứ tự id giữ nguyên. So với `git show HEAD`, chỉ trường `a` của 10 id này thay đổi.

**Kết quả sau khi sửa.** Mọi id đều có:
- **Tóm tắt:**;
- ### Ví dụ đời thực;
- đúng một ### Trả lời mẫu khi phỏng vấn, dài 182–216 từ (đếm thật bằng cách tách theo khoảng trắng);
- > Senior tip:;
- follow.

Không còn heading trùng, không còn mục "Trả lời miệng 1 phút", không có `+- `, không có chữ CJK. Mọi ~~~seq đều khai báo đủ actor và mỗi bước không quá 60 ký tự. Danh sách đánh số không còn bị code block cắt ngang. So với HEAD: api-032/036/037/038 trước đó có hai heading Trả lời mẫu kèm mục "Trả lời miệng 1 phút", phần trả lời chỉ 128–140 từ; api-039 có 116 từ, api-040 có 111 từ.

**Writer đã kiểm chứng:**
- RFC 9745: Deprecation là kiểu Date, dạng @timestamp, có link relation `deprecation`.
- RFC 9110: If-Match bắt buộc so sánh strong.
- redis.io: HMSET deprecated từ 4.0; SETNX không deprecated.
- JEP 517: HTTP/3 có từ JDK 26 và phải bật tường minh.
- Tài liệu Spring Boot 3.4 và 4.2: thứ tự tự chọn client cho RestClient.
- HTTPCLIENT-2286: API classic của Apache HttpClient 5 chỉ dùng HTTP/1.1.
- Istio 1.24: ambient mode GA.
- Spring HATEOAS: có `Link.of(...).withRel(String)`.
- Đọc mã nguồn HPACK encoder của JDK và chạy probe trên JDK 17.
- Tính lại byte protobuf: `08 96 01 12 03 56 4E 44` là 8 byte, JSON tương ứng 31 byte.

**Reviewer kiểm lại:**
- Javadoc `@implNote` của Encoder ở JDK 17 và ở openjdk master đều ghi "does not use dynamic table". Hàm `header()` không bao giờ gọi literalWithIndexing.
- Probe riêng trên JDK 17 (token base64url ngẫu nhiên 500 ký tự): 402–403 byte ở mỗi request, `:method GET` 1 byte. Kết quả khớp "khoảng 395 byte"; con số chính xác phụ thuộc ký tự của token.
- docs.spring.io (bản 4.2.0): thứ tự Apache HttpClient, Jetty, Reactor Netty, JDK HttpClient, HttpURLConnection.
- JEP 517: opt-in bằng `Version.HTTP_3`, không có HTTP/3 thì tự hạ về HTTP/2 hoặc HTTP/1.1; protocol mặc định không đổi.
- RFC 9110 §15.5.10 (409) và §13.2.2 (thứ tự đánh giá precondition, If-Match sai thì trả 412), đối chiếu trên bản .txt.
- Tính lại `@1740787200` = 2025-03-01T00:00:00Z; ngày 01/03/2026 là Chủ nhật.
- Đọc lại logic script Lua token bucket: `tonumber(false)` trả về nil; nhánh từ chối không ghi state.
- Redis: INCR giữ nguyên TTL; `SET NX EX` có từ 2.6.12.

**Bảng sửa:**

| id | lỗi | đã sửa |
|---|---|---|
| api-031 | Gộp "RestClient / WebClient (dùng Reactor Netty), cũng hỗ trợ HTTP/2". Sai vì RestClient chạy trên ClientHttpRequestFactory: Boot ưu tiên Apache HttpClient 5, mà API classic chỉ HTTP/1.1; Reactor Netty mặc định cũng chỉ HTTP/1.1. "Kiểm tra ALPN bằng HttpClient.newBuilder().version(...)" sai, vì hàm này chỉ đặt protocol ưu tiên. "HTTP/2 có connection timeout và stream timeout" sai, vì giao thức không định nghĩa timeout. Gọi HPACK bomb là biến thể CRIME/BREACH. Ghi "đến Java 21 chưa có HTTP/3" mà không nhắc JDK 26. Ví dụ HPACK ngầm áp cho Java client. Ví dụ đời thực tự mâu thuẫn và đổ p99 cho HOL blocking. | Tách thành hai mục. RestClient: thứ tự chọn client theo Boot 3.4+/4.x; Apache HC5 classic chỉ HTTP/1.1; muốn h2 thì dùng JdkClientHttpRequestFactory. WebClient: phải bật HttpProtocol.H2. Kiểm tra protocol bằng HttpResponse.version(). Phân biệt connectTimeout với HttpRequest.Builder.timeout(...). HPACK được thiết kế để tránh CRIME; rủi ro thật là HPACK bomb, phòng bằng SETTINGS_MAX_HEADER_LIST_SIZE. JDK 26 có HTTP/3 (JEP 517), bật bằng version(HTTP_3), không được thì tự lùi về h2/h1.1. Thêm mục "Lưu ý với Java" kèm số đo thật. Ví dụ đời thực: proxy chỉ bật HTTP/1.1 nên client lùi về h1.1, p99 tăng vì liên tục mở connection mới. Trả lời mẫu 208 từ, giữ nguyên. Reviewer: không lỗi thêm. |
| api-032 | Hai heading Trả lời mẫu, thêm mục "Trả lời miệng 1 phút" trùng; Trả lời mẫu chỉ 134 từ. Ghi "mỗi field = (field_number << 3) \| wire_type", thực ra đó là tag. Câu varint sai. "Nhỏ hơn JSON 3–10 lần": con số gốc là so với XML. "Downstream hết thời gian → CANCELLED" sai. Ví dụ wire ghi tổng 9 byte và JSON 33 byte. Ví dụ đời thực ghi "đọc giá trị sai kiểu". | Gộp thành một Trả lời mẫu 214 từ. Tag = (field_number << 3) \| wire_type, sau đó là giá trị. Varint: mỗi byte 7 bit dữ liệu, MSB là continuation bit. Đổi thành "nhỏ hơn JSON vài lần". Hết deadline thì bên gọi nhận DEADLINE_EXCEEDED và Context phía server bị cancel; client chủ động huỷ thì nhận CANCELLED. Wire: 8 byte, JSON 31 byte. Ví dụ đời thực đổi thành "service cũ vẫn hiểu số 5 là discount nên đọc nhầm giá trị của trường khác". Reviewer: không lỗi thêm. |
| api-033 | Writer: Tóm tắt và mục Redis mô tả SETNX như "set-if-not-exists kèm TTL". SETNX rồi EXPIRE là hai lệnh, crash giữa chừng để lại key không TTL. Reviewer: Ví dụ đời thực có đơn trùng từ khoảng 1.200 xuống dưới 5 mỗi ngày nhưng ghi tải CS liên quan đơn trùng "giảm ~90%" (số liệu tự mâu thuẫn). | Writer: dùng `SET key value NX EX 86400`, một lệnh nguyên tử. Reviewer: sửa thành "giảm hơn 99%". |
| api-034 | Writer: ví dụ không xử lý trường hợp thiếu If-Match; câu UPDATE không tăng version; không phân biệt 404; "oversell do race" mâu thuẫn với lost update = 0; pitfall weak ETag sai cơ chế. Reviewer: Tóm tắt nói 409 "không phải lệch phiên bản", trái RFC 9110 §15.5.10 (chính RFC lấy xung đột phiên bản trong nội dung PUT làm ví dụ cho 409). | Writer: thêm 428 Precondition Required (RFC 6585); `version = version + 1`; sku không tồn tại thì trả 404; bỏ "do race"; viết lại pitfall theo RFC 9110 (If-Match so sánh strong, weak không bao giờ khớp nên trả 412; server so lỏng thì lost update). Reviewer: Tóm tắt thành "không phải do header điều kiện như If-Match không thỏa"; thêm câu lưu ý: phiên bản nằm trong body thì RFC lấy ví dụ 409; If-Match/If-Unmodified-Since sai thì RFC bắt trả 412 (§13.2.2). |
| api-035 | Sơ đồ seq không có trạng thái xử lý. Crash sau khi lưu mà chưa đẩy queue thì lần retry bị dedup bỏ qua và event mất hẳn. Ví dụ "lệch thứ tự" thực ra là đúng thứ tự (B mới đến sau A cũ). Có từ lai "queue absorb burst". "So sánh chữ ký bằng ==" sai, vì == trên String chỉ so tham chiếu. | Thêm status RECEIVED/PROCESSED, enqueue event_id, Worker đánh dấu PROCESSED, job định kỳ đẩy lại event còn RECEIVED. Đổi ví dụ thành "A cũ, giao lỗi rồi được gửi lại, đến sau B mới". Viết lại thành "hấp thụ đợt tăng đột biến". Ghi rõ String.equals/Arrays.equals dừng sớm nên lộ thông tin qua thời gian (timing attack); dùng MessageDigest.isEqual. Reviewer: không lỗi thêm. |
| api-036 | Hai heading Trả lời mẫu và mục "Trả lời miệng 1 phút" trùng; 135 từ. TTL = window_size × 2 sai với token bucket. Bảng ghi fixed window và sliding log "Không" có burst. "INCR + EXPIRE race giữa instance" sai cơ chế. HMSET deprecated. Billing dùng sliding window counter (chỉ xấp xỉ). "SET key value EX NX" sai ý. Pitfall hash tag sai: token bucket chỉ một key nên không bị CROSSSLOT; tag chung {user} dồn mọi key vào một slot. Ví dụ không giải thích được chi phí SMS. | Gộp một Trả lời mẫu 216 từ. TTL ≈ 2 × capacity/refill_rate. Sửa cột burst (fixed: tới 2× ở biên). Lỗi đúng là crash giữa hai lệnh để lại key không TTL. Dùng HSET nhiều field (Redis 4.0+). Billing dùng sliding window log. `SET key 0 EX 60 NX` rồi INCR (INCR giữ TTL). Gắn hash tag theo từng user. Viết lại pitfall TTL. Ví dụ thêm việc xoay vòng số điện thoại, giải thích vì sao cần giới hạn theo IP/thiết bị. Reviewer: không lỗi thêm. |
| api-037 | Writer: hai heading Trả lời mẫu và mục "Trả lời miệng 1 phút"; 128 từ. "max-age: TTL ở client" sai. Bước stale-if-error ghi "5xx" và "cache nếu 2xx". Lấy "version number" làm ví dụ weak ETag. Pitfall weak ETag sai. "max-age=1y" không hợp lệ. Reviewer: bước 4 tên "Cache miss" nhưng lại trả bản stale (miss thật thì không có bản nào). | Writer: một Trả lời mẫu 195 từ. max-age áp cho mọi cache khi không có s-maxage; s-maxage ghi đè max-age cho shared cache. Liệt kê lỗi 500/502/503/504 theo RFC 5861. Version tăng mỗi lần ghi vẫn làm strong ETag được. Viết lại pitfall theo RFC 9110. Đổi thành max-age=31536000. Reviewer: đổi thành "Cache miss hoặc bản cache đã quá cửa sổ stale-while-revalidate"; miss thật thì lỗi đi thẳng về client. |
| api-038 | Hai heading Trả lời mẫu và mục "Trả lời miệng 1 phút"; 140 từ, có lỗi chữ "một service chẳng". "Spring Cloud Gateway (reactive)" thiếu bản Server MVC. Phần overhead của mesh không nhắc ambient mode. | Một Trả lời mẫu 211 từ. Thêm Server MVC (servlet, từ Spring Cloud 2023.0). Thêm Istio ambient (GA từ 1.24): ztunnel lo mTLS L4, waypoint lo L7. Reviewer: không lỗi thêm. |
| api-039 | Writer: Tóm tắt nói "khám phá API mà không cần documentation". "gRPC reflection/cần schema registry" diễn đạt sai. Ví dụ JSON có "method" trong link HAL. Trả lời mẫu 116 từ, ghi "payload to 30%". Reviewer: payload tăng 25% do _links nhưng bỏ _links lại "giảm 25%" (đúng ra khoảng 20%). | Writer: vẫn cần tài liệu về ý nghĩa rel và media type. Sửa thành "gRPC dùng proto chung, có server reflection hoặc schema registry". Ghi chú link HAL không có method; muốn mô tả hành động thì dùng HAL-FORMS (_templates) hoặc Siren (actions). Trả lời mẫu viết lại 211 từ, ghi 10–30%. Reviewer: "giảm khoảng 20%" ở Ví dụ đời thực và Trả lời mẫu (212 từ). |
| api-040 | Tóm tắt ghi "media type versioning cho GraphQL". Header versioning được coi là "cache key tự nhiên", trong khi phải có Vary: Accept. Media type param gắn "GraphQL persisted query". Dùng `Deprecation: true`. Ghi "Sat, 01 Mar 2026", nhưng hôm đó là Chủ nhật. Code block cắt ngang bước Measure. Trả lời mẫu 111 từ. | GraphQL tiến hoá schema: thêm field, `@deprecated`, đo field còn dùng qua persisted query. Ghi rõ cần Vary: Accept. Media type param chuyển sang "API đã dùng content negotiation". `Deprecation: @1740787200` theo RFC 9745. Sửa thành "Sun, 01 Mar 2026". Gộp bước Measure thành một dòng. Trả lời mẫu 215 từ. Reviewer: không lỗi thêm. |

**Gate:**
- `node --check js/data/q-api.js`: OK.
- `node scripts/build-light-index.js`: đã ghi lại index-light.js.
- `node scripts/qtool.js check js/data/q-api.js api-031..api-040`: OK.
- `node scripts/check-owned.js tasks/T4645-audit-q-api-1.md`: check-owned: OK.
- `node scripts/validate.js`: chỉ còn 2 lỗi ở q-microservices.js (microservices-200 có chữ Hán), không thuộc file này.

