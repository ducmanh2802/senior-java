# T4501 — 8 câu Kafka chuyên sâu cho pipeline dữ liệu chuỗi cung ứng (Oracle CDC, Python consumer, data lake)

Status: DONE
Agent: claude
Owns: `js/data/q-microservices.js`

## Việc cần làm
Thêm microservices-191 → microservices-198 (topic `microservices`):
1. (senior) Kafka Connect: worker/connector/task, distributed mode, offset của connector, SMT; chạy JDBC source (polling theo cột tăng dần/timestamp) từ Oracle — giới hạn (không bắt được DELETE, trễ, tải lên DB).
2. (senior) CDC từ Oracle bằng Debezium (LogMiner): cần cấu hình gì phía Oracle (supplemental logging, archive log), snapshot ban đầu, xử lý thay đổi schema, so với JDBC polling.
3. (senior) Sink từ Kafka xuống data lake (Parquet trên HDFS/object storage): gom batch theo thời gian/kích thước, partition theo ngày, small files, exactly-once ở mức file (ghi tạm rồi commit), Hive partition.
4. (senior) Consumer Kafka viết bằng Python (confluent-kafka): poll loop, enable.auto.commit=false + commit sau khi ghi, xử lý rebalance callback, micro-batch vào Polars; so với Spring Kafka listener.
5. (senior) Schema giữa Java producer và Python consumer: Avro/Protobuf + Schema Registry, compatibility BACKWARD/FORWARD, decimal/timestamp mapping (tiền tệ, timezone) — bẫy khi migrate.
6. (senior) Event tồn kho (stock_movements) qua Kafka: key theo sku+warehouse để giữ thứ tự, log compaction cho topic trạng thái tồn hiện tại, retention, replay để dựng lại tồn.
7. (lead) Backfill/replay: tạo lại dữ liệu báo cáo khi phát hiện lỗi transform — reset offset (kafka-consumer-groups --reset-offsets), consumer group mới, giữ idempotent ở đích.
8. (lead) Giám sát pipeline Kafka: consumer lag (theo partition, theo thời gian), under-replicated partitions, cảnh báo, SLO độ trễ dữ liệu end-to-end; runbook khi lag tăng.

## Luật chung
- Đọc AGENTS.md mục 4–6 (+ mục 12 nếu là bài học). Chỉ sửa file Owns, chỉ THÊM. Không commit. Công ty HƯ CẤU, không gắn `seen`.
- Bối cảnh người học: phỏng vấn vị trí Senior ở công ty có hệ thống chuỗi cung ứng (kho, đơn hàng, tồn kho, mua hàng), dữ liệu Oracle đang migrate sang Python/Polars + Hadoop trên cloud, backend Spring Boot + Kafka. Dùng thống nhất các bảng: orders, order_lines, inventory, stock_movements, purchase_orders, suppliers, warehouses.
- Đúng kỹ thuật: Java 17/21, Spring Boot 3.x (ghi rõ nếu khác ở 4.x), Spring Kafka 3.x, Kafka 3.x (KRaft), Oracle 19c, Python 3.10. Không bịa API/config; không chắc thì viết mức nguyên lý.
- Trước khi viết: grep câu đã có (q-microservices.js có rất nhiều câu Kafka: outbox, EOS, rebalance, partition, schema; q-spring-data.js có 176 câu spring) — KHÔNG lặp lại, chọn góc mới gắn với bối cảnh trên.
- Mỗi đáp án: **Tóm tắt:**, ### đi sâu (cơ chế + VÌ SAO), code ngắn ≤ 30 dòng có comment (Java ~~~java, config ~~~yaml, Python ~~~text), bảng trade-off, ### Ví dụ đời thực có số liệu, ### Trả lời mẫu khi phỏng vấn 150–220 từ, > Senior tip:. 3000–5000 ký tự, follow 2–3. Có thể dùng ~~~flow/~~~seq.

## Nghiệm thu
`node --check js/data/q-microservices.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/T4501-claude-q-kafka-data-pipeline.md` → OK. Xong: `Status: DONE`.

## Notes
Thêm microservices-191..198 (Kafka Connect JDBC Oracle, Debezium LogMiner, sink Parquet/Hive, consumer Python confluent-kafka + Polars, Avro decimal/timestamp Java-Python, topic tồn kho compact + replay, backfill reset-offsets, giám sát lag/SLO); answers ~4.9–5.3k ký tự, validate OK.
