# T4657 — Rà soát chất lượng 3 câu hỏi trong q-microservices.js (chủ đề microservices)

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
After: T4650
Owns: `js/data/q-microservices.js`
Audit-ids: microservices-199 microservices-200 microservices-201

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 3 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-microservices.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-microservices.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4657-audit-q-microservices-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Rà soát 3 câu trong js/data/q-microservices.js, gồm lượt writer và lượt reviewer đối kháng. Trước và sau đều có 201 object, thứ tự id giữ nguyên. So với HEAD chỉ 3 id được giao thay đổi, tất cả sửa bằng qtool apply @@ fix.

Nguồn đối chiếu:
- javadoc KafkaProducer và mã nguồn TransactionManager của kafka-clients 3.9.1 (jar khớp SHA-1 với Maven Central).
- Tài liệu Spring Kafka, trang Transactions và Tips.
- javadoc ChainedTransactionManager (deprecated since 2.5).
- Lớp KafkaAutoConfiguration và ConcurrentKafkaListenerContainerFactoryConfigurer trong spring-boot-kafka 4.0.11.

Kiểm chứng bằng chạy thật:
- Hai đoạn code Java biên dịch sạch với kafka-clients 3.9.1 và 4.1.0 trên JDK 17, không có cảnh báo deprecation.
- Code gốc của 199 (thiếu serializer) chạy thật ném ConfigException "Invalid value null for configuration key.serializer: must be non-null.".
- kafka-clients 4.4.0 chưa có API 2PC public (KIP-939), nên câu "không có exactly-once cho DB insert + Kafka send" vẫn đúng. Mặc định isolation.level vẫn là read_uncommitted.

Trả lời mẫu sau khi sửa: 208, 194 và 214 từ.

| id | lỗi | đã sửa |
|---|---|---|
| microservices-199 | Trả lời mẫu chỉ có 79 từ và khuyên "id cố định theo vai trò (không per-pod)". Javadoc nói transactional.id nên duy nhất cho mỗi producer instance, thường lấy từ shard id. Pitfall khuyên dùng chung một id theo vai trò và nói "mỗi pod có id riêng thì không fence được zombie cũ". Câu này sai: id riêng nhưng ổn định qua restart (ordinal StatefulSet) vẫn fence được, còn nhiều replica cùng chạy chung một id sẽ fence lẫn nhau. Pitfall "gọi lại initTransactions() sau khi bị fence có thể cấp epoch mới" cũng sai: producer bị fence ở trạng thái fatal, gọi lại vẫn ném ProducerFencedException (maybeFailWithError). Heading ghi "Code Java (Spring Kafka)" nhưng code là client thuần. Code thiếu serializer nên ném ConfigException. Comment chỉ nói transaction bị abort khi hết timeout, thiếu trường hợp initTransactions() của instance mới. Ví dụ đời thực và Senior tip khuyên "restart", làm vậy có thể fence ngược instance thay thế. | Viết lại trả lời mẫu (208 từ). Sửa 2 bullet pitfall: id phải ổn định qua restart và duy nhất cho mỗi instance (ordinal StatefulSet). Id sinh ngẫu nhiên thì không fence được zombie, transaction dở chỉ bị abort khi hết transaction.timeout.ms. Producer bị fence chỉ còn cách close(). Đổi heading thành "Kafka client thuần" và thêm StringSerializer vào constructor. Bổ sung bước 2 của quy trình đăng ký (abort transaction dở, chờ transaction đang commit). Sửa comment ở commitTransaction(). Sửa Ví dụ đời thực và Senior tip: close producer rồi dừng, không initTransactions() lại với cùng id. |
| microservices-200 | Trả lời mẫu chỉ có 66 từ. Code dùng @KafkaListener với tham số Acknowledgment: ở ack mode không phải MANUAL thì ném IllegalStateException "No Acknowledgment available as an argument". Code còn dùng biến consumer không được khai báo và không có nhánh abort. Tóm tắt nói abort xong "consumer sẽ đọc lại", sai với client thuần vì abort không lùi vị trí poll. Câu "consumer factory transactional" sai: producer factory mới cần transactionIdPrefix, và container có KafkaTransactionManager tự gọi sendOffsetsToTransaction. Khuyên dùng ChainedTransactionManager mà không nói lớp này đã deprecated. Pitfall timeout nói sẽ có "duplicate output", trong khi consumer read_committed không thấy output đã abort. Thiếu cấu hình isolation.level=read_committed (mặc định là read_uncommitted). Ví dụ đời thực đòi dedup output Kafka ở downstream. Senior tip bỏ sót read_committed. | Viết lại trả lời mẫu (194 từ). Thay code bằng vòng poll client thuần 27 dòng theo mẫu chính thức của Apache Kafka: một transaction cho mỗi batch, lỗi fatal thì close, abort thì seek về offset đã commit. Sửa Tóm tắt. Sửa đoạn Spring: KafkaTransactionManager do Spring Boot tự cấu hình khi đặt spring.kafka.producer.transaction-id-prefix, AfterRollbackProcessor seek lại. Sửa mục DB + Kafka: ChainedKafkaTransactionManager deprecated từ Spring Kafka 2.7, ChainedTransactionManager deprecated từ Spring Data Commons 2.5. Cách khuyến nghị là listener gắn @Transactional với DataSourceTransactionManager: DB commit trước, Kafka commit sau, phần ghi DB phải idempotent. Sửa pitfall timeout (transaction.timeout.ms mặc định 60000 ms), thêm bullet read_committed, sửa Ví dụ đời thực và Senior tip. |
| microservices-201 | Trả lời mẫu chỉ có 61 từ. Cụm "(trong retention)" làm hiểu sai phạm vi chống trùng của idempotent producer. Phần chi phí của read_committed chỉ ghi "filtering overhead", thiếu chi phí chính (chỉ đọc tới LSO, transaction treo chặn consumer). Reviewer thấy thêm 2 lỗi trong phần writer viết lại. Câu về transaction treo coi hết transaction.timeout.ms là cách abort duy nhất, mâu thuẫn với microservices-199. Trả lời mẫu khẳng định relay outbox luôn at-least-once, trong khi Debezium 3.x có exactly-once khi bật exactly-once source support của Kafka Connect (KIP-618). | Viết lại trả lời mẫu (214 từ). Thay cụm "(trong retention)" bằng "broker loại trùng theo PID + sequence number trên từng partition". Viết lại bullet chi phí consumer: chỉ đọc tới LSO; transaction treo chặn các partition nó đã ghi tới khi bị abort (instance mới cùng transactional.id gọi initTransactions() hoặc hết transaction.timeout.ms); thêm chi phí lọc bản ghi đã abort. Sửa "Relay này là at-least-once" thành "Relay này mặc định là at-least-once". |

