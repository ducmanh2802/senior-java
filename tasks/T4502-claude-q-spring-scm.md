# T4502 — 8 câu Spring Boot chuyên sâu cho hệ thống kho/đơn hàng và migrate dữ liệu Oracle

Status: DONE
Agent: claude
Owns: `js/data/q-spring-data.js`

## Việc cần làm
Thêm spring-177 → spring-184 (topic `spring`):
1. (senior) Spring Batch migrate dữ liệu Oracle: Job/Step/chunk, JdbcPagingItemReader vs JdbcCursorItemReader, commit-interval, restart từ checkpoint (JobRepository), skip/retry policy.
2. (senior) Spring Batch scale: partitioning theo khoảng id/ngày, multi-threaded step (vì sao reader phải thread-safe), remote chunking; khi nào chuyển sang Python/Spark thay vì Batch.
3. (senior) Giữ hàng (reservation) khi đặt đơn: chống oversell bằng @Version (optimistic lock) vs SELECT ... FOR UPDATE vs UPDATE có điều kiện (available >= qty); @Transactional và retry khi OptimisticLockingFailureException.
4. (senior) Phát event đơn hàng/tồn kho từ Spring Boot: outbox table + @TransactionalEventListener(phase = AFTER_COMMIT) vs ghi Kafka trong transaction; Spring Kafka KafkaTemplate, transaction manager — góc nhìn nghiệp vụ kho (đã có câu outbox chung: grep, chỉ đi sâu phần khác).
5. (senior) Spring Boot với Oracle: HikariCP sizing, oracle.jdbc fetchSize, batch insert (JdbcTemplate.batchUpdate, hibernate.jdbc.batch_size + sequence allocationSize), kiểu NUMBER/DATE/TIMESTAMP map sang Java.
6. (senior) Test tích hợp: Testcontainers cho Oracle (gvenzl/oracle-free) và Kafka, @ServiceConnection (Boot 3.1+), @SpringBootTest vs slice test (@DataJpaTest, @JsonTest); test idempotency consumer.
7. (senior) Quan sát service đơn hàng: Actuator, Micrometer metric nghiệp vụ (đơn/phút, tỉ lệ hết hàng), tracing (Micrometer Tracing + OpenTelemetry), log có correlation id qua Kafka header.
8. (lead) Thiết kế module Spring Boot cho nghiệp vụ mua hàng (PO → GRN → cập nhật tồn → công nợ): ranh giới transaction, state machine trạng thái PO, idempotency khi nhận hàng nhiều lần, audit.

## Luật chung
- Đọc AGENTS.md mục 4–6 (+ mục 12 nếu là bài học). Chỉ sửa file Owns, chỉ THÊM. Không commit. Công ty HƯ CẤU, không gắn `seen`.
- Bối cảnh người học: phỏng vấn vị trí Senior ở công ty có hệ thống chuỗi cung ứng (kho, đơn hàng, tồn kho, mua hàng), dữ liệu Oracle đang migrate sang Python/Polars + Hadoop trên cloud, backend Spring Boot + Kafka. Dùng thống nhất các bảng: orders, order_lines, inventory, stock_movements, purchase_orders, suppliers, warehouses.
- Đúng kỹ thuật: Java 17/21, Spring Boot 3.x (ghi rõ nếu khác ở 4.x), Spring Kafka 3.x, Kafka 3.x (KRaft), Oracle 19c, Python 3.10. Không bịa API/config; không chắc thì viết mức nguyên lý.
- Trước khi viết: grep câu đã có (q-microservices.js có rất nhiều câu Kafka: outbox, EOS, rebalance, partition, schema; q-spring-data.js có 176 câu spring) — KHÔNG lặp lại, chọn góc mới gắn với bối cảnh trên.
- Mỗi đáp án: **Tóm tắt:**, ### đi sâu (cơ chế + VÌ SAO), code ngắn ≤ 30 dòng có comment (Java ~~~java, config ~~~yaml, Python ~~~text), bảng trade-off, ### Ví dụ đời thực có số liệu, ### Trả lời mẫu khi phỏng vấn 150–220 từ, > Senior tip:. 3000–5000 ký tự, follow 2–3. Có thể dùng ~~~flow/~~~seq.

## Nghiệm thu
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/T4502-claude-q-spring-scm.md` → OK. Xong: `Status: DONE`.

## Notes
- spring-177..184 (Batch restart/scale, giữ hàng, outbox kho, Oracle tuning, Testcontainers, observability, module PO/GRN); validate OK, check-owned OK. File đủ bản ở scratchpad q-spring-data.js để commit path=source (guard revert edit chưa commit).
