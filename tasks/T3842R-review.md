# T3842R — Fact-check nội dung mới của T3842

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3842 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Reviewed toàn bộ nội dung mới của T3842 trong `git diff HEAD -- js/data/q-system-design.js` (7 câu hệ thống thiết kế: rate limiter, ví, notification, sao kê ES, fraud, đặt lịch, import Excel, outbox, confirm idempotent; kèm 5 sơ đồ ~~~seq, 4 bảng trade-off, 3 danh sách pitfall).
Không tìm thấy lỗi kỹ thuật (Redis Lua nguyên tử, TTL > khung đầy xô, redis.call('TIME'), cập nhật cache sau commit DB + reconcile job, WebSocket/SSE/polling, _id = txn_id trong ES, SHAP + human review + drift, lock pessimitic + ràng buộc duy nhất + khóa idempotency, import streaming XSSFReader + checkpoint + upsert + DLQ, outbox FOR UPDATE SKIP LOCKED, confirm có điều kiện + unique partial index). Tất cả ~~~seq hợp lệ theo Diagram.parseSeq (2–6 actor, ≥2 bước, cú pháp đúng); bảng render được (dòng separator tuỳ chọn trong App.md); ~~~lua renders bình thường. Không có backtick, `${`, `{{` không khớp hay ký tự Trung/Nhật/Hàn.
node scripts/validate.js → OK. node scripts/check-owned.js tasks/T3842R-review.md → OK. Không sửa gì (nội dung đã đúng).
