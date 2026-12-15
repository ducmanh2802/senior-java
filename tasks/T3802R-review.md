# T3802R — Fact-check nội dung mới của T3802

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3802 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check phần MỚI của T3802 trong `js/data/q-microservices.js` (microservices-061..070); chỉ sửa lỗi kiến thức, không đổi văn phong/bố cục, không thêm/xoá mục. `node --check js/data/q-microservices.js` đạt; `node scripts/validate.js` → `OK — không có lỗi.` (các cảnh báo frontend-047..049 và index cũ là có sẵn, ngoài file này); `node scripts/check-owned.js tasks/T3802R-review.md` → `check-owned: OK`.

| id | Kết quả review |
|---|---|
| microservices-061 | Không có lỗi kiến thức trong phần mới (định nghĩa backlog/deadline/starvation/p99 đúng). |
| microservices-062 | Không có lỗi kiến thức trong phần mới (SIGTERM, grace period, cache warm-up diễn giải đúng). |
| microservices-063 | Không có lỗi kiến thức trong phần mới (guardrail/baseline/cohort/expand-contract đúng). |
| microservices-064 | Không có lỗi kiến thức trong phần mới (định nghĩa BFF đúng với vai trò backend phục vụ một frontend). |
| microservices-065 | Không có lỗi kiến thức trong phần mới (bỏ `ObservationRegistry` thừa không để lại tham chiếu treo; OTLP đúng). |
| microservices-066 | Sửa Senior tip: thêm "mặc định" trước "chỉ được encode base64" — Kubernetes Secret mặc định chỉ base64-encode, còn mã hóa at-rest là lớp bổ sung phải bật riêng, khớp chú thích ở thân bài. |
| microservices-067 | Không có lỗi kiến thức trong phần mới (`@Pact` có `provider` là bắt buộc và đúng; CI đúng). |
| microservices-068 | Sửa ví dụ tương thích: thêm phạm vi "với Avro" — quy tắc field-default (BACKWARD cấm thêm field không default; FORWARD cấm xóa field mà schema cũ không có default) là quy tắc tiến hóa của Avro, tránh áp dụng cứng cho Protobuf (có default ngầm). Chiều BACKWARD/FORWARD trong phần mới đúng. |
| microservices-069 | Không có lỗi kiến thức trong phần mới (coupling/capability đúng). |
| microservices-070 | Không có lỗi kiến thức trong phần mới (cache trước reserve quota đúng; seq có đủ actor Support; định nghĩa chargeback/circuit breaker đúng). |
