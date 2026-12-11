# T3469R — Fact-check nội dung mới của T3469

Status: DONE
Agent: opencode
Owns: `js/data/q-api.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3469 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi. 4 câu hỏi mới (api-094 đến api-097) đều đúng kỹ thuật:
- api-094: REST method & status code đúng chuẩn (GET safe, POST 201+Location, PUT replace, PATCH partial, DELETE idempotent, 400/404/409, 412 cho If-Match)
- api-095: Idempotency định nghĩa đúng f(f(x))=f(x), phân biệt safe/idempotent, retry pattern với idempotency key
- api-096: Offset vs Cursor pagination cơ chế đúng (offset scan m+n, cursor keyset index, tie-breaker (created_at, id))
- api-097: Validation @Valid + ProblemDetail RFC 9457 Spring Boot 3 đúng (ProblemDetail.forStatus, @ControllerAdvice, errors array)
Không lỗi markup, không chữ nước ngoài lẫn vào, không số liệu vô căn cứ.
