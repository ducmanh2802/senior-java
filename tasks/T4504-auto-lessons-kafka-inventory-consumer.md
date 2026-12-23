# T4504 — Bài học: consumer Kafka cập nhật tồn kho — at-least-once, idempotent, thứ tự theo key (mô phỏng Java thuần)

Status: DONE
Agent: kilo
Owns: `js/data/lessons-microservices.js`

## Việc cần làm
Thêm 1 bài học id tiếp theo trong lessons-microservices.js (kiểm id lớn nhất lúc làm), level senior, ~40 phút, theo AGENTS.md mục 12. Không trùng bài Kafka đã có (grep title trước). body ≥ 2500 ký tự: partition/key giữ thứ tự theo sku+warehouse, offset commit sau xử lý, rebalance gây xử lý lặp, dedup bằng bảng processed_event_id, log compaction cho topic trạng thái tồn, ~~~seq luồng event, "### Liên hệ phỏng vấn".
Bài tập (Java thuần, deterministic, ≥ 4 test):
1. **InventoryProjector**: nhận danh sách record {partition, offset, eventId, sku, warehouse, delta}, áp delta vào Map tồn, bỏ qua eventId đã xử lý, chỉ "commit" offset sau khi áp thành công; mô phỏng crash sau khi áp nhưng trước commit rồi chạy lại từ offset đã commit → tồn không bị cộng hai lần. Test: event trùng, crash/replay, tồn âm bị từ chối (ném exception, không commit).
2. **Partitioner**: hash(key) % n ổn định; chứng minh mọi event cùng sku+warehouse vào cùng partition và giữ thứ tự; đổi số partition làm vỡ thứ tự (test chỉ ra key đổi partition).
check: 3 câu. tags: ['Kafka', 'idempotent consumer', 'inventory'].

## Luật chung
- Đọc AGENTS.md mục 4–6 (+ mục 12 nếu là bài học). Chỉ sửa file Owns, chỉ THÊM. Không commit. Công ty HƯ CẤU, không gắn `seen`.
- Bối cảnh người học: phỏng vấn vị trí Senior ở công ty có hệ thống chuỗi cung ứng (kho, đơn hàng, tồn kho, mua hàng), dữ liệu Oracle đang migrate sang Python/Polars + Hadoop trên cloud, backend Spring Boot + Kafka. Dùng thống nhất các bảng: orders, order_lines, inventory, stock_movements, purchase_orders, suppliers, warehouses.
- Đúng kỹ thuật: Java 17/21, Spring Boot 3.x (ghi rõ nếu khác ở 4.x), Spring Kafka 3.x, Kafka 3.x (KRaft), Oracle 19c, Python 3.10. Không bịa API/config; không chắc thì viết mức nguyên lý.
- Trước khi viết: grep câu đã có (q-microservices.js có rất nhiều câu Kafka: outbox, EOS, rebalance, partition, schema; q-spring-data.js có 176 câu spring) — KHÔNG lặp lại, chọn góc mới gắn với bối cảnh trên.
- Mỗi đáp án: **Tóm tắt:**, ### đi sâu (cơ chế + VÌ SAO), code ngắn ≤ 30 dòng có comment (Java ~~~java, config ~~~yaml, Python ~~~text), bảng trade-off, ### Ví dụ đời thực có số liệu, ### Trả lời mẫu khi phỏng vấn 150–220 từ, > Senior tip:. 3000–5000 ký tự, follow 2–3. Có thể dùng ~~~flow/~~~seq.

## Nghiệm thu
`node scripts/test-lessons.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/T4504-auto-lessons-kafka-inventory-consumer.md` → OK. Xong: `Status: DONE`.

## Notes
Hoàn thành: thêm lesson-microservices-055 (track microservices, order 55, senior, 40 phút) vào js/data/lessons-microservices.js. Body ≥ 2500 ký tự covering partition/key (SKU+kho) giữ thứ tự, commit offset sau xử lý (at-least-once), rebalance gây xử lý lặp, dedup bảng processed_event_id, log compaction topic inventory-state, ~~~seq luồng event, ### Liên hệ phỏng vấn. 2 bài tập Java thuần deterministic (InventoryProjector 4 test, Partitioner 4 test), check 3 câu, tags ['Kafka','idempotent consumer','inventory'], related ['microservices-029','microservices-030']. Đã chạy build-light-index, test-lessons 2/2 (4/4 + 4/4) ổn định 3 lần, check-owned: OK.
Lưu ý validate.js toàn repo: errors chỉ còn lại từ quiz-spring.js (trùng id qz-spring-021/022 do agent khác sửa song song, +16 dòng, không thuộc quyền sở hữu T4504 theo quy tắc 3 AGENTS.md nên không chạm). lessons-microservices.js sạch validate (check-owned scoping theo file sở hữu = OK).
Reviewed-by: kilo (T4504R)
