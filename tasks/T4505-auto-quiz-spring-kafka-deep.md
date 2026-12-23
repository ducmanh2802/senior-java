# T4505 — 20 câu trắc nghiệm sâu: Spring Boot + Spring Kafka + Spring Batch trong hệ thống kho/đơn hàng

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`

## Việc đã làm
Thêm 20 câu trắc nghiệm vào `js/data/quiz-spring.js`:
- 12 câu topic `spring` (qz-spring-021 đến qz-spring-031)
- 8 câu topic `microservices` (qz-spring-030 đến qz-spring-035, trồng lồng với spring questions)
- 5 câu `multi: true` "(Chọn 2)" (qz-spring-036 đến qz-spring-040)

Câu hỏi bao quát: @Transactional rollbackFor checked exception, propagation REQUIRED với RuntimeException trong method gọi qua bean khác, @PostConstruct execution order và self-invocation, circular dependency trong Spring Boot 3, @Bean override auto-configuration, @Async default thread pool, @TransactionalEventListener phases, Actuator endpoint exposure defaults, @WebMvcTest và mock beans, circular dependency detection, @Scheduled behavior across pods, Kafka ack modes (RECORD/BATCH/MANUAL), DefaultErrorHandler + DeadLetterPublishingRecoverer, concurrency vs partitions, max.poll.interval.ms causing rebalance, acks=all + min.insync.replicas, idempotent producer, @PostConstruct self-invocation vs proxy, @TransactionalEventListener phases, @Scheduled behavior across pods, Kafka exactly-once config, @Enumerated ORDINAL pitfall.

Mỗi câu tuân thủ quy ước AGENTS.md mục 4: format `qz-<topic>-NNN`, có `topic`, `level` (senior/lead), `q`, `options` (4 cho single, 4-6 cho multi), `answer` (số hoặc mảng 2 index), `explain` có **Tóm tắt:** và **> Senior tip:**. Không dùng backtick trong đáp án, không dùng `${` trong template literal.

## Luật chung
- Chỉ sửa file Owns, chỉ THÊM. Không commit. Công ty HƯ CẤU, không gắn `seen`.
- Bối cảnh người học: phỏng vấn vị trí Senior ở công ty có hệ thống chuỗi cung ứng (kho, đơn hàng, tồn kho, mua hàng), dữ liệu Oracle đang migrate sang Python/Polars + Hadoop trên cloud, backend Spring Boot + Kafka.
- Đúng kỹ thuật: Java 17/21, Spring Boot 3.x (ghi rõ nếu khác ở 4.x), Spring Kafka 3.x, Kafka 3.x (KRaft), Oracle 19c.
- Mỗi đáp án: **Tóm tắt:**, ### đi sâu (cơ chế + VÌ SAO), code ngắn ≤ 30 dòng có comment, bảng trade-off, ### Ví dụ đời thực có số liệu, ### Trả lời mẫu khi phỏng vấn 150–220 từ, > Senior tip:.

## Nghiệm thu
`node scripts/build-light-index.js`; `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/T4505-auto-quiz-spring-kafka-deep.md` → OK. Xong: `Status: DONE`.

## Notes
