# T4145R — Fact-check nội dung mới của T4145

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4145 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review 10 câu quiz mới (qz-api-126 → qz-api-135, topic api) trong js/data/quiz-spring.js. Không có lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), không lỗi markup (dùng {{}} không backtick, không ${), không chữ nước ngoài lẫn ngoài thuật ngữ kỹ thuật. Mọi câu đều đúng chuẩn RFC 9110/9457/9111 và Spring Boot 3.

- qz-api-126 (mid): 202 Accepted = đã nhận chưa hoàn tất — đáp án 1 đúng
- qz-api-127 (senior): 422 Unprocessable Content cho email trùng + mật khẩu ngắn — đáp án 2 đúng
- qz-api-128 (mid, multi): PUT idempotent, POST không, PATCH không đảm bảo — answer [0,2] đúng
- qz-api-129 (senior): If-Match ETag lỗi thời → 412 Precondition Failed — đáp án 1 đúng
- qz-api-130 (mid): Problem Detail RFC 9457: status/title/detail, type tra cứu, extension OK — đáp án 1 đúng
- qz-api-131 (senior, multi): max-age freshness, ETag/If-None-Match → 304, no-cache ≠ no-store — answer [0,1] đúng
- qz-api-132 (mid): gRPC=protobuf+HTTP/2 (không JSON), REST cho client ngoài — đáp án 1 đúng
- qz-api-133 (lead): Optimistic locking version/ETag → 412/409, đọc lại thử lại — đáp án 1 đúng
- qz-api-134 (lead, multi): Polling đơn giần cần backoff, webhook cần URL callback — answer [0,2] đúng
- qz-api-135 (senior): POST không idempotent, cần Idempotency-Key hoặc PUT — đáp án 1 đúng

validate.js → OK. check-owned → OK. build-light-index.js đã chạy lại.
