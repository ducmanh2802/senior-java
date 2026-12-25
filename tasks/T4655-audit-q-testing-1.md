# T4655 — Rà soát chất lượng 10 câu hỏi trong q-soft.js (chủ đề testing)

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
Owns: `js/data/q-soft.js`
Audit-ids: testing-057 testing-058 testing-059 testing-060 testing-061 testing-062 testing-063 testing-064 testing-065 testing-066

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-soft.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-soft.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4655-audit-q-testing-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Rà soát 10 câu testing-057..066 trong js/data/q-soft.js, sửa qua qtool apply @@ fix. Số object trước/sau: 254 → 254. Không đổi id, không xoá mục. Trả lời mẫu của cả 10 câu nằm trong 150–220 từ (163, 181, 168, 152, 175, 166, 185, 157, 175, 173).
Writer sửa 10 câu. Reviewer đối kháng sửa thêm 13 lỗi ở 8 câu.
Cách kiểm chứng:
- javap trên spring-test/spring-web 7.0.10, json-path 2.10.0, AssertJ 3.27.7.
- Mô phỏng Java 17 cho vị trí đặt barrier khi dùng khóa optimistic/pessimistic.
- Biên dịch và chạy đoạn JsonPath + hasPath.
- Đối chiếu Spring Boot 4.0 Migration Guide, Spring Boot reference (testing) và H2 commands.

