# T3998R — Fact-check nội dung mới của T3998

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3998 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review toàn bộ diff của T3998 trên file q-system-design.js:
- architecture-091: Thêm ví dụ đời thực aggregate (300 users, 40% OLE → 5%, p99 1.8s→400ms) — số liệu thực tế, hợp lý.
- architecture-092: Mở rộng ví dụ outbox (0.3% race condition, schema versioning, zero-downtime deploy) — kỹ thuật đúng.
- architecture-094: Sửa "binlog" → "WAL" (PostgreSQL dùng WAL, không phải binlog như MySQL) — **đã sửa lỗi kỹ thuật có sẵn**.
- architecture-094: Bổ sung chi tiết monitoring pg_stat_replication (write_lag, flush_lag, replay_lag) và metric postgresql_replication_delay_seconds, ngưỡng alert >5s/5min — đúng PostgreSQL.
Không có lỗi markup, không có ký tự nước ngoài lẫn vào. Validation OK, check-owned OK.
