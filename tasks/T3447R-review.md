# T3447R — Fact-check nội dung mới của T3447

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3447 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 10 câu hỏi mới (qz-api-096 đến qz-api-105) do T3447 thêm vào. Tất cả đều chính xác kỹ thuật:
- qz-api-096: 502 Bad Gateway do gateway sinh khi upstream đóng kết nối đột ngột (khác 503/504)
- qz-api-097: 202 Accepted kèm Location cho job bất đồng bộ dài (8 phút), client poll trạng thái
- qz-api-098: DELETE idempotent theo hiệu ứng đích "không còn tồn tại", retry sau timeout an toàn
- qz-api-099: Last-Modified chỉ độ phân giải giây → lost update trong cùng giây; fix bằng ETag + version
- qz-api-100: Cursor pagination neo theo giá trị nên đổi limit không phá; timestamp phải giữ độ chính xác vi giây
- qz-api-101: 422 ProblemDetail với extension errors cho validation chéo trường (cross-field)
- qz-api-102: stale-if-error=60 chỉ dùng bản cũ khi origin lỗi; stale-while-revalidate/must-revalidate sai ngữ cảnh
- qz-api-103: Shared cache không lưu response có Authorization trừ khi có public/s-maxage/must-revalidate
- qz-api-104: Retry storm → cần backoff+jitter, chỉ retry idempotent, tôn trọng deadline; gRPC maxAttempts tính cả lần đầu
- qz-api-105: Thứ tự ưu tiên lỗi: 415 (media type) → 400 (cú pháp) → 422 (ngữ nghĩa) → 409 (xung đột trạng thái)

Không có lỗi kiến thức, không có lỗi markup, không có từ lẫn tiếng nước ngoài. Validate OK.