| id | lỗi | đã sửa |
|---|---|---|
| testing-057 | (writer) Test MockRestServiceServer tên ..._parses_201 nhưng withSuccess trả 200. Ví dụ đời thực cho retry sau HTTP 429 gây trừ tiền hai lần (429 là request bị từ chối, chưa xử lý). "37 khách bị trừ hai lần, phải hoàn 12 giao dịch" lệch số. (reviewer) Ví dụ đời thực nói MockRestServiceServer kiểm được timeout và bắt được lỗi "timeout 30s thay vì 3s". Sai, vì nó thay request factory của RestTemplate nên timeout cấu hình thật không chạy. Bảng gợi ý MockRestServiceServer cho cả WebClient. Pitfall "mockStatic để thay RestTemplate" sai, vì method của RestTemplate không phải static. | Đổi tên test thành ..._parses_200. Nguyên nhân đổi thành read timeout (cổng đã trừ tiền nhưng phản hồi về chậm), hoàn cả 37 giao dịch trùng. Tách test: MockRestServiceServer cho header/429/5xx/parse lỗi, WireMock cho timeout. Ghi rõ MockRestServiceServer chỉ dùng cho RestTemplate/RestClient. Pitfall đổi thành mockStatic cho Instant.now và mockConstruction cho new RestTemplate(). |
| testing-058 | (writer) Ghi "jsonb nén", sai: jsonb là dạng nhị phân đã phân tách, không nén. Ví dụ đời thực nói H2 không có ngữ nghĩa SKIP LOCKED, sai: H2 2.x có cú pháp FOR UPDATE SKIP LOCKED. Câu chuyện tự mâu thuẫn: hệ thống đã dùng SKIP LOCKED mà bước sửa lại là "đặt FOR UPDATE SKIP LOCKED". (reviewer) Hai dòng bảng "sequence" ngụ ý test trên H2 không thấy gap sau rollback. Sai: tài liệu H2 ghi giá trị sequence đã cấp không được dùng lại kể cả khi rollback. Gợi ý "kiểm tra EXPLAIN dùng GIN" trên bảng 2 row sẽ fail vì planner chọn Seq Scan. | Sửa mô tả jsonb. Đổi thành "ngữ nghĩa khóa của H2 khác PostgreSQL". Nguyên nhân gốc đổi thành method lấy job thiếu @Transactional: SELECT ... FOR UPDATE SKIP LOCKED chạy auto-commit nên khóa nhả ngay. Cách sửa: gộp SELECT + UPDATE vào một transaction, giữ phần thêm index. Dòng sequence ghi rõ H2 cũng có gap, không assert id liên tiếp; lý do cần DB thật là kiểm chứng sequence do migration PostgreSQL tạo. Thêm SET LOCAL enable_seqscan = off cho kiểm tra EXPLAIN. |
| testing-059 | (writer) Timeline lost update ghi "kho âm", trong khi thực tế hai bên cùng ghi 0 (bán 2 đơn cho 1 sản phẩm). Ví dụ đời thực tả kết quả tái hiện là "một bên OptimisticLockingFailureException" trong khi entity chưa có @Version. Trả lời mẫu chỉ 144 từ. (reviewer) Bản sửa có SELECT ... FOR UPDATE nhưng test barrier đặt sau câu đọc. Khi đó thread thứ hai bị khóa hàng chặn ở câu đọc, không tới được barrier, và cả hai thất bại khi barrier hết hạn. Điều này mâu thuẫn với "test race 1,2 giây, ổn định 100 lần". Mô phỏng Java 17: barrier sau câu đọc có khóa cho [false, false]; barrier trước câu đọc cho [true, false]. | Sửa dòng t4. Sửa kết quả tái hiện thành "cả hai thread đều thành công, test đỏ ổn định". Thêm câu "chạy lặp 100 lần" vào Trả lời mẫu (168 từ). Thêm ghi chú: biến thể test cho đường đọc có FOR UPDATE phải dời barrier lên trước câu đọc. |
| testing-060 | (writer) JSONAssert mode "NON_EXTENSIVE" không tồn tại và sai ngữ nghĩa. Thiếu khác biệt của Spring Boot 4.x: @SpringBootTest không còn tự tạo TestRestTemplate/WebTestClient. Câu "MVC dùng @AutoConfigureWebTestClient" sai với Boot 3.x. Pitfall standaloneSetup nói test nhận MethodArgumentNotValidException, trong khi thực tế DefaultHandlerExceptionResolver trả 400 với body rỗng. Ví dụ đời thực nói "MockMvc không đọc FilterRegistrationBean" (sai) và tự mâu thuẫn giữa 400 và 500. (reviewer) Test RANDOM_PORT hard-code id "OD-1" do server sinh và so chuỗi JSON, trái với chính khuyến nghị "không assert id do DB sinh". Pitfall "mock trả null → NPE → 500, test không assert vẫn xanh" chỉ đúng khi có advice bắt chung Exception; không có advice thì perform() ném ServletException. | Đổi sang LENIENT, ghi chú STRICT/NON_EXTENSIBLE. Thêm ghi chú Boot 3.x/4.x (@AutoConfigureTestRestTemplate, @AutoConfigureWebTestClient) ở mục 1 và comment trong code. Sửa pitfall standaloneSetup. Sửa ví dụ đời thực: filter chỉ map ngoại lệ validation, không bắt IllegalArgumentException; filter khai báo bằng @Bean FilterRegistrationBean trong @Configuration nên không có trong @WebMvcTest. Đọc id bằng JsonPath rồi assert Location khớp id (đã biên dịch và chạy). Thêm điều kiện về advice vào pitfall. |
| testing-061 | (writer) Câu "chưa tính 4 sự cố đã không xảy ra" lệch với escaped defects giảm 9 → 3/tháng. (reviewer) Mutation được mô tả là chậm, chỉ chạy nightly, nhưng lại dùng làm gate PR. | Sửa thành "khoảng 6 lỗi lọt mỗi tháng đã được chặn". Ghi rõ: trên PR chỉ chạy mutation cho các class thay đổi của module lõi, bản đầy đủ vẫn chạy nightly (sửa ở mục 3 và Ví dụ đời thực). |
| testing-062 | (writer) Image apache/kafka:3.6.0 không tồn tại (Docker Hub chỉ có từ 3.7.0). Code test tự gửi sự kiện bằng KafkaTemplate nên không kiểm chứng việc service publish và không có consumer group riêng. Câu "field static khởi động một lần cho cả suite" sai. Bullet reuse thiếu withReuse(true) và start() thủ công. Câu "embedded Kafka không tái hiện được rebalance" sai. Trả lời mẫu nói dùng topic khác nhau để tránh rebalance. (reviewer) Tóm tắt vẫn nói Testcontainers bắt được lỗi serialization/consumer group rebalance mà embedded broker không bắt được, mâu thuẫn với phần thân đã sửa. | Đổi image sang 3.7.0, thêm comment class org.testcontainers.kafka.KafkaContainer. Viết lại thân test: gọi service, assert DB, rồi một consumer group riêng (earliest) poll tới khi thấy key. Sửa bullet singleton (abstract base class, start() trong khối static) và bullet reuse. Sửa câu embedded Kafka. Sửa câu topic trong Trả lời mẫu (166 từ). Viết lại câu Tóm tắt: kiểm chứng dialect SQL, serialization và hành vi consumer group trên đúng engine và phiên bản broker như production. |
| testing-063 | (writer) Có từ lạc "agresif". Cơ chế "chèn PENDING trong cùng giao dịch rồi xử lý" sai: dòng PENDING chưa commit trong lúc gọi cổng thanh toán, nên sự cố giữa chừng làm rollback mất key và lần retry trừ tiền lại. Lý do ở case 5 sai theo. Code test chưa xử lý 409 cho request trùng khi key còn PENDING. (reviewer) Không thấy lỗi thêm. | Đổi "agresif" thành "dồn dập". Cơ chế mới: INSERT ... ON CONFLICT DO NOTHING trên unique constraint và commit ngay, trước khi gọi cổng thanh toán; request trùng khi key còn PENDING nhận 409. Code bắt HttpClientErrorException.Conflict. Case 5 ghi rõ dòng PENDING đã commit, key treo ở PENDING cần job đối soát. Đồng bộ Ví dụ đời thực, Trả lời mẫu (185 từ) và Senior tip. |
| testing-064 | (writer) Cụm vô nghĩa "Pact Broker bản lỗi". Bảng phân bổ ghi E2E 10% ở cột "Mỗi service viết", mâu thuẫn với mục "Ai sở hữu E2E". (reviewer) Không thấy lỗi thêm. | Đổi thành "Tự host Pact Broker → phải vận hành thêm một hệ thống". Ghi rõ E2E do nhóm tích hợp viết, không phải từng service. |
| testing-065 | (writer) Cụm vô nghĩa "quy tắc ròng rã". "32 giờ xuống 8 giờ/tuần" sai đơn vị (12 lỗi/tháng × 4 giờ). "Hơn/gần 6 ngày" lệch với 48 giờ = 6 ngày. Trả lời mẫu ghi diff coverage 80%, lệch ví dụ 85%. Từ sai "hao hút". Follow thiếu chữ "tư" trong "đầu tư". (reviewer) Tóm tắt nói "pilot trong một sprint", lệch "2 sprint" ở quy trình, Ví dụ đời thực và Trả lời mẫu. | Đổi thành "kịch bản lặp lại (regression)". Đổi đơn vị sang giờ/tháng. Sửa thành "6 ngày người". Sửa Trả lời mẫu thành 85 phần trăm. Đổi "hao hút" thành "tiêu tốn". Sửa follow. Tóm tắt đổi thành "trong 2 sprint". |
| testing-066 | (writer) Không sửa. (reviewer) Tỉ lệ định hướng 70/20/5/5 mâu thuẫn với Ví dụ đời thực (1800 unit, 120 integration, 8 contract, 12 E2E, tức khoảng 93/6/0,4/0,6%) và với "E2E chỉ 8–12 kịch bản". "PR feedback 10 phút" không cộng ra từ 2 + 8 + 3 phút khi không nói các tầng chạy song song. | Thêm câu: tính theo số test, tháp thực tế dốc hơn mức định hướng (khoảng 93% unit, 6% integration, contract và E2E mỗi loại dưới 1%) vì logic tiền có nhiều case biên rẻ để test ở unit; điều cần giữ là hình dạng tháp. Ghi rõ unit chạy 2 phút, sau đó integration và contract chạy song song. |

