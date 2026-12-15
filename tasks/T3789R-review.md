# T3789R — Fact-check nội dung mới của T3789

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3789 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- **Không có lỗi kiến thức trong nội dung MỚI của T3789** — không sửa dòng nào trong `js/data/q-microservices.js`. Đã đọc toàn bộ `git diff HEAD` (26 hunk, câu microservices-061..070) và kiểm chứng từng thay đổi:
  - microservices-061/062/063/064/069: các chú thích thuật ngữ mới (backlog, deadline, starvation, p99, cache warm-up, SIGTERM, grace period, guardrail, baseline, cohort, expand-contract, BFF, coupling, capability) đều đúng định nghĩa; các câu thêm vào "Trả lời mẫu" không chứa khẳng định kỹ thuật sai.
  - microservices-065: chú thích OTLP đúng (OpenTelemetry Protocol); bỏ field `ObservationRegistry` không dùng — đã kiểm tra đoạn code không còn tham chiếu nào tới biến đã bỏ.
  - microservices-066: chú thích 12-factor và GitOps đúng; Senior tip "Kubernetes Secret mặc định chỉ encode base64" đúng với mặc định (chưa bật encryption at rest cho etcd).
  - microservices-067: thêm `provider = "catalog"` vào `@Pact` — đã đối chiếu tài liệu chính thức pact-jvm JUnit 5 (docs.pact.io): mẫu `@Pact(provider=..., consumer=...)` trả `V4Pact` + `.toPact(V4Pact.class)` là đúng chuẩn; tên provider/consumer khớp câu chuyện (catalog cung cấp, order-web tiêu thụ). Định nghĩa CI đúng.
  - microservices-068: ví dụ tương thích Avro mới đúng theo tài liệu Confluent Schema Registry: BACKWARD cấm thêm field không có default; FORWARD cấm xóa field mà schema cũ không có default. Thứ tự deploy consumer-trước với BACKWARD cũng đúng.
  - microservices-070: chú thích chargeback/circuit breaker/fallback đúng; thêm dòng `AI Gateway --> Support` vào sơ đồ seq hợp lệ (actor Support đã khai báo từ trước); đảo thứ tự cache-trước-quota-reserve nhất quán với `quota.settle` phía sau (cache hit không tốn quota); sửa chính tả "thương mại điện tử" đúng.
- Kiểm tra: `node --check js/data/q-microservices.js` OK; `node scripts/validate.js` không báo lỗi nào thuộc `q-microservices.js`.
- Lưu ý ngoài phạm vi sở hữu (không tự sửa theo luật 3): validate toàn repo hiện còn 2 lỗi ở file khác đang có thay đổi dở từ các task song song — `labs-thread.js` lỗi cú pháp "missing ) after argument list" và `index-light.js` đã cũ (integrator chạy `node scripts/build-light-index.js` khi tích hợp). File của task này không liên quan hai lỗi trên.
