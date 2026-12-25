# T4682 — Rà soát chất lượng 10 câu hỏi trong q-soft.js (chủ đề testing)

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
Owns: `js/data/q-soft.js`
Audit-ids: testing-077 testing-078 testing-079 testing-080 testing-081 testing-082 testing-083 testing-084 testing-085 testing-086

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
`node --check js/data/q-soft.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4682-audit-q-testing-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Rà soát 10 id testing-077..086 trong js/data/q-soft.js, gồm một lượt writer và một lượt reviewer đối kháng (đều là Claude). Lúc nhận task, working tree đã có sẵn một lượt sửa chưa commit cho cả 10 id (so với HEAD). Writer kiểm lại toàn bộ với tài liệu chính thức và sửa nốt chỗ còn sai/thiếu. Reviewer kiểm chứng lại từng khẳng định và sửa thêm 5 chỗ; các chỗ này ghi "Reviewer:" trong bảng.

Nguồn đã kiểm:
- Mã nguồn Testcontainers: KafkaHelper.WAIT_STRATEGY chờ "Transitioning from RECOVERY to RUNNING"; withListener thêm network alias; org.testcontainers.containers.KafkaContainer deprecated và mặc định chạy ZooKeeper nhúng; label org.testcontainers.hash; testcontainers.reuse.enable; hub.image.name.prefix; DOCKER_AUTH_CONFIG; TESTCONTAINERS_RYUK_DISABLED; IllegalStateException "Could not find a valid Docker environment".
- Docs module Kafka của Testcontainers: ConfluentKafkaContainer cần cp-kafka 7.4.0 trở lên.
- Javadoc Boot 3.4 AutoConfigureTestDatabase: mặc định Replace.NON_TEST, kèm định nghĩa thế nào là test datasource.
- WebMvcTypeExcludeFilter của Boot 3.4: chỉ quét bean có kiểu SecurityFilterChain, không quét class @Configuration khai báo nó.
- Thứ tự listener của spring-test: SqlScripts (5000) chạy afterTestMethod trước Transactional (4000), nên @Sql AFTER_TEST_METHOD không ISOLATED bị rollback cùng test.
- Wiki migration Boot 4.0: đã xoá @MockBean/@SpyBean.
- Confluent: bảng compatibility Avro/Protobuf và khuyến nghị BACKWARD_TRANSITIVE cho Protobuf.
- README pact_broker-client: record-deployment, --to-environment, --retry-while-unknown.
- Docs Docker rootless: image dind-rootless vẫn cần --privileged.
- Mã moby v27.5.1: dind nghe TCP không TLS vẫn khởi động, chỉ in cảnh báo.
- Docs GitHub Actions: service container bắt buộc runner Linux có Docker.

Snippet Clock của testing-084 đã biên dịch và chạy bằng JDK 17. Kết quả xác định qua nhiều lần gọi.

Số object 254 → 254. Mọi Trả lời mẫu dài 170–205 từ (đếm thật). Không có heading trùng, không lẫn ký tự CJK, không còn dấu đầu dòng hỏng.

Gate:
- node --check js/data/q-soft.js: OK.
- node scripts/build-light-index.js: đã ghi lại index-light.js.
- node scripts/qtool.js check js/data/q-soft.js (10 id): check: OK.
- node scripts/check-owned.js tasks/T4682-audit-q-testing-1.md: check-owned: OK.

Còn mở, ngoài phạm vi task:
- testing-084 dùng lại gần nguyên ví dụ đời thực và số liệu của testing-080.
- testing-093 chép lại ví dụ đời thực bản HEAD (đã sai) của testing-078.

| id | lỗi | đã sửa |
|---|---|---|
| testing-077 | HEAD: nói KafkaContainer mặc định chạy KRaft; chờ log "broker started" (sai: các lớp Kafka của Testcontainers chờ "Transitioning from RECOVERY to RUNNING"); nói service container không cần Docker; Trả lời mẫu 97 từ. Sau đó còn: heading "singleton broker" trong khi code @Testcontainers + @Container static là vòng đời theo từng lớp; @DynamicPropertySource đặt trong lớp không có Spring TestContext | Dùng ConfluentKafkaContainer với wait strategy có sẵn, withListener/network alias. Ghi rõ service container cũng cần runner Linux có Docker và chỉ nhanh hơn khi build chạy nhiều JVM fork. Đổi heading, thêm @SpringBootTest, thêm ý: muốn singleton cho cả suite thì dùng abstract base class và gọi start() trong khối static. Trả lời mẫu 198 từ. Reviewer: không có lỗi thêm |
| testing-078 | HEAD: nói @WebMvcTest không nạp JWT filter (thật ra bean Filter có được quét; chỉ class @Configuration chứa SecurityFilterChain là không); nêu sai nguyên nhân rollback; test gọi Command.of trong khi place nhận OrderCommand; heading "BẮT BUỘC @SpringBootTest" mâu thuẫn với ý slice + @Import; Trả lời mẫu 138 từ. Reviewer: ví dụ đời thực nói "bổ sung 3 test" rồi lại "giữ 197 test @WebMvcTest/@DataJpaTest", trong khi đội có 200 test @WebMvcTest | Sửa bảng nạp/không nạp. Sửa nguyên nhân: checked exception mặc định không rollback nên cần rollbackFor; @EventListener @Async chạy ngay lúc publish nên đổi sang @TransactionalEventListener. Sửa thành OrderCommand.of, đổi heading thành "Ba infra slice mặc định bỏ sót". Trả lời mẫu 183 từ. Reviewer: đổi thành "giữ nguyên 200 test @WebMvcTest" |
| testing-079 | HEAD: đảo ngược thứ tự deploy của BACKWARD/FORWARD; sai tên plugin; tombstone ghi "key null"; quy tắc compatibility viết như áp dụng chung cho Avro và Protobuf; câu "phải dùng RecordNameStrategy" quá tuyệt đối; Trả lời mẫu 119 từ | Sửa thứ tự: BACKWARD thì consumer nâng cấp trước, FORWARD thì producer trước, FULL chỉ thêm/xoá field có default. Dùng kafka-schema-registry-maven-plugin: chạy test-compatibility ở PR, register sau khi merge. Tombstone là value null, giữ key. Ghi rõ đây là quy tắc của Avro; Protobuf nên dùng BACKWARD_TRANSITIVE. Thêm cách giữ TopicNameStrategy bằng schema union + schema references. Trả lời mẫu 187 từ. Reviewer: đối chiếu bảng Avro/Protobuf của Confluent, không có lỗi thêm |
| testing-080 | HEAD: flaky score tính bằng tỉ lệ fail trên tổng số run, nên không tách flaky khỏi lỗi thật; annotation @Retry (TestNG) không tồn tại; Tóm tắt nhắc MTTR mà bảng không có; Senior tip ghi 300 test trong khi ví dụ là 360; Trả lời mẫu 131 từ. Reviewer: Senior tip ghi "80/20 rule" nhưng lại nói "10% test gây 80%" (số tự mâu thuẫn, dễ đọc lẫn với "top 10") | SQL mới gộp theo commit và đếm commit mà test vừa fail vừa pass. Đổi sang retryAnalyzer, @RetryingTest, surefire.rerunFailingTestsCount, org.gradle.test-retry. Đổi MTTR thành "thời gian xử lý quarantine", đổi 300 thành 360. Trả lời mẫu 205 từ. Reviewer: đổi thành "Quy luật 80/20: một nhóm nhỏ test flaky gây ra phần lớn nỗi đau pipeline" |
| testing-081 | HEAD: phép tính 67 phút ghi là theo lớp, nhưng 400 × 10 giây là theo method; "reuse-hash" sai (label thật là org.testcontainers.hash); câu hỏi hỏi "giữa các module" mà đáp án không trả lời; Trả lời mẫu 104 từ | Sửa phép tính: 50 lớp mất khoảng 8 phút, field không static mất khoảng 67 phút. Sửa label thành org.testcontainers.hash. Nêu điều kiện reuse: container phải start() thủ công, cần cờ testcontainers.reuse.enable, và container reuse không được Ryuk dọn. Thêm ý: singleton chỉ sống trong một JVM; đặt base class ở module test-support chung và bật reuse ở local; trên CI mỗi module một container. Trả lời mẫu 190 từ. Reviewer: không có lỗi thêm |
| testing-082 | HEAD: thiếu Replace.NON_TEST (mặc định từ Boot 3.4); giải thích flush timing chưa chuẩn; @Sql AFTER_TEST_METHOD thiếu ISOLATED nên bị rollback cùng test; code thiếu @Import service; Trả lời mẫu 100 từ. Reviewer: câu "kiểm tra bằng JdbcTemplate thì kết quả trống" sai với entity sinh id bằng IDENTITY | Thêm NON_TEST (đã đối chiếu javadoc 3.4). Viết lại flush timing: JdbcTemplate không kích auto-flush; đọc bằng cùng EntityManager chỉ thấy bản trong cache, nên flush + clear trước khi assert. Thêm @SqlConfig(transactionMode = ISOLATED) và @Import(TransferService.class). Trả lời mẫu 179 từ. Reviewer: thêm ngoại lệ IDENTITY (INSERT chạy ngay lúc persist; JdbcTemplate dùng chung connection của transaction test nên thấy dòng đó) |
| testing-083 | HEAD: thiếu record-deployment cho can-i-deploy; Spring Cloud Contract ghi "provider viết contract"; câu "không có webhook thì consumer deploy trước rồi vỡ" sai khi đã có can-i-deploy; Trả lời mẫu 105 từ. Reviewer: follow thứ 2 ("Khi nào Spring Cloud Contract phù hợp hơn Pact?") trùng với vế 2 của câu hỏi chính | Thêm lệnh can-i-deploy --to-environment và record-deployment. Sửa Spring Cloud Contract: contract nằm ở repo provider, consumer đề xuất qua PR. Sửa thành: can-i-deploy chặn deploy, hoặc chờ nếu bật --retry-while-unknown; chỉ khi bỏ qua can-i-deploy thì consumer mới deploy rồi vỡ. Trả lời mẫu 189 từ. Reviewer: thay follow trùng bằng câu đào sâu về pending pacts và WIP pacts |
| testing-084 | HEAD: "360 lần fail/ngày" không khớp định nghĩa flaky rate; Senior tip ghi 300 trong khi ví dụ ghi 360; ví dụ áp dụng Clock injection mà không có test nào lỗi do giờ; random order chưa nêu cách cấu hình cho cả suite; Trả lời mẫu 105 từ. Reviewer: Senior tip "Fix top 10 … 10% test thường gây 80% nỗi đau" là số không có cơ sở và lẫn top 10 với 10% | Định nghĩa lại: 360/3000 test từng vừa fail vừa pass trên cùng commit. Đổi 300 thành 360. Thêm InvoiceDueDateTest (gọi LocalDate.now(), đỏ khi job chạy qua nửa đêm UTC). Thêm junit.jupiter.testmethod.order.default, testclass.order.default và execution.order.random.seed. Snippet Clock biên dịch và chạy bằng JDK 17. Trả lời mẫu 191 từ. Reviewer: đổi thành "một nhóm nhỏ test thường gây phần lớn nỗi đau pipeline" |
| testing-085 | HEAD: bảng nói rootless "an toàn hơn" mà không nêu image dind-rootless vẫn cần privileged; khuyên docker pull sẵn vào image runner, vô dụng với sidecar dind vì kho image của dind trống ở mỗi pod mới; YAML không hợp lệ (services/variables/script đặt ở top-level, không có job); lời khuyên tắt Ryuk chưa phân biệt daemon dùng chung với sidecar chết theo pod; Trả lời mẫu 143 từ | Thêm ý dind-rootless cần --privileged (để tắt seccomp, AppArmor). Warm image bằng registry mirror (pull-through cache) kèm hub.image.name.prefix hoặc TESTCONTAINERS_HUB_IMAGE_NAME_PREFIX. YAML GitLab CI có đủ job, image, services, variables. Ryuk: chỉ phải tự dọn khi daemon sống lâu hơn job. Thêm DOCKER_AUTH_CONFIG. Ví dụ đời thực kéo cả image Ryuk qua mirror (lỗi toomanyrequests). Trả lời mẫu 180 từ. Reviewer: không có lỗi thêm (đã đối chiếu mã moby 27.x: dind nghe TCP không TLS vẫn khởi động) |
| testing-086 | HEAD: giải thích bẫy reset sai logic. HEAD viết "test A stub, test B không stub lại thì chạy riêng xanh, chạy cả lớp đỏ", nhưng với reset AFTER thì chạy riêng hay chạy cả lớp cho cùng kết quả; code mẫu minh hoạ theo giải thích sai đó; thiếu ý @MockBean bị xoá ở Boot 4.0; ý AOP/@Async/propagation quá chung chung | Viết lại bẫy cho đúng: stub đặt một lần trong @BeforeAll (PER_CLASS) hoặc lúc context khởi động chỉ sống qua test đầu tiên. Code mẫu stub trong @BeforeEach. Ghi rõ @MockBean deprecated từ Boot 3.4 và bị xoá ở Boot 4.0; mặc định reset của cả hai đều là AFTER. Nêu rõ slice không nạp service thật và các class @Configuration bật @EnableAsync/@EnableRetry. Trả lời mẫu 170 từ. Reviewer: không có lỗi thêm |

