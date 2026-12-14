# T3663R — Fact-check nội dung mới của T3663

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3663 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check toàn bộ diff mới của T3663 trong `js/data/q-system-design.js` (12 hunk, design-001…010). Đã sửa 3 lỗi kỹ thuật trong nội dung mới, không chỉnh văn phong/bố cục, không đụng nội dung HEAD:

- `design-006` (sơ đồ ~~~flow mới): mũi tên `provider -> db` sai chủ thể ghi (SES/Twilio/FCM là SaaS bên ngoài, không ghi trực tiếp DB nội bộ). Đã sửa thành `provider --> worker: trạng thái gửi` + `worker -> db: cập nhật trạng thái giao hàng`, khớp với luồng SENDING/conditional update ở phần "Chống gửi trùng".
- `design-008` (câu Điều tra được viết lại): giải thích `HGET session:<userId> lastSeq` trả null vì "session nằm trên gateway cũ" chưa nhất quán — HGET đọc Redis nên lý do phải là dữ liệu không có trong Redis. Đã sửa thành: lastSeq chỉ giữ trong bộ nhớ session của gateway cũ, chưa từng ghi vào Redis nên gateway mới không tra được (khớp Nguyên nhân gốc và cách xử lý (1)/(4) vốn có).
- `design-009` (single-flight): `redis.deleteIfValueEquals(...)` là API không có thật trong Spring Data Redis/Lettuce/Jedis. Đã thay bằng Lua script nguyên tử so token rồi DEL (đúng mẫu ở design-010), giữ nguyên token UUID và ý "chỉ xoá lock của chính mình".

Các hunk mới còn lại đã đối chiếu và đúng kỹ thuật, giữ nguyên:
- `design-002`: replica miss do replication lag thì đọc primary một lần rồi mới cache null/404 — đúng.
- `design-003`: Lua lấy `now` bằng `redis.call('TIME')` (microsecond/1000 đổi sang ms) thay đồng hồ app, ARGV đã đánh lại đúng thứ tự capacity/refill/cost — đúng.
- `design-004`: triệu chứng "đồng loạt hết hàng dù còn kho" khớp nguyên nhân thiếu warmup — đúng.
- `design-005`: nguyên nhân gốc nêu handler không tra idempotency record theo key (txn_id mới mỗi retry nên unique index trên ledger_entry không chặn) — cơ chế đúng.
- `design-006` (mục Retry): "đa số 4xx trừ 408 và 429" là phân loại retry đúng (408 timeout + 429 rate limit là tạm thời).
- `design-007`: số liệu 5 triệu bài × 200 follower ≈ 1 tỷ ghi/ngày và ngưỡng celebrity ~10k nhất quán với sơ đồ — đúng.
- `design-009` (ví dụ): `redis-cli --scan --pattern 'product:*'` thay KEYS, kèm lý do KEYS quét toàn bộ keyspace và chặn Redis — đúng.
- `design-010`: lease/ephemeral node, revision của etcd và zxid của ZooKeeper tăng dần dùng làm fencing token — đúng.

Kiểm tra: `node --check js/data/q-system-design.js` OK; `node scripts/validate.js` → `OK — không có lỗi.` (cảnh báo related-index/search-index cũ là tồn đọng của worktree dùng chung, không thuộc file sở hữu); `node scripts/check-owned.js tasks/T3663R-review.md` → `check-owned: OK`. Không chạy git commit.
