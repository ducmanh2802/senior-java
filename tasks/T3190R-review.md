# T3190R — Fact-check nội dung mới của T3190

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3190 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review toàn bộ 25 khối `### Trả lời mẫu khi phỏng vấn` mới của T3190 trong `js/data/q-microservices.js` (microservices-001 → microservices-025, các dòng thêm theo `git diff HEAD`): kiểm tra kỹ thuật (API/flag, mặc định, cơ chế, số liệu), markup (template literal, `{{code}}`, backtick/`${`), và chữ nước ngoài lẫn vào.

Kết quả: **không có lỗi**. Nội dung mới đúng kỹ thuật (Kafka KRaft 4.0, CooperativeStickyAssignor + static membership, outbox/Debezium, idempotency-key, Saga/choreography-orchestration, expand-contract, Pact, RED/USE + OTel, mTLS vs OAuth2, CQRS/ES, strangler fig, 12-factor secret, Spring Kafka blocking/non-blocking retry, Schema Registry Avro/Protobuf, Inbox, Temporal/Camunda, K8s probes/graceful shutdown, bulkhead, timeout budget/deadline propagation). Không điều chỉnh văn phong/bố cục theo quy định. Không thêm/xoá mục, không sửa nội dung đã có ở HEAD.

node --check js/data/q-microservices.js: OK. node scripts/validate.js: không báo lỗi nào thuộc q-microservices.js (các LỖI còn lại của validate là ở q-security.js, lessons-nextjs.js, path.js, related-index — tồn tại trước trên HEAD, không liên quan task này).
