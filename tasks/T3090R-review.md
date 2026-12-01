# T3090R — Fact-check nội dung mới của T3090

Status: DONE
Agent: opencode
Owns: `js/data/sd-problems.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3090 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed sd-092 (offline-first khảo sát) và sd-093 (log tập trung bão log) trong js/data/sd-problems.js.
Không có lỗi kiến thức, markup, hoặc chữ nước ngoài lẫn vào:
- sd-092: SHA-256 64 hex ký tự, UNIQUE(device_id, local_seq) idempotency, presigned URL S3, event_time/sync_time chống lệch giờ, Room/SQLite durability, số liệu ước lượng chính xác (1M lượt/14.400s ≈ 69/s, 200K ảnh × 2 MB = 400 GB/ngày).
- sd-093: 200×50=10K dòng/s, 1K pod × 20=20K dòng/s, 20K×300B≈6 MB/s, token bucket + ERROR bypass, drop_counter, cold 100% Parquet, circuit breaker + adaptive sampling.
- Cú pháp ~~~sql / ~~~text / ~~~seq hợp lệ, không backtick hay ${ bên trong template literal.
validate.js không báo lỗi về sd-problems.js. (Lỗi còn lại trong q-concurrency-jvm.js là của file khác, không do T3090, không thuộc quyền sở hữu task này.)
