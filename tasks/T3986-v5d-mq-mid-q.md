# T3986 — 4 câu Message Queue mức mid (Kafka/RabbitMQ)

Status: DONE
Agent: kilo
Owns: `js/data/q-microservices.js`

4 câu mid: khi nào dùng message queue thay vì gọi REST đồng bộ; Kafka vs RabbitMQ chọn khi nào (log vs queue, consumer group, ack); at-least-once và vì sao consumer phải idempotent (ví dụ xử lý đơn vận chuyển bị gửi 2 lần); xử lý message lỗi: retry + dead letter queue, poison message. Có ~~~flow hoặc ~~~seq. Kiểm tra trùng trước.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ.**
- Chỉ sửa file trong Owns. Cần đổi file khác (core, index.html, base.css, data-manifest) thì ghi đề xuất vào Notes, không tự sửa.
- File data: chỉ THÊM, không sửa/xoá mục có sẵn. Không backtick, không `${` trong template literal.
- Kiến thức phải đúng (Java 17/21/25, Spring Boot 3.x/4.x). Không chắc thì viết ở mức nguyên lý.
- KHÔNG commit, không git stash/checkout/reset.

## Nghiệm thu
`node --check` file sở hữu; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/<file này>` → `check-owned: OK`. KHÔNG commit.
Xong: đổi dòng `Status:` thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 4 câu hỏi: microservices-169 (sync vs async coupling), microservices-170 (Kafka vs RabbitMQ), microservices-171 (at-least-once + idempotent consumer), microservices-172 (retry + DLQ + poison pill). Tất cả level mid, có ~~~flow/~~~seq, tiếng Việt có dấu, đúng chuẩn kỹ thuật.
Reviewed-by: kilo (T3986R)
