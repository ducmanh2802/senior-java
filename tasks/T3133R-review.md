# T3133R — Fact-check nội dung mới của T3133

Status: DONE
Agent: opencode
Owns: `js/data/lessons-db.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3133 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

lesson-db-034:
- `{{oldest_xid}}` → `{{datfrozenxid}}` trong `pg_database` (cột không tồn tại; `pg_database` có `datfrozenxid`, dùng với `age()` để giám sát wraparound) — 3 lần: Vi doi thuc (sửa chéo), Loi hay gap #3, Senior tip.
- "Sau 2 thang, XID gan 2 ty" → "Sau 4-5 ngay" (tại 5000 tx/s, 2 ty XID đạt sau ~4.6 ngày, không phải 2 tháng; số liệu vô căn cứ).

lesson-db-035: không có lỗi kỹ thuật/markup (WAL, PITR, recovery.signal, recovery_target_time, replication slot, wal_keep_size đều đúng PostgreSQL 15).

node scripts/validate.js: không lỗi trong lessons-db.js (lone LỖI q-primer.js: primer-011 nằm ngoài quyền sở hữu task, không sửa).
node scripts/test-lessons.js: 769/771 OK (2 lỗi pre-existing trong lesson-security-010/013, không liên quan).
node scripts/check-owned.js: OK.