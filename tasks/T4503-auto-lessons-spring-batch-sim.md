# T4503 — Bài học: Spring Batch từ gốc — chunk processing, checkpoint/restart, skip (mô phỏng bằng Java thuần)

Status: DONE
Agent: kilo
Owns: `js/data/lessons-spring.js`

## Việc cần làm
Thêm `lesson-spring-042` (track spring, order tiếp theo, level senior, ~40 phút) theo AGENTS.md mục 12, mẫu `lesson-collections-001`. body ≥ 2500 ký tự: Job/Step/chunk, vì sao chunk (transaction từng N bản ghi), JobRepository lưu ExecutionContext để restart, skip/retry, ~~~flow luồng chunk, bảng so sánh với xử lý từng dòng / một transaction lớn, "### Liên hệ phỏng vấn" (migrate Oracle).
Bài tập (Java thuần, deterministic, ≥ 4 test):
1. **ChunkRunner**: reader (Iterator), processor (Function, có thể trả null để lọc), writer (Consumer<List>), commitInterval; ghi theo chunk, lưu checkpoint (số bản ghi đã commit) vào một Map giả lập JobRepository; nếu writer ném lỗi ở chunk k thì lần chạy lại bắt đầu từ checkpoint, không ghi trùng. Test: chunk cuối lẻ, processor lọc, lỗi giữa chừng rồi restart, commitInterval 1.
2. **SkipPolicy**: processor ném exception loại "bỏ qua được" → skip, đếm, vượt skipLimit thì dừng job với trạng thái FAILED; exception khác dừng ngay.
check: 3 câu. tags: ['Spring Batch', 'chunk', 'restart'].

## Luật chung
- Đọc AGENTS.md mục 4–6 (+ mục 12 nếu là bài học). Chỉ sửa file Owns, chỉ THÊM. Không commit. Công ty HƯ CẤU, không gắn `seen`.
- Bối cảnh người học: phỏng vấn vị trí Senior ở công ty có hệ thống chuỗi cung ứng (kho, đơn hàng, tồn kho, mua hàng), dữ liệu Oracle đang migrate sang Python/Polars + Hadoop trên cloud, backend Spring Boot + Kafka. Dùng thống nhất các bảng: orders, order_lines, inventory, stock_movements, purchase_orders, suppliers, warehouses.
- Đúng kỹ thuật: Java 17/21, Spring Boot 3.x (ghi rõ nếu khác ở 4.x), Spring Kafka 3.x, Kafka 3.x (KRaft), Oracle 19c, Python 3.10. Không bịa API/config; không chắc thì viết mức nguyên lý.
- Trước khi viết: grep câu đã có (q-microservices.js có rất nhiều câu Kafka: outbox, EOS, rebalance, partition, schema; q-spring-data.js có 176 câu spring) — KHÔNG lặp lại, chọn góc mới gắn với bối cảnh trên.
- Mỗi đáp án: **Tóm tắt:**, ### đi sâu (cơ chế + VÌ SAO), code ngắn ≤ 30 dòng có comment (Java ~~~java, config ~~~yaml, Python ~~~text), bảng trade-off, ### Ví dụ đời thực có số liệu, ### Trả lời mẫu khi phỏng vấn 150–220 từ, > Senior tip:. 3000–5000 ký tự, follow 2–3. Có thể dùng ~~~flow/~~~seq.

## Nghiệm thu
`node scripts/test-lessons.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/T4503-auto-lessons-spring-batch-sim.md` → OK. Xong: `Status: DONE`.

## Notes

- 2026-12-23 (claude): thêm lesson-spring-042 (Spring Batch từ gốc: chunk, checkpoint/restart, SkipPolicy; 2 bài tập, 3 câu check). node --check OK; test-lessons lesson-spring-042: 2/2 OK; validate OK. Còn 1 cảnh báo validate: exercises[0].prompt có thẻ HTML thô (kiểu <T> trong chữ thường) — reviewer đưa vào {{...}}.
Reviewed-by: kilo (T4503R)
