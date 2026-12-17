# T3940R — Fact-check nội dung mới của T3940

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3940 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Review 4 đoạn bổ sung của T3940 trong js/data/q-system-design.js (không sửa nội dung đã có ở HEAD, không thêm/xoá mục):
- :8596 Kafka exactly-once (auto-commit, commitSync rebalance, Kafka transaction, schema registry, DLQ) — đúng.
- :8718 gRPC/Kafka (timeout ngắn hơn gateway, buf breaking change CI, consumer group domain event, commit offset) — đúng.
- :8893 multi-region active-active (GeoDNS failover, etcd/Raft quorum, PITR, active-active chỉ stateless) — đúng.
- :9079 migration DB (rollback plan mỗi phase, CDC lag <1s, PITR, drop bảng sau 2 tuần) — đúng.
Không có lỗi kỹ thuật, không markup lỗi, không chữ nước ngoài lẫn vào → không cần sửa nội dung. node scripts/validate.js → OK.