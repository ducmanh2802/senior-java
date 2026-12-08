# T3396R — Fact-check nội dung mới của T3396

Status: DONE
Agent: opencode
Owns: `js/data/q-scenario.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3396 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- scenario-207: Sửa 3 lỗi kỹ thuật PostgreSQL PITR:
  1. "pg_restore + recovery_target_lsn" → sửa thành "copy base backup (physical), cấu hình recovery_target_lsn trong postgresql.auto.conf, khởi động PostgreSQL để replay WAL" (pg_restore dùng cho logical dump, không dùng cho PITR physical backup)
  2. "binlog" → xóa (binlog là thuật ngữ MySQL; PostgreSQL dùng WAL)
  3. "transaction id / LSN" → sửa thành "LSN" (transaction ID/XID không dùng cho PITR targeting, chỉ dùng LSN hoặc timestamp)
- scenario-208: Không có lỗi kỹ thuật (JFR, async-profiler, flame graph, regex compile example đều chính xác)
- scenario-209: Không có lỗi kỹ thuật (at-least-once, idempotency key, retry backoff+jitter, timeout tuning đều chính xác)
- Các file khác (q-system-design.js, lessons-architecture.js) có lỗi validate sẵn từ trước, không thuộc phạm vi task này.
